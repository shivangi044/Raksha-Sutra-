import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useI18n } from "../utils/i18n";

import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { loginDjango } from "../utils/api";

const { width, height } = Dimensions.get("window");

export default function LoginScreen({ navigation }) {
  const { t } = useI18n();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const router = useRouter();

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setErrorMsg(t("login.invalid"));
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      console.log("🔐 Starting login for username:", username.trim());
      const res = await loginDjango(username.trim(), password);
      console.log("🔐 Login response received:", res);

      // Persist auth so Home (index.jsx) can detect logged-in state
      try {
        if (res?.token) {
          await AsyncStorage.setItem("authToken", res.token);
          console.log("🔐 Token saved successfully");
        }
        if (res?.username) {
          await AsyncStorage.setItem("userName", res.username);
          console.log("🔐 Username saved successfully");
        }
        if (res?.role) {
          const profile = { role: res.role };
          await AsyncStorage.setItem("userProfile", JSON.stringify(profile));
          console.log("🔐 Profile saved successfully");
        }
      } catch (storageErr) {
        console.warn("Failed to persist auth:", storageErr);
      }

      console.log("🔐 Navigating to home...");
      router.replace("/");
    } catch (error) {
      console.error("🔐 Login error:", error);
  let errorMessage = t("login.invalid");

      // Show more specific error messages
      if (error.message) {
        if (error.message.toLowerCase().includes("network")) {
          errorMessage = t("login.networkError");
        } else if (error.message.toLowerCase().includes("unable to")) {
          errorMessage = t("login.cannotConnect");
        } else {
          errorMessage = error.message;
        }
      }

      setErrorMsg(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <View style={styles.logo}>
                <View style={styles.logoInner} />
              </View>
            </View>
            <Text style={styles.title}>{t("login.title")}</Text>
            <Text style={styles.subtitle}>{t("login.subtitle")}</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <TextInput
                placeholder={t("login.username")}
                placeholderTextColor="#A0A5BA"
                value={username}
                onChangeText={(text) => {
                  setUsername(text);
                  setErrorMsg("");
                }}
                style={[
                  styles.input,
                  username.length > 0 && styles.inputFocused,
                ]}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <TextInput
                placeholder={t("login.password")}
                placeholderTextColor="#A0A5BA"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setErrorMsg("");
                }}
                secureTextEntry
                style={[
                  styles.input,
                  password.length > 0 && styles.inputFocused,
                ]}
                autoCapitalize="none"
              />
            </View>

            {errorMsg ? (
              <Animated.View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </Animated.View>
            ) : null}

            <TouchableOpacity
              style={[
                styles.loginButton,
                isLoading && styles.loginButtonDisabled,
              ]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              <Text style={styles.loginButtonText}>
                {isLoading ? t("login.signingIn") : t("login.signIn")}
              </Text>
            </TouchableOpacity>

            {/* Sign up CTA for new users */}
            <View style={{ height: 16 }} />
            <View style={styles.signupContainer}>
              <Text style={styles.signupText}>{t("login.noAccount", "Don’t have an account?")} </Text>
              <TouchableOpacity onPress={() => router.push("/signup")}>
                <Text style={styles.signupLink}>{t("login.signUp", "Create Account")}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FE" },
  keyboardView: { flex: 1 },
  content: { flex: 1, paddingHorizontal: 24, justifyContent: "space-between" },
  header: { alignItems: "center", paddingTop: height * 0.08 },
  logoContainer: { marginBottom: 32 },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: "#6C5CE7",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#6C5CE7",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  logoInner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    opacity: 0.9,
  },
  title: { fontSize: 32, fontWeight: "700", color: "#2D3748", marginBottom: 8 },
  subtitle: { fontSize: 16, color: "#718096", fontWeight: "400" },
  form: {
    flex: 1,
    justifyContent: "center",
    maxWidth: width * 0.9,
    alignSelf: "center",
    width: "100%",
  },
  inputContainer: { marginBottom: 20 },
  input: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 18,
    fontSize: 16,
    color: "#2D3748",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  inputFocused: {
    borderColor: "#6C5CE7",
    shadowColor: "#6C5CE7",
    shadowOpacity: 0.15,
  },
  errorContainer: {
    backgroundColor: "#FED7D7",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: "#E53E3E",
  },
  errorText: { color: "#C53030", fontSize: 14, fontWeight: "500" },
  loginButton: {
    backgroundColor: "#6C5CE7",
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: "center",
    shadowColor: "#6C5CE7",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    marginTop: 8,
  },
  loginButtonDisabled: { backgroundColor: "#A0AEC0", shadowOpacity: 0.1 },
  loginButtonText: { color: "#FFFFFF", fontSize: 18, fontWeight: "600" },
  forgotPassword: { alignItems: "center", marginTop: 24 },
  forgotPasswordText: { color: "#6C5CE7", fontSize: 15, fontWeight: "500" },
  footer: { paddingBottom: 32 },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: 32 },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#E2E8F0" },
  dividerText: {
    marginHorizontal: 16,
    color: "#718096",
    fontSize: 14,
    fontWeight: "500",
  },
  socialButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#E2E8F0",
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 24,
  },
  socialButtonText: { color: "#4A5568", fontSize: 16, fontWeight: "600" },
  signupContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  signupText: {
    color: "#718096",
    fontSize: 15,
  },
  signupLink: {
    color: "#6C5CE7",
    fontSize: 15,
    fontWeight: "600",
  },
});
