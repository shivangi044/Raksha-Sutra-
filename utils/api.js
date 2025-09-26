// utils/api.js or root/api.js
import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_BASE_URL = "http://192.168.29.239:8000/";
export const API_BASE_URL = "http://192.168.0.157:8000";

// utils/api.js
export async function loginUser(email, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    headers: { 'Content-Type': 'application/json' }
  });
  return response.json();
}

// Django backend login (TokenAuthentication)
export async function loginDjango(username, password) {
  const res = await fetch(`${API_BASE_URL}/api/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok) {
    const msg = json?.error || json?.detail || 'Invalid credentials';
    throw new Error(msg);
  }
  // Expected shape: { message, username, role, token }
  return json;
}

// Helper to build headers with optional DRF Token auth
async function buildHeaders(extra = {}) {
  const token = await AsyncStorage.getItem('authToken');
  const headers = { 'Content-Type': 'application/json', ...extra };
  if (token) headers['Authorization'] = `Token ${token}`;
  return headers;
}

// Trip registration flow
export async function sendTripOtp(aadhaar_number) {
  const res = await fetch(`${API_BASE_URL}/api/trip/`, {
    method: 'POST',
    headers: await buildHeaders(),
    body: JSON.stringify({ aadhaar_number }),
  });
  const text = await res.text();
  try {
    const json = JSON.parse(text);
    if (!res.ok) throw new Error(json.error || 'Failed to send OTP');
    return json;
  } catch (e) {
    if (!res.ok) throw new Error(text || 'Failed to send OTP');
    return { message: 'OTP sent' };
  }
}

export async function verifyTripOtp(otp) {
  const res = await fetch(`${API_BASE_URL}/api/trip/`, {
    method: 'POST',
    headers: await buildHeaders(),
    body: JSON.stringify({ otp }),
  });
  const text = await res.text();
  try {
    const json = JSON.parse(text);
    if (!res.ok) throw new Error(json.error || 'Invalid OTP');
    return json;
  } catch (e) {
    if (!res.ok) throw new Error(text || 'Invalid OTP');
    return { message: 'OTP verified' };
  }
}

export async function createTrip(payload) {
  const res = await fetch(`${API_BASE_URL}/api/trip/`, {
    method: 'POST',
    headers: await buildHeaders(),
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok) {
    const msg = json?.error || json?.detail || 'Failed to create trip';
    throw new Error(msg);
  }
  return json;
}

// User registration
export async function registerUser({ username, email, password, role = 'user', name, phone }) {
  const body = { username, email, password, role };
  // Preserve extra fields for potential backend expansion
  if (name) body.name = name;
  if (phone) body.phone = phone;
  const res = await fetch(`${API_BASE_URL}/api/register/`, {
    method: 'POST',
    headers: await buildHeaders(),
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok) {
    const msg = json?.error || json?.detail || 'Registration failed';
    throw new Error(msg);
  }
  return json;
}
