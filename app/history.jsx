"use client";

import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AnimatedCircularProgress } from "react-native-circular-progress";
import { useI18n } from "../utils/i18n";

export default function History() {
  const router = useRouter();
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [trips, setTrips] = useState([]);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      // Stored trip history list (array of trips)
      const rawHistory = (await AsyncStorage.getItem("tripHistory")) || "[]";
      let history = [];
      try {
        history = JSON.parse(rawHistory);
      } catch {
        history = [];
      }

      // Active trip (if any)
      const activeRaw = await AsyncStorage.getItem("activeTrip");
      let active = null;
      try {
        active = activeRaw ? JSON.parse(activeRaw) : null;
      } catch {
        active = null;
      }

      // Registration form (for richer metadata like travelMode and contacts)
      const regRaw = await AsyncStorage.getItem("registerForm");
      let reg = null;
      try {
        reg = regRaw ? JSON.parse(regRaw) : null;
      } catch {
        reg = null;
      }

      // Optional global logs (simple counters if present)
      const efirRaw = (await AsyncStorage.getItem("efirReports")) || "[]";
      const sosRaw = (await AsyncStorage.getItem("sosLogs")) || "[]";
      let efirList = [];
      let sosList = [];
      try {
        efirList = JSON.parse(efirRaw);
      } catch {}
      try {
        sosList = JSON.parse(sosRaw);
      } catch {}

      const contacts = Array.isArray(reg?.contacts) ? reg.contacts : [];
      const verifiedCount = contacts.filter((c) => !!c?.verified).length;
      const contactsTotal = contacts.length;

      // Normalize history items
      const normalize = (item, isActive = false) => {
        const startPoint =
          item?.startPoint || reg?.countryOfIssuance || "Unknown";
        const endPoint =
          item?.destination ||
          item?.endPoint ||
          reg?.destination ||
          "Destination";
        const startDate = item?.startDate || reg?.startDate || null;
        const tempId = item?.id || `${startDate || Date.now()}_${endPoint}`;
        const efirCount = Number.isFinite(item?.efirCount)
          ? item.efirCount
          : efirList.length || 0;
        // SOS count is per trip: filter sosLogs by tripId matching normalized id
        const sosCount = Number.isFinite(item?.sosCount)
          ? item.sosCount
          : Array.isArray(sosList)
          ? sosList.filter((l) => l && l.tripId === tempId).length
          : 0;
        const travelMode = item?.travelMode || reg?.travelMode || "flight";
        // Prefer stored score if present, else compute variable per-trip score; always < 100
        const score =
          typeof item?.safetyScore === "number"
            ? Math.max(1, Math.min(99, item.safetyScore))
            : computeSafetyScore({
                efirCount,
                sosCount,
                verifiedCount,
                contactsTotal,
                travelMode,
                endPoint,
                startDate,
              });
        return {
          id: tempId,
          startPoint,
          endPoint,
          startDate,
          endDate: item?.endDate || null,
          efirCount,
          sosCount,
          travelMode,
          safetyScore: score,
          status: isActive ? "active" : item?.status || "completed",
        };
      };

      let list = Array.isArray(history)
        ? history.map((t) => normalize(t, false))
        : [];
      if (active) list = [{ ...normalize(active, true) }, ...list];

      setTrips(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);
  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const hasTrips = trips.length > 0;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
      <LinearGradient colors={["#EEF2FF", "#F9FAFB"]} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable style={styles.navBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={22} color="#111827" />
          </Pressable>
          <Text style={styles.title}>{t("history.title")}</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {!loading && !hasTrips ? (
            <View style={styles.emptyCard}>
              <Ionicons name="time" size={28} color="#6366F1" />
              <Text style={styles.emptyTitle}>{t("history.emptyTitle")}</Text>
              <Text style={styles.emptySub}>
                {t("history.emptySub")}
              </Text>
              <Pressable
                style={styles.primaryBtn}
                onPress={() => router.push("/register")}
              >
                <Ionicons name="navigate" size={18} color="#fff" />
                <Text style={styles.primaryBtnText}>{t("history.registerTrip")}</Text>
              </Pressable>
            </View>
          ) : null}

          {trips.map((t) => (
            <View key={t.id} style={styles.tripCard}>
              <View style={styles.tripHeader}>
                <View style={styles.routeRow}>
                  <Ionicons name="location" size={18} color="#3B82F6" />
                  <Text style={styles.routeText} numberOfLines={1}>
                    {t.startPoint}
                    <Text style={styles.arrow}> → </Text>
                    {t.endPoint}
                  </Text>
                </View>

                {renderStatusBadge(t)}
              </View>

              <Text style={styles.dateText}>
                {t.startDate
                  ? formatDisplayDate(new Date(t.startDate))
                  : "Date not set"}
                {t.endDate
                  ? `  —  ${formatDisplayDate(new Date(t.endDate))}`
                  : ""}
              </Text>

              <View style={styles.row}>
                <View style={styles.metrics}>
                  <View style={[styles.pill, { backgroundColor: "#EEF2FF" }]}>
                    <Ionicons name="shield" size={14} color="#4F46E5" />
                    <Text style={[styles.pillText, { color: "#3730A3" }]}>
                      eFIR {t.efirCount || 0}
                    </Text>
                  </View>
                  <View style={[styles.pill, { backgroundColor: "#FEF2F2" }]}>
                    <Ionicons name="warning" size={14} color="#DC2626" />
                    <Text style={[styles.pillText, { color: "#991B1B" }]}>
                      SOS {t.sosCount || 0}
                    </Text>
                  </View>
                  <View style={[styles.pill, { backgroundColor: "#ECFDF5" }]}>
                    <Ionicons name="car" size={14} color="#10B981" />
                    <Text style={[styles.pillText, { color: "#065F46" }]}>
                      {(t.travelMode || "").toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={styles.scoreWrap}>
                  <AnimatedCircularProgress
                    size={64}
                    width={7}
                    fill={Math.max(1, Math.min(99, t.safetyScore || 0))}
                    tintColor="#10B981"
                    backgroundColor="#E5E7EB"
                    rotation={0}
                    lineCap="round"
                  >
                    {() => (
                      <View style={{ alignItems: "center" }}>
                        <Text style={styles.scoreText}>
                          {Math.round(
                            Math.max(1, Math.min(99, t.safetyScore || 0))
                          )}
                        </Text>
                        <Text style={styles.scoreLabel}>Score</Text>
                      </View>
                    )}
                  </AnimatedCircularProgress>
                </View>
              </View>

              {t.status === "active" ? (
                <View style={styles.footerRow}>
                  <Pressable
                    style={[styles.btn, { backgroundColor: "#111827" }]}
                    onPress={() => router.push("/tripdet")}
                  >
                    <Ionicons name="open" size={16} color="#fff" />
                    <Text style={styles.btnText}>Open Trip</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ))}
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );

  function computeSafetyScore({
    efirCount = 0,
    sosCount = 0,
    verifiedCount = 0,
    contactsTotal = 0,
    travelMode = "flight",
    endPoint = "",
    startDate,
  }) {
    // Start below 100 and keep final in [45, 99]
    let score = 86;

    // Penalties (cap at 2 occurrences for quick damping)
    score -= Math.min(2, efirCount) * 12;
    score -= Math.min(2, sosCount) * 18;

    // Contact verification bonus (max +8)
    const contactRatio = contactsTotal > 0 ? verifiedCount / contactsTotal : 0;
    score += Math.round(contactRatio * 8);

    // Mode adjustment
    const mode = String(travelMode || "").toLowerCase();
    if (mode.includes("walk")) score += 2;
    else if (
      mode.includes("car") ||
      mode.includes("cab") ||
      mode.includes("taxi")
    )
      score += 1;
    else if (mode.includes("train")) score += 0;
    else if (mode.includes("bus")) score -= 1;
    else if (mode.includes("flight") || mode.includes("plane")) score += 3;

    // Deterministic jitter based on destination and start day to avoid identical 100s
    const seedStr = `${endPoint || "-"}|${
      startDate ? new Date(startDate).toDateString() : ""
    }`;
    const jitter = hashString(seedStr) % 7; // 0..6
    score += jitter;

    return Math.max(45, Math.min(99, Math.round(score)));
  }

  function hashString(str) {
    let h = 0;
    for (let i = 0; i < String(str).length; i++) {
      h = (h * 31 + String(str).charCodeAt(i)) >>> 0;
    }
    return h;
  }

  function renderStatusBadge(t) {
    // Derive status: honor explicit status, else infer by date
    const now = Date.now();
    const startTs = t.startDate ? new Date(t.startDate).getTime() : NaN;
    let status = t.status;
    if (!status) {
      status = isFinite(startTs) && startTs > now ? "scheduled" : "completed";
    }
    if (status === "active") {
      return (
        <View style={[styles.statusBadge, styles.statusActive]}>
          <View style={[styles.dot, { backgroundColor: "#10B981" }]} />
          <Text style={[styles.statusText, { color: "#065F46" }]}>Active</Text>
        </View>
      );
    }
    if (status === "scheduled") {
      return (
        <View style={[styles.statusBadge, styles.statusScheduled]}>
          <View style={[styles.dot, { backgroundColor: "#3B82F6" }]} />
          <Text style={[styles.statusText, { color: "#1E3A8A" }]}>
            Scheduled
          </Text>
        </View>
      );
    }
    return (
      <View style={[styles.statusBadge, styles.statusCompleted]}>
        <View style={[styles.dot, { backgroundColor: "#6B7280" }]} />
        <Text style={[styles.statusText, { color: "#374151" }]}>Completed</Text>
      </View>
    );
  }
}

function pad2(n) {
  return String(n).padStart(2, "0");
}
function formatDisplayDate(d) {
  try {
    return `${pad2(d.getDate())}/${pad2(
      d.getMonth() + 1
    )}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  } catch {
    return "—";
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  header: {
    marginTop: 48,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  title: { fontSize: 20, fontWeight: "800", color: "#111827" },
  scroll: { paddingHorizontal: 16 },

  emptyCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    gap: 8,
    marginTop: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  emptyTitle: { fontSize: 18, fontWeight: "800", color: "#1F2937" },
  emptySub: { color: "#6B7280", fontSize: 13, textAlign: "center" },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#3B82F6",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 4,
  },
  primaryBtnText: { color: "#fff", fontWeight: "800" },

  tripCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  tripHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    paddingRight: 6,
  },
  routeText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1F2937",
    flexShrink: 1,
  },
  arrow: { color: "#6B7280", fontWeight: "900" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusActive: { backgroundColor: "#D1FAE5" },
  statusScheduled: { backgroundColor: "#DBEAFE" },
  statusCompleted: { backgroundColor: "#E5E7EB" },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontWeight: "800" },
  dateText: { fontSize: 12, color: "#6B7280", marginTop: 6 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  metrics: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
    flex: 1,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillText: { fontSize: 12, fontWeight: "800" },
  scoreWrap: { width: 72, alignItems: "center", justifyContent: "center" },
  scoreText: { color: "#065F46", fontSize: 14, fontWeight: "900" },
  scoreLabel: {
    color: "#065F46",
    fontSize: 10,
    fontWeight: "700",
    marginTop: -2,
  },

  footerRow: { flexDirection: "row", gap: 10, marginTop: 10 },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  btnText: { color: "#fff", fontWeight: "800" },
});
