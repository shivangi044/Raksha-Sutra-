"use client";

import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { AnimatedCircularProgress } from "react-native-circular-progress";
import { useI18n } from "../utils/i18n";

export default function Index() {
  const router = useRouter();
  const { t } = useI18n();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userName, setUserName] = useState("Traveler");
  const [activeTrip, setActiveTrip] = useState(null);
  const [safetyScore, setSafetyScore] = useState(92);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userAvatar, setUserAvatar] = useState(null);
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalMs: 0,
  });
  const [countdownPercent, setCountdownPercent] = useState(0);
  // Emergency Center state
  const [myPhone, setMyPhone] = useState("");
  const [myInvites, setMyInvites] = useState([]);
  const initialRemainingRef = useRef(1);
  const tripHasStarted = (() => {
    if (!activeTrip?.startDate) return false;
    const ts = new Date(activeTrip.startDate).getTime();
    return isFinite(ts) && Date.now() >= ts;
  })();

  const checkLogin = useCallback(async () => {
    const token = await AsyncStorage.getItem("authToken");
    // Prefer explicit userName, fallback to name saved in userProfile, then default
    let nameFromKey = await AsyncStorage.getItem("userName");
    let nameFromProfile = null;
    try {
      const profileRaw = await AsyncStorage.getItem("userProfile");
      if (profileRaw) {
        const profile = JSON.parse(profileRaw);
        nameFromProfile = profile?.name || null;
        setUserAvatar(profile?.avatar || null);
      } else {
        setUserAvatar(null);
      }
    } catch {
      setUserAvatar(null);
    }
    const name = nameFromKey || nameFromProfile || "Traveler";
    const loggedIn = !!token;
    setIsLoggedIn(loggedIn);
    setUserName(name);

    // Load safety score from AsyncStorage
    try {
      const storedSafetyScore = await AsyncStorage.getItem("safetyScore");
      if (storedSafetyScore) {
        setSafetyScore(parseInt(storedSafetyScore));
      }
    } catch (e) {
      console.log("Error loading safety score:", e);
    }

    // Mock logic: read any previously stored trip; do not auto-create one
    if (loggedIn) {
      try {
        const stored = await AsyncStorage.getItem("activeTrip");
        setActiveTrip(stored ? JSON.parse(stored) : null);
      } catch (e) {
        setActiveTrip(null);
      }
    } else {
      setActiveTrip(null);
    }
    setCheckingAuth(false);
  }, []);

  useEffect(() => {
    checkLogin();
  }, [checkLogin]);

  useFocusEffect(
    useCallback(() => {
      // Re-check auth each time Home gains focus
      checkLogin();
      loadEmergencyContext();
    }, [checkLogin])
  );

  const handleLogout = async () => {
    await AsyncStorage.removeItem("authToken");
    await AsyncStorage.removeItem("userName");
    setIsLoggedIn(false);
    setActiveTrip(null);
    setMenuOpen(false);
    // Navigate back to Sign In page
    try {
      router.replace("/login");
    } catch {
      router.push("/login");
    }
  };

  const handleLogin = async () => {
    await AsyncStorage.setItem("authToken", "mock-token-123");
    await AsyncStorage.setItem("userName", "Alex Johnson");
    setIsLoggedIn(true);
    setUserName("Alex Johnson");
  };

  const loadEmergencyContext = useCallback(async () => {
    try {
      const phone = (await AsyncStorage.getItem("emerMyPhone")) || "";
      setMyPhone(phone);
      const raw = (await AsyncStorage.getItem("emerInvites")) || "[]";
      const list = JSON.parse(raw);
      // Mock: show all invites regardless of number
      const all = Array.isArray(list) ? list : [];
      setMyInvites(all);
    } catch {
      setMyInvites([]);
    }
  }, []);

  useEffect(() => {
    loadEmergencyContext();
  }, [loadEmergencyContext]);

  // Delete current (mock) trip
  const deleteTrip = async () => {
    try {
      const tRaw = await AsyncStorage.getItem("activeTrip");
      if (tRaw) {
        const t = JSON.parse(tRaw);
        const histRaw = (await AsyncStorage.getItem("tripHistory")) || "[]";
        let hist = [];
        try {
          hist = JSON.parse(histRaw);
        } catch {
          hist = [];
        }
        const completed = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          startPoint: "Unknown",
          endPoint: t?.destination || "Destination",
          destination: t?.destination || "Destination",
          startDate: t?.startDate || null,
          endDate: new Date().toISOString(),
          travelMode: "unknown",
          efirCount: 0,
          sosCount: 0,
          status: "completed",
        };
        const next = [completed, ...(Array.isArray(hist) ? hist : [])].slice(
          0,
          50
        );
        await AsyncStorage.setItem("tripHistory", JSON.stringify(next));
      }
    } catch {}
    await AsyncStorage.removeItem("activeTrip");
    setActiveTrip(null);
  };

  // Helper: convert ms to time parts
  const msToParts = (ms) => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return { days, hours, minutes, seconds, totalMs: ms };
  };

  // Realtime countdown to trip start
  useEffect(() => {
    if (!activeTrip?.startDate) return;
    const target = new Date(activeTrip.startDate);
    if (isNaN(target.getTime())) return;

    // Store initial remaining time to compute percentage progress
    const initialRemaining = Math.max(0, target.getTime() - Date.now()) || 1;
    initialRemainingRef.current = initialRemaining;

    const tick = () => {
      const remaining = Math.max(0, target.getTime() - Date.now());
      setTimeLeft(msToParts(remaining));
      const pct = Math.min(
        100,
        Math.max(
          0,
          ((initialRemainingRef.current - remaining) /
            initialRemainingRef.current) *
            100
        )
      );
      setCountdownPercent(pct);
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [activeTrip?.startDate]);

  // Handle dropdown navigation with proper state management
  const handleProfileNavigation = () => {
    setMenuOpen(false);
    setTimeout(() => {
      router.push("/profile");
    }, 150);
  };

  const handleSettingsNavigation = () => {
    setMenuOpen(false);
    setTimeout(() => {
      router.push("/settings");
    }, 150);
  };

  const handleLogoutAction = () => {
    setMenuOpen(false);
    setTimeout(() => {
      handleLogout();
    }, 150);
  };

  if (checkingAuth) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#1E40AF" />
      </SafeAreaView>
    );
  }

  if (!isLoggedIn) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#1E40AF" />
        <LinearGradient
          colors={["#1E40AF", "#3B82F6", "#60A5FA"]}
          style={styles.gradientContainer}
        >
          <View style={styles.heroSection}>
            <View style={styles.logoContainer}>
              <Ionicons name="shield-checkmark" size={60} color="#fff" />
            </View>
            <Text style={styles.heroTitle}>RakshaSutra</Text>
            <Text style={styles.heroSubtitle}>
              Your trusted companion for safe and secure journeys
            </Text>

            <View style={styles.featuresList}>
              <View style={styles.featureItem}>
                <Ionicons name="location" size={20} color="#fff" />
                <Text style={styles.featureText}>
                  Real-time location tracking
                </Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="people" size={20} color="#fff" />
                <Text style={styles.featureText}>Emergency contact alerts</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="shield" size={20} color="#fff" />
                <Text style={styles.featureText}>
                  AI-powered safety monitoring
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.authButtons}>
            <Pressable
              style={styles.primaryButton}
              onPress={() => router.push("/login")}
            >
              <Text style={styles.primaryButtonText}>{t('login.signIn')}</Text>
            </Pressable>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => router.push("/signup")}
            >
              <Text style={styles.secondaryButtonText}>Create Account</Text>
            </Pressable>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
      <TouchableWithoutFeedback onPress={() => menuOpen && setMenuOpen(false)}>
        <ScrollView
          style={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Section */}
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>Welcome back,</Text>
              <Text style={styles.userName}>{userName}</Text>
            </View>
            <View style={styles.profileSection}>
              <Pressable
                onPress={() => setMenuOpen((v) => !v)}
                style={styles.profileButton}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                {userAvatar ? (
                  <Image
                    source={{ uri: userAvatar }}
                    style={styles.profileAvatar}
                  />
                ) : (
                  <Ionicons name="person-circle" size={40} color="#3B82F6" />
                )}
              </Pressable>
              {menuOpen && (
                <View style={styles.dropdown}>
                  <Pressable
                    style={styles.dropdownItem}
                    onPress={handleProfileNavigation}
                    hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
                  >
                    <Ionicons name="person" size={16} color="#1F2937" />
                    <Text style={styles.dropdownText}>Profile</Text>
                  </Pressable>
                  <Pressable
                    style={styles.dropdownItem}
                    onPress={handleSettingsNavigation}
                    hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
                  >
                    <Ionicons name="settings" size={16} color="#1F2937" />
                    <Text style={styles.dropdownText}>{t('common.settings')}</Text>
                  </Pressable>
                  <View style={styles.dropdownDivider} />
                  <Pressable
                    style={styles.dropdownItem}
                    onPress={handleLogoutAction}
                    hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
                  >
                    <Ionicons name="log-out" size={16} color="#DC2626" />
                    <Text style={[styles.dropdownText, { color: "#DC2626" }]}>
                      Log out
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>

          {/* Trip content or empty state CTA */}
          {!activeTrip ? (
            <View style={styles.emptyStateCard}>
              <LinearGradient
                colors={["#1E40AF", "#3B82F6"]}
                style={styles.emptyGradient}
              >
                <View style={styles.emptyHeader}>
                  <Ionicons name="airplane" size={28} color="#fff" />
                  <Text style={styles.emptyTitle}>Plan your next journey</Text>
                </View>
                <Text style={styles.emptySubtitle}>
                  Start a new trip to enable tracking and safety insights.
                </Text>
                <Pressable
                  style={styles.ctaButton}
                  onPress={() => router.push("/register")}
                >
                  <Ionicons name="navigate" size={18} color="#1E40AF" />
                  <Text style={styles.ctaButtonText}>Start New Journey</Text>
                </Pressable>
              </LinearGradient>
            </View>
          ) : (
            <>
              {/* Safety Score or Info Placeholder */}
              {tripHasStarted ? (
                <View style={styles.safetyCard}>
                  <LinearGradient
                    colors={["#10B981", "#059669"]}
                    style={styles.safetyGradient}
                  >
                    <View style={styles.safetyHeader}>
                      <Ionicons
                        name="shield-checkmark"
                        size={32}
                        color="#fff"
                      />
                      <View>
                        <Text style={styles.safetyTitle}>Safety Score</Text>
                        <Text style={styles.safetySubtitle}>
                          You're traveling safely
                        </Text>
                      </View>
                    </View>

                    {/* Circular Tracker */}
                    <AnimatedCircularProgress
                      size={100}
                      width={10}
                      fill={safetyScore}
                      tintColor="#fff"
                      backgroundColor="rgba(255,255,255,0.3)"
                      rotation={0}
                      lineCap="round"
                    >
                      {() => (
                        <Text
                          style={styles.safetyScore}
                        >{`${safetyScore}%`}</Text>
                      )}
                    </AnimatedCircularProgress>
                  </LinearGradient>
                </View>
              ) : (
                <View style={styles.safetyInfoCard}>
                  <View style={styles.safetyInfoHeader}>
                    <View style={styles.safetyInfoIcon}>
                      <Ionicons
                        name="information-circle"
                        size={20}
                        color="#1D4ED8"
                      />
                    </View>
                    <Text style={styles.safetyInfoTitle}>
                      Safety score available once your trip starts
                    </Text>
                  </View>
                  <Text style={styles.safetyInfoText}>
                    We'll begin calculating your safety metrics when tracking
                    begins.
                  </Text>
                </View>
              )}

              {/* Active Trip Section */}
              <Pressable
                style={styles.tripCard}
                accessibilityRole="button"
                accessibilityLabel="View active trip details"
                onPress={() => router.push("/tripdet")}
              >
                <View style={styles.tripHeader}>
                  <Text style={styles.tripTitle}>Active Trip</Text>
                  <View style={styles.statusBadge}>
                    <View style={styles.statusDot} />
                    <Text style={styles.statusText}>Live</Text>
                  </View>
                </View>
                <Text style={styles.tripDestination}>
                  {activeTrip.destination}
                </Text>
                <Text style={styles.tripDate}>
                  {tripHasStarted ? "Started:" : "Starts:"}{" "}
                  {activeTrip.startDate}
                </Text>
                <View style={styles.tripStats}>
                  <View style={styles.statItem}>
                    <Ionicons name="people" size={16} color="#6B7280" />
                    <Text style={styles.statText}>
                      {activeTrip.emergencyContacts} contacts
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <Ionicons name="location" size={16} color="#6B7280" />
                    <Text style={styles.statText}>Tracking active</Text>
                  </View>
                </View>
              </Pressable>

              {/* Trip Countdown (Mock Realtime) */}
              {activeTrip?.startDate ? (
                <View style={styles.countdownCard}>
                  <LinearGradient
                    colors={["#8B5CF6", "#6366F1"]}
                    style={styles.countdownGradient}
                  >
                    <View style={styles.countdownHeader}>
                      <Ionicons name="calendar" size={24} color="#fff" />
                      <Text style={styles.countdownTitle}>Trip Countdown</Text>
                    </View>

                    <View style={styles.countdownBody}>
                      <AnimatedCircularProgress
                        size={120}
                        width={10}
                        fill={countdownPercent}
                        tintColor="#fff"
                        backgroundColor="rgba(255,255,255,0.25)"
                        rotation={0}
                        lineCap="round"
                      >
                        {() => (
                          <View style={styles.countdownCenter}>
                            <Text style={styles.countdownDays}>
                              {timeLeft.days}
                            </Text>
                            <Text style={styles.countdownLabel}>days</Text>
                          </View>
                        )}
                      </AnimatedCircularProgress>

                      <View style={styles.countdownRight}>
                        {timeLeft.totalMs > 0 ? (
                          <>
                            <View style={styles.timeRow}>
                              <Text style={styles.timeNumber}>
                                {String(timeLeft.hours).padStart(2, "0")}
                              </Text>
                              <Text style={styles.timeSep}>:</Text>
                              <Text style={styles.timeNumber}>
                                {String(timeLeft.minutes).padStart(2, "0")}
                              </Text>
                              <Text style={styles.timeSep}>:</Text>
                              <Text style={styles.timeNumber}>
                                {String(timeLeft.seconds).padStart(2, "0")}
                              </Text>
                            </View>
                            <Text style={styles.timeCaption}>
                              hours : minutes : seconds
                            </Text>
                          </>
                        ) : (
                          <Text style={styles.startsNow}>
                            Trip starting now
                          </Text>
                        )}

                        <View style={styles.progressBar}>
                          <View
                            style={[
                              styles.progressFill,
                              { width: `${countdownPercent}%` },
                            ]}
                          />
                        </View>
                        <Text style={styles.countdownDate}>
                          Starts on {activeTrip.startDate}
                        </Text>
                      </View>
                    </View>
                  </LinearGradient>
                </View>
              ) : null}
            </>
          )}

          {/* Quick Actions */}
          <View style={styles.actionsSection}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={styles.actionsGrid}>
              {activeTrip ? (
                <Pressable
                  style={styles.actionCard}
                  onPress={() =>
                    Alert.alert(
                      "Delete current trip?",
                      "This will remove your active trip.",
                      [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Delete",
                          style: "destructive",
                          onPress: deleteTrip,
                        },
                      ]
                    )
                  }
                >
                  <View
                    style={[styles.actionIcon, { backgroundColor: "#FEE2E2" }]}
                  >
                    <Ionicons name="trash" size={24} color="#DC2626" />
                  </View>
                  <Text style={styles.actionTitle}>Delete Trip</Text>
                  <Text style={styles.actionSubtitle}>Remove current</Text>
                </Pressable>
              ) : (
                <Pressable
                  style={styles.actionCard}
                  onPress={() => router.push("/register")}
                >
                  <View
                    style={[styles.actionIcon, { backgroundColor: "#EFF6FF" }]}
                  >
                    <Ionicons name="add-circle" size={24} color="#3B82F6" />
                  </View>
                  <Text style={styles.actionTitle}>New Trip</Text>
                  <Text style={styles.actionSubtitle}>Plan & register</Text>
                </Pressable>
              )}

              <Pressable
                style={styles.actionCard}
                onPress={() => router.push("/contacts")}
              >
                <View
                  style={[styles.actionIcon, { backgroundColor: "#F0FDF4" }]}
                >
                  <Ionicons name="people" size={24} color="#10B981" />
                </View>
                <Text style={styles.actionTitle}>Contacts</Text>
                <Text style={styles.actionSubtitle}>Emergency list</Text>
              </Pressable>

              <Pressable
                style={styles.actionCard}
                onPress={() => router.push("/emercontact")}
              >
                <View
                  style={[styles.actionIcon, { backgroundColor: "#E0E7FF" }]}
                >
                  <Ionicons name="shield" size={24} color="#4F46E5" />
                </View>
                <Text style={styles.actionTitle}>Emergency Center</Text>
                <Text style={styles.actionSubtitle}>Invites & updates</Text>
              </Pressable>

              {/* Removed Safety Rules card as requested */}

              <Pressable
                style={styles.actionCard}
                onPress={() => router.push("/history")}
              >
                <View
                  style={[styles.actionIcon, { backgroundColor: "#F3E8FF" }]}
                >
                  <Ionicons name="time" size={24} color="#8B5CF6" />
                </View>
                <Text style={styles.actionTitle}>Trip History</Text>
                <Text style={styles.actionSubtitle}>Past journeys</Text>
              </Pressable>
            </View>
          </View>

          {/* Safety Tips */}
          <View style={styles.tipsSection}>
            <Text style={styles.sectionTitle}>Safety Tips</Text>
            <View style={styles.tipCard}>
              <Ionicons name="bulb" size={20} color="#F59E0B" />
              <Text style={styles.tipText}>
                Always share your trip details with trusted contacts before
                traveling
              </Text>
            </View>
          </View>

          {/* Journeys where you're an Emergency Contact (mock: show all invites) */}
          <View style={styles.emerSection}>
            <View style={styles.emerHeader}>
              <Text style={styles.sectionTitle}>
                Your Journeys as Emergency Contact
              </Text>
              <Pressable
                style={styles.emerLink}
                onPress={() => router.push("/emercontact")}
              >
                <Ionicons name="open" size={14} color="#4F46E5" />
                <Text style={styles.emerLinkText}>Open Center</Text>
              </Pressable>
            </View>
            {myInvites.length === 0 ? (
              <View style={styles.emerEmpty}>
                <Ionicons name="mail-open" size={22} color="#9CA3AF" />
                <Text style={styles.emerEmptyText}>
                  No invites yet. Create one from Register.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                {myInvites.slice(0, 3).map((inv) => (
                  <Pressable
                    key={inv.id}
                    style={styles.emerCard}
                    onPress={() => router.push("/emercontact")}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <Ionicons
                        name="person-circle"
                        size={20}
                        color="#4F46E5"
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.emerTitle}>
                          {inv?.sender?.name || "Traveler"} •{" "}
                          {String(inv?.trip?.travelMode || "").toUpperCase()}
                        </Text>
                        <Text style={styles.emerSub}>
                          {inv?.trip?.destination}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.emerBadge,
                          inv.status === "accepted"
                            ? styles.emerBadgeOk
                            : styles.emerBadgePending,
                        ]}
                      >
                        <Text style={styles.emerBadgeText}>{inv.status}</Text>
                      </View>
                    </View>
                  </Pressable>
                ))}
                {myInvites.length > 3 ? (
                  <Pressable
                    style={styles.emerMore}
                    onPress={() => router.push("/emercontact")}
                  >
                    <Text style={styles.emerMoreText}>
                      View all {myInvites.length} invites
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            )}
          </View>
        </ScrollView>
      </TouchableWithoutFeedback>

      {/* Emergency SOS Button */}
      <Pressable style={styles.sosButton} onPress={() => router.push("/sos")}>
        <Ionicons name="warning" size={24} color="#fff" />
        <Text style={styles.sosButtonText}>SOS</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  gradientContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  scrollContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },

  // Hero Section Styles
  heroSection: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 60,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 30,
  },
  heroTitle: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 12,
    textAlign: "center",
  },
  heroSubtitle: {
    fontSize: 18,
    color: "rgba(255, 255, 255, 0.9)",
    textAlign: "center",
    marginBottom: 40,
    lineHeight: 24,
  },
  featuresList: {
    alignItems: "flex-start",
    gap: 16,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  featureText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "500",
  },

  // Auth Buttons
  authButtons: {
    paddingBottom: 40,
    gap: 16,
  },
  primaryButton: {
    backgroundColor: "#fff",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: {
    color: "#1E40AF",
    fontSize: 18,
    fontWeight: "600",
  },
  secondaryButton: {
    backgroundColor: "transparent",
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  secondaryButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },

  // Dashboard Styles
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 50,
    paddingBottom: 30,
  },
  greeting: {
    fontSize: 16,
    color: "#6B7280",
    fontWeight: "500",
    paddingTop: 8,
  },
  userName: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#1F2937",
    marginTop: 4,
  },
  profileSection: {
    position: "relative",
    zIndex: 1000,
  },
  profileButton: {
    padding: 4,
  },
  profileAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  dropdown: {
    position: "relative",
    right: 0,
    top: 12,

    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 8,
    width: 180,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 15,
    zIndex: 1001,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
  },
  dropdownText: {
    color: "#1F2937",
    fontSize: 15,
    fontWeight: "600",
    flex: 1,
  },
  dropdownDivider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginVertical: 6,
    marginHorizontal: 12,
  },

  // Safety Score Card
  safetyCard: {
    borderRadius: 12,
    overflow: "hidden",
    margin: 16,
  },
  safetyGradient: {
    padding: 16,
    alignItems: "center",
  },
  safetyHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  safetyTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  safetySubtitle: {
    color: "#e0f2f1",
    fontSize: 14,
  },
  safetyScore: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  safetyInfoCard: {
    backgroundColor: "#F8FAFF",
    borderRadius: 16,
    padding: 18,
    marginHorizontal: 8,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: "#E0EAFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  safetyInfoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  safetyInfoTitle: {
    color: "#1D4ED8",
    fontSize: 15,
    fontWeight: "700",
    flexShrink: 1,
  },
  safetyInfoText: {
    color: "#334155",
    fontSize: 13,
    lineHeight: 18,
  },
  safetyInfoIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#E8F0FF",
    alignItems: "center",
    justifyContent: "center",
  },

  // Empty state CTA
  emptyStateCard: {
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 24,
    backgroundColor: "#1E40AF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  emptyGradient: {
    padding: 20,
    gap: 10,
  },
  emptyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  emptyTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
  },
  emptySubtitle: {
    color: "#E5E7EB",
    fontSize: 14,
  },
  ctaButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    alignSelf: "flex-start",
    marginTop: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  ctaButtonText: {
    color: "#1E40AF",
    fontSize: 16,
    fontWeight: "700",
  },

  // Trip Card
  tripCard: {
    backgroundColor: "#fff",
    padding: 20,
    borderRadius: 16,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  tripHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  tripTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1F2937",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#DC2626",
  },
  statusText: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "600",
  },
  tripDestination: {
    fontSize: 20,
    fontWeight: "600",
    color: "#3B82F6",
    marginBottom: 4,
  },
  tripDate: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 16,
  },
  tripStats: {
    flexDirection: "row",
    gap: 20,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statText: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },

  // Actions Section
  actionsSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  actionCard: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    width: "48%",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
  },

  // Tips Section
  tipsSection: {
    marginBottom: 100,
  },
  tipCard: {
    backgroundColor: "#FFFBEB",
    padding: 16,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#F59E0B",
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: "#92400E",
    lineHeight: 20,
  },
  // Emergency Center section
  emerSection: {
    marginBottom: 100,
  },
  emerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  emerLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  emerLinkText: { color: "#4F46E5", fontSize: 12, fontWeight: "700" },
  emerEmpty: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#F9FAFB",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  emerEmptyText: { color: "#6B7280", fontSize: 13 },
  emerCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  emerTitle: { color: "#111827", fontWeight: "700" },
  emerSub: { color: "#6B7280", fontSize: 12, marginTop: 2 },
  emerBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  emerBadgeOk: { backgroundColor: "#DCFCE7" },
  emerBadgePending: { backgroundColor: "#E0E7FF" },
  emerBadgeText: { color: "#065F46", fontSize: 11, fontWeight: "800" },
  emerMore: { alignItems: "center", marginTop: 6 },
  emerMoreText: { color: "#4F46E5", fontWeight: "700" },

  // Countdown Card
  countdownCard: {
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 24,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  countdownGradient: {
    padding: 16,
  },
  countdownHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  countdownTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  countdownBody: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  countdownCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  countdownDays: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "800",
    lineHeight: 34,
  },
  countdownLabel: {
    color: "#E5E7EB",
    fontSize: 12,
    marginTop: 2,
  },
  countdownRight: {
    flex: 1,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  timeNumber: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "700",
  },
  timeSep: {
    color: "#E5E7EB",
    fontSize: 18,
    fontWeight: "600",
    paddingHorizontal: 2,
  },
  timeCaption: {
    color: "#E5E7EB",
    fontSize: 12,
    marginTop: 2,
  },
  startsNow: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  progressBar: {
    height: 8,
    backgroundColor: "rgba(255,255,255,0.25)",
    borderRadius: 8,
    overflow: "hidden",
    marginTop: 12,
  },
  progressFill: {
    height: 8,
    backgroundColor: "#fff",
    borderRadius: 8,
  },
  countdownDate: {
    color: "#E5E7EB",
    fontSize: 12,
    marginTop: 8,
  },

  // SOS Button
  sosButton: {
    position: "absolute",
    bottom: 40,
    right: 20,
    backgroundColor: "#DC2626",
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#DC2626",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  sosButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 2,
    letterSpacing: 1,
  },
});
