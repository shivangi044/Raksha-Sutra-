import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Dimensions,
  Platform 
} from 'react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const HeroSection = () => {
  const [isPressed, setIsPressed] = useState(false);

  const handlePressIn = () => setIsPressed(true);
  const handlePressOut = () => setIsPressed(false);
  
  const handlePress = () => {
    // Handle navigation to new trip screen
    console.log('New Trip pressed');
  };

  return (
    <View style={styles.container}>
      {/* Subtle background with overlay pattern */}
      <View style={styles.backgroundOverlay} />
      
      {/* Content container */}
      <View style={styles.contentContainer}>
        {/* Main headline */}
        <Text style={styles.headline}>
          Travel with Unmatched Security
        </Text>
        
        {/* Sub-headline */}
        <Text style={styles.subHeadline}>
          Our smart system provides real-time safety for your journey.
        </Text>
        
        {/* CTA Button */}
        <TouchableOpacity
          style={[
            styles.ctaButton,
            isPressed && styles.ctaButtonPressed
          ]}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={handlePress}
          activeOpacity={0.8}
        >
          <Text style={styles.ctaButtonText}>New Trip</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: screenWidth,
    height: screenHeight,
    backgroundColor: '#f8fafc',
    position: 'relative',
  },
  backgroundOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#f1f5f9',
    opacity: 0.8,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    zIndex: 1,
  },
  headline: {
    fontSize: 36,
    fontWeight: Platform.OS === 'ios' ? '700' : 'bold',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 42,
    letterSpacing: -0.5,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  subHeadline: {
    fontSize: 18,
    fontWeight: Platform.OS === 'ios' ? '400' : 'normal',
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 48,
    lineHeight: 24,
    maxWidth: 320,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  ctaButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 50,
    shadowColor: '#3b82f6',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8, // Android shadow
  },
  ctaButtonPressed: {
    backgroundColor: '#2563eb',
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
    transform: [{ scale: 0.98 }],
  },
  ctaButtonText: {
    fontSize: 18,
    fontWeight: Platform.OS === 'ios' ? '600' : 'bold',
    color: '#ffffff',
    textAlign: 'center',
    letterSpacing: 0.5,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});

export default HeroSection;