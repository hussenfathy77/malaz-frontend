import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const formatDuration = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export const VideoCallUI = ({
  RtcSurfaceView,
  RenderModeType,
  isJoined,
  remoteUid,
  isMicMuted,
  isCameraMuted,
  isConnecting,
  errorMessage,
  participantName = 'Participant',
  participantSubtitle = 'Malaz Telehealth Session',
  sessionDurationSeconds = 0,
  onToggleMic,
  onToggleCamera,
  onSwitchCamera,
  onEndCall,
  onRetry,
}) => {
  const hasRemoteVideo = Boolean(remoteUid && remoteUid !== 0 && RtcSurfaceView);
  const hasLocalPreview = Boolean(!isCameraMuted && RtcSurfaceView && (isJoined || !isConnecting));
  const participantInitial = participantName
    ? participantName.trim().charAt(0).toUpperCase()
    : 'M';

  return (
    <View style={styles.root}>
      {/* Full-Screen Remote Stream or Serene Emerald Waiting Backdrop */}
      {hasRemoteVideo ? (
        <RtcSurfaceView
          canvas={{
            uid: remoteUid,
            renderMode: RenderModeType?.RenderModeHidden ?? 1,
          }}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View style={styles.emeraldBackdrop}>
          {/* Ambient Emerald Glass Orbs */}
          <View style={styles.orbTopLeft} />
          <View style={styles.orbBottomRight} />

          {/* Centered Glassmorphic Waiting / Status Card */}
          <View style={styles.glassWaitingCard}>
            <View style={styles.avatarRing}>
              <View style={styles.avatarCore}>
                {isConnecting ? (
                  <ActivityIndicator size="large" color="#FFFFFF" />
                ) : (
                  <Text style={styles.avatarInitial}>{participantInitial}</Text>
                )}
              </View>
            </View>

            <Text style={styles.waitingName} numberOfLines={1}>
              {participantName}
            </Text>
            <Text style={styles.waitingRole} numberOfLines={1}>
              {participantSubtitle}
            </Text>

            {errorMessage ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={18} color="#FECACA" />
                <Text style={styles.errorText}>{errorMessage}</Text>
                {onRetry && (
                  <TouchableOpacity
                    style={styles.retryBtn}
                    onPress={onRetry}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="refresh" size={15} color="#FFFFFF" />
                    <Text style={styles.retryText}>Try Again</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <View style={styles.waitingStatusPill}>
                <View style={styles.pulseDot} />
                <Text style={styles.waitingStatusText}>
                  {isConnecting
                    ? 'Connecting to encrypted room...'
                    : 'Waiting for participant to join...'}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Top Glassmorphic Header & Floating PiP Local Stream */}
      <View style={styles.topOverlay} pointerEvents="box-none">
        {/* Top-Left Session Status Pill */}
        <View style={styles.topStatusPill}>
          <View style={styles.statusHeaderRow}>
            <View
              style={[
                styles.liveDot,
                { backgroundColor: hasRemoteVideo ? '#10B981' : '#F59E0B' },
              ]}
            />
            <Text style={styles.topParticipantName} numberOfLines={1}>
              {participantName}
            </Text>
          </View>
          <View style={styles.statusSubRow}>
            <Ionicons name="shield-checkmark-outline" size={12} color="#A7F3D0" />
            <Text style={styles.topTimerText}>
              {isJoined ? formatDuration(sessionDurationSeconds) : 'Securing...'}
            </Text>
          </View>
        </View>

        {/* Top-Right PiP Local Stream Card */}
        <View style={styles.pipContainer}>
          {hasLocalPreview ? (
            <RtcSurfaceView
              canvas={{
                uid: 0,
                renderMode: RenderModeType?.RenderModeHidden ?? 1,
              }}
              zOrderMediaOverlay={true}
              style={styles.pipVideo}
            />
          ) : (
            <View style={styles.pipFallback}>
              <Ionicons
                name={isCameraMuted ? 'videocam-off-outline' : 'person-outline'}
                size={26}
                color="#A7F3D0"
              />
              <Text style={styles.pipFallbackText}>
                {isCameraMuted ? 'Camera Off' : 'Preview'}
              </Text>
            </View>
          )}
          <View style={styles.pipBadge}>
            <Text style={styles.pipBadgeText}>You</Text>
          </View>
        </View>
      </View>

      {/* Bottom Floating Glassmorphic Control Bar */}
      <View style={styles.bottomControlsWrap} pointerEvents="box-none">
        <View style={styles.glassControlBar}>
          {/* Mic Toggle */}
          <TouchableOpacity
            style={[styles.controlBtn, isMicMuted && styles.controlBtnMuted]}
            onPress={onToggleMic}
            activeOpacity={0.8}
            accessibilityLabel={isMicMuted ? 'Unmute microphone' : 'Mute microphone'}
          >
            <Ionicons
              name={isMicMuted ? 'mic-off' : 'mic'}
              size={22}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          {/* Camera Toggle */}
          <TouchableOpacity
            style={[styles.controlBtn, isCameraMuted && styles.controlBtnMuted]}
            onPress={onToggleCamera}
            activeOpacity={0.8}
            accessibilityLabel={isCameraMuted ? 'Turn camera on' : 'Turn camera off'}
          >
            <Ionicons
              name={isCameraMuted ? 'videocam-off' : 'videocam'}
              size={22}
              color="#FFFFFF"
            />
          </TouchableOpacity>

          {/* Flip Camera */}
          <TouchableOpacity
            style={styles.controlBtn}
            onPress={onSwitchCamera}
            activeOpacity={0.8}
            accessibilityLabel="Switch camera"
          >
            <Ionicons name="camera-reverse-outline" size={22} color="#FFFFFF" />
          </TouchableOpacity>

          {/* End Call */}
          <TouchableOpacity
            style={styles.endCallBtn}
            onPress={onEndCall}
            activeOpacity={0.85}
            accessibilityLabel="End call"
          >
            <Ionicons
              name="call"
              size={24}
              color="#FFFFFF"
              style={{ transform: [{ rotate: '135deg' }] }}
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const EMERALD = '#1C675E';

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B2925',
  },
  emeraldBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0E342F',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    overflow: 'hidden',
  },
  orbTopLeft: {
    position: 'absolute',
    top: -80,
    left: -60,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(28, 103, 94, 0.55)',
  },
  orbBottomRight: {
    position: 'absolute',
    bottom: -90,
    right: -50,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(38, 129, 118, 0.35)',
  },
  glassWaitingCard: {
    width: '100%',
    maxWidth: 340,
    paddingVertical: 30,
    paddingHorizontal: 24,
    borderRadius: 28,
    backgroundColor: 'rgba(28, 103, 94, 0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 10,
  },
  avatarRing: {
    width: 94,
    height: 94,
    borderRadius: 47,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(167, 243, 208, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarCore: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: EMERALD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  waitingName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 4,
  },
  waitingRole: {
    fontSize: 13,
    color: 'rgba(234, 244, 242, 0.78)',
    textAlign: 'center',
    marginBottom: 18,
  },
  waitingStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(11, 41, 37, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#34D399',
  },
  waitingStatusText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#EAF4F2',
  },
  errorBox: {
    width: '100%',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(254, 202, 202, 0.35)',
    gap: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#FEE2E2',
    textAlign: 'center',
    lineHeight: 18,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: EMERALD,
    marginTop: 4,
  },
  retryText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  topOverlay: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  topStatusPill: {
    maxWidth: '58%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: 'rgba(18, 42, 38, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  statusHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  topParticipantName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    flexShrink: 1,
  },
  statusSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  topTimerText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#D1FAE5',
    fontVariant: ['tabular-nums'],
  },
  pipContainer: {
    width: 112,
    height: 158,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: 'rgba(28, 103, 94, 0.78)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.32)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    elevation: 8,
  },
  pipVideo: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  pipFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#134E48',
    gap: 6,
  },
  pipFallbackText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#D1FAE5',
  },
  pipBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: 'rgba(11, 41, 37, 0.72)',
  },
  pipBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bottomControlsWrap: {
    position: 'absolute',
    bottom: 28,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  glassControlBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 34,
    backgroundColor: 'rgba(28, 103, 94, 0.56)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
  },
  controlBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlBtnMuted: {
    backgroundColor: 'rgba(245, 158, 11, 0.38)',
    borderColor: 'rgba(253, 230, 138, 0.55)',
  },
  endCallBtn: {
    width: 58,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
});
