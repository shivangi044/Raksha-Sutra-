// app/_layout.jsx
import { Stack } from "expo-router";
import { I18nProvider } from "../utils/i18n";

export default function RootLayout() {
  return (
  <I18nProvider>
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" options={{ title: "Login" }} />
      <Stack.Screen name="signup" options={{ title: "Sign Up" }} />
      <Stack.Screen name="register" options={{ title: "Register" }} />
      <Stack.Screen name="index" options={{ title: "Home" }} />
    <Stack.Screen name="safety" options={{ title: "Safety" }} />
  <Stack.Screen name="profile" options={{ title: "Profile" }} />
  <Stack.Screen name="settings" options={{ title: "Settings" }} />
  <Stack.Screen name="tripdet" options={{ title: "Trip Details" }} />
  <Stack.Screen name="history" options={{ title: "Trip History" }} />
      <Stack.Screen 
        name="sos" 
        options={{ 
          title: "Emergency SOS",
          gestureEnabled: false // Prevent accidental swipe back during emergency
        }} 
      />
    </Stack>
  </I18nProvider>
  );
}