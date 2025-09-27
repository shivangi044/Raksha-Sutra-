"use client"

import { Ionicons } from "@expo/vector-icons"
import AsyncStorage from "@react-native-async-storage/async-storage"
import DateTimePicker from "@react-native-community/datetimepicker"
import axios from "axios"
import { encode as b64encode } from "base-64"
import { useRouter } from "expo-router"
import { useEffect, useState } from "react"
import {
  Alert,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native"
import { getSafetyScoreMock } from "../utils/safety"

const { width, height } = Dimensions.get("window")

const COLORS = {
  primary: "#667eea",
  primaryDark: "#5a67d8",
  secondary: "#1a202c",
  accent: "#f7fafc",
  white: "#ffffff",
  success: "#48bb78",
  error: "#f56565",
  warning: "#ed8936",
  gray: "#a0aec0",
  lightGray: "#edf2f7",
  darkGray: "#4a5568",
  background: "#f8fafc",
  cardBackground: "#ffffff",
  shadow: "rgba(0, 0, 0, 0.1)",
}

// Twilio configuration
// NOTE: Do NOT keep secrets in client apps for production. Move these to a backend.
const TWILIO_CONFIG = {
  accountSid: "AC081975f9a3f7a7f931018acf95f94c1f",
  authToken: "84736fc59d3342bb7ec21cbc5e6d910d",
  serviceId: "VAe8540c0da028f759d2362bab90fa427c",
  verifiedNumber: "+917000594002", // Fixed number for free account
}

// Helpers for RN compatibility
const toBase64 = (str) => {
  try {
    // btoa may not exist in some RN runtimes
    // eslint-disable-next-line no-undef
    return btoa(str)
  } catch (e) {
    // Fallback using Buffer if available
    try {
      // eslint-disable-next-line no-undef
      return Buffer.from(str, "utf8").toString("base64")
    } catch {
      try {
        return b64encode(str)
      } catch {
        throw new Error("Base64 encoding not supported in this environment")
      }
    }
  }
}

const formEncode = (obj) =>
  Object.keys(obj)
    .filter((k) => obj[k] !== undefined && obj[k] !== null)
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(obj[k]))}`)
    .join("&")

const toE164 = (phone) => {
  // Very lightweight normalizer for Indian numbers by default; adjust if needed
  const digits = String(phone || "").replace(/\D/g, "")
  if (!digits) return ""
  if (digits.startsWith("91") && digits.length === 12) return "+" + digits
  if (digits.length === 10) return "+91" + digits
  if (digits.startsWith("+")) return digits
  return "+" + digits
}

// Low-level poster that retries with FormData if Twilio claims missing params
const twilioPost = async (path, payload) => {
  const url = `https://verify.twilio.com/v2/Services/${TWILIO_CONFIG.serviceId}/${path}`
  const authHeader = "Basic " + toBase64(`${TWILIO_CONFIG.accountSid}:${TWILIO_CONFIG.authToken}`)

  // Attempt 1: x-www-form-urlencoded via axios
  try {
    const body = formEncode(payload)
    const { data, status } = await axios.post(url, body, {
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        Accept: "application/json",
      },
      transformRequest: [(d) => d],
    })
    return { data, status }
  } catch (err1) {
    const msg = err1?.response?.data?.message || err1?.message || ""
    // If Twilio says parameters are missing, retry with multipart/form-data
    if (/Missing required parameter/i.test(msg)) {
      try {
        const fd = new FormData()
        Object.entries(payload).forEach(([k, v]) => fd.append(k, String(v)))
        const { data, status } = await axios.post(url, fd, {
          headers: {
            Authorization: authHeader,
            // Let axios set multipart boundary automatically
            Accept: "application/json",
          },
        })
        return { data, status }
      } catch (err2) {
        // Final fallback: raw fetch with strict Content-Type (no charset)
        try {
          const body = formEncode(payload)
          const res = await fetch(url, {
            method: "POST",
            headers: {
              Authorization: authHeader,
              "Content-Type": "application/x-www-form-urlencoded",
              Accept: "application/json",
            },
            body,
          })
          const text = await res.text()
          let data
          try {
            data = JSON.parse(text)
          } catch {
            data = { raw: text }
          }
          if (res.ok) return { data, status: res.status }
          const e = new Error(data?.message || text || "Twilio request failed")
          // Attach response for better error reporting
          e.response = { data, status: res.status }
          throw e
        } catch (err3) {
          throw err3
        }
      }
    }
    throw err1
  }
}

export default function Register() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [slideAnim] = useState(new Animated.Value(0))
  const [formData, setFormData] = useState({
    // KYC Section
    idType: "aadhaar",
    aadhaarNumber: "",
    passportNumber: "",
    countryOfIssuance: "",

    // Itinerary Section
    destination: "",
    startDate: "",
    travelMode: "flight",
    bookings: [{ type: "flight", bookingId: "", notes: "" }],

    // Emergency Contacts Section
    contacts: [{ name: "", phone: "", verified: false, otp: "", otpSent: false }],

    // OTP handling
    aadhaarOtp: {
      phase: "idle", // idle | sent | verified
      input: "",
      verificationSid: null,
    },
  })

  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)
  const [focusedInput, setFocusedInput] = useState(null)
  const [showStartPicker, setShowStartPicker] = useState(false)
  const [tempStartDate, setTempStartDate] = useState(new Date())
  const [showStartDatePickerAndroid, setShowStartDatePickerAndroid] = useState(false)
  const [showStartTimePickerAndroid, setShowStartTimePickerAndroid] = useState(false)

  const totalSteps = 3

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: currentStep,
      duration: 300,
      useNativeDriver: false,
    }).start()
  }, [currentStep])

  // Twilio OTP Functions
  const sendTwilioOTP = async (toNumber = TWILIO_CONFIG.verifiedNumber, channel = "sms") => {
    try {
      const { data, status } = await twilioPost("Verifications", {
        To: toE164(toNumber),
        Channel: channel,
      })
      if (status >= 200 && status < 300) return { success: true, sid: data?.sid }
      throw new Error(data?.message || "Failed to send OTP")
    } catch (error) {
      const msg = error?.response?.data?.message || error?.message || String(error)
      console.error("Twilio OTP Error:", msg)
      throw new Error(msg)
    }
  }

  const verifyTwilioOTP = async (otpCode, toNumber = TWILIO_CONFIG.verifiedNumber) => {
    try {
      const { data, status } = await twilioPost("VerificationCheck", {
        To: toE164(toNumber),
        Code: otpCode,
      })
      if (status >= 200 && status < 300 && data?.status === "approved") return { success: true }
      throw new Error(data?.message || "Invalid OTP")
    } catch (error) {
      const msg = error?.response?.data?.message || error?.message || String(error)
      console.error("Twilio Verify Error:", msg)
      throw new Error(msg)
    }
  }

  // Do not auto-verify contacts from other signals; require explicit OTP verification.

  // Validation functions
  const validateAadhaar = (number) => {
    return /^\d{12}$/.test(number)
  }

  const validatePassport = (number) => {
    return /^[A-Z0-9]{6,9}$/.test(number.toUpperCase())
  }

  const validatePhone = (number) => {
    return /^\d{10}$/.test(number)
  }

  const validateCurrentStep = () => {
    const stepErrors = {}

    switch (currentStep) {
      case 1: // KYC
        if (formData.idType === "aadhaar") {
          if (!formData.aadhaarNumber) {
            stepErrors.aadhaarNumber = "Aadhaar number is required"
          } else if (!validateAadhaar(formData.aadhaarNumber)) {
            stepErrors.aadhaarNumber = "Enter valid 12-digit Aadhaar number"
          }
        } else {
          if (!formData.passportNumber) {
            stepErrors.passportNumber = "Passport number is required"
          } else if (!validatePassport(formData.passportNumber)) {
            stepErrors.passportNumber = "Enter valid passport number"
          }
          if (!formData.countryOfIssuance) {
            stepErrors.countryOfIssuance = "Country of issuance is required"
          }
        }
        break

      case 2: // Itinerary
        if (!formData.destination) {
          stepErrors.destination = "Destination is required"
        }
        if (!formData.startDate) {
          stepErrors.startDate = "Start date is required"
        }
        break

      case 3: // Emergency Contacts
        formData.contacts.forEach((contact, index) => {
          if (!contact.name) {
            stepErrors[`contact_${index}_name`] = "Contact name is required"
          }
          if (!contact.phone) {
            stepErrors[`contact_${index}_phone`] = "Phone number is required"
          } else if (!validatePhone(contact.phone)) {
            stepErrors[`contact_${index}_phone`] = "Enter valid 10-digit phone number"
          }
        })
        break
    }

    setErrors(stepErrors)
    return Object.keys(stepErrors).length === 0
  }

  const handleNext = () => {
    if (validateCurrentStep()) {
      if (currentStep < totalSteps) {
        setCurrentStep(currentStep + 1)
      } else {
        handleSubmit()
      }
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleSubmit = async () => {
    setIsLoading(true)

    try {
      // 1) Gatekeeping: allow completion if either Aadhaar OTP is verified OR at least one emergency contact is verified.
      const hasVerifiedContact = (formData.contacts || []).some((c) => !!c.verified)
      const isAadhaarVerified = formData.idType === "aadhaar" && formData.aadhaarOtp?.phase === "verified"

      if (!hasVerifiedContact && !isAadhaarVerified) {
        // If user chose Aadhaar but hasn't finished OTP, guide them through it.
        if (formData.idType === "aadhaar") {
          if (formData.aadhaarOtp.phase === "idle") {
            if (!validateAadhaar(formData.aadhaarNumber)) {
              setErrors((prev) => ({ ...prev, aadhaarNumber: "Enter valid 12-digit Aadhaar number" }))
              setIsLoading(false)
              return
            }
            try {
              const result = await sendTwilioOTP(TWILIO_CONFIG.verifiedNumber)
              setFormData((p) => ({
                ...p,
                aadhaarOtp: {
                  ...p.aadhaarOtp,
                  phase: "sent",
                  verificationSid: result.sid,
                },
              }))
              setIsLoading(false)
              Alert.alert("OTP Sent", `We've sent an OTP to ${TWILIO_CONFIG.verifiedNumber}. Enter the OTP to continue.`)
              return
            } catch (e) {
              setIsLoading(false)
              Alert.alert("Error", e.message || "Failed to send OTP")
              return
            }
          }

          if (formData.aadhaarOtp.phase === "sent") {
            if (!formData.aadhaarOtp.input || formData.aadhaarOtp.input.length < 6) {
              setIsLoading(false)
              Alert.alert("Enter OTP", "Please enter the 6-digit OTP to continue.")
              return
            }
            try {
              await verifyTwilioOTP(formData.aadhaarOtp.input, TWILIO_CONFIG.verifiedNumber)
              setFormData((p) => ({
                ...p,
                aadhaarOtp: {
                  ...p.aadhaarOtp,
                  phase: "verified",
                },
              }))
              // proceed to trip creation below
            } catch (e) {
              setIsLoading(false)
              Alert.alert("Invalid OTP", e.message || "Please check the OTP and try again.")
              return
            }
          }
        } else {
          // Neither Aadhaar verified nor any contact verified
          setIsLoading(false)
          Alert.alert("Verification required", "Please verify at least one emergency contact or complete Aadhaar OTP to continue.")
          return
        }
      }

      // 2) Persist app state locally
      try {
        await AsyncStorage.setItem("registerForm", JSON.stringify(formData))

        const contactsCount = (formData.contacts || []).length || 0
        const parsedStart = (() => {
          const s = String(formData.startDate || "").trim()
          if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) {
            const [dd, mm, yyyy] = s.split("/")
            return `${yyyy}-${mm}-${dd}T09:00:00`
          }
          return s || new Date(Date.now() + 24 * 3600 * 1000).toISOString()
        })()

        const trip = {
          destination: formData.destination || "Your Destination",
          startDate: parsedStart,
          status: "active",
          emergencyContacts: contactsCount,
        }
        await AsyncStorage.setItem("activeTrip", JSON.stringify(trip))
        await AsyncStorage.setItem("startDate", parsedStart)
        // 2b) Compute safety score using the frontend mock and store it
        try {
          const { score } = await getSafetyScoreMock({
            lat: null,
            lon: null,
            destination: trip.destination,
            startDate: trip.startDate,
            travelMode: formData.travelMode,
          })
          await AsyncStorage.setItem("safetyScore", String(score))
        } catch {}

        // Append to trip history
        try {
          const histRaw = (await AsyncStorage.getItem("tripHistory")) || "[]"
          const hist = Array.isArray(JSON.parse(histRaw)) ? JSON.parse(histRaw) : []
          const historyItem = {
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            startPoint: formData?.countryOfIssuance || "Unknown",
            endPoint: formData.destination || trip.destination,
            destination: formData.destination || trip.destination,
            startDate: parsedStart,
            travelMode: formData.travelMode,
            efirCount: 0,
            sosCount: 0,
            status: "scheduled",
          }
          const nextHist = [historyItem, ...hist].slice(0, 50)
          await AsyncStorage.setItem("tripHistory", JSON.stringify(nextHist))
        } catch {}
      } catch {}

      setIsLoading(false)
      // Navigate straight to Home (index) so countdown/safety score show up
      try {
        router.replace("/")
      } catch {
        try { router.push("/") } catch {}
      }
    } catch (err) {
      setIsLoading(false)
      Alert.alert("Error", err?.message || "Something went wrong. Please try again.")
    }
  }

  // Send OTP to emergency contact
  const sendContactOTP = async (contactIndex) => {
    const contact = formData.contacts[contactIndex]

    if (!contact.phone || !validatePhone(contact.phone)) {
      Alert.alert("Invalid Phone", "Please enter a valid 10-digit phone number.")
      return
    }

    try {
      const result = await sendTwilioOTP(contact.phone)

      // Update contact with OTP sent status
      const updatedContacts = [...formData.contacts]
      updatedContacts[contactIndex] = {
        ...updatedContacts[contactIndex],
        otpSent: true,
        verificationSid: result.sid,
      }
      setFormData({ ...formData, contacts: updatedContacts })

  Alert.alert("OTP Sent", `An OTP has been sent to ${toE164(contact.phone)} for contact verification.`)
    } catch (e) {
      Alert.alert("Error", e.message || "Failed to send OTP")
    }
  }

  // Verify emergency contact OTP
  const verifyContactOTP = async (contactIndex) => {
    const contact = formData.contacts[contactIndex]

    if (!contact.otp || contact.otp.length < 6) {
      Alert.alert("Enter OTP", "Please enter the 6-digit OTP.")
      return
    }

    try {
      await verifyTwilioOTP(contact.otp, contact.phone)

      // Mark contact as verified
      const updatedContacts = [...formData.contacts]
      updatedContacts[contactIndex] = {
        ...updatedContacts[contactIndex],
        verified: true,
      }
      setFormData({ ...formData, contacts: updatedContacts })

      Alert.alert("Verified", "Emergency contact has been verified successfully!")
    } catch (e) {
      Alert.alert("Invalid OTP", e.message || "Please check the OTP and try again.")
    }
  }

  const addContact = () => {
    setFormData({
      ...formData,
      contacts: [...formData.contacts, { name: "", phone: "", verified: false, otp: "", otpSent: false }],
    })
  }

  const addBooking = () => {
    setFormData({
      ...formData,
      bookings: [...formData.bookings, { type: "flight", bookingId: "", notes: "" }],
    })
  }

  const updateContact = (index, field, value) => {
    const updatedContacts = [...formData.contacts]
    updatedContacts[index][field] = value
    if (field === "phone") {
      // Changing phone should require re-verification
      updatedContacts[index].verified = false
      updatedContacts[index].otp = ""
      updatedContacts[index].otpSent = false
    }
    setFormData({ ...formData, contacts: updatedContacts })
  }

  const updateBooking = (index, field, value) => {
    const updatedBookings = [...formData.bookings]
    updatedBookings[index][field] = value
    setFormData({ ...formData, bookings: updatedBookings })
  }

  const renderProgressBar = () => (
    <View style={styles.progressContainer}>
      <View style={styles.progressTrack}>
        <Animated.View
          style={[
            styles.progressFill,
            {
              width: slideAnim.interpolate({
                inputRange: [1, 2, 3],
                outputRange: ["33%", "66%", "100%"],
                extrapolate: "clamp",
              }),
            },
          ]}
        />
      </View>
      <View style={styles.progressSteps}>
        {[1, 2, 3].map((step) => (
          <View key={step} style={styles.progressStepContainer}>
            <View
              style={[
                styles.progressCircle,
                step < currentStep && styles.progressCompleted,
                step === currentStep && styles.progressActive,
              ]}
            >
              {step < currentStep ? (
                <Ionicons name="checkmark" size={18} color={COLORS.white} />
              ) : (
                <Text style={[styles.progressNumber, step === currentStep && styles.progressActiveText]}>{step}</Text>
              )}
            </View>
            <Text
              style={[
                styles.progressLabel,
                step === currentStep && styles.progressLabelActive,
                step < currentStep && styles.progressLabelCompleted,
              ]}
            >
              {step === 1 ? "Identity" : step === 2 ? "Trip Details" : "Contacts"}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )

  const renderKYCStep = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Ionicons name="shield-checkmark" size={32} color={COLORS.primary} />
        <Text style={styles.stepTitle}>Identity Verification</Text>
        <Text style={styles.stepSubtitle}>
          Secure your journey with verified identity. Your data is encrypted and protected.
        </Text>
      </View>

      <View style={styles.toggleContainer}>
        <TouchableOpacity
          style={[styles.toggleOption, formData.idType === "aadhaar" && styles.toggleActive]}
          onPress={() => setFormData({ ...formData, idType: "aadhaar" })}
          activeOpacity={0.8}
        >
          <Ionicons name="card" size={20} color={formData.idType === "aadhaar" ? COLORS.white : COLORS.primary} />
          <Text style={[styles.toggleText, formData.idType === "aadhaar" && styles.toggleActiveText]}>
            Aadhaar Card
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleOption, formData.idType === "passport" && styles.toggleActive]}
          onPress={() => setFormData({ ...formData, idType: "passport" })}
          activeOpacity={0.8}
        >
          <Ionicons name="airplane" size={20} color={formData.idType === "passport" ? COLORS.white : COLORS.primary} />
          <Text style={[styles.toggleText, formData.idType === "passport" && styles.toggleActiveText]}>Passport</Text>
        </TouchableOpacity>
      </View>

      {formData.idType === "aadhaar" ? (
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Aadhaar Number</Text>
            <View
              style={[
                styles.inputWithIcon,
                focusedInput === "aadhaar" && styles.inputFocused,
                errors.aadhaarNumber && styles.inputError,
              ]}
            >
              <TextInput
                style={styles.input}
                placeholder="Enter 12-digit Aadhaar Number"
                placeholderTextColor={COLORS.gray}
                value={formData.aadhaarNumber}
                onChangeText={(text) => setFormData({ ...formData, aadhaarNumber: text })}
                onFocus={() => setFocusedInput("aadhaar")}
                onBlur={() => setFocusedInput(null)}
                keyboardType="numeric"
                maxLength={12}
                accessibilityLabel="Aadhaar number input"
              />
              <Ionicons name="shield-checkmark" size={20} color={COLORS.primary} />
            </View>
            {errors.aadhaarNumber && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={16} color={COLORS.error} />
                <Text style={styles.errorText}>{errors.aadhaarNumber}</Text>
              </View>
            )}

            {formData.aadhaarOtp.phase !== "idle" && (
              <View style={{ marginTop: 12, gap: 8 }}>
                <Text style={styles.inputLabel}>Enter OTP</Text>
                <Text style={styles.otpInfo}>OTP sent to {TWILIO_CONFIG.verifiedNumber}</Text>
                <View style={[styles.inputWithIcon]}>
                  <TextInput
                    style={styles.input}
                    placeholder="6-digit OTP"
                    placeholderTextColor={COLORS.gray}
                    value={formData.aadhaarOtp.input}
                    onChangeText={(text) =>
                      setFormData((p) => ({
                        ...p,
                        aadhaarOtp: { ...p.aadhaarOtp, input: text },
                      }))
                    }
                    keyboardType="number-pad"
                    maxLength={6}
                    accessibilityLabel="OTP input"
                  />
                  <Ionicons name="key" size={20} color={COLORS.primary} />
                </View>
                {formData.aadhaarOtp.phase === "verified" && (
                  <View style={styles.verifiedContainer}>
                    <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
                    <Text style={styles.verifiedText}>OTP verified</Text>
                  </View>
                )}
                <View style={{ flexDirection: "row", gap: 12 }}>
                  <TouchableOpacity
                    style={[styles.otpButton]}
                    onPress={async () => {
                      try {
                        const result = await sendTwilioOTP(TWILIO_CONFIG.verifiedNumber)
                        setFormData((p) => ({
                          ...p,
                          aadhaarOtp: {
                            ...p.aadhaarOtp,
                            phase: "sent",
                            verificationSid: result.sid,
                          },
                        }))
                        Alert.alert("OTP Sent", "OTP has been re-sent.")
                      } catch (e) {
                        Alert.alert("Error", e.message || "Failed to send OTP")
                      }
                    }}
                    accessibilityLabel="Resend OTP"
                  >
                    <Ionicons name="refresh" size={16} color={COLORS.white} />
                    <Text style={styles.otpButtonText}>Resend OTP</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.verifyButton]}
                    onPress={async () => {
                      try {
                        await verifyTwilioOTP(formData.aadhaarOtp.input, TWILIO_CONFIG.verifiedNumber)
                        setFormData((p) => ({
                          ...p,
                          aadhaarOtp: { ...p.aadhaarOtp, phase: "verified" },
                        }))
                        Alert.alert("Verified", "OTP verified. You can continue.")
                      } catch (e) {
                        Alert.alert("Invalid OTP", e.message || "Please try again.")
                      }
                    }}
                    accessibilityLabel="Verify OTP"
                  >
                    <Ionicons name="checkmark" size={16} color={COLORS.white} />
                    <Text style={styles.verifyButtonText}>Verify</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.inputContainer}>
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Passport Number</Text>
            <View
              style={[
                styles.inputWithIcon,
                focusedInput === "passport" && styles.inputFocused,
                errors.passportNumber && styles.inputError,
              ]}
            >
              <TextInput
                style={styles.input}
                placeholder="Enter Passport Number"
                placeholderTextColor={COLORS.gray}
                value={formData.passportNumber}
                onChangeText={(text) => setFormData({ ...formData, passportNumber: text.toUpperCase() })}
                onFocus={() => setFocusedInput("passport")}
                onBlur={() => setFocusedInput(null)}
                autoCapitalize="characters"
                accessibilityLabel="Passport number input"
              />
              <Ionicons name="shield-checkmark" size={20} color={COLORS.primary} />
            </View>
            {errors.passportNumber && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={16} color={COLORS.error} />
                <Text style={styles.errorText}>{errors.passportNumber}</Text>
              </View>
            )}
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Country of Issuance</Text>
            <View
              style={[
                styles.inputWithIcon,
                focusedInput === "country" && styles.inputFocused,
                errors.countryOfIssuance && styles.inputError,
              ]}
            >
              <TextInput
                style={styles.input}
                placeholder="Country of Issuance"
                placeholderTextColor={COLORS.gray}
                value={formData.countryOfIssuance}
                onChangeText={(text) => setFormData({ ...formData, countryOfIssuance: text })}
                onFocus={() => setFocusedInput("country")}
                onBlur={() => setFocusedInput(null)}
                accessibilityLabel="Country of issuance input"
              />
              <Ionicons name="location" size={20} color={COLORS.primary} />
            </View>
            {errors.countryOfIssuance && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={16} color={COLORS.error} />
                <Text style={styles.errorText}>{errors.countryOfIssuance}</Text>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  )

  const renderItineraryStep = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Ionicons name="map" size={32} color={COLORS.primary} />
        <Text style={styles.stepTitle}>Trip Itinerary</Text>
        <Text style={styles.stepSubtitle}>
          Share your travel plans to help us ensure your safety and provide better assistance.
        </Text>
      </View>

      <View style={styles.inputContainer}>
        <View style={styles.inputWrapper}>
          <Text style={styles.inputLabel}>Destination</Text>
          <View
            style={[
              styles.inputWithIcon,
              focusedInput === "destination" && styles.inputFocused,
              errors.destination && styles.inputError,
            ]}
          >
            <TextInput
              style={styles.input}
              placeholder="Where are you traveling?"
              placeholderTextColor={COLORS.gray}
              value={formData.destination}
              onChangeText={(text) => setFormData({ ...formData, destination: text })}
              onFocus={() => setFocusedInput("destination")}
              onBlur={() => setFocusedInput(null)}
              accessibilityLabel="Destination input"
            />
            <Ionicons name="location" size={20} color={COLORS.primary} />
          </View>
          {errors.destination && (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={16} color={COLORS.error} />
              <Text style={styles.errorText}>{errors.destination}</Text>
            </View>
          )}
        </View>

        <View style={styles.inputWrapper}>
          <Text style={styles.inputLabel}>Start Date & Time</Text>

          {Platform.OS === "web" ? (
            <View
              style={[
                styles.inputWithIcon,
                focusedInput === "startDate" && styles.inputFocused,
                errors.startDate && styles.inputError,
              ]}
            >
              <input
                type="datetime-local"
                value={formData.startDate ? new Date(formData.startDate).toISOString().slice(0, 16) : ""}
                onChange={(e) => {
                  const value = e.target.value
                  if (value) {
                    const iso = new Date(value).toISOString()
                    setFormData({ ...formData, startDate: iso })
                    setErrors((prev) => ({ ...prev, startDate: undefined }))
                  }
                }}
                onFocus={() => setFocusedInput("startDate")}
                onBlur={() => setFocusedInput(null)}
                min={new Date().toISOString().slice(0, 16)}
                style={{
                  flex: 1,
                  fontSize: 16,
                  color: COLORS.secondary,
                  fontWeight: "500",
                  border: "none",
                  outline: "none",
                  backgroundColor: "transparent",
                }}
              />
              <Ionicons name="calendar" size={20} color={COLORS.primary} />
            </View>
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                setFocusedInput("startDate")
                const base = formData.startDate ? new Date(formData.startDate) : new Date()
                setTempStartDate(base)
                if (Platform.OS === "android") {
                  setShowStartDatePickerAndroid(true)
                } else {
                  setShowStartPicker(true)
                }
              }}
              accessibilityLabel="Open start date and time picker"
            >
              <View
                style={[
                  styles.inputWithIcon,
                  focusedInput === "startDate" && styles.inputFocused,
                  errors.startDate && styles.inputError,
                ]}
              >
                <Text style={styles.input}>
                  {formData.startDate ? formatDisplayDate(new Date(formData.startDate)) : "Select date & time"}
                </Text>
                <Ionicons name="calendar" size={20} color={COLORS.primary} />
              </View>
            </TouchableOpacity>
          )}

          {errors.startDate && (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle" size={16} color={COLORS.error} />
              <Text style={styles.errorText}>{errors.startDate}</Text>
            </View>
          )}
        </View>

        {Platform.OS === "android" && showStartDatePickerAndroid && (
          <DateTimePicker
            value={tempStartDate}
            mode="date"
            display="default"
            minimumDate={new Date()}
            onChange={(event, selectedDate) => {
              setShowStartDatePickerAndroid(false)
              if (event.type === "set" && selectedDate) {
                const d = new Date(selectedDate)
                const h = tempStartDate.getHours()
                const m = tempStartDate.getMinutes()
                d.setHours(h, m, 0, 0)
                setTempStartDate(d)
                setShowStartTimePickerAndroid(true)
              } else {
                setFocusedInput(null)
              }
            }}
          />
        )}

        {Platform.OS === "android" && showStartTimePickerAndroid && (
          <DateTimePicker
            value={tempStartDate}
            mode="time"
            display="default"
            onChange={async (event, selectedTime) => {
              setShowStartTimePickerAndroid(false)
              setFocusedInput(null)
              if (event.type === "set" && selectedTime) {
                const d = new Date(tempStartDate)
                d.setHours(selectedTime.getHours(), selectedTime.getMinutes(), 0, 0)
                const iso = d.toISOString()
                setFormData({ ...formData, startDate: iso })
                try {
                  await AsyncStorage.setItem("startDate", iso)
                } catch {}
                setErrors((prev) => ({ ...prev, startDate: undefined }))
              }
            }}
          />
        )}

        {showStartPicker && Platform.OS === "ios" && (
          <View style={styles.pickerOverlay}>
            <TouchableOpacity
              style={styles.pickerBackdrop}
              activeOpacity={1}
              onPress={() => {
                setFocusedInput(null)
                setShowStartPicker(false)
              }}
            />
            <View style={styles.pickerSheet}>
              <View style={styles.pickerHeader}>
                <Text style={styles.pickerTitle}>Select start date & time</Text>
                <View style={styles.pickerActions}>
                  <TouchableOpacity
                    onPress={() => {
                      setFocusedInput(null)
                      setShowStartPicker(false)
                    }}
                    accessibilityLabel="Cancel date selection"
                  >
                    <Text style={styles.pickerActionText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={async () => {
                      const iso = tempStartDate.toISOString()
                      setFormData({ ...formData, startDate: iso })
                      try {
                        await AsyncStorage.setItem("startDate", iso)
                      } catch {}
                      setErrors((prev) => ({ ...prev, startDate: undefined }))
                      setFocusedInput(null)
                      setShowStartPicker(false)
                    }}
                    accessibilityLabel="Confirm date selection"
                  >
                    <Text style={[styles.pickerActionText, styles.pickerActionPrimary]}>Done</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <DateTimePicker
                value={tempStartDate}
                mode="datetime"
                display="spinner"
                minimumDate={new Date()}
                onChange={(event, date) => {
                  if (date) setTempStartDate(date)
                }}
                style={styles.pickerControl}
              />
            </View>
          </View>
        )}

        <View style={styles.sectionWrapper}>
          <Text style={styles.sectionLabel}>Travel Mode</Text>
          <View style={styles.travelModeContainer}>
            {[
              { key: "flight", icon: "airplane", label: "Flight" },
              { key: "car", icon: "car", label: "Car" },
              { key: "train", icon: "train", label: "Train" },
              { key: "bus", icon: "bus", label: "Bus" },
            ].map((mode) => (
              <TouchableOpacity
                key={mode.key}
                style={[styles.travelModeOption, formData.travelMode === mode.key && styles.travelModeActive]}
                onPress={() => setFormData({ ...formData, travelMode: mode.key })}
                activeOpacity={0.8}
                accessibilityLabel={`Select ${mode.label} as travel mode`}
              >
                <Ionicons
                  name={mode.icon}
                  size={24}
                  color={formData.travelMode === mode.key ? COLORS.white : COLORS.primary}
                />
                <Text style={[styles.travelModeText, formData.travelMode === mode.key && styles.travelModeActiveText]}>
                  {mode.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.sectionWrapper}>
          <Text style={styles.sectionLabel}>Booking Details (Optional)</Text>
          {formData.bookings.map((booking, index) => (
            <View key={index} style={styles.bookingCard}>
              <View style={styles.bookingCardHeader}>
                <Ionicons name="ticket" size={20} color={COLORS.primary} />
                <Text style={styles.bookingCardTitle}>Booking {index + 1}</Text>
              </View>
              <TextInput
                style={styles.input}
                placeholder="Booking ID / Reference Number"
                placeholderTextColor={COLORS.gray}
                value={booking.bookingId}
                onChangeText={(text) => updateBooking(index, "bookingId", text)}
                accessibilityLabel={`Booking ${index + 1} ID input`}
              />
              <TextInput
                style={[styles.input, styles.notesInput]}
                placeholder="Additional notes (optional)"
                placeholderTextColor={COLORS.gray}
                value={booking.notes}
                onChangeText={(text) => updateBooking(index, "notes", text)}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                accessibilityLabel={`Booking ${index + 1} notes input`}
              />
            </View>
          ))}

          <TouchableOpacity
            style={styles.addButton}
            onPress={addBooking}
            activeOpacity={0.8}
            accessibilityLabel="Add another booking"
          >
            <Ionicons name="add-circle" size={20} color={COLORS.primary} />
            <Text style={styles.addButtonText}>Add Another Booking</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )

  const renderContactsStep = () => (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <Ionicons name="people" size={32} color={COLORS.primary} />
        <Text style={styles.stepTitle}>Emergency Contacts</Text>
        <Text style={styles.stepSubtitle}>
          Add trusted contacts who will be notified in case of emergencies during your trip.
        </Text>
      </View>

      <View style={styles.inputContainer}>
        {formData.contacts.map((contact, index) => (
          <View key={index} style={styles.contactCard}>
            <View style={styles.contactCardHeader}>
              <Ionicons name="person-circle" size={24} color={COLORS.primary} />
              <Text style={styles.contactCardTitle}>Emergency Contact {index + 1}</Text>
              {contact.verified && (
                <View style={styles.verifiedBadge}>
                  <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                  <Text style={styles.verifiedBadgeText}>Verified</Text>
                </View>
              )}
            </View>

            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Contact Name</Text>
              <TextInput
                style={[styles.input, errors[`contact_${index}_name`] && styles.inputError]}
                placeholder="Full name of emergency contact"
                placeholderTextColor={COLORS.gray}
                value={contact.name}
                onChangeText={(text) => updateContact(index, "name", text)}
                accessibilityLabel={`Contact ${index + 1} name input`}
              />
              {errors[`contact_${index}_name`] && (
                <View style={styles.errorContainer}>
                  <Ionicons name="alert-circle" size={16} color={COLORS.error} />
                  <Text style={styles.errorText}>{errors[`contact_${index}_name`]}</Text>
                </View>
              )}
            </View>

            <View style={styles.phoneContainer}>
              <View style={styles.phoneInputWrapper}>
                <Text style={styles.inputLabel}>Phone Number</Text>
                <TextInput
                  style={[styles.input, styles.phoneInput, errors[`contact_${index}_phone`] && styles.inputError]}
                  placeholder="10-digit mobile number"
                  placeholderTextColor={COLORS.gray}
                  value={contact.phone}
                  onChangeText={(text) => updateContact(index, "phone", text)}
                  keyboardType="phone-pad"
                  maxLength={10}
                  accessibilityLabel={`Contact ${index + 1} phone input`}
                />
                {errors[`contact_${index}_phone`] && (
                  <View style={styles.errorContainer}>
                    <Ionicons name="alert-circle" size={16} color={COLORS.error} />
                    <Text style={styles.errorText}>{errors[`contact_${index}_phone`]}</Text>
                  </View>
                )}
              </View>

              {!contact.verified && (
                <TouchableOpacity
                  style={[
                    styles.otpButton,
                    (!contact.phone || !validatePhone(contact.phone)) && styles.otpButtonDisabled,
                  ]}
                  onPress={() => sendContactOTP(index)}
                  disabled={!contact.phone || !validatePhone(contact.phone)}
                  activeOpacity={0.8}
                  accessibilityLabel={`${contact.otpSent ? "Resend" : "Send"} OTP for contact ${index + 1}`}
                >
                  <Ionicons name="shield-checkmark" size={16} color={COLORS.white} />
                  <Text style={styles.otpButtonText}>{contact.otpSent ? "Resend OTP" : "Send OTP"}</Text>
                </TouchableOpacity>
              )}
            </View>

            {contact.otpSent && !contact.verified && (
              <View style={styles.otpContainer}>
                <View style={styles.otpInputWrapper}>
                  <Text style={styles.inputLabel}>Enter OTP</Text>
                  <Text style={styles.otpInfo}>OTP sent to {toE164(contact.phone)}</Text>
                  <TextInput
                    style={styles.otpInput}
                    placeholder="6-digit OTP"
                    placeholderTextColor={COLORS.gray}
                    value={contact.otp}
                    onChangeText={(text) => updateContact(index, "otp", text)}
                    keyboardType="number-pad"
                    maxLength={6}
                    accessibilityLabel={`Contact ${index + 1} OTP input`}
                  />
                </View>
                <TouchableOpacity
                  style={styles.verifyButton}
                  onPress={() => verifyContactOTP(index)}
                  accessibilityLabel={`Verify OTP for contact ${index + 1}`}
                >
                  <Ionicons name="checkmark" size={16} color={COLORS.white} />
                  <Text style={styles.verifyButtonText}>Verify</Text>
                </TouchableOpacity>
              </View>
            )}

            {contact.verified && (
              <View style={styles.verifiedContainer}>
                <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
                <Text style={styles.verifiedText}>Contact verified successfully!</Text>
              </View>
            )}
          </View>
        ))}

        <TouchableOpacity
          style={styles.addButton}
          onPress={addContact}
          activeOpacity={0.8}
          accessibilityLabel="Add another emergency contact"
        >
          <Ionicons name="person-add" size={20} color={COLORS.primary} />
          <Text style={styles.addButtonText}>Add Another Contact</Text>
        </TouchableOpacity>
      </View>
    </View>
  )

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderKYCStep()
      case 2:
        return renderItineraryStep()
      case 3:
        return renderContactsStep()
      default:
        return null
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <View style={styles.header}>{renderProgressBar()}</View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {renderCurrentStep()}
      </ScrollView>

      <View style={styles.navigationContainer}>
        {currentStep > 1 && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={handleBack}
            activeOpacity={0.8}
            accessibilityLabel="Go back to previous step"
          >
            <Ionicons name="chevron-back" size={20} color={COLORS.darkGray} />
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[
            styles.nextButton,
            isLoading && styles.nextButtonDisabled,
            currentStep === 1 && styles.nextButtonFull,
          ]}
          onPress={handleNext}
          disabled={isLoading}
          activeOpacity={0.8}
          accessibilityLabel={currentStep === totalSteps ? "Complete registration" : "Continue to next step"}
        >
          {isLoading && (
            <Animated.View style={styles.loadingSpinner}>
              <Ionicons name="refresh" size={20} color={COLORS.white} />
            </Animated.View>
          )}
          <Text style={styles.nextButtonText}>
            {currentStep === totalSteps
              ? isLoading
                ? "Completing Registration..."
                : "Complete Registration"
              : "Continue"}
          </Text>
          {!isLoading && currentStep < totalSteps && <Ionicons name="chevron-forward" size={20} color={COLORS.white} />}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

function pad2(n) {
  return n.toString().padStart(2, "0")
}
function formatDisplayDate(d) {
  try {
    const day = pad2(d.getDate())
    const month = pad2(d.getMonth() + 1)
    const year = d.getFullYear()
    const hh = pad2(d.getHours())
    const mm = pad2(d.getMinutes())
    return `${day}/${month}/${year} ${hh}:${mm}`
  } catch {
    return "Select date & time"
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingHorizontal: 24,
    paddingBottom: 24,
    backgroundColor: COLORS.white,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  progressContainer: {
    alignItems: "center",
  },
  progressTrack: {
    width: width * 0.7,
    height: 4,
    backgroundColor: COLORS.lightGray,
    borderRadius: 2,
    marginBottom: 20,
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  progressSteps: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: width * 0.8,
  },
  progressStepContainer: {
    alignItems: "center",
  },
  progressCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.lightGray,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: COLORS.gray,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  progressCompleted: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  progressActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  progressNumber: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.gray,
  },
  progressActiveText: {
    color: COLORS.white,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.gray,
    marginTop: 8,
    textAlign: "center",
  },
  progressLabelActive: {
    color: COLORS.primary,
  },
  progressLabelCompleted: {
    color: COLORS.success,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  stepContainer: {
    paddingVertical: 32,
  },
  stepHeader: {
    alignItems: "center",
    marginBottom: 32,
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: COLORS.secondary,
    marginTop: 12,
    marginBottom: 8,
    textAlign: "center",
  },
  stepSubtitle: {
    fontSize: 16,
    color: COLORS.gray,
    textAlign: "center",
    lineHeight: 24,
    paddingHorizontal: 16,
  },
  toggleContainer: {
    flexDirection: "row",
    backgroundColor: COLORS.lightGray,
    borderRadius: 16,
    padding: 6,
    marginBottom: 32,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  toggleOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 8,
  },
  toggleActive: {
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  toggleText: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.gray,
  },
  toggleActiveText: {
    color: COLORS.white,
  },
  inputContainer: {
    gap: 24,
  },
  inputWrapper: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.secondary,
    marginBottom: 4,
  },
  inputWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderWidth: 2,
    borderColor: COLORS.lightGray,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    gap: 12,
  },
  inputFocused: {
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.2,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: COLORS.secondary,
    fontWeight: "500",
  },
  inputError: {
    borderColor: COLORS.error,
    backgroundColor: "#fef2f2",
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 14,
    fontWeight: "500",
  },
  otpInfo: {
    fontSize: 14,
    color: COLORS.gray,
    fontStyle: "italic",
    marginBottom: 8,
  },
  dateRow: { flexDirection: "column" },
  dateInput: { flex: 1 },
  sectionWrapper: {
    gap: 16,
  },
  sectionLabel: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.secondary,
  },
  travelModeContainer: {
    flexDirection: "row",
    gap: 12,
  },
  travelModeOption: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.lightGray,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    gap: 8,
  },
  travelModeActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.3,
  },
  travelModeText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.gray,
  },
  travelModeActiveText: {
    color: COLORS.white,
  },
  bookingCard: {
    backgroundColor: COLORS.white,
    padding: 24,
    borderRadius: 20,
    gap: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  bookingCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  bookingCardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.secondary,
  },
  notesInput: {
    height: 80,
    textAlignVertical: "top",
    paddingTop: 16,
  },
  contactCard: {
    backgroundColor: COLORS.white,
    padding: 24,
    borderRadius: 20,
    gap: 20,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  contactCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  contactCardTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.secondary,
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.success,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  verifiedBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.white,
  },
  phoneContainer: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  phoneInputWrapper: {
    flex: 1,
  },
  phoneInput: {
    flex: 1,
  },
  otpButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderRadius: 16,
    minWidth: 120,
    justifyContent: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  otpButtonDisabled: {
    backgroundColor: COLORS.gray,
    shadowOpacity: 0,
  },
  otpButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "600",
  },
  otpContainer: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-end",
  },
  otpInputWrapper: {
    flex: 1,
  },
  otpInput: {
    backgroundColor: COLORS.lightGray,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 12,
    fontSize: 18,
    textAlign: "center",
    letterSpacing: 8,
    fontWeight: "700",
    color: COLORS.secondary,
    borderWidth: 2,
    borderColor: "transparent",
  },
  verifyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.success,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: COLORS.success,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  verifyButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "600",
  },
  verifiedContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#f0fff4",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  verifiedText: {
    color: COLORS.success,
    fontSize: 16,
    fontWeight: "600",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.primary,
    borderStyle: "dashed",
    backgroundColor: COLORS.white,
  },
  addButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: "600",
  },
  navigationContainer: {
    flexDirection: "row",
    paddingHorizontal: 24,
    paddingVertical: 24,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGray,
    gap: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    flex: 1,
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
    backgroundColor: COLORS.lightGray,
    borderWidth: 1,
    borderColor: COLORS.gray,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.darkGray,
  },
  nextButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    flex: 2,
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  nextButtonFull: {
    flex: 1,
  },
  nextButtonDisabled: {
    backgroundColor: COLORS.gray,
    shadowOpacity: 0,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.white,
  },
  loadingSpinner: {
    marginRight: 8,
  },
  pickerOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  pickerBackdrop: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  pickerSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 24,
    overflow: "hidden",
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.secondary,
  },
  pickerActions: {
    flexDirection: "row",
    gap: 16,
  },
  pickerActionText: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.darkGray,
  },
  pickerActionPrimary: {
    color: COLORS.primary,
  },
  pickerControl: {
    backgroundColor: COLORS.white,
  },
})
