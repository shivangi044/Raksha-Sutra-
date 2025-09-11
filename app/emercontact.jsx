"use client"

import { Ionicons } from "@expo/vector-icons"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useEffect, useMemo, useRef, useState } from "react"
import {
    Dimensions,
    FlatList,
    Platform,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native"

const { width } = Dimensions.get("window")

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

export default function EmergencyContactCenter() {
  const [invites, setInvites] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeInviteId, setActiveInviteId] = useState(null)
  const [liveMessages, setLiveMessages] = useState([])
  const liveTimerRef = useRef(null)

  useEffect(() => {
    // Mock: load all invites regardless of phone
    ;(async () => {
      await refreshInvites()
    })()
    return () => {
      if (liveTimerRef.current) clearInterval(liveTimerRef.current)
    }
  }, [])

  // Mock: You are the emergency contact for all trips
  const myInvites = useMemo(() => invites, [invites])

  const activeInvite = useMemo(
    () => myInvites.find((i) => i.id === activeInviteId) || myInvites.find((i) => i.status === "accepted"),
    [myInvites, activeInviteId]
  )

  async function refreshInvites() {
    setLoading(true)
    try {
      const raw = (await AsyncStorage.getItem("emerInvites")) || "[]"
      const list = JSON.parse(raw)
      setInvites(Array.isArray(list) ? list : [])
    } catch {
      setInvites([])
    } finally {
      setLoading(false)
    }
  }

  async function persistInvites(next) {
    try {
      await AsyncStorage.setItem("emerInvites", JSON.stringify(next))
    } catch {}
    setInvites(next)
  }

  const acceptInvite = async (id) => {
    const next = invites.map((i) => (i.id === id ? { ...i, status: "accepted", acceptedAt: new Date().toISOString() } : i))
    await persistInvites(next)
    setActiveInviteId(id)
    startLiveUpdates()
  }

  const declineInvite = async (id) => {
    const next = invites.map((i) => (i.id === id ? { ...i, status: "declined", declinedAt: new Date().toISOString() } : i))
    await persistInvites(next)
    if (activeInviteId === id) {
      setActiveInviteId(null)
      stopLiveUpdates()
      setLiveMessages([])
    }
  }

  function startLiveUpdates() {
    stopLiveUpdates()
    // Mock message stream
    setLiveMessages([
      { id: String(Date.now()), text: "Live updates enabled.", ts: new Date().toISOString(), icon: "notifications" },
    ])
    liveTimerRef.current = setInterval(() => {
      setLiveMessages((prev) => {
        const idx = prev.length + 1
        const samples = [
          "Location ping received",
          "Trip status: en route",
          "Battery ok",
          "Speed within limits",
          "Network stable",
        ]
        const text = samples[idx % samples.length]
        return [
          ...prev,
          { id: String(Date.now()), text, ts: new Date().toISOString(), icon: idx % 2 ? "navigate" : "pulse" },
        ]
      })
    }, 3500)
  }

  function stopLiveUpdates() {
    if (liveTimerRef.current) clearInterval(liveTimerRef.current)
    liveTimerRef.current = null
  }

  function formatDisplayDate(iso) {
    try {
      const d = new Date(iso)
      const dd = String(d.getDate()).padStart(2, "0")
      const mm = String(d.getMonth() + 1).padStart(2, "0")
      const yy = d.getFullYear()
      const hh = String(d.getHours()).padStart(2, "0")
      const mi = String(d.getMinutes()).padStart(2, "0")
      return `${dd}/${mm}/${yy} ${hh}:${mi}`
    } catch {
      return iso || "-"
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <View style={styles.header}>
        <Ionicons name="shield" size={28} color={COLORS.primary} />
        <Text style={styles.title}>Emergency Center</Text>
        <Text style={styles.subtitle}>Mock view: All invites and updates on this device.</Text>
      </View>

      <FlatList
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        data={myInvites}
        keyExtractor={(inv) => inv.id}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListHeaderComponent={
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.sectionTitle}>Your Invites</Text>
              <TouchableOpacity onPress={refreshInvites} style={styles.iconBtn} accessibilityLabel="Refresh invites">
                <Ionicons name={loading ? "sync" : "refresh"} size={18} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.card}>
            <View style={styles.emptyBox}>
              <Ionicons name="mail-open" size={28} color={COLORS.gray} />
              <Text style={styles.emptyText}>No invites yet. Create one from the Register flow.</Text>
            </View>
          </View>
        }
        renderItem={({ item: inv }) => (
          <View style={styles.inviteCard}>
            <View style={styles.inviteHeader}>
              <Ionicons name="person-circle" size={22} color={COLORS.primary} />
              <Text style={styles.inviteTitle}>{inv?.sender?.name || "Traveler"}</Text>
              <View style={[styles.statusBadge, inv.status === "accepted" ? styles.badgeAccepted : inv.status === "declined" ? styles.badgeDeclined : styles.badgePending]}>
                <Ionicons
                  name={inv.status === "accepted" ? "checkmark-circle" : inv.status === "declined" ? "close-circle" : "time"}
                  size={14}
                  color={COLORS.white}
                />
                <Text style={styles.statusBadgeText}>{inv.status}</Text>
              </View>
            </View>

            <View style={styles.tripRow}>
              <Ionicons name="location" size={18} color={COLORS.primary} />
              <Text style={styles.tripText}>{inv?.trip?.destination || "Destination"}</Text>
            </View>
            <View style={styles.tripRow}>
              <Ionicons name="calendar" size={18} color={COLORS.primary} />
              <Text style={styles.tripText}>{formatDisplayDate(inv?.trip?.startDate)}</Text>
            </View>
            <View style={styles.tripRow}>
              <Ionicons name="navigate" size={18} color={COLORS.primary} />
              <Text style={styles.tripText}>{String(inv?.trip?.travelMode || "").toUpperCase()}</Text>
            </View>

            {inv.status === "pending" && (
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={[styles.secondaryBtn, { flex: 1 }]}
                  onPress={() => declineInvite(inv.id)}
                  activeOpacity={0.85}
                  accessibilityLabel="Decline invite"
                >
                  <Ionicons name="close" size={16} color={COLORS.darkGray} />
                  <Text style={styles.secondaryBtnText}>Decline</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.acceptBtn, { flex: 1 }]}
                  onPress={() => acceptInvite(inv.id)}
                  activeOpacity={0.85}
                  accessibilityLabel="Accept invite"
                >
                  <Ionicons name="checkmark" size={16} color={COLORS.white} />
                  <Text style={styles.acceptBtnText}>Accept</Text>
                </TouchableOpacity>
              </View>
            )}

            {inv.status === "accepted" && (
              <TouchableOpacity
                style={styles.viewLiveBtn}
                onPress={() => {
                  setActiveInviteId(inv.id)
                  startLiveUpdates()
                }}
                activeOpacity={0.85}
                accessibilityLabel="View live updates"
              >
                <Ionicons name="pulse" size={16} color={COLORS.white} />
                <Text style={styles.viewLiveBtnText}>View Live Updates</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        ListFooterComponent={
          activeInvite && activeInvite.status === "accepted" ? (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.sectionTitle}>Live Updates</Text>
                <TouchableOpacity onPress={startLiveUpdates} style={styles.iconBtn} accessibilityLabel="Refresh live feed">
                  <Ionicons name="refresh" size={18} color={COLORS.primary} />
                </TouchableOpacity>
              </View>
              <View style={styles.liveHeader}>
                <Ionicons name="airplane" size={20} color={COLORS.primary} />
                <Text style={styles.liveTitle}>{activeInvite?.trip?.destination}</Text>
              </View>
              <View style={[styles.feed, { paddingVertical: 8 }]}>
                {liveMessages.map((item) => (
                  <View key={item.id} style={styles.feedItem}>
                    <Ionicons name={item.icon || "information-circle"} size={16} color={COLORS.primary} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.feedText}>{item.text}</Text>
                      <Text style={styles.feedTime}>{formatDisplayDate(item.ts)}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingHorizontal: 24,
    paddingBottom: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  title: { fontSize: 26, fontWeight: "800", color: COLORS.secondary, marginTop: 8 },
  subtitle: { fontSize: 14, color: COLORS.gray, marginTop: 6 },
  content: { flex: 1 },
  scrollContent: { padding: 16, gap: 16 },
  card: {
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 16,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: COLORS.secondary },
  sectionText: { fontSize: 14, color: COLORS.darkGray, marginTop: 4 },
  row: { flexDirection: "row", gap: 10, alignItems: "center", marginTop: 12 },
  grow: { flex: 1 },
  inputWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: COLORS.lightGray,
    gap: 10,
  },
  input: { flex: 1, fontSize: 16, color: COLORS.secondary, fontWeight: "500" },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    elevation: 3,
  },
  primaryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "700" },
  iconBtn: { padding: 8, borderRadius: 8, backgroundColor: COLORS.accent },
  emptyBox: { alignItems: "center", gap: 8, paddingVertical: 12 },
  emptyText: { color: COLORS.gray },
  inviteCard: {
    backgroundColor: COLORS.accent,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    gap: 8,
  },
  inviteHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  inviteTitle: { flex: 1, fontSize: 16, fontWeight: "700", color: COLORS.secondary },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  badgeAccepted: { backgroundColor: COLORS.success },
  badgeDeclined: { backgroundColor: COLORS.error },
  badgePending: { backgroundColor: COLORS.primary },
  statusBadgeText: { color: COLORS.white, fontSize: 12, fontWeight: "700" },
  tripRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  tripText: { color: COLORS.darkGray, fontWeight: "600" },
  actionsRow: { flexDirection: "row", gap: 10, marginTop: 6 },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  secondaryBtnText: { color: COLORS.darkGray, fontSize: 14, fontWeight: "700" },
  acceptBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.success,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  acceptBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "700" },
  viewLiveBtn: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  viewLiveBtnText: { color: COLORS.white, fontSize: 13, fontWeight: "700" },
  liveHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  liveTitle: { fontSize: 16, fontWeight: "800", color: COLORS.secondary },
  feed: { maxHeight: 260, borderTopWidth: 1, borderTopColor: COLORS.lightGray, marginTop: 8 },
  feedItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  feedText: { color: COLORS.secondary, fontWeight: "600" },
  feedTime: { color: COLORS.gray, fontSize: 12, marginTop: 2 },
})
