import { useEffect, useRef, useCallback, useState } from 'react';
import { useGame } from './useGame';
import { GameState, CRAFT_RECIPES, ITEM_NAMES, ITEM_ICONS, RARITY_COLORS, Rarity, SkillTree, STORY_QUESTS, DAILY_QUEST_POOL, DAILY_LOGIN_REWARDS, ENEMY_INFO, ANIMAL_INFO, LUCKY_SPIN_PRIZES, PET_INFO, HOME_BASE_TIERS, HOME_BASE_UPGRADE_COST, ItemType } from './constants';
import { getVolume, setVolume, isMuted, toggleMuted, SFX } from './audio';
import { getGraphicsQuality, setGraphicsQuality } from './settings';
import { FeaturesPanel } from './FeaturesPanel';
import { ShopPanel } from './ShopPanel';
import { StartScreen } from './StartScreen';
import { motion, AnimatePresence } from 'motion/react';

const MONO = { fontFamily: 'monospace' };
const GREEN = '#5aac4f';

function VirtualJoystick({ onMove, onEnd }: { onMove: (dx: number, dy: number) => void; onEnd: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const originRef = useRef({ x: 0, y: 0 });
  const activeRef = useRef(false);
  // Track which specific finger is driving the joystick. Without this, a second finger
  // touching another control (e.g. the attack button) shifts everyone's index in
  // TouchEvent.touches, and reading touches[0] can silently start reporting that OTHER
  // finger's position — the joystick then drifts/locks in whatever direction that finger
  // happens to be, ignoring the one actually on the joystick.
  const touchIdRef = useRef<number | null>(null);
  const handleStart = useCallback((id: number) => {
    activeRef.current = true;
    touchIdRef.current = id;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    originRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }, []);
  const handleMove = useCallback((cx: number, cy: number) => {
    if (!activeRef.current) return;
    const dx = cx - originRef.current.x, dy = cy - originRef.current.y;
    const maxD = 35, dist = Math.sqrt(dx * dx + dy * dy), cd = Math.min(dist, maxD), a = Math.atan2(dy, dx);
    const nx = (cd / maxD) * Math.cos(a), ny = (cd / maxD) * Math.sin(a);
    if (knobRef.current) knobRef.current.style.transform = `translate(${nx * maxD}px, ${ny * maxD}px)`;
    onMove(dist > 8 ? nx : 0, dist > 8 ? ny : 0);
  }, [onMove]);
  const handleEnd = useCallback(() => {
    activeRef.current = false;
    touchIdRef.current = null;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    onEnd();
  }, [onEnd]);
  useEffect(() => {
    const el = containerRef.current; if (!el) return;
    
    // Touch event handlers
    const ts = (e: TouchEvent) => {
      e.preventDefault();
      if (touchIdRef.current !== null) return; // already tracking a finger; ignore extra touches
      const t = e.changedTouches[0];
      handleStart(t.identifier);
    };
    const tm = (e: TouchEvent) => {
      e.preventDefault();
      if (touchIdRef.current === null) return;
      // Find OUR finger among all current touches, not just touches[0] — a second finger
      // elsewhere (attack/jump buttons) must never hijack the joystick's reading.
      for (let i = 0; i < e.touches.length; i++) {
        if (e.touches[i].identifier === touchIdRef.current) {
          handleMove(e.touches[i].clientX, e.touches[i].clientY);
          return;
        }
      }
    };
    const endIfOurs = (e: TouchEvent) => {
      e.preventDefault();
      if (touchIdRef.current === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === touchIdRef.current) { handleEnd(); return; }
      }
    };

    // Mouse drag handlers for desktop support
    const ms = (e: MouseEvent) => {
      e.preventDefault();
      handleStart(-99);
      window.addEventListener('mousemove', mm);
      window.addEventListener('mouseup', mu);
    };
    const mm = (e: MouseEvent) => {
      handleMove(e.clientX, e.clientY);
    };
    const mu = () => {
      handleEnd();
      window.removeEventListener('mousemove', mm);
      window.removeEventListener('mouseup', mu);
    };

    el.addEventListener('touchstart', ts, { passive: false });
    el.addEventListener('touchmove', tm, { passive: false });
    el.addEventListener('touchend', endIfOurs, { passive: false });
    // touchcancel fires instead of touchend when the OS interrupts the gesture (incoming call,
    // notification shade, edge-swipe navigation, etc). Without handling it, the joystick never
    // hears that the finger left, so it keeps reporting the last direction forever — this is
    // the "character keeps walking by itself" bug.
    el.addEventListener('touchcancel', endIfOurs, { passive: false });
    el.addEventListener('mousedown', ms);

    return () => {
      el.removeEventListener('touchstart', ts);
      el.removeEventListener('touchmove', tm);
      el.removeEventListener('touchend', endIfOurs);
      el.removeEventListener('touchcancel', endIfOurs);
      el.removeEventListener('mousedown', ms);
      window.removeEventListener('mousemove', mm);
      window.removeEventListener('mouseup', mu);
    };
  }, [handleStart, handleMove, handleEnd]);
  return (
    <div ref={containerRef} className="absolute w-28 h-28 rounded-full flex items-center justify-center select-none"
      style={{ bottom: 'calc(2rem + var(--safe-bottom))', left: 'calc(2rem + var(--safe-left))',
        background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.05) 100%)', border: '2px solid rgba(255,255,255,0.15)', touchAction: 'none' }}>
      <div ref={knobRef} className="w-12 h-12 rounded-full cursor-pointer"
        style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.15) 100%)', border: '2px solid rgba(255,255,255,0.3)', transition: 'transform 0.05s ease-out' }} />
    </div>
  );
}

function AttackButton({ onAttack }: { onAttack: () => void }) {
  const intRef = useRef<number | null>(null);
  const stop = () => { if (intRef.current) { clearInterval(intRef.current); intRef.current = null; } };
  return (
    <div className="absolute flex flex-col items-center select-none" style={{ bottom: 'calc(2.5rem + var(--safe-bottom))', right: 'calc(2.5rem + var(--safe-right))', gap: '0.25rem' }}>
      <div className="w-20 h-20 rounded-full flex flex-col items-center justify-center active:scale-90 transition-transform cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.55)]"
        style={{ background: 'radial-gradient(circle, rgba(220,80,60,0.6) 0%, rgba(220,80,60,0.2) 100%)', border: '3px solid rgba(220,80,60,0.6)', touchAction: 'none' }}
        onTouchStart={(e) => { e.preventDefault(); onAttack(); intRef.current = window.setInterval(onAttack, 300); }}
        onTouchEnd={(e) => { e.preventDefault(); stop(); }}
        onTouchCancel={(e) => { e.preventDefault(); stop(); }}
        onMouseDown={(e) => { e.preventDefault(); onAttack(); intRef.current = window.setInterval(onAttack, 300); }}
        onMouseUp={stop}
        onMouseLeave={stop}>
        <span className="text-3xl select-none pointer-events-none mt-1">⚔️</span>
        <span className="text-[10px] font-black text-white bg-red-950/90 px-1.5 py-0.5 rounded border border-red-500/40 -mt-1 shadow-md" style={{ ...MONO }}>SPACE</span>
      </div>
    </div>
  );
}

function JumpButton({ onJump }: { onJump: () => void }) {
  const [bouncing, setBouncing] = useState(false);
  const doJump = () => {
    onJump();
    setBouncing(true);
    window.setTimeout(() => setBouncing(false), 300);
  };
  return (
    <div className="absolute flex flex-col items-center select-none" style={{ bottom: 'calc(11.75rem + var(--safe-bottom))', right: 'calc(2rem + var(--safe-right))', gap: '0.25rem' }}>
      <button
        className="w-14 h-14 rounded-full flex flex-col items-center justify-center select-none cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.55)]"
        style={{
          touchAction: 'none', transition: 'transform 0.15s cubic-bezier(.34,1.56,.64,1)',
          transform: bouncing ? 'translateY(-10px) scale(1.08)' : 'translateY(0px) scale(1)',
          background: 'radial-gradient(circle, rgba(255,210,80,0.6) 0%, rgba(255,210,80,0.2) 100%)',
          border: '3px solid rgba(255,210,80,0.7)',
        }}
        onTouchStart={(e) => { e.preventDefault(); doJump(); }}
        onTouchEnd={(e) => e.preventDefault()}
        onClick={doJump}>
        <span className="text-2xl select-none pointer-events-none mt-0.5">⬆️</span>
        <span className="text-[9px] font-black text-white bg-amber-950/90 px-1.5 py-0.5 rounded border border-amber-500/40 -mt-0.5 shadow-md" style={{ ...MONO }}>Z (NHẢY)</span>
      </button>
    </div>
  );
}

function DodgeButton({ onDodge, engine }: { onDodge: () => void; engine: any }) {
  const [ready, setReady] = useState(true);
  const [pct, setPct] = useState(1); // 0 = just used, 1 = fully ready
  const rafRef = useRef<number | null>(null);
  useEffect(() => {
    const tick = () => {
      if (engine) {
        const p = engine.dodgeCooldownMax > 0 ? 1 - engine.dodgeCooldown / engine.dodgeCooldownMax : 1;
        setPct(Math.max(0, Math.min(1, p)));
        setReady(engine.dodgeCooldown <= 0);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [engine]);
  const deg = Math.round(pct * 360);
  return (
    <div className="absolute flex flex-col items-center select-none" style={{ bottom: 'calc(6.75rem + var(--safe-bottom))', right: 'calc(1.25rem + var(--safe-right))', gap: '0.25rem' }}>
      <button
        className="w-16 h-16 rounded-full flex flex-col items-center justify-center select-none transition-transform cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.55)]"
        style={{
          touchAction: 'none', transform: ready ? 'scale(1)' : 'scale(0.94)',
          background: `conic-gradient(${ready ? 'rgba(90,172,255,0.9)' : 'rgba(90,172,255,0.35)'} ${deg}deg, rgba(255,255,255,0.08) ${deg}deg)`,
          border: `3px solid ${ready ? 'rgba(120,200,255,0.85)' : 'rgba(120,200,255,0.3)'}`,
        }}
        onTouchStart={(e) => { e.preventDefault(); onDodge(); }}
        onTouchEnd={(e) => e.preventDefault()}
        onClick={onDodge}>
        <span className="text-2xl select-none pointer-events-none mt-1" style={{ filter: ready ? 'none' : 'grayscale(0.6) brightness(0.7)' }}>💨</span>
        <span className="text-[8px] font-black text-white bg-sky-950/90 px-1.5 py-0.5 rounded border border-sky-500/40 -mt-1 shadow-md" style={{ ...MONO }}>SHIFT</span>
      </button>
    </div>
  );
}

function LevelUpBanner({ engine, uiTick }: { engine: any; uiTick: number }) {
  const [show, setShow] = useState(false);
  const [entered, setEntered] = useState(false);
  const [info, setInfo] = useState<{ level: number; atk: number; def: number; hp: number } | null>(null);
  const prevLevel = useRef<number | null>(null);

  useEffect(() => {
    const lvl = engine?.player?.level;
    if (lvl == null) return;
    if (prevLevel.current !== null && lvl > prevLevel.current) {
      setInfo({ level: lvl, atk: engine.player.attackPower, def: engine.player.defense, hp: engine.player.maxHealth });
      setShow(true);
      setEntered(false);
      requestAnimationFrame(() => requestAnimationFrame(() => setEntered(true)));
      const t1 = window.setTimeout(() => setEntered(false), 2300);
      const t2 = window.setTimeout(() => setShow(false), 2700);
      prevLevel.current = lvl;
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
    prevLevel.current = lvl;
  }, [uiTick, engine]);

  if (!show || !info) return null;
  return (
    <div className="absolute inset-x-0 top-[15%] z-40 flex justify-center pointer-events-none">
      <div className="text-center" style={{
        transform: entered ? 'scale(1)' : 'scale(0.4)', opacity: entered ? 1 : 0,
        transition: 'transform 0.4s cubic-bezier(.34,1.56,.64,1), opacity 0.3s ease-out',
      }}>
        <div style={{ fontSize: 44 }}>✨🎉✨</div>
        <div style={{ ...MONO, fontSize: 26, fontWeight: 'bold', color: '#ffe060', textShadow: '0 0 18px rgba(255,224,96,0.85)' }}>
          LÊN CẤP {info.level}!
        </div>
        <div className="mt-2 flex items-center justify-center gap-3" style={{ ...MONO, fontSize: 12, color: '#e8e8e8' }}>
          <span>⚔ {info.atk}</span><span>🛡 {info.def}</span><span>❤ {info.hp}</span>
        </div>
      </div>
    </div>
  );
}

function DailyFomoChip({ engine, isTouchDevice, onOpen }: { engine: any; isTouchDevice: boolean; onOpen: () => void }) {
  const [timeLeft, setTimeLeft] = useState(() => engine?.msUntilDailyReset?.() ?? 0);
  useEffect(() => {
    const iv = setInterval(() => setTimeLeft(engine?.msUntilDailyReset?.() ?? 0), 1000);
    return () => clearInterval(iv);
  }, [engine]);
  if (!engine?.hasDailyReward?.()) return null;
  const total = Math.max(0, Math.floor(timeLeft / 1000));
  const h = String(Math.floor(total / 3600)).padStart(2, '0');
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  const urgent = timeLeft < 3600000;
  // Loss Aversion: once the player has an actual streak to protect, the chip
  // stops offering a gift and starts warning about what they'd forfeit —
  // people work harder to avoid losing something than to gain something new.
  const streak: number = engine?.dailyStreak || 0;
  const claimedToday = !!engine?.dailyLoginClaimedToday;
  const atRisk = streak >= 2 && !claimedToday;
  return (
    <button onClick={onOpen} className="absolute z-10 px-2 py-1 rounded-full flex items-center gap-1 animate-pulse select-none"
      style={{
        top: isTouchDevice ? 'calc(3.5rem + var(--safe-top))' : 'calc(1.5rem + var(--safe-top))',
        left: isTouchDevice ? 'calc(6.5rem + var(--safe-left))' : 'calc(10.5rem + var(--safe-left))',
        background: atRisk ? 'rgba(180,20,20,0.9)' : urgent ? 'rgba(180,40,40,0.85)' : 'rgba(0,0,0,0.6)',
        border: `1px solid ${atRisk || urgent ? '#ff8888' : 'rgba(255,255,255,0.2)'}`,
        fontFamily: 'monospace', fontSize: 9, color: '#fff',
      }}>
      {atRisk ? `⚠️ Mất chuỗi ${streak} ngày sau ${h}:${m}:${s}` : `🎁 ${h}:${m}:${s}`}
    </button>
  );
}

function Hotbar({ engine, isTouchDevice }: { engine: any; isTouchDevice: boolean }) {
  const player = engine?.player;
  const pressTimer = useRef<number | null>(null);
  const [activeSlot, setActiveSlot] = useState<number | null>(null);

  if (!player) return null;
  const inv: any[] = player.inventory || [];
  const slots = Array.from({ length: 9 }, (_, i) => inv[i] ?? null);

  const triggerUse = (i: number) => {
    if (slots[i] && engine) {
      engine.useItem(i);
      engine.onUIUpdate?.();
      setActiveSlot(i);
      setTimeout(() => setActiveSlot(null), 400);
    }
  };

  const startPress = (i: number, e: React.TouchEvent) => {
    e.preventDefault();
    pressTimer.current = window.setTimeout(() => {
      if (slots[i] && engine) {
        engine.dropItem(i);
        engine.onUIUpdate?.();
        pressTimer.current = null;
      }
    }, 600);
  };

  const endPress = (i: number, e: React.TouchEvent) => {
    e.preventDefault();
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
      triggerUse(i);
    }
  };
  
  const cancelPress = (_i: number, e: React.TouchEvent) => {
    e.preventDefault();
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  return (
    <div className="absolute z-10 flex gap-1" style={{
      left: '50%', transform: 'translateX(-50%)',
      bottom: isTouchDevice ? 'calc(9.75rem + var(--safe-bottom))' : 'calc(1rem + var(--safe-bottom))',
    }}>
      {slots.map((item, i) => {
        const isActive = activeSlot === i;
        return (
          <div key={i} className="relative flex flex-col items-center">
            <button
              onClick={() => { if (isTouchDevice) return; triggerUse(i); }}
              onTouchStart={(e) => startPress(i, e)}
              onTouchEnd={(e) => endPress(i, e)}
              onTouchCancel={(e) => cancelPress(i, e)}
              draggable={!!item}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', i.toString());
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragEnd={(e) => {
                if (e.dataTransfer.dropEffect === 'none') {
                   engine.dropItem(i);
                   engine.onUIUpdate?.();
                }
              }}
              className="relative w-10 h-10 rounded flex items-center justify-center active:scale-95 transition-all duration-150"
              style={{
                background: isActive ? 'radial-gradient(circle, rgba(255,220,100,0.5) 0%, rgba(0,0,0,0.85) 100%)' : 'rgba(0,0,0,0.55)',
                border: isActive ? '2px solid #ffd700' : `1px solid ${item ? (RARITY_COLORS[item.rarity as Rarity] || '#555') : 'rgba(255,255,255,0.15)'}`,
                boxShadow: isActive ? '0 0 14px rgba(255, 215, 0, 0.9)' : 'none',
                transform: isActive ? 'scale(1.15)' : 'scale(1)',
                cursor: item ? 'grab' : 'default',
              }}>
              <span style={{ position: 'absolute', top: 1, left: 2, fontSize: 8, color: isActive ? '#ffd700' : 'rgba(255,255,255,0.5)', ...MONO }}>{i + 1}</span>
              {item && <>
                <span style={{ fontSize: isActive ? 22 : 18, lineHeight: 1, transition: 'font-size 0.1s ease' }}>{(ITEM_ICONS as any)[item.type] || '❔'}</span>
                {item.count > 1 && <span style={{ position: 'absolute', bottom: 1, right: 2, fontSize: 8, color: '#ccc', ...MONO, textShadow: '0 0 2px #000' }}>{item.count}</span>}
              </>}
            </button>
            {item && <span className="text-[8px] text-white mt-1 truncate max-w-[40px]" style={MONO}>{(ITEM_NAMES as any)[item.type] || item.type}</span>}
          </div>
        );
      })}
    </div>
  );
}

function PauseButton({ onPause }: { onPause: () => void }) {
  return (
    <button onClick={onPause} className="absolute z-20 w-10 h-10 rounded-lg flex items-center justify-center"
      style={{ top: 'calc(0.5rem + var(--safe-top))', right: 'calc(0.75rem + var(--safe-right))',
        background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.2)' }}>
      <span className="text-white text-lg font-bold">❚❚</span>
    </button>
  );
}

function FullscreenButton({ onToggle, style }: { onToggle: () => void; style?: React.CSSProperties }) {
  const [isFs, setIsFs] = useState(false);
  useEffect(() => {
    const h = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', h);
    return () => document.removeEventListener('fullscreenchange', h);
  }, []);
  return (
    <button onClick={onToggle} className="absolute z-20 w-10 h-10 rounded-lg flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.2)', ...style }}>
      <span className="text-white text-base">{isFs ? '⤡' : '⤢'}</span>
    </button>
  );
}

function SettingsButton({ onClick, small = false }: { onClick: () => void; small?: boolean }) {
  return (
    <button onClick={onClick} className={`${small ? 'px-4 py-1 text-xs' : 'px-10 py-3 text-lg'} font-bold rounded-lg block mx-auto mb-3 hover:scale-105 active:scale-95 transition-all`}
      style={{ ...MONO, background: 'linear-gradient(180deg, #555 0%, #555aa 100%)', color: '#fff',
        border: '3px solid #55588', boxShadow: '0 3px 0 #55544, 0 4px 15px rgba(0,0,0,0.3)' }}>
      ⚙ SETTINGS
    </button>
  );
}

function SettingsPanel({ onClose, onFullscreen, onShowTutorial, isTouchDevice, setIsTouchDevice }: { onClose: () => void; onFullscreen: () => void; onShowTutorial: () => void; isTouchDevice: boolean; setIsTouchDevice: (val: boolean) => void }) {
  const [vol, setVol] = useState(() => getVolume());
  const [muted, setMutedState] = useState(() => isMuted());
  const [quality, setQuality] = useState(() => getGraphicsQuality());
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)' }} onClick={onClose}>
      <div className="p-4 rounded-lg max-w-xs w-full mx-4" style={{ background: '#1a1a2a', border: '2px solid #5aac4f' }} onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-4 text-center" style={{ ...MONO, color: GREEN }}>⚙ THIẾT LẬP</h3>
        <div className="mb-4">
          <div className="flex justify-between mb-1" style={{ ...MONO, fontSize: '11px', color: '#ccc' }}>
            <span>🔊 Âm lượng</span><span>{Math.round(vol * 100)}%</span>
          </div>
          <input type="range" min={0} max={1} step={0.05} value={vol}
            onChange={e => { const v = parseFloat(e.target.value); setVol(v); setVolume(v); }}
            className="w-full" />
        </div>
        <button onClick={() => { const m = toggleMuted(); setMutedState(m); }}
          className="w-full mb-3 py-2 rounded-lg font-bold text-sm"
          style={{ ...MONO, background: muted ? '#a33' : '#2a3a2a', color: '#fff', border: `1px solid ${muted ? '#c55' : '#5aac4f'}` }}>
          {muted ? '🔇 Tắt Âm Thanh' : '🔈 Bật Âm Thanh'}
        </button>
        <button onClick={() => setIsTouchDevice(!isTouchDevice)} className="w-full mb-3 py-2 rounded-lg font-bold text-sm"
          style={{ ...MONO, background: isTouchDevice ? '#1e3a3a' : '#2a2a2a', color: isTouchDevice ? '#38bdf8' : '#fff', border: `1px solid ${isTouchDevice ? '#0284c7' : '#555'}` }}>
          {isTouchDevice ? '📱 Phím Ảo Di Động: BẬT' : '📱 Phím Ảo Di Động: TẮT'}
        </button>
        <button onClick={onFullscreen} className="w-full mb-3 py-2 rounded-lg font-bold text-sm"
          style={{ ...MONO, background: '#2a2a3a', color: '#fff', border: '1px solid #555' }}>
          ⤢ Toàn Màn Hình
        </button>
        <div className="mb-3">
          <div className="flex justify-between mb-1" style={{ ...MONO, fontSize: '11px', color: '#ccc' }}>
            <span>🖼️ Đồ họa</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setGraphicsQuality('high'); setQuality('high'); }}
              className="flex-1 py-1.5 rounded-lg font-bold text-xs"
              style={{ ...MONO, background: quality === 'high' ? '#2a4a2a' : '#22222f', color: '#fff', border: `1px solid ${quality === 'high' ? '#5aac4f' : '#444'}` }}>
              Đẹp (Cao)
            </button>
            <button onClick={() => { setGraphicsQuality('low'); setQuality('low'); }}
              className="flex-1 py-1.5 rounded-lg font-bold text-xs"
              style={{ ...MONO, background: quality === 'low' ? '#2a4a2a' : '#22222f', color: '#fff', border: `1px solid ${quality === 'low' ? '#5aac4f' : '#444'}` }}>
              Mượt (Thấp)
            </button>
          </div>
          <p className="mt-1" style={{ ...MONO, fontSize: '9px', color: '#888' }}>Chọn "Mượt" nếu máy yếu hay giật lag.</p>
        </div>
        <button onClick={onShowTutorial} className="w-full mb-3 py-2 rounded-lg font-bold text-sm"
          style={{ ...MONO, background: '#2a2a3a', color: '#fff', border: '1px solid #555' }}>
          📖 Hướng dẫn
        </button>
        <Btn onClick={onClose} small color="#555">← BACK</Btn>
      </div>
    </div>
  );
}

function TutorialPanel({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80" onClick={onClose}>
      <div className="p-6 rounded-lg max-w-sm w-full bg-[#1a1a2a] border-2 border-[#5aac4f]" onClick={e => e.stopPropagation()}>
        <h3 className="text-xl font-bold mb-4 text-center" style={{ ...MONO, color: GREEN }}>HƯỚNG DẪN</h3>
        <ul className="text-sm space-y-2 text-gray-300" style={MONO}>
          <li>Movement: Joystick (mobile) or WASD (PC)</li>
          <li>Attack: ⚔ Button (mobile) or Space (PC)</li>
          <li>Dodge: 💨 Button (mobile) or Shift (PC)</li>
          <li>Jump: ⬆️ Button (mobile) or Z (PC)</li>
          <li>Hotbar: Slot 1-9 to use/equip items</li>
          <li>Inventory: 📦 Balo button</li>
          <li>Craft: ⚒ Crafting button</li>
          <li>Map: 🗺 Map button</li>
          <li>Skills: ⭐ Skills button</li>
          <li>Drop: Long press item (mobile) or drag out of inventory (PC)</li>
        </ul>
        <div className="mt-4"><Btn onClick={onClose} small>OK</Btn></div>
      </div>
    </div>
  );
}

function Btn({ children, onClick, color = GREEN, small = false }: { children: React.ReactNode; onClick: () => void; color?: string; small?: boolean }) {
  return (
    <button onClick={onClick}
      className={`${small ? 'px-4 py-1 text-xs' : 'px-10 py-3 text-lg'} font-bold rounded-lg transition-all duration-200 hover:scale-105 active:scale-95 block mx-auto mb-3`}
      style={{ ...MONO, background: `linear-gradient(180deg, ${color} 0%, ${color}aa 100%)`, color: '#fff',
        border: `3px solid ${color}88`, boxShadow: `0 3px 0 ${color}44, 0 4px 15px rgba(0,0,0,0.3)`,
        textShadow: '1px 1px 0 rgba(0,0,0,0.3)' }}>
      {children}
    </button>
  );
}

function HighScoreTable({ scores, onBack }: { scores: any[]; onBack: () => void }) {
  return (
    <div className="w-72 sm:w-80 mx-auto">
      <h2 className="text-2xl font-bold mb-3" style={{ ...MONO, color: '#d4b440', textShadow: '0 0 20px rgba(212,180,64,0.3)' }}>🏆 HIGH SCORES</h2>
      <div className="rounded-lg overflow-hidden" style={{ background: 'rgba(0,0,0,0.4)', border: '2px solid rgba(212,180,64,0.2)' }}>
        {scores.length === 0 ? <p className="py-4 text-center opacity-50" style={{ ...MONO, color: '#8ac47f' }}>No scores yet</p> :
          scores.map((s: any, i: number) => (
            <div key={i} className="flex justify-between items-center px-3 py-1.5" style={{ ...MONO,
              borderBottom: i < scores.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
              background: i === 0 ? 'rgba(212,180,64,0.1)' : 'transparent',
              color: i === 0 ? '#d4b440' : i === 1 ? '#c0c0c0' : i === 2 ? '#cd7f32' : '#8ac47f' }}>
              <span className="text-sm">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}</span>
              <span className="font-bold">{s.score?.toLocaleString()}</span>
              <span className="text-xs opacity-50">Lv{s.level || 1}</span>
              <span className="text-xs opacity-40">{s.date}</span>
            </div>
          ))}
      </div>
      <Btn onClick={onBack} small color="#555">← BACK</Btn>
    </div>
  );
}

function PauseOverlay({ onResume, onOpenSettings, onSave, onQuit }: { onResume: () => void; onOpenSettings: () => void; onSave: () => void; onQuit: () => void }) {
  const [saved, setSaved] = useState(false);
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.7)' }}>
      <div className="text-center">
        <h2 className="text-4xl font-bold mb-6" style={{ ...MONO, color: GREEN, textShadow: '2px 2px 0 #2d6b28' }}>❚❚ PAUSED</h2>
        <Btn onClick={onResume}>▶ RESUME</Btn>
        <Btn onClick={() => { onSave(); setSaved(true); setTimeout(() => setSaved(false), 1800); }} color="#4a8abc" small>
          {saved ? '✓ ĐÃ LƯU!' : '💾 LƯU GAME'}
        </Btn>
        <SettingsButton onClick={onOpenSettings} small />
        <Btn onClick={onQuit} color="#a33" small>⌂ QUIT TO MENU</Btn>
        <p className="mt-3 text-xs opacity-50" style={{ ...MONO, color: '#8ac47f' }}>Press ESC or P to resume</p>
      </div>
    </div>
  );
}

function GameOverScreen({ score, highScores, onRestart, nearMiss }: {
  score: number; highScores: any[]; onRestart: () => void;
  nearMiss: { type: string; name: string; icon: string; pct: number } | null;
}) {
  const isNew = highScores.length > 0 && highScores[0].score === score;
  const [showScores, setShowScores] = useState(false);
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(10,5,5,0.85)' }}>
      <div className="text-center">
        <h2 className="text-5xl font-bold mb-2" style={{ ...MONO, color: '#e44', textShadow: '3px 3px 0 #800, 0 0 30px rgba(230,70,70,0.4)' }}>GAME OVER</h2>
        {nearMiss && (
          <div className="mb-3 mx-auto p-2 rounded animate-pulse" style={{ maxWidth: 340, background: 'rgba(212,180,64,0.12)', border: '1px solid #d4b440' }}>
            <p style={{ ...MONO, fontSize: '14px', color: '#ffe060', fontWeight: 'bold' }}>
              😱 SUÝT NỮA LÀ THẮNG RỒI!
            </p>
            <p style={{ ...MONO, fontSize: '11px', color: '#ffcc88', marginTop: 4 }}>
              {nearMiss.icon} {nearMiss.name} chỉ còn <b style={{ color: '#ff6666' }}>{nearMiss.pct}% máu</b> khi bạn ngã xuống — chỉ vài đòn nữa thôi!
            </p>
          </div>
        )}
        {isNew && <div className="text-lg mb-2 animate-pulse" style={{ ...MONO, color: '#d4b440' }}>✨ NEW HIGH SCORE! ✨</div>}
        <div className="text-2xl font-bold mb-4" style={{ ...MONO, color: '#fff' }}>Score: <span style={{ color: '#d4b440' }}>{score.toLocaleString()}</span></div>
        {!showScores ? (
          <div className="flex flex-col gap-2 max-w-sm mx-auto">
            <div className="p-3 bg-red-950/60 border border-red-500/30 rounded-xl text-xs text-red-300 font-mono mb-2 leading-relaxed">
              ⚠️ CHẾ ĐỘ SINH TỒN VĨNH VIỄN (HARDCORE): Nhân vật đã hi sinh vĩnh viễn! Toàn bộ vật phẩm và hành trình của bạn đã bị xóa sổ.
            </div>
            <Btn onClick={onRestart} color="#451a03">🏕️ TẠO NHÂN VẬT MỚI</Btn>
            <Btn onClick={() => setShowScores(true)} small color="#334155">🏆 KỶ LỤC BẢNG VÀNG</Btn>
          </div>
        ) : <HighScoreTable scores={highScores} onBack={() => setShowScores(false)} />}
      </div>
    </div>
  );
}

// --- Inventory Panel ---
function InventoryPanel({ engine, onClose, isTouchDevice, uiTick: _uiTick }: { engine: any; onClose: () => void; isTouchDevice: boolean; uiTick: number }) {
  const player = engine?.player;
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const pressTimer = useRef<number | null>(null);
  
  if (!player) return null;
  const inv = player.inventory || [];
  const eq = player.equipment || {};

  const startPress = (i: number, e: React.TouchEvent) => {
    e.preventDefault();
    if (!isTouchDevice) return;
    pressTimer.current = window.setTimeout(() => {
      if (inv[i] && engine) {
        engine.dropItem(i);
        engine.onUIUpdate?.();
        pressTimer.current = null;
      }
    }, 600);
  };

  const endPress = (i: number, e: React.TouchEvent) => {
    e.preventDefault();
    if (!isTouchDevice) return;
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
      // Handle click for selection if it wasn't a long press
      handleSlotClick(i);
    }
  };

  const cancelPress = (_i: number, e: React.TouchEvent) => {
    e.preventDefault();
    if (!isTouchDevice) return;
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const handleSlotClick = (i: number) => {
     if (selectedSlot === null) {
        if (inv[i]) setSelectedSlot(i);
     } else {
        if (selectedSlot === i) {
           engine.useItem(i);
           setSelectedSlot(null);
        } else {
           engine.swapItems(selectedSlot, i);
           setSelectedSlot(null);
        }
     }
     engine.onUIUpdate?.();
  };
  
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)' }} onClick={onClose}>
      <div className="p-4 rounded-lg max-w-md w-full mx-4" style={{ background: '#1a1a2a', border: '2px solid #5aac4f' }} onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-3 text-center" style={{ ...MONO, color: GREEN }}>📦 Balo (Túi đồ)</h3>
        
        {/* Equipment */}
        <div className="flex justify-center gap-2 mb-3">
          {(['weapon', 'helm', 'chest', 'accessory'] as const).map(slot => {
            const item = eq[slot];
            return (
              <div key={slot} className="w-10 h-10 rounded flex items-center justify-center text-xs" title={item ? (ITEM_NAMES as any)[item.type] : slot}
                style={{ background: '#222', border: `1px solid ${item ? (RARITY_COLORS as any)[item.rarity] || '#555' : '#333'}`, ...MONO, color: '#aaa' }}>
                {item ? <span style={{ fontSize: '18px', lineHeight: 1 }}>{(ITEM_ICONS as any)[item.type] || '❔'}</span> :
                  <span style={{ fontSize: '7px', opacity: 0.4 }}>{slot}</span>}
              </div>
            );
          })}
        </div>
        
        {/* Grid */}
        <div className="grid grid-cols-9 gap-1 mb-3">
          {inv.map((item: any, i: number) => {
            const isHotbar = i < 9;
            const isSelected = selectedSlot === i;
            return (
              <div key={i} className={`relative w-9 h-9 rounded flex flex-col items-center justify-center cursor-pointer hover:brightness-125 transition-all mb-4`}
                title={item ? `${(ITEM_NAMES as any)[item.type] || item.type}${item.count > 1 ? ` x${item.count}` : ''}` : undefined}
                style={{ 
                   background: isSelected ? 'rgba(255,255,255,0.2)' : (item ? '#2a2a3a' : '#1a1a22'), 
                   border: `1px solid ${isSelected ? '#fff' : (item ? (RARITY_COLORS[item.rarity as Rarity] || '#444') : '#222')}` 
                }}
                draggable={!isTouchDevice && !!item}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', i.toString());
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const fromIndex = parseInt(e.dataTransfer.getData('text/plain'), 10);
                  if (!isNaN(fromIndex)) {
                     engine.swapItems(fromIndex, i);
                  }
                }}
                onTouchStart={(e) => startPress(i, e)}
                onTouchEnd={(e) => endPress(i, e)}
                onTouchCancel={(e) => cancelPress(i, e)}
                onClick={() => { if (!isTouchDevice) handleSlotClick(i); }}>
                {isHotbar && <span style={{ position: 'absolute', top: 1, left: 2, fontSize: 7, color: 'rgba(255,255,255,0.3)', ...MONO }}>{i + 1}</span>}
                {item && <>
                  <span style={{ fontSize: '16px', lineHeight: 1 }}>{(ITEM_ICONS as any)[item.type] || '❔'}</span>
                  <span style={{ position: 'absolute', bottom: 1, right: 2, fontSize: '7px', color: '#ccc', ...MONO, textShadow: '0 0 2px #000' }}>{item.count > 1 ? item.count : ''}</span>
                  <span className="absolute -bottom-4 left-1/2 -translate-x-1/2 text-[7px] text-white whitespace-nowrap truncate max-w-[38px] text-center" style={MONO}>{(ITEM_NAMES as any)[item.type] || item.type}</span>
                </>}
              </div>
            );
          })}
        </div>
        
        <p className="text-center text-xs opacity-60" style={{ ...MONO, color: '#8ac47f' }}>
          {isTouchDevice ? 'Chạm để chọn, giữ lâu để vứt' : 'Chạm/Kéo để di chuyển đồ. Chạm 2 lần để Dùng/Trang bị.'}
        </p>
      </div>
    </div>
  );
}

// --- Crafting Panel ---
function CraftingPanel({ engine, onClose }: { engine: any; onClose: () => void }) {
  if (!engine) return null;
  const station = engine.craftingStation || 'none';
  const recipes = CRAFT_RECIPES.filter(r => !r.station || r.station === station || station === 'crafting_table');

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)' }} onClick={onClose}>
      <div className="p-4 rounded-lg max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto" style={{ background: '#1a1a2a', border: '2px solid #5aac4f' }} onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-3 text-center" style={{ ...MONO, color: GREEN }}>⚒ CRAFTING {station !== 'none' ? `(${station.replace('_', ' ')})` : ''}</h3>
        <div className="space-y-1">
          {recipes.map((r, i) => {
            const can = engine.canCraft(r);
            return (
              <div key={i} className="flex items-center justify-between p-2 rounded cursor-pointer hover:brightness-110 transition-all"
                style={{ background: can ? '#2a3a2a' : '#1a1a22', border: `1px solid ${can ? RARITY_COLORS[r.rarity] : '#222'}`, opacity: can ? 1 : 0.5 }}
                onClick={() => { if (can) { engine.doCraft(r); engine.onUIUpdate?.(); } }}>
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: '14px', lineHeight: 1 }}>{ITEM_ICONS[r.result as keyof typeof ITEM_ICONS] || '❔'}</span>
                  <span style={{ fontSize: '10px', color: RARITY_COLORS[r.rarity], ...MONO }}>{ITEM_NAMES[r.result] || r.result} x{r.count}</span>
                </div>
                <div className="flex gap-1">
                  {r.ingredients.map((ing, j) => (
                    <span key={j} style={{ fontSize: '8px', color: engine.countItem(ing.type) >= ing.count ? '#8c8' : '#c88', ...MONO }}>
                      {ITEM_NAMES[ing.type]?.slice(0, 3) || '?'}:{ing.count}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-center text-xs opacity-40 mt-2" style={{ ...MONO, color: '#8ac47f' }}>Press C to close · Stand near stations for more recipes</p>
      </div>
    </div>
  );
}

// --- Skills Panel ---
function SkillsPanel({ engine, onClose, onUpgrade }: { engine: any; onClose: () => void; onUpgrade: (skill: SkillTree) => void }) {
  if (!engine?.player) return null;
  const p = engine.player;
  const skills = p.skills || {};
  const achievements = engine.achievements || [];
  const trees = [
    { key: SkillTree.Mining, name: '⛏ Mining', desc: 'More drops, faster mining' },
    { key: SkillTree.Combat, name: '⚔ Combat', desc: 'More attack damage' },
    { key: SkillTree.Farming, name: '🌾 Farming', desc: 'Better crops & fishing' },
    { key: SkillTree.Crafting, name: '🔨 Crafting', desc: 'Unlock new recipes' },
  ];

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)' }} onClick={onClose}>
      <div className="p-4 rounded-lg max-w-sm w-full mx-4 max-h-[80vh] overflow-y-auto" style={{ background: '#1a1a2a', border: '2px solid #5aac4f' }} onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-3 text-center" style={{ ...MONO, color: GREEN }}>⭐ SKILLS</h3>
        <div className="mb-3 text-center" style={{ ...MONO, color: '#4af', fontSize: '11px' }}>Level {p.level} (Available: {p.level})</div>
        <div className="space-y-2 mb-4">
          {trees.map(t => (
            <div key={t.key} className="p-2 rounded" style={{ background: '#222', border: '1px solid #333' }}>
              <div className="flex justify-between items-center">
                <span style={{ fontSize: '11px', ...MONO, color: '#ccc' }}>{t.name}</span>
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: '10px', ...MONO, color: '#4af' }}>Lv {Math.floor(skills[t.key] || 0)}</span>
                  <button onClick={() => onUpgrade(t.key)} className="px-2 py-0.5 rounded bg-[#2a3a2a] border border-[#5aac4f] text-xs" style={MONO}>+</button>
                </div>
              </div>
              <p style={{ fontSize: '9px', ...MONO, color: '#888', marginTop: 2 }}>{t.desc}</p>
            </div>
          ))}
        </div>
        <h4 className="text-sm font-bold mb-2" style={{ ...MONO, color: '#d4b440' }}>🏅 Achievements</h4>
        <div className="grid grid-cols-2 gap-1">
          {achievements.map((a: any, i: number) => (
            <div key={i} className="p-1.5 rounded" style={{ background: a.unlocked ? '#2a3a2a' : '#1a1a1a', border: `1px solid ${a.unlocked ? '#5a5' : '#222'}`, opacity: a.unlocked ? 1 : 0.4 }}>
              <span style={{ fontSize: '8px', ...MONO, color: a.unlocked ? '#ccc' : '#555' }}>{a.icon} {a.name}</span>
            </div>
          ))}
        </div>
        <p className="text-center text-xs opacity-40 mt-2" style={{ ...MONO, color: '#8ac47f' }}>Press K to close</p>
        <Btn onClick={onClose} small color="#555">← BACK</Btn>
      </div>
    </div>
  );
}

function DailyPanel({ engine, onClose, onClaimLogin, onClaimQuest, onSpin }: {
  engine: any; onClose: () => void; onClaimLogin: () => void; onClaimQuest: (id: string) => void; onSpin: () => number;
}) {
  if (!engine?.player) return null;
  const streak = engine.dailyStreak as number;
  const dayInCycle = ((streak - 1) % 7) + 1;
  const claimedToday = !!engine.dailyLoginClaimedToday;
  const quests: { id: string; progress: number; claimed: boolean; bonus?: number }[] = engine.dailyQuests || [];
  const allDone = quests.length > 0 && quests.every(q => q.claimed);
  const comebackDays: number = engine.dailyComebackDays || 0;
  const spinUsed = !!engine.dailySpinUsed;

  const [spinning, setSpinning] = useState(false);
  const [spinHighlight, setSpinHighlight] = useState(-1);
  const [timeLeft, setTimeLeft] = useState(() => engine.msUntilDailyReset?.() ?? 0);
  useEffect(() => {
    const iv = setInterval(() => setTimeLeft(engine.msUntilDailyReset?.() ?? 0), 1000);
    return () => clearInterval(iv);
  }, [engine]);
  const fmtCountdown = (ms: number) => {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = String(Math.floor(total / 3600)).padStart(2, '0');
    const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  };
  const urgent = timeLeft < 3600000; // last hour before reset
  const doSpin = () => {
    if (spinning || spinUsed) return;
    setSpinning(true);
    let ticks = 0;
    const totalTicks = 18;
    const interval = setInterval(() => {
      setSpinHighlight(h => (h + 1) % LUCKY_SPIN_PRIZES.length);
      ticks++;
      if (ticks >= totalTicks) {
        clearInterval(interval);
        const finalIdx = onSpin();
        if (finalIdx >= 0) setSpinHighlight(finalIdx);
        setSpinning(false);
      }
    }, 90);
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)' }} onClick={onClose}>
      <div className="p-4 rounded-lg max-w-sm w-full mx-4 max-h-[85vh] overflow-y-auto" style={{ background: '#1a1a2a', border: '2px solid #d4b440' }} onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-1 text-center" style={{ ...MONO, color: '#d4b440' }}>📅 ĐIỂM DANH & NHIỆM VỤ NGÀY</h3>
        <p className="text-center mb-3" style={{ ...MONO, fontSize: '10px', color: '#8ac47f' }}>Chuỗi điểm danh: {streak} ngày liên tiếp</p>

        {!claimedToday && streak >= 2 && (
          <div className="mb-3 p-2 rounded text-center animate-pulse" style={{ background: '#3a1515', border: '1px solid #ff5555' }}>
            <span style={{ ...MONO, fontSize: '11px', color: '#ff8888', fontWeight: 'bold' }}>
              ⚠️ SẮP MẤT CHUỖI {streak} NGÀY!
            </span>
            <p style={{ ...MONO, fontSize: '9px', color: '#ffb3b3', marginTop: 2 }}>
              Không điểm danh trước khi hết giờ hôm nay, chuỗi sẽ về lại Ngày 1 — mất hết tiến độ đã tích lũy.
            </p>
          </div>
        )}
        <div className="mb-3 p-2 rounded text-center" style={{ background: urgent ? '#3a1515' : '#1a1a28', border: `1px solid ${urgent ? '#ff5555' : '#3a3a4a'}` }}>
          <span style={{ ...MONO, fontSize: '10px', color: urgent ? '#ff8888' : '#ccc' }}>
            ⏳ {allDone && claimedToday && spinUsed ? 'Nhiệm vụ mới sau' : 'Ưu đãi hôm nay hết hạn sau'}: <b style={{ color: urgent ? '#ff5555' : '#ffe060' }}>{fmtCountdown(timeLeft)}</b>
          </span>
          {!claimedToday && <p style={{ ...MONO, fontSize: '9px', color: '#ff9a9a', marginTop: 2 }}>⚠ Đừng bỏ lỡ phần thưởng điểm danh hôm nay!</p>}
        </div>

        {comebackDays > 0 && (
          <div className="mb-3 p-2 rounded text-center animate-pulse" style={{ background: '#2a1a2a', border: '1px solid #ff66cc' }}>
            <span style={{ ...MONO, fontSize: '10px', color: '#ff9ade' }}>👋 Chào mừng bạn quay lại sau {comebackDays} ngày! Điểm danh ngay để nhận quà đặc biệt.</span>
          </div>
        )}

        <div className="flex justify-between gap-1 mb-2">
          {DAILY_LOGIN_REWARDS.map(r => {
            const isToday = r.day === dayInCycle;
            const isPast = r.day < dayInCycle || (r.day === dayInCycle && claimedToday);
            return (
              <div key={r.day} className="flex-1 flex flex-col items-center p-1 rounded"
                style={{
                  background: isToday ? '#3a2f10' : isPast ? '#1e2a1e' : '#151520',
                  border: `1px solid ${isToday ? '#d4b440' : isPast ? '#3a5a3a' : '#2a2a35'}`,
                }}>
                <span style={{ ...MONO, fontSize: '8px', color: isToday ? '#ffe060' : '#888' }}>Ngày {r.day}</span>
                <span style={{ fontSize: '14px' }}>{isPast ? '✅' : isToday ? '🎁' : '🔒'}</span>
                <span style={{ ...MONO, fontSize: '7px', color: '#aaa' }}>{r.coins}xu</span>
              </div>
            );
          })}
        </div>
        <div className="mb-4">
          <Btn onClick={onClaimLogin} color={claimedToday ? '#444' : '#d4b440'}>
            {claimedToday ? '✓ ĐÃ ĐIỂM DANH HÔM NAY' : `🎁 NHẬN THƯỞNG: ${DAILY_LOGIN_REWARDS[dayInCycle - 1]?.label}`}
          </Btn>
        </div>

        <h4 className="text-sm font-bold mb-2" style={{ ...MONO, color: '#ffb060' }}>🎰 Vòng Quay May Mắn (miễn phí, 1 lần/ngày)</h4>
        <div className="grid grid-cols-4 gap-1 mb-2">
          {LUCKY_SPIN_PRIZES.map((p, i) => (
            <div key={i} className="flex flex-col items-center p-1 rounded" style={{
              background: spinHighlight === i ? '#3a2f10' : '#181822',
              border: `1px solid ${spinHighlight === i ? '#ffb060' : '#2a2a35'}`,
              transition: 'background 0.05s, border 0.05s',
            }}>
              <span style={{ fontSize: '16px' }}>{p.icon}</span>
              <span style={{ ...MONO, fontSize: '6px', color: '#999', textAlign: 'center' }}>{p.label}</span>
            </div>
          ))}
        </div>
        <div className="mb-4">
          <Btn onClick={doSpin} color={spinUsed ? '#444' : '#ffb060'}>
            {spinUsed ? '✓ ĐÃ QUAY HÔM NAY' : spinning ? '🎰 Đang quay...' : '🎰 QUAY MIỄN PHÍ'}
          </Btn>
        </div>

        <h4 className="text-sm font-bold mb-2" style={{ ...MONO, color: '#4af' }}>📜 Nhiệm vụ hôm nay {allDone && '— Hoàn thành! 🎉'}</h4>

        {(() => {
          const claimedCount = quests.filter(q => q.claimed).length;
          const total = quests.length || 3;
          const overallPct = Math.round((claimedCount / total) * 100);
          const oneLeft = !allDone && claimedCount === total - 1; // exactly 1 quest away from the bonus
          return (
            <div className="mb-3 p-2 rounded" style={{ background: '#181822', border: `1px solid ${oneLeft ? '#ffcc33' : '#2a2a35'}` }}>
              <div className="flex justify-between items-center mb-1">
                <span style={{ ...MONO, fontSize: '9px', color: '#ccc' }}>Tiến độ hôm nay</span>
                <span style={{ ...MONO, fontSize: '10px', color: oneLeft ? '#ffcc33' : '#4af', fontWeight: 'bold' }}>{claimedCount}/{total}</span>
              </div>
              <div className="w-full h-2 rounded" style={{ background: '#111' }}>
                <div className={`h-full rounded ${oneLeft ? 'animate-pulse' : ''}`}
                  style={{ width: `${overallPct}%`, background: allDone ? '#5aff7a' : oneLeft ? '#ffcc33' : '#d4b440', transition: 'width 0.3s' }} />
              </div>
              {oneLeft && (
                <p className="text-center mt-1.5 animate-pulse" style={{ ...MONO, fontSize: '9px', color: '#ffe060' }}>
                  🔥 Chỉ còn 1 nhiệm vụ nữa là xong hết hôm nay!
                </p>
              )}
            </div>
          );
        })()}

        <div className="space-y-2 mb-2">
          {quests.map(dq => {
            const def = DAILY_QUEST_POOL.find(d => d.id === dq.id);
            if (!def) return null;
            const done = dq.progress >= def.target;
            const pct = Math.min(100, Math.round((dq.progress / def.target) * 100));
            const almostDone = !done && pct >= 75; // "90%-done progress bar" nudge on the quest itself
            return (
              <div key={dq.id} className="p-2 rounded" style={{ background: '#222', border: `1px solid ${dq.claimed ? '#3a5a3a' : almostDone ? '#d4b440' : '#333'}` }}>
                <div className="flex justify-between items-center mb-1">
                  <span style={{ ...MONO, fontSize: '10px', color: '#ccc' }}>
                    {def.icon} {def.desc}
                    {!!dq.bonus && !dq.claimed && (
                      <span style={{ color: '#ffcc33' }} title="Tặng sẵn tiến độ khi nhận nhiệm vụ"> 🎁+{dq.bonus}</span>
                    )}
                  </span>
                  <span style={{ ...MONO, fontSize: '9px', color: almostDone ? '#ffe060' : '#4af' }}>{Math.min(dq.progress, def.target)}/{def.target}</span>
                </div>
                <div className="w-full h-1.5 rounded mb-1.5" style={{ background: '#111' }}>
                  <div className={`h-full rounded ${almostDone ? 'animate-pulse' : ''}`} style={{ width: `${pct}%`, background: done ? '#5aff7a' : almostDone ? '#ffcc33' : '#d4b440' }} />
                </div>
                <button onClick={() => onClaimQuest(dq.id)} disabled={!done || dq.claimed}
                  className="w-full py-1 rounded text-center"
                  style={{ ...MONO, fontSize: '9px', color: '#fff',
                    background: dq.claimed ? '#333' : done ? '#2a6a3a' : '#2a2a2a',
                    border: `1px solid ${dq.claimed ? '#444' : done ? '#5aff7a' : '#333'}`,
                    opacity: !done && !dq.claimed ? 0.5 : 1, cursor: done && !dq.claimed ? 'pointer' : 'default' }}>
                  {dq.claimed ? `✓ Đã nhận (+${def.rewardCoins} xu)` : done ? `NHẬN THƯỞNG (+${def.rewardCoins} xu, +${def.rewardXp} XP)` : almostDone ? `Sắp xong rồi! (${pct}%)` : 'Đang thực hiện...'}
                </button>
              </div>
            );
          })}
        </div>
        <div className="p-2 rounded text-center mb-1" style={{ background: allDone ? '#1e2a1e' : '#221a10', border: `1px solid ${allDone ? '#5aff7a' : '#4a3a1a'}` }}>
          <span style={{ ...MONO, fontSize: '8px', color: allDone ? '#8ac47f' : '#c9a86a' }}>
            {allDone ? '✅ Đã mở khóa: ' : '🔒 Xong cả 3 nhiệm vụ để mở khóa: '}Linh Dược Cổ Đại 🧪
          </span>
        </div>
        <p className="text-center opacity-40 mb-1" style={{ ...MONO, fontSize: '9px', color: '#ccc' }}>Nhiệm vụ, điểm danh &amp; vòng quay làm mới mỗi ngày lúc 00:00</p>
        <Btn onClick={onClose} small color="#555">← ĐÓNG</Btn>
      </div>
    </div>
  );
}

function PetPanel({ engine, onClose }: { engine: any; onClose: () => void }) {
  const player = engine?.player;
  const [nameInput, setNameInput] = useState('');
  const [editing, setEditing] = useState(false);

  if (!player) return null;

  if (!player.hasPet) {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)' }} onClick={onClose}>
        <div className="p-5 rounded-lg max-w-xs w-full mx-4 text-center" style={{ background: '#1a1a2a', border: '2px solid #5aac4f' }} onClick={e => e.stopPropagation()}>
          <p style={{ fontSize: '32px' }}>🐾</p>
          <h3 className="text-base font-bold mb-2" style={{ ...MONO, color: GREEN }}>CHƯA CÓ THÚ CƯNG</h3>
          <p className="mb-4" style={{ ...MONO, fontSize: '11px', color: '#ccc' }}>
            Hãy nói chuyện với Trưởng Lão Bân (villager đầu tiên) để nhận thú cưng đồng hành!
          </p>
          <Btn onClick={onClose} small color="#555">← ĐÓNG</Btn>
        </div>
      </div>
    );
  }

  const info = PET_INFO[player.petType as keyof typeof PET_INFO];
  const name: string = player.petName || info.name;
  const evolved = !!player.petEvolved;
  const level = player.petLevel;
  const xpNeed = 20 + level * 15;
  const pct = Math.max(0, Math.min(1, player.petXp / xpNeed));

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)' }} onClick={onClose}>
      <div className="p-4 rounded-lg max-w-xs w-full mx-4" style={{ background: '#1a1a2a', border: `2px solid ${evolved ? '#ffe060' : '#5aac4f'}` }} onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-1 text-center" style={{ ...MONO, color: evolved ? '#ffe060' : GREEN }}>
          {evolved ? '👑 ' : '🐾 '}{name}
        </h3>
        <p className="text-center mb-3" style={{ ...MONO, fontSize: '10px', color: '#8ac47f' }}>
          {info.name} · Cấp {level}{evolved ? ' · Đã tiến hóa' : ''}
        </p>

        <div className="mb-3">
          <div className="flex justify-between mb-1" style={{ ...MONO, fontSize: '10px', color: '#ccc' }}>
            <span>XP</span><span>{Math.floor(player.petXp)}/{xpNeed}</span>
          </div>
          <div className="w-full h-2 rounded" style={{ background: '#111' }}>
            <div className="h-full rounded" style={{ width: `${pct * 100}%`, background: evolved ? '#ffe060' : '#5aff7a' }} />
          </div>
          {!evolved && (
            <p className="mt-1" style={{ ...MONO, fontSize: '9px', color: '#888' }}>
              Tiến hóa ở cấp 10 ({10 - level > 0 ? `còn ${10 - level} cấp` : 'sắp tới!'})
            </p>
          )}
        </div>

        {editing ? (
          <div className="mb-3">
            <input
              autoFocus
              value={nameInput}
              onChange={e => setNameInput(e.target.value.slice(0, 16))}
              onKeyDown={e => { if (e.key === 'Enter' && nameInput.trim()) { engine.renamePet(nameInput.trim()); setEditing(false); } }}
              placeholder="Tên mới..."
              className="w-full mb-2 px-3 py-2 rounded-lg text-center outline-none"
              style={{ ...MONO, background: '#0d0d15', color: '#fff', border: '2px solid #444', fontSize: '13px' }}
            />
            <div className="flex gap-2">
              <button onClick={() => { if (nameInput.trim()) { engine.renamePet(nameInput.trim()); } setEditing(false); }}
                className="flex-1 py-1.5 rounded-lg font-bold text-xs" style={{ ...MONO, background: '#2a4a2a', color: '#fff', border: '1px solid #5aac4f' }}>
                ✓ Xác nhận
              </button>
              <button onClick={() => setEditing(false)} className="flex-1 py-1.5 rounded-lg font-bold text-xs"
                style={{ ...MONO, background: '#2a2a3a', color: '#fff', border: '1px solid #555' }}>
                Hủy
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => { setNameInput(name); setEditing(true); }} className="w-full mb-2 py-2 rounded-lg font-bold text-sm"
            style={{ ...MONO, background: '#2a2a3a', color: '#fff', border: '1px solid #555' }}>
            ✏️ Đổi tên
          </button>
        )}

        <button onClick={() => engine.feedPet()} className="w-full mb-3 py-2 rounded-lg font-bold text-sm"
          style={{ ...MONO, background: '#3a2a1a', color: '#fff', border: '1px solid #d4934a' }}>
          🍖 Cho ăn (dùng thức ăn tốt nhất trong túi đồ)
        </button>

        <Btn onClick={onClose} small color="#555">← ĐÓNG</Btn>
      </div>
    </div>
  );
}

function BestiaryPanel({ engine, onClose }: { engine: any; onClose: () => void }) {
  if (!engine?.player) return null;
  const bestiary: Record<string, number> = engine.bestiary || {};
  const enemyEntries = Object.entries(ENEMY_INFO);
  const animalEntries = Object.entries(ANIMAL_INFO);
  const total = enemyEntries.length + animalEntries.length;
  const discovered = Object.keys(bestiary).length;

  const renderEntry = ([key, info]: [string, { name: string; icon: string }]) => {
    const count = bestiary[key] ?? 0;
    const found = count > 0;
    return (
      <div key={key} className="flex flex-col items-center p-1.5 rounded" style={{
        background: found ? '#1e2a1e' : '#15151f', border: `1px solid ${found ? '#3a5a3a' : '#26262f'}`,
      }}>
        <span style={{ fontSize: '18px', filter: found ? 'none' : 'brightness(0)', opacity: found ? 1 : 0.5 }}>{found ? info.icon : '❓'}</span>
        <span style={{ ...MONO, fontSize: '7px', color: found ? '#ccc' : '#555', textAlign: 'center' }}>{found ? info.name : '???'}</span>
        {found && <span style={{ ...MONO, fontSize: '7px', color: '#4af' }}>x{count}</span>}
      </div>
    );
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)' }} onClick={onClose}>
      <div className="p-4 rounded-lg max-w-sm w-full mx-4 max-h-[85vh] overflow-y-auto" style={{ background: '#1a1a2a', border: '2px solid #4af' }} onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-1 text-center" style={{ ...MONO, color: '#4af' }}>📖 SỔ TAY SINH VẬT</h3>
        <p className="text-center mb-3" style={{ ...MONO, fontSize: '10px', color: '#8ac47f' }}>Đã khám phá: {discovered}/{total}</p>
        <div className="w-full h-1.5 rounded mb-3" style={{ background: '#111' }}>
          <div className="h-full rounded" style={{ width: `${Math.round((discovered / total) * 100)}%`, background: '#5aff7a' }} />
        </div>
        <h4 className="text-sm font-bold mb-2" style={{ ...MONO, color: '#e08080' }}>⚔️ Quái vật</h4>
        <div className="grid grid-cols-4 gap-1.5 mb-3">{enemyEntries.map(renderEntry)}</div>
        <h4 className="text-sm font-bold mb-2" style={{ ...MONO, color: '#8ac47f' }}>🐇 Động vật</h4>
        <div className="grid grid-cols-4 gap-1.5 mb-3">{animalEntries.map(renderEntry)}</div>
        <p className="text-center opacity-60 mb-2" style={{ ...MONO, fontSize: '9px', color: '#ccc' }}>Giết mỗi loại sinh vật lần đầu để nhận +15 xu và mở khóa thành tựu!</p>
        <Btn onClick={onClose} small color="#555">← ĐÓNG</Btn>
      </div>
    </div>
  );
}

// --- Equipment Upgrade Panel ---
function UpgradePanel({ engine, onClose }: { engine: any; onClose: () => void }) {
  const player = engine?.player;
  const [selectedSlot, setSelectedSlot] = useState<'weapon' | 'helm' | 'chest' | 'accessory'>('weapon');

  if (!player) return null;

  const slotNames = {
    weapon: 'Vũ khí ⚔️',
    helm: 'Nón bảo hộ 🪖',
    chest: 'Áo giáp 👕',
    accessory: 'Phụ kiện 💍',
  };

  const item = player.equipment[selectedSlot];
  const currentLvl = item?.upgradeLevel || 0;

  // Determine cost
  const coinsCost = 10 + currentLvl * 10;
  let reqType = ItemType.Wood;
  if (item) {
    if (item.type.includes('Gold')) reqType = ItemType.Gold;
    else if (item.type.includes('Iron')) reqType = ItemType.Iron;
    else if (item.type.includes('Crystal') || item.type === ItemType.MagicWand) reqType = ItemType.Crystal;
    else if (item.type.includes('Ruby') || item.type === ItemType.Sword) reqType = ItemType.Ruby;
    else if (item.type.includes('Sapphire')) reqType = ItemType.Sapphire;
    else if (item.type.includes('Leather')) reqType = ItemType.Plank;
  }
  const reqCount = 3 + currentLvl * 2;
  const haveRes = engine.countItem(reqType);
  const successChance = currentLvl < 3 ? 100 : currentLvl < 5 ? 80 : currentLvl < 7 ? 65 : 50;

  const handleUpgrade = () => {
    engine.upgradeEquipment(selectedSlot);
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)' }} onClick={onClose}>
      <div className="p-4 rounded-lg max-w-sm w-full mx-4" style={{ background: '#1a1a2a', border: '2px solid #ffe060' }} onClick={e => e.stopPropagation()}>
        <h3 className="text-base font-bold mb-3 text-center" style={{ ...MONO, color: '#ffe060' }}>✨ CƯỜNG HÓA TRANG BỊ ✨</h3>
        
        {/* Slot selector tabs */}
        <div className="grid grid-cols-4 gap-1 mb-4">
          {(['weapon', 'helm', 'chest', 'accessory'] as const).map(slot => {
            const active = selectedSlot === slot;
            const equippedItem = player.equipment[slot];
            return (
              <button key={slot} onClick={() => setSelectedSlot(slot)}
                className={`p-1.5 rounded text-[10px] font-bold text-center border transition-all ${
                  active ? 'border-[#ffe060] bg-[#ffd7001a] text-white' : 'border-gray-700 bg-[#111] text-gray-400'
                }`} style={MONO}>
                <div className="text-base mb-0.5">{slot === 'weapon' ? '⚔️' : slot === 'helm' ? '🪖' : slot === 'chest' ? '👕' : '💍'}</div>
                <div>{equippedItem ? `+${equippedItem.upgradeLevel || 0}` : 'Trống'}</div>
              </button>
            );
          })}
        </div>

        {/* Selected slot info */}
        <div className="rounded-lg p-3 mb-4 space-y-2.5" style={{ background: '#111', border: '1px solid #333' }}>
          <p className="text-center font-bold text-xs" style={{ ...MONO, color: GREEN }}>
            {slotNames[selectedSlot]}
          </p>

          {item ? (
            <div className="space-y-2">
              <div className="text-center font-bold text-xs" style={{ ...MONO, color: '#fff' }}>
                {ITEM_NAMES[item.type as ItemType]} <span className="text-[#ffe060]">+{currentLvl}</span>
              </div>
              
              {/* Stat comparison */}
              <div className="flex justify-around items-center py-1 bg-[#1a1a25] rounded border border-gray-800" style={MONO}>
                <div className="text-center text-[10px]">
                  <span className="text-gray-400 block text-[8px]">Hiện tại</span>
                  <span className="text-white font-bold text-[10px]">
                    {selectedSlot === 'weapon' ? `ATK +${(currentLvl * 2)}` : selectedSlot === 'chest' ? `DEF +${(currentLvl * 2)}` : selectedSlot === 'helm' ? `DEF +${currentLvl}` : `ALL +${currentLvl}`}
                  </span>
                </div>
                <div className="text-[#ffe060] text-xs font-bold">➔</div>
                <div className="text-center text-[10px]">
                  <span className="text-gray-400 block text-[8px]">Tiếp theo</span>
                  {currentLvl < 10 ? (
                    <span className="text-[#5aff7a] font-bold text-[10px]">
                      {selectedSlot === 'weapon' ? `ATK +${((currentLvl + 1) * 2)}` : selectedSlot === 'chest' ? `DEF +${((currentLvl + 1) * 2)}` : selectedSlot === 'helm' ? `DEF +${currentLvl + 1}` : `ALL +${currentLvl + 1}`}
                    </span>
                  ) : (
                    <span className="text-gray-500 font-bold text-[10px]">MAX</span>
                  )}
                </div>
              </div>

              {currentLvl < 10 ? (
                <>
                  {/* Cost list */}
                  <div className="space-y-1" style={MONO}>
                    <p style={{ fontSize: '10px', color: '#aaa' }}>Nguyên liệu yêu cầu:</p>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-gray-300">💰 Xu Vàng</span>
                      <span style={{ color: player.coins >= coinsCost ? '#8f8' : '#f88' }}>
                        {player.coins}/{coinsCost}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-gray-300">📦 {ITEM_NAMES[reqType] || reqType}</span>
                      <span style={{ color: haveRes >= reqCount ? '#8f8' : '#f88' }}>
                        {haveRes}/{reqCount}
                      </span>
                    </div>
                  </div>

                  {/* Success Chance */}
                  <div className="flex justify-between items-center border-t border-gray-800 pt-1.5 text-[11px]" style={MONO}>
                    <span className="text-gray-400">Tỉ lệ thành công:</span>
                    <span className="font-bold" style={{ color: successChance >= 80 ? '#5aff7a' : successChance >= 65 ? '#ffd700' : '#ff4444' }}>
                      {successChance}%
                    </span>
                  </div>
                  {currentLvl >= 5 && (
                    <p className="text-[9px] text-[#ff8844] text-center italic" style={MONO}>
                      ⚠️ Thất bại có rủi ro giảm cấp trang bị!
                    </p>
                  )}
                </>
              ) : (
                <p className="text-[#ffe060] font-bold text-xs text-center py-2" style={MONO}>
                  ✨ TRANG BỊ ĐÃ ĐẠT CẤP TỐI ĐA! ✨
                </p>
              )}
            </div>
          ) : (
            <div className="py-8 text-center text-gray-500 text-xs" style={MONO}>
              Chưa trang bị vật phẩm ở ô này.<br/>Hãy mở balo mang đồ vào trước!
            </div>
          )}
        </div>

        {item && currentLvl < 10 && (
          <Btn onClick={handleUpgrade} color="#ffe060">⚡ CƯỜNG HÓA</Btn>
        )}
        <Btn onClick={onClose} small color="#555">← QUAY LẠI</Btn>
      </div>
    </div>
  );
}

// --- Lucky Spin Wheel Panel ---
function LuckySpinPanel({ engine, onClose }: { engine: any; onClose: () => void }) {
  const player = engine?.player;
  const [isSpinning, setIsSpinning] = useState(false);
  const [angle, setAngle] = useState(0);
  const [winner, setWinner] = useState<number | null>(null);

  if (!player) return null;

  const slices = [
    { name: '5 Sắt', icon: '🔩', color: '#4a4a5a' },
    { name: '50 Xu', icon: '💰', color: '#d4b440' },
    { name: '10 Gỗ', icon: '🪵', color: '#8a5a3a' },
    { name: '3 Hồng Ngọc', icon: '💎', color: '#e03030' },
    { name: '1 Trượng Phép', icon: '🪄', color: '#a050f0' },
    { name: '3 Thuốc Chạy', icon: '⚡', color: '#30b0e0' },
    { name: '3 Thuốc Máu', icon: '❤️', color: '#e03050' },
    { name: '1 Phù Điêu', icon: '🧿', color: '#3060e0' },
  ];

  const handleSpin = () => {
    if (isSpinning) return;
    const winningIndex = engine.spinLuckyWheelPaid();
    if (winningIndex === null) return; // not enough coins

    setIsSpinning(true);
    setWinner(null);

    // Calculate rotation angle
    const sliceAngle = 360 / 8;
    const baseTarget = 270 - (winningIndex * sliceAngle) - (sliceAngle / 2);
    const totalRotation = 2880 + baseTarget;

    setAngle(totalRotation);

    let clickTimeout = 80;
    const clickSound = () => {
      if (winner !== null) return;
      SFX.spin();
      clickTimeout = clickTimeout * 1.09;
      if (clickTimeout < 800) {
        setTimeout(clickSound, clickTimeout);
      }
    };
    setTimeout(clickSound, 100);

    setTimeout(() => {
      setIsSpinning(false);
      setWinner(winningIndex);
      engine.claimSpinPrizePaid(winningIndex);
    }, 3500);
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)' }} onClick={onClose}>
      <div className="p-4 rounded-lg max-w-sm w-full mx-4 flex flex-col items-center" style={{ background: '#1a1a2a', border: '2px solid #5aac4f' }} onClick={e => e.stopPropagation()}>
        <h3 className="text-base font-bold mb-1 text-center" style={{ ...MONO, color: GREEN }}>🎰 VÒNG QUAY MAY MẮN</h3>
        <p className="text-center text-[10px] mb-4" style={{ ...MONO, color: '#aaa' }}>
          Tốn 15 Xu một lượt. Hãy thử vận may của bạn!
        </p>

        {/* The Wheel Stage */}
        <div className="relative w-56 h-56 mb-5 flex items-center justify-center">
          {/* Top Pointer Arrow */}
          <div className="absolute top-0 z-20 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-red-500 filter drop-shadow-md" style={{ transform: 'translateY(-10px)' }} />

          {/* Wheel Body */}
          <div className="w-48 h-48 rounded-full border-4 border-gray-700 overflow-hidden relative shadow-2xl"
            style={{
              transform: `rotate(${angle}deg)`,
              transition: isSpinning ? 'transform 3.5s cubic-bezier(0.12, 0.8, 0.3, 1)' : 'none',
              background: '#222',
            }}>
            {/* Draw Slices */}
            {slices.map((slice, idx) => {
              const rotateDeg = idx * 45;
              return (
                <div key={idx} className="absolute inset-0"
                  style={{
                    transform: `rotate(${rotateDeg}deg)`,
                    clipPath: 'polygon(50% 50%, 100% 15%, 100% 85%)',
                    background: slice.color,
                  }}>
                  {/* Icon & text */}
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center justify-center"
                    style={{
                      transform: 'rotate(90deg)',
                      fontSize: '10px',
                      fontFamily: 'monospace',
                      fontWeight: 'bold',
                      color: '#fff',
                    }}>
                    <span className="text-base leading-none mb-0.5">{slice.icon}</span>
                    <span className="text-[7px] leading-none text-center whitespace-nowrap">{slice.name}</span>
                  </div>
                </div>
              );
            })}
            {/* Center Cap */}
            <div className="absolute inset-1/2 w-8 h-8 rounded-full bg-[#111] border-2 border-[#5aac4f] -translate-x-1/2 -translate-y-1/2 z-10 flex items-center justify-center shadow-md">
              <div className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
            </div>
          </div>
        </div>

        {/* Winner Celebration */}
        {winner !== null && (
          <div className="mb-4 text-center animate-bounce">
            <p className="text-xs text-gray-400" style={MONO}>Chúc mừng! Bạn đã nhận được:</p>
            <p className="text-sm font-bold text-[#ffe060] flex items-center justify-center gap-1.5" style={MONO}>
              <span className="text-lg">{slices[winner].icon}</span>
              <span>{slices[winner].name}</span>
            </p>
          </div>
        )}

        <div className="w-full space-y-1.5">
          <button onClick={handleSpin} disabled={isSpinning || player.coins < 15}
            className="w-full py-2.5 rounded font-bold transition-transform active:scale-95 text-xs tracking-wider"
            style={{
              ...MONO,
              background: isSpinning ? '#333' : player.coins >= 15 ? '#5aac4f' : '#aa4f4f',
              color: '#fff',
              border: '2px solid #fff',
              opacity: isSpinning ? 0.65 : 1,
            }}>
            {isSpinning ? '🎰 ĐANG QUAY...' : `🎰 QUAY NGAY (15 Xu)`}
          </button>
          
          <button onClick={onClose} disabled={isSpinning}
            className="w-full py-1.5 rounded text-gray-400 hover:text-white bg-[#222] border border-gray-800 text-[10px]"
            style={MONO}>
            ĐÓNG
          </button>
        </div>
      </div>
    </div>
  );
}

// --- NPC Dialogue Panel ---
function DialogPanel({ engine, onClose }: { engine: any; onClose: () => void }) {
  const npc = engine?.dialogNPC;
  if (!npc) return null;
  const state: 'locked' | 'active' | 'done' = engine.getNpcState(npc);
  const lines: string[] = engine.getNpcDialogueLines(npc);
  const canTurnIn = engine.canTurnInNpc(npc);
  const roleIcon = npc.type === 'elder' ? '🧓' : npc.type === 'blacksmith' ? '🔨' : npc.type === 'merchant' ? '💰'
    : npc.type === 'alchemist' ? '🧪' : npc.type === 'queen' ? '❄️' : npc.type === 'villager' ? '🧑‍🌾' : '🛡️';

  return (
    <div className="absolute inset-0 z-30 flex items-end sm:items-center justify-center" style={{ background: 'rgba(0,0,0,0.55)' }} onClick={onClose}>
      <div className="p-4 rounded-lg max-w-md w-full mx-4 mb-4 sm:mb-0" style={{ background: '#1a1a2a', border: '2px solid #5aac4f' }} onClick={e => e.stopPropagation()}>
        <h3 className="text-base font-bold mb-2 flex items-center gap-2 justify-center" style={{ ...MONO, color: GREEN }}>
          <span>{roleIcon}</span><span>{npc.name}</span>
        </h3>
        <div className="rounded-lg p-3 mb-3 space-y-1.5" style={{ background: '#111', border: '1px solid #333' }}>
          {lines.map((l, i) => (
            <p key={i} style={{ ...MONO, fontSize: '11px', color: '#ddd', lineHeight: 1.5 }}>{l}</p>
          ))}
        </div>
        {state === 'active' && npc.id !== 'knight' && npc.id !== 'queen' && (
          <QuestProgress engine={engine} npc={npc} />
        )}
        {state === 'active' && npc.id === 'knight' && (
          <p className="text-center mb-3" style={{ ...MONO, fontSize: '10px', color: canTurnIn ? '#5aff7a' : '#d4b440' }}>
            {canTurnIn ? '🐉 Rồng đã bị đánh bại!' : 'Nhiệm vụ: Đánh bại Rồng Boss (Lv 5+)'}
          </p>
        )}
        {state === 'active' && npc.id === 'queen' && (
          <p className="text-center mb-3" style={{ ...MONO, fontSize: '10px', color: canTurnIn ? '#5aff7a' : '#d4b440' }}>
            {canTurnIn ? '❄️ Đã chinh phục bóng tối!' : 'Nhiệm vụ: Đánh bại Titan Băng hoặc Chúa Tể Bóng Tối'}
          </p>
        )}
        {canTurnIn && <Btn onClick={() => { engine.turnInNpc(npc); }} color="#4a8abc">✓ HOÀN THÀNH NHIỆM VỤ</Btn>}
        <Btn onClick={onClose} small color="#555">ĐÓNG (T/Esc)</Btn>
      </div>
    </div>
  );
}

function QuestProgress({ engine, npc }: { engine: any; npc: any }) {
  const q = STORY_QUESTS[npc.id as keyof typeof STORY_QUESTS];
  if (!q) return null;
  const have = engine.countItem(q.target);
  const done = have >= q.count;
  return (
    <div className="mb-3 p-2 rounded" style={{ background: done ? '#1a3a1a' : '#2a2a1a', border: `1px solid ${done ? '#5a5' : '#a84'}` }}>
      <p style={{ ...MONO, fontSize: '10px', color: '#d4b440' }}>📜 {q.description}</p>
      <p style={{ ...MONO, fontSize: '10px', color: done ? '#8f8' : '#ccc' }}>
        {ITEM_NAMES[q.target] || q.target}: {have}/{q.count}
      </p>
      <p style={{ ...MONO, fontSize: '9px', color: '#8ac47f' }}>
        Phần thưởng: {ITEM_NAMES[q.reward] || q.reward} x{q.rewardCount}
      </p>
    </div>
  );
}

export default function App() {
  const {
    canvasRef, gameState, score, highScores, uiTick,
    getEngine, startGame, continueGame, hasSave, pauseGame, resumeGame, quitToMenu,
    handleJoystickMove, handleJoystickEnd, handleAttack, handleDodge, handleJump, toggleFullscreen,
    saveGame, talkToNearby, closeDialog, upgradeSkill, claimDailyLogin, claimDailyQuest, spinLuckyWheel,
  } = useGame();
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showFeatures, setShowFeatures] = useState(false);
  const [equippedTitle, setEquippedTitle] = useState<string>('');
  const engine = getEngine();

  // Synchronize equipped legendary title from local storage
  useEffect(() => {
    const title = localStorage.getItem('phatcraft_selected_title') || '';
    setEquippedTitle(title);
    
    const interval = setInterval(() => {
      const stored = localStorage.getItem('phatcraft_selected_title') || '';
      if (stored !== equippedTitle) {
        setEquippedTitle(stored);
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [equippedTitle]);

  useEffect(() => {
    // Only 'ontouchstart'/maxTouchPoints checks false-positive on many laptops and desktop
    // monitors that simply have a touchscreen — the person is still using mouse + keyboard there.
    // That misfire was hiding the "Z"/"SHIFT"/"SPACE" keyboard hints on those machines. Requiring
    // the primary pointer to also be coarse with no hover (i.e. a finger is the main input, like
    // on a phone/tablet) makes the check reflect how the person is actually playing.
    const hasTouchSupport = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const touchIsPrimaryInput = window.matchMedia?.('(pointer: coarse) and (hover: none)').matches ?? false;
    setIsTouchDevice(hasTouchSupport && touchIsPrimaryInput);
  }, []);

  // Force re-render on uiTick
  const showInv = engine?.showInventory && gameState === GameState.Playing;
  const showCraft = engine?.showCrafting && gameState === GameState.Playing;
  const showSkills = engine?.showSkills && gameState === GameState.Playing;
  const showDaily = engine?.showDaily && gameState === GameState.Playing;
  const showBestiary = engine?.showBestiary && gameState === GameState.Playing;
  const showPet = engine?.showPet && gameState === GameState.Playing;
  const showUpgrade = engine?.showUpgrade && gameState === GameState.Playing;
  const showSpin = engine?.showSpin && gameState === GameState.Playing;
  const showShop = engine?.showShop && gameState === GameState.Playing;
  const showDialog = !!engine?.dialogNPC && gameState === GameState.Playing;
  const canTalk = !!engine?.nearNPC && !engine?.dialogNPC && gameState === GameState.Playing;
  const canUpgradeBase = !!engine?.nearHomeBase && !engine?.dialogNPC && gameState === GameState.Playing;
  const hasDailyReward = !!engine?.hasDailyReward?.();
  const hasSkillPoints = !!engine?.hasSkillPoints?.();
  // Zeigarnik nudge: how many of today's 3 quests are still unclaimed. Showing
  // "1 left" on the toolbar icon itself (not just a generic dot) leans on the
  // same "unfinished task" itch as the in-panel progress bar below.
  const dq: { id: string; progress: number; claimed: boolean }[] = engine?.dailyQuests || [];
  const dailyQuestsLeft = dq.length ? dq.filter(q => !q.claimed).length : 0;
  void uiTick; // use the tick

  const closeAll = () => {
    setShowFeatures(false);
    if (engine) {
      engine.showInventory = false;
      engine.showMap = false;
      engine.showSkills = false;
      engine.showCrafting = false;
      engine.showDaily = false;
      engine.showBestiary = false;
      engine.showPet = false;
      engine.showUpgrade = false;
      engine.showSpin = false;
      engine.showShop = false;
      engine.onUIUpdate?.();
    }
  };

  return (
    <div className="fixed inset-0 bg-black overflow-hidden select-none" style={{ touchAction: 'none' }}>
      {/* 3D Cinematic & Atmospheric Weather Styles */}
      <style>{`
        @keyframes rain-drift {
          0% { background-position: 0px 0px; }
          100% { background-position: 300px 900px; }
        }
        @keyframes snow-drift {
          0% { background-position: 0px 0px; }
          100% { background-position: 150px 450px; }
        }
        @keyframes fog-drift {
          0% { background-position: 0px 0px; }
          100% { background-position: 1000px 0px; }
        }
        @keyframes blood-breathing {
          0%, 100% { box-shadow: inset 0 0 50px rgba(239, 68, 68, 0.45); border-width: 0px; }
          50% { box-shadow: inset 0 0 95px rgba(220, 38, 38, 0.85); border-width: 6px; }
        }
        @keyframes glow-gold {
          0%, 100% { box-shadow: 0 0 10px rgba(245, 158, 11, 0.3), inset 0 1px 1px rgba(255,255,255,0.1); }
          50% { box-shadow: 0 0 25px rgba(245, 158, 11, 0.6), inset 0 1px 2px rgba(255,255,255,0.25); }
        }
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        .rain-particles {
          background-image: linear-gradient(170deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0) 180px, rgba(165,243,252,0.3) 181px, rgba(165,243,252,0.3) 195px);
          background-size: 280px 280px;
          animation: rain-drift 0.75s linear infinite;
        }
        .snow-particles {
          background-image: radial-gradient(circle, rgba(255,255,255,0.7) 1.5px, transparent 3px),
                            radial-gradient(circle, rgba(255,255,255,0.45) 1px, transparent 2px);
          background-size: 160px 160px;
          animation: snow-drift 5s linear infinite;
        }
        .fog-mist {
          background-image: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.06) 0%, transparent 60%),
                            radial-gradient(circle at 80% 70%, rgba(255,255,255,0.04) 0%, transparent 50%);
          background-size: 400px 400px;
          filter: blur(10px);
          animation: fog-drift 22s linear infinite;
        }
        .low-hp-vignette {
          animation: blood-breathing 1.2s ease-in-out infinite;
        }
        .glow-active-title {
          animation: glow-gold 2.4s ease-in-out infinite, bounce-slow 4s ease-in-out infinite;
        }
      `}</style>

      {/* Main Canvas Renderer */}
      <canvas ref={canvasRef} className="w-full h-full block" style={{ imageRendering: 'pixelated' }} />

      {/* 3D Atmospheric Weather Layers (Renders on top of Canvas, behind HUD Panels) */}
      {gameState === GameState.Playing && (
        <div className="absolute inset-0 pointer-events-none z-[8] overflow-hidden select-none">
          {/* Dynamic Ambient Depth Shadow / Vignette */}
          <div className={`absolute inset-0 transition-all duration-1000 ${
            engine && engine.player.health <= 2
              ? 'low-hp-vignette border-red-950/60'
              : (engine && (engine.dayTime / 120000) > 0.55 && (engine.dayTime / 120000) < 0.9)
                ? 'shadow-[inset_0_0_80px_rgba(30,27,75,0.65)]' // Indigo-purple nocturne tint
                : 'shadow-[inset_0_0_65px_rgba(0,0,0,0.55)]' // standard warm shadows
          }`} />

          {/* Active Weather Effects */}
          {engine?.weather === 'rain' && <div className="absolute inset-0 rain-particles opacity-90" />}
          {engine?.weather === 'storm' && (
            <>
              <div className="absolute inset-0 rain-particles opacity-100" />
              {/* Dynamic lightning flashes */}
              <div className="absolute inset-0 bg-white/10 animate-pulse pointer-events-none" style={{ animationDuration: '4s' }} />
            </>
          )}
          {engine?.weather === 'snow_weather' && <div className="absolute inset-0 snow-particles opacity-95" />}
          {engine?.weather === 'fog' && <div className="absolute inset-0 fog-mist opacity-80" />}
        </div>
      )}

      {/* Floating 3D HUD Glassmorphic Status Cards */}
      {gameState === GameState.Playing && (() => {
        const currentDay = engine ? Math.floor(engine.gameTime / 120000) + 1 : 1;
        const phase = engine ? (engine.dayTime / 120000) : 0.25;
        const isNight = phase > 0.55 && phase < 0.9;
        return (
          <div className="absolute z-20 top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-none select-none">
            {/* Day / Night Tracker with glowing dynamic visual tags */}
            <div className="px-4 py-1.5 bg-slate-950/80 backdrop-blur-md border border-amber-500/20 rounded-full shadow-[0_8px_20px_rgba(0,0,0,0.7)] flex items-center gap-3">
              <span className={`text-[10px] sm:text-xs font-black tracking-wider uppercase flex items-center gap-1.5 ${isNight ? 'text-purple-400' : 'text-amber-400'}`}>
                {isNight ? (
                  <>
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-purple-500"></span>
                    </span>
                    <span>🌙 ĐÊM TRĂNG MÁU {currentDay}</span>
                  </>
                ) : (
                  <>
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
                    </span>
                    <span>☀️ NGÀY NẮNG ẤM {currentDay}</span>
                  </>
                )}
              </span>

              <div className="w-[1px] h-3.5 bg-slate-800" />

              {/* Weather Status */}
              <span className="text-[9px] sm:text-[10px] font-black text-slate-300 font-mono flex items-center gap-1">
                {engine?.weather === 'rain' && '🌧️ MƯA PHÙN'}
                {engine?.weather === 'storm' && '⛈️ GIÔNG BÃO'}
                {engine?.weather === 'snow_weather' && '❄️ TUYẾT RƠI'}
                {engine?.weather === 'fog' && '🌫️ SƯƠNG MÙ'}
                {(!engine?.weather || engine?.weather === 'clear') && '✨ KHÍ HẬU QUANG'}
              </span>
            </div>

            {/* Equiped Legendary Title Tag */}
            {equippedTitle && (
              <div className="px-3.5 py-1 bg-slate-950/90 backdrop-blur-md border border-amber-500/40 rounded-lg shadow-md glow-active-title">
                <span className="text-[8px] sm:text-[9px] font-black text-amber-300 font-mono uppercase tracking-widest flex items-center gap-1">
                  🏆 DANH HIỆU BỘ TỘC: ⟨ {equippedTitle} ⟩
                </span>
              </div>
            )}
          </div>
        );
      })()}

      {/* Floating Dynamic Combo Meters */}
      {gameState === GameState.Playing && (
        <div className="absolute z-20 top-24 right-4 flex flex-col gap-2 pointer-events-none select-none items-end">
          <AnimatePresence>
            {/* Battle Combo alert */}
            {engine && engine.player && (engine.player.comboCount ?? 0) >= 2 && (
              <motion.div 
                initial={{ scale: 0.4, opacity: 0, x: 40 }}
                animate={{ scale: 1, opacity: 1, x: 0 }}
                exit={{ scale: 0.4, opacity: 0, x: 40 }}
                key={`combat-combo-${engine.player.comboCount}`}
                className="px-4 py-2 bg-gradient-to-r from-red-600/90 to-rose-600/95 backdrop-blur-sm rounded-xl border border-red-400/50 shadow-[0_10px_25px_rgba(244,63,94,0.3)] flex flex-col items-end"
              >
                <span className="text-[8px] font-extrabold tracking-widest text-red-100 uppercase font-mono">BATTLE COMBO</span>
                <span className="text-xl sm:text-2xl font-black text-white font-mono tracking-tighter drop-shadow-md">
                  ⚔️ x{engine.player.comboCount}
                </span>
              </motion.div>
            )}

            {/* Gathering/Mining Combo alert */}
            {engine && (engine.gatherCombo ?? 0) >= 2 && (
              <motion.div 
                initial={{ scale: 0.4, opacity: 0, x: 40 }}
                animate={{ scale: 1, opacity: 1, x: 0 }}
                exit={{ scale: 0.4, opacity: 0, x: 40 }}
                key={`gather-combo-${engine.gatherCombo}`}
                className="px-4 py-2 bg-gradient-to-r from-amber-500/90 to-yellow-500/95 backdrop-blur-sm rounded-xl border border-amber-400/50 shadow-[0_10px_25px_rgba(245,158,11,0.3)] flex flex-col items-end"
              >
                <span className="text-[8px] font-extrabold tracking-widest text-slate-900 uppercase font-mono">GATHER COMBO</span>
                <span className="text-xl sm:text-2xl font-black text-slate-950 font-mono tracking-tighter drop-shadow-md">
                  🔥 x{engine.gatherCombo}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {gameState === GameState.Start && (
        <StartScreen onStart={startGame} onContinue={continueGame} hasSave={hasSave()} highScores={highScores} onOpenSettings={() => setShowSettings(true)} />
      )}
      {gameState === GameState.Paused && <PauseOverlay onResume={resumeGame} onOpenSettings={() => setShowSettings(true)} onSave={saveGame} onQuit={quitToMenu} />}
      {gameState === GameState.GameOver && <GameOverScreen score={score} highScores={highScores} onRestart={quitToMenu} nearMiss={engine?.lastNearMiss ?? null} />}

      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} onFullscreen={toggleFullscreen} onShowTutorial={() => setShowTutorial(true)} isTouchDevice={isTouchDevice} setIsTouchDevice={setIsTouchDevice} />}
      {showTutorial && <TutorialPanel onClose={() => setShowTutorial(false)} />}
      {showInv && <InventoryPanel engine={engine} onClose={closeAll} isTouchDevice={isTouchDevice} uiTick={uiTick} />}
      {showCraft && <CraftingPanel engine={engine} onClose={closeAll} />}
      {showSkills && <SkillsPanel engine={engine} onClose={closeAll} onUpgrade={upgradeSkill} />}
      {showDaily && <DailyPanel engine={engine} onClose={closeAll} onClaimLogin={claimDailyLogin} onClaimQuest={claimDailyQuest} onSpin={spinLuckyWheel} />}
      {showBestiary && <BestiaryPanel engine={engine} onClose={closeAll} />}
      {showPet && <PetPanel engine={engine} onClose={closeAll} />}
      {showUpgrade && <UpgradePanel engine={engine} onClose={closeAll} />}
      {showSpin && <LuckySpinPanel engine={engine} onClose={closeAll} />}
      {showShop && <ShopPanel engine={engine} onClose={closeAll} />}
      {showDialog && <DialogPanel engine={engine} onClose={closeDialog} />}
      {showFeatures && <FeaturesPanel engine={engine} onClose={closeAll} />}

      {gameState === GameState.Playing && !showInv && !showCraft && !showSkills && !showDialog && !showDaily && !showBestiary && !showPet && !showUpgrade && !showSpin && !showShop && (
        <Hotbar engine={engine} isTouchDevice={isTouchDevice} />
      )}

      {gameState === GameState.Playing && !showInv && !showCraft && !showSkills && !showDialog && !showDaily && !showBestiary && !showPet && !showUpgrade && !showSpin && !showShop && (
        <DailyFomoChip engine={engine} isTouchDevice={isTouchDevice} onOpen={() => { if (engine) { engine.showDaily = true; engine.onUIUpdate?.(); } }} />
      )}
      {gameState === GameState.Playing && <LevelUpBanner engine={engine} uiTick={uiTick} />}

      {canTalk && (
        <button onClick={talkToNearby} className="absolute z-20 left-1/2 px-4 py-1.5 rounded-full font-bold animate-pulse"
          style={{ ...MONO, top: 'calc(3.5rem + var(--safe-top))', transform: 'translateX(-50%)', fontSize: '11px',
            background: 'rgba(90,172,79,0.85)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}>
          💬 {isTouchDevice ? 'Chạm để nói chuyện' : 'Nhấn T để nói chuyện'}
        </button>
      )}

      {canUpgradeBase && engine && engine.player.homeBaseTier < HOME_BASE_TIERS.length - 1 && (() => {
        const tier = engine.player.homeBaseTier;
        const next = HOME_BASE_TIERS[tier + 1];
        const cost = HOME_BASE_UPGRADE_COST[tier];
        const costText = Object.entries(cost).map(([type, amt]) => `${ITEM_NAMES[type as keyof typeof ITEM_NAMES] || type} x${amt}`).join(', ');
        return (
          <button onClick={() => engine.upgradeHomeBase()} className="absolute z-20 left-1/2 px-4 py-1.5 rounded-full font-bold animate-pulse"
            style={{ ...MONO, top: 'calc(3.5rem + var(--safe-top))', transform: 'translateX(-50%)', fontSize: '11px',
              background: 'rgba(180,140,50,0.9)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', textAlign: 'center' }}>
            {next.icon} {isTouchDevice ? 'Chạm để nâng cấp' : 'Nhấn B để nâng cấp'}: {next.name}
            <div style={{ fontSize: '8px', opacity: 0.85, marginTop: '2px' }}>{costText}</div>
          </button>
        );
      })()}

      {gameState === GameState.Playing && (
        <>
          <VirtualJoystick onMove={handleJoystickMove} onEnd={handleJoystickEnd} />
          <AttackButton onAttack={handleAttack} />
          <DodgeButton onDodge={handleDodge} engine={engine} />
          <JumpButton onJump={handleJump} />
          <PauseButton onPause={pauseGame} />
          {/* Universal toolbar */}
          <div className={`absolute grid gap-1 z-10 ${isTouchDevice ? 'grid-cols-2 w-[84px]' : 'grid-cols-1 w-[100px]'}`} 
               style={{ 
                 top: 'calc(4.5rem + var(--safe-top))', 
                 left: isTouchDevice ? 'calc(0.5rem + var(--safe-left))' : 'calc(0.6rem + var(--safe-left))',
                 gap: 'clamp(0.2rem, 0.35vw, 0.4rem)',
               }}>
            {[
              { label: '📦 Balo', action: () => { if (engine) { engine.showInventory = !engine.showInventory; engine.showCrafting = false; engine.showMap = false; engine.showSkills = false; engine.showUpgrade = false; engine.showSpin = false; engine.onUIUpdate?.(); } } },
              { label: '⚒ Chế tạo', action: () => { if (engine) { engine.showCrafting = !engine.showCrafting; engine.showInventory = false; engine.showMap = false; engine.showSkills = false; engine.showUpgrade = false; engine.showSpin = false; engine.onUIUpdate?.(); } } },
              { label: '🗺 Bản đồ', action: () => { if (engine) { engine.showMap = !engine.showMap; engine.showInventory = false; engine.showCrafting = false; engine.showSkills = false; engine.showUpgrade = false; engine.showSpin = false; engine.onUIUpdate?.(); } } },
              { label: '⭐ Kỹ năng', action: () => { if (engine) { engine.showSkills = !engine.showSkills; engine.showInventory = false; engine.showCrafting = false; engine.showMap = false; engine.showUpgrade = false; engine.showSpin = false; engine.onUIUpdate?.(); } }, badge: hasSkillPoints, badgeColor: '#ffcc33' },
              { label: '✨ Cường Hóa', action: () => { if (engine) { engine.showUpgrade = !engine.showUpgrade; engine.showInventory = false; engine.showCrafting = false; engine.showMap = false; engine.showSkills = false; engine.showSpin = false; engine.onUIUpdate?.(); } } },
              { label: '🎰 Vòng Quay', action: () => { if (engine) { engine.showSpin = !engine.showSpin; engine.showInventory = false; engine.showCrafting = false; engine.showMap = false; engine.showSkills = false; engine.showUpgrade = false; engine.onUIUpdate?.(); } } },
              { label: '🍖 Ăn', action: () => { if (engine) { engine.eatBestFood(); } } },
              { label: '🎣 Câu cá', action: () => { if (engine) { engine.tryFish(); } } },
              { label: '🌱 Trồng cây', action: () => { if (engine) { engine.tryPlant(); } } },
              { label: '📅 Điểm danh', action: () => { if (engine) { engine.showDaily = !engine.showDaily; engine.onUIUpdate?.(); } }, badge: hasDailyReward, badgeText: dailyQuestsLeft > 0 && dailyQuestsLeft <= 2 ? String(dailyQuestsLeft) : undefined, badgeColor: dailyQuestsLeft === 1 ? '#ff4444' : '#ffaa33' },
              { label: '📖 Sổ tay', action: () => { if (engine) { engine.showBestiary = !engine.showBestiary; engine.onUIUpdate?.(); } } },
              { label: '🐾 Thú cưng', action: () => { if (engine) { engine.showPet = !engine.showPet; engine.onUIUpdate?.(); } } },
              { label: '🏆 Nổi bật', action: () => { closeAll(); setShowFeatures(prev => !prev); } },
            ].map((b: any, i) => (
              <button key={i} onClick={() => {
                const isActionBtn = b.label.includes('Ăn') || b.label.includes('Câu cá') || b.label.includes('Trồng cây');
                if (!isActionBtn) {
                  SFX.menuOpen();
                }
                b.action();
              }} className="relative rounded-lg flex items-center justify-center active:scale-90 transition-transform"
                style={{
                  background: 'rgba(0,0,0,0.65)', border: '1px solid rgba(255,255,255,0.18)',
                  color: '#ffffff',
                  fontWeight: '700',
                  textShadow: '0 1px 2px rgba(0,0,0,0.8)',
                  // Desktop buttons as a sidebar
                  width: isTouchDevice ? '2.5rem' : 'clamp(4.2rem, 6.4vw, 5.8rem)',
                  height: isTouchDevice ? '2.5rem' : 'clamp(1.8rem, 2.5vw, 2.2rem)',
                  fontSize: isTouchDevice ? '18px' : 'clamp(9px, 0.72vw, 12px)',
                  lineHeight: 1.15,
                  padding: isTouchDevice ? 0 : '2px 4px',
                  textAlign: 'center',
                }} title={b.label}>
                {isTouchDevice ? b.label.split(' ')[0] : b.label}
                {b.badge && b.badgeText && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] px-0.5 rounded-full flex items-center justify-center animate-pulse"
                    style={{ background: b.badgeColor || '#ff4444', border: '1px solid #fff', fontFamily: 'monospace', fontSize: '8px', color: '#fff', lineHeight: 1 }}>
                    {b.badgeText}
                  </span>
                )}
                {b.badge && !b.badgeText && <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full animate-pulse" style={{ background: b.badgeColor || '#ff4444', border: '1px solid #fff' }} />}
              </button>
            ))}
          </div>
          {isTouchDevice && (
            <p className="absolute z-10 text-center" style={{ top: 'calc(0.25rem + var(--safe-top))', left: '50%', transform: 'translateX(-50%)', fontSize: 9, color: 'rgba(255,255,255,0.5)', fontFamily: 'monospace' }}>
              Chạm nút đánh gần rương để mở
            </p>
          )}
        </>
      )}
      {gameState === GameState.Playing && !isTouchDevice && (
        <FullscreenButton onToggle={toggleFullscreen} style={{ top: 8, right: 56 }} />
      )}
    </div>
  );
}
