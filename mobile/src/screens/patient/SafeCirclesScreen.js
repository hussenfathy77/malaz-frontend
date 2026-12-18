import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  FlatList,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { InputField } from '../../components/common/InputField';
import { communityService } from '../../services/communityService';
import { socketService } from '../../services/socketService';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { CircleMeetingModal } from '../../components/video/CircleMeetingModal';

export const SafeCirclesScreen = ({ onBack }) => {
  const { user, role } = useAuth();
  const { isArabic } = useLanguage();
  const [circles, setCircles] = useState([]);
  const [activeCircle, setActiveCircle] = useState(null);
  const [chatVisible, setChatVisible] = useState(false);
  const [meetingVisible, setMeetingVisible] = useState(false);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);
  const [joinedMap, setJoinedMap] = useState({});
  const flatListRef = useRef(null);
  const activeCircleIdRef = useRef(null);
  const unsubscribeRef = useRef(null);

  // Circle Creation State (for Admin / Doctor)
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [circleName, setCircleName] = useState('');
  const [circleDesc, setCircleDesc] = useState('');
  const [creatingCircle, setCreatingCircle] = useState(false);

  // Manage members modal (for Admin & Doctor circle owners)
  const [managingCircle, setManagingCircle] = useState(null);
  const [manageModalVisible, setManageModalVisible] = useState(false);
  const [manageTab, setManageTab] = useState('MEMBERS'); // 'MEMBERS' | 'REQUESTS'
  const [joinRequests, setJoinRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [activeMembers, setActiveMembers] = useState([]);
  const [loadingActiveMembers, setLoadingActiveMembers] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  // Chat members modal
  const [chatMembersModalVisible, setChatMembersModalVisible] = useState(false);
  const [chatMembers, setChatMembers] = useState([]);
  const [loadingChatMembers, setLoadingChatMembers] = useState(false);

  const canCreateCircle = role === 'ADMIN' || role === 'DOCTOR';
  const isAdminRole = role === 'ADMIN';

  const handleCreateCircle = async () => {
    if (!circleName.trim() || circleName.trim().length < 3) {
      Alert.alert('Validation Error', 'Circle name must be at least 3 characters.');
      return;
    }
    setCreatingCircle(true);
    try {
      await communityService.createCircle({
        name: circleName.trim(),
        description: circleDesc.trim() || undefined,
      });
      setCircleName('');
      setCircleDesc('');
      setCreateModalVisible(false);
      Alert.alert('Success', 'Safe circle has been established successfully.');
      loadCircles();
    } catch (err) {
      Alert.alert('Creation Failed', err.message || 'Unable to create circle at this time.');
    } finally {
      setCreatingCircle(false);
    }
  };

  const loadCircles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await communityService.getCircles();
      const list = data || [];
      setCircles(list);

      const membership = {};
      list.forEach((c) => {
        if (isAdminRole) {
          membership[c.id] = 'APPROVED';
        } else if (c.my_membership) {
          membership[c.id] = c.my_membership.status || 'APPROVED';
        } else {
          const isMem =
            c.is_member === true ||
            c.isMember === true ||
            (Array.isArray(c.members) &&
              c.members.some((m) => {
                const mId = m?.user_id || m?.id || m?._id || m?.user?._id || m?.user;
                const uId = user?.id || user?._id;
                return mId && uId && String(mId) === String(uId);
              }));
          if (isMem) membership[c.id] = 'APPROVED';
        }
      });
      setJoinedMap((prev) => ({ ...prev, ...membership }));
    } catch (e) {
      console.warn('Failed to load circles', e);
    } finally {
      setLoading(false);
    }
  }, [user, isAdminRole]);

  useEffect(() => {
    loadCircles();
  }, [loadCircles]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCircles();
    setRefreshing(false);
  };

  // Cleanup socket listeners when component unmounts
  useEffect(() => {
    return () => {
      if (unsubscribeRef.current) unsubscribeRef.current();
      if (activeCircleIdRef.current) {
        socketService.leaveCircleRoom(activeCircleIdRef.current);
      }
    };
  }, []);

  const canManageCircle = (circle) => {
    if (isAdminRole) return true; // Admin manages all circles
    const isCreator = circle.created_by_user_id === user?.id;
    const isCircleAdmin = circle.my_membership?.role === 'ADMIN';
    return isCreator || isCircleAdmin;
  };

  const getMembershipStatus = (circle) => {
    if (isAdminRole) return 'APPROVED';
    const myMembership = circle.my_membership;
    if (myMembership) return myMembership.status || 'APPROVED';
    if (joinedMap[circle.id]) return joinedMap[circle.id];
    return null;
  };

  const isMemberOf = (circle) => {
    if (isAdminRole) return true;
    const status = getMembershipStatus(circle);
    return status === 'APPROVED' || status === true;
  };

  const isPendingApproval = (circle) => {
    if (isAdminRole) return false;
    return getMembershipStatus(circle) === 'PENDING';
  };

  const handleToggleJoin = async (circle) => {
    const memberStatus = getMembershipStatus(circle);
    try {
      if (memberStatus === 'APPROVED' || memberStatus === true) {
        await communityService.leaveCircle(circle.id);
        setJoinedMap((prev) => ({ ...prev, [circle.id]: null }));
      } else if (memberStatus === 'PENDING') {
        await communityService.leaveCircle(circle.id);
        setJoinedMap((prev) => ({ ...prev, [circle.id]: null }));
      } else {
        await communityService.joinCircle(circle.id);
        setJoinedMap((prev) => ({ ...prev, [circle.id]: 'PENDING' }));
        Alert.alert(
          'Request Sent',
          'Your join request has been sent. You will be able to chat once approved by the circle admin.'
        );
      }
      loadCircles();
    } catch (e) {
      if (
        e.message &&
        (e.message.toLowerCase().includes('already') || e.message.toLowerCase().includes('pending'))
      ) {
        setJoinedMap((prev) => ({ ...prev, [circle.id]: 'PENDING' }));
        loadCircles();
      } else {
        Alert.alert('Notice', e.message || 'Unable to update circle status.');
      }
    }
  };

  const handleManageCircle = async (circle) => {
    setManagingCircle(circle);
    setManageModalVisible(true);
    setManageTab('MEMBERS');
    setLoadingRequests(true);
    setLoadingActiveMembers(true);
    try {
      const [requests, members] = await Promise.all([
        communityService.getJoinRequests(circle.id),
        communityService.getCircleMembers(circle.id),
      ]);
      setJoinRequests(requests || []);
      setActiveMembers(members || []);
    } catch (e) {
      console.warn('Failed to fetch circle manage data:', e.message);
    } finally {
      setLoadingRequests(false);
      setLoadingActiveMembers(false);
    }
  };

  const handleOpenChatMembers = async (circle) => {
    const target = circle || activeCircle;
    if (!target) return;
    setChatMembersModalVisible(true);
    setLoadingChatMembers(true);
    try {
      const data = await communityService.getCircleMembers(target.id);
      setChatMembers(data || []);
    } catch (e) {
      console.warn('Failed to load chat members:', e.message);
      setChatMembers([]);
    } finally {
      setLoadingChatMembers(false);
    }
  };

  const handleKickMember = (member, targetCircleId) => {
    const cId = targetCircleId || activeCircle?.id || managingCircle?.id;
    if (!cId) return;

    Alert.alert(
      'Remove from Circle',
      `Are you sure you want to remove "${member.user?.full_name}" from this circle? They will be removed from the chat.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setProcessingId(member.id);
            try {
              await communityService.removeMember(cId, member.id);
              setChatMembers((prev) => prev.filter((m) => m.id !== member.id));
              setActiveMembers((prev) => prev.filter((m) => m.id !== member.id));
              Alert.alert('Removed', `${member.user?.full_name} has been removed from this circle.`);
              loadCircles();
            } catch (err) {
              Alert.alert('Error', err.message || 'Failed to remove member.');
            } finally {
              setProcessingId(null);
            }
          },
        },
      ]
    );
  };

  const handleBanMember = (member, targetCircleId) => {
    const cId = targetCircleId || activeCircle?.id || managingCircle?.id;
    if (!cId) return;

    Alert.alert(
      'Ban Member',
      `Are you sure you want to ban "${member.user?.full_name}"? They will not be able to view, send messages, or rejoin this circle.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Ban',
          style: 'destructive',
          onPress: async () => {
            setProcessingId(member.id);
            try {
              await communityService.banMember(cId, member.id);
              setChatMembers((prev) =>
                prev.map((m) => (m.id === member.id ? { ...m, status: 'BANNED' } : m))
              );
              setActiveMembers((prev) =>
                prev.map((m) => (m.id === member.id ? { ...m, status: 'BANNED' } : m))
              );
              Alert.alert('Banned', `${member.user?.full_name} has been banned from this circle.`);
            } catch (err) {
              Alert.alert('Error', err.message || 'Failed to ban member.');
            } finally {
              setProcessingId(null);
            }
          },
        },
      ]
    );
  };

  const handleUnbanMember = async (member, targetCircleId) => {
    const cId = targetCircleId || activeCircle?.id || managingCircle?.id;
    if (!cId) return;

    setProcessingId(member.id);
    try {
      await communityService.unbanMember(cId, member.id);
      setChatMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, status: 'APPROVED' } : m))
      );
      setActiveMembers((prev) =>
        prev.map((m) => (m.id === member.id ? { ...m, status: 'APPROVED' } : m))
      );
      Alert.alert('Unbanned', `${member.user?.full_name} can participate again.`);
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to unban member.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleApprove = async (memberId) => {
    if (!managingCircle) return;
    setProcessingId(memberId);
    try {
      await communityService.approveMember(managingCircle.id, memberId);
      setJoinRequests((prev) => prev.filter((r) => r.id !== memberId));
      Alert.alert('Approved', 'Member has been approved and can now join the circle chat.');
      loadCircles();
    } catch (err) {
      Alert.alert('Error', err.message || 'Unable to approve member.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (memberId) => {
    if (!managingCircle) return;
    setProcessingId(memberId);
    try {
      await communityService.rejectMember(managingCircle.id, memberId);
      setJoinRequests((prev) => prev.filter((r) => r.id !== memberId));
    } catch (err) {
      Alert.alert('Error', err.message || 'Unable to reject member.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleOpenChat = async (circle) => {
    // Leave previous room if any
    if (activeCircleIdRef.current && activeCircleIdRef.current !== circle.id) {
      socketService.leaveCircleRoom(activeCircleIdRef.current);
      if (unsubscribeRef.current) unsubscribeRef.current();
    }

    setActiveCircle(circle);
    setMessages([]);
    setChatVisible(true);
    activeCircleIdRef.current = circle.id;

    // Load message history
    try {
      const msgs = await communityService.getMessages(circle.id);
      setMessages(msgs || []);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 100);
    } catch (e) {
      setMessages([]);
    }

    // Connect Socket and join room for real-time updates
    try {
      await socketService.joinCircleRoom(circle.id);
      unsubscribeRef.current = socketService.onNewMessage((msg) => {
        if (msg.circle_id === circle.id || msg.circle_id === activeCircleIdRef.current) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) {
              return prev;
            }
            const optIdx = prev.findIndex(
              (m) => String(m.id).startsWith('tmp-') && m.content === msg.content
            );
            if (optIdx !== -1) {
              const updated = [...prev];
              updated[optIdx] = {
                ...msg,
                isMine: msg.sender_id === user?.id || msg.sender?.id === user?.id,
              };
              return updated;
            }
            return [...prev, msg];
          });
          setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 50);
        }
      });
    } catch (e) {
      console.warn('[Socket] Could not join circle room:', e.message);
    }
  };

  const handleCloseChat = () => {
    setChatVisible(false);
    if (activeCircleIdRef.current) {
      socketService.leaveCircleRoom(activeCircleIdRef.current);
    }
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
      unsubscribeRef.current = null;
    }
    activeCircleIdRef.current = null;
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !activeCircle || sending) return;
    const content = newMessage.trim();
    const optimisticId = 'tmp-' + Date.now();
    const optimisticMsg = {
      id: optimisticId,
      content,
      circle_id: activeCircle.id,
      sender: { full_name: user?.full_name || 'Me', id: user?.id },
      isMine: true,
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    setNewMessage('');
    setSending(true);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 50);

    try {
      const realMsg = await communityService.sendMessage(activeCircle.id, content);
      // Immediately replace optimistic message with confirmed server message
      if (realMsg) {
        setMessages((prev) =>
          prev.map((m) => (m.id === optimisticId ? { ...realMsg, isMine: true } : m))
        );
      }
    } catch (e) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setNewMessage(content);
      Alert.alert('Error', 'Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const isMyMessage = (msg) => {
    const senderId = msg.sender?.id || msg.sender_id;
    return String(senderId) === String(user?.id);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={styles.header}>
          {onBack && (
            <TouchableOpacity onPress={onBack} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={22} color={colors.text} />
            </TouchableOpacity>
          )}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{isArabic ? 'دوائر الدعم الآمنة' : 'Safe Circles'}</Text>
              <Text style={styles.subtitle}>
                {isAdminRole
                  ? isArabic
                    ? 'إشراف إداري: إدارة طلبات الانضمام ومتابعة النقاشات'
                    : 'Administrative oversight: manage membership requests and supervise community discussions'
                  : isArabic
                  ? 'مجتمعات نقاش آمنة ومُشرف عليها للدعم النفسي المشترك'
                  : 'Supervised, peer-supported discussion communities for shared healing'}
              </Text>
            </View>
            {canCreateCircle && (
              <Button
                title={isArabic ? 'إنشاء' : 'Create'}
                size="sm"
                icon={<Ionicons name="add" size={16} color="#FFFFFF" />}
                onPress={() => setCreateModalVisible(true)}
              />
            )}
          </View>
        </View>

        {/* Real-time indicator */}
        <View style={styles.realtimeBadge}>
          <View style={styles.realtimeDot} />
          <Text style={styles.realtimeText}>
            {isArabic ? 'محادثات ونقاشات مباشرة' : 'Live Chat & Discussions'}
          </Text>
        </View>

        {/* Circles List */}
        {loading && circles.length === 0 ? (
          <Text style={styles.loadingText}>
            {isArabic ? 'جاري تحميل دوائر الدعم...' : 'Loading safe circles...'}
          </Text>
        ) : circles.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Ionicons name="chatbubbles-outline" size={38} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>
              {isArabic ? 'لا توجد دوائر متاحة حالياً' : 'No Circles Available'}
            </Text>
            <Text style={styles.emptyDesc}>
              {isArabic
                ? 'ستظهر مجموعات الدعم هنا بمجرد نشرها من المختصين.'
                : 'Community groups will appear here once published by specialists.'}
            </Text>
          </Card>
        ) : (
          circles.map((c) => {
            const memberStatus = getMembershipStatus(c);
            const isMember = memberStatus === 'APPROVED' || memberStatus === true;
            const isPending = memberStatus === 'PENDING';
            const canManage = canManageCircle(c);

            return (
              <Card key={c.id} style={styles.circleCard}>
                <View style={styles.circleHeader}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.circleTitle}>{c.name}</Text>
                    {canManage && (
                      <View style={styles.adminTag}>
                        <Ionicons name="shield-checkmark" size={12} color={colors.primary} />
                        <Text style={styles.adminTagText}>
                          {isAdminRole ? 'Admin Control' : 'Circle Admin'}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.memberBadge}>
                    <Ionicons name="people-outline" size={13} color={colors.primary} />
                    <Text style={styles.memberText}>
                      {c._count?.members ?? c.members?.length ?? 1} {isArabic ? 'عضو' : 'members'}
                    </Text>
                  </View>
                </View>

                <Text style={styles.circleDesc}>{c.description}</Text>

                <View style={styles.circleFooter}>
                  {canManage ? (
                    <Button
                      title={isArabic ? 'إدارة' : 'Manage'}
                      variant="outline"
                      size="sm"
                      icon={<Ionicons name="people-outline" size={14} color={colors.primary} />}
                      onPress={() => handleManageCircle(c)}
                      style={{ flex: 1, paddingHorizontal: 10 }}
                      textStyle={{ fontSize: 12 }}
                    />
                  ) : isPending ? (
                    <View style={styles.pendingBadge}>
                      <Ionicons name="time-outline" size={14} color="#0F766E" />
                      <Text style={[styles.pendingText, { color: '#0F766E' }]}>
                        {isArabic ? 'في انتظار الموافقة' : 'Pending Approval'}
                      </Text>
                    </View>
                  ) : (
                    <Button
                      title={isMember ? (isArabic ? 'مغادرة الدائرة' : 'Leave Circle') : (isArabic ? 'انضمام للدائرة' : 'Join Circle')}
                      variant={isMember ? 'outline' : 'primary'}
                      size="sm"
                      onPress={() => handleToggleJoin(c)}
                      style={{ flex: 1 }}
                    />
                  )}

                  {isMember && (
                    <Button
                      title={isArabic ? 'فتح المحادثة' : 'Open Chat'}
                      size="sm"
                      variant="primary"
                      icon={
                        <Ionicons name="chatbubble-ellipses-outline" size={15} color="#FFFFFF" />
                      }
                      onPress={() => handleOpenChat(c)}
                      style={{ flex: 1 }}
                    />
                  )}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Create Circle Modal (Admin / Doctor) */}
      <Modal visible={createModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Establish Safe Circle</Text>
              <TouchableOpacity onPress={() => setCreateModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <InputField
              label="Circle Topic / Name *"
              value={circleName}
              onChangeText={setCircleName}
              placeholder="e.g. Anxiety & Mindfulness Circle"
            />

            <InputField
              label="Description / Purpose"
              value={circleDesc}
              onChangeText={setCircleDesc}
              placeholder="Describe the therapeutic focus and ground rules..."
              multiline
              numberOfLines={3}
            />

            <Button
              title="Create Circle"
              onPress={handleCreateCircle}
              loading={creatingCircle}
              size="lg"
              style={{ marginTop: 10 }}
            />
          </View>
        </View>
      </Modal>

      {/* Manage Members Modal (Admin & Doctor Circle Admins) */}
      <Modal visible={manageModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.manageModalContent}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.modalTitle} numberOfLines={1}>{managingCircle?.name}</Text>
                <Text style={styles.modalSub}>
                  {isAdminRole ? 'Circle Administration & Moderation' : 'Circle Members Management'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setManageModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Segmented Tabs: Active Members vs Join Requests */}
            <View style={styles.manageTabRow}>
              <TouchableOpacity
                style={[styles.manageTabBtn, manageTab === 'MEMBERS' && styles.manageTabBtnActive]}
                onPress={() => setManageTab('MEMBERS')}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.manageTabText,
                    manageTab === 'MEMBERS' && styles.manageTabTextActive,
                  ]}
                >
                  Active Members ({activeMembers.length})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.manageTabBtn, manageTab === 'REQUESTS' && styles.manageTabBtnActive]}
                onPress={() => setManageTab('REQUESTS')}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.manageTabText,
                    manageTab === 'REQUESTS' && styles.manageTabTextActive,
                  ]}
                >
                  Join Requests ({joinRequests.length})
                </Text>
              </TouchableOpacity>
            </View>

            {/* Tab 1: Active Members (Kick & Ban available) */}
            {manageTab === 'MEMBERS' && (
              <>
                {loadingActiveMembers ? (
                  <Text style={styles.loadingText}>Loading participants...</Text>
                ) : activeMembers.length === 0 ? (
                  <View style={styles.emptyRequests}>
                    <Ionicons name="people-outline" size={44} color={colors.textMuted} />
                    <Text style={styles.emptyRequestsTitle}>No Members Yet</Text>
                    <Text style={styles.emptyRequestsSub}>No participants in this circle.</Text>
                  </View>
                ) : (
                  <FlatList
                    data={activeMembers}
                    keyExtractor={(item) => String(item.id)}
                    showsVerticalScrollIndicator={false}
                    renderItem={({ item }) => {
                      const isBanned = item.status === 'BANNED';
                      const isProcessing = processingId === item.id;
                      const isSelf =
                        String(item.user_id) === String(user?.id) ||
                        String(item.user?.id) === String(user?.id);
                      const uName = item.user?.full_name || 'Participant';
                      const uEmail = item.user?.email || '';
                      const uRole = item.user?.role || item.role || 'MEMBER';
                      const canModerate = (isAdminRole || canManageCircle(managingCircle || {})) && !isSelf;

                      return (
                        <View style={styles.memberModerationItem}>
                          <View
                            style={[
                              styles.requestAvatarCircle,
                              isBanned && { backgroundColor: '#FEE2E2' },
                            ]}
                          >
                            <Text
                              style={[
                                styles.requestAvatarText,
                                isBanned && { color: '#991B1B' },
                              ]}
                            >
                              {uName.charAt(0).toUpperCase()}
                            </Text>
                          </View>
                          <View style={styles.requestInfo}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                              <Text style={styles.requestName} numberOfLines={1}>{uName}</Text>
                              {isSelf && <Text style={styles.selfTag}>(You)</Text>}
                              <View
                                style={[
                                  styles.statusTag,
                                  isBanned ? styles.statusTagBanned : styles.statusTagActive,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.statusTagText,
                                    isBanned ? styles.statusTextBanned : styles.statusTextActive,
                                  ]}
                                >
                                  {isBanned ? 'Banned' : 'Active'}
                                </Text>
                              </View>
                            </View>
                            <Text style={styles.requestEmail} numberOfLines={1}>{uEmail}</Text>
                            <Text style={{ fontSize: 11, color: colors.textMuted }}>Role: {uRole}</Text>
                          </View>

                          {canModerate && (
                            <View style={styles.moderationBtnRow}>
                              {isBanned ? (
                                <TouchableOpacity
                                  style={[styles.moderationActionBtn, styles.unbanActionBtn]}
                                  disabled={isProcessing}
                                  onPress={() => handleUnbanMember(item, managingCircle?.id)}
                                >
                                  <Ionicons name="checkmark-circle-outline" size={13} color="#FFFFFF" />
                                  <Text style={styles.moderationBtnText}>Unban</Text>
                                </TouchableOpacity>
                              ) : (
                                <>
                                  <TouchableOpacity
                                    style={[styles.moderationActionBtn, styles.kickActionBtn]}
                                    disabled={isProcessing}
                                    onPress={() => handleKickMember(item, managingCircle?.id)}
                                  >
                                    <Ionicons name="log-out-outline" size={13} color="#D97706" />
                                    <Text style={styles.kickActionText}>Kick</Text>
                                  </TouchableOpacity>
                                  <TouchableOpacity
                                    style={[styles.moderationActionBtn, styles.banActionBtn]}
                                    disabled={isProcessing}
                                    onPress={() => handleBanMember(item, managingCircle?.id)}
                                  >
                                    <Ionicons name="ban-outline" size={13} color="#FFFFFF" />
                                    <Text style={styles.moderationBtnText}>Ban</Text>
                                  </TouchableOpacity>
                                </>
                              )}
                            </View>
                          )}
                        </View>
                      );
                    }}
                  />
                )}
              </>
            )}

            {/* Tab 2: Join Requests */}
            {manageTab === 'REQUESTS' && (
              <>
                {loadingRequests ? (
                  <Text style={styles.loadingText}>Loading requests...</Text>
                ) : joinRequests.length === 0 ? (
                  <View style={styles.emptyRequests}>
                    <Ionicons name="checkmark-done-circle-outline" size={48} color={colors.success} />
                    <Text style={styles.emptyRequestsTitle}>No Pending Requests</Text>
                    <Text style={styles.emptyRequestsSub}>All join requests for this circle have been processed.</Text>
                  </View>
                ) : (
                  <FlatList
                    data={joinRequests}
                    keyExtractor={(item) => String(item.id)}
                    renderItem={({ item }) => (
                      <View style={styles.requestItem}>
                        <View style={styles.requestAvatarCircle}>
                          <Text style={styles.requestAvatarText}>
                            {item.user?.full_name ? item.user.full_name.charAt(0).toUpperCase() : 'M'}
                          </Text>
                        </View>
                        <View style={styles.requestInfo}>
                          <Text style={styles.requestName}>{item.user?.full_name || 'Applicant'}</Text>
                          <Text style={styles.requestEmail}>{item.user?.email || 'Pending approval'}</Text>
                        </View>
                        <View style={styles.requestActions}>
                          <TouchableOpacity
                            style={[styles.actionBtn, styles.approveBtn]}
                            disabled={processingId === item.id}
                            onPress={() => handleApprove(item.id)}
                          >
                            <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.actionBtn, styles.rejectBtn]}
                            disabled={processingId === item.id}
                            onPress={() => handleReject(item.id)}
                          >
                            <Ionicons name="close" size={18} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  />
                )}
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Real-Time Group Chat Modal */}
      <Modal visible={chatVisible} animationType="slide">
        <KeyboardAvoidingView
          style={styles.chatContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={0}
        >
          <View style={styles.chatHeader}>
            <TouchableOpacity onPress={handleCloseChat} style={styles.chatBackBtn}>
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
            <View style={styles.chatHeaderTexts}>
              <Text style={styles.chatTitle} numberOfLines={1}>{activeCircle?.name}</Text>
              <View style={styles.chatLiveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.chatSubtitle}>Live · Confidential</Text>
              </View>
            </View>

            {/* Group Video Meeting Button (Agora) */}
            <TouchableOpacity
              style={[styles.chatMembersBtn, { backgroundColor: colors.primary, borderColor: colors.primary, marginRight: 6 }]}
              onPress={() => setMeetingVisible(true)}
              activeOpacity={0.75}
            >
              <Ionicons name="videocam-outline" size={17} color="#FFFFFF" />
              <Text style={[styles.chatMembersBtnText, { color: '#FFFFFF' }]}>
                {isArabic ? 'اجتماع' : 'Meet'}
              </Text>
            </TouchableOpacity>

            {/* View Chat Members & Moderation Button */}
            <TouchableOpacity
              style={styles.chatMembersBtn}
              onPress={() => handleOpenChatMembers(activeCircle)}
              activeOpacity={0.7}
            >
              <Ionicons name="people-outline" size={18} color={colors.primary} />
              <Text style={styles.chatMembersBtnText}>{isArabic ? 'الأعضاء' : 'Members'}</Text>
            </TouchableOpacity>
          </View>

          <CircleMeetingModal
            visible={meetingVisible}
            circle={activeCircle}
            onClose={() => setMeetingVisible(false)}
          />

          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item, idx) => (item.id ? String(item.id) : `msg-${idx}`)}
            contentContainerStyle={styles.messagesList}
            onContentSizeChange={() =>
              flatListRef.current?.scrollToEnd({ animated: false })
            }
            renderItem={({ item }) => {
              const mine = isMyMessage(item);
              const isOptimistic = String(item.id).startsWith('tmp-');
              return (
                <View
                  style={[
                    styles.msgWrapper,
                    mine ? styles.msgWrapperRight : styles.msgWrapperLeft,
                  ]}
                >
                  {!mine && (
                    <Text style={styles.msgSender}>
                      {item.sender?.full_name || 'Member'}
                    </Text>
                  )}
                  <View style={[styles.msgBubble, mine ? styles.msgBubbleMine : styles.msgBubbleOther]}>
                    <Text style={[styles.msgContent, mine && styles.msgContentMine]}>
                      {item.content}
                    </Text>
                  </View>
                  {mine && isOptimistic && (
                    <Text style={styles.msgSending}>Sending...</Text>
                  )}
                </View>
              );
            }}
          />

          <View style={styles.chatInputRow}>
            <InputField
              value={newMessage}
              onChangeText={setNewMessage}
              placeholder="Share supportive thoughts..."
              style={styles.chatInput}
              returnKeyType="send"
              onSubmitEditing={handleSendMessage}
            />
            <TouchableOpacity
              style={[styles.sendBtn, sending && styles.sendBtnDisabled]}
              onPress={handleSendMessage}
              disabled={sending}
            >
              <Ionicons name="send" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Real-Time Chat Members & Moderation Modal */}
      <Modal visible={chatMembersModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.manageModalContent}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.modalTitle} numberOfLines={1}>{activeCircle?.name}</Text>
                <Text style={styles.modalSub}>
                  Live Chat Members ({chatMembers.length}) {isAdminRole ? '· Admin Moderation' : ''}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setChatMembersModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {loadingChatMembers ? (
              <Text style={styles.loadingText}>Loading chat members...</Text>
            ) : chatMembers.length === 0 ? (
              <View style={styles.emptyRequests}>
                <Ionicons name="people-outline" size={44} color={colors.textMuted} />
                <Text style={styles.emptyRequestsTitle}>No Other Members</Text>
                <Text style={styles.emptyRequestsSub}>You are currently the only member in this chat.</Text>
              </View>
            ) : (
              <FlatList
                data={chatMembers}
                keyExtractor={(item) => String(item.id)}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const isBanned = item.status === 'BANNED';
                  const isProcessing = processingId === item.id;
                  const isSelf =
                    String(item.user_id) === String(user?.id) ||
                    String(item.user?.id) === String(user?.id);
                  const uName = item.user?.full_name || 'Participant';
                  const uEmail = item.user?.email || '';
                  const uRole = item.user?.role || item.role || 'MEMBER';
                  const canModerate = (isAdminRole || canManageCircle(activeCircle || {})) && !isSelf;

                  return (
                    <View style={styles.memberModerationItem}>
                      <View
                        style={[
                          styles.requestAvatarCircle,
                          isBanned && { backgroundColor: '#FEE2E2' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.requestAvatarText,
                            isBanned && { color: '#991B1B' },
                          ]}
                        >
                          {uName.charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.requestInfo}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={styles.requestName} numberOfLines={1}>{uName}</Text>
                          {isSelf && <Text style={styles.selfTag}>(You)</Text>}
                          <View
                            style={[
                              styles.statusTag,
                              isBanned ? styles.statusTagBanned : styles.statusTagActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusTagText,
                                isBanned ? styles.statusTextBanned : styles.statusTextActive,
                              ]}
                            >
                              {isBanned ? 'Banned' : 'Active'}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.requestEmail} numberOfLines={1}>{uEmail}</Text>
                        <Text style={{ fontSize: 11, color: colors.textMuted }}>Role: {uRole}</Text>
                      </View>

                      {canModerate && (
                        <View style={styles.moderationBtnRow}>
                          {isBanned ? (
                            <TouchableOpacity
                              style={[styles.moderationActionBtn, styles.unbanActionBtn]}
                              disabled={isProcessing}
                              onPress={() => handleUnbanMember(item, activeCircle?.id)}
                            >
                              <Ionicons name="checkmark-circle-outline" size={13} color="#FFFFFF" />
                              <Text style={styles.moderationBtnText}>Unban</Text>
                            </TouchableOpacity>
                          ) : (
                            <>
                              <TouchableOpacity
                                style={[styles.moderationActionBtn, styles.kickActionBtn]}
                                disabled={isProcessing}
                                onPress={() => handleKickMember(item, activeCircle?.id)}
                              >
                                <Ionicons name="log-out-outline" size={13} color="#D97706" />
                                <Text style={styles.kickActionText}>Kick</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[styles.moderationActionBtn, styles.banActionBtn]}
                                disabled={isProcessing}
                                onPress={() => handleBanMember(item, activeCircle?.id)}
                              >
                                <Ionicons name="ban-outline" size={13} color="#FFFFFF" />
                                <Text style={styles.moderationBtnText}>Ban</Text>
                              </TouchableOpacity>
                            </>
                          )}
                        </View>
                      )}
                    </View>
                  );
                }}
              />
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
  backBtn: {
    alignSelf: 'flex-start',
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  realtimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  realtimeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.emerald,
  },
  realtimeText: {
    fontSize: 11,
    color: '#065F46',
    fontWeight: '700',
  },
  loadingText: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: 30,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 30,
    borderRadius: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginTop: 12,
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  circleCard: {
    marginBottom: 16,
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  circleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  circleTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  adminTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  adminTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceElevated,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  memberText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  circleDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: 14,
  },
  circleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF3C7',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    flex: 1,
    justifyContent: 'center',
  },
  pendingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D97706',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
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
  modalSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  manageModalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
    minHeight: 320,
  },
  emptyRequests: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
  },
  emptyRequestsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 10,
  },
  emptyRequestsSub: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  requestItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    gap: 12,
  },
  requestAvatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestAvatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  requestInfo: {
    flex: 1,
  },
  requestName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  requestEmail: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  requestActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveBtn: {
    backgroundColor: colors.success,
  },
  rejectBtn: {
    backgroundColor: colors.danger,
  },
  chatContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: Platform.OS === 'ios' ? 56 : 44,
    paddingBottom: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  chatBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatHeaderTexts: {
    flex: 1,
  },
  chatTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  chatLiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.emerald,
  },
  chatSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  messagesList: {
    padding: 16,
    paddingBottom: 24,
  },
  msgWrapper: {
    marginBottom: 12,
    maxWidth: '80%',
  },
  msgWrapperLeft: {
    alignSelf: 'flex-start',
  },
  msgWrapperRight: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  msgSender: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: 3,
    marginLeft: 4,
  },
  msgBubble: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  msgBubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  msgBubbleOther: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  msgContent: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  msgContentMine: {
    color: '#FFFFFF',
  },
  msgSending: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
    fontStyle: 'italic',
  },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
  },
  chatInput: {
    flex: 1,
    marginBottom: 0,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
  chatMembersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primaryMuted,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chatMembersBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  manageTabRow: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: '#EEF4F2',
    padding: 4,
    borderRadius: 14,
    marginBottom: 14,
  },
  manageTabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manageTabBtnActive: {
    backgroundColor: colors.primary,
  },
  manageTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  manageTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  memberModerationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  selfTag: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  statusTag: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  statusTagActive: {
    backgroundColor: '#DCFCE7',
  },
  statusTagBanned: {
    backgroundColor: '#FEE2E2',
  },
  statusTagText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  statusTextActive: {
    color: '#166534',
  },
  statusTextBanned: {
    color: '#991B1B',
  },
  moderationBtnRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  moderationActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  kickActionBtn: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  kickActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
  },
  banActionBtn: {
    backgroundColor: '#DC2626',
  },
  unbanActionBtn: {
    backgroundColor: colors.primary,
  },
  moderationBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
