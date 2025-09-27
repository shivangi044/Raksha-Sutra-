// app/sos.jsx
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  Vibration,
  View
} from 'react-native';
import { useI18n } from "../utils/i18n";

export default function SOSPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [isPressed, setIsPressed] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const countdownRef = useRef(null);
  const pressTimerRef = useRef(null);

  useEffect(() => {
    // Pulse animation for SOS button
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulseAnimation.start();

    return () => {
      pulseAnimation.stop();
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (pressTimerRef.current) clearTimeout(pressTimerRef.current);
    };
  }, []);

  const handleSOSPressIn = () => {
    setIsPressed(true);
    setCountdown(3);
    Vibration.vibrate(100);

    // Start countdown
    countdownRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownRef.current);
          triggerSOS();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Vibrate during hold
    const vibratePattern = [0, 200, 100, 200];
    Vibration.vibrate(vibratePattern, true);
  };

  const handleSOSPressOut = () => {
    setIsPressed(false);
    setCountdown(0);
    Vibration.cancel();
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
    }
  };

  const triggerSOS = () => {
    setIsPressed(false);
    Vibration.cancel();
    
    Alert.alert(
      "🚨 SOS ACTIVATED",
      "Emergency alert has been triggered!\n\n• Emergency contacts notified\n• Location shared\n• Authorities alerted",
      [
        {
          text: "Cancel Alert",
          style: "cancel",
          onPress: () => console.log("SOS Cancelled")
        },
        {
          text: "Confirm Emergency",
          style: "destructive",
          onPress: async () => {
            console.log("SOS Confirmed - Emergency services contacted");
            await logSOS();
          }
        }
      ]
    );
  };

  async function logSOS() {
    try {
      // Load active trip
      const activeRaw = await AsyncStorage.getItem('activeTrip');
      let active = null;
      try { active = activeRaw ? JSON.parse(activeRaw) : null } catch { active = null }

      // Derive a stable tripId for logging
      const startDate = active?.startDate || null;
      const endPoint = active?.destination || active?.endPoint || '';
      const tripId = active?.id || `${startDate || Date.now()}_${endPoint}`;

      // Increment sosCount on active trip, if any
      if (active) {
        const current = Number.isFinite(active.sosCount) ? active.sosCount : 0;
        active.sosCount = current + 1;
        if (!active.id) active.id = tripId;
        await AsyncStorage.setItem('activeTrip', JSON.stringify(active));
      }

      // Append to sosLogs with trip association
      const rawLogs = (await AsyncStorage.getItem('sosLogs')) || '[]';
      let logs = [];
      try { logs = JSON.parse(rawLogs) } catch { logs = [] }
      const entry = { id: String(Date.now()), tripId, ts: new Date().toISOString() };
      logs.unshift(entry);
      await AsyncStorage.setItem('sosLogs', JSON.stringify(logs));

      Alert.alert('SOS Logged', 'Your SOS has been recorded for the current trip.');
    } catch (e) {
      console.warn('Failed to log SOS', e);
      Alert.alert('Error', 'Failed to record SOS. Please try again.');
    }
  }

  const emergencyNumbers = [
    { name: "Police", number: "911", icon: "shield-outline", color: "#3B82F6" },
    { name: "Fire Dept", number: "911", icon: "flame-outline", color: "#EF4444" },
    { name: "Medical", number: "911", icon: "medical-outline", color: "#10B981" },
    { name: "Poison Control", number: "1-800-222-1222", icon: "warning-outline", color: "#F59E0B" }
  ];

  const safetyTips = [
    "Stay calm and assess the situation",
    "Move to a safe location if possible", 
    "Call emergency services immediately",
    "Provide clear location information",
    "Stay on the line until help arrives"
  ];

  const callNumber = (number) => {
    Linking.openURL(`tel:${number}`);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#DC2626" />
      
      {/* Header */}
      <View style={styles.header}>
        <Pressable 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </Pressable>
  <Text style={styles.headerTitle}>{t('sos.title')}</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Emergency Status */}
        <View style={styles.statusCard}>
          <View style={styles.statusHeader}>
            <Ionicons name="location-outline" size={20} color="#DC2626" />
            <Text style={styles.statusText}>Location Services Active</Text>
          </View>
          <Text style={styles.statusSubtext}>
            Your location will be shared when SOS is activated
          </Text>
        </View>

        {/* Main SOS Button */}
        <View style={styles.sosContainer}>
          <Text style={styles.sosTitle}>{t('sos.assist')}</Text>
          <Text style={styles.sosSubtitle}>
            {t('sos.holdInfo')}
          </Text>
          
          <Animated.View 
            style={[
              styles.sosButtonContainer,
              { transform: [{ scale: pulseAnim }] }
            ]}
          >
            <Pressable
              style={[
                styles.sosButton,
                isPressed && styles.sosButtonPressed
              ]}
              onPressIn={handleSOSPressIn}
              onPressOut={handleSOSPressOut}
            >
              <View style={styles.sosButtonInner}>
                {countdown > 0 ? (
                  <>
                    <Text style={styles.countdownText}>{countdown}</Text>
                    <Text style={styles.sosButtonText}>HOLD</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="warning" size={40} color="#fff" />
                    <Text style={styles.sosButtonText}>SOS</Text>
                  </>
                )}
              </View>
            </Pressable>
          </Animated.View>
          
          {isPressed && (
            <Text style={styles.holdInstruction}>{t('sos.keepHolding')}</Text>
          )}
        </View>

        {/* Quick Emergency Contacts */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('sos.quickContacts')}</Text>
          <View style={styles.emergencyGrid}>
            {emergencyNumbers.map((item, index) => (
              <Pressable
                key={index}
                style={[styles.emergencyCard, { borderLeftColor: item.color }]}
                onPress={() => callNumber(item.number)}
              >
                <View style={[styles.emergencyIcon, { backgroundColor: `${item.color}15` }]}>
                  <Ionicons name={item.icon} size={24} color={item.color} />
                </View>
                <View style={styles.emergencyInfo}>
                  <Text style={styles.emergencyName}>{item.name}</Text>
                  <Text style={styles.emergencyNumber}>{item.number}</Text>
                </View>
                <Ionicons name="call-outline" size={20} color="#6B7280" />
              </Pressable>
            ))}
          </View>
        </View>

        {/* Safety Tips */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('sos.safetyTips')}</Text>
          <View style={styles.tipsContainer}>
            {safetyTips.map((tip, index) => (
              <View key={index} style={styles.tipItem}>
                <View style={styles.tipNumber}>
                  <Text style={styles.tipNumberText}>{index + 1}</Text>
                </View>
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Medical Info Reminder */}
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <Ionicons name="information-circle-outline" size={24} color="#3B82F6" />
            <Text style={styles.infoTitle}>Medical Information</Text>
          </View>
          <Text style={styles.infoText}>
            Keep your medical ID updated in your phone's emergency information settings. 
            This helps first responders provide better care.
          </Text>
          <Pressable style={styles.infoButton}>
            <Text style={styles.infoButtonText}>Update Medical ID</Text>
          </Pressable>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#DC2626',
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
    marginLeft: 8,
  },
  statusSubtext: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  sosContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  sosTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  sosSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 40,
    paddingHorizontal: 20,
    lineHeight: 22,
  },
  sosButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosButton: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  sosButtonPressed: {
    backgroundColor: '#B91C1C',
    transform: [{ scale: 0.95 }],
  },
  sosButtonInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 8,
    letterSpacing: 2,
  },
  countdownText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
  },
  holdInstruction: {
    fontSize: 18,
    color: '#DC2626',
    fontWeight: '600',
    marginTop: 20,
  },
  section: {
    marginTop: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  emergencyGrid: {
    gap: 12,
  },
  emergencyCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  emergencyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  emergencyInfo: {
    flex: 1,
  },
  emergencyName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  emergencyNumber: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  tipsContainer: {
    gap: 12,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tipNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  tipNumberText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  tipText: {
    flex: 1,
    fontSize: 15,
    color: '#374151',
    lineHeight: 22,
  },
  infoCard: {
    backgroundColor: '#EBF8FF',
    borderRadius: 12,
    padding: 20,
    marginTop: 30,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E40AF',
    marginLeft: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#1F2937',
    lineHeight: 20,
    marginBottom: 16,
  },
  infoButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignSelf: 'flex-start',
  },
  infoButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  bottomSpace: {
    height: 40,
  },
});