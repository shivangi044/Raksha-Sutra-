"use client"

import { Ionicons } from "@expo/vector-icons"
import AsyncStorage from "@react-native-async-storage/async-storage"
import * as ImagePicker from "expo-image-picker"
import { useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { Image, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"

export default function Profile() {
  const router = useRouter()
  const [avatar, setAvatar] = useState(null)
  const [username, setUsername] = useState("")
  const [phone, setPhone] = useState("")
  const [gender, setGender] = useState("")
  const [location, setLocation] = useState("")
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem("userProfile")
        let data = {}
        if (saved) {
          try { data = JSON.parse(saved) || {} } catch { data = {} }
        }
        const storedUserName = (await AsyncStorage.getItem("userName")) || ""
        // Backward compatibility: map legacy keys if present
        setAvatar(data.avatar ?? null)
        setUsername(data.username ?? data.name ?? storedUserName ?? "")
        setPhone(data.phone ?? data.mobile ?? "")
        setGender(data.gender ?? "")
        setLocation(data.location ?? "")
      } catch {}
    })()
  }, [])

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (status !== "granted") {
      alert("Permission to access gallery is required!")
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    })
    if (!result.canceled) {
      setAvatar(result.assets?.[0]?.uri ?? null)
    }
  }

  const removeImage = () => setAvatar(null)

  const saveProfile = async () => {
    const data = { avatar, username, phone, gender, location }
    await AsyncStorage.setItem("userProfile", JSON.stringify(data))
    // Keep a flat key for quick greeting lookup
    if (username) {
      await AsyncStorage.setItem("userName", username)
    }
    setEditing(false)
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </Pressable>
          <Text style={styles.headerTitle}>Profile</Text>
          {!editing ? (
            <Pressable onPress={() => setEditing(true)} style={styles.headerBtn} accessibilityRole="button" accessibilityLabel="Edit profile">
              <Ionicons name="create" size={22} color="#111827" />
            </Pressable>
          ) : (
            <Pressable onPress={() => setEditing(false)} style={styles.headerBtn} accessibilityRole="button" accessibilityLabel="Cancel editing">
              <Ionicons name="close" size={22} color="#111827" />
            </Pressable>
          )}
        </View>

        {/* Avatar */}
        <View style={styles.avatarWrap}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Ionicons name="person" size={48} color="#9CA3AF" />
            </View>
          )}
          {editing ? (
            <View style={styles.avatarActions}>
              <Pressable style={[styles.iconBtn, { backgroundColor: "#EFF6FF" }]} onPress={pickImage}>
                <Ionicons name="image" size={18} color="#3B82F6" />
                <Text style={styles.iconBtnText}>Add/Change</Text>
              </Pressable>
              {avatar ? (
                <Pressable style={[styles.iconBtn, { backgroundColor: "#FEF2F2" }]} onPress={removeImage}>
                  <Ionicons name="trash" size={18} color="#DC2626" />
                  <Text style={styles.iconBtnText}>Remove</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>

        {!editing ? (
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <View style={[styles.detailIcon, { backgroundColor: "#EEF2FF" }]}>
                <Ionicons name="person" size={18} color="#4F46E5" />
              </View>
              <Text style={styles.detailLabel}>Username</Text>
              <Text style={styles.detailValue}>{username || "—"}</Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.detailRow}>
              <View style={[styles.detailIcon, { backgroundColor: "#ECFEFF" }]}>
                <Ionicons name="call" size={18} color="#06B6D4" />
              </View>
              <Text style={styles.detailLabel}>Mobile</Text>
              <Text style={styles.detailValue}>{phone || "—"}</Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.detailRow}>
              <View style={[styles.detailIcon, { backgroundColor: "#FEF9C3" }]}>
                <Ionicons name="male-female" size={18} color="#F59E0B" />
              </View>
              <Text style={styles.detailLabel}>Gender</Text>
              <Text style={styles.detailValue}>{gender || "—"}</Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.detailRow}>
              <View style={[styles.detailIcon, { backgroundColor: "#DCFCE7" }]}>
                <Ionicons name="location" size={18} color="#10B981" />
              </View>
              <Text style={styles.detailLabel}>Location</Text>
              <Text style={styles.detailValue}>{location || "—"}</Text>
            </View>
          </View>
        ) : (
          <>
            {/* Edit Form */}
            <View style={styles.form}>
              <Text style={styles.label}>Username</Text>
              <TextInput value={username} onChangeText={setUsername} placeholder="Enter username" style={styles.input} />

              <Text style={styles.label}>Mobile Number</Text>
              <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+91-XXXXXXXXXX" style={styles.input} />

              <Text style={styles.label}>Gender</Text>
              <TextInput value={gender} onChangeText={setGender} placeholder="Male / Female / Other" style={styles.input} />

              <Text style={styles.label}>Location</Text>
              <TextInput value={location} onChangeText={setLocation} placeholder="City, Country" style={styles.input} />
            </View>

            <Pressable style={styles.saveBtn} onPress={saveProfile}>
              <Ionicons name="save" size={18} color="#fff" />
              <Text style={styles.saveBtnText}>Save Changes</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  content: { padding: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  headerBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#111827" },

  avatarWrap: { alignItems: "center", marginTop: 12, marginBottom: 20 },
  avatar: { width: 120, height: 120, borderRadius: 60, backgroundColor: "#E5E7EB" },
  avatarPlaceholder: { alignItems: "center", justifyContent: "center" },
  avatarActions: { flexDirection: "row", gap: 10, marginTop: 12 },
  iconBtn: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  iconBtnText: { color: "#1F2937", fontWeight: "600" },

  detailsCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 8,
    marginTop: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 12,
  },
  detailIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: { width: 90, color: "#6B7280", fontWeight: "700" },
  detailValue: { flex: 1, color: "#111827", fontSize: 16, fontWeight: "700" },
  separator: { height: 1, backgroundColor: "#F3F4F6", marginHorizontal: 12 },

  form: { backgroundColor: "#fff", borderRadius: 12, padding: 16, gap: 8 },
  label: { fontSize: 12, color: "#6B7280", fontWeight: "600" },
  input: {
    backgroundColor: "#F3F4F6",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: "#111827",
    marginBottom: 8,
  },

  saveBtn: {
    marginTop: 16,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2563EB",
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnText: { color: "#fff", fontSize: 16, fontWeight: "700" },
})
