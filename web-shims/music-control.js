const n = () => {};
const MusicControl = { enableBackgroundMode: n, enableControl: n, setNowPlaying: n, updatePlayback: n, resetNowPlaying: n, stopControl: n, on: n, off: n, handleAudioInterruptions: n, STATE_PLAYING: 1, STATE_PAUSED: 2 };
const Command = new Proxy({}, { get: (t, k) => k });
module.exports = MusicControl; module.exports.default = MusicControl; module.exports.Command = Command; module.exports.__esModule = true;
