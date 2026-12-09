// على الكمبيوتر: بدل VLC بنشغّل mpv بنافذته، والتطبيق بيتابع الوقت والنهاية
import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { View, Text } from 'react-native';

const VLCPlayer = React.forwardRef(function VLCPlayer(props, ref) {
  const P = useRef(props); P.current = props;
  const dur = useRef(0);
  const D = typeof window !== 'undefined' ? window.iptvDesktop : null;
  useImperativeHandle(ref, () => ({ seek: (f) => D && D.cmd(['seek', f * dur.current, 'absolute']) }));
  const uri = props.source && props.source.uri;
  useEffect(() => {
    if (!D || !uri) return;
    let loaded = false;
    const ua = ((props.source.initOptions || []).find((o) => o.startsWith('--http-user-agent=')) || '').split('=').slice(1).join('=');
    D.play({ url: uri, ua, sub: props.subtitleUri });
    const off = D.on((m) => {
      const p = P.current;
      if (m.type === 'time') {
        dur.current = m.d || 0;
        if (!loaded && m.d >= 0) { loaded = true; p.onLoad && p.onLoad({ duration: (m.d || 0) * 1000, textTracks: [], audioTracks: [], videoSize: {} }); p.onPlaying && p.onPlaying(); }
        p.onProgress && p.onProgress({ currentTime: (m.t || 0) * 1000, duration: (m.d || 0) * 1000 });
      } else if (m.type === 'end') p.onEnded && p.onEnded();
      else if (m.type === 'error') p.onError && p.onError();
      else if (m.type === 'closed') global.__mpvClosed && global.__mpvClosed();
    });
    return () => { off(); D.stop(); };
  }, [uri]);
  useEffect(() => { D && D.cmd(['set_property', 'pause', !!props.paused]); }, [props.paused]);
  useEffect(() => { D && props.rate && D.cmd(['set_property', 'speed', props.rate]); }, [props.rate]);
  useEffect(() => { D && D.cmd(['set_property', 'mute', !!props.muted]); }, [props.muted]);
  return (
    <View style={[props.style, { backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none">
      <Text style={{ color: '#888', fontSize: 16 }}>{D ? '▶ عم يشتغل بنافذة المشغّل' : 'المشغّل متوفر بتطبيق الويندوز بس'}</Text>
    </View>
  );
});
export default VLCPlayer;
