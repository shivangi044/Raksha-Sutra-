// app/_layout.jsx
import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="login" options={{ title: "Login" }} />
      <Stack.Screen name="signup" options={{ title: "Sign Up" }} />
      <Stack.Screen name="register" options={{ title: "Register" }} />
      <Stack.Screen name="index" options={{ title: "Home" }} />
      <Stack.Screen 
        name="sos" 
        options={{ 
          title: "Emergency SOS",
          headerShown: false, // We'll use custom header in the SOS component
          gestureEnabled: false // Prevent accidental swipe back during emergency
        }} 
      />
    </Stack>
  );
}