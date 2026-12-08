// نقطة البداية: نلتقط أي خطأ قبل تحميل التطبيق ونعرضه بدل ما يسكّر
import { registerRootComponent } from 'expo';
import React from 'react';
import { ScrollView, Text } from 'react-native';

global.__FATAL = null;
if (global.ErrorUtils) {
  global.ErrorUtils.setGlobalHandler((e) => {
    global.__FATAL = String((e && (e.stack || e.message)) || e);
    if (global.__onFatal) global.__onFatal(global.__FATAL);
  });
}

function ErrorScreen({ msg }) {
  return React.createElement(ScrollView, { style: { flex: 1, backgroundColor: '#200' }, contentContainerStyle: { padding: 24, paddingTop: 70 } },
    React.createElement(Text, { style: { color: '#fff', fontSize: 20, fontWeight: '800', marginBottom: 12 } }, 'صار خطأ — صوّر الشاشة وابعتها'),
    React.createElement(Text, { selectable: true, style: { color: '#fcc', fontSize: 12 } }, msg));
}

let Root;
try {
  Root = require('./App').default;
} catch (e) {
  const msg = 'LOAD ERROR: ' + String((e && (e.stack || e.message)) || e);
  Root = () => React.createElement(ErrorScreen, { msg });
}
registerRootComponent(Root);
