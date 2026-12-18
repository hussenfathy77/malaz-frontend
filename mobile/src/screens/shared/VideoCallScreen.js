import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Platform, PermissionsAndroid } from 'react-native';
import {
  createAgoraRtcEngine,
  RtcSurfaceView,
  ChannelProfileType,
  ClientRoleType,
  RenderModeType,
} from '../../components/common/NativeAgora';
import { VideoCallUI } from '../../components/video/VideoCallUI';
import { appointmentService } from '../../services/appointmentService';
import { useAuth } from '../../context/AuthContext';

export const VideoCallScreen = ({ appointment, onBack }) => {
  const { role } = useAuth();
  const engineRef = useRef(null);
  const eventHandlerRef = useRef(null);
  const isCleaningUpRef = useRef(false);

  const [isConnecting, setIsConnecting] = useState(true);
  const [isJoined, setIsJoined] = useState(false);
  const [remoteUid, setRemoteUid] = useState(null);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCameraMuted, setIsCameraMuted] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [sessionDurationSeconds, setSessionDurationSeconds] = useState(0);

  const isDoctor = role?.toUpperCase() === 'DOCTOR';
  const participantName = isDoctor
    ? appointment?.patient?.user?.full_name || 'Patient'
    : appointment?.doctor?.user?.full_name || 'Specialist Doctor';

  const participantSubtitle = isDoctor
    ? 'Patient Telehealth Session'
    : appointment?.doctor?.specialization || 'Mental Health Consultation';

  const requestMediaPermissions = async () => {
    if (Platform.OS !== 'android') {
      return true;
    }

    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.CAMERA,
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ]);

    const cameraGranted =
      granted[PermissionsAndroid.PERMISSIONS.CAMERA] ===
      PermissionsAndroid.RESULTS.GRANTED;
    const audioGranted =
      granted[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] ===
      PermissionsAndroid.RESULTS.GRANTED;

    return cameraGranted && audioGranted;
  };

  const cleanupAgoraEngine = useCallback(() => {
    if (isCleaningUpRef.current) return;
    isCleaningUpRef.current = true;

    const engine = engineRef.current;
    if (engine) {
      try {
        engine.leaveChannel();
      } catch (e) {
        console.warn('Error leaving Agora channel:', e);
      }

      try {
        if (eventHandlerRef.current) {
          engine.unregisterEventHandler(eventHandlerRef.current);
        }
      } catch (e) {
        console.warn('Error unregistering Agora event handler:', e);
      }

      try {
        engine.release();
      } catch (e) {
        console.warn('Error releasing Agora engine:', e);
      }

      engineRef.current = null;
      eventHandlerRef.current = null;
    }
  }, []);

  const startAgoraCall = useCallback(async () => {
    if (!appointment?.id) {
      setErrorMessage('Invalid appointment session.');
      setIsConnecting(false);
      return;
    }

    if (Platform.OS === 'web' || !createAgoraRtcEngine) {
      setErrorMessage(
        'Native Agora video calls run on iOS/Android via the expo-dev-client build.'
      );
      setIsConnecting(false);
      return;
    }

    isCleaningUpRef.current = false;
    setIsConnecting(true);
    setErrorMessage(null);

    try {
      const hasPermissions = await requestMediaPermissions();
      if (!hasPermissions) {
        setErrorMessage(
          'Camera and microphone permissions are required to join the video session.'
        );
        setIsConnecting(false);
        return;
      }

      const credentials = await appointmentService.getAgoraToken(appointment.id);
      const { appId, channelName, token, uid } = credentials || {};

      if (!appId || !channelName || !token) {
        throw new Error('Incomplete Agora session credentials returned by server.');
      }

      const engine = createAgoraRtcEngine();
      engineRef.current = engine;

      const eventHandler = {
        onJoinChannelSuccess: () => {
          setIsJoined(true);
          setIsConnecting(false);
        },
        onUserJoined: (_connection, joinedUid) => {
          setRemoteUid(joinedUid);
        },
        onUserOffline: (_connection, offlineUid) => {
          setRemoteUid((current) => (current === offlineUid ? null : current));
        },
        onError: (err, msg) => {
          console.warn('Agora RTC error:', err, msg);
          if (err !== 0) {
            setErrorMessage(msg || `Video engine error (code ${err}).`);
          }
        },
      };

      eventHandlerRef.current = eventHandler;

      engine.initialize({
        appId,
        channelProfile: ChannelProfileType.ChannelProfileCommunication,
      });

      engine.registerEventHandler(eventHandler);
      engine.enableVideo();
      engine.startPreview();

      engine.joinChannel(token, channelName, uid || 0, {
        clientRoleType: ClientRoleType.ClientRoleBroadcaster,
        publishMicrophoneTrack: true,
        publishCameraTrack: true,
        autoSubscribeAudio: true,
        autoSubscribeVideo: true,
      });
    } catch (err) {
      console.error('Failed to start Agora session:', err);
      setErrorMessage(err.message || 'Unable to connect to video session.');
      setIsConnecting(false);
      cleanupAgoraEngine();
    }
  }, [appointment?.id, cleanupAgoraEngine]);

  useEffect(() => {
    startAgoraCall();
    return () => {
      cleanupAgoraEngine();
    };
  }, [startAgoraCall, cleanupAgoraEngine]);

  useEffect(() => {
    if (!isJoined) return undefined;
    const interval = setInterval(() => {
      setSessionDurationSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isJoined]);

  const handleToggleMic = () => {
    const nextMuted = !isMicMuted;
    engineRef.current?.muteLocalAudioStream(nextMuted);
    setIsMicMuted(nextMuted);
  };

  const handleToggleCamera = () => {
    const nextMuted = !isCameraMuted;
    engineRef.current?.muteLocalVideoStream(nextMuted);
    setIsCameraMuted(nextMuted);
  };

  const handleSwitchCamera = () => {
    engineRef.current?.switchCamera();
  };

  const handleEndCall = () => {
    cleanupAgoraEngine();
    setIsJoined(false);
    setRemoteUid(null);
    if (onBack) {
      onBack();
    }
  };

  const handleRetry = () => {
    cleanupAgoraEngine();
    setIsJoined(false);
    setRemoteUid(null);
    setSessionDurationSeconds(0);
    startAgoraCall();
  };

  return (
    <VideoCallUI
      RtcSurfaceView={RtcSurfaceView}
      RenderModeType={RenderModeType}
      isJoined={isJoined}
      remoteUid={remoteUid}
      isMicMuted={isMicMuted}
      isCameraMuted={isCameraMuted}
      isConnecting={isConnecting}
      errorMessage={errorMessage}
      participantName={participantName}
      participantSubtitle={participantSubtitle}
      sessionDurationSeconds={sessionDurationSeconds}
      onToggleMic={handleToggleMic}
      onToggleCamera={handleToggleCamera}
      onSwitchCamera={handleSwitchCamera}
      onEndCall={handleEndCall}
      onRetry={handleRetry}
    />
  );
};
