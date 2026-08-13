// ─── Game Constants ───
export const TILE_SIZE = 16;
export const WORLD_WIDTH = 240;
export const WORLD_HEIGHT = 240;
export const PLAYER_SPEED = 2.2;
export const PLAYER_SIZE = 14;
export const PLAYER_HEALTH = 14;
export const ENEMY_SPEED = 0.8;
export const ENEMY_SIZE = 14;
export const ATTACK_RANGE = 20;
export const ATTACK_COOLDOWN = 300;
export const ENEMY_SPAWN_INTERVAL = 5500;
export const MAX_ENEMIES = 16;
export const MAX_ANIMALS = 10;
export const ANIMAL_SPAWN_INTERVAL = 6000;
export const BOSS_RESPAWN_INTERVAL = 150000; // extra world bosses after the first, every ~2.5 min
export const MAX_ACTIVE_BOSSES = 2;
export const EAGLE_MIN_INTERVAL = 60000; // ~1-3 min between flyovers
export const EAGLE_MAX_INTERVAL = 180000;
export const CLOUD_COUNT = 8;
export const BIRD_FLOCK_MIN_INTERVAL = 22000; // small flocks pass by fairly often
export const BIRD_FLOCK_MAX_INTERVAL = 48000;
export const FISH_JUMP_MIN_INTERVAL = 1800; // how often we *try* to spawn a jumping fish near water
export const FISH_JUMP_MAX_INTERVAL = 4500;
export const WIND_GUST_MIN_INTERVAL = 13000;
export const WIND_GUST_MAX_INTERVAL = 28000;
export const PARTICLE_LIFETIME = 500;
export const SCREEN_SHAKE_DURATION = 150;
export const SCREEN_SHAKE_INTENSITY = 4;
export const TREE_REGROW_TIME = 50000;
export const MAX_HUNGER = 100;
export const MAX_STAMINA = 100;
export const AUTOSAVE_INTERVAL = 30000;
export const DAY_LENGTH = 120000; // 2 minutes per full day cycle
export const INV_COLS = 8;
export const INV_ROWS = 4;

// ─── Enums ───
export enum TileType {
  Grass = 0, DarkGrass = 1, Sand = 2, Water = 3,
  Tree = 4, Rock = 5, IronOre = 6, GoldOre = 7,
  Flower = 8, Bush = 9,
  // New tiles
  Snow = 10, Ice = 11, Swamp = 12, DeadTree = 13,
  PineTree = 14, CactusTree = 15, PalmTree = 16,
  CoalOre = 17, CrystalOre = 18, RubyOre = 19, SapphireOre = 20,
  MountainRock = 21, SwampGrass = 22, DesertSand = 23,
  Farmland = 24, Crop = 25, MatureCrop = 26,
  CraftingTable = 27, Furnace = 28, Chest = 29, Campfire = 30,
  CaveEntrance = 31, CaveFloor = 32, CaveWall = 33,
  Ruins = 34, TreasureCamp = 35, NPCHouse = 36,
  FruitTree = 37, FishingSpot = 38,
  WoodBlock = 39, StoneBlock = 40, Door = 41, Torch = 42,
}

export enum Biome {
  Forest = 'forest', Desert = 'desert', Snow = 'snow',
  Swamp = 'swamp', Mountains = 'mountains', Plains = 'plains',
}

export enum GameState {
  Start = 'start', Playing = 'playing', Paused = 'paused', GameOver = 'gameover',
}

export enum Direction {
  Up = 0, Down = 1, Left = 2, Right = 3,
}

export enum Rarity {
  Common = 'common', Rare = 'rare', Epic = 'epic', Legendary = 'legendary', Mythic = 'mythic',
}

export enum ItemType {
  Wood = 'wood', Stone = 'stone', Iron = 'iron', Gold = 'gold',
  Coal = 'coal', Crystal = 'crystal', Ruby = 'ruby', Sapphire = 'sapphire',
  Heart = 'heart', Coin = 'coin',
  WoodAxe = 'wood_axe', IronAxe = 'iron_axe', GoldAxe = 'gold_axe',
  WoodPickaxe = 'wood_pickaxe', IronPickaxe = 'iron_pickaxe', GoldPickaxe = 'gold_pickaxe',
  WoodHoe = 'wood_hoe', IronHoe = 'iron_hoe', GoldHoe = 'gold_hoe', MagicWand = 'magic_wand', FishingRod = 'fishing_rod',
  WoodSword = 'wood_sword', IronSword = 'iron_sword', GoldSword = 'gold_sword', CrystalSword = 'crystal_sword', Sword = 'sword',
  WoodHammer = 'wood_hammer', IronHammer = 'iron_hammer', GoldHammer = 'gold_hammer', WoodBow = 'bow', WoodShield = 'shield',
  LeatherHelm = 'leather_helm', IronHelm = 'iron_helm', GoldHelm = 'gold_helm',
  LeatherChest = 'leather_chest', IronChest = 'iron_chest', GoldChest = 'gold_chest',
  RubyRing = 'ruby_ring', SapphireAmulet = 'sapphire_amulet',
  RawMeat = 'raw_meat', CookedMeat = 'cooked_meat',
  RawFish = 'raw_fish', CookedFish = 'cooked_fish',
  Berries = 'berries', Wheat = 'wheat', Bread = 'bread', Apple = 'apple',
  Seeds = 'seeds', IronBar = 'iron_bar', GoldBar = 'gold_bar',
  Plank = 'plank', CraftingTable = 'crafting_table', Bomb = 'bomb', Gun = 'gun',
  HealthPotion = 'health_potion', SpeedPotion = 'speed_potion', StrengthPotion = 'strength_potion', AncientElixir = 'ancient_elixir',
  Saddle = 'saddle', FurnaceItem = 'furnace_item', CampfireItem = 'campfire_item', ChestItem = 'chest_item',
  WoodBlock = 'wood_block', StoneBlock = 'stone_block', DoorItem = 'door_item', TorchItem = 'torch_item',
}

export enum SkillTree {
  Mining = 'mining', Combat = 'combat', Farming = 'farming', Crafting = 'crafting',
}

export enum WeatherType {
  Clear = 'clear', Rain = 'rain', Snow_W = 'snow_weather', Storm = 'storm', Fog = 'fog',
}

// ─── Random World Events ───
// Periodic, biome-agnostic "something is happening" events layered on top of the normal
// spawn/weather systems, to break up the pacing and give the player short bursts of
// extra risk/reward instead of a flat difficulty curve.
export enum WorldEventType {
  MeteorShower = 'meteor_shower',
  ForestFire = 'forest_fire',
  GoldenRain = 'golden_rain',
  ZombieHorde = 'zombie_horde',
  BloodMoon = 'blood_moon',
  Earthquake = 'earthquake',
  SupplyDrop = 'supply_drop',
}

export const WORLD_EVENT_ORDER: WorldEventType[] = [
  WorldEventType.MeteorShower, WorldEventType.ForestFire, WorldEventType.GoldenRain,
  WorldEventType.ZombieHorde, WorldEventType.BloodMoon, WorldEventType.Earthquake,
  WorldEventType.SupplyDrop,
];

// How long (ms of gameTime) to wait between random world events — kept generous so events
// feel like an occasional surprise rather than something that's constantly happening.
// Gap after game start / after the previous event ends is randomized between these two.
export const WORLD_EVENT_GAP_MIN = 110000; // 1m50s
export const WORLD_EVENT_GAP_MAX = 200000; // 3m20s

export const WORLD_EVENT_INFO: Record<WorldEventType, {
  name: string; icon: string; desc: string; duration: number; color: string;
}> = {
  [WorldEventType.MeteorShower]: {
    name: 'Meteor Rơi', icon: '☄️', desc: 'Thiên thạch rơi ngẫu nhiên quanh bạn — tránh xa vòng tròn đỏ!',
    duration: 26000, color: '#ff6a3a',
  },
  [WorldEventType.ForestFire]: {
    name: 'Rừng Cháy', icon: '🔥', desc: 'Cây cối bốc cháy và lửa lan dần — đứng gần sẽ bị bỏng.',
    duration: 30000, color: '#ff4422',
  },
  [WorldEventType.GoldenRain]: {
    name: 'Mưa Vàng', icon: '🌟', desc: 'Vàng và đá quý rơi khắp nơi — nhanh tay đi nhặt!',
    duration: 20000, color: '#ffd700',
  },
  [WorldEventType.ZombieHorde]: {
    name: 'Zombie Horde', icon: '🧟', desc: 'Từng đợt zombie kéo tới liên tục — chuẩn bị chiến đấu!',
    duration: 32000, color: '#5a8f4a',
  },
  [WorldEventType.BloodMoon]: {
    name: 'Blood Moon', icon: '🌕', desc: 'Trăng máu lên — quái vật mạnh và nhiều hơn, nhưng rơi đồ tốt hơn.',
    duration: 40000, color: '#cc2222',
  },
  [WorldEventType.Earthquake]: {
    name: 'Động Đất', icon: '🌋', desc: 'Mặt đất rung chuyển và đá rơi ngẫu nhiên — tránh xa các vết nứt!',
    duration: 24000, color: '#a06a3a',
  },
  [WorldEventType.SupplyDrop]: {
    name: 'Thùng Tiếp Tế', icon: '📦', desc: 'Một thùng hàng từ trên trời rơi xuống — hãy đến lấy nhanh!',
    duration: 15000, color: '#4a9af5',
  },
};

// Tree-type tiles that Forest Fire can ignite (canopy trees, not cacti/dead trees/bushes).
export const BURNABLE_TREE_TYPES: TileType[] = [TileType.Tree, TileType.PineTree, TileType.PalmTree, TileType.FruitTree];

// ─── "Sự Thanh Trừng" (The Purge) dread countdown ───
// Always-on countdown shown independently of the random world-event system above: a big
// ominous clock that keeps ticking down to the next forced wave. Each time it hits zero the
// wave is a real fight (spawns zombies, a little tougher/more numerous than the last time)
// even though the framing oversells it as something catastrophic — and the next countdown
// is shorter than the one before, down to a floor, so tension genuinely ramps up over a
// play session instead of looping at the same flat pace forever.
export const PURGE_INITIAL_INTERVAL = 90000; // 1m30s before the first wave
export const PURGE_MIN_INTERVAL = 25000; // floor so the loop never becomes unplayable
export const PURGE_SHRINK_MS = 8000; // interval shortens by this much after each wave
export const PURGE_BASE_ENEMY_COUNT = 3;
export const PURGE_EXTRA_ENEMIES_PER_WAVE = 1;
export const PURGE_MAX_EXTRA_ENEMIES = 6;
export const PURGE_DIFF_STEP = 0.12; // extra difficulty multiplier per wave
export const PURGE_MAX_DIFF_MULT = 2.2;

// ─── Silent environmental drift ───
// Instead of a sudden difficulty spike tied to in-game days, a few environmental stats
// creep almost imperceptibly worse for every real calendar day since this save was first
// created (not since it was last played) — enemies get a little tougher, night vision
// shrinks a little, hunger creeps a little faster. Linear (not compounding) and each one is
// capped well short of anything game-breaking even after a very long time.
export const DECAY_ENEMY_HEALTH_PER_DAY = 0.005; // +0.5% enemy health per real day
export const DECAY_NIGHT_VISION_PER_DAY = 0.002; // -0.2% night vision per real day
export const DECAY_HUNGER_RATE_PER_DAY = 0.001; // +0.1% hunger drain rate per real day
export const DECAY_MAX_ENEMY_HEALTH_BONUS = 0.75; // cap: enemies at most +75% tougher
export const DECAY_MAX_NIGHT_VISION_PENALTY = 0.35; // cap: night vision shrinks at most 35%
export const DECAY_MAX_HUNGER_RATE_BONUS = 0.5; // cap: hunger drain at most +50% faster

// ─── Home Base Progression (long-term meta goal) ───
// A single fixed structure near the village center that the player upgrades over the
// course of a run: Nhà Gỗ → Nhà Đá → Lâu Đài → Căn Cứ Hiện Đại → Thành Phố. Each tier is a
// visible milestone (different building on the map) and grants a small passive bonus while
// the player is nearby, so it's worth building towards but never mandatory.
export const HOME_BASE_TIERS: { name: string; icon: string; desc: string }[] = [
  { name: 'Nhà Gỗ', icon: '🛖', desc: 'Nơi trú ẩn đầu tiên, đơn sơ nhưng ấm cúng.' },
  { name: 'Nhà Đá', icon: '🏠', desc: 'Tường đá vững chãi, chống chọi thời tiết tốt hơn.' },
  { name: 'Lâu Đài', icon: '🏰', desc: 'Một pháo đài uy nghiêm, bảo vệ cả vùng đất quanh nó.' },
  { name: 'Căn Cứ Hiện Đại', icon: '🏢', desc: 'Công nghệ hiện đại tăng tốc mọi hoạt động sinh tồn.' },
  { name: 'Thành Phố', icon: '🏙️', desc: 'Đỉnh cao văn minh — biểu tượng cho cả hành trình của bạn.' },
];

// Cost to upgrade FROM tier i TO tier i+1 — e.g. index 0 is Nhà Gỗ → Nhà Đá,
// index 3 (last) is Căn Cứ Hiện Đại → Thành Phố.
export const HOME_BASE_UPGRADE_COST: Partial<Record<ItemType, number>>[] = [
  { [ItemType.Wood]: 40, [ItemType.Stone]: 25 },
  { [ItemType.Stone]: 70, [ItemType.Iron]: 35, [ItemType.Coin]: 80 },
  { [ItemType.Iron]: 90, [ItemType.Gold]: 40, [ItemType.Crystal]: 15 },
  { [ItemType.Gold]: 110, [ItemType.Crystal]: 50, [ItemType.Ruby]: 15, [ItemType.Sapphire]: 15 },
];

// Passive bonus defense granted to the player while standing near the home base, scaling
// with its current tier (index = tier).
export const HOME_BASE_DEFENSE_BONUS = [0, 1, 2, 3, 4];
export const HOME_BASE_RADIUS = 90; // px — how close the player needs to be for the bonus/upgrade prompt


// ─── Interfaces ───
export interface Vec2 { x: number; y: number; }

export interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; color: string; size: number;
  type?: 'normal' | 'rain' | 'snow' | 'sparkle' | 'fire' | 'xp' | 'leaf' | 'splash';
}

export interface Projectile {
  x: number; y: number; vx: number; vy: number;
  damage: number; life: number; type: 'arrow' | 'bullet' | 'magic' | 'bomb';
  owner: 'player' | 'enemy';
}

export interface Entity {
  x: number; y: number; w: number; h: number;
  health: number; maxHealth: number;
  direction: Direction; flashTimer: number;
}

export interface InventoryItem {
  type: ItemType; count: number; rarity: Rarity; upgradeLevel?: number; durability?: number; maxDurability?: number;
}

export interface Player extends Entity {
  name: string;
  storyStage: number;
  score: number;
  wood: number; stone: number; iron: number; gold: number;
  coal: number; crystal: number; ruby: number; sapphire: number;
  coins: number;
  attackCooldown: number; isAttacking: boolean; attackTimer: number;
  toolLevel: number; invincibleTimer: number;
  animFrame: number; animTimer: number; moving: boolean;
  // New systems
  xp: number; level: number; xpToNext: number;
  hunger: number; stamina: number;
  hungerTimer: number; staminaRegenTimer: number; healthRegenTimer: number;
  skills: Record<SkillTree, number>;
  inventory: (InventoryItem | null)[];
  equipment: { weapon: InventoryItem | null; helm: InventoryItem | null; chest: InventoryItem | null; accessory: InventoryItem | null; };
  defense: number; attackPower: number;
  fishingTimer: number; isFishing: boolean;
  prevX?: number; prevY?: number;
  comboCount?: number; lastAttackTime?: number;
  // New: cosmetic skin + timed potion buffs
  skin: number;
  gender?: 'male' | 'female';
  speedBuffTimer: number; strengthBuffTimer: number;
  // New: pet companion (granted by talking to the first villager)
  // Silent save-drift bookkeeping (see engine.ts applySaveDrift): when the drift last
  // fired (real-world ms) and a one-shot "phantom memory" line to surface next time the
  // matching NPC is talked to. Never surfaced in any UI/settings — intentionally invisible.
  lastDriftAt?: number;
  phantomMemory?: { npcId: string; line: string } | null;
  hasPet: boolean; petType: PetType | null; petLevel: number; petXp: number;
  petName: string | null; petEvolved: boolean; petBondFeeds: number;
  // Real-world timestamp (ms) of the last feeding — used only to give the pet
  // a temporary "sad" mood if you've been away a long time. Never lethal:
  // feeding once always fully restores it, it just nudges without punishing.
  petLastFedAt: number | null;
  // Long-term base-building progression: 0=Nhà Gỗ, 1=Nhà Đá, 2=Lâu Đài, 3=Căn Cứ Hiện Đại, 4=Thành Phố
  homeBaseTier: number;
  // 20 Engagement Features fields
  isRiding?: boolean;
  selectedTitle?: string;
  streakShields?: number;
  baseTurretLevel?: number;
  sprinklerActive?: boolean;
  bloodMoonShards?: number;
  weeklyQuests?: { id: string; desc: string; progress: number; target: number; claimed: boolean; rewardCoins: number }[];
  weeklyResetTimer?: number;
  miningRushTimer?: number;
  miningConsecutiveHits?: number;
  staminaPotionTimer?: number;
  treasureKeys?: number;
  levelUpTimer?: number;
}

export interface Enemy extends Entity {
  type: EnemyType;
  speed: number; damage: number; scoreValue: number;
  animFrame: number; animTimer: number;
  knockbackX: number; knockbackY: number;
  state: 'patrol' | 'chase' | 'attack';
  patrolAngle: number; patrolTimer: number;
  detectionRange: number; attackRange: number; attackCooldown: number;
  xpValue: number; isBoss: boolean;
  bossPhase: number; bossTimer: number;
  attackTimer: number; // General purpose timer for attacks/behaviors
  lootTable: { type: ItemType; chance: number; rarity: Rarity }[];
  level?: number;
}

export type EnemyType = 'slime' | 'skeleton' | 'zombie' | 'spider' | 'bat' | 'golem' | 'wraith' | 'dragon_boss' | 'phantom' | 'minotaur' | 'necromancer' | 'frost_titan' | 'shadow_lord' | 'three_headed_dragon' | 'dinosaur' | 'creeper' | 'cave_spider' | 'enderman' | 'witch' | 'drowned' | 'husk' | 'stray' | 'pillager' | 'vindicator' | 'evoker' | 'vex' | 'ravager' | 'guardian' | 'elder_guardian' | 'blaze' | 'ghast' | 'magma_cube' | 'piglin' | 'piglin_brute' | 'wither_skeleton' | 'warden' | 'breeze' | 'bogged' | 'silverfish' | 'endermite' | 'goblin' | 'orc' | 'demon' | 'vampire';

// ─── Passive Animals (huntable for food) ───
export type AnimalType = 'rabbit' | 'chicken' | 'deer' | 'sheep' | 'boar' | 'arctic_hare' | 'desert_lizard' | 'fox_wild' | 'bear' | 'cow' | 'pig' | 'horse' | 'donkey' | 'mule' | 'llama' | 'goat' | 'wolf' | 'cat' | 'parrot' | 'panda' | 'polar_bear' | 'fox' | 'turtle' | 'frog' | 'camel' | 'bee' | 'bat' | 'squid' | 'dolphin' | 'glow_squid' | 'cod' | 'salmon' | 'pufferfish' | 'tropical_fish' | 'axolotl';

export interface Animal {
  x: number; y: number; w: number; h: number;
  type: AnimalType;
  health: number; maxHealth: number;
  direction: Direction; flashTimer: number;
  speed: number;
  animFrame: number; animTimer: number;
  knockbackX: number; knockbackY: number;
  state: 'wander' | 'flee';
  wanderAngle: number; wanderTimer: number;
}

export const ANIMAL_STATS: Record<AnimalType, {
  health: number; speed: number; fleeSpeed: number; size: number;
  meatMin: number; meatMax: number; scoreValue: number; biomes: Biome[];
}> = {
  rabbit: { health: 2, speed: 0.5, fleeSpeed: 1.6, size: 10, meatMin: 1, meatMax: 1, scoreValue: 4, biomes: [Biome.Forest, Biome.Plains] },
  chicken: { health: 2, speed: 0.45, fleeSpeed: 1.3, size: 10, meatMin: 1, meatMax: 2, scoreValue: 4, biomes: [Biome.Plains, Biome.Forest] },
  sheep: { health: 4, speed: 0.4, fleeSpeed: 1.1, size: 13, meatMin: 2, meatMax: 3, scoreValue: 6, biomes: [Biome.Plains] },
  deer: { health: 5, speed: 0.6, fleeSpeed: 1.7, size: 14, meatMin: 2, meatMax: 4, scoreValue: 10, biomes: [Biome.Forest] },
  boar: { health: 6, speed: 0.45, fleeSpeed: 1.2, size: 13, meatMin: 3, meatMax: 4, scoreValue: 12, biomes: [Biome.Forest, Biome.Swamp] },
  arctic_hare: { health: 2, speed: 0.55, fleeSpeed: 1.7, size: 10, meatMin: 1, meatMax: 2, scoreValue: 5, biomes: [Biome.Snow] },
  desert_lizard: { health: 3, speed: 0.5, fleeSpeed: 1.5, size: 10, meatMin: 1, meatMax: 2, scoreValue: 6, biomes: [Biome.Desert] },
  fox_wild: { health: 4, speed: 0.65, fleeSpeed: 1.8, size: 11, meatMin: 1, meatMax: 2, scoreValue: 8, biomes: [Biome.Forest, Biome.Plains] },
  bear: { health: 12, speed: 0.35, fleeSpeed: 0.9, size: 16, meatMin: 5, meatMax: 8, scoreValue: 20, biomes: [Biome.Forest, Biome.Mountains] },
  cow: { health: 5, speed: 0.4, fleeSpeed: 1.0, size: 14, meatMin: 2, meatMax: 4, scoreValue: 5, biomes: [Biome.Plains] },
  pig: { health: 4, speed: 0.4, fleeSpeed: 1.2, size: 12, meatMin: 1, meatMax: 3, scoreValue: 5, biomes: [Biome.Plains, Biome.Forest] },
  horse: { health: 8, speed: 0.8, fleeSpeed: 2.0, size: 15, meatMin: 2, meatMax: 3, scoreValue: 10, biomes: [Biome.Plains] },
  donkey: { health: 7, speed: 0.6, fleeSpeed: 1.5, size: 14, meatMin: 1, meatMax: 2, scoreValue: 8, biomes: [Biome.Plains] },
  mule: { health: 7, speed: 0.6, fleeSpeed: 1.6, size: 14, meatMin: 1, meatMax: 2, scoreValue: 8, biomes: [Biome.Plains] },
  llama: { health: 6, speed: 0.5, fleeSpeed: 1.4, size: 14, meatMin: 1, meatMax: 2, scoreValue: 7, biomes: [Biome.Mountains] },
  goat: { health: 5, speed: 0.6, fleeSpeed: 1.5, size: 13, meatMin: 1, meatMax: 2, scoreValue: 6, biomes: [Biome.Mountains] },
  wolf: { health: 6, speed: 0.7, fleeSpeed: 1.8, size: 12, meatMin: 0, meatMax: 1, scoreValue: 8, biomes: [Biome.Forest] },
  cat: { health: 3, speed: 0.8, fleeSpeed: 2.1, size: 9, meatMin: 0, meatMax: 0, scoreValue: 5, biomes: [Biome.Plains] },
  parrot: { health: 2, speed: 0.6, fleeSpeed: 1.5, size: 8, meatMin: 0, meatMax: 1, scoreValue: 4, biomes: [Biome.Forest] },
  panda: { health: 10, speed: 0.3, fleeSpeed: 0.8, size: 15, meatMin: 1, meatMax: 3, scoreValue: 15, biomes: [Biome.Forest] },
  polar_bear: { health: 12, speed: 0.5, fleeSpeed: 1.0, size: 16, meatMin: 2, meatMax: 5, scoreValue: 20, biomes: [Biome.Snow] },
  fox: { health: 4, speed: 0.7, fleeSpeed: 1.9, size: 11, meatMin: 1, meatMax: 2, scoreValue: 7, biomes: [Biome.Forest, Biome.Snow] },
  turtle: { health: 8, speed: 0.2, fleeSpeed: 0.5, size: 12, meatMin: 0, meatMax: 1, scoreValue: 5, biomes: [Biome.Swamp, Biome.Plains] },
  frog: { health: 2, speed: 0.5, fleeSpeed: 1.5, size: 8, meatMin: 0, meatMax: 1, scoreValue: 3, biomes: [Biome.Swamp] },
  camel: { health: 9, speed: 0.6, fleeSpeed: 1.6, size: 15, meatMin: 2, meatMax: 4, scoreValue: 12, biomes: [Biome.Desert] },
  bee: { health: 2, speed: 0.6, fleeSpeed: 1.2, size: 6, meatMin: 0, meatMax: 0, scoreValue: 2, biomes: [Biome.Plains] },
  bat: { health: 2, speed: 0.7, fleeSpeed: 1.5, size: 7, meatMin: 0, meatMax: 0, scoreValue: 2, biomes: [Biome.Mountains, Biome.Forest] },
  squid: { health: 4, speed: 0.4, fleeSpeed: 1.0, size: 11, meatMin: 0, meatMax: 1, scoreValue: 4, biomes: [Biome.Swamp] },
  dolphin: { health: 5, speed: 0.8, fleeSpeed: 1.8, size: 13, meatMin: 0, meatMax: 2, scoreValue: 6, biomes: [Biome.Plains, Biome.Swamp] },
  glow_squid: { health: 4, speed: 0.4, fleeSpeed: 1.0, size: 11, meatMin: 0, meatMax: 1, scoreValue: 5, biomes: [Biome.Swamp, Biome.Mountains] },
  cod: { health: 1, speed: 0.5, fleeSpeed: 1.2, size: 6, meatMin: 1, meatMax: 1, scoreValue: 2, biomes: [Biome.Plains, Biome.Swamp] },
  salmon: { health: 1, speed: 0.6, fleeSpeed: 1.3, size: 7, meatMin: 1, meatMax: 2, scoreValue: 3, biomes: [Biome.Forest, Biome.Swamp] },
  pufferfish: { health: 1, speed: 0.3, fleeSpeed: 0.6, size: 5, meatMin: 0, meatMax: 0, scoreValue: 2, biomes: [Biome.Swamp] },
  tropical_fish: { health: 1, speed: 0.5, fleeSpeed: 1.2, size: 6, meatMin: 1, meatMax: 1, scoreValue: 2, biomes: [Biome.Desert, Biome.Plains] },
  axolotl: { health: 3, speed: 0.6, fleeSpeed: 1.4, size: 8, meatMin: 0, meatMax: 0, scoreValue: 5, biomes: [Biome.Swamp, Biome.Mountains] }
};

// ─── Pet companion (granted by talking to the first villager) ───
export type PetType = 'fox' | 'wolf' | 'baby_dragon';

export interface Pet {
  type: PetType;
  x: number; y: number; w: number; h: number;
  direction: Direction;
  animFrame: number; animTimer: number;
  attackCooldown: number;
  state: 'follow' | 'attack';
  trailTimer: number;
}

export const PET_INFO: Record<PetType, { name: string; body: string; accent: string; baseDamage: number; range: number }> = {
  fox: { name: 'Cáo Lửa', body: '#e07a30', accent: '#fff0d0', baseDamage: 2, range: 42 },
  wolf: { name: 'Sói Bạc', body: '#8a94a0', accent: '#e8eef2', baseDamage: 3, range: 46 },
  baby_dragon: { name: 'Rồng Con', body: '#5ac07a', accent: '#ffe060', baseDamage: 2, range: 44 },
};

// ─── Giant Eagle (ambient flyover, purely visual/atmospheric) ───
export interface GiantEagle {
  x: number; y: number; vx: number; vy: number; scale: number; life: number;
}

// ─── Ambient sky/lake life: clouds, small bird flocks, jumping fish ───
export interface Cloud {
  x: number; y: number; vx: number; scale: number; alpha: number;
}

export interface Bird {
  x: number; y: number; vx: number; vy: number; phase: number; scale: number;
}

export interface FishJump {
  x: number; y: number; timer: number; duration: number; dir: number;
}

export interface DroppedItem {
  x: number; y: number; type: ItemType; count: number;
  life: number; bobTimer: number; rarity: Rarity;
  noPickup?: number; // ms remaining before this drop can be picked up (used for player-thrown items)
}

export type NPCRole = 'elder' | 'blacksmith' | 'merchant' | 'knight' | 'alchemist' | 'queen' | 'villager' | 'farmer' | 'librarian' | 'armorer' | 'weaponsmith' | 'toolsmith' | 'butcher' | 'fletcher' | 'mason' | 'fisherman' | 'cleric' | 'cartographer' | 'shepherd' | 'leatherworker' | 'guard' | 'wizard';

export interface NPC {
  x: number; y: number; type: NPCRole;
  id: string; name: string; dialogIndex: number;
  biome?: Biome; // To store village biome appearance
}

// ─── Storyline ───
// Fixed cast of characters placed near the player's spawn point, each tied to
// one chapter of the main quest chain (tracked via Player.storyStage).
export const STORY_NPCS: { id: string; name: string; role: NPCRole; dx: number; dy: number }[] = [
  { id: 'elder', name: 'Trưởng Lão Bân', role: 'elder', dx: -8, dy: -6 },
  { id: 'blacksmith', name: 'Thợ Rèn Kiên', role: 'blacksmith', dx: 8, dy: -6 },
  { id: 'merchant', name: 'Thương Nhân Lam', role: 'merchant', dx: -8, dy: 6 },
  { id: 'knight', name: 'Hiệp Sĩ Vũ', role: 'knight', dx: 8, dy: 6 },
  // Epilogue chapters, unlocked after the Dragon Boss falls
  { id: 'alchemist', name: 'Nhà Giả Kim Elara', role: 'alchemist', dx: 0, dy: -14 },
  { id: 'queen', name: 'Nữ Hoàng Băng Giá', role: 'queen', dx: 0, dy: 14 },
];

// Extra dân làng — flavor NPCs with no quests, just chit-chat, scattered in a
// wider ring around the same village center as the story cast.
export const VILLAGERS: { id: string; name: string; dx: number; dy: number; role: NPCRole; biome: Biome }[] = [
  { id: 'villager_vinhrau', name: 'Vinh Râu', dx: -18, dy: -10, role: 'farmer', biome: Biome.Plains },
  { id: 'villager_thanhrouben', name: 'Thanh Rouben', dx: 18, dy: -10, role: 'librarian', biome: Biome.Plains },
  { id: 'villager_khuongdev', name: 'Khương Dev', dx: -20, dy: 2, role: 'armorer', biome: Biome.Forest },
  { id: 'villager_haotokudaa', name: 'Hào Tokudaa', dx: 20, dy: 2, role: 'weaponsmith', biome: Biome.Forest },
  { id: 'villager_vietjey', name: 'Việt Jey', dx: -18, dy: 12, role: 'butcher', biome: Biome.Desert },
  { id: 'villager_locshadow', name: 'Lộc Shadow', dx: 18, dy: 12, role: 'fletcher', biome: Biome.Desert },
  { id: 'villager_anse', name: 'An Sẽ', dx: -12, dy: -16, role: 'mason', biome: Biome.Mountains },
  { id: 'villager_hoangbaby', name: 'Hoàng Baby', dx: 12, dy: -16, role: 'fisherman', biome: Biome.Ocean },
  { id: 'villager_nghingungo', name: 'Nghi Ngu Ngơ', dx: -12, dy: 18, role: 'cleric', biome: Biome.Snow },
  { id: 'villager_vanmit', name: 'Vân Mít', dx: 12, dy: 18, role: 'shepherd', biome: Biome.Plains },
  { id: 'villager_kiendo', name: 'Kiên Đơ', dx: 0, dy: 20, role: 'cartographer', biome: Biome.Desert },
  { id: 'villager_bao', name: 'Bảo Vệ Long', dx: -24, dy: -2, role: 'guard', biome: Biome.Plains },
  { id: 'villager_tuephap', name: 'Tuệ Pháp Sư', dx: 24, dy: -2, role: 'wizard', biome: Biome.Forest },
];

export interface StoryQuest {
  description: string; target: ItemType; count: number; reward: ItemType; rewardCount: number;
}

// Item-turn-in quests for the first three chapters. The final chapter (the
// knight) instead requires the Dragon Boss to be defeated — handled in engine.ts.
export const STORY_QUESTS: Record<string, StoryQuest & { stage: number }> = {
  elder: { stage: 0, description: 'Mang cho ta 8 Gỗ để dựng lại hàng rào bảo vệ làng.', target: ItemType.Wood, count: 8, reward: ItemType.Coin, rewardCount: 15 },
  blacksmith: { stage: 1, description: 'Ta cần 6 Quặng Sắt để rèn một thanh kiếm mới.', target: ItemType.Iron, count: 6, reward: ItemType.IronSword, rewardCount: 1 },
  merchant: { stage: 2, description: 'Đổi cho ta 3 viên Pha Lê để lấy một báu vật quý.', target: ItemType.Crystal, count: 3, reward: ItemType.SapphireAmulet, rewardCount: 1 },
  // Stage 4: unlocked once the knight's chapter (stage 3) is complete.
  alchemist: { stage: 4, description: 'Mang cho ta 12 Quặng Than để pha một Linh Dược Cổ Đại.', target: ItemType.Coal, count: 12, reward: ItemType.AncientElixir, rewardCount: 1 },
};

export const STORY_DIALOGUE: Record<string, { locked: string[]; active: string[]; done: string[] }> = {
  elder: {
    locked: [],
    active: [
      'Chào mừng, lữ khách trẻ! Quái vật đã tràn vào và tàn phá ngôi làng của chúng ta.',
      'Hãy mang cho ta 8 Gỗ để dựng lại hàng rào bảo vệ làng.',
    ],
    done: ['Cảm ơn con rất nhiều! Hãy đến gặp Thợ Rèn Kiên ở phía đông, ông ấy đang cần người giúp.'],
  },
  blacksmith: {
    locked: ['Ta đang bận việc. Hãy giúp Trưởng Lão Bân trước đã.'],
    active: ['À, con chính là người Trưởng Lão nhắc tới. Ta cần 6 Quặng Sắt để rèn một thanh kiếm mới cho làng.'],
    done: ['Kiếm đã rèn xong, cầm lấy mà dùng! Con nên ghé thăm Thương Nhân Lam ở phía tây nam.'],
  },
  merchant: {
    locked: ['Cửa hàng chưa mở cho con đâu. Hãy hoàn thành việc với Thợ Rèn trước đã.'],
    active: ['Ta nghe phong thanh về một báu vật cổ... nhưng trước tiên, đổi cho ta 3 viên Pha Lê.'],
    done: ['Cảm ơn con! Nghe nói một con Rồng cổ đại đã thức giấc ở vùng đất xa xôi... hãy tìm Hiệp Sĩ Vũ.'],
  },
  knight: {
    locked: ['Ta đang luyện kiếm. Hãy nói chuyện với Thương Nhân Lam trước đã.'],
    active: [
      'Một con Rồng cổ đại đã thức giấc và đang đe dọa vùng đất này!',
      'Con cần mạnh hơn nữa — hãy luyện tập, đạt cấp độ 5, rồi tìm và tiêu diệt nó.',
    ],
    done: [
      'Con đã làm được! Con Rồng đã gục ngã và ngôi làng giờ đã an toàn.',
      'Con chính là người hùng mà chúng ta hằng chờ đợi. Xin cảm ơn con!',
    ],
  },
  alchemist: {
    locked: ['Ta đang nghiền ngẫm sách phép. Hãy giải quyết chuyện con Rồng trước đã.'],
    active: [
      'Ồ, người hùng diệt Rồng! Ta là Elara, nhà giả kim của vùng đất này.',
      'Mang cho ta 12 Quặng Than, ta sẽ pha cho con một Linh Dược Cổ Đại có thể hồi máu và tăng sức mạnh cùng lúc.',
    ],
    done: [
      'Linh dược đã xong! Hãy dùng nó khi con thực sự cần đến.',
      'Nhưng... ta cảm nhận được một thế lực băng giá đang trỗi dậy ở phương xa. Hãy tìm Nữ Hoàng Băng Giá.',
    ],
  },
  queen: {
    locked: ['Ta chỉ tiếp người đã được Elara công nhận. Hãy hoàn thành việc với nhà giả kim trước.'],
    active: [
      'Ta là Nữ Hoàng Băng Giá, người canh giữ biên ải lạnh lẽo cuối cùng của vương quốc.',
      'Một Titan Băng hoặc một Chúa Tể Bóng Tối đang lang thang ngoài kia — hãy đánh bại một trong hai để chứng minh con xứng đáng.',
    ],
    done: [
      'Con đã chinh phục bóng tối! Từ nay câu chuyện của con sẽ được truyền tụng khắp vương quốc.',
      'Con chính là huyền thoại bất tử mà đất nước này cần. Vạn tuế!',
    ],
  },
  villager_vinhrau: {
    locked: [], active: [],
    done: ['Chào cậu! Bộ râu này tớ để suốt từ hồi làng còn chưa bị quái phá đấy.', 'Nhớ chặt gỗ dựng nhà cho chắc chắn nhé!'],
  },
  villager_thanhrouben: {
    locked: [], active: [],
    done: ['Rouben đây! Nghe đồn cậu đang đi diệt quái, cố lên nhé!', 'Có đồ ngon nhớ ghé qua khoe tớ với.'],
  },
  villager_khuongdev: {
    locked: [], active: [],
    done: ['Tớ suốt ngày vọc vạch mấy thứ máy móc trong làng.', 'Cậu có súng hay bom gì chưa? Đồ chế tạo bây giờ xịn lắm đó.'],
  },
  villager_haotokudaa: {
    locked: [], active: [],
    done: ['Tokudaa xin chào! Ngày nào cũng dạo quanh làng ngắm cảnh cho khuây khỏa.', 'Cẩn thận quái ban đêm nhé, chúng hung dữ hơn ban ngày đấy.'],
  },
  villager_vietjey: {
    locked: [], active: [],
    done: ['Ê, Jey đây! Nghe nói cậu sắp đi đánh Boss à?', 'Nhớ mang theo bình máu, đừng chủ quan.'],
  },
  villager_locshadow: {
    locked: [], active: [],
    done: ['Tớ thích núp trong bóng tối quan sát mọi thứ.', 'Đi đêm cẩn thận, không phải ai cũng thân thiện đâu.'],
  },
  villager_anse: {
    locked: [], active: [],
    done: ['Chào cậu, khỏe không?', 'Làng mình dạo này yên bình hơn nhờ có cậu đấy.'],
  },
  villager_hoangbaby: {
    locked: [], active: [],
    done: ['Hí hí, chào cậu!', 'Tớ thích nhìn thú cưng của cậu chạy loanh quanh lắm.'],
  },
  villager_nghingungo: {
    locked: [], active: [],
    done: ['Ơ... cậu hỏi gì cơ?', 'À mà thôi, chúc cậu chơi vui vẻ nha!'],
  },
  villager_vanmit: {
    locked: [], active: [],
    done: ['Chào cậu, tớ đang định hái ít trái cây.', 'Cậu có muốn đổi chác gì không?'],
  },
  villager_kiendo: {
    locked: [], active: [],
    done: ['...', 'À, chào. Tớ chỉ đang đứng đây thôi.'],
  },
  villager_bao: {
    locked: [], active: [],
    done: ['Lính Canh Long xin chào! Tớ canh gác làng ngày đêm, không để quái vật nào lọt vào.', 'Ban đêm nguy hiểm lắm, cậu nhớ mang vũ khí theo bên mình.'],
  },
  villager_tuephap: {
    locked: [], active: [],
    done: ['Tuệ Pháp Sư đây. Tớ nghiên cứu phép thuật cổ xưa của vùng đất này.', 'Nhà Giả Kim Elara và tớ hay trao đổi công thức pha chế lắm đó.'],
  },
};

// ─── Save-drift "phantom memory" lines ───
// Injected once in front of a villager's normal chit-chat by applySaveDrift() in engine.ts.
// References a monster attack "last night" that never actually happened in this playthrough.
export const PHANTOM_NIGHT_LINES: string[] = [
  'Đêm qua quái vật tràn vào dữ quá, cậu không sao chứ?',
  'Ơn trời cậu vẫn ổn sau trận đánh đêm qua...',
  'Tớ vẫn còn run vì tiếng gầm của lũ quái đêm qua.',
  'Cả làng thức trắng đêm qua vì quái tràn vào, cậu còn nhớ chứ?',
  'Sao cậu bình tĩnh vậy, sau chuyện xảy ra đêm qua?',
];

export type PlayerStructureType = 'wall' | 'bed' | 'campfire' | 'chest';

export interface PlayerStructure {
  x: number; y: number; type: PlayerStructureType;
}

export interface Structure {
  x: number; y: number; type: 'ruins' | 'treasure_camp' | 'village' | 'cave';
  discovered: boolean; lootCollected: boolean;
  chestItems?: InventoryItem[];
}

export interface Achievement {
  id: string; name: string; description: string; unlocked: boolean; icon: string;
}

export interface HighScore { score: number; date: string; level: number; }

export interface SaveData {
  player: Partial<Player>; score: number; gameTime: number;
  worldSeed: number; highScores: HighScore[];
}

// ─── Data Tables ───
export const SHOP_ITEMS: { type: ItemType; price: number }[] = [
  { type: ItemType.WoodAxe, price: 50 },
  { type: ItemType.IronAxe, price: 150 },
  { type: ItemType.WoodPickaxe, price: 50 },
  { type: ItemType.IronPickaxe, price: 150 },
  { type: ItemType.HealthPotion, price: 30 },
  { type: ItemType.SpeedPotion, price: 40 },
  { type: ItemType.StrengthPotion, price: 50 },
  { type: ItemType.AncientElixir, price: 200 },
];

export const TRADE_TABLES: Partial<Record<NPCRole, { type: ItemType; price: number }[]>> = {
  farmer: [
    { type: ItemType.CarrotSeed, price: 10 },
    { type: ItemType.Carrot, price: 20 },
    { type: ItemType.Meat, price: 30 },
    { type: ItemType.CookedMeat, price: 50 }
  ],
  armorer: [
    { type: ItemType.WoodShield, price: 80 },
    { type: ItemType.IronShield, price: 250 },
    { type: ItemType.CrystalShield, price: 600 }
  ],
  weaponsmith: [
    { type: ItemType.WoodSword, price: 100 },
    { type: ItemType.IronSword, price: 300 },
    { type: ItemType.CrystalSword, price: 1000 }
  ],
  toolsmith: [
    { type: ItemType.WoodAxe, price: 50 },
    { type: ItemType.IronAxe, price: 150 },
    { type: ItemType.WoodPickaxe, price: 50 },
    { type: ItemType.IronPickaxe, price: 150 }
  ],
  fletcher: [
    { type: ItemType.WoodBow, price: 150 },
    { type: ItemType.IronBow, price: 400 },
    { type: ItemType.Arrow, price: 5 }
  ],
  cleric: [
    { type: ItemType.HealthPotion, price: 30 },
    { type: ItemType.ManaPotion, price: 30 },
    { type: ItemType.SpeedPotion, price: 40 },
    { type: ItemType.StrengthPotion, price: 50 }
  ],
  butcher: [
    { type: ItemType.Meat, price: 20 },
    { type: ItemType.CookedMeat, price: 45 }
  ],
  mason: [
    { type: ItemType.Stone, price: 10 },
    { type: ItemType.Iron, price: 25 },
    { type: ItemType.Gold, price: 50 }
  ],
  librarian: [
    { type: ItemType.SpellTome, price: 500 }
  ],
  fisherman: [
    { type: ItemType.Wood, price: 15 },
    { type: ItemType.Berry, price: 10 }
  ],
  merchant: SHOP_ITEMS
};

export const RESOURCE_TILE_HEALTH: Partial<Record<TileType, number>> = {
  [TileType.Tree]: 3, [TileType.Rock]: 4, [TileType.IronOre]: 5, [TileType.GoldOre]: 6, [TileType.Bush]: 2,
  [TileType.PineTree]: 4, [TileType.CactusTree]: 3, [TileType.PalmTree]: 3, [TileType.DeadTree]: 2, [TileType.FruitTree]: 3,
  [TileType.CoalOre]: 4, [TileType.CrystalOre]: 7, [TileType.RubyOre]: 8, [TileType.SapphireOre]: 8,
  [TileType.MountainRock]: 5,
  [TileType.WoodBlock]: 3, [TileType.StoneBlock]: 5, [TileType.Door]: 2, [TileType.Torch]: 1,
  [TileType.Furnace]: 5, [TileType.Campfire]: 3, [TileType.Chest]: 3, [TileType.CraftingTable]: 3,
};

export const TILE_DROP: Partial<Record<TileType, ItemType>> = {
  [TileType.Tree]: ItemType.Wood, [TileType.Rock]: ItemType.Stone,
  [TileType.IronOre]: ItemType.Iron, [TileType.GoldOre]: ItemType.Gold,
  [TileType.Bush]: ItemType.Berries, [TileType.PineTree]: ItemType.Wood,
  [TileType.CactusTree]: ItemType.Wood, [TileType.PalmTree]: ItemType.Wood,
  [TileType.DeadTree]: ItemType.Wood, [TileType.FruitTree]: ItemType.Apple,
  [TileType.CoalOre]: ItemType.Coal, [TileType.CrystalOre]: ItemType.Crystal,
  [TileType.RubyOre]: ItemType.Ruby, [TileType.SapphireOre]: ItemType.Sapphire,
  [TileType.MountainRock]: ItemType.Stone, [TileType.MatureCrop]: ItemType.Wheat,
  [TileType.WoodBlock]: ItemType.WoodBlock, [TileType.StoneBlock]: ItemType.StoneBlock,
  [TileType.Door]: ItemType.DoorItem, [TileType.Torch]: ItemType.TorchItem,
  [TileType.Furnace]: ItemType.FurnaceItem, [TileType.Campfire]: ItemType.CampfireItem,
  [TileType.Chest]: ItemType.ChestItem, [TileType.CraftingTable]: ItemType.CraftingTable,
};

export const TILE_COLORS: Record<number, string> = {
  [TileType.Grass]: '#5a9c4f', [TileType.DarkGrass]: '#4d8a42', [TileType.Sand]: '#d4c47a',
  [TileType.Water]: '#3a7ecf', [TileType.Tree]: '#2d6b28', [TileType.Rock]: '#8a8a8a',
  [TileType.IronOre]: '#9a7a5a', [TileType.GoldOre]: '#c4a442', [TileType.Flower]: '#5a9c4f',
  [TileType.Bush]: '#3a7a30', [TileType.Snow]: '#d8e8f0', [TileType.Ice]: '#a0d0f0',
  [TileType.Swamp]: '#4a7a4a', [TileType.DeadTree]: '#6a5a4a', [TileType.PineTree]: '#1a5a18',
  [TileType.CactusTree]: '#5a8a3a', [TileType.PalmTree]: '#7a9a3a', [TileType.CoalOre]: '#3a3a3a',
  [TileType.CrystalOre]: '#80c0e0', [TileType.RubyOre]: '#c03030', [TileType.SapphireOre]: '#3050c0',
  [TileType.MountainRock]: '#6a6a7a', [TileType.SwampGrass]: '#3a6a3a', [TileType.DesertSand]: '#e0d090',
  [TileType.Farmland]: '#6a5030', [TileType.Crop]: '#7a9a40', [TileType.MatureCrop]: '#c0a030',
  [TileType.CraftingTable]: '#8a6a3a', [TileType.Furnace]: '#6a4a3a', [TileType.Chest]: '#9a7a30',
  [TileType.Campfire]: '#c06020', [TileType.CaveEntrance]: '#3a3a4a', [TileType.CaveFloor]: '#4a4a5a',
  [TileType.CaveWall]: '#2a2a3a', [TileType.Ruins]: '#7a7a7a', [TileType.TreasureCamp]: '#8a7a50',
  [TileType.NPCHouse]: '#9a7a5a', [TileType.FruitTree]: '#3a8a28', [TileType.FishingSpot]: '#2a6abf',
  [TileType.WoodBlock]: '#8a5a2a', [TileType.StoneBlock]: '#7a7a7a', [TileType.Door]: '#6a4a2a', [TileType.Torch]: '#ffcc00',
};

export const RARITY_COLORS: Record<Rarity, string> = {
  [Rarity.Common]: '#aaa', [Rarity.Rare]: '#4a9af5', [Rarity.Epic]: '#a855f7',
  [Rarity.Legendary]: '#f59e0b', [Rarity.Mythic]: '#ef4444',
};

export const ITEM_NAMES: Partial<Record<ItemType, string>> = {
  [ItemType.Wood]: 'Wood', [ItemType.Stone]: 'Stone', [ItemType.Iron]: 'Iron Ore',
  [ItemType.Gold]: 'Gold Ore', [ItemType.Coal]: 'Coal', [ItemType.Crystal]: 'Crystal',
  [ItemType.Ruby]: 'Ruby', [ItemType.Sapphire]: 'Sapphire', [ItemType.Coin]: 'Coin',
  [ItemType.WoodAxe]: 'Wood Axe', [ItemType.IronAxe]: 'Iron Axe', [ItemType.GoldAxe]: 'Gold Axe',
  [ItemType.WoodPickaxe]: 'Wood Pick', [ItemType.IronPickaxe]: 'Iron Pick', [ItemType.GoldPickaxe]: 'Gold Pick',
  [ItemType.WoodHoe]: 'Wood Hoe', [ItemType.IronHoe]: 'Iron Hoe', [ItemType.GoldHoe]: 'Gold Hoe', [ItemType.MagicWand]: 'Magic Wand', [ItemType.FishingRod]: 'Fishing Rod',
  [ItemType.WoodSword]: 'Wood Sword', [ItemType.IronSword]: 'Iron Sword',
  [ItemType.GoldSword]: 'Gold Sword', [ItemType.CrystalSword]: 'Crystal Blade', [ItemType.Sword]: 'Legendary Sword',
  [ItemType.WoodHammer]: 'Wood Hammer (Búa Gỗ)', [ItemType.IronHammer]: 'Iron Hammer (Búa Sắt)', [ItemType.GoldHammer]: 'Gold Hammer (Búa Vàng)', [ItemType.WoodBow]: 'Bow', [ItemType.WoodShield]: 'Shield',
  [ItemType.LeatherHelm]: 'Leather Helm', [ItemType.IronHelm]: 'Iron Helm', [ItemType.GoldHelm]: 'Gold Helm',
  [ItemType.LeatherChest]: 'Leather Armor', [ItemType.IronChest]: 'Iron Armor', [ItemType.GoldChest]: 'Gold Armor',
  [ItemType.RubyRing]: 'Ruby Ring', [ItemType.SapphireAmulet]: 'Sapphire Amulet',
  [ItemType.RawMeat]: 'Raw Meat', [ItemType.CookedMeat]: 'Cooked Meat',
  [ItemType.RawFish]: 'Raw Fish', [ItemType.CookedFish]: 'Cooked Fish',
  [ItemType.Berries]: 'Berries', [ItemType.Wheat]: 'Wheat', [ItemType.Bread]: 'Bread',
  [ItemType.Apple]: 'Apple', [ItemType.Seeds]: 'Seeds',
  [ItemType.IronBar]: 'Iron Bar', [ItemType.GoldBar]: 'Gold Bar', [ItemType.Plank]: 'Plank', [ItemType.CraftingTable]: 'Bàn Chế Tạo',
  [ItemType.Bomb]: 'Bomb (Quả Bom)', [ItemType.Gun]: 'Rifle (Súng Trường)',
  [ItemType.HealthPotion]: 'Bình Máu', [ItemType.SpeedPotion]: 'Bình Tốc Độ',
  [ItemType.StrengthPotion]: 'Bình Sức Mạnh', [ItemType.AncientElixir]: 'Linh Dược Cổ Đại',
  [ItemType.Saddle]: 'Yên Cưỡi Ngựa 🏇',
  [ItemType.FurnaceItem]: 'Furnace (Lò Nung)', [ItemType.CampfireItem]: 'Campfire (Lửa Trại)', [ItemType.ChestItem]: 'Chest (Rương)',
  [ItemType.WoodBlock]: 'Wood Block (Khối Gỗ)', [ItemType.StoneBlock]: 'Stone Block (Khối Đá)', [ItemType.DoorItem]: 'Door (Cửa)', [ItemType.TorchItem]: 'Torch (Đuốc)',
};

export const ITEM_COLORS: Partial<Record<ItemType, string>> = {
  [ItemType.Wood]: '#a07a4a', [ItemType.Stone]: '#9a9a9a', [ItemType.Iron]: '#b0a090',
  [ItemType.Gold]: '#ffe060', [ItemType.Coal]: '#3a3a3a', [ItemType.Crystal]: '#80d0f0',
  [ItemType.Ruby]: '#e03030', [ItemType.Sapphire]: '#3060e0', [ItemType.Coin]: '#ffd700',
  [ItemType.CraftingTable]: '#8a6a3a', [ItemType.Bomb]: '#555555', [ItemType.Gun]: '#333333',
  [ItemType.WoodAxe]: '#8a6a3a', [ItemType.IronAxe]: '#b0a0b0', [ItemType.GoldAxe]: '#ffe060',
  [ItemType.WoodPickaxe]: '#8a6a3a', [ItemType.IronPickaxe]: '#b0a0b0', [ItemType.GoldPickaxe]: '#ffe060',
  [ItemType.WoodHoe]: '#8a6a3a', [ItemType.IronHoe]: '#b0a0b0', [ItemType.GoldHoe]: '#ffe060', [ItemType.MagicWand]: '#a050f0', [ItemType.FishingRod]: '#7a5a2a',
  [ItemType.WoodSword]: '#8a6a3a', [ItemType.IronSword]: '#b0a0b0',
  [ItemType.GoldSword]: '#ffe060', [ItemType.CrystalSword]: '#80d0f0', [ItemType.Sword]: '#ff55ee',
  [ItemType.RawMeat]: '#c06040', [ItemType.CookedMeat]: '#a05030',
  [ItemType.RawFish]: '#6090c0', [ItemType.CookedFish]: '#c09060',
  [ItemType.Berries]: '#c03060', [ItemType.Wheat]: '#d0b040', [ItemType.Bread]: '#c0a060',
  [ItemType.Apple]: '#d04040', [ItemType.Seeds]: '#70a030',
  [ItemType.Heart]: '#e44', [ItemType.IronBar]: '#c0b0c0', [ItemType.GoldBar]: '#ffd700', [ItemType.Plank]: '#c09050',
  [ItemType.LeatherHelm]: '#8a6a4a', [ItemType.IronHelm]: '#b0b0c0', [ItemType.GoldHelm]: '#ffe060',
  [ItemType.LeatherChest]: '#8a6a4a', [ItemType.IronChest]: '#b0b0c0', [ItemType.GoldChest]: '#ffe060',
  [ItemType.RubyRing]: '#e03030', [ItemType.SapphireAmulet]: '#3060e0',
  [ItemType.WoodHammer]: '#8a6a3a', [ItemType.IronHammer]: '#b0b0b0', [ItemType.GoldHammer]: '#ffe060',
  [ItemType.WoodBow]: '#7a5a2a', [ItemType.WoodShield]: '#8a7a5a',
  [ItemType.Saddle]: '#8b5a2b',
  [ItemType.HealthPotion]: '#e04a5a', [ItemType.SpeedPotion]: '#4ad0e0',
  [ItemType.StrengthPotion]: '#e0a04a', [ItemType.AncientElixir]: '#c060ff',
  [ItemType.FurnaceItem]: '#6a4a3a', [ItemType.CampfireItem]: '#c06020', [ItemType.ChestItem]: '#9a7a30',
  [ItemType.WoodBlock]: '#8a5a2a', [ItemType.StoneBlock]: '#7a7a7a', [ItemType.DoorItem]: '#6a4a2a', [ItemType.TorchItem]: '#ffcc00',
};

// Emoji glyphs so inventory/hotbar/crafting slots are recognizable at a glance instead of
// relying on a small color swatch + text label that only shows on hover.
export const ITEM_ICONS: Partial<Record<ItemType, string>> = {
  [ItemType.Wood]: '🪵', [ItemType.Stone]: '🪨', [ItemType.Iron]: '🔘',
  [ItemType.Gold]: '🟡', [ItemType.Coal]: '⚫', [ItemType.Crystal]: '💎',
  [ItemType.Ruby]: '♦️', [ItemType.Sapphire]: '🔷', [ItemType.Coin]: '🪙', [ItemType.Heart]: '❤️',
  [ItemType.WoodAxe]: '🪓', [ItemType.IronAxe]: '🪓', [ItemType.GoldAxe]: '🪓',
  [ItemType.WoodPickaxe]: '⛏️', [ItemType.IronPickaxe]: '⛏️', [ItemType.GoldPickaxe]: '⛏️',
  [ItemType.WoodHoe]: '🌾', [ItemType.IronHoe]: '🌾', [ItemType.GoldHoe]: '🌾',
  [ItemType.MagicWand]: '🪄', [ItemType.FishingRod]: '🎣',
  [ItemType.WoodSword]: '🗡️', [ItemType.IronSword]: '🗡️', [ItemType.GoldSword]: '🗡️',
  [ItemType.CrystalSword]: '🗡️', [ItemType.Sword]: '⚔️',
  [ItemType.WoodHammer]: '🔨', [ItemType.IronHammer]: '🔨', [ItemType.GoldHammer]: '🔨',
  [ItemType.WoodBow]: '🏹', [ItemType.WoodShield]: '🛡️',
  [ItemType.LeatherHelm]: '🪖', [ItemType.IronHelm]: '🪖', [ItemType.GoldHelm]: '🪖',
  [ItemType.LeatherChest]: '🦺', [ItemType.IronChest]: '🦺', [ItemType.GoldChest]: '🦺',
  [ItemType.RubyRing]: '💍', [ItemType.SapphireAmulet]: '📿',
  [ItemType.RawMeat]: '🥩', [ItemType.CookedMeat]: '🍖',
  [ItemType.RawFish]: '🐟', [ItemType.CookedFish]: '🍣',
  [ItemType.Berries]: '🫐', [ItemType.Wheat]: '🌾', [ItemType.Bread]: '🍞',
  [ItemType.Apple]: '🍎', [ItemType.Seeds]: '🌱',
  [ItemType.IronBar]: '⬜', [ItemType.GoldBar]: '🟨', [ItemType.Plank]: '🟫', [ItemType.CraftingTable]: '🛠️',
  [ItemType.Bomb]: '💣', [ItemType.Gun]: '🔫',
  [ItemType.HealthPotion]: '🧪', [ItemType.SpeedPotion]: '💨',
  [ItemType.StrengthPotion]: '💪', [ItemType.AncientElixir]: '✨',
  [ItemType.FurnaceItem]: '🔥', [ItemType.CampfireItem]: '🏕️', [ItemType.ChestItem]: '📦',
  [ItemType.WoodBlock]: '🪵', [ItemType.StoneBlock]: '🪨', [ItemType.DoorItem]: '🚪', [ItemType.TorchItem]: '🔦',
};

export function isPotion(t: ItemType): boolean {
  return [ItemType.HealthPotion, ItemType.SpeedPotion, ItemType.StrengthPotion, ItemType.AncientElixir].includes(t);
}

export const FOOD_HUNGER: Partial<Record<ItemType, number>> = {
  [ItemType.Berries]: 8, [ItemType.Apple]: 15, [ItemType.CookedMeat]: 30,
  [ItemType.CookedFish]: 25, [ItemType.Bread]: 20, [ItemType.RawMeat]: 5, [ItemType.RawFish]: 5,
};

export interface CraftRecipe {
  result: ItemType; rarity: Rarity; count: number;
  ingredients: { type: ItemType; count: number }[];
  station?: 'crafting_table' | 'furnace' | 'campfire';
  skillReq?: { tree: SkillTree; level: number };
}

export const CRAFT_RECIPES: CraftRecipe[] = [
  { result: ItemType.CraftingTable, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wood, count: 4 }] },
  { result: ItemType.FurnaceItem, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Stone, count: 8 }] },
  { result: ItemType.ChestItem, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wood, count: 8 }] },
  { result: ItemType.CampfireItem, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wood, count: 3 }, { type: ItemType.Coal, count: 1 }] },
  { result: ItemType.WoodBlock, rarity: Rarity.Common, count: 2, ingredients: [{ type: ItemType.Wood, count: 1 }] },
  { result: ItemType.StoneBlock, rarity: Rarity.Common, count: 2, ingredients: [{ type: ItemType.Stone, count: 1 }] },
  { result: ItemType.DoorItem, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wood, count: 2 }] },
  { result: ItemType.TorchItem, rarity: Rarity.Common, count: 4, ingredients: [{ type: ItemType.Wood, count: 1 }, { type: ItemType.Coal, count: 1 }] },
  { result: ItemType.Plank, rarity: Rarity.Common, count: 4, ingredients: [{ type: ItemType.Wood, count: 1 }] },
  { result: ItemType.WoodAxe, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wood, count: 3 }, { type: ItemType.Stone, count: 1 }] },
  { result: ItemType.WoodPickaxe, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wood, count: 3 }, { type: ItemType.Stone, count: 2 }] },
  { result: ItemType.WoodHoe, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wood, count: 2 }, { type: ItemType.Stone, count: 1 }] },
  { result: ItemType.FishingRod, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wood, count: 3 }, { type: ItemType.Plank, count: 1 }] },
  { result: ItemType.WoodSword, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wood, count: 3 }, { type: ItemType.Stone, count: 1 }] },
  { result: ItemType.WoodHammer, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wood, count: 4 }, { type: ItemType.Stone, count: 2 }] },
  { result: ItemType.WoodBow, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wood, count: 3 }] },
  { result: ItemType.WoodShield, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wood, count: 4 }, { type: ItemType.Iron, count: 1 }] },
  { result: ItemType.IronBar, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Iron, count: 1 }, { type: ItemType.Coal, count: 1 }], station: 'furnace' },
  { result: ItemType.GoldBar, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Gold, count: 1 }, { type: ItemType.Coal, count: 1 }], station: 'furnace' },
  { result: ItemType.IronAxe, rarity: Rarity.Rare, count: 1, ingredients: [{ type: ItemType.IronBar, count: 2 }, { type: ItemType.Wood, count: 1 }], station: 'crafting_table' },
  { result: ItemType.IronPickaxe, rarity: Rarity.Rare, count: 1, ingredients: [{ type: ItemType.IronBar, count: 2 }, { type: ItemType.Wood, count: 1 }], station: 'crafting_table' },
  { result: ItemType.IronHoe, rarity: Rarity.Rare, count: 1, ingredients: [{ type: ItemType.IronBar, count: 2 }, { type: ItemType.Wood, count: 1 }], station: 'crafting_table' },
  { result: ItemType.IronSword, rarity: Rarity.Rare, count: 1, ingredients: [{ type: ItemType.IronBar, count: 2 }, { type: ItemType.Wood, count: 1 }], station: 'crafting_table' },
  { result: ItemType.IronHammer, rarity: Rarity.Rare, count: 1, ingredients: [{ type: ItemType.IronBar, count: 2 }, { type: ItemType.Wood, count: 2 }], station: 'crafting_table' },
  { result: ItemType.GoldAxe, rarity: Rarity.Epic, count: 1, ingredients: [{ type: ItemType.GoldBar, count: 2 }, { type: ItemType.Wood, count: 1 }], station: 'crafting_table' },
  { result: ItemType.GoldPickaxe, rarity: Rarity.Epic, count: 1, ingredients: [{ type: ItemType.GoldBar, count: 2 }, { type: ItemType.Wood, count: 1 }], station: 'crafting_table' },
  { result: ItemType.GoldHoe, rarity: Rarity.Epic, count: 1, ingredients: [{ type: ItemType.GoldBar, count: 2 }, { type: ItemType.Wood, count: 1 }], station: 'crafting_table' },
  { result: ItemType.MagicWand, rarity: Rarity.Legendary, count: 1, ingredients: [{ type: ItemType.GoldBar, count: 2 }, { type: ItemType.Sapphire, count: 1 }], station: 'crafting_table' },
  { result: ItemType.GoldSword, rarity: Rarity.Epic, count: 1, ingredients: [{ type: ItemType.GoldBar, count: 3 }, { type: ItemType.Crystal, count: 1 }], station: 'crafting_table' },
  { result: ItemType.GoldHammer, rarity: Rarity.Epic, count: 1, ingredients: [{ type: ItemType.GoldBar, count: 2 }, { type: ItemType.Wood, count: 2 }], station: 'crafting_table' },
  { result: ItemType.Bomb, rarity: Rarity.Rare, count: 1, ingredients: [{ type: ItemType.Coal, count: 2 }, { type: ItemType.Iron, count: 1 }], station: 'crafting_table' },
  { result: ItemType.Gun, rarity: Rarity.Epic, count: 1, ingredients: [{ type: ItemType.IronBar, count: 3 }, { type: ItemType.GoldBar, count: 1 }, { type: ItemType.Wood, count: 2 }], station: 'crafting_table' },
  { result: ItemType.CrystalSword, rarity: Rarity.Legendary, count: 1, ingredients: [{ type: ItemType.Crystal, count: 3 }, { type: ItemType.Ruby, count: 1 }, { type: ItemType.Sapphire, count: 1 }], station: 'crafting_table' },
  { result: ItemType.LeatherHelm, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.RawMeat, count: 2 }] },
  { result: ItemType.LeatherChest, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.RawMeat, count: 3 }] },
  { result: ItemType.IronHelm, rarity: Rarity.Rare, count: 1, ingredients: [{ type: ItemType.IronBar, count: 2 }], station: 'crafting_table' },
  { result: ItemType.IronChest, rarity: Rarity.Rare, count: 1, ingredients: [{ type: ItemType.IronBar, count: 3 }], station: 'crafting_table' },
  { result: ItemType.GoldHelm, rarity: Rarity.Epic, count: 1, ingredients: [{ type: ItemType.GoldBar, count: 2 }], station: 'crafting_table' },
  { result: ItemType.GoldChest, rarity: Rarity.Epic, count: 1, ingredients: [{ type: ItemType.GoldBar, count: 3 }], station: 'crafting_table' },
  { result: ItemType.RubyRing, rarity: Rarity.Legendary, count: 1, ingredients: [{ type: ItemType.Ruby, count: 2 }, { type: ItemType.GoldBar, count: 1 }], station: 'crafting_table' },
  { result: ItemType.SapphireAmulet, rarity: Rarity.Legendary, count: 1, ingredients: [{ type: ItemType.Sapphire, count: 2 }, { type: ItemType.GoldBar, count: 1 }], station: 'crafting_table' },
  { result: ItemType.Seeds, rarity: Rarity.Common, count: 3, ingredients: [{ type: ItemType.Wheat, count: 1 }] },
  { result: ItemType.Bread, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.Wheat, count: 2 }], station: 'campfire' },
  { result: ItemType.CookedMeat, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.RawMeat, count: 1 }, { type: ItemType.Coal, count: 1 }], station: 'campfire' },
  { result: ItemType.CookedFish, rarity: Rarity.Common, count: 1, ingredients: [{ type: ItemType.RawFish, count: 1 }, { type: ItemType.Coal, count: 1 }], station: 'campfire' },
  // Potions — new alchemy-flavored consumables, brewed at the campfire
  { result: ItemType.HealthPotion, rarity: Rarity.Rare, count: 1, ingredients: [{ type: ItemType.Berries, count: 3 }, { type: ItemType.Crystal, count: 1 }], station: 'campfire' },
  { result: ItemType.SpeedPotion, rarity: Rarity.Rare, count: 1, ingredients: [{ type: ItemType.Apple, count: 2 }, { type: ItemType.Sapphire, count: 1 }], station: 'campfire' },
  { result: ItemType.StrengthPotion, rarity: Rarity.Rare, count: 1, ingredients: [{ type: ItemType.CookedMeat, count: 2 }, { type: ItemType.Ruby, count: 1 }], station: 'campfire' },
  { result: ItemType.AncientElixir, rarity: Rarity.Legendary, count: 1, ingredients: [{ type: ItemType.Crystal, count: 2 }, { type: ItemType.Ruby, count: 1 }, { type: ItemType.Sapphire, count: 1 }], station: 'campfire' },
  { result: ItemType.Saddle, rarity: Rarity.Rare, count: 1, ingredients: [{ type: ItemType.Wood, count: 10 }, { type: ItemType.IronBar, count: 5 }, { type: ItemType.RawMeat, count: 5 }], station: 'crafting_table' },
];

export const ENEMY_STATS: Record<EnemyType, {
  health: number; speed: number; damage: number; scoreValue: number;
  xpValue: number; detection: number; attackRange: number;
  loot: { type: ItemType; chance: number; rarity: Rarity }[];
}> = {
  slime: { health: 9, speed: 0.55, damage: 2, scoreValue: 10, xpValue: 5, detection: 70, attackRange: 12,
    loot: [{ type: ItemType.Coin, chance: 0.5, rarity: Rarity.Common }, { type: ItemType.Berries, chance: 0.2, rarity: Rarity.Common }] },
  skeleton: { health: 11, speed: 0.75, damage: 2, scoreValue: 25, xpValue: 12, detection: 90, attackRange: 16,
    loot: [{ type: ItemType.Coin, chance: 0.6, rarity: Rarity.Common }, { type: ItemType.Iron, chance: 0.3, rarity: Rarity.Common }] },
  zombie: { health: 13, speed: 0.4, damage: 2, scoreValue: 20, xpValue: 10, detection: 60, attackRange: 14,
    loot: [{ type: ItemType.Coin, chance: 0.5, rarity: Rarity.Common }, { type: ItemType.RawMeat, chance: 0.4, rarity: Rarity.Common }] },
  spider: { health: 9, speed: 0.9, damage: 2, scoreValue: 15, xpValue: 8, detection: 80, attackRange: 12,
    loot: [{ type: ItemType.Coin, chance: 0.4, rarity: Rarity.Common }] },
  bat: { health: 7, speed: 1.05, damage: 2, scoreValue: 12, xpValue: 6, detection: 50, attackRange: 10,
    loot: [{ type: ItemType.Coin, chance: 0.3, rarity: Rarity.Common }] },
  creeper: { health: 15, speed: 0.5, damage: 8, scoreValue: 30, xpValue: 15, detection: 70, attackRange: 10, loot: [] },
  cave_spider: { health: 8, speed: 1.0, damage: 3, scoreValue: 20, xpValue: 10, detection: 90, attackRange: 12, loot: [] },
  enderman: { health: 40, speed: 0.7, damage: 5, scoreValue: 100, xpValue: 50, detection: 120, attackRange: 16, loot: [] },
  witch: { health: 25, speed: 0.5, damage: 4, scoreValue: 60, xpValue: 30, detection: 100, attackRange: 100, loot: [] },
  drowned: { health: 14, speed: 0.45, damage: 3, scoreValue: 25, xpValue: 12, detection: 60, attackRange: 14, loot: [] },
  husk: { health: 15, speed: 0.4, damage: 3, scoreValue: 25, xpValue: 12, detection: 60, attackRange: 14, loot: [] },
  stray: { health: 12, speed: 0.75, damage: 3, scoreValue: 30, xpValue: 14, detection: 90, attackRange: 16, loot: [] },
  pillager: { health: 20, speed: 0.6, damage: 4, scoreValue: 40, xpValue: 20, detection: 80, attackRange: 80, loot: [] },
  vindicator: { health: 25, speed: 0.7, damage: 5, scoreValue: 50, xpValue: 25, detection: 80, attackRange: 14, loot: [] },
  evoker: { health: 25, speed: 0.5, damage: 4, scoreValue: 80, xpValue: 40, detection: 100, attackRange: 100, loot: [] },
  vex: { health: 10, speed: 1.2, damage: 3, scoreValue: 30, xpValue: 15, detection: 100, attackRange: 12, loot: [] },
  ravager: { health: 80, speed: 0.5, damage: 8, scoreValue: 150, xpValue: 80, detection: 100, attackRange: 18, loot: [] },
  guardian: { health: 30, speed: 0.5, damage: 4, scoreValue: 60, xpValue: 30, detection: 100, attackRange: 80, loot: [] },
  elder_guardian: { health: 150, speed: 0.3, damage: 6, scoreValue: 400, xpValue: 200, detection: 150, attackRange: 100, loot: [] },
  blaze: { health: 20, speed: 0.6, damage: 5, scoreValue: 70, xpValue: 35, detection: 100, attackRange: 100, loot: [] },
  ghast: { health: 10, speed: 0.4, damage: 6, scoreValue: 80, xpValue: 40, detection: 150, attackRange: 200, loot: [] },
  magma_cube: { health: 16, speed: 0.5, damage: 3, scoreValue: 40, xpValue: 20, detection: 70, attackRange: 12, loot: [] },
  piglin: { health: 16, speed: 0.6, damage: 4, scoreValue: 35, xpValue: 18, detection: 80, attackRange: 14, loot: [] },
  piglin_brute: { health: 50, speed: 0.6, damage: 7, scoreValue: 100, xpValue: 50, detection: 80, attackRange: 14, loot: [] },
  wither_skeleton: { health: 20, speed: 0.7, damage: 4, scoreValue: 50, xpValue: 25, detection: 90, attackRange: 16, loot: [] },
  warden: { health: 500, speed: 0.4, damage: 20, scoreValue: 2000, xpValue: 1000, detection: 200, attackRange: 20, loot: [] },
  breeze: { health: 30, speed: 0.8, damage: 4, scoreValue: 60, xpValue: 30, detection: 100, attackRange: 80, loot: [] },
  bogged: { health: 16, speed: 0.6, damage: 3, scoreValue: 30, xpValue: 15, detection: 90, attackRange: 80, loot: [] },
  silverfish: { health: 8, speed: 1.1, damage: 2, scoreValue: 15, xpValue: 7, detection: 60, attackRange: 10, loot: [] },
  endermite: { health: 8, speed: 1.1, damage: 2, scoreValue: 15, xpValue: 7, detection: 60, attackRange: 10, loot: [] },
  golem: { health: 26, speed: 0.3, damage: 4, scoreValue: 50, xpValue: 30, detection: 50, attackRange: 18,
    loot: [{ type: ItemType.Coin, chance: 0.8, rarity: Rarity.Rare }, { type: ItemType.Iron, chance: 0.6, rarity: Rarity.Common }, { type: ItemType.Crystal, chance: 0.2, rarity: Rarity.Rare }] },
  wraith: { health: 17, speed: 0.8, damage: 3, scoreValue: 40, xpValue: 25, detection: 100, attackRange: 16,
    loot: [{ type: ItemType.Coin, chance: 0.7, rarity: Rarity.Rare }, { type: ItemType.Sapphire, chance: 0.15, rarity: Rarity.Epic }] },
  phantom: { health: 22, speed: 1.2, damage: 4, scoreValue: 70, xpValue: 40, detection: 120, attackRange: 12,
    loot: [{ type: ItemType.Coin, chance: 0.9, rarity: Rarity.Epic }, { type: ItemType.Crystal, chance: 0.3, rarity: Rarity.Rare }] },
  minotaur: { health: 48, speed: 0.7, damage: 6, scoreValue: 150, xpValue: 80, detection: 100, attackRange: 16,
    loot: [{ type: ItemType.Coin, chance: 1.0, rarity: Rarity.Rare }, { type: ItemType.Ruby, chance: 0.2, rarity: Rarity.Epic }] },
  necromancer: { health: 38, speed: 0.6, damage: 5, scoreValue: 200, xpValue: 100, detection: 150, attackRange: 100,
    loot: [{ type: ItemType.Coin, chance: 1.0, rarity: Rarity.Rare }, { type: ItemType.Sapphire, chance: 0.3, rarity: Rarity.Epic }] },
  dragon_boss: { health: 150, speed: 0.6, damage: 5, scoreValue: 500, xpValue: 200, detection: 180, attackRange: 24,
    loot: [
      { type: ItemType.Coin, chance: 1.0, rarity: Rarity.Legendary },
      { type: ItemType.Crystal, chance: 0.8, rarity: Rarity.Epic },
      { type: ItemType.Ruby, chance: 0.5, rarity: Rarity.Legendary },
      { type: ItemType.CrystalSword, chance: 0.2, rarity: Rarity.Mythic },
    ] },
  frost_titan: { health: 115, speed: 0.5, damage: 6, scoreValue: 350, xpValue: 150, detection: 150, attackRange: 20,
    loot: [
      { type: ItemType.Coin, chance: 1.0, rarity: Rarity.Epic },
      { type: ItemType.Sapphire, chance: 0.6, rarity: Rarity.Epic },
      { type: ItemType.Crystal, chance: 0.4, rarity: Rarity.Rare },
      { type: ItemType.GoldBar, chance: 0.3, rarity: Rarity.Rare },
    ] },
  shadow_lord: { health: 125, speed: 0.75, damage: 6, scoreValue: 400, xpValue: 170, detection: 170, attackRange: 20,
    loot: [
      { type: ItemType.Coin, chance: 1.0, rarity: Rarity.Epic },
      { type: ItemType.Ruby, chance: 0.5, rarity: Rarity.Epic },
      { type: ItemType.Crystal, chance: 0.4, rarity: Rarity.Rare },
      { type: ItemType.SapphireAmulet, chance: 0.15, rarity: Rarity.Legendary },
    ] },
  dinosaur: { health: 130, speed: 0.55, damage: 7, scoreValue: 420, xpValue: 180, detection: 160, attackRange: 22,
    loot: [
      { type: ItemType.Coin, chance: 1.0, rarity: Rarity.Epic },
      { type: ItemType.RawMeat, chance: 0.9, rarity: Rarity.Rare },
      { type: ItemType.Ruby, chance: 0.4, rarity: Rarity.Epic },
      { type: ItemType.GoldBar, chance: 0.35, rarity: Rarity.Rare },
    ] },
  three_headed_dragon: { health: 210, speed: 0.65, damage: 8, scoreValue: 800, xpValue: 300, detection: 200, attackRange: 28,
    loot: [
      { type: ItemType.Coin, chance: 1.0, rarity: Rarity.Legendary },
      { type: ItemType.Crystal, chance: 0.9, rarity: Rarity.Epic },
      { type: ItemType.Ruby, chance: 0.6, rarity: Rarity.Legendary },
      { type: ItemType.Sapphire, chance: 0.6, rarity: Rarity.Legendary },
      { type: ItemType.CrystalSword, chance: 0.35, rarity: Rarity.Mythic },
    ] },
  goblin: { health: 10, speed: 0.7, damage: 2, scoreValue: 18, xpValue: 9, detection: 80, attackRange: 14,
    loot: [{ type: ItemType.Coin, chance: 0.6, rarity: Rarity.Common }, { type: ItemType.Wood, chance: 0.3, rarity: Rarity.Common }] },
  orc: { health: 22, speed: 0.55, damage: 5, scoreValue: 35, xpValue: 18, detection: 85, attackRange: 16,
    loot: [{ type: ItemType.Coin, chance: 0.7, rarity: Rarity.Common }, { type: ItemType.Iron, chance: 0.35, rarity: Rarity.Common }] },
  demon: { health: 45, speed: 0.65, damage: 7, scoreValue: 120, xpValue: 60, detection: 130, attackRange: 100,
    loot: [{ type: ItemType.Coin, chance: 1.0, rarity: Rarity.Rare }, { type: ItemType.Ruby, chance: 0.25, rarity: Rarity.Epic }] },
  vampire: { health: 28, speed: 0.85, damage: 5, scoreValue: 90, xpValue: 45, detection: 110, attackRange: 14,
    loot: [{ type: ItemType.Coin, chance: 0.8, rarity: Rarity.Rare }, { type: ItemType.Sapphire, chance: 0.2, rarity: Rarity.Epic }] },

};

export const DUNGEONS: Record<string, {
  name: string;
  levels: { mobs: EnemyType[]; boss: EnemyType; spawnX: number; spawnY: number }[];
}> = {
  "10,10": {
    name: 'Hang Slime',
    levels: [
      { mobs: ['slime', 'spider', 'creeper'], boss: 'golem', spawnX: 2000, spawnY: 2000 },
      { mobs: ['slime', 'spider', 'skeleton', 'cave_spider'], boss: 'necromancer', spawnX: 2500, spawnY: 2500 },
    ]
  },
  "50,20": {
    name: 'Lăng Mộ Cổ',
    levels: [
      { mobs: ['skeleton', 'wraith', 'wither_skeleton', 'stray'], boss: 'necromancer', spawnX: 3000, spawnY: 3000 },
    ]
  },

};

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first_tree', name: 'Lumberjack', description: 'Chop your first tree', unlocked: false, icon: '🪓' },
  { id: 'level5', name: 'Adventurer', description: 'Reach level 5', unlocked: false, icon: '⭐' },
  { id: 'level10', name: 'Veteran', description: 'Reach level 10', unlocked: false, icon: '🌟' },
  { id: 'craft_iron', name: 'Blacksmith', description: 'Craft an iron tool', unlocked: false, icon: '🔨' },
  { id: 'craft_gold', name: 'Goldsmith', description: 'Craft a gold tool', unlocked: false, icon: '✨' },
  { id: 'boss_kill', name: 'Dragon Slayer', description: 'Defeat the Dragon Boss', unlocked: false, icon: '🐉' },
  { id: 'story_complete', name: 'Người Hùng Của Làng', description: 'Hoàn thành cốt truyện chính', unlocked: false, icon: '👑' },
  { id: 'find_ruby', name: 'Gem Hunter', description: 'Find a Ruby', unlocked: false, icon: '💎' },
  { id: 'cook_food', name: 'Chef', description: 'Cook your first meal', unlocked: false, icon: '🍖' },
  { id: 'survive_5min', name: 'Survivor', description: 'Survive for 5 minutes', unlocked: false, icon: '⏱️' },
  { id: 'score_1000', name: 'High Scorer', description: 'Reach 1000 score', unlocked: false, icon: '🏆' },
  { id: 'full_iron', name: 'Iron Clad', description: 'Equip full iron gear', unlocked: false, icon: '🛡️' },
  { id: 'brew_potion', name: 'Nhà Giả Kim', description: 'Pha chế vật phẩm hồi phục hoặc tăng sức', unlocked: false, icon: '🧪' },
  { id: 'boss_kill2', name: 'Chinh Phục Bóng Tối', description: 'Đánh bại Titan Băng hoặc Chúa Tể Bóng Tối', unlocked: false, icon: '❄️' },
  { id: 'boss_kill3', name: 'Thợ Săn Cổ Đại', description: 'Đánh bại Khủng Long hoặc Rồng Ba Đầu', unlocked: false, icon: '🦖' },
  { id: 'legend_complete', name: 'Huyền Thoại Bất Tử', description: 'Hoàn thành toàn bộ cốt truyện mở rộng', unlocked: false, icon: '👑' },
  { id: 'daily_streak3', name: 'Chăm Chỉ', description: 'Điểm danh 3 ngày liên tiếp', unlocked: false, icon: '📅' },
  { id: 'daily_streak7', name: 'Cần Cù', description: 'Điểm danh đủ 7 ngày liên tiếp', unlocked: false, icon: '🗓️' },
  { id: 'bestiary_half', name: 'Nhà Thám Hiểm', description: 'Khám phá 10 loại sinh vật', unlocked: false, icon: '📖' },
  { id: 'bestiary_full', name: 'Nhà Sinh Vật Học', description: 'Khám phá tất cả sinh vật trong game', unlocked: false, icon: '🔬' },
  { id: 'first_pet', name: 'Bạn Đồng Hành', description: 'Nhận được thú cưng đầu tiên', unlocked: false, icon: '🐾' },
  { id: 'pet_level5', name: 'Tri Kỷ', description: 'Nuôi thú cưng đạt cấp 5', unlocked: false, icon: '💞' },
  { id: 'pet_evolved', name: 'Tiến Hóa Hoàn Mỹ', description: 'Thú cưng tiến hóa ở cấp 10', unlocked: false, icon: '🌟' },
  { id: 'pet_bond', name: 'Người Bạn Thân Thiết', description: 'Cho thú cưng ăn 10 lần', unlocked: false, icon: '🍖' },
  { id: 'build_city', name: 'Kiến Trúc Sư', description: 'Nâng cấp nhà lên Thành Phố', unlocked: false, icon: '🏙️' },
];

// ─── Bestiary (creature collection) ───
export const ENEMY_INFO: Record<EnemyType, { name: string; icon: string }> = {
  slime: { name: 'Slime', icon: '🟢' },
  skeleton: { name: 'Bộ Xương', icon: '💀' },
  zombie: { name: 'Zombie', icon: '🧟' },
  spider: { name: 'Nhện', icon: '🕷️' },
  bat: { name: 'Dơi', icon: '🦇' },
  golem: { name: 'Golem Đá', icon: '🗿' },
  wraith: { name: 'Bóng Ma', icon: '👻' },
  phantom: { name: 'U Hồn', icon: '🌫️' },
  minotaur: { name: 'Minotaur', icon: '🐂' },
  necromancer: { name: 'Pháp Sư Hắc Ám', icon: '🧙' },
  dragon_boss: { name: 'Rồng Boss', icon: '🐉' },
  frost_titan: { name: 'Titan Băng', icon: '❄️' },
  shadow_lord: { name: 'Chúa Tể Bóng Tối', icon: '🌑' },
  dinosaur: { name: 'Khủng Long', icon: '🦖' },
  three_headed_dragon: { name: 'Rồng Ba Đầu', icon: '🐲' },
  creeper: { name: 'Creeper', icon: '🟩' },
  cave_spider: { name: 'Nhện Hang', icon: '🕸️' },
  enderman: { name: 'Enderman', icon: '⬛' },
  witch: { name: 'Phù Thủy', icon: '🧙‍♀️' },
  drowned: { name: 'Xác Chết Đuối', icon: '🌊' },
  husk: { name: 'Zombie Sa Mạc', icon: '🏜️' },
  stray: { name: 'Xạ Thủ Băng', icon: '🏹' },
  pillager: { name: 'Kẻ Cướp Bóc', icon: '🏹' },
  vindicator: { name: 'Kẻ Báo Thù', icon: '🪓' },
  evoker: { name: 'Triệu Hồi Sư', icon: '🔮' },
  vex: { name: 'Linh Hồn Quấy Rối', icon: '🌀' },
  ravager: { name: 'Quái Thú Cày Xéo', icon: '🐗' },
  guardian: { name: 'Vệ Thần', icon: '🐡' },
  elder_guardian: { name: 'Đại Vệ Thần', icon: '🐡' },
  blaze: { name: 'Quái Lửa', icon: '🔥' },
  ghast: { name: 'Hồn Ma Bay', icon: '☁️' },
  magma_cube: { name: 'Khối Dung Nham', icon: '🟧' },
  piglin: { name: 'Piglin', icon: '🐷' },
  piglin_brute: { name: 'Piglin Hung Bạo', icon: '🐷' },
  wither_skeleton: { name: 'Bộ Xương Wither', icon: '☠️' },
  warden: { name: 'Warden', icon: '👁️' },
  breeze: { name: 'Linh Hồn Gió', icon: '🌪️' },
  bogged: { name: 'Xương Đầm Lầy', icon: '🎯' },
  silverfish: { name: 'Cá Bạc', icon: '🐛' },
  endermite: { name: 'Endermite', icon: '🐛' },
  goblin: { name: 'Yêu Tinh', icon: '👺' },
  orc: { name: 'Quỷ Da Xanh', icon: '👹' },
  demon: { name: 'Quỷ', icon: '😈' },
  vampire: { name: 'Ma Cà Rồng', icon: '🧛' },
};

export const ANIMAL_INFO: Record<AnimalType, { name: string; icon: string }> = {
  rabbit: { name: 'Thỏ', icon: '🐇' },
  chicken: { name: 'Gà', icon: '🐔' },
  deer: { name: 'Hươu', icon: '🦌' },
  sheep: { name: 'Cừu', icon: '🐑' },
  boar: { name: 'Lợn Rừng', icon: '🐗' },
  arctic_hare: { name: 'Thỏ Bắc Cực', icon: '🐰' },
  desert_lizard: { name: 'Thằn Lằn Sa Mạc', icon: '🦎' },
  fox_wild: { name: 'Cáo', icon: '🦊' },
  bear: { name: 'Gấu', icon: '🐻' },
  // Farm animals
  cow: { name: 'Bò', icon: '🐄' },
  pig: { name: 'Heo', icon: '🐖' },
  horse: { name: 'Ngựa', icon: '🐴' },
  donkey: { name: 'Lừa', icon: '🫏' },
  mule: { name: 'La', icon: '🐎' },
  llama: { name: 'Lạc Đà Không Bướu', icon: '🦙' },
  goat: { name: 'Dê', icon: '🐐' },
  // Tameable / companion animals
  wolf: { name: 'Chó Sói', icon: '🐺' },
  cat: { name: 'Mèo', icon: '🐈' },
  parrot: { name: 'Vẹt', icon: '🦜' },
  // Wild animals
  panda: { name: 'Gấu Trúc', icon: '🐼' },
  polar_bear: { name: 'Gấu Bắc Cực', icon: '🐻‍❄️' },
  fox: { name: 'Cáo', icon: '🦊' },
  turtle: { name: 'Rùa', icon: '🐢' },
  frog: { name: 'Ếch', icon: '🐸' },
  camel: { name: 'Lạc Đà', icon: '🐪' },
  bee: { name: 'Ong', icon: '🐝' },
  bat: { name: 'Dơi', icon: '🦇' },
  squid: { name: 'Mực', icon: '🐙' },
  dolphin: { name: 'Cá Heo', icon: '🐬' },
  glow_squid: { name: 'Mực Phát Sáng', icon: '🦑' },
  cod: { name: 'Cá Tuyết', icon: '🐟' },
  salmon: { name: 'Cá Hồi', icon: '🐟' },
  pufferfish: { name: 'Cá Nóc', icon: '🐡' },
  tropical_fish: { name: 'Cá Nhiệt Đới', icon: '🐠' },
  axolotl: { name: 'Kỳ Giông', icon: '🦎' },
};

// ─── Lucky Spin (free daily chest) ───
export interface LuckySpinPrize {
  icon: string; label: string; weight: number;
  coins?: number; xp?: number;
  item?: { type: ItemType; count: number; rarity: Rarity };
}

export const LUCKY_SPIN_PRIZES: LuckySpinPrize[] = [
  { icon: '🪙', label: '20 Xu', weight: 26, coins: 20, xp: 5 },
  { icon: '💰', label: '50 Xu', weight: 20, coins: 50, xp: 8 },
  { icon: '🪵', label: '15 Gỗ', weight: 15, xp: 5, item: { type: ItemType.Wood, count: 15, rarity: Rarity.Common } },
  { icon: '🪨', label: '15 Đá', weight: 15, xp: 5, item: { type: ItemType.Stone, count: 15, rarity: Rarity.Common } },
  { icon: '❤️', label: 'Bình Máu', weight: 12, xp: 8, item: { type: ItemType.HealthPotion, count: 1, rarity: Rarity.Common } },
  { icon: '⚡', label: 'Bình Tốc Độ', weight: 8, xp: 12, item: { type: ItemType.SpeedPotion, count: 1, rarity: Rarity.Rare } },
  { icon: '💎', label: '2 Pha Lê', weight: 6, xp: 15, item: { type: ItemType.Crystal, count: 2, rarity: Rarity.Rare } },
  { icon: '👑', label: 'JACKPOT: Linh Dược Cổ Đại!', weight: 2, coins: 100, xp: 30, item: { type: ItemType.AncientElixir, count: 1, rarity: Rarity.Epic } },
];

export function pickLuckyPrize(): number {
  const total = LUCKY_SPIN_PRIZES.reduce((s, p) => s + p.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < LUCKY_SPIN_PRIZES.length; i++) {
    r -= LUCKY_SPIN_PRIZES[i].weight;
    if (r <= 0) return i;
  }
  return 0;
}

// ─── Daily Login & Daily Quests (retention systems) ───
export interface DailyQuestDef {
  id: string;
  kind: 'kill' | 'wood' | 'stone' | 'ore' | 'fish' | 'craft';
  desc: string; icon: string; target: number; rewardCoins: number; rewardXp: number;
}

export const DAILY_QUEST_POOL: DailyQuestDef[] = [
  { id: 'dq_kill10', kind: 'kill', desc: 'Đánh bại 10 quái vật', icon: '⚔️', target: 10, rewardCoins: 40, rewardXp: 30 },
  { id: 'dq_kill20', kind: 'kill', desc: 'Đánh bại 20 quái vật', icon: '⚔️', target: 20, rewardCoins: 80, rewardXp: 60 },
  { id: 'dq_wood20', kind: 'wood', desc: 'Chặt 20 gỗ', icon: '🪓', target: 20, rewardCoins: 25, rewardXp: 20 },
  { id: 'dq_wood40', kind: 'wood', desc: 'Chặt 40 gỗ', icon: '🪓', target: 40, rewardCoins: 45, rewardXp: 35 },
  { id: 'dq_stone20', kind: 'stone', desc: 'Đào 20 đá', icon: '⛏️', target: 20, rewardCoins: 25, rewardXp: 20 },
  { id: 'dq_stone40', kind: 'stone', desc: 'Đào 40 đá', icon: '⛏️', target: 40, rewardCoins: 45, rewardXp: 35 },
  { id: 'dq_ore10', kind: 'ore', desc: 'Khai thác 10 quặng quý (sắt/vàng/than/pha lê...)', icon: '💎', target: 10, rewardCoins: 50, rewardXp: 40 },
  { id: 'dq_fish5', kind: 'fish', desc: 'Câu 5 con cá', icon: '🎣', target: 5, rewardCoins: 30, rewardXp: 25 },
  { id: 'dq_fish10', kind: 'fish', desc: 'Câu 10 con cá', icon: '🎣', target: 10, rewardCoins: 55, rewardXp: 45 },
  { id: 'dq_craft3', kind: 'craft', desc: 'Chế tạo 3 vật phẩm', icon: '🔨', target: 3, rewardCoins: 30, rewardXp: 25 },
  { id: 'dq_craft6', kind: 'craft', desc: 'Chế tạo 6 vật phẩm', icon: '🔨', target: 6, rewardCoins: 55, rewardXp: 45 },
];

export interface DailyLoginReward {
  day: number; coins: number; xp: number; label: string;
  item?: { type: ItemType; count: number; rarity: Rarity };
}

export const DAILY_LOGIN_REWARDS: DailyLoginReward[] = [
  { day: 1, coins: 30, xp: 10, label: '30 Xu' },
  { day: 2, coins: 50, xp: 15, label: '50 Xu + Bình Máu', item: { type: ItemType.HealthPotion, count: 1, rarity: Rarity.Common } },
  { day: 3, coins: 70, xp: 20, label: '70 Xu + 3 Thịt Nướng', item: { type: ItemType.CookedMeat, count: 3, rarity: Rarity.Common } },
  { day: 4, coins: 100, xp: 30, label: '100 Xu + Bình Tốc Độ', item: { type: ItemType.SpeedPotion, count: 1, rarity: Rarity.Rare } },
  { day: 5, coins: 130, xp: 40, label: '130 Xu + Bình Sức Mạnh', item: { type: ItemType.StrengthPotion, count: 1, rarity: Rarity.Rare } },
  { day: 6, coins: 160, xp: 50, label: '160 Xu + 3 Pha Lê', item: { type: ItemType.Crystal, count: 3, rarity: Rarity.Rare } },
  { day: 7, coins: 250, xp: 80, label: '250 Xu + Linh Dược Cổ Đại 🎉', item: { type: ItemType.AncientElixir, count: 1, rarity: Rarity.Epic } },
];

export function isResource(t: ItemType): boolean {
  return [ItemType.Wood, ItemType.Stone, ItemType.Iron, ItemType.Gold, ItemType.Coal, ItemType.Crystal, ItemType.Ruby, ItemType.Sapphire, ItemType.IronBar, ItemType.GoldBar, ItemType.Plank].includes(t);
}
export function isFood(t: ItemType): boolean {
  return (FOOD_HUNGER[t] ?? 0) > 0;
}
// Items that count as an actual combat weapon (as opposed to gathering tools like axes/
// pickaxes/hoes, which also occupy the 'weapon' equip slot but shouldn't be auto-equipped
// over a sword just because the player crafted one to go mining).
export function isCombatWeapon(t: ItemType): boolean {
  return [ItemType.WoodSword, ItemType.IronSword, ItemType.GoldSword, ItemType.CrystalSword, ItemType.Sword,
    ItemType.WoodBow, ItemType.Gun, ItemType.MagicWand, ItemType.Bomb].includes(t);
}

export function isEquipment(t: ItemType): boolean {
  return [ItemType.WoodSword, ItemType.IronSword, ItemType.GoldSword, ItemType.CrystalSword, ItemType.Sword,
    ItemType.WoodAxe, ItemType.IronAxe, ItemType.GoldAxe,
    ItemType.WoodPickaxe, ItemType.IronPickaxe, ItemType.GoldPickaxe,
    ItemType.WoodHoe, ItemType.IronHoe, ItemType.GoldHoe,
    ItemType.WoodHammer, ItemType.IronHammer, ItemType.GoldHammer, ItemType.WoodBow, ItemType.WoodShield,
    ItemType.LeatherHelm, ItemType.IronHelm, ItemType.GoldHelm,
    ItemType.LeatherChest, ItemType.IronChest, ItemType.GoldChest,
    ItemType.RubyRing, ItemType.SapphireAmulet, ItemType.Bomb, ItemType.Gun, ItemType.MagicWand, ItemType.FishingRod].includes(t);
}

export function isHoe(t: ItemType): boolean {
  return [ItemType.WoodHoe, ItemType.IronHoe, ItemType.GoldHoe].includes(t);
}

export const ITEM_MAX_DURABILITY: Partial<Record<ItemType, number>> = {
  [ItemType.WoodAxe]: 30, [ItemType.WoodPickaxe]: 30, [ItemType.WoodHoe]: 30, [ItemType.WoodSword]: 30, [ItemType.WoodHammer]: 30, [ItemType.WoodBow]: 30, [ItemType.WoodShield]: 30,
  [ItemType.IronAxe]: 100, [ItemType.IronPickaxe]: 100, [ItemType.IronHoe]: 100, [ItemType.IronSword]: 100, [ItemType.IronHammer]: 100, [ItemType.FishingRod]: 50,
  [ItemType.GoldAxe]: 250, [ItemType.GoldPickaxe]: 250, [ItemType.GoldHoe]: 250, [ItemType.GoldSword]: 250, [ItemType.GoldHammer]: 250,
  [ItemType.CrystalSword]: 1000, [ItemType.MagicWand]: 500, [ItemType.Gun]: 500,
  [ItemType.LeatherHelm]: 40, [ItemType.LeatherChest]: 60,
  [ItemType.IronHelm]: 150, [ItemType.IronChest]: 200,
  [ItemType.GoldHelm]: 300, [ItemType.GoldChest]: 400,
};
