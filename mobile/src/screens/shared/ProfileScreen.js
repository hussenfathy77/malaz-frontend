import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Switch,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { InputField } from '../../components/common/InputField';
import { FeedbackModal } from '../../components/common/FeedbackModal';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { doctorService } from '../../services/doctorService';
import { userService } from '../../services/userService';
import { uploadService } from '../../services/uploadService';
import { getFullMediaUrl, getFriendlyErrorMessage } from '../../config/api';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';

export const ProfileScreen = ({ onNavigate }) => {
  const { user, role, logout, updateUserData } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();

  // Modals state
  const [editProfileVisible, setEditProfileVisible] = useState(false);
  const [securityVisible, setSecurityVisible] = useState(false);
  const [notificationsVisible, setNotificationsVisible] = useState(false);
  const [helpVisible, setHelpVisible] = useState(false);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);

  // Edit Profile form state
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [specialization, setSpecialization] = useState(
    user?.doctor_profile?.specialization || user?.specialization || ''
  );
  const [sessionPrice, setSessionPrice] = useState(
    user?.doctor_profile?.session_price?.toString() || user?.session_price?.toString() || '120'
  );
  const [bio, setBio] = useState(
    user?.doctor_profile?.bio || user?.bio || ''
  );
  const [address, setAddress] = useState(
    user?.doctor_profile?.address || user?.address || ''
  );
  const [latitude, setLatitude] = useState(
    user?.doctor_profile?.latitude?.toString() || user?.latitude?.toString() || ''
  );
  const [longitude, setLongitude] = useState(
    user?.doctor_profile?.longitude?.toString() || user?.longitude?.toString() || ''
  );
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [addressSuggestions, setAddressSuggestions] = useState([]);
  const addressDebounceRef = useRef(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Security form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [securityMsg, setSecurityMsg] = useState('');

  // Notification toggles state
  const [appointmentAlerts, setAppointmentAlerts] = useState(true);
  const [messageAlerts, setMessageAlerts] = useState(true);
  const [emailSummaries, setEmailSummaries] = useState(false);

  const isDoctor = role === 'DOCTOR';
  const [uploadingPic, setUploadingPic] = useState(false);
  const [feedback, setFeedback] = useState({ visible: false, type: 'success', title: '', message: '' });

  const showFeedback = (type, title, message) => {
    setFeedback({ visible: true, type, title, message });
  };

  const handleChangeProfilePic = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please allow access to your photo library to change your profile picture.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.7,
      });
      if (result.canceled || !result.assets || result.assets.length === 0) return;

      const asset = result.assets[0];
      setUploadingPic(true);
      const url = await uploadService.uploadProfilePic(asset);
      if (url) {
        await updateUserData({ ...user, profile_pic: url });
        showFeedback('success', 'Profile Picture Updated', 'Your new profile picture has been saved successfully.');
      }
    } catch (err) {
      showFeedback(
        'warning',
        'Upload Notice',
        getFriendlyErrorMessage(err, 'Could not update your profile picture. Please try again.')
      );
    } finally {
      setUploadingPic(false);
    }
  };

  // Live address autocomplete as the doctor types (matches app language)
  const handleAddressChange = (text) => {
    setAddress(text);
    if (addressDebounceRef.current) {
      clearTimeout(addressDebounceRef.current);
    }
    const query = text.trim();
    if (query.length < 3) {
      setAddressSuggestions([]);
      return;
    }
    addressDebounceRef.current = setTimeout(async () => {
      try {
        const acceptLang = language === 'ar' ? 'ar' : 'en';
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=4&accept-language=${acceptLang}&q=${encodeURIComponent(query)}`;
        const res = await fetch(url, {
          headers: {
            'User-Agent': 'MalazApp/1.0',
            'Accept-Language': acceptLang,
          },
        });
        const results = await res.json().catch(() => []);
        if (Array.isArray(results)) {
          setAddressSuggestions(results);
        }
      } catch (_) {
        setAddressSuggestions([]);
      }
    }, 450);
  };

  // GPS Location auto-detection for clinics
  const handleDetectLocation = async () => {
    setDetectingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showFeedback('warning', 'Permission Required', 'Please allow location access in device settings to detect your clinic coordinates.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const lat = loc.coords.latitude;
      const lng = loc.coords.longitude;
      setLatitude(lat.toFixed(6));
      setLongitude(lng.toFixed(6));

      try {
        const reverse = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        if (reverse && reverse.length > 0) {
          const r = reverse[0];
          const autoAddress = [r.name, r.street, r.district, r.city, r.region].filter(Boolean).join(', ');
          if (autoAddress && (!address || address.length < 3)) {
            setAddress(autoAddress);
          }
        }
      } catch (_) {}

      showFeedback(
        'success',
        'GPS Coordinates Set',
        `Clinic location detected:\nLatitude: ${lat.toFixed(5)}\nLongitude: ${lng.toFixed(5)}`
      );
    } catch (err) {
      showFeedback('warning', 'Location Notice', getFriendlyErrorMessage(err, 'Could not fetch current coordinates.'));
    } finally {
      setDetectingLocation(false);
    }
  };

  // Open Edit Profile modal
  const handleOpenEdit = () => {
    setFullName(user?.full_name || '');
    setSpecialization(user?.doctor_profile?.specialization || user?.specialization || '');
    setSessionPrice(user?.doctor_profile?.session_price?.toString() || user?.session_price?.toString() || '120');
    setBio(user?.doctor_profile?.bio || user?.bio || '');
    setAddress(user?.doctor_profile?.address || user?.address || '');
    setLatitude(user?.doctor_profile?.latitude?.toString() || user?.latitude?.toString() || '');
    setLongitude(user?.doctor_profile?.longitude?.toString() || user?.longitude?.toString() || '');
    setEditProfileVisible(true);
  };

  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Save profile changes
  const handleSaveProfile = async () => {
    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      Alert.alert('Invalid Name', 'Please enter a full name with at least 2 characters.');
      return;
    }

    if (isDoctor) {
      const currentName = (user?.full_name || '').trim();
      const currentSpec = (user?.doctor_profile?.specialization || user?.specialization || '').trim();
      const currentPrice = Number(user?.doctor_profile?.session_price || user?.session_price || 120);
      const currentBio = (user?.doctor_profile?.bio || user?.bio || '').trim();
      const currentAddress = (user?.doctor_profile?.address || user?.address || '').trim();
      const currentLat = user?.doctor_profile?.latitude ?? user?.latitude ?? null;
      const currentLng = user?.doctor_profile?.longitude ?? user?.longitude ?? null;

      const parsedPrice = parseFloat(sessionPrice);
      if (isNaN(parsedPrice) || parsedPrice <= 0) {
        Alert.alert('Invalid Price', 'Please enter a valid session price greater than 0.');
        return;
      }

      const parsedLat = latitude && !isNaN(parseFloat(latitude)) ? parseFloat(latitude) : null;
      const parsedLng = longitude && !isNaN(parseFloat(longitude)) ? parseFloat(longitude) : null;
      const cleanAddress = address.trim();

      const noChanges =
        trimmedName === currentName &&
        specialization.trim() === currentSpec &&
        parsedPrice === currentPrice &&
        bio.trim() === currentBio &&
        cleanAddress === currentAddress &&
        parsedLat === (currentLat !== null ? Number(currentLat) : null) &&
        parsedLng === (currentLng !== null ? Number(currentLng) : null);

      if (noChanges) {
        setEditProfileVisible(false);
        showFeedback(
          'info',
          'Already Up to Date',
          'Your clinic address and profile details are already saved with the same information.'
        );
        return;
      }
    } else if (trimmedName === (user?.full_name || '').trim()) {
      setEditProfileVisible(false);
      showFeedback('info', 'Already Up to Date', 'Your profile details are already up to date.');
      return;
    }

    setSavingProfile(true);
    try {
      // 1. Update general user profile on backend
      await userService.updateProfile({ full_name: trimmedName });

      const updatedUser = {
        ...user,
        full_name: trimmedName,
      };

      // 2. If Doctor, also update clinical doctor profile on backend
      if (isDoctor) {
        const parsedLat = latitude && !isNaN(parseFloat(latitude)) ? parseFloat(latitude) : null;
        const parsedLng = longitude && !isNaN(parseFloat(longitude)) ? parseFloat(longitude) : null;
        const cleanAddress = address.trim() || null;
        const parsedPrice = parseFloat(sessionPrice) || 120;

        updatedUser.specialization = specialization.trim();
        updatedUser.session_price = parsedPrice;
        updatedUser.bio = bio.trim();
        updatedUser.address = cleanAddress;
        updatedUser.latitude = parsedLat;
        updatedUser.longitude = parsedLng;
        updatedUser.doctor_profile = {
          ...(user?.doctor_profile || {}),
          specialization: specialization.trim(),
          session_price: parsedPrice,
          bio: bio.trim(),
          address: cleanAddress,
          latitude: parsedLat,
          longitude: parsedLng,
        };

        await doctorService.updateDoctorProfile({
          full_name: trimmedName,
          specialization: specialization.trim(),
          session_price: parsedPrice,
          bio: bio.trim(),
          address: cleanAddress,
          latitude: parsedLat,
          longitude: parsedLng,
        });
      }

      await updateUserData(updatedUser);
      setEditProfileVisible(false);
      showFeedback('success', 'Profile Saved', 'Your profile and clinic details have been saved successfully.');
    } catch (err) {
      showFeedback(
        'warning',
        'Update Notice',
        getFriendlyErrorMessage(err, 'Could not save your profile changes. Please try again.')
      );
    } finally {
      setSavingProfile(false);
    }
  };

  // Change password with real backend API
  const handleUpdatePassword = async () => {
    if (!currentPassword) {
      setSecurityMsg('Current password is required.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setSecurityMsg('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setSecurityMsg('Passwords do not match.');
      return;
    }
    setSecurityMsg('');
    setUpdatingPassword(true);
    try {
      await userService.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSecurityVisible(false);
      Alert.alert('Success', 'Password has been updated securely.');
    } catch (err) {
      setSecurityMsg(err.message || 'Failed to change password.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  // Delete account with confirmation
  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account permanently? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            try {
              await userService.deleteAccount();
              await logout();
            } catch (err) {
              Alert.alert('Error', err.message || 'Failed to delete account.');
            }
          },
        },
      ]
    );
  };

  // Perform Log Out
  const handleConfirmLogout = async () => {
    setLogoutModalVisible(false);
    try {
      await logout();
    } catch (e) {
      console.error('Logout error:', e);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {language === 'ar' ? 'إعدادات الحساب' : 'Account & Practice Settings'}
        </Text>
      </View>

      {/* User Info Card */}
      <Card style={styles.userCard}>
        <View style={styles.userTop}>
          <TouchableOpacity onPress={handleChangeProfilePic} style={styles.avatarWrapper} disabled={uploadingPic}>
            {user?.profile_pic ? (
              <Image source={{ uri: getFullMediaUrl(user.profile_pic) }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarChar}>
                  {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'M'}
                </Text>
              </View>
            )}
            <View style={styles.cameraOverlay}>
              <Ionicons name={uploadingPic ? 'hourglass-outline' : 'camera'} size={13} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
          <View style={styles.userTexts}>
            <View style={styles.nameRow}>
              <Text style={styles.userName}>{user?.full_name || 'User Profile'}</Text>
              {!isDoctor && role !== 'PATIENT' && <Badge status={role} />}
            </View>
            <Text style={styles.userEmail}>{user?.email || 'user@malaz.app'}</Text>

            {isDoctor && (
              <View style={styles.docSummaryBadge}>
                <Ionicons name="medical" size={14} color={colors.primary} />
                <Text style={styles.docSpecText}>
                  {user?.doctor_profile?.specialization || user?.specialization || 'Clinical Mental Health'}
                </Text>
              </View>
            )}
          </View>
        </View>

        {isDoctor && (
          <View style={styles.docExtraInfo}>
            <View style={styles.infoCol}>
              <Text style={styles.infoLabel}>Session Rate</Text>
              <Text style={styles.infoVal}>
                ${user?.doctor_profile?.session_price || user?.session_price || '120'} / 50m
              </Text>
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.infoLabel}>Verification</Text>
              <Text style={[styles.infoVal, { color: colors.primary }]}>Certified</Text>
            </View>
          </View>
        )}

        {isDoctor && (user?.doctor_profile?.address || user?.address) ? (
          <View style={styles.clinicBadgeRow}>
            <Ionicons name="location-sharp" size={15} color={colors.emerald} />
            <Text style={styles.clinicBadgeText} numberOfLines={1}>
              Clinic: {user?.doctor_profile?.address || user?.address}
            </Text>
          </View>
        ) : null}

        <Button
          title={isDoctor ? t('editDoctorProfile') : t('editPersonalProfile')}
          variant="outline"
          size="sm"
          icon={<Ionicons name="create-outline" size={16} color={colors.primary} />}
          onPress={handleOpenEdit}
          style={styles.editBtn}
        />
      </Card>

      {/* Doctor Schedule Shortcut */}
      {isDoctor && onNavigate && (
        <Card style={styles.scheduleCard}>
          <View style={styles.scheduleRow}>
            <View style={styles.scheduleIconCircle}>
              <Ionicons name="time-outline" size={24} color={colors.primary} />
            </View>
            <View style={styles.scheduleTexts}>
              <Text style={styles.scheduleTitle}>
                {language === 'ar' ? 'جدول العمل والمواعيد' : 'Availability & Schedule'}
              </Text>
              <Text style={styles.scheduleSubtitle}>
                {language === 'ar'
                  ? 'تحديد ساعات العمل وأيام الاستشارات المتاحة'
                  : 'Configure working hours and consultation days'}
              </Text>
            </View>
          </View>
          <Button
            title={language === 'ar' ? 'إدارة الجدول' : 'Manage Schedule'}
            size="sm"
            onPress={() => onNavigate('working-hours')}
            style={styles.scheduleBtn}
          />
        </Card>
      )}

      {/* Settings Menu Card */}
      <Text style={styles.sectionHeading}>{t('preferencesSecurity')}</Text>
      <Card style={styles.menuCard}>
        <TouchableOpacity style={styles.menuItem} onPress={handleOpenEdit} activeOpacity={0.7}>
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: colors.primaryMuted }]}>
              <Ionicons name="person-outline" size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.menuItemTitle}>{t('editProfile')}</Text>
              <Text style={styles.menuItemSubtitle}>{t('personalDetailsSub')}</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity style={styles.menuItem} onPress={toggleLanguage} activeOpacity={0.7}>
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="globe-outline" size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.menuItemTitle}>{t('languageSetting')}</Text>
              <Text style={styles.menuItemSubtitle}>
                {language === 'en' ? 'English (Tap to switch to العربية)' : 'العربية (اضغط للتبديل إلى English)'}
              </Text>
            </View>
          </View>
          <View style={{ backgroundColor: colors.primaryMuted, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
              {language === 'en' ? 'عربي' : 'EN'}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => setSecurityVisible(true)} activeOpacity={0.7}>
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.menuItemTitle}>
                {language === 'ar' ? 'الخصوصية وكلمة المرور' : 'Privacy & Password'}
              </Text>
              <Text style={styles.menuItemSubtitle}>
                {language === 'ar' ? 'تحديث بيانات الأمان' : 'Update security credentials'}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem} onPress={() => setNotificationsVisible(true)} activeOpacity={0.7}>
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="notifications-outline" size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={styles.menuItemTitle}>
                {language === 'ar' ? 'إعدادات الإشعارات' : 'Notification Settings'}
              </Text>
              <Text style={styles.menuItemSubtitle}>
                {language === 'ar' ? 'تنبيهات المواعيد والرسائل' : 'Appointment alerts & emails'}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuItem, styles.menuItemLast]}
          onPress={() => setHelpVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.menuItemLeft}>
            <View style={[styles.menuIconBox, { backgroundColor: '#F1F5F9' }]}>
              <Ionicons name="help-circle-outline" size={20} color={colors.textSecondary} />
            </View>
            <View>
              <Text style={styles.menuItemTitle}>
                {language === 'ar' ? 'المساعدة والدعم' : 'Help & Clinical Support'}
              </Text>
              <Text style={styles.menuItemSubtitle}>
                {language === 'ar' ? 'فريق الدعم وإرشادات الاستخدام' : 'Support desk & telehealth guidelines'}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      </Card>

      {/* Soft Calm Log Out Button */}
      <TouchableOpacity
        style={styles.calmLogoutBtn}
        onPress={() => setLogoutModalVisible(true)}
        activeOpacity={0.75}
      >
        <Ionicons name="log-out-outline" size={18} color="#475569" />
        <Text style={styles.calmLogoutText}>{t('signOut')}</Text>
      </TouchableOpacity>

      {/* --- MODAL 1: Edit Profile Modal --- */}
      <Modal visible={editProfileVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {isDoctor ? 'Edit Doctor Profile' : 'Edit Profile Details'}
              </Text>
              <TouchableOpacity onPress={() => setEditProfileVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <InputField
                label="Full Name *"
                value={fullName}
                onChangeText={setFullName}
                placeholder="Dr. Sarah Johnson"
                leftIcon={<Ionicons name="person-outline" size={20} color={colors.textSecondary} />}
              />

              {isDoctor && (
                <>
                  <InputField
                    label="Specialization / Focus Area *"
                    value={specialization}
                    onChangeText={setSpecialization}
                    placeholder="e.g. Cognitive Behavioral Therapy, Anxiety"
                    leftIcon={<Ionicons name="medkit-outline" size={20} color={colors.textSecondary} />}
                  />

                  <InputField
                    label="Session Rate ($ / USD) *"
                    value={sessionPrice}
                    onChangeText={setSessionPrice}
                    placeholder="120"
                    keyboardType="numeric"
                    leftIcon={<Ionicons name="cash-outline" size={20} color={colors.textSecondary} />}
                  />

                  <InputField
                    label="Professional Bio & Philosophy"
                    value={bio}
                    onChangeText={setBio}
                    placeholder="Provide context on your clinical experience and therapy techniques..."
                    multiline
                    numberOfLines={3}
                  />

                  {/* Clinic Location & In-Person Sessions */}
                  <View style={styles.clinicSectionHeader}>
                    <Ionicons name="location" size={16} color={colors.primary} />
                    <Text style={styles.clinicSectionTitle}>Clinic Geolocation (In-Person Booking)</Text>
                  </View>
                  <Text style={styles.clinicSectionDesc}>
                    Add your physical clinic address and GPS coordinates so patients can find your clinic and book offline appointments.
                  </Text>

                  <InputField
                    label={language === 'ar' ? 'عنوان العيادة' : 'Clinic Physical Address'}
                    value={address}
                    onChangeText={handleAddressChange}
                    placeholder={language === 'ar' ? 'مثال: 45 شارع التحرير، القاهرة' : 'e.g. 45 El-Tahrir St, Suite 302, Cairo'}
                    leftIcon={<Ionicons name="business-outline" size={20} color={colors.textSecondary} />}
                  />

                  {addressSuggestions.length > 0 && (
                    <View style={styles.suggestionsBox}>
                      {addressSuggestions.map((place, idx) => (
                        <TouchableOpacity
                          key={place.place_id || idx}
                          style={styles.suggestionItem}
                          onPress={() => {
                            setAddress(place.display_name);
                            setLatitude(Number(place.lat).toFixed(6));
                            setLongitude(Number(place.lon).toFixed(6));
                            setAddressSuggestions([]);
                          }}
                        >
                          <Ionicons name="location-outline" size={15} color={colors.primary} />
                          <Text style={styles.suggestionText} numberOfLines={2}>
                            {place.display_name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}

                  <View style={styles.coordsRow}>
                    <View style={{ flex: 1 }}>
                      <InputField
                        label="Latitude"
                        value={latitude}
                        onChangeText={setLatitude}
                        placeholder="30.0444"
                        keyboardType="numeric"
                        leftIcon={<Ionicons name="navigate-outline" size={18} color={colors.textSecondary} />}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <InputField
                        label="Longitude"
                        value={longitude}
                        onChangeText={setLongitude}
                        placeholder="31.2357"
                        keyboardType="numeric"
                        leftIcon={<Ionicons name="navigate-outline" size={18} color={colors.textSecondary} />}
                      />
                    </View>
                  </View>

                  <Button
                    title={
                      detectingLocation
                        ? language === 'ar' ? 'جاري تحديد الموقع...' : 'Detecting Location...'
                        : language === 'ar' ? 'تحديد الموقع تلقائياً (GPS)' : 'Auto-Detect Current GPS Coordinates'
                    }
                    variant="outline"
                    size="sm"
                    loading={detectingLocation}
                    icon={<Ionicons name="locate" size={16} color={colors.primary} />}
                    onPress={handleDetectLocation}
                    style={{ marginBottom: 14 }}
                  />
                </>
              )}

              <Button
                title={savingProfile ? 'Saving...' : 'Save Profile Changes'}
                onPress={handleSaveProfile}
                loading={savingProfile}
                size="lg"
                style={{ marginTop: 10, marginBottom: 20 }}
              />
              <FeedbackModal
        visible={feedback.visible}
        type={feedback.type}
        title={feedback.title}
        message={feedback.message}
        onClose={() => setFeedback((prev) => ({ ...prev, visible: false }))}
      />
    </ScrollView>
          </View>
        </View>
      </Modal>

      {/* --- MODAL 2: Security & Password Modal --- */}
      <Modal visible={securityVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Change Password</Text>
              <TouchableOpacity onPress={() => setSecurityVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {securityMsg ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={18} color={colors.danger} />
                <Text style={styles.errorText}>{securityMsg}</Text>
              </View>
            ) : null}

            <InputField
              label="Current Password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder="••••••••"
              secureTextEntry
            />

            <InputField
              label="New Password (min 6 chars)"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="••••••••"
              secureTextEntry
            />

            <InputField
              label="Confirm New Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="••••••••"
              secureTextEntry
            />

            <Button
              title="Update Password"
              onPress={handleUpdatePassword}
              loading={updatingPassword}
              size="lg"
              style={{ marginTop: 10 }}
            />

            {/* Tucked-away Danger Zone inside Privacy & Security */}
            <View style={styles.dangerZoneDivider} />
            <TouchableOpacity
              style={styles.deleteAccountBtn}
              onPress={() => {
                setSecurityVisible(false);
                handleDeleteAccount();
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="trash-outline" size={15} color="#94A3B8" />
              <Text style={styles.deleteAccountSubtleText}>{t('deleteAccount')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* --- MODAL 3: Notifications Settings Modal --- */}
      <Modal visible={notificationsVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Notification Preferences</Text>
              <TouchableOpacity onPress={() => setNotificationsVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleInfo}>
                <Text style={styles.toggleTitle}>Consultation Reminders</Text>
                <Text style={styles.toggleSubtitle}>Push notifications 15m before video appointments</Text>
              </View>
              <Switch
                value={appointmentAlerts}
                onValueChange={setAppointmentAlerts}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleInfo}>
                <Text style={styles.toggleTitle}>Chat & Safe Circles Alerts</Text>
                <Text style={styles.toggleSubtitle}>Notifications when patients message or interact</Text>
              </View>
              <Switch
                value={messageAlerts}
                onValueChange={setMessageAlerts}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <View style={styles.toggleRow}>
              <View style={styles.toggleInfo}>
                <Text style={styles.toggleTitle}>Weekly Practice Digest</Text>
                <Text style={styles.toggleSubtitle}>Summary of patient metrics sent to email</Text>
              </View>
              <Switch
                value={emailSummaries}
                onValueChange={setEmailSummaries}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>

            <Button
              title="Done"
              onPress={() => setNotificationsVisible(false)}
              size="md"
              style={{ marginTop: 20 }}
            />
          </View>
        </View>
      </Modal>

      {/* --- MODAL 4: Help & Clinical Support Modal --- */}
      <Modal visible={helpVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Clinical Support Desk</Text>
              <TouchableOpacity onPress={() => setHelpVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.supportCard}>
              <Ionicons name="mail" size={22} color={colors.primary} />
              <View style={styles.supportTexts}>
                <Text style={styles.supportLabel}>Support Email</Text>
                <Text style={styles.supportValue}>support@malaz.app</Text>
              </View>
            </View>

            <View style={styles.supportCard}>
              <Ionicons name="call" size={22} color={colors.secondary} />
              <View style={styles.supportTexts}>
                <Text style={styles.supportLabel}>Telehealth Emergency Helpline</Text>
                <Text style={styles.supportValue}>+1 (800) 555-MALAZ</Text>
              </View>
            </View>

            <Text style={styles.faqTitle}>Frequently Asked Questions</Text>
            <Text style={styles.faqText}>
              • How do video links connect? Automatic WebRTC encrypted rooms are created upon payment confirmation.
            </Text>
            <Text style={styles.faqText}>
              • When are clinical notes saved? Directly to the client's electronic health record post-session.
            </Text>

            <Button
              title="Close"
              variant="outline"
              onPress={() => setHelpVisible(false)}
              size="md"
              style={{ marginTop: 16 }}
            />
          </View>
        </View>
      </Modal>

      {/* --- MODAL 5: Reliable In-App Log Out Confirmation Modal --- */}
      <Modal visible={logoutModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlayCenter}>
          <View style={styles.modalBoxCenter}>
            <View style={styles.logoutIconCircle}>
              <Ionicons name="log-out-outline" size={32} color={colors.danger} />
            </View>

            <Text style={styles.logoutModalTitle}>Log Out</Text>
            <Text style={styles.logoutModalDesc}>
              Are you sure you want to log out of your Malaz account?
            </Text>

            <View style={styles.logoutActions}>
              <Button
                title="Cancel"
                variant="outline"
                size="md"
                onPress={() => setLogoutModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Log Out"
                variant="danger"
                size="md"
                onPress={handleConfirmLogout}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
      <FeedbackModal
        visible={feedback.visible}
        type={feedback.type}
        title={feedback.title}
        message={feedback.message}
        onClose={() => setFeedback((prev) => ({ ...prev, visible: false }))}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
  userCard: {
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  userTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarWrapper: {
    position: 'relative',
    width: 64,
    height: 64,
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  cameraOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  avatarChar: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  userTexts: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  userEmail: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
    marginBottom: 4,
  },
  docSummaryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  docSpecText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '700',
  },
  docExtraInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  infoVal: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  editBtn: {
    marginTop: 16,
  },
  scheduleCard: {
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  scheduleIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scheduleTexts: {
    flex: 1,
  },
  scheduleTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  scheduleSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  scheduleBtn: {
    marginTop: 4,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 10,
  },
  menuCard: {
    padding: 6,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuItemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  menuItemSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  logoutBtn: {
    marginTop: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 10,
    borderRadius: 8,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    gap: 8,
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  toggleInfo: {
    flex: 1,
    paddingRight: 12,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  toggleSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  supportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surfaceElevated,
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  supportTexts: {
    flex: 1,
  },
  supportLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  supportValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 2,
  },
  faqTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: 14,
    marginBottom: 8,
  },
  faqText: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 6,
  },
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalBoxCenter: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
  },
  logoutIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  logoutModalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  logoutModalDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 22,
    lineHeight: 18,
  },
  logoutActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  deleteAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    marginTop: 8,
  },
  deleteAccountText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
  },
  clinicBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginTop: 10,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  clinicBadgeText: {
    fontSize: 12,
    color: '#065F46',
    fontWeight: '700',
    flex: 1,
  },
  clinicSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    marginBottom: 4,
  },
  clinicSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  clinicSectionDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 10,
    lineHeight: 16,
  },
  coordsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  calmLogoutBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  calmLogoutText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  dangerZoneDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: 22,
    marginBottom: 8,
  },
  deleteAccountSubtleText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
  },
  suggestionsBox: {
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginBottom: 12,
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#DCFCE7',
  },
  suggestionText: {
    flex: 1,
    fontSize: 12,
    color: '#065F46',
    fontWeight: '600',
  },
});
