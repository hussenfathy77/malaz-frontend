import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Platform,
  PermissionsAndroid,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { communityService } from '../../services/communityService';
import {
  createAgoraRtcEngine,
  RtcSurfaceView,
  ChannelProfileType,
  ClientRoleType,
  RenderModeType,
} from '../common/NativeAgora';
import { useLanguage } from '../../context/LanguageContext';

export const CircleMeetingModal = ({ visible, circle, onClose }) => {
  const { isArabic } = useLanguage();
  const engineRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [joined, setJoined] = useState(false);
  const [remoteUids, setRemoteUids] = useState([]);
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);

  const cleanupAgora = () => {
    try {
      if (engineRef.current) {
        engineRef.current.leaveChannel();
        engineRef.current.release();
        engineRef.current = null;
      }
    } catch (_) {}
    setJoined(false);
    setRemoteUids([]);
    setMicMuted(false);
    setCamOff(false);
  };

  useEffect(() => {
    if (!visible || !circle?.id) {
      cleanupAgora();
      return;
    }

    let isMounted = true;

    const startGroupMeeting = async () => {
      setLoading(true);
      setErrorMsg('');

      if (!createAgoraRtcEngine) {
        setErrorMsg(
          isArabic
            ? 'اجتماعات الفيديو الجماعية تحتاج نسخة التطبيق الكاملة (Dev Build) المدمج بها Agora.'
            : 'Group video meetings require the native Dev Build with Agora linked.'
        );
        setLoading(false);
        return;
      }

      try {
        if (Platform.OS === 'android') {
          await PermissionsAndroid.requestMultiple([
            PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
            PermissionsAndroid.PERMISSIONS.CAMERA,
          ]);
        }

        const meeting = await communityService.getCircleMeetingToken(circle.id);
        if (!isMounted) return;

        const engine = createAgoraRtcEngine();
        engineRef.current = engine;

        engine.initialize({
          appId: meeting.appId,
          channelProfile: ChannelProfileType.ChannelProfileCommunication ?? 0,
        });

        engine.registerEventHandler({
          onJoinChannelSuccess: () => {
            if (isMounted) {
              setJoined(true);
              setLoading(false);
            }
          },
          onUserJoined: (_connection, remoteUid) => {
            if (isMounted) {
              setRemoteUids((prev) => (prev.includes(remoteUid) ? prev : [...prev, remoteUid]));
            }
          },
          onUserOffline: (_connection, remoteUid) => {
            if (isMounted) {
              setRemoteUids((prev) => prev.filter((id) => id !== remoteUid));
            }
          },
          onError: (_err, msg) => {
            console.warn('[CircleMeeting] Agora error:', msg);
          },
        });

        engine.enableVideo();
        engine.startPreview();
        engine.joinChannel(meeting.token, meeting.channelName, meeting.uid, {
          clientRoleType: ClientRoleType.ClientRoleBroadcaster ?? 1,
        });
      } catch (err) {
        if (isMounted) {
          setErrorMsg(err.message || (isArabic ? 'تعذر الانضمام للاجتماع الجماعي.' : 'Could not join group meeting.'));
          setLoading(false);
        }
      }
    };

    startGroupMeeting();

    return () => {
      isMounted = false;
      cleanupAgora();
    };
  }, [visible, circle?.id]);

  const toggleMic = () => {
    const next = !micMuted;
    setMicMuted(next);
    try {
      engineRef.current?.muteLocalAudioStream(next);
    } catch (_) {}
  };

  const toggleCam = () => {
    const next = !camOff;
    setCamOff(next);
    try {
      engineRef.current?.muteLocalVideoStream(next);
    } catch (_) {}
  };

  const switchCamera = () => {
    try {
      engineRef.current?.switchCamera();
    } catch (_) {}
  };

  const handleLeave = () => {
    cleanupAgora();
    onClose && onClose();
  };

  return (
    <Modal visible={!!visible} animationType="slide" onRequestClose={handleLeave}>
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={1}>
              {circle?.name || (isArabic ? 'اجتماع الدائرة' : 'Circle Group Meeting')}
            </Text>
            <Text style={styles.subtitle}>
              {isArabic
                ? `المشاركون الآن: ${remoteUids.length + (joined ? 1 : 0)}`
                : `Participants online: ${remoteUids.length + (joined ? 1 : 0)}`}
            </Text>
          </View>
          <TouchableOpacity style={styles.closeTopBtn} onPress={handleLeave}>
            <Ionicons name="close" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Video Grid Area */}
        <View style={styles.body}>
          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color="#A7F3D0" />
              <Text style={styles.statusText}>
                {isArabic ? 'جاري الانضمام للاجتماع الجماعي...' : 'Joining group meeting...'}
              </Text>
            </View>
          ) : errorMsg ? (
            <View style={styles.centerBox}>
              <Ionicons name="videocam-off-outline" size={44} color="#A7F3D0" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.grid}>
              {/* Local User Video Tile */}
              <View style={styles.videoTile}>
                {!camOff && RtcSurfaceView ? (
                  <RtcSurfaceView
                    style={styles.videoSurface}
                    canvas={{ uid: 0, renderMode: RenderModeType.RenderModeHidden ?? 1 }}
                  />
                ) : (
                  <View style={styles.camOffPlaceholder}>
                    <Ionicons name="person" size={38} color="#A7F3D0" />
                  </View>
                )}
                <View style={styles.nameTag}>
                  <Text style={styles.nameTagText}>{isArabic ? 'أنت' : 'You'}</Text>
                </View>
              </View>

              {/* Multiple Remote Participants Tiles */}
              {remoteUids.map((uid) => (
                <View key={uid} style={styles.videoTile}>
                  {RtcSurfaceView ? (
                    <RtcSurfaceView
                      style={styles.videoSurface}
                      canvas={{ uid, renderMode: RenderModeType.RenderModeHidden ?? 1 }}
                    />
                  ) : (
                    <View style={styles.camOffPlaceholder}>
                      <Ionicons name="person" size={38} color="#A7F3D0" />
                    </View>
                  )}
                  <View style={styles.nameTag}>
                    <Text style={styles.nameTagText}>
                      {isArabic ? `مشارك #${String(uid).slice(-3)}` : `Member #${String(uid).slice(-3)}`}
                    </Text>
                  </View>
                </View>
              ))}

              {remoteUids.length === 0 && (
                <View style={styles.waitingCard}>
                  <Ionicons name="people-outline" size={28} color="#A7F3D0" />
                  <Text style={styles.waitingText}>
                    {isArabic
                      ? 'في انتظار انضمام باقي أعضاء الدائرة للاجتماع...'
                      : 'Waiting for other circle members to join the meeting...'}
                  </Text>
                </View>
              )}
            </ScrollView>
          )}
        </View>

        {/* Bottom Controls */}
        <View style={styles.controlsBar}>
          <TouchableOpacity
            style={[styles.ctrlBtn, micMuted && styles.ctrlBtnMuted]}
            onPress={toggleMic}
          >
            <Ionicons name={micMuted ? 'mic-off' : 'mic'} size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.ctrlBtn, camOff && styles.ctrlBtnMuted]}
            onPress={toggleCam}
          >
            <Ionicons name={camOff ? 'videocam-off' : 'videocam'} size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.ctrlBtn} onPress={switchCamera}>
            <Ionicons name="camera-reverse-outline" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.leaveBtn} onPress={handleLeave}>
            <Ionicons name="call" size={22} color="#FFFFFF" style={{ transform: [{ rotate: '135deg' }] }} />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B2925',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: 18,
    backgroundColor: '#0F3D35',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(167, 243, 208, 0.2)',
    gap: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 12,
    color: '#A7F3D0',
    marginTop: 2,
  },
  closeTopBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    padding: 12,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  statusText: {
    color: '#D1FAE5',
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    color: '#ECFDF5',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingBottom: 20,
  },
  videoTile: {
    width: '48%',
    aspectRatio: 0.78,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#134E4A',
    borderWidth: 1.5,
    borderColor: '#2DD4BF44',
  },
  videoSurface: {
    width: '100%',
    height: '100%',
  },
  camOffPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#115E59',
  },
  nameTag: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  nameTagText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  waitingCard: {
    width: '100%',
    padding: 20,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  waitingText: {
    color: '#D1FAE5',
    fontSize: 13,
    textAlign: 'center',
  },
  controlsBar: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingVertical: 18,
    paddingBottom: 30,
    backgroundColor: '#0F3D35',
    borderTopWidth: 1,
    borderTopColor: 'rgba(167, 243, 208, 0.2)',
  },
  ctrlBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlBtnMuted: {
    backgroundColor: '#475569',
  },
  leaveBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
