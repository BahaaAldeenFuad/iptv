// يخلّي التطبيق يظهر بقائمة تطبيقات أندرويد TV ويشتغل بالريموت
const { withAndroidManifest } = require('@expo/config-plugins');
module.exports = function withTV(config) {
  return withAndroidManifest(config, (c) => {
    const m = c.modResults.manifest;
    m['uses-feature'] = (m['uses-feature'] || []).concat([
      { $: { 'android:name': 'android.hardware.touchscreen', 'android:required': 'false' } },
      { $: { 'android:name': 'android.software.leanback', 'android:required': 'false' } },
    ]);
    const app = m.application[0];
    app.$['android:banner'] = '@mipmap/ic_launcher';
    const act = (app.activity || []).find((a) => a.$['android:name'] === '.MainActivity');
    if (act) {
      const f = (act['intent-filter'] || []).find((x) => (x.action || []).some((y) => y.$['android:name'] === 'android.intent.action.MAIN'));
      if (f) f.category = (f.category || []).concat([{ $: { 'android:name': 'android.intent.category.LEANBACK_LAUNCHER' } }]);
    }
    return c;
  });
};
