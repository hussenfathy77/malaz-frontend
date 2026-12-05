import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Animated,
  ActivityIndicator,
  StatusBar,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';

const { width, height } = Dimensions.get('window');

export const SplashScreen = ({ onFinish }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.85)).current;

  useEffect(() => {
    // Fade in content
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Pulse animation for glow ring
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    // Optional timer to notify parent when splash completes
    if (onFinish) {
      const timer = setTimeout(() => {
        onFinish();
      }, 2400);
      return () => {
        clearTimeout(timer);
        pulseLoop.stop();
      };
    }

    return () => pulseLoop.stop();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Atmospheric Forest Background with Emerald Gradients */}
      <ImageBackground
        source={require('../../../assets/forest-bg.jpg')}
        style={styles.bgImage}
        resizeMode="cover"
      >
        {/* Dark Emerald Tint Overlay */}
        <View style={styles.darkOverlay} />

        {/* Ambient Pulsing Glow Circle */}
        <Animated.View
          style={[
            styles.glowRing,
            {
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.contentBox,
            {
              opacity: fadeAnim,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          {/* Glassmorphic Brand Icon Badge */}
          <View style={styles.glassIconWrap}>
            <Ionicons name="shield-checkmark" size={38} color="#FFFFFF" />
          </View>

          {/* Logo Name & Subtitle */}
          <Text style={styles.brandTitle}>malaz</Text>
          <Text style={styles.brandSubtitle}>Your safe haven for mental wellness</Text>

          {/* Sleek Spinner */}
          <View style={styles.spinnerWrap}>
            <ActivityIndicator size="small" color="#A7F3D0" />
          </View>
        </Animated.View>

        {/* Bottom Security Assurance Tagline */}
        <Animated.View style={[styles.bottomTagWrap, { opacity: fadeAnim }]}>
          <Text style={styles.bottomTagline}>PRIVATE · COMPASSIONATE · SECURE</Text>
        </Animated.View>
      </ImageBackground>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09312B',
  },
  bgImage: {
    width,
    height,
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(9, 49, 43, 0.84)',
  },
  glowRing: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    borderWidth: 1.5,
    borderColor: 'rgba(167, 243, 208, 0.22)',
    backgroundColor: 'rgba(28, 103, 94, 0.15)',
  },
  contentBox: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    paddingHorizontal: 20,
  },
  glassIconWrap: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.32)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 18,
    elevation: 8,
  },
  brandTitle: {
    fontSize: 44,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1.5,
    marginBottom: 8,
  },
  brandSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.72)',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  spinnerWrap: {
    marginTop: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomTagWrap: {
    position: 'absolute',
    bottom: 40,
    alignItems: 'center',
  },
  bottomTagline: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    color: 'rgba(255, 255, 255, 0.5)',
  },
});
