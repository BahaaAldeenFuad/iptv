// تصدير النسخة الاحتياطية على الكمبيوتر: تنزيل ملف
module.exports = { __esModule: true, isAvailableAsync: async () => true, shareAsync: async (uri) => {
  const w = global.__lastWrite; if (!w) return;
  const blob = new Blob([w.data], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (w.p.split('/').pop() || 'backup.json'); a.click();
} };
