import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { registerUser } from "../utils/api";

const COLORS = {
  primary: "#667eea",
  secondary: "#1a202c",
  white: "#ffffff",
  gray: "#a0aec0",
  lightGray: "#edf2f7",
  darkGray: "#4a5568",
  success: "#10B981",
  error: "#ef4444",
};

export default function Signup() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    username: "",
    email: "",
    phone: "",
    password: "",
    role: "user",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const setField = (key, value) => setForm((p) => ({ ...p, [key]: value }));

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.username.trim()) e.username = "Username is required";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = "Enter valid email";
    if (!/^\d{10}$/.test(form.phone)) e.phone = "Enter 10-digit phone";
    if (form.password.length < 6) e.password = "Min 6 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await registerUser({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        name: form.name.trim(),
        phone: form.phone.trim(),
      });
      // Backend returns message, username, role. No token on register.
      // Optionally auto-login UX: send user to login.
      Alert.alert("Success", "Registered successfully. Please sign in.", [
        { text: "OK", onPress: () => router.replace("/login") },
      ]);
    } catch (e) {
      Alert.alert("Registration failed", e.message || "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const onGoogle = () => {
    Alert.alert("Google Sign-In", "Google auth is not configured yet.");
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Ionicons name="person-add" size={32} color={COLORS.primary} />
          <Text style={styles.title}>Create your account</Text>
          <Text style={styles.subtitle}>Join RakshaSutra to travel safer</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Full Name"
            value={form.name}
            onChangeText={(t) => setField("name", t)}
            error={errors.name}
            icon="person"
            placeholder="e.g. Alex Johnson"
          />
          <Input
            label="Username"
            value={form.username}
            onChangeText={(t) => setField("username", t)}
            error={errors.username}
            icon="at"
            placeholder="e.g. alexjohnson"
            autoCapitalize="none"
          />
          <Input
            label="Email"
            value={form.email}
            onChangeText={(t) => setField("email", t)}
            error={errors.email}
            icon="mail"
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Input
            label="Phone Number"
            value={form.phone}
            onChangeText={(t) => setField("phone", t)}
            error={errors.phone}
            icon="call"
            placeholder="10-digit mobile"
            keyboardType="phone-pad"
            maxLength={10}
          />
          <Input
            label="Password"
            value={form.password}
            onChangeText={(t) => setField("password", t)}
            error={errors.password}
            icon="lock-closed"
            placeholder="Minimum 6 characters"
            secureTextEntry
          />

          <TouchableOpacity
            style={[styles.primaryButton, loading && styles.disabled]}
            onPress={onSubmit}
            disabled={loading}
          >
            <Text style={styles.primaryButtonText}>{loading ? "Creating..." : "Create Account"}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.googleButton} onPress={onGoogle}>
            <Ionicons name="logo-google" size={18} color="#1f2937" />
            <Text style={styles.googleText}>Continue with Google</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.replace("/login")}>
            <Text style={styles.loginLink}>Already have an account? Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Input({ label, error, icon, style, ...props }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, error && styles.inputError, style]}>        
        <TextInput style={styles.input} placeholderTextColor={COLORS.gray} {...props} />
        {icon ? <Ionicons name={icon} size={18} color={COLORS.primary} /> : null}
      </View>
      {error ? (
        <View style={styles.errRow}>
          <Ionicons name="alert-circle" size={14} color={COLORS.error} />
          <Text style={styles.errText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  scroll: { padding: 24 },
  header: { alignItems: "center", marginTop: 24, marginBottom: 16, gap: 6 },
  title: { fontSize: 24, fontWeight: "800", color: COLORS.secondary },
  subtitle: { color: COLORS.gray },
  form: { marginTop: 12 },
  label: { fontSize: 14, color: COLORS.secondary, fontWeight: "600", marginBottom: 6 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: COLORS.lightGray,
    gap: 10,
  },
  input: { flex: 1, color: COLORS.secondary, fontSize: 16, fontWeight: "500" },
  inputError: { borderColor: COLORS.error, backgroundColor: "#fef2f2" },
  errRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  errText: { color: COLORS.error, fontSize: 12, fontWeight: "600" },
  primaryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  disabled: { opacity: 0.7 },
  primaryButtonText: { color: "#fff", fontWeight: "800" },
  googleButton: {
    marginTop: 12,
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  googleText: { color: "#1f2937", fontWeight: "700" },
  loginLink: { marginTop: 16, textAlign: "center", color: COLORS.darkGray, fontWeight: "700" },
});
