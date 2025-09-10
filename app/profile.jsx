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
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem("userProfile")
        if (saved) {
          const data = JSON.parse(saved)
          setAvatar(data.avatar ?? null)
          setName(data.name ?? "")
          setEmail(data.email ?? "")
          setPhone(data.phone ?? "")
        }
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
    const data = { avatar, name, email, phone }
    await AsyncStorage.setItem("userProfile", JSON.stringify(data))
    // Keep a flat key for quick greeting lookup
    if (name) {
      await AsyncStorage.setItem("userName", name)
    }
    router.back()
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
          <View style={styles.headerBtn} />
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
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput value={name} onChangeText={setName} placeholder="Enter your name" style={styles.input} />

          <Text style={styles.label}>Email</Text>
          <TextInput value={email} onChangeText={setEmail} keyboardType="email-address" placeholder="you@example.com" style={styles.input} />

          <Text style={styles.label}>Phone</Text>
          <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+91-XXXXXXXXXX" style={styles.input} />
        </View>

        <Pressable style={styles.saveBtn} onPress={saveProfile}>
          <Ionicons name="save" size={18} color="#fff" />
          <Text style={styles.saveBtnText}>Save Changes</Text>
        </Pressable>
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
