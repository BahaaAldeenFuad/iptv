let b = 1;
module.exports = { __esModule: true, getBrightnessAsync: async () => b, setBrightnessAsync: async (x) => { b = x; }, requestPermissionsAsync: async () => ({ granted: true }), usePermissions: () => [{ granted: true }, async () => {}] };
