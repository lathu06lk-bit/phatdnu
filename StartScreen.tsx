import { useState, useEffect } from 'react';
import { Settings, Award, ShoppingBag, Flame, Compass as PetIcon, Trophy } from 'lucide-react';
import { SFX } from './audio';

const maleCharImg = '/male_survival_character_1785459284280.jpg';
const femaleCharImg = '/female_survival_character_1785459302373.jpg';
const bgBlurImg = '/survival_background_blur_1785459319688.jpg';

const RANDOM_PREFIXES = [
  "RừngXanh", "PhátLâm", "ChiếnBinh", "SóiĐộc", 
  "SinhTồn", "ThợSăn", "PhượtThủ", "LâmTặc", "SơnVương", "MộcNhân"
];

function generateRandomSurvivalName() {
  const prefix = RANDOM_PREFIXES[Math.floor(Math.random() * RANDOM_PREFIXES.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${prefix}${num}`;
}

interface StartScreenProps {
  onStart: (name?: string, skin?: number, startingPet?: string, gender?: 'male' | 'female') => void;
  onContinue: () => void;
  hasSave: boolean;
  highScores: any[];
  onOpenSettings: () => void;
}

export function StartScreen({ onStart, onContinue, hasSave, highScores, onOpenSettings }: StartScreenProps) {
  // Modal states
  const [activeModal, setActiveModal] = useState<'leaderboard' | 'activities' | 'shop' | 'pet' | 'tournament' | null>(null);
  const [showNamePrompt, setShowNamePrompt] = useState(false);
  const [charName, setCharName] = useState(() => generateRandomSurvivalName());
  const [selectedGender, setSelectedGender] = useState<'male' | 'female' | null>('male');
  const [charError, setCharError] = useState('');
  const [selectedPet, setSelectedPet] = useState<string>('none');

  // Multi-session claimable bonus
  const [starterBonusCoins, setStarterBonusCoins] = useState(0);
  const [claimedStarterGift, setClaimedStarterGift] = useState(false);
  const [spinReward, setSpinReward] = useState<string | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinAngle, setSpinAngle] = useState(0);

  // 3D Parallax Tilt & Sway States
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  // Daily Streak States
  const [loginStreak, setLoginStreak] = useState<number>(1);
  const [claimedToday, setClaimedToday] = useState<boolean>(false);

  // Legendary Titles Tab & equipped Title
  const [tournamentTab, setTournamentTab] = useState<'spin' | 'titles'>('spin');
  const [equippedTitle, setEquippedTitle] = useState<string>('');

  // Mouse move listener for PC 3D Parallax
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const { innerWidth, innerHeight } = window;
      const x = (e.clientX / innerWidth) * 2 - 1; // range -1 to 1
      const y = (e.clientY / innerHeight) * 2 - 1; // range -1 to 1
      setMousePos({ x, y });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Ambient Sway combined with Mouse Position (works gracefully on mobile & PC!)
  useEffect(() => {
    let animFrame: number;
    let time = 0;
    const updateSway = () => {
      time += 0.012;
      const autoX = Math.sin(time) * 0.18;
      const autoY = Math.cos(time * 0.7) * 0.12;

      setTilt(prev => {
        const targetX = mousePos.x * 0.65 + autoX;
        const targetY = mousePos.y * 0.55 + autoY;
        return {
          x: prev.x + (targetX - prev.x) * 0.08,
          y: prev.y + (targetY - prev.y) * 0.08
        };
      });
      animFrame = requestAnimationFrame(updateSway);
    };
    animFrame = requestAnimationFrame(updateSway);
    return () => cancelAnimationFrame(animFrame);
  }, [mousePos]);

  // Campfire Embers/Sparks rising particle generator
  useEffect(() => {
    SFX.mainScreenAmbience();
    const canvas = document.getElementById('camp-sparks-canvas') as HTMLCanvasElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let width = canvas.width = canvas.offsetWidth;
    let height = canvas.height = canvas.offsetHeight;

    const handleResize = () => {
      if (canvas) {
        width = canvas.width = canvas.offsetWidth;
        height = canvas.height = canvas.offsetHeight;
      }
    };
    window.addEventListener('resize', handleResize);

    interface Spark {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      alpha: number;
      decay: number;
      sway: number;
      swaySpeed: number;
    }

    const sparks: Spark[] = [];

    const spawnSpark = () => {
      // Coordinates centered on the middle campfire (left ~48%, top ~41%)
      const originX = width * 0.48;
      const originY = height * 0.47;
      sparks.push({
        x: originX + (Math.random() * 26 - 13),
        y: originY + (Math.random() * 12 - 6),
        vx: (Math.random() * 0.9 - 0.45),
        vy: -(1.2 + Math.random() * 1.8),
        size: Math.random() * 2.8 + 1.2,
        color: `hsl(${14 + Math.random() * 22}, 100%, ${65 + Math.random() * 25}%)`,
        alpha: 1,
        decay: 0.007 + Math.random() * 0.011,
        sway: Math.random() * 100,
        swaySpeed: 0.015 + Math.random() * 0.025
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      if (Math.random() < 0.4 && sparks.length < 150) {
        spawnSpark();
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx + Math.sin(s.sway) * 0.35;
        s.y += s.vy;
        s.sway += s.swaySpeed;
        s.alpha -= s.decay;

        if (s.alpha <= 0 || s.y < 0) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.shadowBlur = s.size * 2.2;
        ctx.shadowColor = s.color;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Persistent 7-Day Login Streak Setup
  useEffect(() => {
    try {
      const savedStreak = localStorage.getItem('phatcraft_login_streak_count');
      const lastClaim = localStorage.getItem('phatcraft_login_last_claim_date');
      const today = new Date().toISOString().slice(0, 10);

      let streak = savedStreak ? parseInt(savedStreak, 10) : 1;
      let claimed = lastClaim === today;

      if (lastClaim && lastClaim !== today) {
        const lastDate = new Date(lastClaim);
        const todayDate = new Date(today);
        const diffTime = Math.abs(todayDate.getTime() - lastDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays > 1) {
          streak = 1;
          localStorage.setItem('phatcraft_login_streak_count', '1');
        }
      }

      setLoginStreak(streak);
      setClaimedToday(claimed);
    } catch {
      // Ignore
    }

    const savedTitle = localStorage.getItem('phatcraft_selected_title') || '';
    setEquippedTitle(savedTitle);
  }, []);

  const handleClaimDailyStreak = () => {
    if (claimedToday) return;
    const today = new Date().toISOString().slice(0, 10);
    
    localStorage.setItem('phatcraft_login_last_claim_date', today);
    localStorage.setItem('phatcraft_login_streak_count', String(loginStreak));
    
    const rewards = [30, 50, 80, 100, 150, 200, 400]; // gold reward coins
    const rewardCoins = rewards[loginStreak - 1] || 30;

    const existingBonus = parseInt(localStorage.getItem('phatcraft_bonus_coins') || '0', 10);
    localStorage.setItem('phatcraft_bonus_coins', String(existingBonus + rewardCoins));
    localStorage.setItem('phatcraft_claimed_starter_gift', 'true');

    setClaimedToday(true);
    setStarterBonusCoins(prev => prev + rewardCoins);

    // Advanced local streak progress
    const nextStreak = loginStreak >= 7 ? 1 : loginStreak + 1;
    localStorage.setItem('phatcraft_login_streak_count', String(nextStreak));

    alert(`🎉 Đăng nhập ngày ${loginStreak} thành công! Nhận ngay +${rewardCoins} Xu Vàng trong rương hành trang của dũng dĩ!`);
  };

  const handleEquipTitle = (title: string) => {
    const nextTitle = equippedTitle === title ? '' : title;
    setEquippedTitle(nextTitle);
    localStorage.setItem('phatcraft_selected_title', nextTitle);
  };

  // Load starter bonus or pet choices if previously set
  useEffect(() => {
    const savedPet = localStorage.getItem('phatcraft_starter_pet');
    if (savedPet) setSelectedPet(savedPet);
    const claimed = localStorage.getItem('phatcraft_claimed_starter_gift');
    if (claimed === 'true') setClaimedStarterGift(true);
  }, []);

  const handleClaimStarterGift = () => {
    if (claimedStarterGift) return;
    setClaimedStarterGift(true);
    setStarterBonusCoins(prev => prev + 50);
    localStorage.setItem('phatcraft_claimed_starter_gift', 'true');
    // Store in localStorage for engine integration on startGame
    const existingBonus = parseInt(localStorage.getItem('phatcraft_bonus_coins') || '0', 10);
    localStorage.setItem('phatcraft_bonus_coins', String(existingBonus + 50));
  };

  const handleSelectPet = (petType: string) => {
    setSelectedPet(petType);
    localStorage.setItem('phatcraft_starter_pet', petType);
  };

  const triggerLuckySpin = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    const extraRotations = 5 + Math.floor(Math.random() * 5);
    const targetSegment = Math.floor(Math.random() * 6); // 6 segments
    const segmentAngle = 360 / 6;
    const finalAngle = extraRotations * 360 + targetSegment * segmentAngle;
    setSpinAngle(finalAngle);

    setTimeout(() => {
      setIsSpinning(false);
      const rewards = [
        '30 Xu Vàng',
        '10 Quặng Sắt',
        '1 Viên Kim Cương',
        '2 Trái Táo Tươi',
        '5 Gỗ Sồi',
        '1 Lửa Trại Nhỏ'
      ];
      const win = rewards[targetSegment];
      setSpinReward(win);

      // Save to startup inventory bonus
      localStorage.setItem('phatcraft_spin_bonus', win);
    }, 3000);
  };

  const handleStartGameWithCustom = () => {
    if (!selectedGender) {
      setCharError('Vui lòng chọn giới tính nhân vật (Nam hoặc Nữ)!');
      return;
    }
    const finalName = charName.trim();
    if (!finalName) {
      setCharError('Vui lòng đặt tên nhân vật!');
      return;
    }
    // Set skin automatically based on gender (Male: 0, Female: 1)
    const skin = selectedGender === 'male' ? 0 : 1;
    onStart(finalName, skin, selectedPet, selectedGender);
    setShowNamePrompt(false);
    setActiveModal(null);
  };

  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-between bg-[#dfb27c] overflow-hidden font-sans select-none" style={{ touchAction: 'manipulation' }}>
      {/* Dynamic camp-style CSS animations */}
      <style>{`
        @keyframes fire-flicker {
          0%, 100% { transform: scale(1) rotate(-2deg); opacity: 0.9; }
          50% { transform: scale(1.15) rotate(3deg); opacity: 1; filter: drop-shadow(0 0 12px #ff7700); }
        }
        @keyframes smoke-float {
          0% { transform: translateY(0) scale(0.8) translateX(0); opacity: 0.4; }
          50% { transform: translateY(-30px) scale(1.2) translateX(8px); opacity: 0.2; }
          100% { transform: translateY(-60px) scale(1.5) translateX(-4px); opacity: 0; }
        }
        @keyframes float-ui {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
        }
        @keyframes pulse-light {
          0%, 100% { opacity: 0.15; }
          50% { opacity: 0.35; }
        }
        .animate-fire { animation: fire-flicker 0.2s ease-in-out infinite; }
        .animate-smoke { animation: smoke-float 2.5s infinite linear; }
        .animate-float-ui { animation: float-ui 4s ease-in-out infinite; }
        .animate-pulse-light { animation: pulse-light 3s ease-in-out infinite; }
      `}</style>

      {/* BACKGROUND SCENE: Isometric Campground on sand terrain */}
      <div 
        className="absolute inset-0 w-full h-full pointer-events-none origin-center"
        style={{
          transform: `perspective(1200px) rotateX(${10 + tilt.y * 7}deg) rotateY(${tilt.x * 7}deg) translate3d(${tilt.x * -12}px, ${tilt.y * -12}px, 0)`,
          transformStyle: 'preserve-3d',
          transition: 'transform 0.1s ease-out',
        }}
      >
        
        {/* Campfire Sparks Canvas - Layered elegantly */}
        <canvas id="camp-sparks-canvas" className="absolute inset-0 w-full h-full z-10 pointer-events-none" />

        {/* Soft Radial Ambient Lighting */}
        <div className="absolute inset-0 bg-radial-gradient from-amber-100/10 via-transparent to-black/30 pointer-events-none" />

        {/* Stone-Paved Paths (Organic network of stepping stones) */}
        <svg className="absolute inset-0 w-full h-full" xmlns="http://www.w3.org/2000/svg">
          {/* Main path leading from bottom-left to center */}
          <path d="M -50,550 Q 200,500 450,450 Q 550,440 600,420" fill="none" stroke="#a68153" strokeWidth="60" strokeLinecap="round" opacity="0.4" />
          <path d="M -50,550 Q 200,500 450,450 Q 550,440 600,420" fill="none" stroke="#8d6e43" strokeWidth="50" strokeLinecap="round" strokeDasharray="30 15" opacity="0.5" />
          
          {/* Path branching to the shop on the right */}
          <path d="M 450,450 Q 700,430 950,500 Q 1100,530 1250,580" fill="none" stroke="#a68153" strokeWidth="50" strokeLinecap="round" opacity="0.4" />
          <path d="M 450,450 Q 700,430 950,500 Q 1100,530 1250,580" fill="none" stroke="#8d6e43" strokeWidth="42" strokeLinecap="round" strokeDasharray="25 15" opacity="0.5" />

          {/* Stepping Stones detailing */}
          {[
            {cx: 120, cy: 520, r: 16}, {cx: 160, cy: 515, r: 12}, {cx: 210, cy: 495, r: 18},
            {cx: 260, cy: 485, r: 14}, {cx: 310, cy: 475, r: 20}, {cx: 360, cy: 460, r: 15},
            {cx: 410, cy: 450, r: 17}, {cx: 460, cy: 440, r: 19}, {cx: 520, cy: 435, r: 22},
            {cx: 580, cy: 430, r: 15}, {cx: 650, cy: 435, r: 18}, {cx: 720, cy: 445, r: 20},
            {cx: 790, cy: 460, r: 16}, {cx: 860, cy: 480, r: 21}, {cx: 930, cy: 500, r: 17},
            {cx: 1000, cy: 525, r: 22}, {cx: 1070, cy: 545, r: 19}
          ].map((st, i) => (
            <ellipse key={i} cx={st.cx} cy={st.cy} rx={st.r * 1.3} ry={st.r * 0.75} fill="#9ca3af" stroke="#4b5563" strokeWidth="2" opacity="0.8" />
          ))}
        </svg>

        {/* GRASS BUSHES (Nhiều bụi cỏ xanh tươi) */}
        {/* Bush 1: Bottom Left */}
        <div className="absolute left-[8%] bottom-[12%] w-32 h-20 flex items-end justify-center">
          <svg className="w-full h-full overflow-visible" viewBox="0 0 100 60">
            <path d="M10,60 C20,20 40,30 35,60 M30,60 C40,10 55,20 50,60 M45,60 C60,15 70,25 65,60 M60,60 C75,25 85,35 80,60 M5,60 C15,35 25,40 22,60 M75,60 C85,30 95,35 90,60" fill="none" stroke="#52b755" strokeWidth="8" strokeLinecap="round" />
            <path d="M10,60 C20,20 40,30 35,60 M30,60 C40,10 55,20 50,60 M45,60 C60,15 70,25 65,60 M60,60 C75,25 85,35 80,60 M5,60 C15,35 25,40 22,60 M75,60 C85,30 95,35 90,60" fill="none" stroke="#7be37e" strokeWidth="4" strokeLinecap="round" />
            {/* White Ancient Gravestones / Rocks */}
            <rect x="25" y="32" width="14" height="25" rx="5" fill="#e5e7eb" stroke="#9ca3af" strokeWidth="2" transform="rotate(-5, 25, 32)" />
            <rect x="62" y="36" width="12" height="22" rx="4" fill="#d1d5db" stroke="#9ca3af" strokeWidth="2" transform="rotate(8, 62, 36)" />
          </svg>
        </div>

        {/* Bush 2: Bottom Right */}
        <div className="absolute right-[10%] bottom-[10%] w-36 h-22 flex items-end justify-center">
          <svg className="w-full h-full overflow-visible" viewBox="0 0 100 60">
            <path d="M10,60 C20,20 40,30 35,60 M30,60 C40,10 55,20 50,60 M45,60 C60,15 70,25 65,60 M60,60 C75,25 85,35 80,60 M75,60 C85,30 95,35 90,60" fill="none" stroke="#3f8841" strokeWidth="9" strokeLinecap="round" />
            <path d="M10,60 C20,20 40,30 35,60 M30,60 C40,10 55,20 50,60 M45,60 C60,15 70,25 65,60 M60,60 C75,25 85,35 80,60 M75,60 C85,30 95,35 90,60" fill="none" stroke="#52b755" strokeWidth="5" strokeLinecap="round" />
            {/* Cute Rocks */}
            <circle cx="20" cy="52" r="8" fill="#9ca3af" stroke="#4b5563" strokeWidth="2" />
            <circle cx="75" cy="54" r="6" fill="#78716c" stroke="#44403c" strokeWidth="2" />
          </svg>
        </div>

        {/* Bush 3: Middle Left */}
        <div className="absolute left-[20%] top-[35%] w-24 h-16 opacity-85">
          <svg className="w-full h-full" viewBox="0 0 80 50">
            <path d="M5,50 C15,15 30,25 25,50 M20,50 C30,10 45,18 40,50 M35,50 C50,12 60,20 55,50 M50,50 C65,20 75,30 70,50" fill="none" stroke="#4b8f46" strokeWidth="7" strokeLinecap="round" />
            <path d="M5,50 C15,15 30,25 25,50 M20,50 C30,10 45,18 40,50 M35,50 C50,12 60,20 55,50 M50,50 C65,20 75,30 70,50" fill="none" stroke="#6ebb68" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </div>

        {/* Bush 4: Top Right / Shop rear */}
        <div className="absolute right-[5%] top-[15%] w-40 h-24 opacity-75">
          <svg className="w-full h-full" viewBox="0 0 100 60">
            <path d="M10,60 C25,15 45,25 40,60 M35,60 C50,5 65,15 60,60 M55,60 C75,10 85,20 80,60 M75,60 C90,20 100,30 95,60" fill="none" stroke="#3f8841" strokeWidth="8" strokeLinecap="round" />
            <path d="M10,60 C25,15 45,25 40,60 M35,60 C50,5 65,15 60,60 M55,60 C75,10 85,20 80,60 M75,60 C90,20 100,30 95,60" fill="none" stroke="#52b755" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </div>

        {/* ⛺ THE LARGE CENTRAL TENT (Chiếc lều lớn trung tâm) */}
        <div className="absolute left-[50%] top-[18%] -translate-x-1/2 w-[280px] sm:w-[350px] h-[220px] sm:h-[270px] flex items-end justify-center overflow-visible">
          <svg className="w-full h-full overflow-visible" viewBox="0 0 200 160" xmlns="http://www.w3.org/2000/svg">
            {/* Shadow under the tent */}
            <ellipse cx="100" cy="142" rx="90" ry="15" fill="#4e361b" opacity="0.4" />

            {/* Support ropes */}
            <line x1="25" y1="135" x2="10" y2="150" stroke="#78350f" strokeWidth="2.5" />
            <circle cx="10" cy="150" r="2.5" fill="#451a03" />
            <line x1="175" y1="135" x2="190" y2="150" stroke="#78350f" strokeWidth="2.5" />
            <circle cx="190" cy="150" r="2.5" fill="#451a03" />

            {/* Back wall of the tent */}
            <polygon points="40,140 100,35 160,140" fill="#dfd5be" stroke="#8b7b63" strokeWidth="1.5" />

            {/* Dark inside/opening */}
            <polygon points="75,140 100,75 125,140" fill="#2d1c0c" />

            {/* Tent stripes / fabric sheets */}
            {/* Left flap */}
            <polygon points="40,140 100,35 100,140" fill="#ebdcb9" />
            <path d="M40,140 L100,35 L100,140 Z" fill="none" stroke="#7c6f59" strokeWidth="1" />
            <polygon points="50,140 65,140 100,35" fill="#a0522d" opacity="0.85" />
            <polygon points="75,140 85,140 100,35" fill="#4a3b32" opacity="0.8" />

            {/* Right flap */}
            <polygon points="160,140 100,35 100,140" fill="#dfd3af" />
            <polygon points="150,140 135,140 100,35" fill="#a0522d" opacity="0.85" />
            <polygon points="125,140 115,140 100,35" fill="#4a3b32" opacity="0.8" />

            {/* Decorative zig-zag patterns on tent canvas */}
            <path d="M52,120 L62,110 L72,120 L82,110 L92,120 L102,110 L112,120 L122,110 L132,120 L142,110 L148,120" fill="none" stroke="#e0a96d" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
            <path d="M68,80 L76,73 L84,80 L92,73 L100,80 L108,73 L116,80 L124,73 L132,80" fill="none" stroke="#4a3b32" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />

            {/* Wooden poles at front */}
            <line x1="40" y1="140" x2="35" y2="25" stroke="#7c3f00" strokeWidth="4" strokeLinecap="round" />
            <polygon points="35,25 32,20 38,20" fill="#a16207" />
            <line x1="160" y1="140" x2="165" y2="25" stroke="#7c3f00" strokeWidth="4" strokeLinecap="round" />
            <polygon points="165,25 162,20 168,20" fill="#a16207" />
            
            {/* Center spike & flags */}
            <line x1="100" y1="35" x2="100" y2="10" stroke="#7c3f00" strokeWidth="3" />
            <polygon points="100,10 115,15 100,20" fill="#dc2626" />
            <polygon points="100,20 110,24 100,28" fill="#d97706" />

            {/* Sleeping bag/backpack sitting outside */}
            <rect x="135" y="128" width="22" height="15" rx="3" fill="#0284c7" stroke="#075985" strokeWidth="1.5" />
            <rect x="140" y="124" width="12" height="5" rx="1.5" fill="#38bdf8" />
            <line x1="144" y1="128" x2="144" y2="143" stroke="#0c4a6e" strokeWidth="1.5" />
            <line x1="148" y1="128" x2="148" y2="143" stroke="#0c4a6e" strokeWidth="1.5" />
          </svg>
        </div>

        {/* 🪵 WOODEN BENCH (Băng ghế gỗ dã ngoại) */}
        <div className="absolute left-[58%] top-[45%] w-24 h-12 pointer-events-none">
          <svg className="w-full h-full" viewBox="0 0 60 30">
            {/* Legs */}
            <line x1="12" y1="14" x2="8" y2="26" stroke="#4a2711" strokeWidth="4" strokeLinecap="round" />
            <line x1="48" y1="14" x2="52" y2="26" stroke="#4a2711" strokeWidth="4" strokeLinecap="round" />
            <line x1="22" y1="12" x2="20" y2="24" stroke="#31190b" strokeWidth="3.5" opacity="0.8" />
            {/* Planks */}
            <rect x="5" y="8" width="50" height="7" rx="2" fill="#854d0e" stroke="#451a03" strokeWidth="1.5" />
            {/* Backrest support */}
            <line x1="15" y1="10" x2="15" y2="2" stroke="#4a2711" strokeWidth="3" />
            <line x1="45" y1="10" x2="45" y2="2" stroke="#4a2711" strokeWidth="3" />
            <rect x="8" y="0" width="44" height="5" rx="1.5" fill="#a16207" stroke="#451a03" strokeWidth="1" />
          </svg>
        </div>

        {/* 🔥 INTERACTIVE CAMPFIRE & CAULDRON (Lò lửa hồng, nồi súp dã ngoại) */}
        <div className="absolute left-[48%] top-[41%] -translate-x-1/2 w-28 h-28 pointer-events-none overflow-visible">
          <svg className="w-full h-full overflow-visible" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
            {/* Fire Light Ground Glow */}
            <circle cx="40" cy="58" r="24" fill="#f97316" className="animate-pulse-light animate-fire" />

            {/* Firewood logs */}
            <line x1="24" y1="62" x2="56" y2="52" stroke="#5c2e0b" strokeWidth="7" strokeLinecap="round" />
            <line x1="56" y1="62" x2="24" y2="52" stroke="#421f04" strokeWidth="7" strokeLinecap="round" />
            <line x1="40" y1="65" x2="40" y2="48" stroke="#4a2306" strokeWidth="8" strokeLinecap="round" />

            {/* FLAMES (Animated) */}
            <path d="M32,56 C32,44 40,34 40,34 C40,34 48,44 48,56 C48,62 43,64 40,64 C37,64 32,62 32,56 Z" fill="#ea580c" className="animate-fire origin-bottom" style={{ animationDelay: '0s' }} />
            <path d="M35,58 C35,48 40,38 40,38 C40,38 45,48 45,58 C45,62 43,63 40,63 C37,63 35,62 35,58 Z" fill="#f97316" className="animate-fire origin-bottom" style={{ animationDelay: '0.05s' }} />
            <path d="M37,59 C37,52 40,44 40,44 C40,44 43,52 43,59 C43,61 41,62 40,62 C39,62 37,61 37,59 Z" fill="#facc15" className="animate-fire origin-bottom" style={{ animationDelay: '0.1s' }} />

            {/* RISING SMOKE (3 animated particles) */}
            <circle cx="40" cy="35" r="4" fill="#9ca3af" className="animate-smoke" style={{ animationDelay: '0s' }} />
            <circle cx="37" cy="32" r="5" fill="#d1d5db" className="animate-smoke" style={{ animationDelay: '0.8s' }} />
            <circle cx="43" cy="38" r="3" fill="#cbd5e1" className="animate-smoke" style={{ animationDelay: '1.6s' }} />

            {/* CAULDRON TRIPOD HANGER */}
            {/* Left Pole */}
            <line x1="40" y1="12" x2="15" y2="65" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
            {/* Right Pole */}
            <line x1="40" y1="12" x2="65" y2="65" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
            {/* Back Pole */}
            <line x1="40" y1="12" x2="40" y2="68" stroke="#1e293b" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />

            {/* Cauldron chain */}
            <line x1="40" y1="12" x2="40" y2="30" stroke="#0f172a" strokeWidth="2.5" />

            {/* Hanging Iron Cauldron Pot */}
            <path d="M28,34 C28,48 52,48 52,34 L50,30 L30,30 Z" fill="#0f172a" stroke="#1e293b" strokeWidth="1.5" />
            {/* Pot handle bar */}
            <path d="M26,31 Q40,16 54,31" fill="none" stroke="#1e293b" strokeWidth="2.5" />
            {/* Boiling green soup bubbling over */}
            <ellipse cx="40" cy="30" rx="9" ry="2.5" fill="#22c55e" />
            <circle cx="37" cy="29" r="1.5" fill="#4ade80" />
            <circle cx="43" cy="30" r="1" fill="#4ade80" />

            {/* Wooden Stools surrounding fire */}
            <g transform="translate(-18, 45)">
              <ellipse cx="10" cy="15" rx="10" ry="5" fill="#7c2d12" stroke="#431407" strokeWidth="1" />
              <rect x="3" y="15" width="14" height="6" fill="#9a3412" stroke="#431407" strokeWidth="1" />
              <ellipse cx="10" cy="14" rx="8" ry="3.5" fill="#ea580c" />
              {/* Wooden ring lines */}
              <ellipse cx="10" cy="14" rx="4" ry="1.5" fill="none" stroke="#fdba74" strokeWidth="0.75" />
            </g>
            <g transform="translate(48, 48)">
              <ellipse cx="10" cy="15" rx="9" ry="4.5" fill="#7c2d12" stroke="#431407" strokeWidth="1" />
              <rect x="3" y="15" width="14" height="5" fill="#9a3412" stroke="#431407" strokeWidth="1" />
              <ellipse cx="10" cy="14" rx="7.5" ry="3" fill="#ea580c" />
            </g>

            {/* Acoustic Guitar leaning against firewood */}
            <g transform="translate(56, 18) rotate(22)">
              {/* Body */}
              <ellipse cx="10" cy="22" rx="7" ry="10" fill="#b45309" stroke="#78350f" strokeWidth="1" />
              <circle cx="10" cy="16" r="5" fill="#d97706" />
              <circle cx="10" cy="18" r="2.5" fill="#000" />
              {/* Neck */}
              <rect x="8.5" y="0" width="3" height="13" fill="#78350f" />
              {/* Headstock */}
              <rect x="7.5" y="-4" width="5" height="4" fill="#451a03" />
            </g>

            {/* Labor tools (Axe & Shovel) */}
            <g transform="translate(-25, 25) rotate(-15)">
              {/* Axe shaft */}
              <line x1="5" y1="5" x2="5" y2="30" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
              {/* Axe blade */}
              <path d="M5,10 C10,8 14,5 16,10 L14,14 C10,12 8,14 5,12 Z" fill="#94a3b8" stroke="#475569" strokeWidth="1" />
            </g>
          </svg>
        </div>

        {/* 🏪 THE MARKETPLACE CANOPY / GAME SHOP (Khu Chợ/Cửa Hàng mái che ở bên phải) */}
        <div className="absolute right-0 top-[20%] w-[260px] sm:w-[320px] h-[220px] sm:h-[260px] pointer-events-none overflow-visible">
          <svg className="w-full h-full overflow-visible" viewBox="0 0 160 140" xmlns="http://www.w3.org/2000/svg">
            {/* Ground shadow */}
            <ellipse cx="90" cy="115" rx="65" ry="15" fill="#4e361b" opacity="0.35" />

            {/* Main shop posts */}
            <line x1="40" y1="115" x2="40" y2="40" stroke="#5c3f15" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="130" y1="110" x2="130" y2="35" stroke="#5c3f15" strokeWidth="4.5" strokeLinecap="round" />
            <line x1="100" y1="120" x2="100" y2="45" stroke="#3d280b" strokeWidth="3" opacity="0.8" />

            {/* Counter shelf table */}
            <rect x="50" y="75" width="75" height="35" fill="#854d0e" stroke="#451a03" strokeWidth="1.8" />
            <rect x="46" y="70" width="83" height="6" rx="1.5" fill="#a16207" stroke="#451a03" strokeWidth="1" />
            
            {/* Displayed inventory items on counter shelf */}
            {/* Golden Sword */}
            <path d="M 55,65 L 75,50" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="57" y1="63" x2="55" y2="65" stroke="#dc2626" strokeWidth="4.5" strokeLinecap="round" />
            {/* Shield */}
            <circle cx="88" cy="62" r="6" fill="#3b82f6" stroke="#1d4ed8" strokeWidth="1.5" />
            <polygon points="88,56 93,60 88,68 83,60" fill="#1e3a8a" />
            {/* Healing potion bottles */}
            <rect x="108" y="61" width="5" height="8" rx="1" fill="#ef4444" stroke="#991b1b" strokeWidth="1" />
            <rect x="110" y="58" width="1.5" height="3" fill="#cbd5e1" />

            {/* Wooden Storage Barrel next to stall */}
            <g transform="translate(15, 88)">
              <ellipse cx="10" cy="5" rx="9" ry="4" fill="#451a03" />
              <path d="M1,5 C1,18 4,28 10,28 C16,28 19,18 19,5 Z" fill="#5c3a21" stroke="#321e10" strokeWidth="1.5" />
              {/* Iron straps */}
              <path d="M2,11 Q10,13 18,11" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
              <path d="M3,20 Q10,22 17,20" fill="none" stroke="#94a3b8" strokeWidth="1.5" />
              {/* Apples inside */}
              <circle cx="6" cy="4" r="3.5" fill="#ef4444" />
              <circle cx="12" cy="3" r="3.5" fill="#ea580c" />
              <circle cx="15" cy="5" r="3" fill="#ef4444" />
            </g>

            {/* 🎪 BEAUTIFUL BURGUNDY STRIPED CANOPY (Mái che Cửa hàng màu đỏ đậm rủ xuống) */}
            <polygon points="30,45 140,30 135,15 25,25" fill="#4c0519" />
            <polygon points="35,45 135,35 135,20 30,28" fill="#881337" />

            {/* Front valance scallops */}
            <path d="M 30,45 Q 40,55 50,44 Q 60,54 70,42 Q 80,52 90,40 Q 100,50 110,38 Q 120,48 130,36 Q 138,44 142,32 L 140,24 L 28,34 Z" fill="#5c0620" stroke="#31000c" strokeWidth="1" />
            {/* Stripes on canopy */}
            <path d="M 35,24 L 43,48" stroke="#be123c" strokeWidth="4" />
            <path d="M 55,22 L 63,45" stroke="#be123c" strokeWidth="4" />
            <path d="M 75,20 L 83,42" stroke="#be123c" strokeWidth="4" />
            <path d="M 95,18 L 103,39" stroke="#be123c" strokeWidth="4" />
            <path d="M 115,16 L 123,36" stroke="#be123c" strokeWidth="4" />
          </svg>
        </div>
      </div>

      {/* TOP BAR UI: Title, Stats Indicators, Control Buttons */}
      <div className="relative z-40 w-full px-4 pt-3 flex items-center justify-between pointer-events-auto">
        
        {/* 🛡️ ADVENTURE LOGO: "PHAT-CRAFT" placed top-left corner */}
        <div className="flex items-center gap-2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]">
          <div className="relative group cursor-pointer transition-all active:scale-95 flex items-center justify-center bg-gradient-to-b from-indigo-900 to-slate-900 border-[3px] border-amber-400 p-2.5 rounded-xl shadow-2xl">
            {/* Shiny gold wings back layout */}
            <div className="absolute -inset-1 bg-amber-400/20 rounded-xl blur-sm group-hover:bg-amber-400/30 transition duration-300" />
            <div className="flex flex-col items-center">
              <span className="text-xl sm:text-2xl font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-500 font-mono select-none"
                    style={{ textShadow: '2px 2px 0px #78350f, 0 0 10px rgba(251,191,36,0.5)' }}>
                PHAT-CRAFT
              </span>
              <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-[0.4em] text-cyan-300 -mt-1 font-mono">
                CAMP CLAN LOBBY
              </span>
            </div>
          </div>
        </div>

        {/* TOP RIGHT PANEL: Stats bars & system controls (Same as reference image) */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* Flame (Fire tracker) Indicator */}
          <div className="flex items-center bg-[#1a1c23]/80 border border-slate-700/80 rounded-lg px-2 sm:px-3 py-1 text-white gap-1.5 shadow-md">
            <Flame size={15} className="text-orange-500 fill-orange-500 animate-pulse" />
            <span className="text-xs sm:text-sm font-bold font-mono">1</span>
          </div>

          {/* Diamond Indicator */}
          <div className="flex items-center bg-[#1a1c23]/80 border border-slate-700/80 rounded-lg px-2 sm:px-3 py-1 text-white gap-1.5 shadow-md">
            <div className="w-3 h-3 bg-cyan-400 rounded-sm transform rotate-45 border border-cyan-200" />
            <span className="text-xs sm:text-sm font-bold font-mono">10</span>
          </div>

          {/* Candy/Reward Indicator */}
          <div className="flex items-center bg-[#1a1c23]/80 border border-slate-700/80 rounded-lg px-2 sm:px-3 py-1 text-white gap-1.5 shadow-md">
            <div className="w-3.5 h-3 bg-red-500 rounded-full flex items-center justify-center text-[7px] font-bold text-white leading-none border border-red-300">🍬</div>
            <span className="text-xs sm:text-sm font-bold font-mono">5</span>
          </div>

          {/* System Settings Icon Button */}
          <button onClick={onOpenSettings} className="p-2 bg-[#2d303a]/90 hover:bg-[#3d4252] text-white rounded-lg transition active:scale-90 border border-slate-700 shadow-md">
            <Settings size={16} />
          </button>
        </div>
      </div>

      {/* BẢNG XẾP HẠNG: floats standalone on the mid-left, below the logo (matches reference) */}
      <div 
        className="absolute z-35 left-4 sm:left-6 top-[24%] pointer-events-auto origin-left"
        style={{
          transform: `translate(${tilt.x * -10}px, ${tilt.y * -10}px)`,
          transition: 'transform 0.1s ease-out',
        }}
      >
        <button
          onClick={() => setActiveModal('leaderboard')}
          className="px-5 py-2.5 bg-gradient-to-r from-slate-900 to-slate-950 hover:from-slate-800 hover:to-slate-900 text-white text-sm sm:text-base font-black rounded-xl border-2 border-amber-500 shadow-[0_6px_15px_rgba(0,0,0,0.5)] flex items-center gap-2 active:scale-95 transition duration-200"
        >
          <Trophy size={16} className="text-yellow-400 animate-pulse" />
          <span>BẢNG XẾP HẠNG</span> <span className="text-slate-500 font-mono text-xs">↵</span>
        </button>
      </div>

      {/* CỬA HÀNG: floats standalone on the mid-right, next to the shop stall (matches reference) */}
      <div 
        className="absolute z-35 right-4 sm:right-6 top-[42%] pointer-events-auto origin-right"
        style={{
          transform: `translate(${tilt.x * 10}px, ${tilt.y * 10}px)`,
          transition: 'transform 0.1s ease-out',
        }}
      >
        <button
          onClick={() => setActiveModal('shop')}
          className="px-5 py-2.5 bg-gradient-to-r from-slate-900 to-slate-950 hover:from-slate-800 hover:to-slate-900 text-white text-sm sm:text-base font-black rounded-xl border-2 border-emerald-500 shadow-[0_6px_15px_rgba(0,0,0,0.5)] flex items-center gap-2 active:scale-95 transition duration-200"
        >
          <ShoppingBag size={16} className="text-emerald-400" />
          <span>CỬA HÀNG</span> <span className="text-slate-500 font-mono text-xs">↵</span>
        </button>
      </div>

      {/* CENTER INTERACTIVE SECTION */}
      <div 
        className="relative z-30 w-full flex-1 flex flex-col items-center justify-center p-4 pointer-events-auto"
        style={{
          transform: `translate(${tilt.x * 12}px, ${tilt.y * 12}px)`,
          transition: 'transform 0.1s ease-out',
        }}
      >
        {/* Central Activities button placed exactly near the center campfire/tent */}
        <div className="mt-20 sm:mt-24 mb-4 pointer-events-auto">
          <button
            onClick={() => setActiveModal('activities')}
            className="px-10 py-4 bg-gradient-to-b from-[#1b1c24] to-[#0a0b10] text-amber-400 text-lg sm:text-2xl font-black rounded-2xl flex items-center gap-3 border-[4px] border-amber-500 shadow-[0_12px_40px_rgba(0,0,0,0.8)] hover:scale-105 hover:border-amber-400 active:scale-95 transition-all tracking-wider select-none cursor-pointer"
            style={{ 
              boxShadow: '0 10px 30px rgba(0,0,0,0.5), inset 0 2px 4px rgba(255,255,255,0.05)'
            }}
          >
            <span className="flex items-center gap-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
              <span>🔥 HOẠT ĐỘNG</span>
              <span className="text-amber-400 font-mono text-sm sm:text-base">↵</span>
            </span>
          </button>
        </div>
      </div>

      {/* 📅 7-DAY LOGIN STREAK RIBBON - FLOATS BEAUTIFULLY AT THE BOTTOM CENTER (INCREDIBLY ADDICTIVE!) */}
      <div 
        className="absolute z-35 bottom-[76px] sm:bottom-[86px] left-1/2 -translate-x-1/2 w-full max-w-[290px] sm:max-w-md bg-slate-950/90 border border-amber-500/50 rounded-2xl px-3 py-2 sm:py-3 shadow-[0_10px_25px_rgba(0,0,0,0.6)] flex flex-col items-center gap-1.5 pointer-events-auto transition duration-200 hover:border-amber-400"
        style={{
          transform: `translate(calc(-50% + ${tilt.x * -6}px), ${tilt.y * -6}px)`,
        }}
      >
        <div className="w-full flex justify-between items-center px-1">
          <div className="flex items-center gap-1">
            <span className="text-[10px] sm:text-xs font-black text-amber-400 font-mono tracking-wider animate-pulse">
              🔥 ĐIỂM DANH: NGÀY {loginStreak}/7
            </span>
            {equippedTitle && (
              <span className="text-[8px] bg-amber-500/20 text-yellow-300 px-1.5 py-0.5 rounded font-mono font-bold">
                ⟨{equippedTitle}⟩
              </span>
            )}
          </div>
          <button 
            disabled={claimedToday}
            onClick={handleClaimDailyStreak}
            className={`px-3 py-1 rounded-xl text-[9px] sm:text-xs font-black tracking-wider uppercase transition-all duration-150 ${
              claimedToday 
                ? 'bg-slate-900 text-slate-500 border border-slate-800' 
                : 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 hover:scale-105 active:scale-95 shadow-md border border-amber-300'
            }`}
          >
            {claimedToday ? 'ĐÃ ĐIỂM DANH' : 'NHẬN QUÀ 🎁'}
          </button>
        </div>
        
        {/* 7 Daily nodes */}
        <div className="w-full grid grid-cols-7 gap-1">
          {[1, 2, 3, 4, 5, 6, 7].map((day) => {
            const isCompleted = day < loginStreak || (day === loginStreak && claimedToday);
            const isActive = day === loginStreak && !claimedToday;
            const rewardText = ['+30🪙', '+50🪙', '+80🪙', '+100🪙', '+150🪙', '+200🪙', '💎+🎁'][day - 1];
            
            return (
              <div 
                key={day}
                className={`relative flex flex-col items-center py-1 sm:py-1.5 rounded-lg border text-[8px] font-mono font-bold transition-all ${
                  isCompleted 
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.2)]' 
                    : isActive 
                      ? 'bg-rose-500/20 border-rose-500 text-rose-300 animate-pulse shadow-[0_0_10px_rgba(244,63,94,0.3)]' 
                      : 'bg-slate-900/60 border-slate-800 text-slate-500'
                }`}
              >
                <span>N{day}</span>
                <span className="text-[7px] scale-90 sm:scale-100 mt-0.5">{rewardText}</span>
                {isCompleted && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-slate-950 text-[6px] w-2.5 h-2.5 rounded-full flex items-center justify-center leading-none font-sans font-black">✓</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* BOTTOM CONTROL NAVIGATION BUTTONS: Thú Cưng (bottom-left corner), Giải Đấu (bottom-right corner) */}
      <div className="relative z-30 w-full px-6 pb-6 flex items-end justify-between pointer-events-auto">
        <button
          onClick={() => setActiveModal('pet')}
          className="px-6 py-2.5 bg-slate-950/95 hover:bg-slate-900 text-white text-xs sm:text-sm font-black rounded-xl border-2 border-slate-800 shadow-lg flex items-center gap-2 active:scale-95 transition"
          style={{
            transform: `translate(${tilt.x * -6}px, ${tilt.y * -6}px)`,
          }}
        >
          <PetIcon size={16} className="text-teal-400" />
          <span>THÚ CƯNG</span> <span className="text-slate-500 font-mono text-xs">↵</span>
        </button>

        <button
          onClick={() => setActiveModal('tournament')}
          className="px-6 py-2.5 bg-slate-950/95 hover:bg-slate-900 text-white text-xs sm:text-sm font-black rounded-xl border-2 border-slate-800 shadow-lg flex items-center gap-2 active:scale-95 transition"
          style={{
            transform: `translate(${tilt.x * -6}px, ${tilt.y * -6}px)`,
          }}
        >
          <Award size={16} className="text-rose-400" />
          <span>GIẢI ĐẤU & DANH HIỆU</span> <span className="text-slate-500 font-mono text-xs">↵</span>
        </button>
      </div>

      {/* --- MODAL 1: BẢNG XẾP HẠNG (High scores / Leaderboard) --- */}
      {activeModal === 'leaderboard' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setActiveModal(null)}>
          <div className="w-full max-w-md bg-[#1d1f2b] border-[3px] border-amber-400/80 rounded-2xl p-6 shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-black text-[#facc15] tracking-wide text-center mb-4 flex items-center justify-center gap-2 font-mono">
              🏆 BẢNG XẾP HẠNG PHAT-CRAFT
            </h3>

            <div className="rounded-xl overflow-hidden bg-slate-900/60 border border-slate-800 p-2 mb-5 space-y-1 max-h-64 overflow-y-auto">
              {highScores.length === 0 ? (
                <p className="py-8 text-center text-slate-400 text-sm font-mono">Chưa có thành tích nào. Hãy tham gia trại dã ngoại và chinh phục kỷ lục đầu tiên!</p>
              ) : (
                highScores.map((s: any, i: number) => (
                  <div key={i} className={`flex justify-between items-center px-4 py-2.5 rounded-lg font-mono text-sm transition-all ${
                    i === 0 ? 'bg-yellow-500/15 border border-yellow-500/30 text-yellow-300' :
                    i === 1 ? 'bg-slate-300/10 border border-slate-300/20 text-slate-300' :
                    i === 2 ? 'bg-amber-600/10 border border-amber-600/20 text-amber-500' : 'text-slate-300'
                  }`}>
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold text-xs w-6 text-center">
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                      </span>
                      <span className="font-bold">{s.name || 'Người Chơi'}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-amber-400 font-bold">{s.score?.toLocaleString()} pts</span>
                      <span className="text-[10px] opacity-50">Lv{s.level || 1}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <button onClick={() => setActiveModal(null)} className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition">
              ĐÓNG CỬA SỔ
            </button>
          </div>
        </div>
      )}

      {/* --- MODAL 2: HOẠT ĐỘNG (Start Screen Main Activities Options) --- */}
      {activeModal === 'activities' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setActiveModal(null)}>
          <div className="w-full max-w-sm bg-[#1d1f2b] border-[3px] border-amber-400 rounded-2xl p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-black text-amber-400 tracking-wide text-center mb-6 flex items-center justify-center gap-2 font-mono">
              ⛺ HOẠT ĐỘNG TRẠI TỘC
            </h3>

            <div className="space-y-3.5 mb-6">
              {hasSave && (
                <button onClick={() => { setActiveModal(null); onContinue(); }}
                  className="w-full py-3.5 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-md border border-sky-400/30 flex items-center justify-center gap-2 active:scale-95 transition text-base">
                  <span>↻ TIẾP TỤC DÃ NGOẠI</span>
                </button>
              )}

              {/* Instant One-Click Play Button (Very requested by players) */}
              <button onClick={() => { 
                const name = generateRandomSurvivalName();
                onStart(name, 0, 'none', 'male');
                setActiveModal(null);
              }}
                className="w-full py-3.5 bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-black rounded-xl shadow-[0_4px_15px_rgba(245,158,11,0.35)] border-2 border-amber-400 flex items-center justify-center gap-2 active:scale-95 transition text-base animate-pulse"
                style={{ textShadow: '0 1px 1px rgba(255,255,255,0.1)' }}
              >
                <span>⚡ CHƠI NGAY (KHỞI HÀNH NHANH)</span>
              </button>

              <button onClick={() => { 
                setSelectedGender('male'); 
                setCharName(generateRandomSurvivalName()); 
                setCharError(''); 
                setShowNamePrompt(true); 
                setActiveModal(null); 
              }}
                className="w-full py-3 bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-700 hover:to-slate-800 text-slate-200 font-bold rounded-xl shadow-sm border border-slate-700 flex items-center justify-center gap-2 active:scale-95 transition text-sm">
                <span>▶ TỰ CHỌN NHÂN VẬT & ĐẶT TÊN</span>
              </button>


              <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-800 space-y-2">
                <span className="text-[11px] font-bold text-teal-400 tracking-wide uppercase block">Tính năng nổi bật đang diễn ra:</span>
                <div className="text-xs text-slate-300 space-y-1.5 font-sans leading-relaxed">
                  <p>• 🐺 <b>Đồng hành Thú cưng</b>: Chọn Sói, Rồng hoặc Phượng Hoàng để hỗ trợ chiến đấu tự động.</p>
                  <p>• 🏆 <b>Thử thách tuần</b>: Chặt gỗ, đào quặng, săn boss nhận hàng trăm vàng thưởng rủng rỉnh.</p>
                  <p>• 💎 <b>Cơn sốt đào mỏ</b>: Chế tạo khiên, giáo để sinh tồn qua những cơn bão Đêm Trăng Máu dữ dội.</p>
                </div>
              </div>
            </div>

            <button onClick={() => setActiveModal(null)} className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition">
              QUAY LẠI SÂN TRẠI
            </button>
          </div>
        </div>
      )}

      {/* --- NAME PROMPT OVERLAY (Trình tạo nhân vật) --- */}
      {showNamePrompt && (
        <div 
          className="absolute inset-0 z-[60] flex flex-col items-center justify-between p-4 sm:p-6 text-white animate-fade-in"
          style={{
            backgroundImage: `url(${bgBlurImg})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          onClick={e => e.stopPropagation()}
        >
          {/* Subtle vignette layer for dramatic lighting */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/90 pointer-events-none" />

          {/* Header Title */}
          <div className="relative z-10 text-center mt-2 sm:mt-6">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-wider text-amber-400 uppercase drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)] font-mono">
              CHỌN NHÂN VẬT CỦA BẠN
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 font-medium tracking-wide mt-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
              Chọn giới tính và đặt tên để bắt đầu hành trình sinh tồn Hardcore
            </p>
          </div>

          {/* Two Character Cards Section */}
          <div className="relative z-10 w-full max-w-4xl flex-1 flex items-center justify-center gap-6 sm:gap-12 px-2 my-4">
            {/* Male Card */}
            <div 
              onClick={() => { setSelectedGender('male'); setCharError(''); }}
              className={`relative cursor-pointer rounded-2xl overflow-hidden transition-all duration-300 shadow-2xl flex flex-col items-center justify-end w-[140px] sm:w-[220px] h-[220px] sm:h-[320px] border-3 ${
                selectedGender === 'male' 
                  ? 'border-amber-400 scale-105 shadow-[0_0_25px_rgba(251,191,36,0.5)] translate-y-[-8px]' 
                  : 'border-slate-700/80 hover:border-slate-400 opacity-60 hover:opacity-90'
              }`}
            >
              {/* Cinematic Image */}
              <img 
                src={maleCharImg} 
                alt="Male character" 
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover select-none"
              />
              {/* Highlight Light overlay when selected */}
              {selectedGender === 'male' && (
                <div className="absolute inset-0 bg-amber-400/10 mix-blend-color-dodge animate-pulse-light" />
              )}
              {/* Vignette/Shadow inside card */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />

              {/* Character Description Overlay on hover/select */}
              <div className="absolute bottom-4 left-0 right-0 p-2 text-center pointer-events-none bg-black/40 backdrop-blur-[1px] hidden sm:block">
                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block">CHIẾN BINH NAM</span>
                <span className="text-[9px] text-amber-200 block mt-0.5 font-mono">Vóc dáng khỏe khoắn, trang bị đầy đủ</span>
              </div>
            </div>

            {/* Female Card */}
            <div 
              onClick={() => { setSelectedGender('female'); setCharError(''); }}
              className={`relative cursor-pointer rounded-2xl overflow-hidden transition-all duration-300 shadow-2xl flex flex-col items-center justify-end w-[140px] sm:w-[220px] h-[220px] sm:h-[320px] border-3 ${
                selectedGender === 'female' 
                  ? 'border-emerald-400 scale-105 shadow-[0_0_25px_rgba(52,211,153,0.5)] translate-y-[-8px]' 
                  : 'border-slate-700/80 hover:border-slate-400 opacity-60 hover:opacity-90'
              }`}
            >
              {/* Cinematic Image */}
              <img 
                src={femaleCharImg} 
                alt="Female character" 
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover select-none"
              />
              {/* Highlight Light overlay when selected */}
              {selectedGender === 'female' && (
                <div className="absolute inset-0 bg-emerald-400/10 mix-blend-color-dodge animate-pulse-light" />
              )}
              {/* Vignette/Shadow inside card */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />

              {/* Character Description Overlay on hover/select */}
              <div className="absolute bottom-4 left-0 right-0 p-2 text-center pointer-events-none bg-black/40 backdrop-blur-[1px] hidden sm:block">
                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block">NỮ CHIẾN BINH</span>
                <span className="text-[9px] text-emerald-200 block mt-0.5 font-mono">Nhanh nhẹn, trang phục tối tân</span>
              </div>
            </div>
          </div>

          {/* Under-character Buttons (Round buttons with label) */}
          <div className="relative z-10 w-full max-w-4xl flex justify-center gap-6 sm:gap-12 px-2 -mt-2 mb-6">
            <button 
              onClick={() => { setSelectedGender('male'); setCharError(''); }}
              className={`w-[140px] sm:w-[220px] py-2 sm:py-3 rounded-full flex items-center justify-center gap-2 font-bold text-sm sm:text-base border-2 transition-all ${
                selectedGender === 'male' 
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-md font-extrabold' 
                  : 'bg-black/50 border-slate-700 text-slate-400 hover:border-slate-500'
              }`}
            >
              <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[8px] ${selectedGender === 'male' ? 'bg-amber-400 border-amber-300 text-black' : 'border-slate-600'}`}>
                {selectedGender === 'male' && '✓'}
              </span>
              <span>NAM</span>
            </button>

            <button 
              onClick={() => { setSelectedGender('female'); setCharError(''); }}
              className={`w-[140px] sm:w-[220px] py-2 sm:py-3 rounded-full flex items-center justify-center gap-2 font-bold text-sm sm:text-base border-2 transition-all ${
                selectedGender === 'female' 
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-md font-extrabold' 
                  : 'bg-black/50 border-slate-700 text-slate-400 hover:border-slate-500'
              }`}
            >
              <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[8px] ${selectedGender === 'female' ? 'bg-emerald-400 border-emerald-300 text-black' : 'border-slate-600'}`}>
                {selectedGender === 'female' && '✓'}
              </span>
              <span>NỮ</span>
            </button>
          </div>

          {/* Name Input & Action Area */}
          <div className="relative z-10 w-full max-w-lg bg-black/75 p-4 sm:p-6 rounded-2xl border border-slate-800/80 shadow-2xl flex flex-col gap-4 mb-2 sm:mb-6">
            {/* Error Message if any */}
            {charError && (
              <div className="text-red-400 text-xs text-center font-bold font-mono animate-bounce">
                ⚠️ {charError}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3.5">
              <div className="flex-1">
                <label className="text-xs font-bold text-slate-400 block mb-1.5 uppercase tracking-wider font-mono">Tên nhân vật</label>
                <input
                  autoFocus
                  value={charName}
                  onChange={e => { setCharName(e.target.value.slice(0, 16)); setCharError(''); }}
                  placeholder="Nhập tên dũng sĩ..."
                  className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl outline-none font-bold text-base text-center text-white focus:border-amber-400 transition"
                />
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={() => { setShowNamePrompt(false); setActiveModal('activities'); }} 
                  className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-400 text-sm font-bold rounded-xl transition active:scale-95 border border-slate-700"
                >
                  QUAY LẠI
                </button>
                <button 
                  onClick={handleStartGameWithCustom}
                  className="flex-1 sm:flex-initial px-6 py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black rounded-xl shadow-lg flex items-center justify-center gap-2 active:scale-95 transition text-base tracking-wide"
                >
                  <span>BẮT ĐẦU</span>
                  <span>🚀</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 3: CỬA HÀNG (Shop Merchant Preview) --- */}
      {activeModal === 'shop' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setActiveModal(null)}>
          <div className="w-full max-w-md bg-[#1d1f2b] border-[3px] border-amber-400 rounded-2xl p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-2xl font-black text-amber-400 tracking-wide flex items-center gap-2 font-mono">
                🏪 THƯƠNG NHÂN LANG THANG
              </h3>
              <div className="px-3 py-1 bg-slate-900 rounded-lg border border-slate-800 text-yellow-400 font-bold font-mono text-sm">
                +{starterBonusCoins} Xu
              </div>
            </div>

            <p className="text-slate-400 text-xs mb-4 leading-relaxed">
              Chào mừng lữ khách! Thợ săn của bộ tộc có đem về một số gói hành trang chất lượng cao để hỗ trợ bạn khởi hành sinh tồn tự tin hơn:
            </p>

            <div className="space-y-3 mb-5">
              {/* Beginner gift pack */}
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-white text-sm">🎁 Hộp Quà Tân Thủ</h4>
                  <p className="text-[11px] text-slate-400">Nhận ngay +50 Xu vàng hỗ trợ mua đồ ăn lúc đói.</p>
                </div>
                <button
                  disabled={claimedStarterGift}
                  onClick={handleClaimStarterGift}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                    claimedStarterGift ? 'bg-slate-800 text-slate-500' : 'bg-amber-500 hover:bg-amber-400 text-black active:scale-95'
                  }`}
                >
                  {claimedStarterGift ? 'ĐÃ NHẬN' : 'NHẬN QUÀ'}
                </button>
              </div>

              {/* Starter Weapon Pack */}
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 flex items-center justify-between opacity-80">
                <div>
                  <h4 className="font-bold text-slate-200 text-sm">⚔️ Gói Kiếm Sắt Cường Hóa</h4>
                  <p className="text-[11px] text-slate-400">Trang bị sẵn Kiếm sắt tấn công mạnh mẽ khi khởi đầu.</p>
                </div>
                <span className="px-3 py-1 bg-slate-800 rounded text-amber-500 text-[10px] font-bold">200 Xu</span>
              </div>

              {/* Explorer Rucksack */}
              <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 flex items-center justify-between opacity-80">
                <div>
                  <h4 className="font-bold text-slate-200 text-sm">🎒 Balo Thợ Săn Rừng Sâu</h4>
                  <p className="text-[11px] text-slate-400">+10 Thịt nướng, +5 Táo đỏ, +2 Bình nước hồi phục sinh lực.</p>
                </div>
                <span className="px-3 py-1 bg-slate-800 rounded text-amber-500 text-[10px] font-bold">120 Xu</span>
              </div>
            </div>

            <button onClick={() => setActiveModal(null)} className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition">
              ĐÓNG CỬA HÀNG
            </button>
          </div>
        </div>
      )}

      {/* --- MODAL 4: THÚ CƯNG (Interactive Pet Choice) --- */}
      {activeModal === 'pet' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setActiveModal(null)}>
          <div className="w-full max-w-md bg-[#1d1f2b] border-[3px] border-teal-500 rounded-2xl p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-2xl font-black text-teal-400 tracking-wide text-center mb-2 flex items-center justify-center gap-2 font-mono">
              🐾 THÚ CƯNG ĐỒNG HÀNH
            </h3>
            <p className="text-slate-400 text-xs text-center mb-5 leading-relaxed">
              Thú cưng sẽ tự động đi theo hỗ trợ dũng sĩ nhặt đồ, tấn công quái vật và hồi sinh khi gục ngã!
            </p>

            <div className="grid grid-cols-3 gap-3 mb-5">
              {/* Pet Option 1: Wolf */}
              <button
                onClick={() => handleSelectPet('wolf')}
                className={`p-3 rounded-xl border flex flex-col items-center justify-between transition ${
                  selectedPet === 'wolf' ? 'bg-teal-500/10 border-teal-400 shadow-lg scale-105' : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span className="text-3xl mb-1 filter drop-shadow">🐺</span>
                <span className="text-xs font-bold text-white">SÓI CHIẾN</span>
                <span className="text-[9px] text-slate-400 text-center mt-1">Cận chiến tốc độ</span>
              </button>

              {/* Pet Option 2: Baby Dragon */}
              <button
                onClick={() => handleSelectPet('baby_dragon')}
                className={`p-3 rounded-xl border flex flex-col items-center justify-between transition ${
                  selectedPet === 'baby_dragon' ? 'bg-teal-500/10 border-teal-400 shadow-lg scale-105' : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span className="text-3xl mb-1 filter drop-shadow">🐉</span>
                <span className="text-xs font-bold text-white">RỒNG CON</span>
                <span className="text-[9px] text-slate-400 text-center mt-1">Bắn lửa từ xa</span>
              </button>

              {/* Pet Option 3: Phoenix (Fox representation) */}
              <button
                onClick={() => handleSelectPet('fox')}
                className={`p-3 rounded-xl border flex flex-col items-center justify-between transition ${
                  selectedPet === 'fox' ? 'bg-teal-500/10 border-teal-400 shadow-lg scale-105' : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <span className="text-3xl mb-1 filter drop-shadow">🦊</span>
                <span className="text-xs font-bold text-white">CÁO CAM</span>
                <span className="text-[9px] text-slate-400 text-center mt-1">Nhặt đồ cực nhanh</span>
              </button>
            </div>

            {selectedPet !== 'none' ? (
              <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/30 text-xs text-slate-300 mb-5 leading-relaxed">
                <p className="text-teal-400 font-bold mb-1">
                  Đã khóa lựa chọn: {selectedPet === 'wolf' ? '🐺 Sói Chiến' : selectedPet === 'baby_dragon' ? '🐉 Rồng Con' : '🦊 Cáo Cam'}
                </p>
                {selectedPet === 'wolf' && 'Sói Chiến sẽ cùng bạn chinh chiến mọi bản đồ, nanh vuốt tàn nhẫn và tốc độ siêu nhanh.'}
                {selectedPet === 'baby_dragon' && 'Rồng Con có khả năng khạc ra cầu lửa thiêu cháy kẻ địch tầm xa cực kỳ lợi hại.'}
                {selectedPet === 'fox' && 'Cáo Cam nhanh nhẹn thu thập vật phẩm xung quanh dũng sĩ, giúp bạn tập trung chiến đấu.'}
              </div>
            ) : (
              <p className="text-center text-xs text-rose-400 mb-5 font-bold animate-pulse">Hãy chọn một chú thú cưng đồng hành trước khi khởi hành!</p>
            )}

            <button onClick={() => setActiveModal(null)} className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition">
              ĐỒNG Ý LỰA CHỌN
            </button>
          </div>
        </div>
      )}

      {/* --- MODAL 5: GIẢI ĐẤU & DANH HIỆU (Tournaments with embedded Lucky Spin Wheel & Title Selectors) --- */}
      {activeModal === 'tournament' && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in" onClick={() => setActiveModal(null)}>
          <div className="w-full max-w-md bg-[#1d1f2b] border-[3px] border-rose-500 rounded-2xl p-5 sm:p-6 shadow-2xl relative" onClick={e => e.stopPropagation()}>
            
            <h3 className="text-xl sm:text-2xl font-black text-rose-500 tracking-wide text-center mb-1 flex items-center justify-center gap-2 font-mono">
              ⚔️ ĐẤU TRƯỜNG & DANH VỌNG
            </h3>
            <p className="text-slate-400 text-[11px] text-center mb-4 leading-relaxed">
              Nhận hành trang dã ngoại may mắn hoặc lựa chọn Danh Hiệu tôn quý để nhận hiệu ứng vĩnh viễn trong màn chơi!
            </p>

            {/* Premium Tab Selector Buttons */}
            <div className="flex gap-2 p-1 bg-slate-900/80 rounded-xl border border-slate-800/80 mb-4">
              <button
                onClick={() => setTournamentTab('spin')}
                className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${
                  tournamentTab === 'spin'
                    ? 'bg-gradient-to-r from-rose-600 to-rose-700 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🎰 VÒNG QUAY MAY MẮN
              </button>
              <button
                onClick={() => setTournamentTab('titles')}
                className={`flex-1 py-2 rounded-lg text-xs font-black transition-all ${
                  tournamentTab === 'titles'
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                👑 DANH HIỆU BỘ TỘC
              </button>
            </div>

            {tournamentTab === 'spin' ? (
              /* TAB 1: EMBEDDED LUCKY SPIN WHEEL */
              <div className="flex flex-col items-center justify-center mb-4 relative py-1">
                <div className="relative w-44 h-44 rounded-full border-4 border-amber-400 bg-slate-950 flex items-center justify-center overflow-hidden shadow-xl"
                     style={{ transform: `rotate(${spinAngle}deg)`, transition: isSpinning ? 'transform 3s cubic-bezier(0.1, 0.8, 0.2, 1)' : 'none' }}>
                  {/* Visual Wheel slices */}
                  {[0, 60, 120, 180, 240, 300].map((deg, index) => (
                    <div key={index} className="absolute inset-0 origin-center" style={{ transform: `rotate(${deg}deg)` }}>
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[2px] h-22 bg-amber-400/30" />
                      <span className="absolute top-4 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-200 select-none font-mono" style={{ transform: 'rotate(30deg)' }}>
                        {['30 Vàng', '10 Sắt', '1 Ngọc', '2 Táo', '5 Gỗ', '1 Lửa'][index]}
                      </span>
                    </div>
                  ))}
                  {/* Center Core Pin */}
                  <div className="absolute w-8 h-8 rounded-full bg-slate-900 border-2 border-amber-400 flex items-center justify-center text-xs font-bold text-amber-400 z-10" />
                </div>

                {/* Indicator needle pointer */}
                <div className="absolute top-1 left-1/2 -translate-x-1/2 -translate-y-2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[18px] border-t-amber-400 z-20" />

                {/* Trigger Button */}
                <button
                  disabled={isSpinning}
                  onClick={triggerLuckySpin}
                  className={`mt-4 px-6 py-2.5 rounded-xl text-xs font-black tracking-wider transition active:scale-95 border-2 ${
                    isSpinning
                      ? 'bg-slate-800 border-slate-700 text-slate-500'
                      : 'bg-rose-500 hover:bg-rose-400 border-rose-300 text-white shadow-md animate-pulse'
                  }`}
                >
                  {isSpinning ? 'ĐANG QUAY...' : 'QUAY MAY MẮN 🎰'}
                </button>

                {spinReward && (
                  <div className="mt-3.5 p-2 bg-rose-500/10 border border-rose-500/20 rounded-xl text-center w-full max-w-xs">
                    <span className="text-[10px] text-rose-300 block font-bold uppercase tracking-wide">🎁 QUÀ TÂN THỦ CỦA BẠN:</span>
                    <span className="text-sm font-black text-amber-300 font-mono">{spinReward}</span>
                  </div>
                )}
              </div>
            ) : (
              /* TAB 2: EXCLUSIVE LEGENDARY TITLES LIST (EXTREMELY ADDICTIVE PROGRESSIVE ELEMENT) */
              <div className="space-y-2.5 max-h-72 overflow-y-auto mb-4 pr-1 scrollbar-thin scrollbar-thumb-slate-800">
                {[
                  {
                    id: 'Chúa Tể Hoang Dã',
                    icon: '👑',
                    theme: 'from-yellow-500/10 to-amber-500/15 border-amber-500 text-yellow-300',
                    badge: 'bg-amber-500 text-slate-950',
                    desc: 'Săn Boss dã ngoại cực đỉnh. Nhận vĩnh viễn +15% Tốc đánh và Sát thương.'
                  },
                  {
                    id: 'Kỵ Sĩ Gió Lốc',
                    icon: '🏇',
                    theme: 'from-cyan-500/10 to-blue-500/15 border-cyan-500 text-cyan-300',
                    badge: 'bg-cyan-500 text-slate-950',
                    desc: 'Hơi thở của gió. +20% Tốc độ di chuyển, không bao giờ kiệt sức khi chạy nhanh.'
                  },
                  {
                    id: 'Vua Đào Mỏ',
                    icon: '💎',
                    theme: 'from-emerald-500/10 to-teal-500/15 border-emerald-500 text-emerald-300',
                    badge: 'bg-emerald-500 text-slate-950',
                    desc: 'Bậc thầy địa chất. Nhân đôi sản lượng quặng khai thác than, sắt, vàng và ngọc.'
                  },
                  {
                    id: 'Kẻ Bất Tử Đêm Trăng',
                    icon: '🛡️',
                    theme: 'from-indigo-500/10 to-purple-500/15 border-indigo-500 text-indigo-300',
                    badge: 'bg-indigo-500 text-white',
                    desc: 'Sinh mệnh vô song. Tự động hồi phục +3 sinh lực mỗi giây khi máu dưới 50%.'
                  },
                  {
                    id: 'Vua Huấn Luyện Thú',
                    icon: '🦊',
                    theme: 'from-teal-500/10 to-emerald-500/15 border-teal-500 text-teal-300',
                    badge: 'bg-teal-500 text-slate-950',
                    desc: 'Đồng hành tối thượng. Nhân đôi tầm nhặt đồ và tăng 50% sát thương cho Thú cưng.'
                  },
                  {
                    id: 'Thợ Săn Tiền Thưởng',
                    icon: '🎯',
                    theme: 'from-rose-500/10 to-pink-500/15 border-rose-500 text-rose-300',
                    badge: 'bg-rose-500 text-white',
                    desc: 'Lữ khách giàu sang. Tăng 35% lượng Xu Vàng nhận được từ quái vật rơi ra.'
                  }
                ].map((title) => {
                  const isEquipped = equippedTitle === title.id;
                  return (
                    <div
                      key={title.id}
                      onClick={() => handleEquipTitle(title.id)}
                      className={`p-3 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 cursor-pointer transition-all duration-150 ${
                        isEquipped 
                          ? `bg-gradient-to-r ${title.theme} scale-[0.99] border-2 shadow-inner` 
                          : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-base">{title.icon}</span>
                          <span className={`text-xs sm:text-sm font-black font-mono tracking-wide ${isEquipped ? 'text-amber-400 animate-pulse' : 'text-slate-200'}`}>
                            {title.id}
                          </span>
                          {isEquipped && (
                            <span className="text-[8px] px-1 py-0.5 bg-yellow-400 text-black rounded font-black font-sans tracking-tight">
                              ĐANG DÙNG
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 leading-normal font-sans">
                          {title.desc}
                        </p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEquipTitle(title.id);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${
                          isEquipped
                            ? 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                            : 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 active:scale-95 shadow'
                        }`}
                      >
                        {isEquipped ? 'THÁO RA' : 'SỬ DỤNG'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <button onClick={() => setActiveModal(null)} className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition font-mono text-sm">
              ĐÓNG CỬA SỔ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
