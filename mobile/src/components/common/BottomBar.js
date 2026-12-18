import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const BottomBar = ({ currentScreen, onNavigate }) => {
  const { role } = useAuth();
  const { t } = useLanguage();

  let tabs = [];

  if (role === 'PATIENT') {
    tabs = [
      { key: 'home', label: t('tabHome'), icon: 'home-outline', activeIcon: 'home' },
      { key: 'doctors', label: t('tabSpecialists'), icon: 'people-outline', activeIcon: 'people' },
      { key: 'journals', label: t('tabJournals'), icon: 'book-outline', activeIcon: 'book' },
      { key: 'circles', label: t('tabCircles'), icon: 'chatbubbles-outline', activeIcon: 'chatbubbles' },
      { key: 'profile', label: t('tabProfile'), icon: 'person-outline', activeIcon: 'person' },
    ];
  } else if (role === 'DOCTOR') {
    tabs = [
      { key: 'home', label: t('tabOverview'), icon: 'speedometer-outline', activeIcon: 'speedometer' },
      { key: 'doctor-appointments', label: t('tabAppointments'), icon: 'calendar-outline', activeIcon: 'calendar' },
      { key: 'doctor-patients', label: t('tabPatients'), icon: 'people-outline', activeIcon: 'people' },
      { key: 'working-hours', label: t('tabSchedule'), icon: 'time-outline', activeIcon: 'time' },
      { key: 'profile', label: t('tabProfile'), icon: 'person-outline', activeIcon: 'person' },
    ];
  } else if (role === 'CAREGIVER') {
    tabs = [
      { key: 'home', label: t('tabCareHub'), icon: 'heart-outline', activeIcon: 'heart' },
      { key: 'circles', label: t('tabCircles'), icon: 'chatbubbles-outline', activeIcon: 'chatbubbles' },
      { key: 'profile', label: t('tabProfile'), icon: 'person-outline', activeIcon: 'person' },
    ];
  } else if (role === 'ADMIN') {
    tabs = [
      { key: 'home', label: t('tabAdminHub'), icon: 'shield-outline', activeIcon: 'shield' },
      { key: 'circles', label: t('tabCircles'), icon: 'chatbubbles-outline', activeIcon: 'chatbubbles' },
      { key: 'profile', label: t('tabProfile'), icon: 'person-outline', activeIcon: 'person' },
    ];
  }

  return (
    <View style={styles.bar}>
      {tabs.map((tab) => {
        const isActive = currentScreen === tab.key;
        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.tabBtn}
            onPress={() => onNavigate(tab.key)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={isActive ? tab.activeIcon : tab.icon}
              size={22}
              color={isActive ? colors.primary : colors.textMuted}
            />
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[styles.tabLabel, isActive && styles.tabLabelActive]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 8,
    paddingHorizontal: 4,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tabBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 1,
  },
  tabLabel: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 3,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  tabLabelActive: {
    color: colors.primary,
    fontWeight: '800',
  },
});
