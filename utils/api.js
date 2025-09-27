// utils/api.js or root/api.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// Use API_BASE_URL from app.config.js, fallback to hardcoded for development
export const API_BASE_URL = Constants.manifest?.extra?.API_BASE_URL || "http://192.168.29.239:8000";
console.log('🌐 API Base URL:', API_BASE_URL);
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
  const url = `${API_BASE_URL}/api/login/`;
  console.log('🔐 Login attempt:', { url, username, passwordLength: password.length });
  
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ username, password }),
    });
    
    const text = await res.text();
    console.log('🔐 Login response status:', res.status);
    console.log('🔐 Login response headers:', res.headers);
    console.log('🔐 Login response text:', text);
    
    let json;
    try { 
      json = JSON.parse(text); 
    } catch { 
      json = { raw: text };
      console.log('🔐 Failed to parse response as JSON'); 
    }
    
    if (!res.ok) {
      let msg = 'Invalid credentials';
      
      if (res.status === 400) {
        msg = json?.error || json?.detail || json?.message || 'Bad request - check username/password format';
      } else if (res.status === 401) {
        msg = json?.error || json?.detail || json?.message || 'Invalid username or password';
      } else if (res.status === 404) {
        msg = 'Login endpoint not found - server configuration issue';
      } else if (res.status >= 500) {
        msg = 'Server error - please try again later';
      } else {
        msg = json?.error || json?.detail || json?.message || text || `HTTP ${res.status}`;
      }
      
      console.log('🔐 Login failed:', msg);
      throw new Error(msg);
    }
    
    console.log('🔐 Login success:', json);
    // Expected shape: { message, username, role, token }
    return json;
    
  } catch (error) {
    if (error.name === 'TypeError' && error.message.includes('Network request failed')) {
      console.log('🔐 Network error - server might be down or URL incorrect');
      throw new Error('Unable to connect to server. Check if Django server is running and URL is correct.');
    }
    throw error;
  }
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
