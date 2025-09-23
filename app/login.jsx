import React, { useState, useEffect } from "react";
import { useRouter } from "expo-router";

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
import { loginUser } from "../utils/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

const { width, height } = Dimensions.get("window");

export default function LoginScreen({ navigation }) {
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
      setErrorMsg("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      const result = await loginUser(username, password);
      if (result.success) {
        // Persist auth so Home (index.jsx) can detect logged-in state
        try {
          await AsyncStorage.setItem("authToken", result.data.token);
          await AsyncStorage.setItem("userName", result.data.username || username.trim());
        } catch (storageErr) {
          // If storage fails, still navigate but Home may not reflect state
          console.warn("Failed to persist auth:", storageErr);
        }
        router.replace("/");
      } else {
        setErrorMsg(result.error);
      }
    } catch (error) {
      setErrorMsg(error.message || "Something went wrong. Please try again.");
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
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Sign in to continue</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <TextInput
                placeholder="Username"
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
                placeholder="Password"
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
                {isLoading ? "Signing In..." : "Sign In"}
              </Text>
            </TouchableOpacity>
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
