import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { InputField } from '../../components/common/InputField';
import { authService } from '../../services/authService';

export const ForgotPasswordScreen = ({ onNavigateToLogin }) => {
  const [step, setStep] = useState(1); // 1: enter email, 2: enter reset token and new password
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleRequestToken = async () => {
    if (!email || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    const res = await authService.forgotPassword(email.trim().toLowerCase());
    setLoading(false);
    if (res.success) {
      setMessage('Password reset token sent to your email.');
      if (res.resetToken) setToken(res.resetToken);
      setStep(2);
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleResetPassword = async () => {
    if (!token || !newPassword || newPassword.length < 6) {
      setErrorMsg('Please enter the reset token and a new password (min 6 chars).');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    const res = await authService.resetPassword(token.trim(), newPassword);
    setLoading(false);
    if (res.success) {
      setMessage('Password reset successfully! Redirecting to sign in...');
      setTimeout(() => {
        onNavigateToLogin();
      }, 1500);
    } else {
      setErrorMsg(res.message);
    }
  };

  return (
    <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Top Header */}
        <View style={styles.headerRow}>
          {/* Malaz Brand Pill Badge - Matching Welcome Screen */}
          <View style={styles.brandBadge}>
            <Ionicons name="heart" size={19} color="#FFFFFF" style={styles.brandHeartIcon} />
            <Text style={styles.brandTitleText}>malaz</Text>
          </View>

          <TouchableOpacity style={styles.backBtn} onPress={onNavigateToLogin}>
            <Ionicons name="arrow-back" size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Scenic Forest Banner */}
        <View style={styles.bannerWrap}>
          <Image
            source={require('../../../assets/forest-bg.jpg')}
            style={styles.bannerImage}
            resizeMode="cover"
          />
          <View style={styles.bannerPill}>
            <Text style={styles.bannerPillText}>ACCOUNT RECOVERY</Text>
          </View>
          <View style={styles.glassBanner}>
            <View style={styles.glassIndicator} />
            <View style={styles.glassTexts}>
              <Text style={styles.glassTag}>SAFE RECOVERY</Text>
              <Text style={styles.glassHeading}>We'll help you securely restore access.</Text>
            </View>
          </View>
        </View>

        {/* Card */}
        <Card style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="key-outline" size={32} color={colors.primary} />
          </View>
          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.subtitle}>
            {step === 1
              ? 'Enter your registered email and we will send you a reset verification token.'
              : 'Enter the reset token sent to your email and choose a strong new password.'}
          </Text>

          {message ? (
            <View style={styles.successBox}>
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <Text style={styles.successText}>{message}</Text>
            </View>
          ) : null}

          {errorMsg ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {step === 1 ? (
            <>
              <InputField
                label="Email Address"
                value={email}
                onChangeText={setEmail}
                placeholder="user@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                leftIcon={<Ionicons name="mail-outline" size={20} color={colors.textSecondary} />}
              />
              <Button
                title="Send Reset Code"
                onPress={handleRequestToken}
                loading={loading}
                size="lg"
                style={styles.actionBtn}
              />
            </>
          ) : (
            <>
              <InputField
                label="Reset Token"
                value={token}
                onChangeText={setToken}
                placeholder="Paste token here"
                leftIcon={<Ionicons name="shield-outline" size={20} color={colors.textSecondary} />}
              />
              <InputField
                label="New Password (min 6 characters)"
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="••••••••"
                secureTextEntry
                leftIcon={<Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} />}
              />
              <Button
                title="Update Password"
                onPress={handleResetPassword}
                loading={loading}
                size="lg"
                style={styles.actionBtn}
              />
            </>
          )}

          <TouchableOpacity style={styles.backToLoginRow} onPress={onNavigateToLogin}>
            <Ionicons name="arrow-back-outline" size={14} color={colors.primary} />
            <Text style={styles.backToLoginText}>Back to Sign In</Text>
          </TouchableOpacity>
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
    height: 140,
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
  bannerPill: {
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
  bannerPillText: {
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
    paddingVertical: 9,
    paddingHorizontal: 12,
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
    width: 22,
    height: 22,
    borderRadius: 7,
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
    fontSize: 12.5,
    fontWeight: '700',
    color: '#134B44',
    marginTop: 1,
  },
  card: {
    padding: 24,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E2ECE9',
    alignItems: 'center',
    shadowColor: '#1C675E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#134B44',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: '#4D726D',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
    paddingHorizontal: 10,
    lineHeight: 19,
  },
  successBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    gap: 10,
  },
  successText: {
    color: colors.success,
    fontSize: 13,
    flex: 1,
    textAlign: 'left',
  },
  errorBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    gap: 10,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    flex: 1,
    textAlign: 'left',
  },
  actionBtn: {
    width: '100%',
    borderRadius: 16,
    paddingVertical: 15,
    marginTop: 6,
    marginBottom: 16,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 3,
  },
  backToLoginRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  backToLoginText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});
