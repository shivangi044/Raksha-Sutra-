"use client"

import { Ionicons } from "@expo/vector-icons"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useFocusEffect } from "@react-navigation/native"
import { LinearGradient } from "expo-linear-gradient"
import { useRouter } from "expo-router"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Dimensions, Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native"

const { width } = Dimensions.get("window")

export default function TripDetails() {
  const router = useRouter()
  const [trip, setTrip] = useState(null)
  const [contacts, setContacts] = useState([])
  const [mockPath, setMockPath] = useState(0)
  const [feed, setFeed] = useState([
    { id: "1", type: "status", icon: "shield-checkmark", color: "#10B981", text: "Safety monitoring active", time: "Just now" },
    { id: "2", type: "notify", icon: "paper-plane", color: "#3B82F6", text: "Trip details shared with contacts", time: "2m ago" },
  ])

  const mapPoints = useMemo(() => {
    // Mock route points across an image to animate the marker
    const padding = 24
    const w = width - padding * 2
    const h = Math.min(280, Math.round((width * 9) / 16))
    return [
      { x: padding + w * 0.1, y: 40 },
      { x: padding + w * 0.25, y: h * 0.35 },
      { x: padding + w * 0.5, y: h * 0.25 },
      { x: padding + w * 0.7, y: h * 0.5 },
      { x: padding + w * 0.9, y: h * 0.35 },
    ]
  }, [width])

  const loadTripAndContacts = useCallback(async () => {
    try {
      const tRaw = await AsyncStorage.getItem("activeTrip")
      setTrip(tRaw ? JSON.parse(tRaw) : null)

      // Read full registration form to render contacts
      const regRaw = await AsyncStorage.getItem("registerForm")
      let list = []
      if (regRaw) {
        try {
          const form = JSON.parse(regRaw)
          if (Array.isArray(form?.contacts)) list = form.contacts
        } catch {}
      }
      // Sanitize contacts shape
      const sanitized = (Array.isArray(list) ? list : [])
        .filter((c) => (c && (c.name || c.phone)))
        .map((c) => ({
          name: typeof c.name === "string" && c.name.trim() ? c.name.trim() : "Unnamed",
          phone: typeof c.phone === "string" ? c.phone : (c.phone ? String(c.phone) : ""),
          verified: !!c.verified,
        }))
      setContacts(sanitized)
    } catch {
      setTrip(null)
      setContacts([])
    }
  }, [])

  // Initial load
  useEffect(() => {
    loadTripAndContacts()
  }, [loadTripAndContacts])

  // Reload whenever screen gains focus
  useFocusEffect(
    useCallback(() => {
      loadTripAndContacts()
    }, [loadTripAndContacts])
  )

  // Animate marker along mock path
  useEffect(() => {
    const id = setInterval(() => {
      setMockPath((v) => (v + 1) % 500)
    }, 1200)
    return () => clearInterval(id)
  }, [])

  const markerPosition = useMemo(() => {
    if (mapPoints.length === 0) return { left: 20, top: 20 }
    const idx = Math.floor((mockPath / 500) * (mapPoints.length - 1))
    const a = mapPoints[idx]
    const b = mapPoints[idx + 1] || a
    const t = (mockPath % 100) / 100
    return { left: a.x + (b.x - a.x) * t, top: a.y + (b.y - a.y) * t }
  }, [mockPath, mapPoints])

  const tripHasStarted = (() => {
    if (!trip?.startDate) return false
    const ts = new Date(trip.startDate).getTime()
    return isFinite(ts) && Date.now() >= ts
  })()

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
      <LinearGradient colors={["#EEF2FF", "#F9FAFB"]} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable style={styles.backBtn} onPress={() => router.back()}>
              <Ionicons name="chevron-back" size={22} color="#1F2937" />
            </Pressable>
            <Text style={styles.title}>Trip Details</Text>
            <View style={{ width: 36 }} />
          </View>

          {/* Trip Summary */}
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryLeft}>
                <Text style={styles.destText}>{trip?.destination || "Your Destination"}</Text>
                <Text style={styles.dateText}>
                  {tripHasStarted ? "Started:" : "Starts:"} {trip?.startDate || "--"}
                </Text>
              </View>
              <View style={styles.liveBadge}>
                <View style={styles.dot} />
                <Text style={styles.liveText}>Live</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Ionicons name="people" size={18} color="#6B7280" />
                <Text style={styles.metaText}>{trip?.emergencyContacts ?? 0} contacts</Text>
              </View>
              <View style={styles.metaItem}>
                <Ionicons name="navigate" size={18} color="#6B7280" />
                <Text style={styles.metaText}>Tracking active</Text>
              </View>
            </View>
          </View>

          {/* Mock Map */}
          <View style={styles.mapCard}>
            <Image source={require("../assets/images/react-logo.png")} resizeMode="cover" style={styles.mapImage} />
            {/* Polyline mock */}
            <View style={styles.routeLayer}>
              {mapPoints.map((p, i) => (
                <View key={i} style={[styles.routeDot, { left: p.x, top: p.y }]} />
              ))}
            </View>
            {/* Marker */}
            <View style={[styles.marker, { left: markerPosition.left, top: markerPosition.top }]}>
              <Ionicons name="location" size={18} color="#EF4444" />
            </View>

            {/* Map overlay controls */}
            <View style={styles.mapOverlay}>
              <View style={styles.mapPill}>
                <Ionicons name="speedometer" size={14} color="#111827" />
                <Text style={styles.mapPillText}>Avg 42 km/h</Text>
              </View>
              <View style={styles.mapPill}>
                <Ionicons name="time" size={14} color="#111827" />
                <Text style={styles.mapPillText}>ETA 2h 15m</Text>
              </View>
            </View>
          </View>

          {/* Emergency Contacts */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Emergency Contacts</Text>
            <View style={styles.card}>
              {contacts.length === 0 ? (
                <Text style={styles.emptyText}>No contacts found. Add contacts from registration.</Text>
              ) : (
                contacts.map((c, idx) => (
                  <View key={idx} style={styles.contactRow}>
                    <View style={styles.avatar}>
                      <Ionicons name="person" size={18} color="#3B82F6" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.contactName}>{c.name || "Unnamed"}</Text>
                      <Text style={styles.contactPhone}>{c.phone || "—"}</Text>
                    </View>
                    <View style={[styles.verifyBadge, { backgroundColor: c.verified ? "#D1FAE5" : "#FEE2E2" }]}>
                      <Ionicons name={c.verified ? "checkmark-circle" : "alert-circle"} size={16} color={c.verified ? "#059669" : "#DC2626"} />
                      <Text style={[styles.verifyText, { color: c.verified ? "#065F46" : "#991B1B" }]}>
                        {c.verified ? "Verified" : "Unverified"}
                      </Text>
                    </View>
                  </View>
                ))
              )}
              <View style={styles.actionsRow}>
                <Pressable style={[styles.actionBtn, { backgroundColor: "#111827" }]} onPress={() => addFeed("Location ping sent to all contacts", "paper-plane") }>
                  <Ionicons name="paper-plane" size={16} color="#fff" />
                  <Text style={styles.actionBtnText}>Send Location</Text>
                </Pressable>
                <Pressable style={[styles.actionBtn, { backgroundColor: "#1F2937" }]} onPress={() => addFeed("Emergency SMS pushed to authorities (mock)", "megaphone") }>
                  <Ionicons name="megaphone" size={16} color="#fff" />
                  <Text style={styles.actionBtnText}>Notify Authorities</Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* Notifications Feed */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notifications</Text>
            <View style={styles.card}>
              {feed.map((item) => (
                <View key={item.id} style={styles.feedRow}>
                  <View style={[styles.feedIconWrap, { backgroundColor: `${item.color}22`, borderColor: `${item.color}55` }]}>
                    <Ionicons name={item.icon} size={16} color={item.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.feedText}>{item.text}</Text>
                    <Text style={styles.feedTime}>{item.time}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </LinearGradient>
    </View>
  )

  function addFeed(text, icon = "paper-plane", color = "#3B82F6") {
    setFeed((prev) => [
      { id: String(Date.now()), type: "notify", icon, color, text, time: "Just now" },
      ...prev,
    ])
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  scroll: { padding: 16 },
  header: {
    marginTop: 48,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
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

  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  summaryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  summaryLeft: { flex: 1, paddingRight: 8 },
  destText: { fontSize: 18, fontWeight: "800", color: "#1F2937" },
  dateText: { fontSize: 13, color: "#6B7280", marginTop: 2 },
  liveBadge: { flexDirection: "row", alignItems: "center", backgroundColor: "#FEE2E2", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#DC2626" },
  liveText: { color: "#DC2626", fontSize: 12, fontWeight: "700" },
  metaRow: { flexDirection: "row", gap: 16, marginTop: 12 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText: { fontSize: 14, color: "#6B7280", fontWeight: "500" },

  mapCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  mapImage: { width: "100%", height: Math.min(280, Math.round((width * 9) / 16)) },
  routeLayer: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0 },
  routeDot: {
    position: "absolute",
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#60A5FA",
    borderWidth: 1,
    borderColor: "#1D4ED8",
  },
  marker: {
    position: "absolute",
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  mapOverlay: {
    position: "absolute",
    left: 12,
    bottom: 12,
    flexDirection: "row",
    gap: 8,
  },
  mapPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFFFFEA",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  mapPillText: { color: "#111827", fontSize: 12, fontWeight: "700" },

  section: { marginTop: 8, marginBottom: 8 },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: "#111827", marginBottom: 8 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  emptyText: { color: "#6B7280", fontSize: 13, padding: 6 },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#EFF6FF", alignItems: "center", justifyContent: "center" },
  contactName: { fontSize: 14, fontWeight: "700", color: "#1F2937" },
  contactPhone: { fontSize: 12, color: "#6B7280" },
  verifyBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  verifyText: { fontSize: 12, fontWeight: "700" },
  actionsRow: { flexDirection: "row", gap: 10, paddingTop: 8 },
  actionBtn: { flex: 1, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", paddingVertical: 12, borderRadius: 12 },
  actionBtnText: { color: "#fff", fontSize: 13, fontWeight: "800" },

  feedRow: { flexDirection: "row", gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  feedIconWrap: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  feedText: { fontSize: 14, color: "#111827", fontWeight: "600" },
  feedTime: { fontSize: 12, color: "#6B7280", marginTop: 2 },
})
