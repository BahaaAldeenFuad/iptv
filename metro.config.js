// على نسخة الكمبيوتر (web) نبدّل مكتبات الموبايل ببدائل من مجلد web-shims
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const config = getDefaultConfig(__dirname);
const S = (f) => path.join(__dirname, 'web-shims', f);
const MAP = {
  'react-native-vlc-media-player/VLCPlayer': S('vlc.js'),
  'react-native-music-control': S('music-control.js'),
  'react-native-volume-manager': S('volume.js'),
  'expo-brightness': S('brightness.js'),
  'expo-local-authentication': S('localauth.js'),
  'expo-quick-actions': S('quickactions.js'),
  'expo-screen-orientation': S('orientation.js'),
  'expo-file-system/legacy': S('filesystem.js'),
  'expo-sharing': S('sharing.js'),
  'react-native-view-shot': S('viewshot.js'),
};
const prev = config.resolver.resolveRequest;
config.resolver.resolveRequest = (ctx, name, platform) => {
  if (platform === 'web' && MAP[name]) return { type: 'sourceFile', filePath: MAP[name] };
  return prev ? prev(ctx, name, platform) : ctx.resolveRequest(ctx, name, platform);
};
module.exports = config;
