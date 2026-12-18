import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { appointmentService } from '../../services/appointmentService';

export const DoctorHomeScreen = ({ onNavigate }) => {
  const { user } = useAuth();
  const { isArabic } = useLanguage();
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    appointmentService.getMyAppointments()
      .then((data) => setAppointments(data || []))
      .catch((e) => console.error(e));
  }, []);

  const pendingCount = appointments.filter(a => a.status === 'PENDING').length;
  const confirmedCount = appointments.filter(a => a.status === 'CONFIRMED').length;
  const clinicAddress = user?.doctor_profile?.address || user?.address;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* Doctor Soft Hero Banner */}
      <View style={styles.heroCard}>
        <Text style={styles.heroName} numberOfLines={1}>
          {isArabic ? 'د.' : 'Dr.'} {user?.full_name || (isArabic ? 'طبيب' : 'Doctor')}
        </Text>
        <Text style={styles.heroSpec}>
          {user?.doctor_profile?.specialization || (isArabic ? 'الصحة النفسية والعلاج النفسي' : 'Clinical Mental Health & Psychotherapy')}
        </Text>
      </View>

      {/* Verification Notice Banner if not yet approved */}
      {!user?.doctor_profile?.is_verified && (
        <Card style={styles.unverifiedBanner}>
          <View style={styles.unverifiedRow}>
            <Ionicons name="time" size={24} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.unverifiedTitle}>
                {isArabic ? 'الحساب قيد المراجعة والتوثيق' : 'Account Under Review & Verification'}
              </Text>
              <Text style={styles.unverifiedDesc}>
                {isArabic
                  ? 'تم استلام بياناتك وترخيصك الطبي. سيظهر ملفك للمرضى فور اعتماده من إدارة ملاذ.'
                  : 'Your credentials and medical license have been received. Your profile will be visible to patients and available for offline/online bookings once approved by the Malaz administration team.'}
              </Text>
            </View>
          </View>
        </Card>
      )}

      {/* KPI Stats Row */}
      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <Text style={styles.statVal}>{confirmedCount}</Text>
          <Text style={styles.statLabel}>{isArabic ? 'مؤكدة' : 'Confirmed'}</Text>
        </Card>

        <Card style={styles.statCard}>
          <Text style={[styles.statVal, { color: '#0F766E' }]}>{pendingCount}</Text>
          <Text style={styles.statLabel}>{isArabic ? 'قيد الانتظار' : 'Pending'}</Text>
        </Card>

        <Card style={styles.statCard}>
          <Text style={[styles.statVal, { color: '#059669' }]}>
            {user?.doctor_profile?.avg_rating != null
              ? Number(user.doctor_profile.avg_rating).toFixed(1) + ' ★'
              : '5.0 ★'}
          </Text>
          <Text style={styles.statLabel}>{isArabic ? 'التقييم' : 'Avg Rating'}</Text>
        </Card>
      </View>

      {/* Quick Schedule Alert */}
      <Card style={styles.alertCard}>
        <View style={styles.alertHeader}>
          <View style={styles.alertIconCircle}>
            <Ionicons name="time-outline" size={22} color={colors.primary} />
          </View>
          <View style={styles.alertTexts}>
            <Text style={styles.alertTitle}>
              {isArabic ? 'جدول الجلسات والمواعيد' : 'Consultation Schedule'}
            </Text>
            <Text style={styles.alertSubtitle}>
              {isArabic
                ? 'حدد أيام وساعات العمل المتاحة لحجوزات المرضى'
                : 'Configure available days and hours for patient telehealth bookings'}
            </Text>
          </View>
        </View>
        <Button
          title={isArabic ? 'تعديل ساعات العمل' : 'Edit Availability Hours'}
          onPress={() => onNavigate('working-hours')}
          size="sm"
          variant="outline"
          style={styles.alertBtn}
        />
      </Card>

      {/* Clinic Geolocation & Offline Booking Card */}
      <Card style={styles.locationCard}>
        <View style={styles.locationHeader}>
          <View style={[styles.alertIconCircle, { backgroundColor: '#ECFDF5' }]}>
            <Ionicons name="location-outline" size={22} color={colors.emerald} />
          </View>
          <View style={styles.alertTexts}>
            <Text style={styles.alertTitle}>
              {isArabic ? 'موقع العيادة والحجز الحضوري' : 'Clinic Location & Offline Booking'}
            </Text>
            <Text style={styles.alertSubtitle} numberOfLines={2}>
              {clinicAddress
                ? clinicAddress
                : isArabic
                ? 'أضف عنوان عيادتك وموقعها ليتمكن المرضى من حجز جلسات حضورية.'
                : 'Add your physical clinic address & GPS coordinates so patients can book in-person consultations.'}
            </Text>
          </View>
        </View>
        <Button
          title={
            clinicAddress
              ? isArabic ? 'تحديث موقع العيادة' : 'Update Clinic Location'
              : isArabic ? 'إضافة موقع العيادة' : 'Set Clinic Geolocation'
          }
          onPress={() => onNavigate('profile')}
          size="sm"
          variant="outline"
          icon={<Ionicons name="map-outline" size={15} color={colors.primary} />}
          style={styles.alertBtn}
        />
      </Card>

      {/* Doctor Clinical Management - Stacked Vertically */}
      <Text style={styles.sectionHeading}>
        {isArabic ? 'إدارة العيادة' : 'Clinical Management'}
      </Text>
      <View style={styles.verticalList}>
        <TouchableOpacity
          style={styles.listItem}
          onPress={() => onNavigate('doctor-appointments')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: colors.primaryMuted }]}>
            <Ionicons name="calendar" size={22} color={colors.primary} />
          </View>
          <View style={styles.itemContent}>
            <Text style={styles.itemTitle}>{isArabic ? 'المواعيد' : 'Appointments'}</Text>
            <Text style={styles.itemDesc}>
              {isArabic ? 'قبول وإدارة وتحديث جلسات المرضى' : 'Accept, manage and update patient consultation rooms'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.listItem}
          onPress={() => onNavigate('clinical-notes')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: '#ECFDF5' }]}>
            <Ionicons name="document-text" size={22} color="#059669" />
          </View>
          <View style={styles.itemContent}>
            <Text style={styles.itemTitle}>{isArabic ? 'الملاحظات الطبية' : 'Clinical Notes'}</Text>
            <Text style={styles.itemDesc}>
              {isArabic ? 'تسجيل التشخيصات وخطط العلاج والسجلات' : 'Secure patient diagnoses, treatment plans and records'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.listItem}
          onPress={() => onNavigate('doctor-patients')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: '#DCFCE7' }]}>
            <Ionicons name="people" size={22} color="#15803D" />
          </View>
          <View style={styles.itemContent}>
            <Text style={styles.itemTitle}>{isArabic ? 'مرضاي' : 'My Patients'}</Text>
            <Text style={styles.itemDesc}>
              {isArabic ? 'عرض السجلات الطبية ويوميات المرضى' : 'Access patient medical records, journals and mood history'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.listItem}
          onPress={() => onNavigate('doctor-circles')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: '#F0FDF4' }]}>
            <Ionicons name="people-circle" size={22} color="#047857" />
          </View>
          <View style={styles.itemContent}>
            <Text style={styles.itemTitle}>{isArabic ? 'دوائر الدعم' : 'Safe Circles'}</Text>
            <Text style={styles.itemDesc}>
              {isArabic ? 'إدارة المجتمعات واعتماد الأعضاء والمحادثات' : 'Manage communities, approve members and join live chats'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  heroCard: {
    backgroundColor: '#E6F4F1',
    borderRadius: 22,
    padding: 20,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#C5E4DD',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  heroTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
  },
  heroTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  heroName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F2E2A',
    marginBottom: 4,
  },
  heroSpec: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#2F5750',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  specializationText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statVal: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  alertCard: {
    padding: 16,
    borderRadius: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locationCard: {
    padding: 16,
    borderRadius: 18,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  alertIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertTexts: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  alertSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  alertBtn: {
    marginTop: 4,
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  verticalList: {
    flexDirection: 'column',
    gap: 10,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 14,
    shadowColor: '#122A26',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 3,
  },
  itemDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  unverifiedBanner: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
    borderWidth: 1,
    marginBottom: 16,
    padding: 14,
    borderRadius: 16,
  },
  unverifiedRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  unverifiedTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#92400E',
    marginBottom: 4,
  },
  unverifiedDesc: {
    fontSize: 12,
    color: '#B45309',
    lineHeight: 18,
  },
});
