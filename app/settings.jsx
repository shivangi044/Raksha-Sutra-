"use client"

import { Ionicons } from "@expo/vector-icons"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { Alert, Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Switch, Text, View } from "react-native"
import { languages as supportedLanguages, useI18n } from "../utils/i18n"

export default function Settings() {
  const router = useRouter()
  const { t, lang, setLanguage } = useI18n()
  const [darkMode, setDarkMode] = useState(false)
  const [langModal, setLangModal] = useState(false)

  useEffect(() => {
    // could read and apply theme here if persisted
  }, [])

  const changeNumber = () => {
    Alert.alert(t("settings.changeNumber"), "This is a placeholder action.")
  }

  const clearHistory = async () => {
    Alert.alert(t("settings.deleteHistory"), t("settings.deleteHistoryConfirm"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem("tripHistory")
        },
      },
    ])
  }

  const removeAccount = async () => {
    Alert.alert(t("settings.removeAccount"), t("settings.removeAccountConfirm"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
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
          <Text style={styles.headerTitle}>{t("common.settings")}</Text>
          <View style={styles.headerBtn} />
        </View>

        {/* Items */}
        <View style={styles.card}>
          <Pressable style={styles.row} onPress={changeNumber}>
            <View style={[styles.icon, { backgroundColor: "#EFF6FF" }]}>
              <Ionicons name="call" size={18} color="#2563EB" />
            </View>
            <Text style={styles.rowText}>{t("settings.changeNumber")}</Text>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </Pressable>

          <View style={styles.separator} />

          <View style={styles.row}>
            <View style={[styles.icon, { backgroundColor: "#F5F3FF" }]}>
              <Ionicons name="moon" size={18} color="#7C3AED" />
            </View>
            <Text style={styles.rowText}>{t("settings.darkTheme")}</Text>
            <Switch value={darkMode} onValueChange={setDarkMode} />
          </View>

          <View style={styles.separator} />

          <Pressable style={styles.row} onPress={() => setLangModal(true)}>
            <View style={[styles.icon, { backgroundColor: "#ECFEFF" }]}> 
              <Ionicons name="language" size={18} color="#0891B2" />
            </View>
            <Text style={styles.rowText}>{t("settings.language")}: {lang}</Text>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </Pressable>

          <View style={styles.separator} />

          <Pressable style={styles.row} onPress={clearHistory}>
            <View style={[styles.icon, { backgroundColor: "#FEF2F2" }]}>
              <Ionicons name="trash" size={18} color="#DC2626" />
            </View>
            <Text style={styles.rowText}>{t("settings.deleteHistory")}</Text>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </Pressable>

          <View style={styles.separator} />

          <Pressable style={styles.row} onPress={removeAccount}>
            <View style={[styles.icon, { backgroundColor: "#FFF7ED" }]}>
              <Ionicons name="person-remove" size={18} color="#F97316" />
            </View>
            <Text style={styles.rowText}>{t("settings.removeAccount")}</Text>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </Pressable>

          <View style={styles.separator} />

          <Pressable style={styles.row} onPress={logout}>
            <View style={[styles.icon, { backgroundColor: "#EEF2FF" }]}>
              <Ionicons name="log-out" size={18} color="#4F46E5" />
            </View>
            <Text style={[styles.rowText, { color: "#111827" }]}>{t("common.logout")}</Text>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </Pressable>
        </View>

        {/* Language Modal */}
        <Modal visible={langModal} animationType="slide" transparent onRequestClose={() => setLangModal(false)}>
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t("settings.pickLanguage")}</Text>
                <Pressable onPress={() => setLangModal(false)} style={styles.modalClose}>
                  <Ionicons name="close" size={20} color="#111827" />
                </Pressable>
              </View>
              <ScrollView style={{ maxHeight: 360 }}>
                {supportedLanguages.map((l) => (
                  <Pressable key={l.code} style={styles.langRow} onPress={() => { setLanguage(l.code); setLangModal(false); }}>
                    <Text style={[styles.langText, l.code === lang && { fontWeight: "800", color: "#111827" }]}>
                      {l.name} ({l.code})
                    </Text>
                    {l.code === lang ? <Ionicons name="checkmark" size={18} color="#10B981" /> : null}
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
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
  modalBackdrop: { flex: 1, backgroundColor: "#0008", alignItems: "center", justifyContent: "center", padding: 16 },
  modalCard: { backgroundColor: "#fff", borderRadius: 12, padding: 16, width: "100%" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  modalTitle: { fontSize: 16, fontWeight: "800", color: "#111827" },
  modalClose: { padding: 6 },
  langRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12 },
  langText: { fontSize: 15, color: "#374151" },
})
