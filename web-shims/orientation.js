const OrientationLock = new Proxy({}, { get: (t, k) => k });
const Orientation = new Proxy({}, { get: (t, k) => k });
const a = async () => {};
module.exports = { __esModule: true, OrientationLock, Orientation, lockAsync: a, unlockAsync: a, getOrientationAsync: async () => 3, addOrientationChangeListener: () => ({ remove() {} }), removeOrientationChangeListener: () => {} };
