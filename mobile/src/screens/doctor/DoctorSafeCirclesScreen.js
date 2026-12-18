import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  FlatList,
  Alert,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { InputField } from '../../components/common/InputField';
import { communityService } from '../../services/communityService';
import { socketService } from '../../services/socketService';
import { useAuth } from '../../context/AuthContext';

export const DoctorSafeCirclesScreen = ({ onBack }) => {
  const { user } = useAuth();
  const [circles, setCircles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Create circle modal
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [circleName, setCircleName] = useState('');
  const [circleDesc, setCircleDesc] = useState('');
  const [creatingCircle, setCreatingCircle] = useState(false);

  // Manage members modal
  const [managingCircle, setManagingCircle] = useState(null);
  const [manageModalVisible, setManageModalVisible] = useState(false);
  const [joinRequests, setJoinRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  // Real-time Chat modal state
  const [chatVisible, setChatVisible] = useState(false);
  const [activeCircle, setActiveCircle] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const flatListRef = useRef(null);
  const activeCircleIdRef = useRef(null);
  const unsubscribeRef = useRef(null);

  const loadCircles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await communityService.getCircles();
      // Show ALL circles; doctor will manage their own circles and can view/chat across all
      setCircles(data || []);
    } catch (e) {
      console.warn('Failed to load circles:', e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCircles();
  }, [loadCircles]);

  // Clean up socket listeners on unmount
  useEffect(() => {
    return () => {
      if (unsubscribeRef.current) unsubscribeRef.current();
      if (activeCircleIdRef.current) {
        socketService.leaveCircleRoom(activeCircleIdRef.current);
      }
    };
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCircles();
    setRefreshing(false);
  };

  const handleCreateCircle = async () => {
    if (!circleName.trim() || circleName.trim().length < 3) {
      Alert.alert('Validation', 'Circle name must be at least 3 characters.');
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
      Alert.alert('Success', 'Safe circle created successfully.');
      loadCircles();
    } catch (err) {
      Alert.alert('Error', err.message || 'Unable to create circle.');
    } finally {
      setCreatingCircle(false);
    }
  };

  const canManageCircle = (circle) => {
    const isCreator = circle.created_by_user_id === user?.id;
    const isCircleAdmin = circle.my_membership?.role === 'ADMIN';
    return isCreator || isCircleAdmin;
  };

  const isMemberOfCircle = (circle) => {
    if (canManageCircle(circle)) return true;
    return circle.my_membership?.status === 'APPROVED';
  };

  const isPendingApproval = (circle) => {
    return circle.my_membership?.status === 'PENDING';
  };

  const handleToggleJoin = async (circle) => {
    try {
      if (isMemberOfCircle(circle)) {
        await communityService.leaveCircle(circle.id);
      } else {
        await communityService.joinCircle(circle.id);
        Alert.alert('Request Sent', 'Your join request has been sent for this safe circle.');
      }
      loadCircles();
    } catch (e) {
      Alert.alert('Notice', e.message || 'Unable to update circle status.');
    }
  };

  const handleManageCircle = async (circle) => {
    setManagingCircle(circle);
    setManageModalVisible(true);
    setLoadingRequests(true);
    try {
      const requests = await communityService.getJoinRequests(circle.id);
      setJoinRequests(requests || []);
    } catch (e) {
      console.warn('Failed to fetch join requests:', e.message);
      setJoinRequests([]);
    } finally {
      setLoadingRequests(false);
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

  // --- Real-time Chat Functions ---
  const handleOpenChat = async (circle) => {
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
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 120);
    } catch (e) {
      setMessages([]);
    }

    // Connect socket and listen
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
          setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 60);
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
      sender: { full_name: user?.full_name || 'Dr. ' + (user?.full_name || 'Specialist'), id: user?.id },
      isMine: true,
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setNewMessage('');
    setSending(true);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 50);

    try {
      const realMsg = await communityService.sendMessage(activeCircle.id, content);
      // Immediately replace optimistic message with real message from server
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
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
    >
      {/* Header */}
      <View style={styles.header}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
        )}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Safe Circles</Text>
            <Text style={styles.subtitle}>
              Supervise discussions, manage member requests, and join live therapeutic chats
            </Text>
          </View>
          <Button
            title="Create"
            size="sm"
            icon={<Ionicons name="add" size={16} color="#FFFFFF" />}
            onPress={() => setCreateModalVisible(true)}
          />
        </View>
      </View>

      {/* Circles List */}
      {loading && circles.length === 0 ? (
        <Text style={styles.loadingText}>Loading safe circles...</Text>
      ) : circles.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Ionicons name="people-outline" size={40} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>No Circles Created Yet</Text>
          <Text style={styles.emptyDesc}>
            Create your first safe circle to provide supervised group therapy and community support.
          </Text>
          <Button
            title="Create First Circle"
            size="sm"
            style={{ marginTop: 14 }}
            onPress={() => setCreateModalVisible(true)}
          />
        </Card>
      ) : (
        circles.map((c) => {
          const canManage = canManageCircle(c);
          const isMember = isMemberOfCircle(c);
          const isPending = isPendingApproval(c);

          return (
            <Card key={c.id} style={styles.circleCard}>
              <View style={styles.circleHeader}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.circleTitle}>{c.name}</Text>
                  {canManage && (
                    <View style={styles.adminTag}>
                      <Ionicons name="shield-checkmark" size={12} color={colors.primary} />
                      <Text style={styles.adminTagText}>You are Circle Admin</Text>
                    </View>
                  )}
                </View>

                <View style={styles.memberBadge}>
                  <Ionicons name="people-outline" size={13} color={colors.primary} />
                  <Text style={styles.memberCount}>{c._count?.members ?? c.members?.length ?? 1} members</Text>
                </View>
              </View>

              {c.description ? (
                <Text style={styles.circleDesc}>{c.description}</Text>
              ) : null}

              <View style={styles.circleFooter}>
                {canManage ? (
                  <Button
                    title="Requests"
                    size="sm"
                    variant="outline"
                    icon={<Ionicons name="people-outline" size={14} color={colors.primary} />}
                    onPress={() => handleManageCircle(c)}
                    style={{ flex: 1, paddingHorizontal: 10 }}
                    textStyle={{ fontSize: 12 }}
                  />
                ) : isPending ? (
                  <View style={styles.pendingBadge}>
                    <Ionicons name="time-outline" size={14} color="#D97706" />
                    <Text style={styles.pendingText}>Pending Approval</Text>
                  </View>
                ) : (
                  <Button
                    title={isMember ? 'Leave Circle' : 'Join Circle'}
                    variant={isMember ? 'outline' : 'primary'}
                    size="sm"
                    onPress={() => handleToggleJoin(c)}
                    style={{ flex: 1 }}
                  />
                )}

                {isMember && (
                  <Button
                    title="Open Chat"
                    size="sm"
                    variant="primary"
                    icon={<Ionicons name="chatbubble-ellipses-outline" size={15} color="#FFFFFF" />}
                    onPress={() => handleOpenChat(c)}
                    style={{ flex: 1 }}
                  />
                )}
              </View>
            </Card>
          );
        })
      )}

      {/* Create Circle Modal */}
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
              placeholder="e.g. Cognitive Mindfulness Support"
            />

            <InputField
              label="Description"
              value={circleDesc}
              onChangeText={setCircleDesc}
              placeholder="Describe circle purpose and participation guidelines..."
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

      {/* Manage Members Modal */}
      <Modal visible={manageModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.manageModalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{managingCircle?.name}</Text>
                <Text style={styles.modalSub}>Pending Member Join Requests</Text>
              </View>
              <TouchableOpacity onPress={() => setManageModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {loadingRequests ? (
              <Text style={styles.loadingText}>Loading requests...</Text>
            ) : joinRequests.length === 0 ? (
              <View style={styles.emptyRequests}>
                <Ionicons name="checkmark-done-circle-outline" size={48} color={colors.success} />
                <Text style={styles.emptyRequestsTitle}>No Pending Requests</Text>
                <Text style={styles.emptyRequestsSub}>All patient join requests for this circle have been handled.</Text>
              </View>
            ) : (
              <FlatList
                data={joinRequests}
                keyExtractor={(item) => String(item.id)}
                renderItem={({ item }) => (
                  <View style={styles.requestItem}>
                    <View style={styles.requestAvatarCircle}>
                      <Text style={styles.requestAvatarText}>
                        {item.user?.full_name ? item.user.full_name.charAt(0).toUpperCase() : 'P'}
                      </Text>
                    </View>
                    <View style={styles.requestInfo}>
                      <Text style={styles.requestName}>{item.user?.full_name || 'Patient'}</Text>
                      <Text style={styles.requestEmail}>{item.user?.email || 'Requesting membership'}</Text>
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
          </View>
        </View>
      </Modal>

      {/* Real-time Group Chat Modal */}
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
              <Text style={styles.chatTitle}>{activeCircle?.name}</Text>
              <View style={styles.chatLiveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.chatSubtitle}>Live Specialist Moderation</Text>
              </View>
            </View>
          </View>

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
              placeholder="Share clinical advice or feedback..."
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
  loadingText: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginTop: 30,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 30,
    borderRadius: 20,
    marginTop: 20,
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
  memberCount: {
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
  // Real-time Chat Styles
  chatContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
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
});
