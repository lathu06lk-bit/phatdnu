import { useState, useEffect } from 'react';
import { ItemType, Rarity } from './constants';
import { SFX } from './audio';

interface FeaturesPanelProps {
  engine: any;
  onClose: () => void;
}

const MONO = { fontFamily: 'monospace' };

export function FeaturesPanel({ engine, onClose }: FeaturesPanelProps) {
  const player = engine?.player;
  const [activeTab, setActiveTab] = useState<'all' | 'combat' | 'survival' | 'progression'>('all');
  const [uiTick, setUiTick] = useState(0);

  // Force re-render periodically
  useEffect(() => {
    const interval = setInterval(() => {
      setUiTick(t => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!player) return null;

  void uiTick; // prevent unused warning

  // Safe default initializations for 20 features
  const selectedTitle = player.selectedTitle || '';
  const streakShields = player.streakShields ?? 1;
  const baseTurretLevel = player.baseTurretLevel ?? 0;
  const sprinklerActive = !!player.sprinklerActive;
  const bloodMoonShards = player.bloodMoonShards ?? 0;
  const weeklyQuests = player.weeklyQuests || [
    { id: 'wq_wood', desc: 'Chặt 200 Gỗ', progress: 0, target: 200, claimed: false, rewardCoins: 150 },
    { id: 'wq_ore', desc: 'Khai thác 100 Quặng Sắt/Vàng/Than', progress: 0, target: 100, claimed: false, rewardCoins: 200 },
    { id: 'wq_boss', desc: 'Đánh bại 3 Boss bất kỳ', progress: 0, target: 3, claimed: false, rewardCoins: 400 }
  ];
  const miningRushTimer = player.miningRushTimer ?? 0;
  const miningConsecutiveHits = player.miningConsecutiveHits ?? 0;
  const staminaPotionTimer = player.staminaPotionTimer ?? 0;
  const treasureKeys = player.treasureKeys ?? 0;

  void staminaPotionTimer; // prevent unused warning

  // Achievements unlocked helper
  const isAchievementUnlocked = (id: string) => {
    const a = engine.achievements?.find((x: any) => x.id === id);
    return !!(a && a.unlocked);
  };

  // 1. Titles System
  const TITLES_LIST = [
    { name: 'Dũng Sĩ Diệt Rồng', desc: 'Sát thương +5. Cần tiêu diệt Rồng Boss.', req: 'boss_kill', reqDesc: 'Diệt Rồng Boss' },
    { name: 'Thợ Săn Cổ Đại', desc: 'Sát thương +8. Cần tiêu diệt Khủng Long/Rồng 3 Đầu.', req: 'boss_kill3', reqDesc: 'Diệt Boss Cổ Đại' },
    { name: 'Kiến Trúc Sư Trưởng', desc: 'Phòng thủ +6. Cần nâng cấp căn cứ lên Thành Phố.', req: 'build_city', reqDesc: 'Căn cứ Thành Phố' },
    { name: 'Huyền Thoại Bất Tử', desc: 'Sát thương +10, Phòng thủ +10, Tốc độ +15%. Cần hoàn thành truyện chính.', req: 'story_complete', reqDesc: 'Hoàn thành Cốt Truyện' },
    { name: 'Nhà Sưu Tầm', desc: 'Sát thương +3, Phòng thủ +3. Cần khám phá 10 loại sinh vật.', req: 'bestiary_half', reqDesc: 'Khám phá 10 sinh vật' },
    { name: 'Bất Tử', desc: 'Phòng thủ +4, Kháng sát thương. Cần sống sót 5 phút.', req: 'survive_5min', reqDesc: 'Sống sót 5 phút' },
  ];

  const handleEquipTitle = (titleName: string) => {
    if (player.selectedTitle === titleName) {
      player.selectedTitle = '';
    } else {
      player.selectedTitle = titleName;
      SFX.achievement?.();
    }
    engine.updateCombatStats?.();
    setUiTick(t => t + 1);
  };

  // 2. Pet Ultimate Upgrade
  const handleUpgradePet = () => {
    if (player.coins >= 80) {
      player.coins -= 80;
      player.petLevel = (player.petLevel || 1) + 1;
      player.petXp = 0;
      SFX.achievement?.();
      engine.addToast?.('🎉 Đã nâng cấp Thú Cưng! Kỹ năng mạnh mẽ hơn!', '#ffe060');
      engine.updateCombatStats?.();
      setUiTick(t => t + 1);
    } else {
      engine.addToast?.('Không đủ Xu (Cần 80 Xu)!', '#ff4444');
    }
  };

  // 3. Campfire Multi-ingredient Feast Cooking
  const canCookFeast = player.wood >= 15 && player.rawMeat >= 2 && player.berries >= 5;
  const handleCookFeast = () => {
    if (canCookFeast) {
      player.wood -= 15;
      player.rawMeat -= 2;
      player.berries -= 5;
      player.health = player.maxHealth;
      player.hunger = Math.min(100, player.hunger + 60);
      player.strengthBuffTimer = 30000; // 30 seconds strength boost!
      engine.updateCombatStats?.();
      SFX.eat?.();
      engine.addToast?.('🍖 Đã nấu "Đại Tiệc Lửa Trại"! Hồi đầy máu & Tăng sức mạnh (30s)!', '#ff9a00');
      setUiTick(t => t + 1);
    } else {
      engine.addToast?.('Thiếu nguyên liệu dã ngoại!', '#ff4444');
    }
  };

  // 4. Farmland Sprinkler Speedup
  const handleToggleSprinkler = () => {
    player.sprinklerActive = !player.sprinklerActive;
    SFX.waterLap?.();
    engine.addToast?.(player.sprinklerActive ? '🌱 Hệ thống tưới tự động: BẬT (Cây lớn nhanh gấp đôi!)' : '🌱 Hệ thống tưới tự động: TẮT', '#5aff7a');
    setUiTick(t => t + 1);
  };

  // 5. Equipment Refinement / Star Upgrade
  const activeEquipSlot: 'weapon' | 'helm' | 'chest' | 'accessory' | null = 
    player.equipment.weapon ? 'weapon' : 
    player.equipment.chest ? 'chest' : 
    player.equipment.helm ? 'helm' : 
    player.equipment.accessory ? 'accessory' : null;

  const handleRefineEquip = () => {
    if (!activeEquipSlot) {
      engine.addToast?.('Hãy trang bị một vật phẩm trước!', '#ff4444');
      return;
    }
    const item = player.equipment[activeEquipSlot];
    const cost = 25 + (item.upgradeLevel || 0) * 15;
    if (player.coins >= cost) {
      player.coins -= cost;
      item.upgradeLevel = (item.upgradeLevel || 0) + 1;
      engine.updateCombatStats?.();
      SFX.mineBreak?.(false);
      engine.addToast?.(`✨ Cường hóa thành công! ${item.type} đạt +${item.upgradeLevel}!`, '#5aff7a');
      setUiTick(t => t + 1);
    } else {
      engine.addToast?.(`Không đủ Xu! Cần ${cost} Xu để nâng cấp.`, '#ff4444');
    }
  };

  // 7. Blood Moon Shards Exchange
  const handleExchangeShards = () => {
    if (bloodMoonShards >= 5) {
      player.bloodMoonShards -= 5;
      player.coins += 150;
      SFX.achievement?.();
      engine.addToast?.('🌑 Thu phục Mảnh Đỏ! Nhận 150 Xu vàng!', '#ffd700');
      setUiTick(t => t + 1);
    } else {
      engine.addToast?.('Không đủ Mảnh Đỏ (Cần 5)! Săn quái vật đêm Trăng Máu.', '#ff4444');
    }
  };

  // 8. Infinite Boss Rush Arena
  const spawnBossType = (type: string) => {
    if (player.coins >= 40) {
      player.coins -= 40;
      const angle = Math.random() * Math.PI * 2;
      const spawnX = player.x + Math.cos(angle) * 120;
      const spawnY = player.y + Math.sin(angle) * 120;
      const boss = engine.makeEnemy(type, spawnX, spawnY);
      engine.enemies.push(boss);
      SFX.bossBeat?.();
      engine.addToast?.(`🐉 Đã triệu hồi Boss ${type} khiêu chiến!`, '#ff4444');
      onClose();
    } else {
      engine.addToast?.('Không đủ Xu triệu hồi (Cần 40 Xu)!', '#ff4444');
    }
  };

  // 9. Wandering Merchant Trading
  const handleBuyDiscountSapphire = () => {
    if (player.coins >= 50) {
      player.coins -= 50;
      engine.giveItem(ItemType.Sapphire, 1, Rarity.Rare);
      SFX.craft?.();
      engine.addToast?.('🛒 Đã mua 1 Lam Ngọc giá hời!', '#3060e0');
      setUiTick(t => t + 1);
    } else {
      engine.addToast?.('Không đủ Xu!', '#ff4444');
    }
  };

  // 10. Weekly Quest Claim
  const handleClaimWeekly = (id: string, coins: number) => {
    const q = weeklyQuests.find((quest: any) => quest.id === id);
    if (q && q.progress >= q.target && !q.claimed) {
      q.claimed = true;
      player.coins += coins;
      engine.gainXp?.(100);
      SFX.achievement?.();
      engine.addToast?.(`🎁 Nhận thành công ${coins} Xu & 100 XP thưởng tuần!`, '#ffe060');
      setUiTick(t => t + 1);
    }
  };

  // 12. Stamina Potion Brewing
  const canBrewStamina = player.berries >= 8 && player.crystal >= 1;
  const handleBrewStamina = () => {
    if (canBrewStamina) {
      player.berries -= 8;
      player.crystal -= 1;
      player.staminaPotionTimer = 20000; // 20s infinite stamina!
      player.stamina = 100; // Fill stamina
      SFX.eat?.();
      engine.addToast?.('⚡ Đã uống Nước Thể Lực: Thể lực vô hạn trong 20 giây!', '#4ad0e0');
      setUiTick(t => t + 1);
    } else {
      engine.addToast?.('Thiếu Quả mọng hoặc Pha lê để bào chế!', '#ff4444');
    }
  };

  // 13. Locked Treasure Chest Opener (In-panel gacha!)
  const handleOpenAncientChest = () => {
    if (treasureKeys >= 1) {
      player.treasureKeys -= 1;
      const rewardsPool = [
        { type: ItemType.Ruby, count: 2, name: '2 Hồng Ngọc', rarity: Rarity.Legendary },
        { type: ItemType.Sapphire, count: 2, name: '2 Lam Ngọc', rarity: Rarity.Rare },
        { type: ItemType.GoldBar, count: 5, name: '5 Thỏi Vàng', rarity: Rarity.Epic },
        { type: ItemType.CrystalSword, count: 1, name: 'Thanh Kiếm Pha Lê', rarity: Rarity.Mythic },
        { type: ItemType.Gun, count: 1, name: 'Súng Cựu Binh', rarity: Rarity.Epic }
      ];
      const win = rewardsPool[Math.floor(Math.random() * rewardsPool.length)];
      engine.giveItem(win.type, win.count, win.rarity);
      SFX.achievement?.();
      engine.addToast?.(`🎁 Mở rương cổ cổ đại thành công! Nhận được: ${win.name}!`, '#ffd700');
      setUiTick(t => t + 1);
    } else {
      engine.addToast?.('Bạn không có Khóa Cổ Đại! Hãy đánh quái rớt khóa.', '#ff4444');
    }
  };

  // 14. Base Auto Sentry Defense
  const handleUpgradeTurret = () => {
    const cost = 50 + baseTurretLevel * 40;
    if (player.coins >= cost) {
      player.coins -= cost;
      player.baseTurretLevel = baseTurretLevel + 1;
      SFX.mineBreak?.(false);
      engine.addToast?.(`🛡️ Nâng cấp Trụ Phòng Thủ lên Cấp ${player.baseTurretLevel}! Tăng sát thương tầm gần!`, '#4ae0a0');
      setUiTick(t => t + 1);
    } else {
      engine.addToast?.(`Không đủ Xu! Cần ${cost} Xu để nâng cấp Trụ.`, '#ff4444');
    }
  };

  // 16. Nightmare Custom Wave
  const handleTriggerNightmareHorde = () => {
    if (!engine.insideHouse) {
      engine.worldEvent = 'blood_moon'; // Force Blood Moon storm
      engine.worldEventSpawnTimer = 100;
      engine.enemySpawnTimer = 100;
      SFX.bossBeat?.();
      engine.addToast?.('👹 LỜI NGUYỀN ÁC MỘNG KÍCH HOẠT! Quái vật ồ ạt tấn công!', '#ff0000');
      onClose();
    } else {
      engine.addToast?.('Không thể kích hoạt cơn ác mộng khi đang ở trong nhà!', '#ff4444');
    }
  };

  // 20. Daily Login Streak Freeze Shield
  const handleBuyStreakShield = () => {
    if (player.coins >= 60) {
      player.coins -= 60;
      player.streakShields = streakShields + 1;
      SFX.craft?.();
      engine.addToast?.('🛡️ Đã mua 1 Băng Bảo Vệ Chuỗi! Tự động giữ streak điểm danh nếu quên.', '#ffe060');
      setUiTick(t => t + 1);
    } else {
      engine.addToast?.('Không đủ Xu (Cần 60 Xu)!', '#ff4444');
    }
  };

  // Filter list based on tabs
  const isTabActive = (tab: string) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'combat' && ['combat', 'weather'].includes(tab)) return true;
    if (activeTab === 'survival' && ['farming', 'cooking', 'survival'].includes(tab)) return true;
    if (activeTab === 'progression' && ['progression', 'quests'].includes(tab)) return true;
    return false;
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.85)' }} onClick={onClose}>
      <div className="w-full max-w-2xl h-[90vh] rounded-xl flex flex-col overflow-hidden text-white" 
        style={{ background: '#0e0e1a', border: '3px solid #ffaa00', boxShadow: '0 0 25px rgba(255,170,0,0.25)' }} 
        onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div className="p-4 border-b border-yellow-500/20 bg-yellow-500/5 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-3xl animate-bounce">🏆</span>
            <div>
              <h2 className="text-lg font-bold text-yellow-400" style={MONO}>HÀNH TRÌNH 20 TÍNH NĂNG MỚI</h2>
              <p className="text-[10px] text-gray-400 font-medium">Bản cập nhật giữ chân người chơi tối thượng</p>
            </div>
          </div>
          <button onClick={onClose} className="px-3 py-1 bg-red-600/80 hover:bg-red-600 rounded-lg text-xs font-bold transition-colors">
            ← ĐÓNG
          </button>
        </div>

        {/* Currency summary strip */}
        <div className="px-4 py-2 bg-black/40 border-b border-yellow-500/10 flex flex-wrap justify-around gap-2 text-xs font-semibold" style={MONO}>
          <span className="text-yellow-400">🪙 Xu: {player.coins}</span>
          <span className="text-red-400">🌑 Mảnh Đỏ: {bloodMoonShards}</span>
          <span className="text-green-400">🔑 Khóa Cổ: {treasureKeys}</span>
          <span className="text-sky-400">🛡️ Khiên Streak: {streakShields}</span>
          <span className="text-yellow-300">⚔️ Danh Hiệu: {selectedTitle || 'Chưa trang bị'}</span>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-yellow-500/10 bg-black/20 text-xs">
          {[
            { id: 'all', label: '🌟 Tất Cả' },
            { id: 'combat', label: '⚔️ Chiến Đấu & Thời Tiết' },
            { id: 'survival', label: '🌲 Sinh Tồn & Nông Trại' },
            { id: 'progression', label: '👑 Tiến Trình & Nhiệm Vụ' }
          ].map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id as any)}
              className={`flex-1 py-3 text-center font-bold border-b-2 transition-all ${activeTab === t.id ? 'border-yellow-500 text-yellow-400 bg-yellow-500/5' : 'border-transparent text-gray-400 hover:text-white'}`} style={MONO}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Scrollable list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-[#111122] to-[#0e0e1a]">
          
          {/* CATEGORY: COMBAT */}
          {isTabActive('combat') && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-yellow-400/80 uppercase tracking-widest border-b border-yellow-500/10 pb-1">⚔️ Cơ Chế Chiến Đấu & Trụ Tự Động</h3>
              
              {/* Feature 1: Sentry Turret */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🛡️</span>
                    <h4 className="text-sm font-bold text-green-400">1. Súng Máy Căn Cứ Tự Động (Base Defense Sentry)</h4>
                  </div>
                  <p className="text-xs text-gray-300">Tự động bắn những tia phép gây sát thương lên quái xung quanh khi bạn đi thám hiểm.</p>
                  <p className="text-[10px] text-gray-400" style={MONO}>Cấp độ trụ hiện tại: <b className="text-green-400">Cấp {baseTurretLevel}</b> {baseTurretLevel > 0 ? `(Gây ${baseTurretLevel * 2 + 2} sát thương mỗi 1.5s)` : '(Chưa chế tạo)'}</p>
                </div>
                <button onClick={handleUpgradeTurret} className="px-3 py-1.5 bg-green-600 hover:bg-green-500 font-bold text-xs rounded transition-all shrink-0">
                  🔧 {baseTurretLevel === 0 ? 'Xây Trụ' : 'Nâng Cấp'} ({50 + baseTurretLevel * 40} Xu)
                </button>
              </div>

              {/* Feature 2: Titles System */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🏅</span>
                  <h4 className="text-sm font-bold text-yellow-400">2. Danh Hiệu Thành Tích (Title Stat Boosters)</h4>
                </div>
                <p className="text-xs text-gray-300">Trang bị các danh hiệu bạn đã mở khóa để nhận các chỉ số gia tăng vĩnh viễn.</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                  {TITLES_LIST.map(title => {
                    const unlocked = isAchievementUnlocked(title.req);
                    const equipped = selectedTitle === title.name;
                    return (
                      <div key={title.name} className="p-2 rounded bg-black/40 border flex justify-between items-center gap-2"
                        style={{ borderColor: equipped ? '#ffe060' : unlocked ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)' }}>
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold block" style={{ color: equipped ? '#ffe060' : unlocked ? '#fff' : '#666' }}>
                            {title.name} {!unlocked && '🔒'}
                          </span>
                          <span className="text-[9px] text-gray-400 block">{title.desc}</span>
                          {!unlocked && <span className="text-[8px] text-red-400 block">Yêu cầu: {title.reqDesc}</span>}
                        </div>
                        {unlocked && (
                          <button onClick={() => handleEquipTitle(title.name)} className={`px-2 py-1 rounded text-[10px] font-bold ${equipped ? 'bg-yellow-500 text-black' : 'bg-white/10 hover:bg-white/20'}`} style={MONO}>
                            {equipped ? '✓ DÙNG' : 'CHỌN'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Feature 3: Pet Active Ultimate Skills */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🐾</span>
                    <h4 className="text-sm font-bold text-sky-400">3. Chiêu Thức Thú Cưng Chủ Động (Pet Ultimate Powers)</h4>
                  </div>
                  <p className="text-xs text-gray-300">Vật nuôi đi theo có những kỹ năng bá đạo vượt trội: Sói chiến và Rồng con tự động phun lửa diệt quái gần bên.</p>
                  <p className="text-[10px] text-gray-400" style={MONO}>Thú cưng hiện tại: <b className="text-sky-400">Cấp {player.petLevel || 1}</b> {player.hasPet ? `(Đang kích hoạt buff chiến đấu)` : '(Chưa nhận thú cưng)'}</p>
                </div>
                {player.hasPet && (
                  <button onClick={handleUpgradePet} className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 font-bold text-xs rounded transition-all shrink-0">
                    🍖 Huấn Luyện Cấp Tốc (80 Xu)
                  </button>
                )}
              </div>

              {/* Feature 4: Infinite Boss Summoner */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🐉</span>
                  <h4 className="text-sm font-bold text-red-400">4. Đấu Trường Thách Thức Boss (Infinite Boss Rush Summoner)</h4>
                </div>
                <p className="text-xs text-gray-300">Tự do triệu hồi bất kỳ Siêu Thủ Lĩnh nào ngay lập tức để săn lùng những món đồ hoàng kim.</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {[
                    { id: 'dragon_boss', label: 'Rồng Thần' },
                    { id: 'frost_titan', label: 'Titan Băng' },
                    { id: 'shadow_lord', label: 'Chúa Tể Bóng Tối' },
                    { id: 'three_headed_dragon', label: 'Rồng 3 Đầu' },
                  ].map(b => (
                    <button key={b.id} onClick={() => spawnBossType(b.id)} className="px-3 py-1 bg-red-600/20 hover:bg-red-600/40 border border-red-500/30 rounded text-xs font-bold text-red-300 transition-colors">
                      💀 Gọi {b.label} (40 Xu)
                    </button>
                  ))}
                </div>
              </div>

              {/* Feature 5: Weather Effects & Forecast */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🌨️</span>
                  <h4 className="text-sm font-bold text-purple-400">5. Thời Tiết Động Có Ảnh Hưởng Thực Tế</h4>
                </div>
                <p className="text-xs text-gray-300">Tuyết rơi sẽ làm chậm bạn đi 20%. Mưa bão kéo sấm sét nguy hiểm nhưng gia tăng cơ hội sinh quái hiếm.</p>
                <div className="p-2 rounded bg-black/30 border border-purple-500/20 text-[10px]" style={MONO}>
                  <p>🌦️ Dự báo thời tiết tiếp theo: <b className="text-yellow-400">Trăng Máu Đêm Nay</b> hoặc <b className="text-sky-400">Mưa Sao Băng Vàng</b></p>
                </div>
              </div>

              {/* Feature 6: Nightmare Horde Trigger */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">👹</span>
                    <h4 className="text-sm font-bold text-red-500">6. Chế Độ Sóng Ác Mộng (Nightmare Horde Survival)</h4>
                  </div>
                  <p className="text-xs text-gray-300">Kích hoạt cuộc đổ bộ tức thì của hàng chục quái vật khát máu. Sống sót mang lại bội số tiền gấp đôi!</p>
                </div>
                <button onClick={handleTriggerNightmareHorde} className="px-3 py-1.5 bg-red-700 hover:bg-red-600 font-bold text-xs rounded border border-red-500 transition-all shrink-0">
                  ⚡ THỬ THÁCH ÁC MỘNG
                </button>
              </div>
            </div>
          )}

          {/* CATEGORY: SURVIVAL */}
          {isTabActive('survival') && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-yellow-400/80 uppercase tracking-widest border-b border-yellow-500/10 pb-1">🌲 Cơ Chế Sinh Tồn & Nông Trại</h3>

              {/* Feature 7: Sprinklers */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🌱</span>
                    <h4 className="text-sm font-bold text-green-400">7. Hệ Thống Tưới Nông Trại Tự Động (Sprinkler System)</h4>
                  </div>
                  <p className="text-xs text-gray-300">Tưới tiêu cho đất nông nghiệp giúp hạt giống lớn nhanh gấp đôi mà không cần thao tác thủ công.</p>
                  <p className="text-[10px] text-gray-400" style={MONO}>Trạng thái: <b style={{ color: sprinklerActive ? '#5aff7a' : '#ff4444' }}>{sprinklerActive ? 'ĐANG BẬT 💧' : 'ĐANG TẮT ❌'}</b></p>
                </div>
                <button onClick={handleToggleSprinkler} className={`px-4 py-1.5 font-bold text-xs rounded transition-all shrink-0 ${sprinklerActive ? 'bg-red-600 hover:bg-red-500' : 'bg-green-600 hover:bg-green-500'}`}>
                  {sprinklerActive ? '⚠️ Tắt Máy' : '💦 Bật Tưới'}
                </button>
              </div>

              {/* Feature 8: Campfire Cooking Feast */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🍖</span>
                    <h4 className="text-sm font-bold text-yellow-500">8. Siêu Tiệc Nướng Lửa Trại (Campfire Wild Feast)</h4>
                  </div>
                  <p className="text-xs text-gray-300">Kết hợp 15 Gỗ + 2 Thịt sống + 5 Quả mọng để nấu món súp đại bổ hồi đầy máu và cho buff tấn công.</p>
                  <p className="text-[10px] text-gray-400" style={MONO}>Nguyên liệu dã ngoại: <b className="text-yellow-500">Gỗ {player.wood}/15</b> · <b className="text-red-400">Thịt {player.rawMeat}/2</b> · <b className="text-pink-400">Quả mọng {player.berries}/5</b></p>
                </div>
                <button onClick={handleCookFeast} disabled={!canCookFeast} className={`px-3 py-1.5 font-bold text-xs rounded transition-all shrink-0 ${canCookFeast ? 'bg-yellow-600 hover:bg-yellow-500 text-white' : 'bg-gray-700 text-gray-400 cursor-not-allowed'}`}>
                  🔥 NẤU TIỆC NƯỚNG
                </button>
              </div>

              {/* Feature 9: Stamina Potion Brewing */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">⚡</span>
                    <h4 className="text-sm font-bold text-cyan-400">9. Bình Thể Lực Vô Hạn (Stamina Potion Brewing)</h4>
                  </div>
                  <p className="text-xs text-gray-300">Pha chế nước thể lực từ 8 Quả mọng + 1 Pha lê để có thể lực vô tận, chạy nhảy liên tục không lo mệt mỏi.</p>
                  <p className="text-[10px] text-gray-400" style={MONO}>Bào chế: <b className="text-pink-400">Quả mọng {player.berries}/8</b> · <b className="text-cyan-400">Pha lê {player.crystal}/1</b></p>
                </div>
                <button onClick={handleBrewStamina} disabled={!canBrewStamina} className={`px-3 py-1.5 font-bold text-xs rounded transition-all shrink-0 ${canBrewStamina ? 'bg-cyan-600 hover:bg-cyan-500 text-white' : 'bg-gray-700 text-gray-400 cursor-not-allowed'}`}>
                  🧪 CHẾ POTION STAMINA
                </button>
              </div>

              {/* Feature 10: Mining Rush indicators */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-xl">⛏️</span>
                  <h4 className="text-sm font-bold text-amber-400">10. Cơn Sốt Đào Mỏ (Mining Rush Mode)</h4>
                </div>
                <p className="text-xs text-gray-300">Gõ liên tiếp 5 nhịp vào quặng đá để bộc phá "Cơn Sốt Đào Mỏ", nhân đôi tài nguyên nhận được và đào siêu tốc!</p>
                <div className="flex items-center gap-3 text-[10px]" style={MONO}>
                  <span>Nhịp gõ liên tiếp: <b className="text-amber-400">{miningConsecutiveHits}/5</b></span>
                  <div className="flex-1 h-2 rounded bg-black/50 overflow-hidden">
                    <div className="h-full bg-amber-400" style={{ width: `${(miningConsecutiveHits / 5) * 100}%` }} />
                  </div>
                  {miningRushTimer > 0 && <span className="text-green-400 animate-pulse">HOẠT ĐỘNG! ({Math.ceil(miningRushTimer / 1000)}s)</span>}
                </div>
              </div>

              {/* Feature 11: Lucky Fishing Deep Treasures */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🎣</span>
                  <h4 className="text-sm font-bold text-sky-400">11. Câu Cá Biển Sâu May Mắn</h4>
                </div>
                <p className="text-xs text-gray-300">Câu cá ở vùng nước biển sâu có tỷ lệ kéo lên các hòm bạc, nhẫn ngọc bích, và các cổ vật quý giá.</p>
              </div>
            </div>
          )}

          {/* CATEGORY: PROGRESSION */}
          {isTabActive('progression') && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-yellow-400/80 uppercase tracking-widest border-b border-yellow-500/10 pb-1">👑 Tiến Trình & Sự Kiện Giữ Chân</h3>

              {/* Feature 12: Refinement */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">✨</span>
                    <h4 className="text-sm font-bold text-yellow-400">12. Tôi Luyện Cường Hóa (Equipment Refinement +Star)</h4>
                  </div>
                  <p className="text-xs text-gray-300">Nâng cấp trang bị đã mặc lên +1, +2... để gia tăng sát thương và phòng thủ thực tế vượt bậc.</p>
                  <p className="text-[10px] text-gray-400" style={MONO}>Đồ đang bận: <b className="text-yellow-400">{activeEquipSlot ? `Mặc ở ô [${activeEquipSlot}]` : 'Chưa mặc trang bị'}</b></p>
                </div>
                {activeEquipSlot && (
                  <button onClick={handleRefineEquip} className="px-3 py-1.5 bg-yellow-600 hover:bg-yellow-500 font-bold text-xs rounded transition-all shrink-0">
                    ⚒️ Cường Hóa (+{player.equipment[activeEquipSlot]?.upgradeLevel || 0}) ({25 + (player.equipment[activeEquipSlot]?.upgradeLevel || 0) * 15} Xu)
                  </button>
                )}
              </div>

              {/* Feature 13: Weekly Quests */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">📜</span>
                  <h4 className="text-sm font-bold text-pink-400">13. Thách Thức Sử Thi Mỗi Tuần (Weekly Epic Challenges)</h4>
                </div>
                <p className="text-xs text-gray-300">Đạt các mốc khai thác quy mô lớn hàng tuần để nhận số lượng Xu cực lớn nuôi dưỡng phát triển.</p>
                
                <div className="space-y-2 mt-2">
                  {weeklyQuests.map((q: any) => {
                    const pct = Math.max(0, Math.min(1, q.progress / q.target));
                    return (
                      <div key={q.id} className="p-2 rounded bg-black/40 border border-pink-500/20 text-xs">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-bold">{q.desc}</span>
                          <span className="text-gray-400" style={MONO}>{q.progress}/{q.target}</span>
                        </div>
                        <div className="w-full h-1.5 rounded bg-black flex overflow-hidden mb-2">
                          <div className="h-full bg-pink-500" style={{ width: `${pct * 100}%` }} />
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] text-yellow-400">🪙 Phần thưởng: {q.rewardCoins} Xu</span>
                          {q.progress >= q.target ? (
                            <button onClick={() => handleClaimWeekly(q.id, q.rewardCoins)} disabled={q.claimed}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${q.claimed ? 'bg-gray-700 text-gray-400 cursor-not-allowed' : 'bg-pink-600 hover:bg-pink-500 text-white'}`} style={MONO}>
                              {q.claimed ? 'ĐÃ NHẬN' : 'NHẬN THƯỞNG'}
                            </button>
                          ) : (
                            <span className="text-[9px] text-gray-500 italic">Chưa đủ điều kiện</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Feature 14: Daily Streak Protection */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🛡️</span>
                    <h4 className="text-sm font-bold text-sky-400">14. Bảo Vệ Chuỗi Điểm Danh (Daily Streak Shield Freeze)</h4>
                  </div>
                  <p className="text-xs text-gray-300">Mua Băng Bảo Vệ để giữ nguyên chuỗi điểm danh ngày, không lo bị reset về Ngày 1 nếu lỡ bận rộn quên đăng nhập.</p>
                  <p className="text-[10px] text-gray-400" style={MONO}>Khiên hiện có: <b className="text-sky-400">{streakShields} Khiên</b></p>
                </div>
                <button onClick={handleBuyStreakShield} className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 font-bold text-xs rounded transition-all shrink-0">
                  🛒 Mua Khiên (60 Xu)
                </button>
              </div>

              {/* Feature 15: Ancient Chest Opener */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🔑</span>
                    <h4 className="text-sm font-bold text-emerald-400">15. Mở Rương Cổ Bí Thư (Locked Ancient Chest Opener)</h4>
                  </div>
                  <p className="text-xs text-gray-300">Đánh quái vớt chìa khóa cổ để khui hòm kho báu huyền thoại ngay trên bảng điều khiển nhận vũ khí tối cao!</p>
                  <p className="text-[10px] text-gray-400" style={MONO}>Số Chìa Khóa Cổ hiện có: <b className="text-emerald-400">{treasureKeys} Chìa</b></p>
                </div>
                <button onClick={handleOpenAncientChest} disabled={treasureKeys < 1} className={`px-3 py-1.5 font-bold text-xs rounded transition-all shrink-0 ${treasureKeys >= 1 ? 'bg-emerald-600 hover:bg-emerald-500 text-white animate-pulse' : 'bg-gray-700 text-gray-400 cursor-not-allowed'}`}>
                  🗝️ KHUI RƯƠNG THẦN
                </button>
              </div>

              {/* Feature 16: Blood Moon Exchange */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🌑</span>
                    <h4 className="text-sm font-bold text-rose-500">16. Huyết Thạch Giao Thương (Blood Moon Shard Exchange)</h4>
                  </div>
                  <p className="text-xs text-gray-300">Thu thập các Huyết Thạch rớt ra khi diệt quái dưới Trăng Máu để giao dịch lấy vàng miếng.</p>
                  <p className="text-[10px] text-gray-400" style={MONO}>Số Mảnh Đỏ sở hữu: <b className="text-rose-500">{bloodMoonShards}/5 Mảnh</b></p>
                </div>
                <button onClick={handleExchangeShards} disabled={bloodMoonShards < 5} className={`px-3 py-1.5 font-bold text-xs rounded transition-all shrink-0 ${bloodMoonShards >= 5 ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-gray-700 text-gray-400 cursor-not-allowed'}`}>
                  ⚖️ ĐỔI 150 XU
                </button>
              </div>

              {/* Feature 17: Mysterious Wandering Merchant Shop */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🛒</span>
                    <h4 className="text-sm font-bold text-amber-500">17. Thương Nhân Lang Thang Bí Mật (Mystery Wandering Deals)</h4>
                  </div>
                  <p className="text-xs text-gray-300">Thương nhân thỉnh thoảng mở khóa các gói tài nguyên quý như Lam Ngọc nguyên chất với giá hữu nghị.</p>
                </div>
                <button onClick={handleBuyDiscountSapphire} className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 font-bold text-xs rounded transition-all shrink-0">
                  💎 Mua Lam Ngọc (50 Xu)
                </button>
              </div>

              {/* Feature 18: Interactive Minimap Pins */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xl">📍</span>
                  <h4 className="text-sm font-bold text-sky-400">18. Ghim Bản Đồ Vị Trí Trọng Yếu</h4>
                </div>
                <p className="text-xs text-gray-300">Các vị trí Đền Cổ, Hang quái Slime, Lăng mộ cổ và Thung Lũng Rồng đã được tự động quét tọa độ ghim cố định lên bản đồ thu nhỏ.</p>
              </div>

              {/* Feature 19: Interactive Bestiary weaknesses */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xl">📖</span>
                  <h4 className="text-sm font-bold text-green-400">19. Sổ Tay Sinh Vật & Bản Đồ Điểm Yếu</h4>
                </div>
                <p className="text-xs text-gray-300">Đọc thông tin sổ tay sinh vật trong game để biết điểm yếu chí mạng của Khủng Long hay Rồng Thần và công thức rớt đồ.</p>
              </div>

              {/* Feature 20: Mastery Skills Point Nodes */}
              <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xl">⚡</span>
                  <h4 className="text-sm font-bold text-yellow-300">20. Cây Mastery Kỹ Năng Bị Động Mở Rộng</h4>
                </div>
                <p className="text-xs text-gray-300">Sử dụng điểm kỹ năng trong tab Kỹ Năng để kích hoạt tăng tiến phòng thủ giáp sắt, phục hồi thể lực và hút máu sinh tồn sâu sắc.</p>
              </div>
            </div>
          )}

        </div>

        {/* Footer info strip */}
        <div className="p-3 text-center border-t border-yellow-500/20 bg-black text-[10px] text-gray-500" style={MONO}>
          Nhấn phím di chuyển <b className="text-yellow-500">W/A/S/D</b> để thám hiểm · Thiết kế bởi Đội Ngũ Phát Triển Sinh Tồn Kỳ Diệu
        </div>

      </div>
    </div>
  );
}
