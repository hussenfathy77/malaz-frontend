import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { useLanguage } from '../../context/LanguageContext';

const STATUS_CONFIG = {
  CONFIRMED: { label: 'Confirmed', ar: 'مؤكد', bg: '#ECFDF5', text: '#059669', border: '#A7F3D0' },
  PENDING: { label: 'Pending', ar: 'قيد الانتظار', bg: '#F0FDF4', text: '#0F766E', border: '#99F6E4' },
  COMPLETED: { label: 'Completed', ar: 'مكتمل', bg: '#F0FDF4', text: '#15803D', border: '#BBF7D0' },
  CANCELLED: { label: 'Cancelled', ar: 'ملغي', bg: '#FEF2F2', text: '#DC2626', border: '#FECACA' },
  ACTIVE: { label: 'Active', ar: 'نشط', bg: '#ECFDF5', text: '#059669', border: '#A7F3D0' },
  SUSPENDED: { label: 'Suspended', ar: 'موقوف', bg: '#FEF2F2', text: '#DC2626', border: '#FECACA' },
  REVOKED: { label: 'Revoked', ar: 'ملغي', bg: '#F1F5F9', text: '#64748B', border: '#CBD5E1' },
  VERIFIED: { label: 'Verified', ar: 'موثق', bg: '#E6FFFA', text: '#0D9488', border: '#99F6E4' },
  UNVERIFIED: { label: 'Under Review', ar: 'قيد المراجعة', bg: '#F0FDF4', text: '#0F766E', border: '#99F6E4' },
  PATIENT: { label: 'Patient', ar: 'مريض', bg: '#E6FFFA', text: '#0D9488', border: '#99F6E4' },
  DOCTOR: { label: 'Doctor', ar: 'طبيب', bg: '#ECFDF5', text: '#047857', border: '#A7F3D0' },
  CAREGIVER: { label: 'Caregiver', ar: 'مرافق', bg: '#F0FDF4', text: '#15803D', border: '#BBF7D0' },
  ADMIN: { label: 'Admin', ar: 'إدارة', bg: '#ECFDF5', text: '#065F46', border: '#A7F3D0' },
};

export const Badge = ({ status, customLabel, style, textStyle }) => {
  const { isArabic } = useLanguage();
  const normalizedKey = status ? String(status).toUpperCase() : 'PENDING';
  const config = STATUS_CONFIG[normalizedKey] || {
    label: customLabel || status,
    ar: customLabel || status,
    bg: colors.surfaceElevated,
    text: colors.textSecondary,
    border: colors.border,
  };

  return (
    <View style={[styles.badge, { backgroundColor: config.bg, borderColor: config.border }, style]}>
      <Text style={[styles.text, { color: config.text }, textStyle]}>
        {customLabel || (isArabic ? config.ar : config.label)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 20,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
