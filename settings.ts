// Lightweight graphics-quality preference, mirrors the persistence pattern used in audio.ts.
// "low" halves particle counts so the game stays smooth on older/weaker phones.
let quality: 'high' | 'low' = 'high';

function loadQualityPref() {
  try {
    const q = localStorage.getItem('phatcraft_quality');
    if (q === 'low' || q === 'high') quality = q;
  } catch { /* */ }
}
loadQualityPref();

export function getGraphicsQuality(): 'high' | 'low' { return quality; }
export function setGraphicsQuality(q: 'high' | 'low') {
  quality = q;
  try { localStorage.setItem('phatcraft_quality', q); } catch { /* */ }
}
export function isLowQuality() { return quality === 'low'; }
