import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "appLanguage";

export const languages = [
  { code: "en", name: "English" },
  // Indian languages (at least 5)
  { code: "hi", name: "हिन्दी" },
  { code: "bn", name: "বাংলা" },
  { code: "ta", name: "தமிழ்" },
  { code: "te", name: "తెలుగు" },
  { code: "mr", name: "मराठी" },
  { code: "gu", name: "ગુજરાતી" },
  // More languages
  { code: "pa", name: "ਪੰਜਾਬੀ" },
  { code: "kn", name: "ಕನ್ನಡ" },
  { code: "es", name: "Español" },
  { code: "fr", name: "Français" },
  { code: "ar", name: "العربية" },
  { code: "zh", name: "中文" },
];

// Minimal translations used across main screens
const dict = {
  en: {
    common: {
      settings: "Settings",
      back: "Back",
      continue: "Continue",
      completeRegistration: "Complete Registration",
      delete: "Delete",
      cancel: "Cancel",
      confirm: "Confirm",
      ok: "OK",
      logout: "Log Out",
    },
    settings: {
      changeNumber: "Change Mobile Number",
      darkTheme: "Dark Theme",
      deleteHistory: "Delete History",
      deleteHistoryConfirm: "Are you sure you want to clear local history?",
      removeAccount: "Remove Account",
      removeAccountConfirm: "This will remove local profile data.",
      logout: "Log Out",
      language: "Language",
      pickLanguage: "Choose your language",
    },
    login: {
      title: "Welcome Back",
      subtitle: "Sign in to continue",
      username: "Username",
      password: "Password",
      signIn: "Sign In",
      signingIn: "Signing In...",
      invalid: "Invalid credentials",
      networkError: "Network error. Check your connection and server.",
      cannotConnect: "Cannot connect to server. Please check your network.",
      noAccount: "Don’t have an account?",
      signUp: "Create Account",
    },
    history: { title: "Trip History", emptyTitle: "No trip created yet", emptySub: "Create your first trip to see it here.", registerTrip: "Register a Trip" },
    sos: { title: "Emergency SOS", assist: "Emergency Assistance", holdInfo: "Press and hold for 3 seconds to activate emergency alert", keepHolding: "Keep holding...", quickContacts: "Quick Emergency Contacts", safetyTips: "Emergency Safety Tips" },
    register: { identity: "Identity", tripDetails: "Trip Details", contacts: "Contacts", identityTitle: "Identity Verification", identitySubtitle: "Secure your journey with verified identity. Your data is encrypted and protected.", tripItinerary: "Trip Itinerary", addContacts: "Emergency Contacts" },
  },
  hi: {
    common: { settings: "सेटिंग्स", back: "वापस", continue: "जारी रखें", completeRegistration: "पंजीकरण पूर्ण करें", delete: "हटाएँ", cancel: "रद्द करें", confirm: "पुष्टि करें", ok: "ठीक है", logout: "लॉग आउट" },
    settings: { changeNumber: "मोबाइल नंबर बदलें", darkTheme: "डार्क थीम", deleteHistory: "इतिहास हटाएँ", deleteHistoryConfirm: "क्या आप स्थानीय इतिहास हटाना चाहते हैं?", removeAccount: "खाता हटाएँ", removeAccountConfirm: "यह स्थानीय प्रोफ़ाइल डेटा हटाएगा।", logout: "लॉग आउट", language: "भाषा", pickLanguage: "अपनी भाषा चुनें" },
  login: { title: "वापसी पर स्वागत है", subtitle: "जारी रखने के लिए साइन इन करें", username: "उपयोगकर्ता नाम", password: "पासवर्ड", signIn: "साइन इन", signingIn: "साइन इन हो रहा है...", invalid: "अमान्य प्रमाण-पत्र", networkError: "नेटवर्क त्रुटि।", cannotConnect: "सर्वर से कनेक्ट नहीं हो सका।", noAccount: "खाता नहीं है?", signUp: "खाता बनाएँ" },
    history: { title: "यात्रा इतिहास", emptyTitle: "अभी तक कोई यात्रा नहीं", emptySub: "अपनी पहली यात्रा बनाएँ।", registerTrip: "यात्रा पंजीकृत करें" },
    sos: { title: "आपातकालीन SOS", assist: "आपातकालीन सहायता", holdInfo: "आपातकाल सक्रिय करने के लिए 3 सेकंड दबाकर रखें", keepHolding: "पकड़े रहें...", quickContacts: "तत्काल संपर्क", safetyTips: "आपातकालीन सुरक्षा सुझाव" },
    register: { identity: "पहचान", tripDetails: "यात्रा विवरण", contacts: "संपर्क", identityTitle: "पहचान सत्यापन", identitySubtitle: "आपकी जानकारी सुरक्षित है।", tripItinerary: "यात्रा कार्यक्रम", addContacts: "आपातकालीन संपर्क" },
  },
  bn: {
    common: { settings: "সেটিংস", back: "ফিরে যান", continue: "চালিয়ে যান", completeRegistration: "নিবন্ধন সম্পূর্ণ করুন", delete: "মুছুন", cancel: "বাতিল", confirm: "নিশ্চিত", ok: "ঠিক আছে", logout: "লগ আউট" },
    settings: { changeNumber: "মোবাইল নম্বর পরিবর্তন", darkTheme: "ডার্ক থিম", deleteHistory: "ইতিহাস মুছুন", deleteHistoryConfirm: "লোকাল ইতিহাস মুছবেন?", removeAccount: "অ্যাকাউন্ট মুছুন", removeAccountConfirm: "লোকাল প্রোফাইল ডেটা মুছে যাবে।", logout: "লগ আউট", language: "ভাষা", pickLanguage: "আপনার ভাষা নির্বাচন করুন" },
  login: { title: "স্বাগতম", subtitle: "চালিয়ে যেতে সাইন ইন করুন", username: "ইউজারনেম", password: "পাসওয়ার্ড", signIn: "সাইন ইন", signingIn: "সাইন ইন হচ্ছে...", invalid: "অবৈধ তথ্য", noAccount: "অ্যাকাউন্ট নেই?", signUp: "অ্যাকাউন্ট তৈরি করুন" },
    history: { title: "ভ্রমণ ইতিহাস", emptyTitle: "এখনও কোনো ভ্রমণ নেই", emptySub: "প্রথম ভ্রমণ তৈরি করুন।", registerTrip: "ভ্রমণ নিবন্ধন" },
    sos: { title: "জরুরি SOS", assist: "জরুরি সহায়তা", holdInfo: "৩ সেকেন্ড ধরে চাপুন", keepHolding: "ধরে রাখুন...", quickContacts: "দ্রুত যোগাযোগ", safetyTips: "জরুরি সুরক্ষা টিপস" },
    register: { identity: "পরিচয়", tripDetails: "ভ্রমণ বিবরণ", contacts: "যোগাযোগ" },
  },
  ta: {
    common: { settings: "அமைப்புகள்", back: "பின்", continue: "தொடரவும்", completeRegistration: "பதிவை முடிக்கவும்", delete: "அழி", cancel: "ரத்து", confirm: "உறுதி", ok: "சரி", logout: "வெளியேறு" },
    settings: { changeNumber: "மொபைல் எண்ணை மாற்று", darkTheme: "டார்க் தீம்", deleteHistory: "வரலாறு நீக்கு", deleteHistoryConfirm: "உள்நாட்டு வரலாற்றை நீக்கவா?", removeAccount: "கணக்கை நீக்கு", removeAccountConfirm: "உள்நாட்டு சுயவிவரம் நீக்கப்படும்.", logout: "வெளியேறு", language: "மொழி", pickLanguage: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்" },
  login: { title: "மீண்டும் வரவேற்கிறோம்", subtitle: "தொடர சைன் இன் செய்யவும்", username: "பயனர் பெயர்", password: "கடவுச்சொல்", signIn: "சைன் இன்", signingIn: "சைன் இன் ஆகிறது...", invalid: "தவறான விபரங்கள்", noAccount: "கணக்கு இல்லையா?", signUp: "கணக்கு உருவாக்கவும்" },
    history: { title: "பயண வரலாறு", emptyTitle: "இன்னும் பயணம் இல்லை", emptySub: "முதல் பயணத்தை உருவாக்கவும்.", registerTrip: "பயணத்தை பதிவு செய்" },
    sos: { title: "அவசர SOS", assist: "அவசர உதவி", holdInfo: "3 விநாடிகள் அழுத்தி பிடிக்கவும்", keepHolding: "தொடர்ந்து பிடிக்கவும்..." },
    register: { identity: "அடையாளம்", tripDetails: "பயண விவரங்கள்", contacts: "அவசர தொடர்புகள்" },
  },
  te: {
    common: { settings: "సెట్టింగ్స్", back: "వెనుకకు", continue: "కొనసాగించండి", completeRegistration: "నమోదు పూర్తి చేయండి", delete: "తొలగించు", cancel: "రద్దు", confirm: "నిర్ధారించు", ok: "సరే", logout: "లాగ్అవుట్" },
    settings: { changeNumber: "మొబైల్ నంబర్ మార్చండి", darkTheme: "డార్క్ థీమ్", deleteHistory: "చరిత్ర తొలగించు", deleteHistoryConfirm: "లోకల్ చరిత్ర తొలగించాలా?", removeAccount: "ఖాతా తొలగించు", removeAccountConfirm: "లోకల్ ప్రొఫైల్ డేటా తొలగించబడుతుంది.", logout: "లాగ్అవుట్", language: "భాష", pickLanguage: "మీ భాషను ఎంచుకోండి" },
  login: { title: "తిరిగి స్వాగతం", subtitle: "కొనసాగించడానికి సైన్ ఇన్ చేయండి", username: "వాడుకరి పేరు", password: "పాస్‌వర్డ్", signIn: "సైన్ ఇన్", signingIn: "సైన్ ఇన్ అవుతోంది...", invalid: "చెల్లని వివరాలు", noAccount: "ఖాతా లేదా?", signUp: "ఖాతా సృష్టించండి" },
    history: { title: "ప్రయాణ చరిత్ర", emptyTitle: "ఇంకా ప్రయాణం లేదు", emptySub: "మీ మొదటి ప్రయాణాన్ని సృష్టించండి.", registerTrip: "ప్రయాణాన్ని నమోదు చేయండి" },
  },
  mr: {
    common: { settings: "सेटिंग्ज", back: "मागे", continue: "पुढे", completeRegistration: "नोंदणी पूर्ण करा", delete: "हटवा", cancel: "रद्द", confirm: "निश्चित करा", ok: "ठीक", logout: "लॉग आउट" },
    settings: { changeNumber: "मोबाइल नंबर बदला", darkTheme: "डार्क थीम", deleteHistory: "इतिहास हटवा", deleteHistoryConfirm: "स्थानिक इतिहास हटवायचा?", removeAccount: "खाते काढा", removeAccountConfirm: "स्थानिक प्रोफाइल डेटा काढला जाईल.", logout: "लॉग आउट", language: "भाषा", pickLanguage: "आपली भाषा निवडा" },
  login: { title: "परत स्वागत आहे", subtitle: "पुढे जाण्यासाठी साइन इन करा", username: "वापरकर्तानाव", password: "पासवर्ड", signIn: "साइन इन", signingIn: "साइन इन होत आहे...", invalid: "अवैध तपशील", noAccount: "खाते नाही?", signUp: "खाते तयार करा" },
  },
  gu: {
    common: { settings: "સેટિંગ્સ", back: "પાછળ", continue: "ચાલુ રાખો", completeRegistration: "નોંધણી પૂર્ણ કરો", delete: "કાઢી નાખો", cancel: "રદ કરો", confirm: "ખાતરી કરો", ok: "બરાબર", logout: "લોગ આઉટ" },
    settings: { changeNumber: "મોબાઇલ નંબર બદલો", darkTheme: "ડાર્ક થીમ", deleteHistory: "ઇતિહાસ કાઢો", deleteHistoryConfirm: "લોકલ ઇતિહાસ કાડશો?", removeAccount: "એકાઉન્ટ કાઢો", removeAccountConfirm: "લોકલ પ્રોફાઇલ ડેટા કાઢાશે.", logout: "લોગ આઉટ", language: "ભાષા", pickLanguage: "તમારી ભાષા પસંદ કરો" },
  login: { title: "પરત આવકાર", subtitle: "આગળ વધવા સાઇન ઇન કરો", username: "વપરાશકર્તા નામ", password: "પાસવર્ડ", signIn: "સાઇન ઇન", signingIn: "સાઇન ઇન થઈ રહ્યું છે...", invalid: "અમાન્ય વિગતો", noAccount: "એકાઉન્ટ નથી?", signUp: "એકાઉન્ટ બનાવો" },
  },
  pa: { common: { settings: "ਸੈਟਿੰਗਾਂ" }, login: { title: "ਵਾਪਸ ਸੁਆਗਤ" } },
  kn: { common: { settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು" }, login: { title: "ಮತ್ತೆ ಸ್ವಾಗತ" } },
  es: { common: { settings: "Ajustes", back: "Atrás", continue: "Continuar", logout: "Cerrar sesión" }, login: { title: "Bienvenido de nuevo", subtitle: "Inicia sesión para continuar", username: "Usuario", password: "Contraseña", signIn: "Iniciar sesión", noAccount: "¿No tienes cuenta?", signUp: "Crear cuenta" }, settings: { language: "Idioma", pickLanguage: "Elige tu idioma" } },
  fr: { common: { settings: "Paramètres", back: "Retour", continue: "Continuer", logout: "Déconnexion" }, login: { title: "Bon retour", subtitle: "Connectez-vous pour continuer", username: "Nom d'utilisateur", password: "Mot de passe", signIn: "Se connecter", noAccount: "Pas de compte ?", signUp: "Créer un compte" }, settings: { language: "Langue", pickLanguage: "Choisissez votre langue" } },
  ar: { common: { settings: "الإعدادات", back: "رجوع", continue: "متابعة", logout: "تسجيل الخروج" }, login: { title: "مرحباً بعودتك", subtitle: "سجّل للدخول للمتابعة", username: "اسم المستخدم", password: "كلمة المرور", signIn: "تسجيل الدخول", noAccount: "ليس لديك حساب؟", signUp: "إنشاء حساب" }, settings: { language: "اللغة", pickLanguage: "اختر لغتك" } },
  zh: { common: { settings: "设置", back: "返回", continue: "继续", logout: "退出登录" }, login: { title: "欢迎回来", subtitle: "登录以继续", username: "用户名", password: "密码", signIn: "登录", noAccount: "还没有账号？", signUp: "创建账号" }, settings: { language: "语言", pickLanguage: "选择你的语言" } },
};

function get(obj, path, fallback) {
  const parts = path.split(".");
  let cur = obj;
  for (const p of parts) {
    if (cur && Object.prototype.hasOwnProperty.call(cur, p)) cur = cur[p];
    else return fallback;
  }
  return cur ?? fallback;
}

const I18nCtx = createContext({ t: (k) => k, lang: "en", setLanguage: () => {}, languages });

export function I18nProvider({ children }) {
  const [lang, setLang] = useState("en");

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved && dict[saved]) setLang(saved);
      } catch {}
    })();
  }, []);

  const setLanguage = async (code) => {
    if (!dict[code]) return;
    setLang(code);
    try { await AsyncStorage.setItem(STORAGE_KEY, code); } catch {}
  };

  const value = useMemo(() => ({
    lang,
    setLanguage,
    languages,
    t: (key, fallback) => get(dict[lang] || dict.en, key, fallback || key),
  }), [lang]);

  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useI18n() {
  return useContext(I18nCtx);
}
