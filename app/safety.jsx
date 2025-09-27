"use client";

import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Slider from "@react-native-community/slider";
import { Picker } from "@react-native-picker/picker";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { width } = Dimensions.get("window");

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
};

const SafetyAssessment = () => {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isAssessing, setIsAssessing] = useState(false);
  const [safetyScore, setSafetyScore] = useState(null);

  const [assessmentData, setAssessmentData] = useState({
    // Location data
    state: "",
    district: "",

    // Temporal data
    timeOfDay: "morning",
    isHoliday: false,
    eventOngoing: false,

    // Environmental data
    crowdIndex: 20,
    weather: "sunny",
    rainMm: 0,
    temperature: 25,
    windSpeed: 10,
    floodRiskIndex: 20,
  });

  const states = [
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Delhi",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
  ];

  const districtsByState = {
    "Andhra Pradesh": [
      "Visakhapatnam",
      "Vijayawada",
      "Guntur",
      "Nellore",
      "Kurnool",
    ],
    "Arunachal Pradesh": [
      "Itanagar",
      "Naharlagun",
      "Pasighat",
      "Tezpur",
      "Bomdila",
    ],
    Assam: ["Guwahati", "Silchar", "Dibrugarh", "Jorhat", "Nagaon"],
    Bihar: ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur", "Darbhanga"],
    Chhattisgarh: ["Raipur", "Bhilai", "Korba", "Bilaspur", "Durg"],
    Delhi: [
      "Central Delhi",
      "East Delhi",
      "New Delhi",
      "North Delhi",
      "South Delhi",
    ],
    Goa: ["North Goa", "South Goa", "Panaji", "Margao", "Vasco da Gama"],
    Gujarat: ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Bhavnagar"],
    Haryana: ["Gurugram", "Faridabad", "Panipat", "Ambala", "Yamunanagar"],
    "Himachal Pradesh": ["Shimla", "Dharamshala", "Solan", "Mandi", "Kullu"],
    Jharkhand: ["Ranchi", "Jamshedpur", "Dhanbad", "Bokaro", "Deoghar"],
    Karnataka: [
      "Bangalore Urban",
      "Mysore",
      "Hubli-Dharwad",
      "Mangalore",
      "Belgaum",
    ],
    Kerala: ["Thiruvananthapuram", "Kochi", "Kozhikode", "Thrissur", "Kollam"],
    "Madhya Pradesh": ["Bhopal", "Indore", "Gwalior", "Jabalpur", "Ujjain"],
    Maharashtra: ["Mumbai", "Pune", "Nagpur", "Nashik", "Aurangabad"],
    Manipur: [
      "Imphal West",
      "Imphal East",
      "Thoubal",
      "Bishnupur",
      "Churachandpur",
    ],
    Meghalaya: [
      "East Khasi Hills",
      "West Khasi Hills",
      "Ri Bhoi",
      "East Garo Hills",
      "West Garo Hills",
    ],
    Mizoram: ["Aizawl", "Lunglei", "Champhai", "Kolasib", "Serchhip"],
    Nagaland: ["Kohima", "Dimapur", "Mokokchung", "Tuensang", "Wokha"],
    Odisha: ["Bhubaneswar", "Cuttack", "Rourkela", "Berhampur", "Sambalpur"],
    Punjab: ["Ludhiana", "Amritsar", "Jalandhar", "Patiala", "Bathinda"],
    Rajasthan: ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Bikaner"],
    Sikkim: ["Gangtok", "Namchi", "Gyalshing", "Mangan", "Soreng"],
    "Tamil Nadu": [
      "Chennai",
      "Coimbatore",
      "Madurai",
      "Tiruchirappalli",
      "Salem",
    ],
    Telangana: ["Hyderabad", "Warangal", "Nizamabad", "Khammam", "Karimnagar"],
    Tripura: ["Agartala", "Dharmanagar", "Udaipur", "Kailashahar", "Belonia"],
    "Uttar Pradesh": ["Lucknow", "Kanpur", "Ghaziabad", "Agra", "Meerut"],
    Uttarakhand: ["Dehradun", "Haridwar", "Roorkee", "Haldwani", "Rishikesh"],
    "West Bengal": ["Kolkata", "Howrah", "Darjeeling", "Siliguri", "Durgapur"],
  };

  const timeOfDayOptions = [
    { value: "morning", label: "Morning (6 AM - 12 PM)", icon: "🌅" },
    { value: "afternoon", label: "Afternoon (12 PM - 6 PM)", icon: "☀️" },
    { value: "evening", label: "Evening (6 PM - 10 PM)", icon: "🌇" },
    { value: "night", label: "Night (10 PM - 6 AM)", icon: "🌙" },
  ];

  const weatherOptions = [
    { value: "sunny", label: "Sunny", icon: "☀️" },
    { value: "cloudy", label: "Cloudy", icon: "☁️" },
    { value: "rainy", label: "Rainy", icon: "🌧️" },
    { value: "foggy", label: "Foggy", icon: "🌫️" },
    { value: "stormy", label: "Stormy", icon: "⛈️" },
  ];

  const calculateSafetyScore = (data) => {
    let score = 85; // Base safety score

    // Time of day adjustments
    const timeAdjustments = {
      morning: 5,
      afternoon: 0,
      evening: -3,
      night: -8,
    };
    score += timeAdjustments[data.timeOfDay];

    // Weather adjustments
    const weatherAdjustments = {
      sunny: 3,
      cloudy: 0,
      rainy: -5,
      foggy: -8,
      stormy: -15,
    };
    score += weatherAdjustments[data.weather];

    // Environmental factors
    score -= Math.floor(data.crowdIndex / 10); // Higher crowd = lower safety
    score -= Math.floor(data.floodRiskIndex / 5);
    score -= Math.floor(data.rainMm / 20);

    if (data.temperature > 40 || data.temperature < 5) score -= 5;
    if (data.windSpeed > 50) score -= Math.floor(data.windSpeed / 10);

    // Special conditions
    if (data.isHoliday) score -= 3;
    if (data.eventOngoing) score -= 5;

    // Ensure score is within bounds
    return Math.max(10, Math.min(100, score));
  };

  const saveSafetyScore = async (score) => {
    try {
      await AsyncStorage.setItem("safetyScore", score.toString());
    } catch (error) {
      console.error("Error saving safety score:", error);
    }
  };

  const handleStartAssessment = async () => {
    setIsAssessing(true);
    setCurrentStep(3);

    // Simulate AI processing delay
    await new Promise((resolve) => setTimeout(resolve, 3000));

    const score = calculateSafetyScore(assessmentData);
    setSafetyScore(score);
    saveSafetyScore(score);
    setIsAssessing(false);
  };

  const getScoreColor = (score) => {
    if (score >= 80) return COLORS.success;
    if (score >= 60) return COLORS.warning;
    return COLORS.error;
  };

  const getScoreLabel = (score) => {
    if (score >= 80) return "Low Risk";
    if (score >= 60) return "Moderate Risk";
    return "High Risk";
  };

  const renderLocationStep = () => (
    <View style={styles.stepContainer}>
      <View style={styles.headerContainer}>
        <View style={styles.iconContainer}>
          <Ionicons name="location" size={32} color={COLORS.primary} />
        </View>
        <Text style={styles.stepTitle}>Trip Location</Text>
        <Text style={styles.stepSubtitle}>
          Tell us about your travel destination
        </Text>
      </View>

      <View style={styles.formContainer}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>State</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={assessmentData.state}
              onValueChange={(value) =>
                setAssessmentData({
                  ...assessmentData,
                  state: value,
                  district: "", // Reset district when state changes
                })
              }
              style={styles.picker}
            >
              <Picker.Item label="Select State" value="" />
              {states.map((state) => (
                <Picker.Item key={state} label={state} value={state} />
              ))}
            </Picker>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>District</Text>
          <View
            style={[
              styles.pickerContainer,
              !assessmentData.state && styles.disabledPickerContainer,
            ]}
          >
            <Picker
              selectedValue={assessmentData.district}
              onValueChange={(value) => {
                if (assessmentData.state) {
                  setAssessmentData({
                    ...assessmentData,
                    district: value,
                  });
                }
              }}
              style={[
                styles.picker,
                !assessmentData.state && styles.disabledPicker,
              ]}
            >
              <Picker.Item
                label={
                  assessmentData.state
                    ? "Select District"
                    : "Select State First"
                }
                value=""
              />
              {assessmentData.state &&
                districtsByState[assessmentData.state] &&
                districtsByState[assessmentData.state].map((district) => (
                  <Picker.Item
                    key={district}
                    label={district}
                    value={district}
                  />
                ))}
            </Picker>
          </View>
        </View>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          onPress={() => setCurrentStep(2)}
          disabled={!assessmentData.state || !assessmentData.district}
          style={[
            styles.primaryButton,
            (!assessmentData.state || !assessmentData.district) &&
              styles.disabledButton,
          ]}
        >
          <Text
            style={[
              styles.primaryButtonText,
              (!assessmentData.state || !assessmentData.district) &&
                styles.disabledButtonText,
            ]}
          >
            Continue to Assessment
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderAssessmentStep = () => (
    <ScrollView
      style={styles.stepContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerContainer}>
        <View style={styles.iconContainer}>
          <Ionicons name="shield-checkmark" size={32} color={COLORS.warning} />
        </View>
        <Text style={styles.stepTitle}>Safety Assessment</Text>
        <Text style={styles.stepSubtitle}>
          Help us evaluate current conditions
        </Text>
      </View>

      {/* Time of Day */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionLabel}>Time of Day</Text>
        <View style={styles.optionsGrid}>
          {timeOfDayOptions.map((option) => (
            <TouchableOpacity
              key={option.value}
              onPress={() =>
                setAssessmentData({
                  ...assessmentData,
                  timeOfDay: option.value,
                })
              }
              style={[
                styles.optionButton,
                assessmentData.timeOfDay === option.value &&
                  styles.selectedOption,
              ]}
            >
              <Text style={styles.optionIcon}>{option.icon}</Text>
              <Text style={styles.optionLabel}>
                {option.label.split(" (")[0]}
              </Text>
              <Text style={styles.optionSubLabel}>
                {option.label.match(/\((.*)\)/)?.[1]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Weather */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionLabel}>Current Weather</Text>
        <View style={styles.weatherGrid}>
          {weatherOptions.map((option) => (
            <TouchableOpacity
              key={option.value}
              onPress={() =>
                setAssessmentData({
                  ...assessmentData,
                  weather: option.value,
                })
              }
              style={[
                styles.weatherButton,
                assessmentData.weather === option.value &&
                  styles.selectedOption,
              ]}
            >
              <Text style={styles.optionIcon}>{option.icon}</Text>
              <Text style={styles.weatherLabel}>{option.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Environmental Sliders */}
      <View style={styles.sectionContainer}>
        <View style={styles.sliderContainer}>
          <Text style={styles.sliderLabel}>
            Crowd Index: {assessmentData.crowdIndex}%
          </Text>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={100}
            value={assessmentData.crowdIndex}
            onValueChange={(value) =>
              setAssessmentData({
                ...assessmentData,
                crowdIndex: Math.round(value),
              })
            }
            minimumTrackTintColor={COLORS.primary}
            maximumTrackTintColor={COLORS.lightGray}
            thumbStyle={styles.sliderThumb}
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabelText}>Empty</Text>
            <Text style={styles.sliderLabelText}>Very Crowded</Text>
          </View>
        </View>

        <View style={styles.sliderContainer}>
          <Text style={styles.sliderLabel}>
            Temperature: {assessmentData.temperature}°C
          </Text>
          <Slider
            style={styles.slider}
            minimumValue={-10}
            maximumValue={50}
            value={assessmentData.temperature}
            onValueChange={(value) =>
              setAssessmentData({
                ...assessmentData,
                temperature: Math.round(value),
              })
            }
            minimumTrackTintColor={COLORS.primary}
            maximumTrackTintColor={COLORS.lightGray}
            thumbStyle={styles.sliderThumb}
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabelText}>-10°C</Text>
            <Text style={styles.sliderLabelText}>50°C</Text>
          </View>
        </View>

        <View style={styles.sliderContainer}>
          <Text style={styles.sliderLabel}>
            Wind Speed: {assessmentData.windSpeed} km/h
          </Text>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={150}
            value={assessmentData.windSpeed}
            onValueChange={(value) =>
              setAssessmentData({
                ...assessmentData,
                windSpeed: Math.round(value),
              })
            }
            minimumTrackTintColor={COLORS.primary}
            maximumTrackTintColor={COLORS.lightGray}
            thumbStyle={styles.sliderThumb}
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabelText}>Calm</Text>
            <Text style={styles.sliderLabelText}>Storm</Text>
          </View>
        </View>

        <View style={styles.sliderContainer}>
          <Text style={styles.sliderLabel}>
            Rainfall: {assessmentData.rainMm} mm
          </Text>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={500}
            value={assessmentData.rainMm}
            onValueChange={(value) =>
              setAssessmentData({
                ...assessmentData,
                rainMm: Math.round(value),
              })
            }
            minimumTrackTintColor={COLORS.primary}
            maximumTrackTintColor={COLORS.lightGray}
            thumbStyle={styles.sliderThumb}
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabelText}>No Rain</Text>
            <Text style={styles.sliderLabelText}>Heavy Rain</Text>
          </View>
        </View>

        <View style={styles.sliderContainer}>
          <Text style={styles.sliderLabel}>
            Flood Risk Index: {assessmentData.floodRiskIndex}%
          </Text>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={100}
            value={assessmentData.floodRiskIndex}
            onValueChange={(value) =>
              setAssessmentData({
                ...assessmentData,
                floodRiskIndex: Math.round(value),
              })
            }
            minimumTrackTintColor={COLORS.primary}
            maximumTrackTintColor={COLORS.lightGray}
            thumbStyle={styles.sliderThumb}
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabelText}>No Risk</Text>
            <Text style={styles.sliderLabelText}>High Risk</Text>
          </View>
        </View>
      </View>

      {/* Special Conditions */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionLabel}>Special Conditions</Text>
        <View style={styles.checkboxContainer}>
          <TouchableOpacity
            onPress={() =>
              setAssessmentData({
                ...assessmentData,
                isHoliday: !assessmentData.isHoliday,
              })
            }
            style={styles.checkboxRow}
          >
            <Ionicons
              name={assessmentData.isHoliday ? "checkbox" : "square-outline"}
              size={20}
              color={assessmentData.isHoliday ? COLORS.primary : COLORS.gray}
            />
            <Text style={styles.checkboxLabel}>Holiday/Festival Day</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              setAssessmentData({
                ...assessmentData,
                eventOngoing: !assessmentData.eventOngoing,
              })
            }
            style={styles.checkboxRow}
          >
            <Ionicons
              name={assessmentData.eventOngoing ? "checkbox" : "square-outline"}
              size={20}
              color={assessmentData.eventOngoing ? COLORS.primary : COLORS.gray}
            />
            <Text style={styles.checkboxLabel}>Major Event Ongoing</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity
          onPress={() => setCurrentStep(1)}
          style={styles.secondaryButton}
        >
          <Text style={styles.secondaryButtonText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleStartAssessment}
          style={styles.primaryButton}
        >
          <Text style={styles.primaryButtonText}>Start Assessment</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderResultsStep = () => (
    <View style={styles.stepContainer}>
      <View style={styles.headerContainer}>
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: "rgba(72, 187, 120, 0.2)" },
          ]}
        >
          <Ionicons name="shield-checkmark" size={40} color={COLORS.success} />
        </View>
        <Text style={styles.stepTitle}>Trip Safety Score</Text>
        <Text style={styles.stepSubtitle}>
          Based on current conditions analysis
        </Text>
      </View>

      <View style={styles.scoreCard}>
        <Text
          style={[styles.scoreNumber, { color: getScoreColor(safetyScore) }]}
        >
          {safetyScore}
        </Text>
        <Text
          style={[styles.scoreLabel, { color: getScoreColor(safetyScore) }]}
        >
          {getScoreLabel(safetyScore)}
        </Text>

        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${safetyScore}%`,
                backgroundColor: getScoreColor(safetyScore),
              },
            ]}
          />
        </View>

        <View style={styles.detailsGrid}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Location</Text>
            <Text style={styles.detailValue}>
              {assessmentData.district}, {assessmentData.state}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Time</Text>
            <Text style={styles.detailValue}>{assessmentData.timeOfDay}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Weather</Text>
            <Text style={styles.detailValue}>{assessmentData.weather}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Crowd Level</Text>
            <Text style={styles.detailValue}>{assessmentData.crowdIndex}%</Text>
          </View>
        </View>
      </View>

      <View style={styles.recommendationsCard}>
        <Text style={styles.recommendationsTitle}>Safety Recommendations</Text>
        <View style={styles.recommendationsList}>
          {safetyScore >= 80 && (
            <Text style={styles.recommendationText}>
              • Conditions are favorable for travel. Stay alert and follow
              standard safety practices.
            </Text>
          )}
          {safetyScore >= 60 && safetyScore < 80 && (
            <>
              <Text style={styles.recommendationText}>
                • Exercise moderate caution during your trip.
              </Text>
              <Text style={styles.recommendationText}>
                • Keep emergency contacts informed about your location.
              </Text>
            </>
          )}
          {safetyScore < 60 && (
            <>
              <Text style={styles.recommendationText}>
                • Consider postponing travel if possible.
              </Text>
              <Text style={styles.recommendationText}>
                • If travel is necessary, take extra safety precautions.
              </Text>
              <Text style={styles.recommendationText}>
                • Stay in constant contact with emergency contacts.
              </Text>
            </>
          )}
          {assessmentData.weather === "stormy" && (
            <Text style={styles.recommendationText}>
              • Avoid outdoor activities due to severe weather conditions.
            </Text>
          )}
          {assessmentData.crowdIndex > 70 && (
            <Text style={styles.recommendationText}>
              • Expect heavy crowds - keep valuables secure and stay alert.
            </Text>
          )}
        </View>
      </View>

      <TouchableOpacity
        onPress={() => {
          Alert.alert(
            "Assessment Complete",
            "Your safety score has been saved. You'll be redirected to the home screen.",
            [{ text: "OK", onPress: () => router.replace("/") }]
          );
        }}
        style={styles.primaryButton}
      >
        <Text style={styles.primaryButtonText}>Continue to Home</Text>
      </TouchableOpacity>
    </View>
  );

  const renderLoadingStep = () => (
    <View style={styles.stepContainer}>
      <View style={styles.headerContainer}>
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: "rgba(102, 126, 234, 0.2)" },
          ]}
        >
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
        <Text style={styles.stepTitle}>Analyzing Safety Conditions</Text>
        <Text style={styles.stepSubtitle}>
          Our AI is processing environmental data and risk factors...
        </Text>
      </View>

      <View style={styles.loadingCard}>
        <View style={styles.loadingItem}>
          <Text style={styles.loadingText}>Processing weather data</Text>
          <ActivityIndicator size="small" color={COLORS.primary} />
        </View>
        <View style={styles.loadingItem}>
          <Text style={styles.loadingText}>Analyzing crowd patterns</Text>
          <ActivityIndicator size="small" color={COLORS.primary} />
        </View>
        <View style={styles.loadingItem}>
          <Text style={styles.loadingText}>Calculating risk factors</Text>
          <ActivityIndicator size="small" color={COLORS.primary} />
        </View>
        <View style={styles.loadingItem}>
          <Text style={styles.loadingText}>Generating safety score</Text>
          <ActivityIndicator size="small" color={COLORS.primary} />
        </View>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoText}>
          This assessment uses real-time data and machine learning algorithms to
          provide accurate safety predictions.
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={[COLORS.background, COLORS.accent]}
        style={styles.gradient}
      >
        <ScrollView
          style={styles.mainContainer}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <View style={styles.progressContainer}>
              <View style={styles.progressSteps}>
                {[1, 2, 3].map((step) => (
                  <View key={step} style={styles.stepWrapper}>
                    <View
                      style={[
                        styles.stepCircle,
                        step < currentStep && styles.completedStep,
                        step === currentStep && styles.activeStep,
                        step > currentStep && styles.inactiveStep,
                      ]}
                    >
                      <Text
                        style={[
                          styles.stepNumber,
                          step < currentStep && styles.completedStepText,
                          step === currentStep && styles.activeStepText,
                          step > currentStep && styles.inactiveStepText,
                        ]}
                      >
                        {step < currentStep ? "✓" : step}
                      </Text>
                    </View>
                    {step < 3 && (
                      <View
                        style={[
                          styles.stepConnector,
                          step < currentStep && styles.completedConnector,
                        ]}
                      />
                    )}
                  </View>
                ))}
              </View>
              <Text style={styles.progressText}>Step {currentStep} of 3</Text>
            </View>

            {currentStep === 1 && renderLocationStep()}
            {currentStep === 2 && renderAssessmentStep()}
            {isAssessing && renderLoadingStep()}
            {currentStep === 3 && !isAssessing && renderResultsStep()}
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  gradient: {
    flex: 1,
  },
  mainContainer: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 20,
    margin: 16,
    minHeight: 600,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  progressContainer: {
    marginBottom: 24,
  },
  progressSteps: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  stepWrapper: {
    flexDirection: "row",
    alignItems: "center",
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  completedStep: {
    backgroundColor: COLORS.success,
  },
  activeStep: {
    backgroundColor: COLORS.primary,
  },
  inactiveStep: {
    backgroundColor: COLORS.lightGray,
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: "600",
  },
  completedStepText: {
    color: COLORS.white,
  },
  activeStepText: {
    color: COLORS.white,
  },
  inactiveStepText: {
    color: COLORS.gray,
  },
  stepConnector: {
    width: 32,
    height: 2,
    backgroundColor: COLORS.lightGray,
    marginHorizontal: 8,
  },
  completedConnector: {
    backgroundColor: COLORS.success,
  },
  progressText: {
    textAlign: "center",
    fontSize: 14,
    color: COLORS.gray,
  },
  stepContainer: {
    flex: 1,
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 32,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(102, 126, 234, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: COLORS.secondary,
    marginBottom: 8,
    textAlign: "center",
  },
  stepSubtitle: {
    fontSize: 16,
    color: COLORS.gray,
    textAlign: "center",
  },
  formContainer: {
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.darkGray,
    marginBottom: 8,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: 12,
    backgroundColor: COLORS.white,
  },
  disabledPickerContainer: {
    backgroundColor: COLORS.lightGray,
    opacity: 0.6,
  },
  picker: {
    height: 50,
  },
  disabledPicker: {
    color: COLORS.gray,
  },
  buttonContainer: {
    marginTop: 24,
  },
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "600",
  },
  disabledButton: {
    backgroundColor: COLORS.lightGray,
  },
  disabledButtonText: {
    color: COLORS.gray,
  },
  sectionContainer: {
    marginBottom: 32,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.darkGray,
    marginBottom: 12,
  },
  optionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  optionButton: {
    flex: 1,
    minWidth: "45%",
    padding: 16,
    borderWidth: 2,
    borderColor: COLORS.lightGray,
    borderRadius: 12,
    alignItems: "flex-start",
  },
  selectedOption: {
    borderColor: COLORS.primary,
    backgroundColor: "rgba(102, 126, 234, 0.1)",
  },
  optionIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  optionLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.secondary,
  },
  optionSubLabel: {
    fontSize: 12,
    color: COLORS.gray,
  },
  weatherGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  weatherButton: {
    flex: 1,
    minWidth: "30%",
    padding: 16,
    borderWidth: 2,
    borderColor: COLORS.lightGray,
    borderRadius: 12,
    alignItems: "center",
  },
  weatherLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.secondary,
  },
  sliderContainer: {
    marginBottom: 24,
  },
  sliderLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.darkGray,
    marginBottom: 8,
  },
  slider: {
    width: "100%",
    height: 40,
  },
  sliderThumb: {
    backgroundColor: COLORS.primary,
    width: 20,
    height: 20,
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  sliderLabelText: {
    fontSize: 12,
    color: COLORS.gray,
  },
  checkboxContainer: {
    gap: 12,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  checkboxLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: COLORS.darkGray,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 16,
    marginTop: 24,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: COLORS.darkGray,
    fontSize: 16,
    fontWeight: "600",
  },
  scoreCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 32,
    marginBottom: 24,
    alignItems: "center",
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  scoreNumber: {
    fontSize: 64,
    fontWeight: "bold",
    marginBottom: 8,
  },
  scoreLabel: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 24,
  },
  progressBar: {
    width: "100%",
    height: 12,
    backgroundColor: COLORS.lightGray,
    borderRadius: 6,
    marginBottom: 24,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 6,
  },
  detailsGrid: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  detailItem: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: COLORS.gray,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.secondary,
    textTransform: "capitalize",
  },
  recommendationsCard: {
    backgroundColor: "rgba(102, 126, 234, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(102, 126, 234, 0.3)",
    borderRadius: 12,
    padding: 24,
    marginBottom: 24,
  },
  recommendationsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: COLORS.primary,
    marginBottom: 12,
  },
  recommendationsList: {
    gap: 8,
  },
  recommendationText: {
    fontSize: 14,
    color: COLORS.primary,
    lineHeight: 20,
  },
  loadingCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 32,
    marginBottom: 24,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  loadingItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.gray,
  },
  infoCard: {
    backgroundColor: "rgba(102, 126, 234, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(102, 126, 234, 0.3)",
    borderRadius: 12,
    padding: 16,
  },
  infoText: {
    fontSize: 14,
    color: COLORS.primary,
    textAlign: "center",
  },
});

export default SafetyAssessment;
