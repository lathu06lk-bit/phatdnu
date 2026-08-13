let audioCtx: AudioContext | null = null;
let masterVolume = 1;
let muted = false;

function loadAudioPrefs() {
  try {
    const v = localStorage.getItem('phatcraft_volume');
    const m = localStorage.getItem('phatcraft_muted');
    if (v !== null) masterVolume = Math.max(0, Math.min(1, parseFloat(v)));
    if (m !== null) muted = m === '1';
  } catch { /* */ }
}
loadAudioPrefs();

export function setVolume(v: number) {
  masterVolume = Math.max(0, Math.min(1, v));
  try { localStorage.setItem('phatcraft_volume', String(masterVolume)); } catch { /* */ }
}
export function getVolume() { return masterVolume; }
export function setMuted(m: boolean) {
  muted = m;
  try { localStorage.setItem('phatcraft_muted', m ? '1' : '0'); } catch { /* */ }
}
export function isMuted() { return muted; }
export function toggleMuted() { setMuted(!muted); return muted; }

function getCtx(): AudioContext | null {
  if (!audioCtx) { try { audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { return null; } }
  return audioCtx;
}
function playTone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.1) {
  if (muted || masterVolume <= 0) return;
  vol *= masterVolume;
  const c = getCtx(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.connect(g); g.connect(c.destination);
  o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.start(c.currentTime); o.stop(c.currentTime + dur);
}
export function playNoise(dur: number, vol = 0.05) {
  if (muted || masterVolume <= 0) return;
  vol *= masterVolume;
  const c = getCtx(); if (!c) return;
  const n = c.sampleRate * dur, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1);
  const s = c.createBufferSource(), g = c.createGain();
  s.buffer = buf; s.connect(g); g.connect(c.destination);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  s.start(c.currentTime);
}
function playFilteredNoise(dur: number, freq: number, q = 1, vol = 0.05, type: BiquadFilterType = 'lowpass') {
  if (muted || masterVolume <= 0) return;
  vol *= masterVolume;
  const c = getCtx(); if (!c) return;
  const n = c.sampleRate * dur, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1);
  const s = c.createBufferSource(), filter = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf;
  s.connect(filter);
  filter.connect(g);
  g.connect(c.destination);
  filter.type = type;
  filter.frequency.setValueAtTime(freq, c.currentTime);
  filter.Q.setValueAtTime(q, c.currentTime);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  s.start(c.currentTime);
}
export function vibrate(pattern: number | number[]) {
  try { if (!muted && 'vibrate' in navigator) navigator.vibrate(pattern); } catch { /* */ }
}

export const SFX = {
  hit() {
    playTone(90, 0.12, 'sawtooth', 0.14);
    playFilteredNoise(0.08, 1000, 2, 0.09, 'bandpass');
    vibrate(15);
  },
  mine(isTree = false, combo = 1) {
    const scale = Math.min(1 + combo * 0.05, 1.4);
    const volScale = Math.min(1 + combo * 0.12, 2.4);
    if (isTree) {
      // Wood chopping sound - satisfying thick wood-thud
      playTone((180 + Math.random() * 40) * scale, 0.08 + combo * 0.01, 'triangle', 0.15 * volScale);
      playFilteredNoise(0.09 + combo * 0.01, 350 * scale, 1.2, 0.10 * volScale, 'lowpass');
    } else {
      // Stone/ore mining - bright metallic clang clink
      playTone((380 + Math.random() * 80) * scale, 0.07 + combo * 0.01, 'triangle', 0.14 * volScale);
      playTone((650 + Math.random() * 120) * scale, 0.06 + combo * 0.01, 'sine', 0.11 * volScale);
      playFilteredNoise(0.06 + combo * 0.01, 2200, 2, 0.06 * volScale, 'highpass');
    }
    
    // Add cool audio bells/rewards for combo milestones!
    if (combo >= 5) {
      const bonusPitch = 523 + (combo % 5) * 65;
      playTone(bonusPitch, 0.14, 'sine', 0.18 * volScale);
      playTone(bonusPitch * 1.5, 0.11, 'sine', 0.12 * volScale);
      // Bassy sub-drop for milestones of 5
      if (combo % 5 === 0) {
        playTone(75, 0.35, 'triangle', 0.28 * volScale);
        playTone(37.5, 0.45, 'sine', 0.22 * volScale);
      }
      vibrate(25 + combo * 3);
    }
  },
  mineBreak(isTree = false, type?: any) {
    const volScale = 1.8;
    if (isTree) {
      // Wood crashing/splintering
      playTone(170, 0.22, 'triangle', 0.18 * volScale);
      playTone(105, 0.26, 'triangle', 0.22 * volScale);
      playFilteredNoise(0.24, 250, 1.4, 0.16 * volScale, 'lowpass');
    } else {
      const isGem = type === 'crystal_ore' || type === 'ruby_ore' || type === 'sapphire_ore';
      const isGold = type === 'gold_ore';
      if (isGem) {
        // High-pitch magic crystalline glass shattering sound
        playTone(950, 0.18, 'sine', 0.16 * volScale);
        playTone(1400, 0.22, 'sine', 0.12 * volScale);
        playTone(1800, 0.25, 'sine', 0.08 * volScale);
        playFilteredNoise(0.18, 3500, 3, 0.06 * volScale, 'highpass');
      } else if (isGold) {
        // Metallic golden resonance chime
        playTone(587.33, 0.25, 'sine', 0.18 * volScale); // D5
        playTone(880.00, 0.28, 'sine', 0.12 * volScale); // A5
        playTone(1174.66, 0.35, 'sine', 0.08 * volScale); // D6
        playFilteredNoise(0.12, 1800, 2, 0.04 * volScale, 'highpass');
      } else {
        // Rock shattering
        playTone(380, 0.16, 'sawtooth', 0.14 * volScale);
        playTone(140, 0.26, 'triangle', 0.20 * volScale);
        playFilteredNoise(0.20, 450, 1.1, 0.14 * volScale, 'lowpass');
      }
    }
    vibrate(30);
  },
  pickup() {
    playTone(650, 0.08, 'sine', 0.12);
    setTimeout(() => playTone(880, 0.1, 'sine', 0.12), 45);
  },
  hurt() {
    playTone(130, 0.22, 'sawtooth', 0.24);
    playTone(160, 0.18, 'triangle', 0.16);
    playFilteredNoise(0.2, 500, 3, 0.12, 'lowpass');
    vibrate([35, 35, 35]);
  },
  explosion() {
    playTone(100, 0.4, 'square', 0.25);
    playFilteredNoise(0.5, 800, 2, 0.3, 'lowpass');
    vibrate([50, 50, 50]);
  },
  enemyDeath() {
    const c = getCtx(); if (!c) return;
    const base = 350 + Math.random() * 80;
    const o = c.createOscillator(), g = c.createGain();
    o.connect(g); g.connect(c.destination);
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(base, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(50, c.currentTime + 0.25);
    g.gain.setValueAtTime(0.05 * masterVolume, c.currentTime);
    g.gain.linearRampToValueAtTime(0.001, c.currentTime + 0.25);
    o.start(c.currentTime); o.stop(c.currentTime + 0.25);
    playFilteredNoise(0.2, 1800, 1, 0.025, 'highpass');
  },
  craft() {
    playTone(380, 0.09, 'triangle', 0.16);
    setTimeout(() => playTone(480, 0.09, 'triangle', 0.16), 80);
    setTimeout(() => playTone(680, 0.14, 'sine', 0.14), 160);
  },
  gameOver() {
    playTone(380, 0.35, 'sawtooth', 0.22);
    setTimeout(() => playTone(280, 0.35, 'sawtooth', 0.22), 200);
    setTimeout(() => playTone(180, 0.55, 'sawtooth', 0.22), 400);
  },
  attack() {
    playTone(320, 0.08, 'triangle', 0.08);
    playFilteredNoise(0.12, 1400, 1.8, 0.07, 'bandpass');
  },
  dodge() {
    playFilteredNoise(0.15, 800, 1, 0.09, 'bandpass');
    playTone(600, 0.08, 'sine', 0.09);
    setTimeout(() => playTone(450, 0.06, 'sine', 0.05), 40);
    vibrate(12);
  },
  jump() {
    playTone(380, 0.07, 'sine', 0.12);
    setTimeout(() => playTone(580, 0.09, 'sine', 0.12), 45);
  },
  land() {
    playTone(140, 0.06, 'sine', 0.09);
    playFilteredNoise(0.05, 300, 1, 0.05, 'lowpass');
  },
  heal() {
    playTone(440, 0.1, 'sine', 0.15);
    setTimeout(() => playTone(660, 0.12, 'sine', 0.15), 90);
    setTimeout(() => playTone(880, 0.16, 'sine', 0.10), 180);
  },
  levelUp() {
    playTone(440, 0.12, 'triangle', 0.15);
    setTimeout(() => playTone(554, 0.12, 'triangle', 0.15), 100);
    setTimeout(() => playTone(659, 0.12, 'triangle', 0.15), 200);
    setTimeout(() => playTone(880, 0.25, 'sine', 0.18), 300);
  },
  eat() {
    // Satisfying crunchy chew sound sequence (3 crisp crunch pulses)
    playFilteredNoise(0.05, 300, 3.5, 0.12, 'lowpass');
    setTimeout(() => playFilteredNoise(0.04, 340, 3.5, 0.10, 'lowpass'), 80);
    setTimeout(() => playFilteredNoise(0.05, 280, 3.0, 0.12, 'lowpass'), 160);
    // Followed by a sparkling magical restore chime
    setTimeout(() => {
      playTone(523.25, 0.12, 'sine', 0.10); // C5
      playTone(659.25, 0.12, 'sine', 0.08); // E5
      playTone(783.99, 0.16, 'sine', 0.08); // G5
    }, 240);
  },
  menuOpen() {
    // Elegant, soft digital swipe/page flip sound
    playTone(480, 0.05, 'sine', 0.08);
    setTimeout(() => playTone(640, 0.07, 'sine', 0.10), 40);
  },
  menuClick() {
    // Subtle wooden click
    playTone(320, 0.03, 'triangle', 0.12);
    playFilteredNoise(0.015, 1200, 2, 0.04, 'bandpass');
  },
  mainScreenAmbience() {
      // Gentle wind/nature sound
      playFilteredNoise(0.5, 200, 1, 0.02, 'lowpass');
  },
  spin() {
      // Lucky spin sound - fast clicky sound
      playTone(400 + Math.random() * 200, 0.05, 'triangle', 0.05);
  },
  fish() {
    playTone(350, 0.14, 'sine', 0.12);
    setTimeout(() => playTone(480, 0.1, 'sine', 0.12), 80);
  },
  bossRoar() {
    const c = getCtx(); if (!c) return;
    const dur = 0.85;
    const o1 = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
    o1.connect(g); o2.connect(g); g.connect(c.destination);
    o1.type = 'sawtooth'; o1.frequency.setValueAtTime(75, c.currentTime);
    o1.frequency.linearRampToValueAtTime(45, c.currentTime + dur);
    o2.type = 'sawtooth'; o2.frequency.setValueAtTime(77, c.currentTime);
    o2.frequency.linearRampToValueAtTime(43, c.currentTime + dur);
    g.gain.setValueAtTime(0.24 * masterVolume, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o1.start(c.currentTime); o1.stop(c.currentTime + dur);
    o2.start(c.currentTime); o2.stop(c.currentTime + dur);
    playFilteredNoise(dur, 180, 2, 0.18, 'lowpass');
    vibrate([80, 50, 80]);
  },
  achievement() {
    playTone(523, 0.1, 'sine', 0.14);
    setTimeout(() => playTone(659, 0.1, 'sine', 0.14), 90);
    setTimeout(() => playTone(784, 0.1, 'sine', 0.14), 180);
    setTimeout(() => playTone(1046, 0.2, 'sine', 0.16), 270);
  },
  place() {
    playTone(320, 0.06, 'triangle', 0.11);
    playFilteredNoise(0.04, 400, 1, 0.05, 'lowpass');
  },
  equip() {
    playTone(450, 0.08, 'sine', 0.11);
    playTone(580, 0.06, 'sine', 0.09);
  },
  wind() {
    const c = getCtx(); if (!c) return;
    const dur = 2.4;
    const filter = c.createBiquadFilter(), g = c.createGain();
    const n = c.sampleRate * dur, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.02 * masterVolume;
    const s = c.createBufferSource();
    s.buffer = buf;
    s.connect(filter); filter.connect(g); g.connect(c.destination);
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(2.2, c.currentTime);
    const baseFreq = 220 + Math.random() * 120;
    filter.frequency.setValueAtTime(baseFreq, c.currentTime);
    filter.frequency.linearRampToValueAtTime(baseFreq + 160, c.currentTime + dur * 0.4);
    filter.frequency.exponentialRampToValueAtTime(baseFreq - 40, c.currentTime + dur);
    g.gain.setValueAtTime(0.015, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    s.start(c.currentTime);
  },
  birdChirp() {
    const base = 1400 + Math.random() * 400;
    const c = getCtx(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.connect(g); g.connect(c.destination);
    o.type = 'sine';
    o.frequency.setValueAtTime(base, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(base + 250, c.currentTime + 0.05);
    o.frequency.exponentialRampToValueAtTime(base - 50, c.currentTime + 0.12);
    o.frequency.exponentialRampToValueAtTime(base + 350, c.currentTime + 0.2);
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(0.035 * masterVolume, c.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.2);
    o.start(c.currentTime); o.stop(c.currentTime + 0.2);
  },
  splash() {
    playFilteredNoise(0.15, 600, 1.5, 0.04, 'bandpass');
    playTone(220, 0.08, 'sine', 0.03);
    setTimeout(() => playTone(440, 0.05, 'sine', 0.02), 40);
  },
  rain() {
    playFilteredNoise(1.2, 850, 1, 0.012, 'lowpass');
  },
  drizzle() {
    // Gentle drizzle / mưa phùn (soft high-pass rustle with subtle droplet patter)
    playFilteredNoise(1.2, 1400, 0.8, 0.009, 'bandpass');
    if (Math.random() < 0.4) {
      playTone(1200 + Math.random() * 600, 0.02, 'sine', 0.006);
    }
  },
  storm() {
    // Heavy rain + windy lowpass roar
    playFilteredNoise(1.4, 600, 1.2, 0.022, 'lowpass');
    playFilteredNoise(1.0, 180, 2.0, 0.018, 'lowpass');
  },
  thunder() {
    // Sấm sét - deep dramatic rolling thunder strike
    playFilteredNoise(1.8, 120, 3, 0.15, 'lowpass');
    playTone(40 + Math.random() * 20, 1.2, 'sawtooth', 0.12);
    setTimeout(() => {
      playFilteredNoise(1.2, 90, 2, 0.08, 'lowpass');
    }, 250);
  },
  breeze() {
    // Gió nhẹ / Sương mù - gentle whispering nature breeze
    playFilteredNoise(1.5, 350, 1, 0.008, 'lowpass');
  },
  snow() {
    // Tuyết rơi / Băng giá - soft whistling cold wind
    playFilteredNoise(1.6, 900, 2.5, 0.009, 'bandpass');
    playTone(700 + Math.random() * 200, 0.4, 'sine', 0.004);
  },
  weatherChange(type: string) {
    if (type === 'storm') {
      SFX.thunder();
    } else if (type === 'rain') {
      SFX.drizzle();
      playTone(520, 0.1, 'sine', 0.05);
      setTimeout(() => playTone(680, 0.12, 'sine', 0.04), 100);
    } else if (type === 'snow_weather') {
      SFX.snow();
    } else if (type === 'fog') {
      SFX.breeze();
    } else {
      // Clear sky transition
      SFX.birdChirp();
      playTone(440, 0.12, 'sine', 0.04);
      setTimeout(() => playTone(587, 0.15, 'sine', 0.04), 80);
    }
  },
  earthquakeRumble() {
    playTone(35 + Math.random() * 15, 1.4, 'sine', 0.12);
    playFilteredNoise(1.4, 80, 3, 0.06, 'lowpass');
  },
  footstep(type: 'grass' | 'sand' | 'snow' | 'wood' | 'stone') {
    if (type === 'wood') {
      playTone(180, 0.05, 'triangle', 0.015);
      playFilteredNoise(0.04, 300, 1, 0.008, 'lowpass');
    } else if (type === 'sand') {
      playFilteredNoise(0.06, 500, 1, 0.012, 'bandpass');
    } else if (type === 'snow') {
      playFilteredNoise(0.08, 1200, 1, 0.012, 'highpass');
    } else if (type === 'stone') {
      playTone(120, 0.04, 'sine', 0.018);
      playFilteredNoise(0.04, 800, 1.5, 0.01, 'bandpass');
    } else { // grass / default
      playFilteredNoise(0.06, 400, 1.2, 0.015, 'bandpass');
    }
  },
  ghostFootstep() { playFilteredNoise(0.05, 300, 1, 0.006, 'lowpass'); },
  ghostChop() { playTone(280, 0.06, 'triangle', 0.005); },
  ghostChest() {
    playTone(380, 0.08, 'triangle', 0.006);
    setTimeout(() => playTone(480, 0.08, 'triangle', 0.006), 80);
    setTimeout(() => playTone(680, 0.1, 'sine', 0.006), 160);
  },
  owlHoot() {
    // Soft, haunting double owl hoot: hoot-hoot
    const base = 300 + Math.random() * 30;
    playTone(base, 0.18, 'sine', 0.035);
    setTimeout(() => {
      playTone(base - 30, 0.22, 'sine', 0.025);
    }, 220);
  },
  waterLap() {
    // Soft wave splash/lap
    playFilteredNoise(0.5, 400, 1.2, 0.015, 'lowpass');
    playTone(150 + Math.random() * 50, 0.35, 'sine', 0.01);
  },
  caveDrip() {
    // High metal drip + delayed faint echo drip
    playTone(1800, 0.06, 'sine', 0.035);
    setTimeout(() => {
      playTone(1750, 0.05, 'sine', 0.012);
    }, 180);
  },
  bossBeat() {
    // Ominous dramatic low heartbeat pulse for boss fights
    playTone(55, 0.12, 'triangle', 0.18);
    setTimeout(() => {
      playTone(50, 0.14, 'triangle', 0.14);
    }, 150);
  },
  spin() {
    // Tick sound for wheel spin
    playTone(800 + Math.random() * 200, 0.05, 'square', 0.05);
  },
  win() {
    // Triumphant win sound
    playTone(440, 0.1, 'sine', 0.1);
    setTimeout(() => playTone(554, 0.1, 'sine', 0.1), 100);
    setTimeout(() => playTone(659, 0.2, 'sine', 0.1), 200);
  },
};

let bgmOsc: OscillatorNode | null = null;
let bgmGain: GainNode | null = null;
export function toggleBGM() {
  const c = getCtx();
  if (!c) return;
  if (bgmOsc) {
    bgmOsc.stop();
    bgmOsc.disconnect();
    bgmGain?.disconnect();
    bgmOsc = null;
    bgmGain = null;
    return;
  }
  bgmOsc = c.createOscillator();
  bgmGain = c.createGain();
  bgmOsc.connect(bgmGain);
  bgmGain.connect(c.destination);
  
  bgmOsc.type = 'triangle';
  bgmGain.gain.value = 0.01;
  bgmOsc.frequency.value = 100;
  
  // Simple LFO for ambient feel
  const lfo = c.createOscillator();
  const lfoGain = c.createGain();
  lfo.type = 'sine';
  lfo.frequency.value = 0.1;
  lfoGain.gain.value = 10;
  lfo.connect(lfoGain);
  lfoGain.connect(bgmOsc.frequency);
  
  lfo.start();
  bgmOsc.start();
}

export function initAudio() { getCtx(); toggleBGM(); }
