let v = 1;
const VolumeManager = { getVolume: async () => ({ volume: v }), setVolume: async (x) => { v = x; global.__mpvVolume && global.__mpvVolume(x); }, showNativeVolumeUI: async () => {}, addVolumeListener: () => ({ remove() {} }) };
module.exports = { VolumeManager, __esModule: true };
