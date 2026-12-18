import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Linking,
  Modal,
  FlatList,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { InputField } from '../../components/common/InputField';
import { adminService } from '../../services/adminService';
import { communityService } from '../../services/communityService';
import { getFullMediaUrl, getFriendlyErrorMessage } from '../../config/api';
import { useLanguage } from '../../context/LanguageContext';

export const AdminHomeScreen = ({ onNavigate }) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('DOCTORS'); // 'DOCTORS' | 'USERS' | 'CIRCLES'

  // Doctors State
  const [unverifiedDoctors, setUnverifiedDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [processingDoctor, setProcessingDoctor] = useState(false);

  // Users State
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('ALL'); // 'ALL' | 'PATIENT' | 'DOCTOR' | 'SUSPENDED'

  // Circles State
  const [circles, setCircles] = useState([]);

  // Circle Members & Moderation Modal
  const [managingCircle, setManagingCircle] = useState(null);
  const [membersModalVisible, setMembersModalVisible] = useState(false);
  const [circleMembers, setCircleMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [processingMemberId, setProcessingMemberId] = useState(null);

  // Loading & Refresh
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'DOCTORS') {
        const docs = await adminService.getUnverifiedDoctors();
        setUnverifiedDoctors(docs || []);
      } else if (activeTab === 'USERS') {
        const res = await adminService.getUsers({ search: userSearch });
        setUsers(res || []);
      } else if (activeTab === 'CIRCLES') {
        const res = await communityService.getCircles();
        setCircles(res || []);
      }
    } catch (e) {
      console.warn('Failed to load admin data:', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleOpenDoctorReview = (doc) => {
    setSelectedDoctor(doc);
    setReviewModalVisible(true);
  };

  const handleVerifyDoctor = async (docId) => {
    setProcessingDoctor(true);
    try {
      await adminService.verifyDoctor(docId);
      setReviewModalVisible(false);
      setSelectedDoctor(null);
      Alert.alert(t('doctorVerifiedTitle'), t('doctorVerifiedMsg'));
      loadData();
    } catch (err) {
      Alert.alert(t('error'), getFriendlyErrorMessage(err, 'Failed to verify doctor.'));
    } finally {
      setProcessingDoctor(false);
    }
  };

  const handleRejectDoctor = (doc) => {
    const targetUserId = doc.user?.id || doc.user_id;
    if (!targetUserId) {
      Alert.alert(t('error'), 'Could not identify this doctor account.');
      return;
    }
    Alert.alert(
      t('rejectConfirmTitle'),
      t('rejectConfirmMsg'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('rejectAndSuspend'),
          style: 'destructive',
          onPress: async () => {
            setProcessingDoctor(true);
            try {
              await adminService.updateUserStatus(targetUserId, 'SUSPENDED');
              setReviewModalVisible(false);
              setSelectedDoctor(null);
              Alert.alert(t('doctorRejectedTitle'), t('doctorRejectedMsg'));
              loadData();
            } catch (err) {
              Alert.alert(t('error'), getFriendlyErrorMessage(err, 'Failed to reject doctor application.'));
            } finally {
              setProcessingDoctor(false);
            }
          },
        },
      ]
    );
  };

  const isImageUrl = (url) => {
    if (!url) return false;
    const clean = url.split('?')[0].toLowerCase();
    return clean.endsWith('.jpg') || clean.endsWith('.jpeg') || clean.endsWith('.png') || clean.endsWith('.webp');
  };

  const handleToggleUserStatus = async (user) => {
    const nextStatus = user.account_status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const actionLabel = nextStatus === 'SUSPENDED' ? 'Suspend' : 'Reactivate';

    Alert.alert(
      `${actionLabel} Account`,
      `Are you sure you want to set status to ${nextStatus} for ${user.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: actionLabel,
          style: nextStatus === 'SUSPENDED' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await adminService.updateUserStatus(user.id, nextStatus);
              Alert.alert('Status Updated', `User account is now ${nextStatus}.`);
              loadData();
            } catch (err) {
              Alert.alert('Error', err.message || 'Failed to update user status.');
            }
          },
        },
      ]
    );
  };

  const handleDeleteCircle = (circle) => {
    Alert.alert(
      'Delete Safe Circle',
      `Are you sure you want to permanently remove circle "${circle.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminService.deleteSafeCircle(circle.id);
              Alert.alert('Deleted', 'Safe circle has been removed.');
              loadData();
            } catch (err) {
              Alert.alert('Error', err.message || 'Failed to delete circle.');
            }
          },
        },
      ]
    );
  };

  // Open Circle Members Moderation
  const handleOpenCircleMembers = async (circle) => {
    setManagingCircle(circle);
    setMembersModalVisible(true);
    setLoadingMembers(true);
    try {
      const data = await communityService.getCircleMembers(circle.id);
      setCircleMembers(data || []);
    } catch (err) {
      console.warn('Failed to load circle members:', err.message);
      setCircleMembers([]);
    } finally {
      setLoadingMembers(false);
    }
  };

  // Kick / Remove Member from Circle
  const handleKickMember = (member) => {
    Alert.alert(
      'Remove from Circle',
      `Are you sure you want to remove "${member.user?.full_name}" from "${managingCircle?.name}"? They will be removed from the circle chat.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove Member',
          style: 'destructive',
          onPress: async () => {
            setProcessingMemberId(member.id);
            try {
              await communityService.removeMember(managingCircle.id, member.id);
              setCircleMembers((prev) => prev.filter((m) => m.id !== member.id));
              Alert.alert('Member Removed', `${member.user?.full_name} has been removed from this circle.`);
              loadData();
            } catch (err) {
              Alert.alert('Error', err.message || 'Failed to remove member.');
            } finally {
              setProcessingMemberId(null);
            }
          },
        },
      ]
    );
  };

  // Ban Member from Circle
  const handleBanMember = (member) => {
    Alert.alert(
      'Ban Member',
      `Are you sure you want to ban "${member.user?.full_name}" from "${managingCircle?.name}"? They will not be able to view, send messages, or rejoin.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Ban Member',
          style: 'destructive',
          onPress: async () => {
            setProcessingMemberId(member.id);
            try {
              await communityService.banMember(managingCircle.id, member.id);
              setCircleMembers((prev) =>
                prev.map((m) => (m.id === member.id ? { ...m, status: 'BANNED' } : m))
              );
              Alert.alert('Member Banned', `${member.user?.full_name} has been banned from this circle.`);
            } catch (err) {
              Alert.alert('Error', err.message || 'Failed to ban member.');
            } finally {
              setProcessingMemberId(null);
            }
          },
        },
      ]
    );
  };

  // Unban Member from Circle
  const handleUnbanMember = async (member) => {
    setProcessingMemberId(member.id);
    try {
      await communityService.unbanMember(managingCircle.id, member.id);
      setCircleMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, status: 'APPROVED' } : m))
      );
      Alert.alert('Member Unbanned', `${member.user?.full_name} can now participate in this circle again.`);
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to unban member.');
    } finally {
      setProcessingMemberId(null);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{t('adminTitle')}</Text>
        <Text style={styles.subtitle}>{t('adminSubtitle')}</Text>
      </View>

      {/* KPI Stats */}
      <View style={styles.statsRow}>
        <Card style={[styles.statCard, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
          <Ionicons name="shield-half-outline" size={18} color="#D97706" style={{ marginBottom: 4 }} />
          <Text style={[styles.statVal, { color: '#B45309' }]}>{unverifiedDoctors.length}</Text>
          <Text style={styles.statLabel}>{t('pendingDoctors')}</Text>
        </Card>
        <Card style={[styles.statCard, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}>
          <Ionicons name="people-outline" size={18} color={colors.primary} style={{ marginBottom: 4 }} />
          <Text style={[styles.statVal, { color: colors.primary }]}>{users.length || '30+'}</Text>
          <Text style={styles.statLabel}>{t('platformAccounts')}</Text>
        </Card>
        <Card style={[styles.statCard, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
          <Ionicons name="pulse-outline" size={18} color="#15803D" style={{ marginBottom: 4 }} />
          <Text style={[styles.statVal, { color: '#15803D' }]}>{t('active')}</Text>
          <Text style={styles.statLabel}>{t('apiHealth')}</Text>
        </Card>
      </View>

      {/* Navigation Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'DOCTORS' && styles.tabItemActive]}
          onPress={() => setActiveTab('DOCTORS')}
          activeOpacity={0.7}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.tabText, activeTab === 'DOCTORS' && styles.tabTextActive]}
            >
              {t('tabDoctorApprovals')}
            </Text>
            {unverifiedDoctors.length > 0 && (
              <View style={styles.pendingDot}>
                <Text style={styles.pendingDotText}>{unverifiedDoctors.length}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'USERS' && styles.tabItemActive]}
          onPress={() => setActiveTab('USERS')}
          activeOpacity={0.7}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.tabText, activeTab === 'USERS' && styles.tabTextActive]}
          >
            {t('tabUserDirectory')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabItem, activeTab === 'CIRCLES' && styles.tabItemActive]}
          onPress={() => setActiveTab('CIRCLES')}
          activeOpacity={0.7}
        >
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.tabText, activeTab === 'CIRCLES' && styles.tabTextActive]}
          >
            {t('tabSafeCircles')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* TAB 1: DOCTORS APPROVALS */}
      {activeTab === 'DOCTORS' && (
        <>
          <Text style={styles.sectionHeading}>{t('verificationQueue')}</Text>
          {loading && unverifiedDoctors.length === 0 ? (
            <Text style={styles.loadingText}>{t('loadingQueue')}</Text>
          ) : unverifiedDoctors.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Ionicons name="checkmark-circle-outline" size={40} color={colors.success} />
              <Text style={styles.emptyTitle}>{t('queueClear')}</Text>
              <Text style={styles.emptyDesc}>{t('queueClearDesc')}</Text>
            </Card>
          ) : (
            unverifiedDoctors.map((doc) => (
              <TouchableOpacity
                key={doc.id}
                activeOpacity={0.85}
                onPress={() => handleOpenDoctorReview(doc)}
              >
                <Card style={styles.card}>
                  <View style={styles.cardTop}>
                    <View style={styles.infoCol}>
                      <Text style={styles.itemTitle}>{doc.user?.full_name}</Text>
                      <Text style={styles.itemSubtitle}>{doc.specialization}</Text>
                      <Text style={styles.itemMeta}>{doc.user?.email}</Text>
                      <Text style={[styles.itemMeta, { marginTop: 4 }]}>
                        {t('sessionPrice')}: ${doc.session_price}
                      </Text>
                    </View>
                    <Badge status="UNVERIFIED" />
                  </View>

                  {doc.bio ? (
                    <Text style={styles.bioText} numberOfLines={2}>
                      {doc.bio}
                    </Text>
                  ) : null}

                  <View style={styles.tapHintRow}>
                    <Ionicons
                      name={doc.certificate_url ? 'document-attach-outline' : 'alert-circle-outline'}
                      size={15}
                      color={doc.certificate_url ? colors.primary : colors.textMuted}
                    />
                    <Text style={[styles.tapHintText, doc.certificate_url && { color: colors.primary }]}>
                      {doc.certificate_url ? t('tapToReview') : t('noCertificate')}
                    </Text>
                  </View>

                  <View style={styles.actionRow}>
                    <Button
                      title={t('reviewDoctorDetails')}
                      size="sm"
                      icon={<Ionicons name="eye-outline" size={16} color="#FFFFFF" />}
                      onPress={() => handleOpenDoctorReview(doc)}
                      style={{ flex: 1 }}
                    />
                  </View>
                </Card>
              </TouchableOpacity>
            ))
          )}
        </>
      )}

      {/* TAB 2: USERS DIRECTORY */}
      {activeTab === 'USERS' && (
        <>
          <View style={styles.searchRow}>
            <InputField
              value={userSearch}
              onChangeText={(text) => {
                setUserSearch(text);
              }}
              placeholder={t('searchUsersPlaceholder')}
              leftIcon={<Ionicons name="search" size={18} color={colors.textSecondary} />}
            />
            <Button
              title={t('search')}
              size="sm"
              onPress={loadData}
              style={{ marginBottom: 16 }}
            />
          </View>

          {/* Quick Filter Pills */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[
                { key: 'ALL', label: 'All' },
                { key: 'PATIENT', label: t('rolePatient') },
                { key: 'DOCTOR', label: t('roleDoctor') },
                { key: 'SUSPENDED', label: 'Suspended' },
              ].map((f) => (
                <TouchableOpacity
                  key={f.key}
                  style={[styles.filterPill, userFilter === f.key && styles.filterPillActive]}
                  onPress={() => setUserFilter(f.key)}
                >
                  <Text style={[styles.filterPillText, userFilter === f.key && styles.filterPillTextActive]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <Text style={styles.sectionHeading}>{t('registeredUsers')} ({users.filter((u) => {
            if (userFilter === 'ALL') return true;
            if (userFilter === 'SUSPENDED') return u.account_status === 'SUSPENDED';
            return u.role === userFilter;
          }).length})</Text>
          {loading && users.length === 0 ? (
            <Text style={styles.loadingText}>{t('loadingUsers')}</Text>
          ) : users.filter((u) => {
            if (userFilter === 'ALL') return true;
            if (userFilter === 'SUSPENDED') return u.account_status === 'SUSPENDED';
            return u.role === userFilter;
          }).length === 0 ? (
            <Card style={styles.emptyCard}>
              <Ionicons name="people-outline" size={40} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>{t('noUsersFound')}</Text>
              <Text style={styles.emptyDesc}>{t('noUsersDesc')}</Text>
            </Card>
          ) : (
            users
              .filter((u) => {
                if (userFilter === 'ALL') return true;
                if (userFilter === 'SUSPENDED') return u.account_status === 'SUSPENDED';
                return u.role === userFilter;
              })
              .map((u) => (
              <Card key={u.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.infoCol}>
                    <Text style={styles.itemTitle}>{u.full_name}</Text>
                    <Text style={styles.itemSubtitle}>{u.email}</Text>
                    <Text style={styles.itemMeta}>{t('roleLabel')}: {u.role}</Text>
                  </View>
                  <Badge status={u.account_status || 'ACTIVE'} />
                </View>

                <View style={styles.actionRow}>
                  <Button
                    title={u.account_status === 'ACTIVE' ? t('suspendAccount') : t('reactivateAccount')}
                    variant={u.account_status === 'ACTIVE' ? 'danger' : 'secondary'}
                    size="sm"
                    onPress={() => handleToggleUserStatus(u)}
                    style={{ flex: 1 }}
                  />
                </View>
              </Card>
            ))
          )}
        </>
      )}

      {/* TAB 3: SAFE CIRCLES */}
      {activeTab === 'CIRCLES' && (
        <>
          <Text style={styles.sectionHeading}>{t('activeCircles')} ({circles.length})</Text>
          {loading && circles.length === 0 ? (
            <Text style={styles.loadingText}>{t('loadingCircles')}</Text>
          ) : circles.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Ionicons name="chatbubbles-outline" size={40} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>{t('noSafeCircles')}</Text>
              <Text style={styles.emptyDesc}>{t('noSafeCirclesDesc')}</Text>
            </Card>
          ) : (
            circles.map((c) => (
              <Card key={c.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.infoCol}>
                    <Text style={styles.itemTitle}>{c.name}</Text>
                    <Text style={styles.itemSubtitle}>{c.description || t('supportCircle')}</Text>
                    <Text style={styles.itemMeta}>
                      {t('membersLabel')}: {c._count?.members ?? (Array.isArray(c.members) ? c.members.length : t('active'))}
                    </Text>
                  </View>
                </View>

                <View style={styles.actionRow}>
                  <Button
                    title={t('membersLabel')}
                    variant="outline"
                    size="sm"
                    icon={<Ionicons name="people-outline" size={14} color={colors.primary} />}
                    onPress={() => handleOpenCircleMembers(c)}
                    style={{ flex: 1, paddingHorizontal: 8 }}
                    textStyle={{ fontSize: 12 }}
                  />
                  {onNavigate && (
                    <Button
                      title={t('openChat')}
                      size="sm"
                      variant="primary"
                      icon={<Ionicons name="chatbubbles-outline" size={14} color="#FFFFFF" />}
                      onPress={() => onNavigate('circles')}
                      style={{ flex: 1, paddingHorizontal: 8 }}
                      textStyle={{ fontSize: 12 }}
                    />
                  )}
                  <Button
                    title=""
                    variant="ghost"
                    size="sm"
                    icon={<Ionicons name="trash-outline" size={17} color={colors.danger} />}
                    onPress={() => handleDeleteCircle(c)}
                    style={{ paddingHorizontal: 10 }}
                  />
                </View>
              </Card>
            ))
          )}
        </>
      )}
    </ScrollView>

    {/* Circle Members Moderation Modal */}
    <Modal visible={membersModalVisible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContentLarge}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.modalTitle} numberOfLines={1}>{managingCircle?.name}</Text>
              <Text style={styles.modalSub}>
                {t('circleParticipants')} ({circleMembers.length}) · {t('moderationHub')}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setMembersModalVisible(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          {loadingMembers ? (
            <Text style={styles.loadingText}>{t('loadingParticipants')}</Text>
          ) : circleMembers.length === 0 ? (
            <View style={styles.emptyMembersBox}>
              <Ionicons name="people-outline" size={44} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>{t('noMembersYet')}</Text>
              <Text style={styles.emptyDesc}>{t('noMembersDesc')}</Text>
            </View>
          ) : (
            <FlatList
              data={circleMembers}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isBanned = item.status === 'BANNED';
                const isProcessing = processingMemberId === item.id;
                const uName = item.user?.full_name || 'Participant';
                const uEmail = item.user?.email || '';
                const uRole = item.user?.role || item.role || 'MEMBER';

                return (
                  <View style={styles.memberItem}>
                    <View style={[styles.avatarCircle, isBanned && styles.avatarCircleBanned]}>
                      <Text style={styles.avatarInitial}>
                        {uName.charAt(0).toUpperCase()}
                      </Text>
                    </View>

                    <View style={styles.memberInfo}>
                      <View style={styles.memberNameRow}>
                        <Text style={styles.memberName} numberOfLines={1}>{uName}</Text>
                        <View
                          style={[
                            styles.statusPill,
                            isBanned ? styles.statusPillBanned : styles.statusPillActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusPillText,
                              isBanned ? styles.statusTextBanned : styles.statusTextActive,
                            ]}
                          >
                            {isBanned ? 'Banned' : 'Active'}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.memberEmail} numberOfLines={1}>{uEmail}</Text>
                      <Text style={styles.memberRole}>Role: {uRole}</Text>
                    </View>

                    <View style={styles.memberActions}>
                      {isBanned ? (
                        <TouchableOpacity
                          style={[styles.moderationBtn, styles.unbanBtn]}
                          disabled={isProcessing}
                          onPress={() => handleUnbanMember(item)}
                        >
                          <Ionicons name="checkmark-circle-outline" size={14} color="#FFFFFF" />
                          <Text style={styles.actionBtnText}>Unban</Text>
                        </TouchableOpacity>
                      ) : (
                        <>
                          <TouchableOpacity
                            style={[styles.moderationBtn, styles.kickBtn]}
                            disabled={isProcessing}
                            onPress={() => handleKickMember(item)}
                          >
                            <Ionicons name="log-out-outline" size={13} color="#D97706" />
                            <Text style={styles.kickBtnText}>Kick</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.moderationBtn, styles.banBtn]}
                            disabled={isProcessing}
                            onPress={() => handleBanMember(item)}
                          >
                            <Ionicons name="ban-outline" size={13} color="#FFFFFF" />
                            <Text style={styles.actionBtnText}>Ban</Text>
                          </TouchableOpacity>
                        </>
                      )}
                    </View>
                  </View>
                );
              }}
            />
          )}
        </View>
      </View>
    </Modal>

    {/* Doctor Full Review & Certificate Modal */}
    <Modal
      visible={reviewModalVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setReviewModalVisible(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.reviewModalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('doctorReviewTitle')}</Text>
            <TouchableOpacity
              onPress={() => setReviewModalVisible(false)}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          {selectedDoctor && (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 520 }}>
              {/* Profile Header */}
              <View style={styles.reviewProfileRow}>
                {selectedDoctor.user?.profile_pic ? (
                  <Image
                    source={{ uri: getFullMediaUrl(selectedDoctor.user.profile_pic) }}
                    style={styles.reviewAvatar}
                  />
                ) : (
                  <View style={styles.reviewAvatarPlaceholder}>
                    <Text style={styles.reviewAvatarLetter}>
                      {selectedDoctor.user?.full_name?.charAt(0)?.toUpperCase() || 'D'}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.reviewDocName}>{selectedDoctor.user?.full_name}</Text>
                  <Text style={styles.reviewDocSpec}>{selectedDoctor.specialization}</Text>
                  <Text style={styles.reviewDocEmail}>{selectedDoctor.user?.email}</Text>
                </View>
                <Badge status={selectedDoctor.user?.account_status || 'UNVERIFIED'} />
              </View>

              {/* Details Section */}
              <Text style={styles.reviewSectionLabel}>{t('doctorInfo')}</Text>
              <View style={styles.reviewDetailsBox}>
                <View style={styles.reviewDetailRow}>
                  <Text style={styles.reviewDetailKey}>{t('sessionPrice')}</Text>
                  <Text style={styles.reviewDetailVal}>${selectedDoctor.session_price} / session</Text>
                </View>
                <View style={styles.reviewDetailRow}>
                  <Text style={styles.reviewDetailKey}>{t('clinicAddress')}</Text>
                  <Text style={styles.reviewDetailVal}>
                    {selectedDoctor.address || t('notProvided')}
                  </Text>
                </View>
                {(selectedDoctor.latitude != null && selectedDoctor.longitude != null) && (
                  <View style={styles.reviewDetailRow}>
                    <Text style={styles.reviewDetailKey}>{t('gpsCoordinates')}</Text>
                    <Text style={styles.reviewDetailVal}>
                      {Number(selectedDoctor.latitude).toFixed(5)}, {Number(selectedDoctor.longitude).toFixed(5)}
                    </Text>
                  </View>
                )}
                {selectedDoctor.user?.created_at && (
                  <View style={styles.reviewDetailRow}>
                    <Text style={styles.reviewDetailKey}>{t('registeredOn')}</Text>
                    <Text style={styles.reviewDetailVal}>
                      {new Date(selectedDoctor.user.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                )}
                <View style={[styles.reviewDetailRow, { borderBottomWidth: 0, flexDirection: 'column', alignItems: 'flex-start' }]}>
                  <Text style={styles.reviewDetailKey}>{t('bio')}</Text>
                  <Text style={[styles.reviewDetailVal, { textAlign: 'left', marginTop: 4 }]}>
                    {selectedDoctor.bio || t('notProvided')}
                  </Text>
                </View>
              </View>

              {/* Certificate Section */}
              <Text style={styles.reviewSectionLabel}>{t('uploadedCertificate')}</Text>
              {selectedDoctor.certificate_url ? (
                <View style={styles.certPreviewBox}>
                  {isImageUrl(selectedDoctor.certificate_url) ? (
                    <Image
                      source={{ uri: getFullMediaUrl(selectedDoctor.certificate_url) }}
                      style={styles.certImagePreview}
                      resizeMode="contain"
                    />
                  ) : (
                    <View style={styles.certPdfBox}>
                      <Ionicons name="document-text" size={36} color={colors.primary} />
                      <Text style={styles.certPdfLabel}>PDF / Document License</Text>
                    </View>
                  )}
                  <TouchableOpacity
                    style={styles.openCertBtn}
                    onPress={() => {
                      const fullUrl = getFullMediaUrl(selectedDoctor.certificate_url);
                      if (fullUrl) {
                        Linking.openURL(fullUrl).catch(() => {
                          Alert.alert(t('error'), 'Unable to open certificate link.');
                        });
                      }
                    }}
                  >
                    <Ionicons name="open-outline" size={16} color={colors.primary} />
                    <Text style={styles.openCertBtnText}>{t('openCertificate')}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.noCertBox}>
                  <Ionicons name="alert-circle-outline" size={24} color={colors.textMuted} />
                  <Text style={styles.noCertBoxText}>{t('noCertificate')}</Text>
                </View>
              )}

              {/* Approve / Reject Actions */}
              <View style={styles.reviewActions}>
                <Button
                  title={t('approveAndVerify')}
                  onPress={() => handleVerifyDoctor(selectedDoctor.id)}
                  loading={processingDoctor}
                  icon={<Ionicons name="shield-checkmark-outline" size={16} color="#FFFFFF" />}
                  style={{ flex: 1 }}
                />
                <Button
                  title={t('rejectAndSuspend')}
                  variant="danger"
                  onPress={() => handleRejectDoctor(selectedDoctor)}
                  disabled={processingDoctor}
                  icon={<Ionicons name="close-circle-outline" size={16} color="#FFFFFF" />}
                  style={{ flex: 1 }}
                />
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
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
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statVal: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.accent,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 20,
    backgroundColor: '#EEF4F2',
    padding: 4,
    borderRadius: 16,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 2,
    borderRadius: 12,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItemActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },
  tabText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  loadingText: {
    textAlign: 'center',
    color: colors.textSecondary,
    paddingVertical: 16,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 30,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginTop: 8,
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  card: {
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  infoCol: {
    flex: 1,
    marginRight: 12,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  itemSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  itemMeta: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  bioText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 8,
    lineHeight: 16,
    fontStyle: 'italic',
  },
  certLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    padding: 10,
    backgroundColor: colors.primaryMuted,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  certLinkText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
  },
  noCert: {
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: 'italic',
    marginTop: 8,
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: 10,
  },
  searchRow: {
    marginBottom: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContentLarge: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  modalSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  emptyMembersBox: {
    alignItems: 'center',
    paddingVertical: 36,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarCircleBanned: {
    backgroundColor: '#FEE2E2',
  },
  avatarInitial: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  memberInfo: {
    flex: 1,
    marginRight: 10,
  },
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  statusPill: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  statusPillActive: {
    backgroundColor: '#DCFCE7',
  },
  statusPillBanned: {
    backgroundColor: '#FEE2E2',
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusTextActive: {
    color: '#166534',
  },
  statusTextBanned: {
    color: '#991B1B',
  },
  memberEmail: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  memberRole: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  memberActions: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  moderationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  kickBtn: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  kickBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
  },
  banBtn: {
    backgroundColor: '#DC2626',
  },
  unbanBtn: {
    backgroundColor: colors.primary,
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  tapHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    marginBottom: 4,
  },
  tapHintText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  reviewModalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  reviewProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  reviewAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  reviewAvatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  reviewAvatarLetter: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.primary,
  },
  reviewDocName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  reviewDocSpec: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
    marginTop: 2,
  },
  reviewDocEmail: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  reviewSectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 8,
    marginTop: 6,
  },
  reviewDetailsBox: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  reviewDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  reviewDetailKey: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  reviewDetailVal: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    flexShrink: 1,
    textAlign: 'right',
  },
  certPreviewBox: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  certImagePreview: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    backgroundColor: '#00000010',
    marginBottom: 10,
  },
  certPdfBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  certPdfLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  openCertBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.primaryMuted,
  },
  openCertBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  noCertBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    borderRadius: 14,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 6,
    marginBottom: 16,
  },
  noCertBoxText: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '600',
  },
  reviewActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
    marginBottom: 12,
  },
  pendingDot: {
    backgroundColor: '#F59E0B',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  pendingDotText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
});
