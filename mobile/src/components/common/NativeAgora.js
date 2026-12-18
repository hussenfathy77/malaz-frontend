let createAgoraRtcEngine = null;
let RtcSurfaceView = null;
let ChannelProfileType = {};
let ClientRoleType = {};
let RenderModeType = {};

try {
  const agora = require('react-native-agora');
  createAgoraRtcEngine = agora.createAgoraRtcEngine;
  RtcSurfaceView = agora.RtcSurfaceView;
  ChannelProfileType = agora.ChannelProfileType || {};
  ClientRoleType = agora.ClientRoleType || {};
  RenderModeType = agora.RenderModeType || {};
} catch (e) {
  console.warn('[NativeAgora] react-native-agora is not linked in this build (e.g., Expo Go). Video calls require a custom dev build.');
}

export {
  createAgoraRtcEngine,
  RtcSurfaceView,
  ChannelProfileType,
  ClientRoleType,
  RenderModeType,
};
