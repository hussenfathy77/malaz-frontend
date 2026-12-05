import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Animated,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { InputField } from '../../components/common/InputField';
import { useAuth } from '../../context/AuthContext';

const formatLoginError = (rawMessage = '') => {
  const lower = rawMessage.toLowerCase();
  if (lower.includes('invalid email') || lower.includes('invalid credentials') || lower.includes('password')) {
    return {
      title: 'Incorrect Email or Password',
      message: "The email or password you entered doesn't match our records. Please double-check and try again.",
    };
  }
  if (lower.includes('suspended')) {
    return {
      title: 'Account Paused',
      message: 'Your account is currently paused. Please contact our support team for assistance.',
    };
  }
  if (lower.includes('timeout') || lower.includes('network') || lower.includes('failed to fetch')) {
    return {
      title: 'Connection Issue',
      message: "We couldn't reach the server right now. Please check your connection and try again.",
    };
  }
  return {
    title: 'Unable to Sign In',
    message: rawMessage || 'Something went wrong. Please verify your details and try again.',
  };
};

export const LoginScreen = ({ onNavigateToRegister, onNavigateToForgot, onBack }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secureText, setSecureText] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorInfo, setErrorInfo] = useState(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 450,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, []);

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail && !password) {
      setErrorInfo({
        title: 'Missing Details',
        message: 'Please enter your email address and password to continue.',
      });
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorInfo({
        title: 'Invalid Email Format',
        message: 'Please enter a valid email address, such as name@example.com.',
      });
      return;
    }
    if (!password) {
      setErrorInfo({
        title: 'Password Required',
        message: 'Please enter your password to sign in to your account.',
      });
      return;
    }

    setErrorInfo(null);
    setLoading(true);
    const res = await login(cleanEmail, password);
    setLoading(false);
    if (!res.success) {
      setErrorInfo(formatLoginError(res.message));
    }
  };

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Top Header with Brand */}
        <View style={styles.headerRow}>
          {/* Malaz Brand Pill Badge - Matching Welcome Screen */}
          <View style={styles.brandBadge}>
            <Ionicons name="heart" size={19} color="#FFFFFF" style={styles.brandHeartIcon} />
            <Text style={styles.brandTitleText}>malaz</Text>
          </View>

          {onBack && (
            <TouchableOpacity onPress={onBack} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={18} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Scenic Nature Banner Card */}
        <View style={styles.bannerWrap}>
          <Image
            source={require('../../../assets/forest-bg.jpg')}
            style={styles.bannerImage}
            resizeMode="cover"
          />

        {/* Top-Left Pill Badge */}
        <View style={styles.privatePill}>
          <Text style={styles.privatePillText}>PRIVATE BY DESIGN</Text>
        </View>

        {/* Bottom Floating Glassmorphic Tag */}
        <View style={styles.glassBanner}>
          <View style={styles.glassIndicator} />
          <View style={styles.glassTexts}>
            <Text style={styles.glassTag}>YOUR SAFE SPACE</Text>
            <Text style={styles.glassHeading}>Care begins with feeling seen.</Text>
          </View>
        </View>
      </View>

      {/* Main Authentication Card */}
      <Card style={styles.authCard}>
        {/* Segmented Tab Switcher */}
        <View style={styles.segmentedContainer}>
          <TouchableOpacity style={[styles.segmentBtn, styles.segmentBtnActive]} activeOpacity={0.9}>
            <Text style={[styles.segmentText, styles.segmentTextActive]}>Sign In</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.segmentBtn} onPress={onNavigateToRegister} activeOpacity={0.8}>
            <Text style={styles.segmentText}>Create Account</Text>
          </TouchableOpacity>
        </View>

        {/* Section Heading */}
        <Text style={styles.welcomeTag}>WELCOME BACK</Text>
        <Text style={styles.welcomeHeading}>Welcome back to Malaz</Text>
        <Text style={styles.welcomeSubtitle}>
          Enter your details and we'll open the right space for your account.
        </Text>

        {/* Friendly Error Notification */}
        {errorInfo ? (
          <View style={styles.errorBox}>
            <View style={styles.errorIconCircle}>
              <Ionicons name="alert-circle-outline" size={20} color={colors.accent} />
            </View>
            <View style={styles.errorTextWrap}>
              <Text style={styles.errorTitle}>{errorInfo.title}</Text>
              <Text style={styles.errorText}>{errorInfo.message}</Text>
            </View>
            <TouchableOpacity
              onPress={() => setErrorInfo(null)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Form Fields */}
        <InputField
          label="Email address"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (errorInfo) setErrorInfo(null);
          }}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <InputField
          label="Password"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            if (errorInfo) setErrorInfo(null);
          }}
          placeholder="Enter your password"
          secureTextEntry={secureText}
          autoCapitalize="none"
          rightIcon={
            <TouchableOpacity onPress={() => setSecureText(!secureText)}>
              <Ionicons
                name={secureText ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={colors.textSecondary}
              />
            </TouchableOpacity>
          }
        />

        {/* Forgot Password Link */}
        <TouchableOpacity onPress={onNavigateToForgot} style={styles.forgotBtn}>
          <Text style={styles.forgotText}>Forgot password?</Text>
        </TouchableOpacity>

        {/* Submit Button */}
        <Button
          title="Sign in securely"
          onPress={handleLogin}
          loading={loading}
          size="lg"
          style={styles.submitBtn}
        />

        {/* Security Footnote */}
        <Text style={styles.securityNote}>
          Your role and permissions are verified securely by the server.
        </Text>
      </Card>
    </ScrollView>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7FAF8',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C675E',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    shadowColor: '#1C675E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  brandHeartIcon: {
    marginRight: 8,
  },
  brandTitleText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E1ECE9',
    shadowColor: '#1C675E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  bannerWrap: {
    width: '100%',
    height: 175,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 20,
    backgroundColor: '#09312B',
    borderWidth: 1,
    borderColor: '#E1ECE9',
    shadowColor: '#1C675E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  privatePill: {
    position: 'absolute',
    top: 14,
    left: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 14,
    shadowColor: '#1C675E',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
  },
  privatePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#134B44',
    letterSpacing: 0.7,
  },
  glassBanner: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    shadowColor: '#1C675E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  glassIndicator: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: colors.primaryMuted,
  },
  glassTexts: {
    flex: 1,
  },
  glassTag: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#1C675E',
    letterSpacing: 0.6,
  },
  glassHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#134B44',
    marginTop: 1,
  },
  authCard: {
    padding: 22,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E2ECE9',
    shadowColor: '#1C675E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: '#EEF4F2',
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#476661',
  },
  segmentTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  welcomeTag: {
    fontSize: 10.5,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  welcomeHeading: {
    fontSize: 22,
    fontWeight: '800',
    color: '#134B44',
    marginBottom: 6,
    letterSpacing: -0.4,
  },
  welcomeSubtitle: {
    fontSize: 13,
    color: '#4D726D',
    lineHeight: 19,
    marginBottom: 20,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F2F8F6',
    padding: 14,
    borderRadius: 18,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#CFE3DE',
    borderLeftWidth: 4,
    borderLeftColor: colors.accent,
    gap: 12,
  },
  errorIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  errorTextWrap: {
    flex: 1,
  },
  errorTitle: {
    color: colors.primaryDark,
    fontSize: 13.5,
    fontWeight: '800',
    marginBottom: 3,
  },
  errorText: {
    color: colors.textSecondary,
    fontSize: 12.5,
    lineHeight: 18,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: 20,
    marginTop: -2,
  },
  forgotText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  submitBtn: {
    borderRadius: 16,
    paddingVertical: 15,
    marginBottom: 16,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 3,
  },
  securityNote: {
    fontSize: 11.5,
    color: '#5F8580',
    textAlign: 'center',
    lineHeight: 16,
  },
});
