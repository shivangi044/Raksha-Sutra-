"use client"

import { Ionicons } from "@expo/vector-icons"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useRouter } from "expo-router"
import { useState } from "react"
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Switch, Text, View } from "react-native"

export default function Settings() {
  const router = useRouter()
  const [darkMode, setDarkMode] = useState(false)

  const changeNumber = () => {
    Alert.alert("Change Mobile Number", "This is a placeholder action.")
  }

  const clearHistory = async () => {
    Alert.alert("Delete History", "Are you sure you want to clear local history?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem("tripHistory")
        },
      },
    ])
  }

  const removeAccount = async () => {
    Alert.alert("Remove Account", "This will remove local profile data.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.multiRemove(["authToken", "userName", "userProfile"]) 
          router.replace("/login")
        },
      },
    ])
  }

  const logout = async () => {
    await AsyncStorage.multiRemove(["authToken", "userName"]) 
    router.replace("/login")
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </Pressable>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={styles.headerBtn} />
        </View>

        {/* Items */}
        <View style={styles.card}>
          <Pressable style={styles.row} onPress={changeNumber}>
            <View style={[styles.icon, { backgroundColor: "#EFF6FF" }]}>
              <Ionicons name="call" size={18} color="#2563EB" />
            </View>
            <Text style={styles.rowText}>Change Mobile Number</Text>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </Pressable>

          <View style={styles.separator} />

          <View style={styles.row}>
            <View style={[styles.icon, { backgroundColor: "#F5F3FF" }]}>
              <Ionicons name="moon" size={18} color="#7C3AED" />
            </View>
            <Text style={styles.rowText}>Dark Theme</Text>
            <Switch value={darkMode} onValueChange={setDarkMode} />
          </View>

          <View style={styles.separator} />

          <Pressable style={styles.row} onPress={clearHistory}>
            <View style={[styles.icon, { backgroundColor: "#FEF2F2" }]}>
              <Ionicons name="trash" size={18} color="#DC2626" />
            </View>
            <Text style={styles.rowText}>Delete History</Text>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </Pressable>

          <View style={styles.separator} />

          <Pressable style={styles.row} onPress={removeAccount}>
            <View style={[styles.icon, { backgroundColor: "#FFF7ED" }]}>
              <Ionicons name="person-remove" size={18} color="#F97316" />
            </View>
            <Text style={styles.rowText}>Remove Account</Text>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </Pressable>

          <View style={styles.separator} />

          <Pressable style={styles.row} onPress={logout}>
            <View style={[styles.icon, { backgroundColor: "#EEF2FF" }]}>
              <Ionicons name="log-out" size={18} color="#4F46E5" />
            </View>
            <Text style={[styles.rowText, { color: "#111827" }]}>Log Out</Text>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </Pressable>
        </View>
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

  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 8,
    marginTop: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 12,
  },
  rowText: { flex: 1, fontSize: 16, color: "#374151", fontWeight: "600" },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  separator: { height: 1, backgroundColor: "#F3F4F6", marginHorizontal: 12 },
})
