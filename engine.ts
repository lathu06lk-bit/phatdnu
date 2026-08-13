import {
  TILE_SIZE, WORLD_WIDTH, WORLD_HEIGHT, PLAYER_SPEED, PLAYER_SIZE, PLAYER_HEALTH,
  ENEMY_SIZE, ATTACK_RANGE, ATTACK_COOLDOWN, ENEMY_SPAWN_INTERVAL, MAX_ENEMIES,
  SCREEN_SHAKE_DURATION, SCREEN_SHAKE_INTENSITY, TREE_REGROW_TIME,
  MAX_HUNGER, MAX_STAMINA, AUTOSAVE_INTERVAL, DAY_LENGTH, INV_COLS, INV_ROWS,
  MAX_ANIMALS, ANIMAL_SPAWN_INTERVAL, BOSS_RESPAWN_INTERVAL, MAX_ACTIVE_BOSSES,
  EAGLE_MIN_INTERVAL, EAGLE_MAX_INTERVAL,
  CLOUD_COUNT, BIRD_FLOCK_MIN_INTERVAL, BIRD_FLOCK_MAX_INTERVAL,
  FISH_JUMP_MIN_INTERVAL, FISH_JUMP_MAX_INTERVAL, WIND_GUST_MIN_INTERVAL, WIND_GUST_MAX_INTERVAL,
  GameState, Direction, TileType, Biome, Rarity, ItemType, SkillTree, WeatherType,
  WorldEventType, WORLD_EVENT_INFO, WORLD_EVENT_ORDER, BURNABLE_TREE_TYPES,
  WORLD_EVENT_GAP_MIN, WORLD_EVENT_GAP_MAX,
  PURGE_INITIAL_INTERVAL, PURGE_MIN_INTERVAL, PURGE_SHRINK_MS, PURGE_BASE_ENEMY_COUNT,
  PURGE_EXTRA_ENEMIES_PER_WAVE, PURGE_MAX_EXTRA_ENEMIES, PURGE_DIFF_STEP, PURGE_MAX_DIFF_MULT,
  DECAY_ENEMY_HEALTH_PER_DAY, DECAY_NIGHT_VISION_PER_DAY, DECAY_HUNGER_RATE_PER_DAY,
  DECAY_MAX_ENEMY_HEALTH_BONUS, DECAY_MAX_NIGHT_VISION_PENALTY, DECAY_MAX_HUNGER_RATE_BONUS,
  Player, Enemy, DroppedItem, Particle, HighScore, NPC, Achievement, EnemyType, PlayerStructure, PlayerStructureType, Projectile,
  Animal, AnimalType, GiantEagle, Pet, PetType, PET_INFO, Cloud, Bird, FishJump,
  RESOURCE_TILE_HEALTH, TILE_DROP, ENEMY_STATS, ANIMAL_STATS, ACHIEVEMENTS, CRAFT_RECIPES,
  FOOD_HUNGER, RARITY_COLORS, isFood, isEquipment, isCombatWeapon, DUNGEONS, isHoe, isPotion, ITEM_NAMES,
  STORY_NPCS, STORY_QUESTS, STORY_DIALOGUE, VILLAGERS, PHANTOM_NIGHT_LINES, TRADE_TABLES,
  DAILY_QUEST_POOL, DAILY_LOGIN_REWARDS, DailyQuestDef,
  LUCKY_SPIN_PRIZES, pickLuckyPrize, ENEMY_INFO,
  HOME_BASE_TIERS, HOME_BASE_UPGRADE_COST, HOME_BASE_DEFENSE_BONUS, HOME_BASE_RADIUS,
} from './constants';
import { WorldTile, generateWorld, isSolid, isMineable } from './world';
import { renderWorld, renderPlayer, renderEnemy, renderDroppedItem, renderParticle, renderHUD, renderMinimap, renderFullscreenMap, renderToasts, renderWeather, renderDayNight, renderNPC, renderProjectile, renderAnimal, renderGiantEagle, renderPet, renderPetBadge, renderBird, renderFishJump, renderQuestArrow, renderHomeBase, renderHouseInterior, renderButterflies, renderFireflies, renderWaypointArrow } from './renderer';
import { SFX, initAudio } from './audio';
import { isLowQuality } from './settings';

export class GameEngine {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width = 0; height = 0;

  state: GameState = GameState.Start;
  world: WorldTile[][] = [];
  worldSeed = 0;
  // Real-world timestamp this save was first created (not last played). Anchors the silent
  // environmental drift below — see daysSinceWorldCreated() and DECAY_* constants.
  worldCreatedAt = Date.now();
  player!: Player;
  enemies: Enemy[] = [];
  animals: Animal[] = [];
  particles: Particle[] = [];
  projectiles: Projectile[] = [];
  droppedItems: DroppedItem[] = [];
  npcs: NPC[] = [];
  dialogNPC: NPC | null = null;
  nearNPC: NPC | null = null;
  pet: Pet | null = null;
  structures: PlayerStructure[] = [];
  nearHomeBase = false; // updated each tick — drives the "Nhấn B để nâng cấp" prompt in the UI
  insideHouse = false;
  playerOutsideX = 0;
  playerOutsideY = 0;
  achievements: Achievement[] = JSON.parse(JSON.stringify(ACHIEVEMENTS));
  dungeonLevel = 0;
  turretCooldown = 0;
  petAttackCooldown = 0;

  camera = { x: 0, y: 0 };
  screenShake = { timer: 0, intensity: 0 };
  time = 0; lastTime = 0; enemySpawnTimer = 0; gameTime = 0;
  // ─── Gather combo (game feel only) ───
  // Chopping/mining resources back-to-back builds a short-lived streak that
  // scales the particle burst and pops a "x5!" style callout at milestones.
  // Purely cosmetic feedback — no reward or difficulty change — it just makes
  // repeated hits feel punchier, the way a good action game's hit-stop does.
  gatherCombo = 0;
  gatherComboTimer = 0;
  wobblingTiles: { x: number; y: number }[] = [];
  animalSpawnTimer = 3000;
  nextBossSpawnTime = BOSS_RESPAWN_INTERVAL;
  eagle: GiantEagle | null = null;
  eagleTimer = EAGLE_MIN_INTERVAL + Math.random() * (EAGLE_MAX_INTERVAL - EAGLE_MIN_INTERVAL);
  // Ambient atmosphere: drifting cloud shadows, small bird flocks, fish leaping in lakes, occasional wind gusts
  clouds: Cloud[] = [];
  birds: Bird[] = [];
  butterflies: { x: number; y: number; vx: number; vy: number; color: string; phase: number; life: number }[] = [];
  fireflies: { x: number; y: number; vx: number; vy: number; brightness: number; phase: number }[] = [];
  ambientCheckTimer = 2000;
  bossMusicTimer = 1000;
  birdFlockTimer = BIRD_FLOCK_MIN_INTERVAL + Math.random() * (BIRD_FLOCK_MAX_INTERVAL - BIRD_FLOCK_MIN_INTERVAL);
  fishJumps: FishJump[] = [];
  fishJumpTimer = FISH_JUMP_MIN_INTERVAL + Math.random() * (FISH_JUMP_MAX_INTERVAL - FISH_JUMP_MIN_INTERVAL);
  windGust = 0; // current wind sway strength, 0..1
  windDuration = 0; // ms remaining in the current gust
  windTimer = WIND_GUST_MIN_INTERVAL + Math.random() * (WIND_GUST_MAX_INTERVAL - WIND_GUST_MIN_INTERVAL);
  dayTime = 0;
  weather: WeatherType = WeatherType.Clear;
  weatherTimer = 20000;

  // ─── Random World Events (Meteor Rơi / Rừng Cháy / Mưa Vàng / Zombie Horde / Blood Moon / Động Đất) ───
  // Kept deliberately rare — long quiet stretches of normal gameplay between events, rather
  // than something that's always active. See WORLD_EVENT_GAP_MIN/MAX below.
  worldEvent: WorldEventType | null = null;
  worldEventTimer = 0;       // ms remaining in the current event
  worldEventDuration = 0;    // total ms the current event lasts (for HUD progress bar)
  worldEventSpawnTimer = 0;  // generic cadence timer used by whichever event is active
  nextWorldEventTime = WORLD_EVENT_GAP_MIN + Math.random() * (WORLD_EVENT_GAP_MAX - WORLD_EVENT_GAP_MIN); // gameTime at which the next event may start
  lastWorldEvent: WorldEventType | null = null;
  meteors: { x: number; y: number; timer: number; total: number }[] = [];
  burningTiles: { tx: number; ty: number; timer: number }[] = [];
  quakeRocks: { x: number; y: number; timer: number; total: number }[] = [];
  quakeRumbleTimer = 0; // periodic little rumble/shake pulses through the earthquake

  // ─── Merchant NPC (Travelling Merchant) ───
  merchant: { active: boolean; timer: number; npc: NPC } | null = null;
  merchantSpawnTimer = 120000; // spawn every 2 mins

  // ─── "Sự Thanh Trừng" dread countdown — always-on, separate from the world-event
  // system above. See PURGE_* constants for tuning. ───
  purgeTimer = PURGE_INITIAL_INTERVAL; // ms remaining until the next purge wave
  purgeInterval = PURGE_INITIAL_INTERVAL; // current full countdown length (shrinks each cycle)
  purgeWaveNumber = 0; // how many purge waves have fired this run

  autosaveTimer = AUTOSAVE_INTERVAL;
  bossSpawned = false;
  achievementQueue: Achievement[] = [];
  showAchievementTimer = 0;
  toasts: { text: string; timer: number; color: string }[] = [];
  currentAchievement: Achievement | null = null;

  // ─── Daily login & daily quests (retention systems) ───
  showDaily = false;
  dailyStreak = 1;
  dailyLoginClaimedToday = false;
  dailyLastClaimDate: string | null = null;
  dailyQuestDate = '';
  dailyQuests: { id: string; progress: number; claimed: boolean; bonus?: number }[] = [];
  dailyBonusClaimed = false;
  dailyComebackDays = 0;

  // ─── Near-Miss Effect (retention hook on death) ───
  // Set right before a game-over if a boss was almost dead when the player
  // fell — the GameOverScreen reads this to say "so close!" instead of just
  // "you lost", which pulls players into an immediate rematch.
  lastNearMiss: { type: EnemyType; name: string; icon: string; pct: number } | null = null;
  dailySpinDate = '';
  dailySpinUsed = false;

  // ─── Bestiary (creature collection) ───
  showBestiary = false;
  bestiary: Record<string, number> = {};
  showPet = false;
  showShop = false;
  shopNPC: NPC | null = null;

  // ─── World persistence: tracks which tiles have been mined/planted/regrown so
  // reloading the page doesn't reset chopped trees, farms, or opened chests back
  // to their freshly-generated state. Keyed as (y * WORLD_WIDTH + x).
  dirtyTiles: Set<number> = new Set();
  markDirty(ty: number, tx: number) {
    if (ty >= 0 && ty < WORLD_HEIGHT && tx >= 0 && tx < WORLD_WIDTH) this.dirtyTiles.add(ty * WORLD_WIDTH + tx);
  }

  addToast(text: string, color: string = '#fff') {
    this.toasts.push({ text, timer: 3000, color });
  }

  keys: Set<string> = new Set();
  touchDir = { x: 0, y: 0 }; touchAttack = false; isTouching = false;
  pointerWorld = { x: 0, y: 0 }; hasPointer = false;
  // Raw pointer samples waiting to be let through — see flushPointerQueue()/hungerInputLatencyMs().
  pointerQueue: { x: number; y: number; t: number }[] = [];
  userZoom: number | null = null;
  // ─── Hunger degradation (see updateHungerDegradation()) ───
  // 0 = fine, 1 = fully starving-blurry. Smoothed, not a hard cutoff, and driven purely by
  // player.hunger — never touches health directly. Feeds render()'s post-process pass
  // (pixelation + vignette) and the pointer-latency buffer below. Snaps back to 0 as soon
  // as hunger climbs back up (i.e. the moment the player eats), nothing else resets it.
  hungerDegradation = 0;
  blurCanvas: HTMLCanvasElement | null = null;
  blurCtx: CanvasRenderingContext2D | null = null;
  // ─── Delayed sound echo ("ghost recording") ───
  // Every footstep/tree-chop/chest-open gets logged with a scheduled replay time (see
  // recordSoundMemory()). ~10-15 real-world minutes later, flushSoundMemory() (called every
  // update tick) quietly plays that exact sound back at a fraction of its original volume —
  // and the actual playback lands exactly 1 second after its scheduled moment, a fixed beat
  // on top of the fuzzy long delay. No UI, no log, no persistence across sessions.
  soundMemory: { kind: 'footstep' | 'chop' | 'chest'; playAt: number }[] = [];
  footstepEchoTimer = 0;
  // Dodge/roll: instant-feedback burst move + brief invincibility
  touchDodge = false;
  isDodging = false; dodgeTimer = 0; dodgeCooldown = 0; dodgeCooldownMax = 900;
  dodgeDirX = 0; dodgeDirY = 0;
  // Jump: pure instant-feedback hop (sound + squash/stretch + landing dust), free to spam
  touchJump = false;
  isJumping = false; jumpTimer = 0; jumpMax = 380; jumpCooldown = 0; jumpCooldownMax = 120;
  jumpOffset = 0;

  highScores: HighScore[] = [];
  animFrameId = 0; zoom = 3;
  damageNumbers: { x: number; y: number; text: string; life: number; color: string }[] = [];

  showInventory = false;
  showMap = false;
  showFullscreenMap = false;
  waypoint: { x: number; y: number } | null = null;
  showSkills = false;
  showCrafting = false;
  showUpgrade = false;
  showSpin = false;
  craftingStation: 'none' | 'crafting_table' | 'furnace' | 'campfire' = 'none';

  isAnyPanelOpen(): boolean {
    return this.showInventory || 
           this.showMap || 
           this.showFullscreenMap ||
           this.showSkills || 
           this.showCrafting || 
           this.showUpgrade || 
           this.showSpin || 
           this.showDaily || 
           this.showBestiary || 
           this.showPet || 
           !!this.dialogNPC;
  }

  onStateChange?: (state: GameState, score?: number) => void;
  onUIUpdate?: () => void;
  
  toggleMap() {
    this.showMap = !this.showMap;
    this.onUIUpdate?.();
  }
  
  toggleFullscreenMap() {
    this.showFullscreenMap = !this.showFullscreenMap;
    this.onUIUpdate?.();
  }

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.ctx.imageSmoothingEnabled = false;
    this.loadHighScores();
    this.resize();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.width = rect.width * dpr; this.height = rect.height * dpr;
    this.canvas.width = this.width; this.canvas.height = this.height;
    this.ctx.imageSmoothingEnabled = false;
    this.zoom = this.userZoom ?? this.baseZoom();
  }

  // ─── Desktop mouse controls ───
  screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const localX = (clientX - rect.left) * dpr, localY = (clientY - rect.top) * dpr;
    return { x: this.camera.x + localX / (this.zoom * dpr), y: this.camera.y + localY / (this.zoom * dpr) };
  }

  handlePointerMove = (clientX: number, clientY: number) => {
    this.hasPointer = true;
    const w = this.screenToWorld(clientX, clientY);
    // Queued rather than applied immediately — flushPointerQueue() (called every update tick)
    // releases samples after hungerInputLatencyMs() has elapsed, which is how the "sluggish
    // mouse" starving effect is actually implemented (not faked with CSS/timeouts).
    this.pointerQueue.push({ x: w.x, y: w.y, t: performance.now() });
    if (this.pointerQueue.length > 300) this.pointerQueue.splice(0, this.pointerQueue.length - 300);
  };

  handlePointerLeave = () => { this.hasPointer = false; };

  handleMapClick(clientX: number, clientY: number): boolean {
    if (!this.showFullscreenMap) return false;
    
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const canvasX = (clientX - rect.left) * (this.canvas.width / rect.width) / dpr;
    const canvasY = (clientY - rect.top) * (this.canvas.height / rect.height) / dpr;
    
    const cw = this.width / dpr;
    const ch = this.height / dpr;
    
    // Toggle Minimap Button Click Detection
    const padding = 50;
    const btnX = cw - padding - 160;
    const btnY = padding / 2 - 25;
    const btnW = 160;
    const btnH = 30;
    
    if (canvasX >= btnX && canvasX <= btnX + btnW && canvasY >= btnY && canvasY <= btnY + btnH) {
        this.showMap = !this.showMap;
        this.onUIUpdate?.();
        return true;
    }
    
    const mw = cw - padding * 2;
    const mh = ch - padding * 2;
    const mx = padding;
    const my = padding;
    
    if (canvasX >= mx && canvasX <= mx + mw && canvasY >= my && canvasY <= my + mh) {
      const tileX = Math.floor((canvasX - mx) / (mw / WORLD_WIDTH));
      const tileY = Math.floor((canvasY - my) / (mh / WORLD_HEIGHT));
      
      const tx = Math.max(0, Math.min(WORLD_WIDTH - 1, tileX));
      const ty = Math.max(0, Math.min(WORLD_HEIGHT - 1, tileY));
      
      const worldX = tx * TILE_SIZE + TILE_SIZE / 2;
      const worldY = ty * TILE_SIZE + TILE_SIZE / 2;
      
      this.waypoint = { x: worldX, y: worldY };
      this.addToast('📍 Đã đánh dấu điểm trên bản đồ!', '#ffd700');
      SFX.equip();
      this.onUIUpdate?.();
      return true;
    }
    return false;
  }

  attackTowardsPointer(clientX: number, clientY: number) {
    if (!this.player) return;
    if (this.showFullscreenMap) {
      this.handleMapClick(clientX, clientY);
      return;
    }
    if (this.isAnyPanelOpen()) return;
    const w = this.screenToWorld(clientX, clientY);

    // Allow directly clicking/tapping on an NPC to talk to them
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    for (const npc of this.npcs) {
      const nx = npc.x + TILE_SIZE / 2;
      const ny = npc.y + TILE_SIZE / 2;
      if (Math.hypot(w.x - nx, w.y - ny) < 24) {
        const dPlayer = Math.hypot(nx - px, ny - py);
        if (dPlayer <= 85) {
          this.talkToNPC(npc);
          return;
        } else {
          this.addToast(`💬 Hãy lại gần ${npc.name} để nói chuyện!`, '#5aac4f');
          return;
        }
      }
    }

    const cx = this.player.x + this.player.w / 2, cy = this.player.y + this.player.h / 2;
    const dx = w.x - cx, dy = w.y - cy;
    this.attack(dx, dy);
  }

  handleWheelZoom(deltaY: number) {
    const base = this.baseZoom();
    const current = this.userZoom ?? base;
    const next = Math.max(base * 0.6, Math.min(base * 2.2, current - deltaY * 0.0025 * base));
    this.userZoom = next;
    this.zoom = next;
  }

  baseZoom(): number {
    const rect = this.canvas.getBoundingClientRect();
    const minSide = Math.min(rect.width, rect.height);
    // Phones: unchanged (2.5) — keeps things consistent with the camera pixel-snapping fix.
    if (minSide < 500) return 2.5;
    // Small laptop windows / tablets in landscape.
    if (minSide < 800) return 3;
    // Typical laptop/desktop monitor.
    if (minSide < 1200) return 3.5;
    // Large desktop monitors / high-res displays — bigger, crisper pixel art.
    return 4;
  }

  toggleFullscreen() {
    const el = this.canvas.parentElement || this.canvas;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => { /* ignored — some browsers block without a direct user gesture */ });
    } else {
      document.exitFullscreen?.().catch(() => { /* */ });
    }
  }

  loadHighScores() {
    try { const d = localStorage.getItem('phatcraft_scores'); if (d) this.highScores = JSON.parse(d); } catch { this.highScores = []; }
  }

  saveHighScore(score: number) {
    this.highScores.push({ score, date: new Date().toLocaleDateString(), level: this.player?.level ?? 1 });
    this.highScores.sort((a, b) => b.score - a.score);
    this.highScores = this.highScores.slice(0, 10);
    try { localStorage.setItem('phatcraft_scores', JSON.stringify(this.highScores)); } catch { /* */ }
  }

  // Compact array form: [tileIndex, type, health, maxHealth, regrowTimer, regrowType, cropGrowth]
  // Only tiles touched since world generation are stored — keeps the save small.
  serializeWorldDiff(): number[][] {
    const out: number[][] = [];
    for (const idx of this.dirtyTiles) {
      const y = Math.floor(idx / WORLD_WIDTH), x = idx % WORLD_WIDTH;
      const t = this.world[y]?.[x];
      if (!t) continue;
      out.push([idx, t.type as unknown as number, t.health, t.maxHealth, t.regrowTimer,
        t.regrowType === null ? -1 : (t.regrowType as unknown as number), t.cropGrowth]);
    }
    return out;
  }

  applyWorldDiff(diff: number[][] | undefined) {
    this.dirtyTiles.clear();
    if (!diff) return;
    for (const row of diff) {
      const [idx, type, health, maxHealth, regrowTimer, regrowType, cropGrowth] = row;
      const y = Math.floor(idx / WORLD_WIDTH), x = idx % WORLD_WIDTH;
      const t = this.world[y]?.[x];
      if (!t) continue;
      this.world[y][x] = { ...t, type: type as unknown as TileType, health, maxHealth,
        regrowTimer, regrowType: regrowType === -1 ? null : (regrowType as unknown as TileType), cropGrowth };
      this.dirtyTiles.add(idx);
    }
  }

  autoSave(slot: number = 0, allowDrift: boolean = false) {
    if (!this.player || this.state !== GameState.Playing) return;
    try {
      const data = {
        version: 1,
        player: this.player,
        gameTime: this.gameTime, dayTime: this.dayTime,
        worldSeed: this.worldSeed,
        worldCreatedAt: this.worldCreatedAt,
        worldDiff: this.serializeWorldDiff(),
        structures: this.structures,
        achievements: this.achievements,
        bestiary: this.bestiary,
        savedAt: Date.now(),
      };
      if (allowDrift) this.applySaveDrift(data);
      localStorage.setItem(`phatcraft_save_${slot}`, JSON.stringify(data));
    } catch { /* */ }
  }

  // ─── Silent save-drift ───
  // Called only when the player actually closes/backgrounds the game (see the
  // visibilitychange/beforeunload handlers in useGame.ts), never on the routine
  // periodic/quest-turn-in autosaves — so it fires at most a few times per real play
  // session, the way an unnoticed "while you were away" change should. Mutates the
  // save payload only (never the live in-memory state), so nothing changes mid-session;
  // the drift is only visible the next time this save is loaded. No UI, no setting,
  // no toast — it never announces itself.
  applySaveDrift(data: any) {
    try {
      const player = data.player;
      if (!player) return;
      const DRIFT_MIN_INTERVAL_MS = 5 * 60 * 1000; // at most once per 5 real-world minutes
      const now = Date.now();
      if (now - (player.lastDriftAt || 0) < DRIFT_MIN_INTERVAL_MS) return;
      player.lastDriftAt = now;

      // A) Storage drift — swap ~5% of inventory slots with each other, and shave
      // 1-3 units off a handful of stackable resource slots ("hao hụt tự nhiên").
      const inv = player.inventory as ({ type: any; count: number; rarity: any } | null)[] | undefined;
      if (inv && inv.length) {
        const filled = inv.map((_, i) => i).filter(i => inv[i]);
        if (filled.length >= 2) {
          const swaps = Math.max(1, Math.round(filled.length * 0.05));
          for (let s = 0; s < swaps; s++) {
            const a = filled[Math.floor(Math.random() * filled.length)];
            const b = filled[Math.floor(Math.random() * filled.length)];
            if (a !== b) { const tmp = inv[a]; inv[a] = inv[b]; inv[b] = tmp; }
          }
        }
        const stackable = filled.filter(i => (inv[i]?.count ?? 0) > 1);
        if (stackable.length) {
          const decays = Math.max(1, Math.round(stackable.length * 0.05));
          for (let d = 0; d < decays; d++) {
            const idx = stackable[Math.floor(Math.random() * stackable.length)];
            const item = inv[idx];
            if (item) {
              item.count = Math.max(0, item.count - (1 + Math.floor(Math.random() * 3)));
              if (item.count <= 0) inv[idx] = null;
            }
          }
        }
      }

      // B) Structure shifting — nudge 2-3 walls/campfires one tile over, as if the
      // base had quietly "settled" overnight.
      const structs = data.structures as PlayerStructure[] | undefined;
      if (structs && structs.length) {
        const movable = structs.map((_, i) => i).filter(i => structs[i].type === 'wall' || structs[i].type === 'campfire');
        if (movable.length) {
          const count = Math.min(movable.length, 2 + Math.floor(Math.random() * 2));
          const chosen = [...movable].sort(() => Math.random() - 0.5).slice(0, count);
          for (const idx of chosen) {
            const axis: 'x' | 'y' = Math.random() < 0.5 ? 'x' : 'y';
            structs[idx][axis] += (Math.random() < 0.5 ? -1 : 1) * TILE_SIZE;
          }
        }
      }

      // C) NPC "memory" alteration — nudge the world's remembered age back a little
      // (daysSinceWorldCreated() quietly drives enemy/night/hunger decay elsewhere), and
      // queue a one-shot phantom line for a random villager referencing a night attack
      // that never happened this playthrough.
      if (typeof data.worldCreatedAt === 'number' && Math.random() < 0.5) {
        data.worldCreatedAt -= (1 + Math.floor(Math.random() * 3)) * 86400000;
      }
      if (!player.phantomMemory && Math.random() < 0.35 && VILLAGERS.length) {
        const npc = VILLAGERS[Math.floor(Math.random() * VILLAGERS.length)];
        const line = PHANTOM_NIGHT_LINES[Math.floor(Math.random() * PHANTOM_NIGHT_LINES.length)];
        player.phantomMemory = { npcId: npc.id, line };
      }
    } catch { /* drift must never break a save */ }
  }

  hasSave(slot: number = 0): boolean {
    try { return !!localStorage.getItem(`phatcraft_save_${slot}`); } catch { return false; }
  }

  clearSave(slot: number = 0) {
    try { localStorage.removeItem(`phatcraft_save_${slot}`); } catch { /* */ }
  }

  loadSave(slot: number = 0): boolean {
    try {
      const d = localStorage.getItem(`phatcraft_save_${slot}`);
      if (!d) return false;
      const data = JSON.parse(d);
      if (!data || !data.player) return false;

      initAudio();
      const gen = generateWorld(data.worldSeed);
      this.world = gen.tiles; this.worldSeed = gen.seed;
      this.worldCreatedAt = data.worldCreatedAt ?? Date.now();
      this.applyWorldDiff(data.worldDiff);
      this.player = { ...this.createPlayer(), ...data.player };
      if (!this.player.skills) {
        this.player.skills = { [SkillTree.Mining]: 0, [SkillTree.Combat]: 0, [SkillTree.Farming]: 0, [SkillTree.Crafting]: 0 };
      }
      if (this.player.hasPet && this.player.petType && !this.player.petName) {
        this.player.petName = PET_INFO[this.player.petType].name;
      }
      this.enemies = []; this.animals = []; this.particles = []; this.projectiles = []; this.droppedItems = [];
      this.damageNumbers = []; this.structures = Array.isArray(data.structures) ? data.structures : [];
      this.soundMemory = []; this.footstepEchoTimer = 0;
      this.dialogNPC = null; this.nearNPC = null;
      this.pet = (this.player.hasPet && this.player.petType)
        ? this.makePet(this.player.petType, this.player.x - 12, this.player.y + 4)
        : null;
      this.spawnStoryNPCs();
      this.screenShake = { timer: 0, intensity: 0 };
      this.enemySpawnTimer = 2500; this.animalSpawnTimer = 3000;
      this.nextBossSpawnTime = BOSS_RESPAWN_INTERVAL; this.eagle = null;
      this.eagleTimer = EAGLE_MIN_INTERVAL + Math.random() * (EAGLE_MAX_INTERVAL - EAGLE_MIN_INTERVAL);
      this.gameTime = data.gameTime ?? 0;
      this.dayTime = data.dayTime ?? DAY_LENGTH * 0.25;
      this.weather = WeatherType.Clear; this.weatherTimer = 20000;
      this.worldEvent = null; this.worldEventTimer = 0; this.worldEventSpawnTimer = 0;
      this.nextWorldEventTime = this.gameTime + WORLD_EVENT_GAP_MIN + Math.random() * (WORLD_EVENT_GAP_MAX - WORLD_EVENT_GAP_MIN);
      this.lastWorldEvent = null; this.meteors = []; this.burningTiles = [];
      this.quakeRocks = []; this.quakeRumbleTimer = 0;
      this.purgeTimer = PURGE_INITIAL_INTERVAL; this.purgeInterval = PURGE_INITIAL_INTERVAL; this.purgeWaveNumber = 0;
      this.birds = []; this.fishJumps = []; this.windGust = 0; this.windDuration = 0;
      this.birdFlockTimer = BIRD_FLOCK_MIN_INTERVAL + Math.random() * (BIRD_FLOCK_MAX_INTERVAL - BIRD_FLOCK_MIN_INTERVAL);
      this.fishJumpTimer = FISH_JUMP_MIN_INTERVAL + Math.random() * (FISH_JUMP_MAX_INTERVAL - FISH_JUMP_MIN_INTERVAL);
      this.windTimer = WIND_GUST_MIN_INTERVAL + Math.random() * (WIND_GUST_MAX_INTERVAL - WIND_GUST_MIN_INTERVAL);
      this.spawnClouds(this.player.x, this.player.y);
      this.bossSpawned = false;
      this.showInventory = false; this.showMap = false; this.showSkills = false; this.showCrafting = false; this.showUpgrade = false; this.showSpin = false;
      this.achievements = data.achievements ?? JSON.parse(JSON.stringify(ACHIEVEMENTS));
      this.bestiary = data.bestiary ?? {};
      this.achievementQueue = []; this.currentAchievement = null; this.showAchievementTimer = 0;
      this.state = GameState.Playing; this.keys.clear();
      this.refreshDailyData();
      this.onStateChange?.(this.state);
      return true;
    } catch { return false; }
  }

  todayStr(): string {
    return new Date().toISOString().slice(0, 10);
  }

  // Daily quests/spin/login reset at UTC midnight (same clock todayStr() uses).
  // Exposed so the UI can show a live "time left" countdown — the classic
  // FOMO nudge that keeps players coming back before rewards reset.
  msUntilDailyReset(): number {
    const now = new Date();
    const nextMidnightUTC = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
    return Math.max(0, nextMidnightUTC - now.getTime());
  }

  // Loads daily login/quest data from storage and figures out whether a new
  // day has started — regenerating quests and computing the pending streak
  // without auto-claiming, so the player gets the satisfaction of tapping CLAIM.
  refreshDailyData() {
    const today = this.todayStr();
    let stored: { lastClaimDate: string | null; streak: number; questDate: string;
      quests: { id: string; progress: number; claimed: boolean; bonus?: number }[]; bonusClaimed: boolean;
      spinDate?: string; spinUsed?: boolean } | null = null;
    try {
      const raw = localStorage.getItem('phatcraft_daily');
      if (raw) stored = JSON.parse(raw);
    } catch { stored = null; }

    const lastClaimDate = stored?.lastClaimDate ?? null;
    const prevStreak = stored?.streak ?? 0;
    if (lastClaimDate === today) {
      this.dailyLoginClaimedToday = true;
      this.dailyStreak = prevStreak || 1;
      this.dailyComebackDays = 0;
    } else {
      this.dailyLoginClaimedToday = false;
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      if (lastClaimDate === yesterday || !lastClaimDate) {
        this.dailyStreak = lastClaimDate ? prevStreak + 1 : 1;
        this.dailyComebackDays = 0;
      } else {
        // Streak broken by a real gap — welcome the player back with a bonus
        // that scales with how long they were away, instead of just resetting.
        this.dailyStreak = 1;
        const gapDays = Math.max(1, Math.round((Date.parse(today) - Date.parse(lastClaimDate)) / 86400000));
        this.dailyComebackDays = Math.min(14, gapDays);
      }
    }
    this.dailyLastClaimDate = lastClaimDate;

    if (stored?.questDate === today && stored.quests?.length) {
      this.dailyQuestDate = today;
      this.dailyQuests = stored.quests;
      this.dailyBonusClaimed = stored.bonusClaimed ?? false;
    } else {
      // New day: roll 3 fresh quests from the pool.
      const pool = [...DAILY_QUEST_POOL];
      const picked: DailyQuestDef[] = [];
      while (picked.length < 3 && pool.length) {
        const i = Math.floor(Math.random() * pool.length);
        picked.push(pool.splice(i, 1)[0]);
      }
      this.dailyQuestDate = today;
      // Endowed Progress Effect: never hand the player an empty 0/N bar. A
      // free head start (~20% of the target, like a loyalty card that
      // already has a couple of stamps punched) makes the goal feel closer
      // and measurably increases follow-through vs. starting from zero.
      this.dailyQuests = picked.map(q => {
        const bonus = Math.max(1, Math.round(q.target * 0.2));
        return { id: q.id, progress: bonus, claimed: false, bonus };
      });
      this.dailyBonusClaimed = false;
      if (this.player) this.addToast('🎁 Quà khởi động: nhiệm vụ hôm nay đã có sẵn tiến độ!', '#ffcc33');
    }

    if (stored?.spinDate === today) {
      this.dailySpinDate = today;
      this.dailySpinUsed = stored.spinUsed ?? false;
    } else {
      this.dailySpinDate = today;
      this.dailySpinUsed = false;
    }
    this.saveDailyData();
  }

  saveDailyData() {
    try {
      localStorage.setItem('phatcraft_daily', JSON.stringify({
        lastClaimDate: this.dailyLastClaimDate,
        streak: this.dailyStreak,
        questDate: this.dailyQuestDate,
        quests: this.dailyQuests,
        bonusClaimed: this.dailyBonusClaimed,
        spinDate: this.dailySpinDate,
        spinUsed: this.dailySpinUsed,
      }));
    } catch { /* */ }
  }

  hasDailyReward(): boolean {
    if (!this.dailyLoginClaimedToday || !this.dailySpinUsed) return true;
    return this.dailyQuests.some(dq => {
      const def = DAILY_QUEST_POOL.find(d => d.id === dq.id);
      return def && !dq.claimed && dq.progress >= def.target;
    });
  }

  claimDailyLogin() {
    if (this.dailyLoginClaimedToday || !this.player) return;
    const day = ((this.dailyStreak - 1) % 7) + 1;
    const reward = DAILY_LOGIN_REWARDS[day - 1];
    this.player.coins += reward.coins;
    this.addXP(reward.xp);
    if (reward.item) this.giveItem(reward.item.type, reward.item.count, reward.item.rarity);
    if (this.dailyComebackDays > 0) {
      const bonus = Math.min(200, this.dailyComebackDays * 20);
      this.player.coins += bonus;
      this.addToast(`👋 Chào mừng trở lại sau ${this.dailyComebackDays} ngày! +${bonus} xu`, '#ff66cc');
      this.dailyComebackDays = 0;
    }
    this.dailyLoginClaimedToday = true;
    this.dailyLastClaimDate = this.todayStr();
    this.checkAchievement('daily_streak3', this.dailyStreak >= 3);
    this.checkAchievement('daily_streak7', this.dailyStreak >= 7);
    SFX.achievement();
    this.addToast(`🎁 Điểm danh ngày ${day}: +${reward.label}`, '#ffd700');
    this.saveDailyData();
    this.autoSave();
    this.onUIUpdate?.();
  }

  // Once-a-day free spin. Returns the winning prize index for the UI to
  // animate towards, or -1 if already used today.
  spinLuckyWheel(): number {
    if (this.dailySpinUsed || !this.player) return -1;
    const idx = pickLuckyPrize();
    const prize = LUCKY_SPIN_PRIZES[idx];
    if (prize.coins) this.player.coins += prize.coins;
    if (prize.xp) this.addXP(prize.xp);
    if (prize.item) this.giveItem(prize.item.type, prize.item.count, prize.item.rarity);
    this.dailySpinUsed = true;
    this.dailySpinDate = this.todayStr();
    SFX.achievement();
    this.addToast(`🎰 Vòng quay may mắn: ${prize.label}`, '#ffd700');
    this.saveDailyData();
    this.autoSave();
    this.onUIUpdate?.();
    return idx;
  }

  // Called whenever the player gains resources/kills/crafts, to progress any
  // matching daily quests. Cheap no-op when nothing matches.
  trackDailyProgress(kind: DailyQuestDef['kind'], amount: number) {
    if (!this.dailyQuests.length) return;
    let changed = false;
    for (const dq of this.dailyQuests) {
      if (dq.claimed) continue;
      const def = DAILY_QUEST_POOL.find(d => d.id === dq.id);
      if (def && def.kind === kind && dq.progress < def.target) {
        dq.progress = Math.min(def.target, dq.progress + amount);
        changed = true;
      }
    }
    if (changed) this.saveDailyData();
  }

  claimDailyQuest(id: string) {
    const dq = this.dailyQuests.find(q => q.id === id);
    const def = DAILY_QUEST_POOL.find(d => d.id === id);
    if (!dq || !def || dq.claimed || dq.progress < def.target || !this.player) return;
    dq.claimed = true;
    this.player.coins += def.rewardCoins;
    this.addXP(def.rewardXp);
    SFX.achievement();
    this.addToast(`✅ ${def.desc}: +${def.rewardCoins} xu`, '#5aff7a');
    if (!this.dailyBonusClaimed && this.dailyQuests.every(q => q.claimed)) {
      this.dailyBonusClaimed = true;
      this.giveItem(ItemType.AncientElixir, 1, Rarity.Epic);
      this.addToast('🎉 Xong cả 3 nhiệm vụ ngày! Nhận Linh Dược Cổ Đại!', '#ffd700');
    }
    this.saveDailyData();
    this.autoSave();
    this.onUIUpdate?.();
  }

  static readonly BESTIARY_TOTAL = 22; // 15 enemy types + 7 animal types

  // Called on every kill; rewards a small coin bonus the first time a given
  // creature type is discovered, and tracks progress toward collection achievements.
  recordBestiaryKill(key: string) {
    const isNew = !this.bestiary[key];
    this.bestiary[key] = (this.bestiary[key] ?? 0) + 1;
    if (isNew && this.player) {
      this.giveItem(ItemType.Coin, 15);
      this.addToast('📖 Khám phá sinh vật mới! +15 xu', '#4af');
      const discovered = Object.keys(this.bestiary).length;
      this.checkAchievement('bestiary_half', discovered >= 10);
      this.checkAchievement('bestiary_full', discovered >= GameEngine.BESTIARY_TOTAL);
      this.onUIUpdate?.();
    }
  }

  createPlayer(name?: string, skin: number = 0, gender?: 'male' | 'female'): Player {
    const cx = Math.floor(WORLD_WIDTH / 2) * TILE_SIZE + TILE_SIZE / 2;
    const cy = Math.floor(WORLD_HEIGHT / 2) * TILE_SIZE + TILE_SIZE / 2;
    return {
      name: (name && name.trim()) ? name.trim().slice(0, 16) : 'Người Chơi',
      storyStage: 0,
      x: cx - PLAYER_SIZE / 2, y: cy - PLAYER_SIZE / 2, w: PLAYER_SIZE, h: PLAYER_SIZE,
      health: PLAYER_HEALTH, maxHealth: PLAYER_HEALTH, direction: Direction.Down, flashTimer: 0,
      score: 0, wood: 0, stone: 0, iron: 0, gold: 0,
      coal: 0, crystal: 0, ruby: 0, sapphire: 0, coins: 0,
      attackCooldown: 0, isAttacking: false, attackTimer: 0,
      toolLevel: 0, invincibleTimer: 0, animFrame: 0, animTimer: 0, moving: false,
      xp: 0, level: 1, xpToNext: 20,
      hunger: MAX_HUNGER, stamina: MAX_STAMINA,
      hungerTimer: 0, staminaRegenTimer: 0, healthRegenTimer: 0,
      skills: { [SkillTree.Mining]: 0, [SkillTree.Combat]: 0, [SkillTree.Farming]: 0, [SkillTree.Crafting]: 0 },
      inventory: Array(INV_COLS * INV_ROWS).fill(null),
      equipment: { weapon: null, helm: null, chest: null, accessory: null },
      defense: 0, attackPower: 1,
      fishingTimer: 0, isFishing: false,
      comboCount: 0, lastAttackTime: 0,
      skin, gender, speedBuffTimer: 0, strengthBuffTimer: 0, levelUpTimer: 0,
      isRiding: false,
      hasPet: false, petType: null, petLevel: 1, petXp: 0,
      petName: null, petEvolved: false, petBondFeeds: 0, petLastFedAt: null,
      homeBaseTier: 0,
      lastDriftAt: 0, phantomMemory: null,
      selectedTitle: '',
      streakShields: 1,
      baseTurretLevel: 0,
      sprinklerActive: false,
      bloodMoonShards: 0,
      weeklyQuests: [
        { id: 'wq_wood', desc: 'Chặt 200 Gỗ', progress: 0, target: 200, claimed: false, rewardCoins: 150 },
        { id: 'wq_ore', desc: 'Khai thác 100 Quặng Sắt/Vàng/Than', progress: 0, target: 100, claimed: false, rewardCoins: 200 },
        { id: 'wq_boss', desc: 'Đánh bại 3 Boss bất kỳ', progress: 0, target: 3, claimed: false, rewardCoins: 400 }
      ],
      weeklyResetTimer: 7 * 24 * 3600 * 1000,
      miningRushTimer: 0,
      miningConsecutiveHits: 0,
      staminaPotionTimer: 0,
      treasureKeys: 0,
    };
  }

  makePet(type: PetType, x: number, y: number): Pet {
    return {
      type, x, y, w: 11, h: 10,
      direction: Direction.Down, animFrame: 0, animTimer: 0,
      attackCooldown: 0, state: 'follow', trailTimer: 0,
    };
  }

  makeAnimal(type: AnimalType, x: number, y: number): Animal {
    const s = ANIMAL_STATS[type];
    return {
      x, y, w: s.size, h: s.size,
      type, health: s.health, maxHealth: s.health,
      direction: Direction.Down, flashTimer: 0,
      speed: s.speed,
      animFrame: 0, animTimer: 0, knockbackX: 0, knockbackY: 0,
      state: 'wander', wanderAngle: Math.random() * Math.PI * 2, wanderTimer: 1500 + Math.random() * 2500,
    };
  }

  // ─── Silent environmental drift — see DECAY_* constants ───
  // How many real days (fractional) have passed since this save was first created.
  daysSinceWorldCreated(): number {
    return Math.max(0, (Date.now() - this.worldCreatedAt) / 86400000);
  }
  // +X% enemy health, applied in makeEnemy() below.
  enemyHealthDecayMult(): number {
    return 1 + Math.min(DECAY_MAX_ENEMY_HEALTH_BONUS, this.daysSinceWorldCreated() * DECAY_ENEMY_HEALTH_PER_DAY);
  }
  // Fraction of night vision remaining (1 = full, shrinks toward the floor over time),
  // applied as extra night-darkness in render()'s renderDayNight() call.
  nightVisionDecayMult(): number {
    return 1 - Math.min(DECAY_MAX_NIGHT_VISION_PENALTY, this.daysSinceWorldCreated() * DECAY_NIGHT_VISION_PER_DAY);
  }
  // +X% hunger drain rate, applied to the hunger-tick interval in update().
  hungerRateDecayMult(): number {
    return 1 + Math.min(DECAY_MAX_HUNGER_RATE_BONUS, this.daysSinceWorldCreated() * DECAY_HUNGER_RATE_PER_DAY);
  }

  // ─── Hunger visual degradation ───
  // While starving (player.hunger <= 30), instead of instant health loss the screen quietly
  // goes soft/blurry, the edges dim, and the mouse starts lagging — see hungerDegradation
  // above. Smoothed toward the target over ~1.5s so it creeps in/out rather than snapping.
  updateHungerDegradation(dt: number) {
    if (!this.player) return;
    const target = this.player.hunger <= 30 ? 1 : 0;
    const step = dt / 1500;
    if (this.hungerDegradation < target) this.hungerDegradation = Math.min(target, this.hungerDegradation + step);
    else if (this.hungerDegradation > target) this.hungerDegradation = Math.max(target, this.hungerDegradation - step);
  }

  // Extra pointer-to-aim delay in ms, scaling up to ~140ms at full starvation.
  hungerInputLatencyMs(): number {
    return this.hungerDegradation * 140;
  }

  // Releases buffered pointer samples once they're older than hungerInputLatencyMs() —
  // the actual mechanism behind the "sluggish mouse" effect. Called every update tick.
  flushPointerQueue() {
    const latency = this.hungerInputLatencyMs();
    const now = performance.now();
    while (this.pointerQueue.length && now - this.pointerQueue[0].t >= latency) {
      const p = this.pointerQueue.shift()!;
      this.pointerWorld = { x: p.x, y: p.y };
    }
  }

  // ─── Delayed sound echo ("ghost recording") ───
  // Queues a real footstep/chop/chest-open sound to be quietly replayed 10-15 real-world
  // minutes from now, at a fraction of its original volume.
  recordSoundMemory(kind: 'footstep' | 'chop' | 'chest') {
    const delay = (10 + Math.random() * 5) * 60000; // 10-15 minutes, real-world ms
    this.soundMemory.push({ kind, playAt: performance.now() + delay });
    if (this.soundMemory.length > 400) this.soundMemory.shift(); // cap — never lets this grow unbounded
  }

  // Called every update tick. soundMemory is time-ordered by insertion, but since delay is
  // randomized per entry it isn't strictly sorted by playAt — cheap enough at this scale to
  // just scan the whole (capped) list rather than maintain a heap.
  flushSoundMemory() {
    if (!this.soundMemory.length) return;
    const now = performance.now();
    const due: ('footstep' | 'chop' | 'chest')[] = [];
    this.soundMemory = this.soundMemory.filter(m => {
      if (m.playAt > now) return true;
      due.push(m.kind);
      return false;
    });
    for (const kind of due) {
      // The long 10-15min wait is fuzzy, but the actual playback moment lands exactly
      // 1 second after it's due — a small, deliberately precise beat.
      setTimeout(() => {
        if (this.state !== GameState.Playing) return;
        if (kind === 'footstep') SFX.ghostFootstep();
        else if (kind === 'chop') SFX.ghostChop();
        else SFX.ghostChest();
      }, 1000);
    }
  }

  makeEnemy(type: EnemyType, x: number, y: number, diffMult = 1): Enemy {
    const s = ENEMY_STATS[type];
    const isBoss = type === 'dragon_boss' || type === 'minotaur' || type === 'necromancer' || type === 'golem' || type === 'frost_titan' || type === 'shadow_lord' || type === 'dinosaur' || type === 'three_headed_dragon';
    
    // If it's a boss, spawn immediately right next to the player
    if (isBoss && this.player) {
      x = this.player.x + (Math.random() < 0.5 ? -35 : 35);
      y = this.player.y + (Math.random() < 0.5 ? -35 : 35);
    }

    // Blood Moon: enemies hit harder and take more hits to put down, but are worth more.
    const bloodMoon = this.worldEvent === WorldEventType.BloodMoon;
    const bmHealth = bloodMoon ? 1.6 : 1, bmDamage = bloodMoon ? 1.3 : 1, bmReward = bloodMoon ? 1.5 : 1;
    const decayHealth = this.enemyHealthDecayMult();

    let baseHealth = Math.ceil(s.health * diffMult * bmHealth * decayHealth);
    let baseDamage = Math.ceil(s.damage * bmDamage);
    let bossLevel = 1;

    if (isBoss && this.player) {
      bossLevel = 1 + (this.player.level - 1) * 3;
      // Scale health by 15% per level, damage by 10% per level
      baseHealth = Math.ceil(baseHealth * (1 + (bossLevel - 1) * 0.15));
      baseDamage = Math.ceil(baseDamage * (1 + (bossLevel - 1) * 0.10));
    }

    return {
      x, y, w: isBoss ? 20 : ENEMY_SIZE, h: isBoss ? 20 : ENEMY_SIZE,
      health: baseHealth, maxHealth: baseHealth,
      direction: Direction.Down, flashTimer: 0,
      type, speed: s.speed * (1 + (diffMult - 1) * 0.3) * (bloodMoon ? 1.15 : 1),
      damage: baseDamage, scoreValue: Math.ceil(s.scoreValue * bmReward),
      animFrame: 0, animTimer: 0, knockbackX: 0, knockbackY: 0,
      state: 'patrol', patrolAngle: Math.random() * Math.PI * 2, patrolTimer: 2000 + Math.random() * 3000,
      detectionRange: s.detection, attackRange: s.attackRange, attackCooldown: 0,
      xpValue: Math.ceil(s.xpValue * bmReward), isBoss,
      bossPhase: 0, bossTimer: 0, attackTimer: 0,
      lootTable: s.loot.map(l => ({ ...l })),
      level: isBoss ? bossLevel : undefined,
    };
  }

  makeDrop(x: number, y: number, type: ItemType, count = 1, rarity = Rarity.Common, noPickup = 0): DroppedItem {
    return { x, y, type, count, life: 15000, bobTimer: Math.random() * 100, rarity, noPickup };
  }

  continueGame(): boolean {
    return this.loadSave();
  }

  // Places the fixed 4-character story cast near the world center so the
  // main questline is always reachable, regardless of the random world seed.
  spawnStoryNPCs() {
    const cx = Math.floor(WORLD_WIDTH / 2), cy = Math.floor(WORLD_HEIGHT / 2);
    this.npcs = STORY_NPCS.map(def => ({
      x: (cx + def.dx) * TILE_SIZE, y: (cy + def.dy) * TILE_SIZE,
      id: def.id, name: def.name, type: def.role, dialogIndex: 0,
    })).concat(VILLAGERS.map(def => ({
      x: (cx + def.dx) * TILE_SIZE, y: (cy + def.dy) * TILE_SIZE,
      id: def.id, name: def.name, type: def.role, dialogIndex: 0, biome: def.biome
    })));
  }

  // ─── NPC interaction & storyline ───
  findNearbyNPC(): NPC | null {
    if (!this.player) return null;
    const range = 65; // ~4 tiles radius for easy interaction
    let best: NPC | null = null, bestD = Infinity;
    const px = this.player.x + this.player.w / 2;
    const py = this.player.y + this.player.h / 2;
    for (const npc of this.npcs) {
      const nx = npc.x + TILE_SIZE / 2;
      const ny = npc.y + TILE_SIZE / 2;
      const d = Math.hypot(nx - px, ny - py);
      if (d < range && d < bestD) { bestD = d; best = npc; }
    }
    return best;
  }

  talkToNPC(npc: NPC) {
    if (this.state !== GameState.Playing) return;
    SFX.menuOpen();
    const isStoryNPC = ['elder', 'blacksmith', 'knight', 'alchemist', 'queen'].includes(npc.type);
    if ((TRADE_TABLES[npc.type as keyof typeof TRADE_TABLES] && !isStoryNPC) || npc.type === 'merchant') {
      this.shopNPC = npc;
      this.showShop = true;
      this.onUIUpdate?.();
      return;
    }
    this.dialogNPC = npc;
    // Talking to the very first villager (the Elder) grants the player a pet companion.
    if (npc.id === 'elder' && !this.player.hasPet) this.grantPet();
    this.onUIUpdate?.();
  }

  talkToNearby() {
    if (this.state !== GameState.Playing) return;
    if (this.dialogNPC) { this.closeDialog(); return; }
    const npc = this.findNearbyNPC();
    if (npc) {
      this.talkToNPC(npc);
    } else {
      this.addToast('💬 Không có dân làng ở gần! Hãy lại gần rồi nhấn T.', '#e0a04a');
    }
  }

  closeDialog() { this.dialogNPC = null; this.onUIUpdate?.(); }

  // ─── Pet companion ───
  grantPet() {
    if (this.player.hasPet) return;
    const types: PetType[] = ['fox', 'wolf', 'baby_dragon'];
    const type = types[Math.floor(Math.random() * types.length)];
    this.player.hasPet = true;
    this.player.petType = type;
    this.player.petLevel = 1;
    this.player.petXp = 0;
    this.player.petEvolved = false;
    this.player.petBondFeeds = 0;
    this.player.petLastFedAt = Date.now();
    this.pet = this.makePet(type, this.player.x - 14, this.player.y + 4);
    const info = PET_INFO[type];
    this.player.petName = info.name; // Default to the species name; the player can rename it later.
    this.checkAchievement('first_pet', true);
    this.addToast(`🐾 ${info.name} muốn đồng hành cùng bạn!`, '#ffe060');
    this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 18, text: `+🐾 ${info.name}`, life: 1800, color: '#ffe060' });
    this.spawnParticles(this.player.x + 7, this.player.y + 7, 24, info.accent, 3, 'sparkle');
    SFX.achievement();
  }

  // Lets the player give their pet a custom name (shown in the HUD badge and toasts).
  renamePet(name: string) {
    if (!this.player?.hasPet) return;
    const trimmed = name.trim().slice(0, 16);
    if (!trimmed) return;
    this.player.petName = trimmed;
    this.addToast(`🐾 Đã đổi tên thành ${trimmed}!`, '#ffe060');
    this.onUIUpdate?.();
    this.autoSave();
  }

  // Feeds the pet a food item from the inventory to grant it bonus bond XP directly —
  // an alternative to only leveling it up passively through combat kills.
  feedPet() {
    if (!this.player?.hasPet || !this.pet) {
      this.addToast('Bạn chưa có thú cưng!', '#aaa');
      return;
    }
    let bestIdx = -1, bestRestore = -1;
    for (let i = 0; i < this.player.inventory.length; i++) {
      const it = this.player.inventory[i];
      if (it && isFood(it.type)) {
        const restore = FOOD_HUNGER[it.type] ?? 0;
        if (restore > bestRestore) { bestRestore = restore; bestIdx = i; }
      }
    }
    if (bestIdx < 0) {
      this.addToast('Không có thức ăn để cho thú cưng ăn!', '#aaa');
      return;
    }
    const item = this.player.inventory[bestIdx]!;
    item.count--;
    if (item.count <= 0) this.player.inventory[bestIdx] = null;
    this.player.petBondFeeds = (this.player.petBondFeeds || 0) + 1;
    const bondXp = 8 + Math.floor(bestRestore * 1.5);
    const name = this.player.petName || PET_INFO[this.pet.type].name;
    this.damageNumbers.push({ x: this.pet.x + this.pet.w / 2, y: this.pet.y - 10, text: `🍖 +${bondXp} bond`, life: 1200, color: '#ffb060' });
    this.addToast(`🍖 ${name} rất thích món ăn này!`, '#ffb060');
    this.spawnParticles(this.pet.x + this.pet.w / 2, this.pet.y + this.pet.h / 2, 10, '#ffb060', 2.5, 'sparkle');
    SFX.eat();
    this.checkAchievement('pet_bond', this.player.petBondFeeds >= 10);
    this.grantPetXp(bondXp);
    this.onUIUpdate?.();
  }

  // Called whenever the pet lands a killing blow (or is fed), to grow it over time.
  grantPetXp(amount: number) {
    if (!this.pet) return;
    this.player.petXp += amount;
    const need = 20 + this.player.petLevel * 15;
    if (this.player.petXp >= need) {
      this.player.petXp -= need;
      this.player.petLevel++;
      const info = PET_INFO[this.pet.type];
      const name = this.player.petName || info.name;
      this.addToast(`🐾 ${name} đã lên cấp ${this.player.petLevel}!`, '#5aff7a');
      this.spawnParticles(this.pet.x + this.pet.w / 2, this.pet.y + this.pet.h / 2, 20, info.accent, 3, 'sparkle');
      this.checkAchievement('pet_level5', this.player.petLevel >= 5);
      // Evolution: at level 10, the pet permanently powers up and gets a visual crown.
      if (this.player.petLevel >= 10 && !this.player.petEvolved) {
        this.player.petEvolved = true;
        this.addToast(`🌟 ${name} đã TIẾN HÓA! Sức mạnh tăng vượt bậc!`, '#ffe060');
        this.spawnParticles(this.pet.x + this.pet.w / 2, this.pet.y + this.pet.h / 2, 36, '#ffe060', 4, 'sparkle');
        this.checkAchievement('pet_evolved', true);
      }
      SFX.achievement();
    }
  }

  // Which chapter of the storyline this NPC currently represents for the player.
  getNpcState(npc: NPC): 'locked' | 'active' | 'done' {
    if (npc.id === 'knight') {
      if (this.player.storyStage < 3) return 'locked';
      if (this.player.storyStage >= 4) return 'done';
      return 'active';
    }
    if (npc.id === 'queen') {
      if (this.player.storyStage < 5) return 'locked';
      if (this.player.storyStage >= 6) return 'done';
      return 'active';
    }
    const q = STORY_QUESTS[npc.id];
    if (!q) return 'done';
    if (this.player.storyStage < q.stage) return 'locked';
    if (this.player.storyStage > q.stage) return 'done';
    return 'active';
  }

  getNpcDialogueLines(npc: NPC): string[] {
    const d = STORY_DIALOGUE[npc.id];
    const state = this.getNpcState(npc);
    const lines = (d ? d[state] : []) ?? [];
    const base = lines.length ? lines : ['...'];
    // A queued phantom memory (see applySaveDrift) surfaces once, then is consumed —
    // never repeated, never explained.
    if (this.player?.phantomMemory && this.player.phantomMemory.npcId === npc.id) {
      const phantomLine = this.player.phantomMemory.line;
      this.player.phantomMemory = null;
      return [phantomLine, ...base];
    }
    return base;
  }

  canTurnInNpc(npc: NPC): boolean {
    if (this.getNpcState(npc) !== 'active') return false;
    if (npc.id === 'knight') return this.achievements.find(a => a.id === 'boss_kill')?.unlocked ?? false;
    if (npc.id === 'queen') return this.achievements.find(a => a.id === 'boss_kill2')?.unlocked ?? false;
    const q = STORY_QUESTS[npc.id];
    return q ? this.countItem(q.target) >= q.count : false;
  }

  // Returns whichever story NPC the player should currently be guided towards: an NPC that's
  // ready for turn-in takes priority over one whose quest is merely active. Driven entirely by
  // storyStage (via getNpcState/canTurnInNpc), so this keeps working through the whole questline
  // — Elder, Blacksmith, Merchant, Knight, Alchemist, Queen — not just the very first quest.
  getGuideNpc(): NPC | null {
    let active: NPC | null = null;
    for (const npc of this.npcs) {
      if (npc.type === 'villager') continue;
      const st = this.getNpcState(npc);
      if (st !== 'active') continue;
      if (this.canTurnInNpc(npc)) return npc;
      if (!active) active = npc;
    }
    return active;
  }

  turnInNpc(npc: NPC) {
    if (!this.canTurnInNpc(npc)) return;
    if (npc.id === 'knight') {
      this.player.storyStage = 4;
      this.checkAchievement('story_complete', true);
    } else if (npc.id === 'queen') {
      this.player.storyStage = 6;
      this.checkAchievement('legend_complete', true);
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: '👑 Huyền thoại bất tử!', life: 1600, color: '#ffe060' });
    } else {
      const q = STORY_QUESTS[npc.id];
      this.removeItem(q.target, q.count);
      this.giveItem(q.reward, q.rewardCount, Rarity.Rare);
      this.autoEquip(q.reward, Rarity.Rare, false);
      this.player.storyStage = q.stage + 1;
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: 'Quest complete!', life: 1200, color: '#ffe060' });
    }
    SFX.achievement();
    this.addXP(30);
    this.autoSave();
    this.onUIUpdate?.();
  }

  inDungeon: boolean = false;

  startGame(name?: string, skin: number = 0, startingPet?: string, gender?: 'male' | 'female') {
    initAudio();
    const gen = generateWorld();
    this.world = gen.tiles; this.worldSeed = gen.seed;
    this.worldCreatedAt = Date.now();
    this.dirtyTiles.clear();
    this.player = this.createPlayer(name, skin, gender);

    // Apply custom starting pet if selected in the campgrounds lobby
    if (startingPet && (startingPet === 'wolf' || startingPet === 'baby_dragon' || startingPet === 'fox')) {
      this.player.hasPet = true;
      this.player.petType = startingPet as PetType;
      this.player.petLevel = 1;
      this.player.petName = startingPet === 'wolf' ? 'Sói Chiến' : startingPet === 'baby_dragon' ? 'Rồng Con' : 'Cáo Cam';
    }

    // Apply lobby beginner gift bonus (+50 Coins)
    if (localStorage.getItem('phatcraft_claimed_starter_gift') === 'true') {
      this.player.coins += 50;
    }

    // Apply lobby lucky spin bonus
    const spinBonus = localStorage.getItem('phatcraft_spin_bonus');
    if (spinBonus) {
      if (spinBonus.includes('Xu Vàng')) {
        this.player.coins += 30;
      } else if (spinBonus.includes('Sắt')) {
        this.player.iron += 10;
      } else if (spinBonus.includes('Kim Cương')) {
        this.player.crystal += 1;
      } else if (spinBonus.includes('Táo')) {
        this.player.coins += 15; // fallback coin conversion for apple
      } else if (spinBonus.includes('Gỗ')) {
        this.player.wood += 5;
      } else if (spinBonus.includes('Lửa')) {
        this.player.coal += 3; // fuel equivalent
      }
      // Clear after applying once
      localStorage.removeItem('phatcraft_spin_bonus');
    }

    this.enemies = []; this.animals = []; this.particles = []; this.droppedItems = [];
    this.damageNumbers = []; this.npcs = []; this.structures = [];
    this.soundMemory = []; this.footstepEchoTimer = 0;
    this.dialogNPC = null; this.nearNPC = null;
    // Recreate the live pet entity if a starting pet was chosen in the lobby (bug fix:
    // this used to unconditionally null out this.pet AFTER it had just been granted above,
    // so a lobby-selected pet would never actually appear or follow the player in-game).
    this.pet = (this.player.hasPet && this.player.petType)
      ? this.makePet(this.player.petType, this.player.x - 12, this.player.y + 4)
      : null;
    this.screenShake = { timer: 0, intensity: 0 };
    this.enemySpawnTimer = 2500; this.animalSpawnTimer = 3000; this.gameTime = 0; this.dayTime = DAY_LENGTH * 0.25;
    this.nextBossSpawnTime = BOSS_RESPAWN_INTERVAL; this.eagle = null;
    this.eagleTimer = EAGLE_MIN_INTERVAL + Math.random() * (EAGLE_MAX_INTERVAL - EAGLE_MIN_INTERVAL);
    this.weather = WeatherType.Clear; this.weatherTimer = 20000;
    this.worldEvent = null; this.worldEventTimer = 0; this.worldEventSpawnTimer = 0;
    this.nextWorldEventTime = WORLD_EVENT_GAP_MIN + Math.random() * (WORLD_EVENT_GAP_MAX - WORLD_EVENT_GAP_MIN);
    this.lastWorldEvent = null; this.meteors = []; this.burningTiles = [];
    this.quakeRocks = []; this.quakeRumbleTimer = 0;
    this.purgeTimer = PURGE_INITIAL_INTERVAL; this.purgeInterval = PURGE_INITIAL_INTERVAL; this.purgeWaveNumber = 0;
    this.birds = []; this.fishJumps = []; this.windGust = 0; this.windDuration = 0;
    this.birdFlockTimer = BIRD_FLOCK_MIN_INTERVAL + Math.random() * (BIRD_FLOCK_MAX_INTERVAL - BIRD_FLOCK_MIN_INTERVAL);
    this.fishJumpTimer = FISH_JUMP_MIN_INTERVAL + Math.random() * (FISH_JUMP_MAX_INTERVAL - FISH_JUMP_MIN_INTERVAL);
    this.windTimer = WIND_GUST_MIN_INTERVAL + Math.random() * (WIND_GUST_MAX_INTERVAL - WIND_GUST_MIN_INTERVAL);
    this.spawnClouds(this.player.x, this.player.y);
    this.bossSpawned = false;
    this.showInventory = false; this.showMap = false; this.showSkills = false; this.showCrafting = false; this.showUpgrade = false; this.showSpin = false;
    this.achievements = JSON.parse(JSON.stringify(ACHIEVEMENTS));
    this.bestiary = {};
    this.achievementQueue = []; this.currentAchievement = null; this.showAchievementTimer = 0;
    this.state = GameState.Playing; this.keys.clear();
    this.refreshDailyData();
    this.onStateChange?.(this.state);

    // Place nearby resources
    const cx = Math.floor(WORLD_WIDTH / 2), cy = Math.floor(WORLD_HEIGHT / 2);
    const nr = [
      { dx: -4, dy: -2, t: TileType.Tree }, { dx: 4, dy: -1, t: TileType.Tree }, { dx: -3, dy: 3, t: TileType.Tree },
      { dx: 5, dy: 2, t: TileType.Rock }, { dx: -5, dy: -3, t: TileType.Rock },
      { dx: 3, dy: -4, t: TileType.Bush }, { dx: -2, dy: 4, t: TileType.Bush },
      { dx: 6, dy: -2, t: TileType.CoalOre }, { dx: -6, dy: 1, t: TileType.IronOre },
    ];
    for (const r of nr) {
      const tx = cx + r.dx, ty = cy + r.dy;
      if (tx >= 0 && tx < WORLD_WIDTH && ty >= 0 && ty < WORLD_HEIGHT) {
        const mh = RESOURCE_TILE_HEALTH[r.t] ?? 0;
        this.world[ty][tx] = { ...this.world[ty][tx], type: r.t, health: mh, maxHealth: mh };
        this.markDirty(ty, tx);
      }
    }

    // Spawn the fixed story cast (Elder → Blacksmith → Merchant → Knight)
    this.spawnStoryNPCs();

    // First slime
    const a = Math.random() * Math.PI * 2, d = 70 + Math.random() * 30;
    this.enemies.push(this.makeEnemy('slime', this.player.x + Math.cos(a) * d, this.player.y + Math.sin(a) * d));
  }

  pause() { if (this.state === GameState.Playing) { this.state = GameState.Paused; this.autoSave(); this.onStateChange?.(this.state); } }
  resume() { if (this.state === GameState.Paused) { this.state = GameState.Playing; this.onStateChange?.(this.state); } }
  togglePause() { if (this.state === GameState.Playing) this.pause(); else if (this.state === GameState.Paused) this.resume(); }
  gameOver() {
    // Near-Miss Effect: if a boss was almost dead when the player fell,
    // surface that on the game-over screen instead of a plain "you lost" —
    // the perceived closeness is what pulls players into an instant retry.
    const livingBosses = this.enemies.filter(e => e.isBoss && e.health > 0);
    this.lastNearMiss = null;
    if (livingBosses.length) {
      const closest = livingBosses.reduce((a, b) => (a.health / a.maxHealth) < (b.health / b.maxHealth) ? a : b);
      const pct = (closest.health / closest.maxHealth) * 100;
      if (pct <= 25) {
        const info = ENEMY_INFO[closest.type];
        this.lastNearMiss = { type: closest.type, name: info?.name ?? closest.type, icon: info?.icon ?? '👹', pct: Math.max(1, Math.round(pct)) };
      }
    }
    this.state = GameState.GameOver;
    this.saveHighScore(this.player.score);
    this.clearSave();
    this.onStateChange?.(this.state, this.player.score);
  }
  respawn() {
    this.player.health = this.player.maxHealth;
    this.player.hunger = MAX_HUNGER; this.player.stamina = MAX_STAMINA;
    this.player.x = Math.floor(WORLD_WIDTH / 2) * TILE_SIZE;
    this.player.y = Math.floor(WORLD_HEIGHT / 2) * TILE_SIZE;
    this.player.invincibleTimer = 3000;
    this.player.score = Math.max(0, this.player.score - 50);
    this.state = GameState.Playing;
    this.onStateChange?.(this.state);
  }

  addXP(amount: number) {
    const miningBonus = 1 + this.player.skills[SkillTree.Mining] * 0.1;
    this.player.xp += Math.ceil(amount * miningBonus);
    let leveled = false;
    while (this.player.xp >= this.player.xpToNext) {
      this.player.xp -= this.player.xpToNext;
      this.player.level++;
      this.player.xpToNext = Math.floor(20 * Math.pow(1.3, this.player.level - 1));
      this.player.maxHealth = PLAYER_HEALTH + Math.floor(this.player.level / 3);
      this.player.health = this.player.maxHealth;
      SFX.levelUp();
      this.spawnParticles(this.player.x + 7, this.player.y + 7, 20, '#ffe060', 3, 'sparkle');
      this.spawnParticles(this.player.x + 7, this.player.y + 7, 15, '#80d0f0', 2.5, 'sparkle');
      this.player.levelUpTimer = 1500;
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 20, text: `LEVEL ${this.player.level}!`, life: 1500, color: '#ffe060' });
      this.screenShake = { timer: 300, intensity: 4 };
      this.checkAchievement('level5', this.player.level >= 5);
      this.checkAchievement('level10', this.player.level >= 10);
      leveled = true;
    }
    // Nudge the UI so a "LEVEL UP!" celebration banner can react to the level change.
    if (leveled) this.onUIUpdate?.();
  }

  // Whether the player has an unspent skill point in any tree — surfaced as a
  // toolbar badge so the pull to keep progressing stays visible at a glance.
  hasSkillPoints(): boolean {
    if (!this.player) return false;
    const s = this.player.skills || {};
    return Object.values(s).some((v) => this.player.level > (v as number));
  }

  upgradeSkill(skill: SkillTree) {
    if (!this.player) return;
    if (!this.player.skills) {
      this.player.skills = { [SkillTree.Mining]: 0, [SkillTree.Combat]: 0, [SkillTree.Farming]: 0, [SkillTree.Crafting]: 0 };
    }
    if (this.player.level > this.player.skills[skill]) {
      this.player.skills[skill]++;
      this.player.level--; // Skill points cost level for now
      this.onUIUpdate?.();
    }
  }

  placeStructure(type: PlayerStructureType, x: number, y: number) {
    // Simple check: player has resources (e.g., 5 wood)
    if (this.countItem(ItemType.Wood) >= 5) {
      this.removeItem(ItemType.Wood, 5);
      this.structures.push({ x, y, type });
      this.onUIUpdate?.();
    }
  }

  // ─── Home Base progression (Nhà Gỗ → Nhà Đá → Lâu Đài → Căn Cứ Hiện Đại → Thành Phố) ───
  // Fixed just south of the village/spawn center — same spot every game, it just visibly
  // grows in place as the player invests resources into upgrading it.
  getHomeBasePos(): { x: number; y: number } {
    const cx = Math.floor(WORLD_WIDTH / 2) * TILE_SIZE + TILE_SIZE / 2;
    const cy = Math.floor(WORLD_HEIGHT / 2) * TILE_SIZE + TILE_SIZE / 2;
    return { x: cx - 15, y: cy + 5 * TILE_SIZE };
  }

  isNearHomeBase(range = HOME_BASE_RADIUS): boolean {
    if (!this.player) return false;
    const pos = this.getHomeBasePos();
    const dx = (this.player.x + this.player.w / 2) - (pos.x + 15);
    const dy = (this.player.y + this.player.h / 2) - (pos.y + 15);
    return Math.hypot(dx, dy) < range;
  }

  isNearBed(): boolean {
    if (!this.player || !this.insideHouse) return false;
    const dx = this.player.x - 61;
    const dy = this.player.y - 65;
    return Math.hypot(dx, dy) < 45;
  }

  toggleHouseEnterExit() {
    if (!this.player) return;
    if (this.insideHouse) {
      this.insideHouse = false;
      this.player.x = this.playerOutsideX || this.player.x;
      this.player.y = this.playerOutsideY || this.player.y;
      this.player.moving = false;
      // Bring the pet back out with the player instead of leaving it frozen wherever
      // it last stood indoors (it would otherwise sit off-camera until it drifted close
      // enough to trigger the normal follow catch-up, i.e. looked like it had vanished).
      if (this.pet) { this.pet.x = this.player.x - 12; this.pet.y = this.player.y + 4; }
      this.addToast('🚪 Bạn đã ra khỏi nhà', '#aaa');
      SFX.equip();
      this.onUIUpdate?.();
    } else {
      if (!this.isNearHomeBase(45)) {
        this.addToast('🏠 Hãy đến gần nhà để vào', '#ffaa33');
        return;
      }
      this.playerOutsideX = this.player.x;
      this.playerOutsideY = this.player.y;
      this.insideHouse = true;
      this.player.x = 135;
      this.player.y = 200;
      this.player.moving = false;
      if (this.pet) { this.pet.x = this.player.x - 12; this.pet.y = this.player.y + 4; }
      this.addToast('🛖 Bạn đã vào trong căn nhà ấm cúng!', '#ffd700');
      SFX.equip();
      this.onUIUpdate?.();
    }
  }

  // Player's base defense plus the passive bonus from standing near the home base — used
  // everywhere incoming damage is calculated instead of raw player.defense.
  totalDefense(): number {
    if (!this.player) return 0;
    const bonus = this.isNearHomeBase() ? (HOME_BASE_DEFENSE_BONUS[this.player.homeBaseTier] || 0) : 0;
    return this.player.defense + bonus;
  }

  upgradeHomeBase() {
    if (!this.player) return;
    if (!this.isNearHomeBase(40)) { this.addToast('🏠 Hãy đến gần nhà để nâng cấp', '#aaa'); return; }
    const tier = this.player.homeBaseTier;
    if (tier >= HOME_BASE_TIERS.length - 1) { this.addToast('🏙️ Nhà của bạn đã đạt cấp cao nhất!', '#ffd700'); return; }
    const cost = HOME_BASE_UPGRADE_COST[tier];
    for (const [type, amount] of Object.entries(cost)) {
      if (this.countItem(type as ItemType) < (amount as number)) {
        this.addToast('🏠 Chưa đủ nguyên liệu để nâng cấp nhà', '#ff6666');
        return;
      }
    }
    for (const [type, amount] of Object.entries(cost)) this.removeItem(type as ItemType, amount as number);
    this.player.homeBaseTier++;
    const info = HOME_BASE_TIERS[this.player.homeBaseTier];
    const pos = this.getHomeBasePos();
    this.addToast(`${info.icon} Nâng cấp thành ${info.name}!`, '#ffd700');
    this.damageNumbers.push({ x: pos.x + 15, y: pos.y - 4, text: `${info.icon} ${info.name}!`, life: 2200, color: '#ffd700' });
    this.spawnParticles(pos.x + 15, pos.y + 15, 22, '#ffd700', 3, 'sparkle');
    this.screenShake = { timer: 300, intensity: 4 };
    SFX.achievement();
    if (this.player.homeBaseTier === HOME_BASE_TIERS.length - 1) this.checkAchievement('build_city', true);
    this.onUIUpdate?.();
  }

  giveItem(type: ItemType, count = 1, rarity = Rarity.Common): boolean {
    // Add to resource counters
    switch (type) {
      case ItemType.Wood: this.player.wood += count; this.trackDailyProgress('wood', count); break;
      case ItemType.Stone: this.player.stone += count; this.trackDailyProgress('stone', count); break;
      case ItemType.Iron: this.player.iron += count; this.trackDailyProgress('ore', count); break;
      case ItemType.Gold: this.player.gold += count; this.trackDailyProgress('ore', count); break;
      case ItemType.Coal: this.player.coal += count; this.trackDailyProgress('ore', count); break;
      case ItemType.Crystal: this.player.crystal += count; this.trackDailyProgress('ore', count); break;
      case ItemType.Ruby: this.player.ruby += count; this.checkAchievement('find_ruby', true); this.trackDailyProgress('ore', count); break;
      case ItemType.Sapphire: this.player.sapphire += count; this.trackDailyProgress('ore', count); break;
      case ItemType.Coin: this.player.coins += count; break;
      case ItemType.RawFish: this.trackDailyProgress('fish', count); break;
    }
    // Add to inventory
    for (let i = 0; i < this.player.inventory.length; i++) {
      const slot = this.player.inventory[i];
      if (slot && slot.type === type && slot.rarity === rarity) {
        slot.count += count; return true;
      }
    }
    for (let i = 0; i < this.player.inventory.length; i++) {
      if (!this.player.inventory[i]) {
        this.player.inventory[i] = { type, count, rarity }; return true;
      }
    }
    return false;
  }

  removeItem(type: ItemType, count: number): boolean {
    let remaining = count;
    for (let i = 0; i < this.player.inventory.length && remaining > 0; i++) {
      const slot = this.player.inventory[i];
      if (slot && slot.type === type) {
        const take = Math.min(slot.count, remaining);
        slot.count -= take; remaining -= take;
        if (slot.count <= 0) this.player.inventory[i] = null;
      }
    }
    if (remaining <= 0) {
      // Also subtract from resource counters
      switch (type) {
        case ItemType.Wood: this.player.wood -= count; break;
        case ItemType.Stone: this.player.stone -= count; break;
        case ItemType.Iron: this.player.iron -= count; break;
        case ItemType.Gold: this.player.gold -= count; break;
        case ItemType.Coal: this.player.coal -= count; break;
        case ItemType.Crystal: this.player.crystal -= count; break;
        case ItemType.Ruby: this.player.ruby -= count; break;
        case ItemType.Sapphire: this.player.sapphire -= count; break;
        case ItemType.Coin: this.player.coins -= count; break;
      }
      return true;
    }
    return false;
  }

  countItem(type: ItemType): number {
    if (!this.player) return 0;
    let c = 0;
    for (const s of this.player.inventory) if (s && s.type === type) c += s.count;
    return c;
  }

  canCraft(recipe: typeof CRAFT_RECIPES[0]): boolean {
    for (const ing of recipe.ingredients) {
      if (this.countItem(ing.type) < ing.count) return false;
    }
    if (recipe.station && recipe.station !== this.craftingStation && this.craftingStation !== 'none') return false;
    if (recipe.station && this.craftingStation === 'none') return false;
    return true;
  }

  doCraft(recipe: typeof CRAFT_RECIPES[0]) {
    if (!this.canCraft(recipe)) return;
    for (const ing of recipe.ingredients) this.removeItem(ing.type, ing.count);
    this.giveItem(recipe.result, recipe.count, recipe.rarity);
    SFX.craft();
    this.spawnParticles(this.player.x + 7, this.player.y + 7, 8, RARITY_COLORS[recipe.rarity], 2);
    this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: `Crafted!`, life: 800, color: RARITY_COLORS[recipe.rarity] });
    this.addXP(5);
    this.player.skills[SkillTree.Crafting] = Math.min(10, this.player.skills[SkillTree.Crafting] + 0.1);
    if (recipe.result === ItemType.IronSword || recipe.result === ItemType.IronAxe || recipe.result === ItemType.IronPickaxe) {
      this.checkAchievement('craft_iron', true);
    }
    if (recipe.result === ItemType.GoldSword || recipe.result === ItemType.GoldAxe || recipe.result === ItemType.GoldPickaxe) {
      this.checkAchievement('craft_gold', true);
    }
    if (recipe.station === 'campfire') this.checkAchievement('cook_food', true);
    if (isPotion(recipe.result)) this.checkAchievement('brew_potion', true);
    this.trackDailyProgress('craft', 1);

    // Immediately equip a newly crafted combat weapon so the player can fight with it right
    // away, instead of having to dig through the inventory to equip it manually. Gathering
    // Immediately equip a newly crafted weapon/armor so the player can use it right away,
    // instead of having to dig through the inventory to equip it manually.
    this.autoEquip(recipe.result, recipe.rarity, true);
  }

  // Mobile-friendly: eat the food item that restores the most hunger, ignoring weapons/armor.
  eatBestFood() {
    let bestIdx = -1, bestRestore = -1;
    for (let i = 0; i < this.player.inventory.length; i++) {
      const it = this.player.inventory[i];
      if (it && isFood(it.type)) {
        const restore = FOOD_HUNGER[it.type] ?? 0;
        if (restore > bestRestore) { bestRestore = restore; bestIdx = i; }
      }
    }
    if (bestIdx >= 0) this.useItem(bestIdx);
  }

  dropItem(slotIndex: number) {
    const item = this.player.inventory[slotIndex];
    if (item) {
      // Toss the item out in front of the player (based on facing direction) so it
      // lands outside the pickup radius, and lock it from being auto-picked-up for a
      // moment. This makes "vứt đồ" permanently remove it from the hotbar instead of
      // it magnet-snapping right back into the inventory on the very next frame.
      let tx = this.player.x, ty = this.player.y;
      switch (this.player.direction) {
        case Direction.Up: ty -= TILE_SIZE * 2; break;
        case Direction.Down: ty += TILE_SIZE * 2; break;
        case Direction.Left: tx -= TILE_SIZE * 2; break;
        case Direction.Right: tx += TILE_SIZE * 2; break;
      }
      this.droppedItems.push(this.makeDrop(tx, ty, item.type, item.count, item.rarity, 2000));
      this.player.inventory[slotIndex] = null;
      SFX.craft();
    }
  }

  buyItem(item: { type: ItemType; price: number }) {
    if (this.player.coins >= item.price) {
      this.player.coins -= item.price;
      this.addItemToInventory(item.type, 1);
      this.addToast(`Đã mua ${ITEM_NAMES[item.type]}!`, '#d4b440');
      this.onUIUpdate?.();
    } else {
      this.addToast('Không đủ tiền!', '#ff5555');
    }
  }

  swapItems(index1: number, index2: number) {
    if (index1 < 0 || index1 >= this.player.inventory.length || index2 < 0 || index2 >= this.player.inventory.length) return;
    const temp = this.player.inventory[index1];
    
    // Check if we can stack
    const target = this.player.inventory[index2];
    if (temp && target && temp.type === target.type && temp.rarity === target.rarity) {
      target.count += temp.count;
      this.player.inventory[index1] = null;
    } else {
      this.player.inventory[index1] = target;
      this.player.inventory[index2] = temp;
    }
    this.onUIUpdate?.();
  }

  useItem(slotIndex: number) {
    const item = this.player.inventory[slotIndex];
    if (!item) return;
    if (isFood(item.type)) {
      const hungerRestore = FOOD_HUNGER[item.type] ?? 0;
      if (this.player.hunger >= MAX_HUNGER && this.player.health >= this.player.maxHealth && this.player.stamina >= MAX_STAMINA) {
        this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: 'Đã đầy đủ chỉ số', life: 900, color: '#aaa' });
        return;
      }
      this.player.hunger = Math.min(MAX_HUNGER, this.player.hunger + hungerRestore);
      this.player.health = Math.min(this.player.maxHealth, this.player.health + 20);
      this.player.stamina = Math.min(MAX_STAMINA, this.player.stamina + 40);
      item.count--;
      if (item.count <= 0) this.player.inventory[slotIndex] = null;
      SFX.eat();
      this.spawnParticles(this.player.x + 7, this.player.y, 5, '#7c3', 1.5);
      this.damageNumbers.push({
        x: this.player.x + 7,
        y: this.player.y - 15,
        text: `+${hungerRestore} No, +20 HP, +40 Thể lực`,
        life: 1200,
        color: '#4ade80'
      });
      this.onUIUpdate?.();
    } else if (isEquipment(item.type)) {
      this.equipItem(slotIndex);
      this.onUIUpdate?.();
    } else if (item.type === ItemType.Seeds) {
      let ax = this.player.x + this.player.w / 2;
      let ay = this.player.y + this.player.h / 2;
      switch (this.player.direction) {
        case Direction.Up: ay -= TILE_SIZE; break;
        case Direction.Down: ay += TILE_SIZE; break;
        case Direction.Left: ax -= TILE_SIZE; break;
        case Direction.Right: ax += TILE_SIZE; break;
      }
      const tx = Math.floor(ax / TILE_SIZE);
      const ty = Math.floor(ay / TILE_SIZE);
      if (tx >= 0 && tx < WORLD_WIDTH && ty >= 0 && ty < WORLD_HEIGHT) {
        const t = this.world[ty][tx];
        if (t.type === TileType.Farmland) {
          this.world[ty][tx] = { ...t, type: TileType.Crop, cropGrowth: 0 };
          this.markDirty(ty, tx);
          item.count--;
          if (item.count <= 0) this.player.inventory[slotIndex] = null;
          SFX.place();
          this.onUIUpdate?.();
        }
      }
    } else if (item.type === ItemType.HealthPotion) {
      if (this.player.health >= this.player.maxHealth) {
        this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: 'Đầy máu rồi', life: 900, color: '#aaa' });
        return;
      }
      this.player.health = Math.min(this.player.maxHealth, this.player.health + 8);
      item.count--;
      if (item.count <= 0) this.player.inventory[slotIndex] = null;
      SFX.eat();
      this.spawnParticles(this.player.x + 7, this.player.y, 8, '#e04a5a', 2);
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: '+8 HP', life: 900, color: '#e04a5a' });
      this.onUIUpdate?.();
    } else if (item.type === ItemType.SpeedPotion) {
      this.player.speedBuffTimer = 15000;
      item.count--;
      if (item.count <= 0) this.player.inventory[slotIndex] = null;
      SFX.eat();
      this.spawnParticles(this.player.x + 7, this.player.y, 8, '#4ad0e0', 2);
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: '⚡ Tốc độ tăng!', life: 1200, color: '#4ad0e0' });
      this.onUIUpdate?.();
    } else if (item.type === ItemType.StrengthPotion) {
      this.player.strengthBuffTimer = 15000;
      item.count--;
      if (item.count <= 0) this.player.inventory[slotIndex] = null;
      SFX.eat();
      this.spawnParticles(this.player.x + 7, this.player.y, 8, '#e0a04a', 2);
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: '💪 Sức mạnh tăng!', life: 1200, color: '#e0a04a' });
      this.onUIUpdate?.();
    } else if (item.type === ItemType.AncientElixir) {
      this.player.health = this.player.maxHealth;
      this.player.speedBuffTimer = 20000;
      this.player.strengthBuffTimer = 20000;
      item.count--;
      if (item.count <= 0) this.player.inventory[slotIndex] = null;
      SFX.achievement();
      this.spawnParticles(this.player.x + 7, this.player.y, 16, '#c060ff', 3);
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: '✨ Linh dược cổ đại!', life: 1500, color: '#c060ff' });
      this.onUIUpdate?.();
    } else if (item.type === ItemType.Saddle) {
      this.player.isRiding = !this.player.isRiding;
      SFX.jump();
      this.spawnParticles(this.player.x + 7, this.player.y + 10, 8, '#8b5a2b', 2);
      this.damageNumbers.push({
        x: this.player.x + 7,
        y: this.player.y - 15,
        text: this.player.isRiding ? '🏇 Lên ngựa!' : '🚶 Xuống ngựa!',
        life: 1200,
        color: '#ffd700'
      });
      this.onUIUpdate?.();
    } else if (item.type === ItemType.CraftingTable || item.type === ItemType.FurnaceItem || item.type === ItemType.ChestItem || item.type === ItemType.CampfireItem || item.type === ItemType.WoodBlock || item.type === ItemType.StoneBlock || item.type === ItemType.DoorItem || item.type === ItemType.TorchItem) {
      let ax = this.player.x + this.player.w / 2;
      let ay = this.player.y + this.player.h / 2;
      switch (this.player.direction) {
        case Direction.Up: ay -= TILE_SIZE; break;
        case Direction.Down: ay += TILE_SIZE; break;
        case Direction.Left: ax -= TILE_SIZE; break;
        case Direction.Right: ax += TILE_SIZE; break;
      }
      const tx = Math.floor(ax / TILE_SIZE);
      const ty = Math.floor(ay / TILE_SIZE);
      if (tx >= 0 && tx < WORLD_WIDTH && ty >= 0 && ty < WORLD_HEIGHT) {
        const t = this.world[ty][tx];
        // Can only place on passable grass, snow, desert, sand tiles, or cave floor
        if (!isSolid(t.type) && t.type !== TileType.Water) {
          let placedTile = TileType.CraftingTable;
          if (item.type === ItemType.FurnaceItem) placedTile = TileType.Furnace;
          if (item.type === ItemType.ChestItem) placedTile = TileType.Chest;
          if (item.type === ItemType.CampfireItem) placedTile = TileType.Campfire;
          if (item.type === ItemType.WoodBlock) placedTile = TileType.WoodBlock;
          if (item.type === ItemType.StoneBlock) placedTile = TileType.StoneBlock;
          if (item.type === ItemType.DoorItem) placedTile = TileType.Door;
          if (item.type === ItemType.TorchItem) placedTile = TileType.Torch;

          const blockHealth = RESOURCE_TILE_HEALTH[placedTile] ?? 3;
          this.world[ty][tx] = { ...t, type: placedTile, health: blockHealth, maxHealth: blockHealth };
          this.markDirty(ty, tx);
          item.count--;
          if (item.count <= 0) this.player.inventory[slotIndex] = null;
          SFX.place();
          this.onUIUpdate?.();
        }
      }
    }
  }

  static RARITY_ORDER: Rarity[] = [Rarity.Common, Rarity.Rare, Rarity.Epic, Rarity.Legendary, Rarity.Mythic];
  rarityRank(r: Rarity): number { return GameEngine.RARITY_ORDER.indexOf(r); }

  // Shared by crafting and item pickup: equips a weapon/armor piece from the inventory,
  // showing a small toast so the player knows it happened automatically.
  // - force=true (crafting): always equip — the player deliberately made this item.
  // - force=false (picking loot up off the ground): only equip if the slot is empty or the
  //   new item is the same rarity or better, so walking over a common drop doesn't silently
  //   downgrade gear the player is already happy with.
  autoEquip(type: ItemType, rarity: Rarity, force: boolean) {
    const slot = this.getEquipSlot(type);
    if (!slot) return;
    if (slot === 'weapon' && !isCombatWeapon(type)) return; // gathering tools: never auto-swap
    const current = this.player.equipment[slot];
    if (!force && current && this.rarityRank(rarity) < this.rarityRank(current.rarity)) return;
    if (current && current.type === type && current.rarity === rarity) return; // already equipped
    const idx = this.player.inventory.findIndex(i => i && i.type === type && i.rarity === rarity);
    if (idx < 0) return;
    this.equipItem(idx);
    const icon = slot === 'weapon' ? '🗡️' : slot === 'helm' ? '⛑️' : slot === 'chest' ? '🛡️' : '💍';
    this.addToast(`${icon} Đã trang bị ${ITEM_NAMES[type] || type}!`, '#ffe060');
  }

  getEquipSlot(type: ItemType): keyof Player['equipment'] | null {
    if ([ItemType.WoodSword, ItemType.IronSword, ItemType.GoldSword, ItemType.CrystalSword, ItemType.Sword,
      ItemType.WoodAxe, ItemType.IronAxe, ItemType.GoldAxe,
      ItemType.WoodPickaxe, ItemType.IronPickaxe, ItemType.GoldPickaxe,
      ItemType.WoodHoe, ItemType.IronHoe, ItemType.GoldHoe,
      ItemType.WoodHammer, ItemType.IronHammer, ItemType.GoldHammer,
      ItemType.WoodBow, ItemType.WoodShield, ItemType.Bomb, ItemType.Gun, ItemType.MagicWand, ItemType.FishingRod].includes(type)) return 'weapon';
    if ([ItemType.LeatherHelm, ItemType.IronHelm, ItemType.GoldHelm].includes(type)) return 'helm';
    if ([ItemType.LeatherChest, ItemType.IronChest, ItemType.GoldChest].includes(type)) return 'chest';
    if ([ItemType.RubyRing, ItemType.SapphireAmulet].includes(type)) return 'accessory';
    return null;
  }

  equipItem(slotIndex: number) {
    const item = this.player.inventory[slotIndex];
    if (!item) return;
    const slot = this.getEquipSlot(item.type);
    if (!slot) return;
    const prev = this.player.equipment[slot];
    this.player.equipment[slot] = { ...item, count: 1 };
    item.count--;
    if (item.count <= 0) this.player.inventory[slotIndex] = null;
    if (prev) this.giveItem(prev.type, 1, prev.rarity);
    this.recalcStats();
    SFX.equip();
    // Visible confirmation — without this, switching weapons via the hotbar/inventory had
    // no on-screen feedback (only a sound), so it looked like nothing happened.
    const icon = slot === 'weapon' ? '🗡️' : slot === 'helm' ? '⛑️' : slot === 'chest' ? '🛡️' : '💍';
    this.addToast(`${icon} Đã trang bị ${ITEM_NAMES[item.type] || item.type}!`, '#ffe060');
    this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: `${icon} Đã trang bị!`, life: 1000, color: '#ffe060' });
  }

  recalcStats() {
    let atk = 1 + this.player.toolLevel;
    let def = 0;
    const eq = this.player.equipment;
    if (eq.weapon) {
      const w = eq.weapon.type;
      if (w === ItemType.WoodSword) atk += 1;
      else if (w === ItemType.IronSword) atk += 3;
      else if (w === ItemType.GoldSword) atk += 5;
      else if (w === ItemType.CrystalSword) atk += 8;
      else if (w === ItemType.Sword) atk += 10 + Math.floor(this.player.skills[SkillTree.Combat] * 2);
      else if (w === ItemType.WoodAxe) atk += 1;
      else if (w === ItemType.IronAxe) atk += 2;
      else if (w === ItemType.GoldAxe) atk += 4;
      else if (w === ItemType.WoodHammer) atk += 2;
      else if (w === ItemType.IronHammer) atk += 4;
      else if (w === ItemType.GoldHammer) atk += 6;
      else if (w === ItemType.WoodHoe) atk += 1;
      else if (w === ItemType.IronHoe) atk += 2;
      else if (w === ItemType.GoldHoe) atk += 3;
      else if (w === ItemType.MagicWand) atk += 15;
      else if (w === ItemType.WoodBow) atk += 6;
      else if (w === ItemType.Bomb) atk += 12;
      else if (w === ItemType.Gun) atk += 15;
      if (eq.weapon.upgradeLevel) {
        atk += eq.weapon.upgradeLevel * 2; // +2 atk power per upgrade level
      }
    }
    if (eq.helm) {
      if (eq.helm.type === ItemType.LeatherHelm) def += 1;
      else if (eq.helm.type === ItemType.IronHelm) def += 2;
      else if (eq.helm.type === ItemType.GoldHelm) def += 3;
      if (eq.helm.upgradeLevel) {
        def += eq.helm.upgradeLevel; // +1 def per upgrade level
      }
    }
    if (eq.chest) {
      if (eq.chest.type === ItemType.LeatherChest) def += 2;
      else if (eq.chest.type === ItemType.IronChest) def += 4;
      else if (eq.chest.type === ItemType.GoldChest) def += 6;
      if (eq.chest.upgradeLevel) {
        def += eq.chest.upgradeLevel * 2; // +2 def per upgrade level
      }
    }
    if (eq.accessory) {
      if (eq.accessory.type === ItemType.RubyRing) atk += 3;
      else if (eq.accessory.type === ItemType.SapphireAmulet) def += 3;
      if (eq.accessory.upgradeLevel) {
        atk += eq.accessory.upgradeLevel;
        def += eq.accessory.upgradeLevel;
      }
    }
    atk += Math.floor(this.player.skills[SkillTree.Combat]);
    if (this.player.strengthBuffTimer > 0) atk += 5;

    // Apply Title boosts if equipped
    if (this.player.selectedTitle) {
      const title = this.player.selectedTitle;
      if (title === 'Dũng Sĩ Diệt Rồng') {
        atk += 5;
      } else if (title === 'Thợ Săn Cổ Đại') {
        atk += 8;
      } else if (title === 'Kiến Trúc Sư Trưởng') {
        def += 6;
      } else if (title === 'Huyền Thoại Bất Tử') {
        atk += 10;
        def += 10;
      } else if (title === 'Nhà Sưu Tầm') {
        atk += 3;
        def += 3;
      } else if (title === 'Bất Tử') {
        // Handled in maxHealth calculation, but let's also give a small defensive bonus
        def += 4;
      }
    }

    // Apply Pet passive combat boosts
    if (this.player.hasPet && this.player.petType) {
      if (this.player.petType === 'wolf') {
        atk += 3 + Math.floor(this.player.petLevel / 2);
      } else if (this.player.petType === 'baby_dragon') {
        atk += 4 + Math.floor(this.player.petLevel / 2);
      }
    }

    this.player.attackPower = atk;
    this.player.defense = def;
    // Check full iron achievement
    if (eq.helm?.type === ItemType.IronHelm && eq.chest?.type === ItemType.IronChest) {
      this.checkAchievement('full_iron', true);
    }
  }

  checkAchievement(id: string, condition: boolean) {
    if (!condition) return;
    const a = this.achievements.find(a => a.id === id);
    if (a && !a.unlocked) {
      a.unlocked = true;
      this.achievementQueue.push(a);
      SFX.achievement();
    }
  }

  handleWeeklyQuestProgress(id: string, amount: number) {
    if (!this.player.weeklyQuests) {
      this.player.weeklyQuests = [
        { id: 'wq_wood', desc: 'Chặt 200 Gỗ', progress: 0, target: 200, claimed: false, rewardCoins: 150 },
        { id: 'wq_ore', desc: 'Khai thác 100 Quặng Sắt/Vàng/Than', progress: 0, target: 100, claimed: false, rewardCoins: 200 },
        { id: 'wq_boss', desc: 'Đánh bại 3 Boss bất kỳ', progress: 0, target: 3, claimed: false, rewardCoins: 400 }
      ];
    }
    const q = this.player.weeklyQuests.find(quest => quest.id === id);
    if (q && !q.claimed) {
      q.progress = Math.min(q.target, q.progress + amount);
      if (q.progress >= q.target && q.progress - amount < q.target) {
        this.addToast(`🎉 Thử thách tuần hoàn thành: ${q.desc}!`, '#4ae0a0');
      }
      this.onUIUpdate?.();
    }
  }

  upgradeEquipment(slot: 'weapon' | 'helm' | 'chest' | 'accessory') {
    const item = this.player.equipment[slot];
    if (!item) {
      this.addToast('Hãy trang bị vật phẩm trước!', '#fff');
      return;
    }
    const currentLvl = item.upgradeLevel || 0;
    if (currentLvl >= 10) {
      this.addToast('Vật phẩm đã đạt cấp tối đa +10!', '#ffe060');
      return;
    }

    // Determine cost
    const coinsCost = 10 + currentLvl * 10;
    let reqType = ItemType.Wood;
    if (item.type.includes('Gold')) reqType = ItemType.Gold;
    else if (item.type.includes('Iron')) reqType = ItemType.Iron;
    else if (item.type.includes('Crystal') || item.type === ItemType.MagicWand) reqType = ItemType.Crystal;
    else if (item.type.includes('Ruby') || item.type === ItemType.Sword) reqType = ItemType.Ruby;
    else if (item.type.includes('Sapphire')) reqType = ItemType.Sapphire;
    else if (item.type.includes('Leather')) reqType = ItemType.Plank;

    const reqCount = 3 + currentLvl * 2;

    const haveCoins = this.player.coins;
    const haveRes = this.countItem(reqType);

    if (haveCoins < coinsCost) {
      this.addToast(`Không đủ Xu! Cần ${coinsCost} Xu.`, '#ff4444');
      return;
    }
    if (haveRes < reqCount) {
      const resName = ITEM_NAMES[reqType] || reqType;
      this.addToast(`Không đủ nguyên liệu! Cần ${reqCount} ${resName}.`, '#ff4444');
      return;
    }

    // Deduct cost
    this.player.coins -= coinsCost;
    this.removeItem(reqType, reqCount);

    // Roll success
    // +1, +2, +3: 100% success
    // +4, +5: 80% success
    // +6, +7: 65% success
    // +8, +9, +10: 50% success
    const successChance = currentLvl < 3 ? 1.0 : currentLvl < 5 ? 0.8 : currentLvl < 7 ? 0.65 : 0.5;
    const roll = Math.random();
    const isSuccess = roll < successChance;

    if (isSuccess) {
      item.upgradeLevel = currentLvl + 1;
      this.addToast(`✨ Cường hóa thành công! ${ITEM_NAMES[item.type]} +${item.upgradeLevel}`, '#5aff7a');
      SFX.levelUp();
      this.recalcStats();
      this.spawnParticles(this.player.x + 8, this.player.y + 8, 25, '#ffe060', 3, 'sparkle');
    } else {
      // downgrade risk starting from +5
      if (currentLvl >= 5 && Math.random() < 0.4) {
        item.upgradeLevel = currentLvl - 1;
        this.addToast(`💥 Cường hóa thất bại! Vật phẩm bị giảm cấp xuống +${item.upgradeLevel}`, '#ffaa33');
      } else {
        this.addToast(`💥 Cường hóa thất bại! Cấp vật phẩm giữ nguyên +${currentLvl}`, '#ff4444');
      }
      SFX.hurt();
      this.spawnParticles(this.player.x + 8, this.player.y + 8, 15, '#ff4444', 3);
      this.recalcStats();
    }

    this.onUIUpdate?.();
    this.autoSave();
  }

  spinLuckyWheelPaid() {
    if (this.player.coins < 15) {
      this.addToast('Không đủ Xu! Cần 15 Xu để quay.', '#ff4444');
      return null;
    }
    this.player.coins -= 15;
    this.onUIUpdate?.();
    this.autoSave();

    // Define slices
    const weights = [20, 10, 20, 10, 5, 15, 15, 5];
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let rand = Math.random() * totalWeight;
    let winningIndex = 0;
    for (let i = 0; i < weights.length; i++) {
      rand -= weights[i];
      if (rand <= 0) {
        winningIndex = i;
        break;
      }
    }
    return winningIndex;
  }

  claimSpinPrizePaid(index: number) {
    const slices = [
      { name: '5 Quặng Sắt', type: 'item', target: ItemType.Iron, count: 5 },
      { name: '50 Xu', type: 'coins', count: 50 },
      { name: '10 Gỗ', type: 'item', target: ItemType.Wood, count: 10 },
      { name: '3 Hồng Ngọc', type: 'item', target: ItemType.Ruby, count: 3 },
      { name: '1 Trượng Phép', type: 'item', target: ItemType.MagicWand, count: 1 },
      { name: '3 Thuốc Tốc Độ', type: 'item', target: ItemType.SpeedPotion, count: 3 },
      { name: '3 Thuốc Hồi Máu', type: 'item', target: ItemType.HealthPotion, count: 3 },
      { name: '1 Phù Điêu Sapphire', type: 'item', target: ItemType.SapphireAmulet, count: 1 },
    ];

    const prize = slices[index];
    if (prize.type === 'coins') {
      this.player.coins += prize.count;
      this.damageNumbers.push({ x: this.player.x + 8, y: this.player.y - 12, text: `+${prize.count} Xu`, life: 1200, color: '#ffd700' });
    } else if (prize.type === 'item' && prize.target) {
      this.giveItem(prize.target, prize.count, prize.count === 1 ? Rarity.Rare : Rarity.Common);
      this.damageNumbers.push({ x: this.player.x + 8, y: this.player.y - 12, text: `+${prize.count} ${ITEM_NAMES[prize.target]}`, life: 1200, color: '#5aff7a' });
    }

    SFX.achievement();
    this.spawnParticles(this.player.x + 8, this.player.y + 8, 20, '#ffd700', 3, 'sparkle');
    this.onUIUpdate?.();
    this.autoSave();
  }

  // Thrown-bomb explosion: deals falloff splash damage to every enemy/animal in radius,
  // reusing the same kill/loot/boss-reward flow as a direct hit.
  explodeBomb(x: number, y: number, damage: number) {
    const RADIUS = 46;
    SFX.hit();
    this.screenShake = { timer: SCREEN_SHAKE_DURATION, intensity: SCREEN_SHAKE_INTENSITY * 1.5 };
    this.spawnParticles(x, y, 22, '#ff8800', 4);
    this.spawnParticles(x, y, 12, '#ffdd44', 3);
    this.spawnParticles(x, y, 8, '#666', 2.5);

    for (const enemy of this.enemies) {
      const ecx = enemy.x + enemy.w / 2, ecy = enemy.y + enemy.h / 2;
      const dist = Math.hypot(ecx - x, ecy - y);
      if (dist >= RADIUS) continue;
      const falloff = 1 - dist / RADIUS;
      const dmg = Math.max(1, Math.round(damage * (0.5 + falloff * 0.5)));
      enemy.health -= dmg;
      enemy.flashTimer = 200;
      const angle = Math.atan2(ecy - y, ecx - x);
      enemy.knockbackX = Math.cos(angle) * (enemy.isBoss ? 3 : 7);
      enemy.knockbackY = Math.sin(angle) * (enemy.isBoss ? 3 : 7);
      this.spawnParticles(ecx, ecy, 4, '#fff', 2);
      this.damageNumbers.push({ x: ecx, y: ecy - 10, text: `-${dmg}`, life: 600, color: '#ff8800' });

      if (enemy.health <= 0) {
        SFX.enemyDeath();
        this.player.score += enemy.scoreValue;
        this.addXP(enemy.xpValue);
        this.player.skills[SkillTree.Combat] = Math.min(10, this.player.skills[SkillTree.Combat] + 0.05);
        this.spawnParticles(ecx, ecy, 15, enemy.type === 'slime' ? '#5acc5a' : '#ddd', 3);

        for (const loot of enemy.lootTable) {
          if (Math.random() < loot.chance) {
            this.droppedItems.push(this.makeDrop(ecx - 4 + Math.random() * 8, ecy - 4 + Math.random() * 8, loot.type, 1 + Math.floor(Math.random() * 3), loot.rarity));
          }
        }
        if (Math.random() < 0.25) this.droppedItems.push(this.makeDrop(ecx, ecy, ItemType.Heart, 1));
        if (enemy.type !== 'slime' && Math.random() < 0.3) this.droppedItems.push(this.makeDrop(ecx, ecy, ItemType.RawMeat, 1));
        this.bloodMoonBonusDrop(ecx, ecy, enemy.isBoss);

        this.damageNumbers.push({ x: ecx, y: ecy - 20, text: `+${enemy.scoreValue}`, life: 800, color: '#ffdd44' });
        this.checkAchievement('first_kill', true);
        this.trackDailyProgress('kill', 1);
        this.recordBestiaryKill(enemy.type);
        if (enemy.isBoss) {
          this.checkAchievement('boss_kill', true);
          if (enemy.type === 'frost_titan' || enemy.type === 'shadow_lord') this.checkAchievement('boss_kill2', true);
          if (enemy.type === 'dinosaur' || enemy.type === 'three_headed_dragon') this.checkAchievement('boss_kill3', true);
          this.giveItem(ItemType.Sword, 1, Rarity.Legendary);
          this.autoEquip(ItemType.Sword, Rarity.Legendary, false);
          this.damageNumbers.push({ x: ecx, y: ecy - 30, text: '⚔️ Sword awarded!', life: 2000, color: '#f8f' });
          const tx = Math.floor(ecx / TILE_SIZE);
          const ty = Math.floor(ecy / TILE_SIZE);
          if (tx >= 0 && tx < WORLD_WIDTH && ty >= 0 && ty < WORLD_HEIGHT) {
            this.world[ty][tx] = { ...this.world[ty][tx], type: TileType.Chest, health: 0, maxHealth: 0, regrowTimer: 0, regrowType: null };
            this.markDirty(ty, tx);
            this.spawnParticles(ecx, ecy, 20, '#d4b440', 4);
          }
        }
      }
    }
    this.enemies = this.enemies.filter(e => e.health > 0);

    for (const animal of this.animals) {
      const acx = animal.x + animal.w / 2, acy = animal.y + animal.h / 2;
      const dist = Math.hypot(acx - x, acy - y);
      if (dist >= RADIUS) continue;
      const falloff = 1 - dist / RADIUS;
      const dmg = Math.max(1, Math.round(damage * (0.5 + falloff * 0.5)));
      animal.health -= dmg;
      animal.flashTimer = 200;
      this.spawnParticles(acx, acy, 3, '#fff', 1.5);
      this.damageNumbers.push({ x: acx, y: acy - 10, text: `-${dmg}`, life: 600, color: '#ff4444' });
      if (animal.health <= 0) {
        SFX.enemyDeath();
        const s = ANIMAL_STATS[animal.type];
        this.player.score += s.scoreValue;
        this.addXP(Math.ceil(s.scoreValue / 2));
        this.spawnParticles(acx, acy, 10, '#c06040', 3);
        const meatCount = s.meatMin + Math.floor(Math.random() * (s.meatMax - s.meatMin + 1));
        this.droppedItems.push(this.makeDrop(animal.x, animal.y, ItemType.RawMeat, meatCount, Rarity.Common));
        this.damageNumbers.push({ x: animal.x, y: animal.y - 20, text: `+${s.scoreValue}`, life: 800, color: '#ffdd44' });
        this.recordBestiaryKill(animal.type);
      }
    }
    this.animals = this.animals.filter(a => a.health > 0);
  }

  attack(targetDx?: number, targetDy?: number) {
    if (this.player.attackCooldown > 0 || this.state !== GameState.Playing) return;
    if (this.isAnyPanelOpen()) return;
    // Combo
    const now = Date.now();
    if (now - (this.player.lastAttackTime || 0) < 500) {
      this.player.comboCount = (this.player.comboCount || 0) + 1;
    } else {
      this.player.comboCount = 1;
    }
    this.player.lastAttackTime = now;

    this.player.isAttacking = true;
    this.player.attackTimer = 200;
    this.player.attackCooldown = ATTACK_COOLDOWN;
    SFX.attack();

    const cx = this.player.x + this.player.w / 2, cy = this.player.y + this.player.h / 2;
    let ax = cx, ay = cy;
    let projVx = 0, projVy = 0;

    // Determine attack angle/direction
    let hasTargetDir = false;
    let angle = 0;

    // 1. If explicit targetDx/targetDy are supplied (e.g. from mouse click)
    if (targetDx !== undefined && targetDy !== undefined && (targetDx !== 0 || targetDy !== 0)) {
      angle = Math.atan2(targetDy, targetDx);
      hasTargetDir = true;
    } 
    // 2. Else if virtual joystick is being touched on mobile
    else if (this.isTouching && (this.touchDir.x !== 0 || this.touchDir.y !== 0)) {
      angle = Math.atan2(this.touchDir.y, this.touchDir.x);
      hasTargetDir = true;
    }

    if (hasTargetDir) {
      projVx = Math.cos(angle) * 3;
      projVy = Math.sin(angle) * 3;
      // Also update player face direction based on angle
      const absX = Math.abs(projVx), absY = Math.abs(projVy);
      if (absX > absY) {
        this.player.direction = projVx > 0 ? Direction.Right : Direction.Left;
      } else {
        this.player.direction = projVy > 0 ? Direction.Down : Direction.Up;
      }
      // Set melee hit box offset
      ax = cx + Math.cos(angle) * ATTACK_RANGE;
      ay = cy + Math.sin(angle) * ATTACK_RANGE;
    } else {
      switch (this.player.direction) {
        case Direction.Up: ay -= ATTACK_RANGE; projVy = -3; break;
        case Direction.Down: ay += ATTACK_RANGE; projVy = 3; break;
        case Direction.Left: ax -= ATTACK_RANGE; projVx = -3; break;
        case Direction.Right: ax += ATTACK_RANGE; projVx = 3; break;
      }
    }
    const comboBonus = 1 + (Math.min(this.player.comboCount, 3) - 1) * 0.2;
    const damage = this.player.attackPower * comboBonus;

    const w = this.player.equipment.weapon?.type;
    
    // Projectile Weapons
    if (w === ItemType.WoodBow || w === ItemType.Gun || w === ItemType.MagicWand || w === ItemType.Bomb) {
       let pType: 'arrow' | 'bullet' | 'magic' | 'bomb' = 'arrow';
       let spdMult = 1;
       if (w === ItemType.Gun) { pType = 'bullet'; spdMult = 2.5; }
       if (w === ItemType.MagicWand) { pType = 'magic'; spdMult = 1.5; }
       if (w === ItemType.Bomb) { pType = 'bomb'; spdMult = 0.9; }
       
       this.projectiles.push({
         x: cx, y: cy, vx: projVx * spdMult, vy: projVy * spdMult,
         damage, life: pType === 'bomb' ? 700 : 1000, type: pType, owner: 'player'
       });

       // Allow chopping trees and mining rocks when standing close with projectile weapons too
       const ptx = Math.floor(ax / TILE_SIZE);
       const pty = Math.floor(ay / TILE_SIZE);
       if (ptx >= 0 && ptx < WORLD_WIDTH && pty >= 0 && pty < WORLD_HEIGHT) {
         const tile = this.world[pty][ptx];
         if (isMineable(tile.type)) {
           this.interactWithTile(ptx, pty, damage);
         }
       }

       // Consume stamina
       this.player.stamina = Math.max(0, this.player.stamina - (pType === 'bomb' ? 6 : 2));
       return;
    }

    // Hit enemies
    let hitEnemy = false;
    for (const enemy of this.enemies) {
      const ecx = enemy.x + enemy.w / 2, ecy = enemy.y + enemy.h / 2;
      const dist = Math.sqrt((ecx - ax) ** 2 + (ecy - ay) ** 2);
      if (dist < ATTACK_RANGE + (enemy.isBoss ? 8 : 0)) {
        hitEnemy = true;
        enemy.health -= damage;
        enemy.flashTimer = 200;
        SFX.hit();
        const angle = Math.atan2(ecy - cy, ecx - cx);
        enemy.knockbackX = Math.cos(angle) * (enemy.isBoss ? 2 : 5);
        enemy.knockbackY = Math.sin(angle) * (enemy.isBoss ? 2 : 5);
        this.screenShake = { timer: SCREEN_SHAKE_DURATION * 0.5, intensity: SCREEN_SHAKE_INTENSITY * 0.5 };
        this.spawnParticles(ecx, ecy, 5, '#fff', 2);
        this.spawnParticles(ecx, ecy, 3, '#e44', 2);
        this.damageNumbers.push({ x: ecx, y: ecy - 10, text: `-${damage}`, life: 600, color: damage >= 5 ? '#ff8800' : '#ff4444' });
        if (this.player.comboCount > 0 && this.player.comboCount % 5 === 0) {
          this.damageNumbers.push({ x: ecx, y: ecy - 22, text: `⚔️ COMBO x${this.player.comboCount}!`, life: 750, color: '#ffdd44' });
          this.spawnParticles(ecx, ecy, 8, '#ffdd44', 3, 'sparkle');
        }

        if (enemy.health <= 0) {
          SFX.enemyDeath();
          this.player.score += enemy.scoreValue;
          this.addXP(enemy.xpValue);
          if (this.player.hasPet) this.grantPetXp(5);
          this.player.skills[SkillTree.Combat] = Math.min(10, this.player.skills[SkillTree.Combat] + 0.05);
          this.spawnParticles(ecx, ecy, 15, enemy.type === 'slime' ? '#5acc5a' : '#ddd', 3);
          this.screenShake = { timer: SCREEN_SHAKE_DURATION, intensity: enemy.isBoss ? SCREEN_SHAKE_INTENSITY * 2 : SCREEN_SHAKE_INTENSITY };

          // Drop loot
          for (const loot of enemy.lootTable) {
            if (Math.random() < loot.chance) {
              this.droppedItems.push(this.makeDrop(ecx - 4 + Math.random() * 8, ecy - 4 + Math.random() * 8, loot.type, 1 + Math.floor(Math.random() * 3), loot.rarity));
            }
          }
          if (Math.random() < 0.25) this.droppedItems.push(this.makeDrop(ecx, ecy, ItemType.Heart, 1));
          if (enemy.type !== 'slime' && Math.random() < 0.3) this.droppedItems.push(this.makeDrop(ecx, ecy, ItemType.RawMeat, 1));
          this.bloodMoonBonusDrop(ecx, ecy, enemy.isBoss);

          this.damageNumbers.push({ x: ecx, y: ecy - 20, text: `+${enemy.scoreValue}`, life: 800, color: '#ffdd44' });
          this.checkAchievement('first_kill', true);
          this.trackDailyProgress('kill', 1);
          this.recordBestiaryKill(enemy.type);
          if (enemy.isBoss) {
            this.checkAchievement('boss_kill', true);
            if (enemy.type === 'frost_titan' || enemy.type === 'shadow_lord') this.checkAchievement('boss_kill2', true);
            if (enemy.type === 'dinosaur' || enemy.type === 'three_headed_dragon') this.checkAchievement('boss_kill3', true);
            this.giveItem(ItemType.Sword, 1, Rarity.Legendary);
            this.autoEquip(ItemType.Sword, Rarity.Legendary, false);
            this.damageNumbers.push({ x: ecx, y: ecy - 30, text: '⚔️ Sword awarded!', life: 2000, color: '#f8f' });
            // Spawn a chest right where the boss died
            const tx = Math.floor(ecx / TILE_SIZE);
            const ty = Math.floor(ecy / TILE_SIZE);
            if (tx >= 0 && tx < WORLD_WIDTH && ty >= 0 && ty < WORLD_HEIGHT) {
              this.world[ty][tx] = { ...this.world[ty][tx], type: TileType.Chest, health: 0, maxHealth: 0, regrowTimer: 0, regrowType: null };
              this.markDirty(ty, tx);
              this.spawnParticles(ecx, ecy, 20, '#d4b440', 4);
            }
          }
        }
      }
    }
    this.enemies = this.enemies.filter(e => e.health > 0);

    // Hit animals (huntable for meat)
    for (const animal of this.animals) {
      const acx = animal.x + animal.w / 2, acy = animal.y + animal.h / 2;
      const dist = Math.sqrt((acx - ax) ** 2 + (acy - ay) ** 2);
      if (dist < ATTACK_RANGE) {
        hitEnemy = true;
        animal.health -= damage;
        animal.flashTimer = 200;
        SFX.hit();
        const angle = Math.atan2(acy - cy, acx - cx);
        animal.knockbackX = Math.cos(angle) * 5;
        animal.knockbackY = Math.sin(angle) * 5;
        this.spawnParticles(acx, acy, 4, '#fff', 1.5);
        this.damageNumbers.push({ x: acx, y: acy - 10, text: `-${damage}`, life: 600, color: '#ff4444' });

        if (animal.health <= 0) {
          SFX.enemyDeath();
          const s = ANIMAL_STATS[animal.type];
          this.player.score += s.scoreValue;
          this.addXP(Math.ceil(s.scoreValue / 2));
          this.spawnParticles(acx, acy, 10, '#c06040', 3);
          const meatCount = s.meatMin + Math.floor(Math.random() * (s.meatMax - s.meatMin + 1));
          this.droppedItems.push(this.makeDrop(acx - 4 + Math.random() * 8, acy - 4 + Math.random() * 8, ItemType.RawMeat, meatCount, Rarity.Common));
          this.damageNumbers.push({ x: acx, y: acy - 20, text: `+${s.scoreValue}`, life: 800, color: '#ffdd44' });
          this.recordBestiaryKill(animal.type);
        }
      }
    }
    this.animals = this.animals.filter(a => a.health > 0);

    // Hit tiles
    if (!hitEnemy) {
      this.interactWithTile(Math.floor(ax / TILE_SIZE), Math.floor(ay / TILE_SIZE), damage);
    }
    this.spawnParticles(ax, ay, 3, 'rgba(255,255,255,0.6)', 1.5);
    // Consume stamina
    this.player.stamina = Math.max(0, this.player.stamina - 2);
  }

  // Dodge/roll: instant burst of speed + brief invincibility, with immediate
  // sound + particle + screen-shake feedback so every tap feels satisfying.
  dodge() {
    if (this.state !== GameState.Playing) return;
    if (this.showInventory || this.showMap || this.showSkills || this.showCrafting || this.dialogNPC) return;
    if (this.isDodging || this.dodgeCooldown > 0) return;
    if (this.player.stamina < 8) {
      // Not enough stamina: still give a light "denied" cue so the tap never feels dead.
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 10, text: 'Hết sức!', life: 500, color: '#e0a04a' });
      return;
    }

    // Dodge in the direction currently held; fall back to facing direction if standing still.
    let dx = 0, dy = 0;
    if (this.keys.has('ArrowUp') || this.keys.has('w') || this.keys.has('W')) dy -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('s') || this.keys.has('S')) dy += 1;
    if (this.keys.has('ArrowLeft') || this.keys.has('a') || this.keys.has('A')) dx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('d') || this.keys.has('D')) dx += 1;
    if (this.isTouching) { dx += this.touchDir.x; dy += this.touchDir.y; }
    const mag = Math.sqrt(dx * dx + dy * dy);
    if (mag > 0.1) { dx /= mag; dy /= mag; }
    else {
      switch (this.player.direction) {
        case Direction.Up: dy = -1; break;
        case Direction.Down: dy = 1; break;
        case Direction.Left: dx = -1; break;
        case Direction.Right: dx = 1; break;
      }
    }

    this.isDodging = true;
    this.dodgeTimer = 220;
    this.dodgeCooldown = this.dodgeCooldownMax;
    this.dodgeDirX = dx; this.dodgeDirY = dy;
    this.player.invincibleTimer = Math.max(this.player.invincibleTimer, 320);
    this.player.stamina = Math.max(0, this.player.stamina - 8);

    // Immediate juice: sound, vibration, dust burst, tiny screen shake.
    SFX.dodge();
    const cx = this.player.x + this.player.w / 2, cy = this.player.y + this.player.h / 2;
    this.spawnParticles(cx, cy, 10, 'rgba(230,230,230,0.8)', 2.2);
    this.screenShake = { timer: 80, intensity: 1.5 };
  }

  // Jump: a pure fun/juice action (this is a top-down game, so it's a cosmetic
  // hop rather than a platformer jump) — instant cheerful sound + squash/stretch
  // arc + landing dust, cheap enough to spam so every tap feels alive.
  jump() {
    if (this.state !== GameState.Playing) return;
    if (this.showInventory || this.showMap || this.showSkills || this.showCrafting || this.dialogNPC) return;
    if (this.isJumping || this.jumpCooldown > 0) return;

    this.isJumping = true;
    this.jumpTimer = this.jumpMax;
    this.jumpCooldown = this.jumpCooldownMax;
    SFX.jump();
    this.spawnParticles(this.player.x + this.player.w / 2, this.player.y + this.player.h, 4, 'rgba(255,255,255,0.5)', 1);
  }

  updateJump(dt: number) {
    if (this.jumpCooldown > 0) this.jumpCooldown = Math.max(0, this.jumpCooldown - dt);
    if (!this.isJumping) { this.jumpOffset = 0; return; }
    this.jumpTimer -= dt;
    const progress = 1 - Math.max(0, this.jumpTimer) / this.jumpMax;
    const JUMP_HEIGHT = 10;
    this.jumpOffset = Math.sin(Math.min(1, progress) * Math.PI) * JUMP_HEIGHT;
    if (this.jumpTimer <= 0) {
      this.isJumping = false;
      this.jumpOffset = 0;
      // Landing: soft thud + a puff of dust right under the player's feet.
      SFX.land();
      const cx = this.player.x + this.player.w / 2, cy = this.player.y + this.player.h;
      this.spawnParticles(cx, cy, 8, 'rgba(220,200,160,0.7)', 1.6);
    }
  }

  interactWithTile(tileX: number, tileY: number, damage: number = 0) {
    if (tileX < 0 || tileX >= WORLD_WIDTH || tileY < 0 || tileY >= WORLD_HEIGHT) return;
    const tile = this.world[tileY][tileX];
    const tpx = tileX * TILE_SIZE + TILE_SIZE / 2, tpy = tileY * TILE_SIZE + TILE_SIZE / 2;

    if (tile.type === TileType.Chest) {
      SFX.craft();
      this.recordSoundMemory('chest');
      const lootPool = [ItemType.Coin, ItemType.GoldBar, ItemType.IronBar, ItemType.Crystal, ItemType.Ruby, ItemType.Sapphire, ItemType.GoldSword, ItemType.CrystalSword, ItemType.Sword];
      const rolls = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < rolls; i++) {
        const lt = lootPool[Math.floor(Math.random() * lootPool.length)];
        const r = [ItemType.Sword, ItemType.Ruby].includes(lt) ? Rarity.Legendary : [ItemType.GoldSword, ItemType.CrystalSword, ItemType.Sapphire].includes(lt) ? Rarity.Epic : Rarity.Rare;
        this.droppedItems.push(this.makeDrop(tpx - 4 + (Math.random() - 0.5) * 12, tpy - 4 + (Math.random() - 0.5) * 12, lt, 1, r));
      }
      this.player.score += 15;
      this.addXP(15);
      this.damageNumbers.push({ x: tpx, y: tpy - 10, text: 'Chest opened!', life: 800, color: '#ffdd44' });
      this.spawnParticles(tpx, tpy, 12, '#d4b440', 3);
      this.world[tileY][tileX] = { ...tile, type: TileType.Grass, health: 0, maxHealth: 0, regrowTimer: 0, regrowType: null };
      this.markDirty(tileY, tileX);
    } else if (tile.type === TileType.NPCHouse) {
      this.damageNumbers.push({ x: tpx, y: tpy - 10, text: 'Zzz...', life: 1000, color: '#fff' });
      this.dayTime = DAY_LENGTH * 0.25; // Morning
      this.enemies = this.enemies.filter(e => e.isBoss);
    } else if (tile.type === TileType.CaveEntrance) {
      this.inDungeon = !this.inDungeon;
      this.dungeonLevel = 0;
      const key = `${tileX},${tileY}`;
      const dungeon = DUNGEONS[key] || { name: 'Hang Bí Ẩn', levels: [{ mobs: ['phantom'], boss: 'minotaur', spawnX: 2500, spawnY: 2500 }] };
      const levelData = dungeon.levels[this.dungeonLevel];
      
      this.damageNumbers.push({ x: tpx, y: tpy - 10, text: this.inDungeon ? `Đã vào ${dungeon.name}!` : 'Đã ra ngoài!', life: 1000, color: '#f8f' });
      if (this.inDungeon) {
        this.player.prevX = this.player.x; this.player.prevY = this.player.y;
        this.player.x = levelData.spawnX; this.player.y = levelData.spawnY;
        levelData.mobs.forEach((m: any) => this.enemies.push(this.makeEnemy(m, levelData.spawnX + (Math.random()-0.5)*100, levelData.spawnY + (Math.random()-0.5)*100)));
        this.enemies.push(this.makeEnemy(levelData.boss as any, levelData.spawnX, levelData.spawnY + 100));
      } else {
        this.player.x = this.player.prevX!; this.player.y = this.player.prevY!;
      }
    } else if (this.player.inventory.some(i => i !== null && i.type === ItemType.Seeds) && tile.type === TileType.Farmland) {
      const seedIndex = this.player.inventory.findIndex(i => i !== null && i.type === ItemType.Seeds);
      this.player.inventory.splice(seedIndex, 1);
      this.world[tileY][tileX] = { ...tile, type: TileType.Crop, cropGrowth: 0, health: 10, maxHealth: 10 };
      this.markDirty(tileY, tileX);
      this.spawnParticles(tpx, tpy, 5, '#50a050', 2);
    } else if (tile.type === TileType.MatureCrop) {
      this.world[tileY][tileX] = { ...tile, type: TileType.Farmland, health: 0, maxHealth: 0, regrowTimer: 0, regrowType: null };
      this.markDirty(tileY, tileX);
      this.droppedItems.push(this.makeDrop(tpx, tpy, ItemType.Wheat, 1, Rarity.Common));
      this.spawnParticles(tpx, tpy, 8, '#d0d050', 3);
    } else if (this.player.equipment.weapon && isHoe(this.player.equipment.weapon.type) && (tile.type === TileType.Grass || tile.type === TileType.DarkGrass || tile.type === TileType.SwampGrass || tile.type === TileType.DesertSand)) {
       this.world[tileY][tileX] = { ...tile, type: TileType.Farmland, health: 0, maxHealth: 0, regrowTimer: 0, regrowType: null };
       this.markDirty(tileY, tileX);
       SFX.mine();
       this.spawnParticles(tpx, tpy, 8, '#6a5030', 2);
    } else if (this.player.equipment.weapon && this.player.equipment.weapon.type === ItemType.FishingRod && (tile.type === TileType.Water || tile.type === TileType.FishingSpot)) {
       if (Math.random() < 0.4) {
          const catchType = Math.random() < 0.8 ? ItemType.RawFish : (Math.random() < 0.5 ? ItemType.Sapphire : ItemType.Crystal);
          this.droppedItems.push(this.makeDrop(tpx, tpy, catchType, 1, catchType === ItemType.RawFish ? Rarity.Common : Rarity.Rare));
          this.damageNumbers.push({ x: tpx, y: tpy - 10, text: 'Catch!', life: 800, color: '#3060e0' });
          SFX.craft();
       } else {
          this.damageNumbers.push({ x: tpx, y: tpy - 10, text: 'Nothing...', life: 800, color: '#fff' });
       }
       this.spawnParticles(tpx, tpy, 5, '#3a7ecf', 2);
    } else if (isMineable(tile.type) && damage > 0) {
      const miningBonus = 1 + Math.floor(this.player.skills[SkillTree.Mining]);
      tile.health -= (damage + miningBonus);
      tile.hitWobble = 1.0;
      if (!this.wobblingTiles.some(pos => pos.x === tileX && pos.y === tileY)) {
        this.wobblingTiles.push({ x: tileX, y: tileY });
      }
      this.markDirty(tileY, tileX);
      // Gather combo: back-to-back hits (within 1.1s of each other) ramp up
      // the feedback — more particles, a touch more shake — purely for feel.
      this.gatherCombo = this.gatherComboTimer > 0 ? this.gatherCombo + 1 : 1;
      this.gatherComboTimer = 1100;
      const isTree = [TileType.Tree, TileType.PineTree, TileType.PalmTree, TileType.DeadTree, TileType.FruitTree, TileType.CactusTree, TileType.Bush].includes(tile.type);
      const comboJuice = Math.min(this.gatherCombo, 12);
      this.screenShake = { timer: SCREEN_SHAKE_DURATION * 0.3, intensity: SCREEN_SHAKE_INTENSITY * (0.3 + comboJuice * 0.02) };
      SFX.mine(isTree, this.gatherCombo);
      const pColor = tile.type === TileType.Tree || tile.type === TileType.PineTree || tile.type === TileType.FruitTree ? '#5a3a1a' :
                     tile.type === TileType.GoldOre ? '#d4b440' : tile.type === TileType.CrystalOre ? '#80d0f0' :
                     tile.type === TileType.RubyOre ? '#e03030' : tile.type === TileType.SapphireOre ? '#3060e0' : '#8a8a8a';
      if (isTree) {
        this.recordSoundMemory('chop');
      }
      this.spawnParticles(tpx, tpy, 4 + Math.floor(comboJuice * 0.4), pColor, 2);
      if (isTree) {
        const leafColor = tile.type === TileType.PineTree ? '#1a5a18' : tile.type === TileType.FruitTree ? '#3a8a28' : '#7ab04a';
        this.spawnParticles(tpx, tpy, 2 + Math.floor(Math.random() * 3), leafColor, 2.5, 'leaf');
      } else if ([TileType.GoldOre, TileType.CrystalOre, TileType.RubyOre, TileType.SapphireOre].includes(tile.type)) {
        this.spawnParticles(tpx, tpy, 2 + Math.floor(Math.random() * 3), pColor, 2.3, 'sparkle');
      }
      if (this.gatherCombo > 0 && this.gatherCombo % 5 === 0) {
        this.damageNumbers.push({ x: tpx, y: tpy - 16, text: `🔥 x${this.gatherCombo}`, life: 700, color: '#ffb060' });
        this.spawnParticles(tpx, tpy, 6, '#ffb060', 2.5, 'sparkle');
      }
      // Mining Rush trigger on hits
      if (damage > 0) {
        this.player.miningConsecutiveHits = (this.player.miningConsecutiveHits || 0) + 1;
        if (this.player.miningConsecutiveHits >= 5 && (!this.player.miningRushTimer || this.player.miningRushTimer <= 0)) {
          this.player.miningRushTimer = 10000; // 10s of Mining Rush!
          this.player.miningConsecutiveHits = 0;
          this.damageNumbers.push({ x: this.player.x, y: this.player.y - 20, text: '✨ CƠN SỐT ĐÀO MỎ!', life: 1500, color: '#ffb060' });
          this.spawnParticles(this.player.x + 7, this.player.y + 7, 15, '#ffb060', 2, 'sparkle');
          SFX.achievement();
          this.addToast('✨ Kích hoạt CƠN SỐT ĐÀO MỎ! +30% Tốc chạy & Nhân đôi quặng!', '#ffb060');
        }
      }

      if (tile.health <= 0) {
        // Mining Rush double drops bonus!
        const isMiningRushActive = !!(this.player.miningRushTimer && this.player.miningRushTimer > 0);
        const dropType = TILE_DROP[tile.type];
        if (dropType) {
          let cnt = 1 + Math.floor(Math.random() * 2) + Math.floor(this.player.skills[SkillTree.Mining] * 0.2);
          if (isMiningRushActive) cnt *= 2; // Double resource drops!

          for (let i = 0; i < cnt; i++) {
            const r = tile.type === TileType.CrystalOre || tile.type === TileType.RubyOre || tile.type === TileType.SapphireOre ? Rarity.Rare : Rarity.Common;
            this.droppedItems.push(this.makeDrop(tpx - 4 + (Math.random() - 0.5) * 12, tpy - 4 + (Math.random() - 0.5) * 12, dropType, 1, r));
          }
        }

        // Weekly challenges updates
        if (isTree) {
          this.handleWeeklyQuestProgress('wq_wood', 1);
        } else if (dropType === ItemType.Iron || dropType === ItemType.Gold || dropType === ItemType.Coal || dropType === ItemType.Crystal || dropType === ItemType.Ruby || dropType === ItemType.Sapphire) {
          this.handleWeeklyQuestProgress('wq_ore', 1);
        }

        const ts = tile.type === TileType.GoldOre ? 25 : tile.type === TileType.IronOre ? 15 :
                   tile.type === TileType.CrystalOre ? 35 : tile.type === TileType.RubyOre ? 50 :
                   tile.type === TileType.SapphireOre ? 50 : tile.type === TileType.Rock ? 10 : 5;
        this.player.score += ts; this.addXP(ts);
        this.player.skills[SkillTree.Mining] = Math.min(10, this.player.skills[SkillTree.Mining] + 0.05);
        this.damageNumbers.push({ x: tpx, y: tpy - 10, text: `+${ts}`, life: 600, color: '#ffdd44' });
        this.spawnParticles(tpx, tpy, 12, pColor, 3);
        if (isTree) {
          const leafColor = tile.type === TileType.PineTree ? '#1a5a18' : tile.type === TileType.FruitTree ? '#3a8a28' : '#7ab04a';
          this.spawnParticles(tpx, tpy, 10, leafColor, 3.2, 'leaf');
        } else if ([TileType.GoldOre, TileType.CrystalOre, TileType.RubyOre, TileType.SapphireOre].includes(tile.type)) {
          this.spawnParticles(tpx, tpy, 8, pColor, 3.2, 'sparkle');
        }
        this.screenShake = { timer: SCREEN_SHAKE_DURATION * 0.6, intensity: SCREEN_SHAKE_INTENSITY * 0.6 };
        SFX.mineBreak(isTree, tile.type);
        const groundType = tile.biome === Biome.Snow ? TileType.Snow : tile.biome === Biome.Desert ? TileType.DesertSand :
                           tile.biome === Biome.Swamp ? TileType.SwampGrass : TileType.Grass;
        this.world[tileY][tileX] = { ...tile, type: groundType, health: 0, maxHealth: 0,
          regrowTimer: TREE_REGROW_TIME, regrowType: tile.type, hitWobble: 0 };
        this.markDirty(tileY, tileX);
        this.checkAchievement('first_tree', isTree);
      }
    }
  }

  spawnClouds(cx: number, cy: number) {
    const spread = 900;
    this.clouds = Array.from({ length: CLOUD_COUNT }, () => ({
      x: cx + (Math.random() - 0.5) * spread * 2,
      y: cy + (Math.random() - 0.5) * spread * 2,
      vx: 0.05 + Math.random() * 0.12,
      scale: 1 + Math.random() * 1.6,
      alpha: 0.12 + Math.random() * 0.1,
    }));
  }

  spawnParticles(x: number, y: number, count: number, color: string, size: number, type: Particle['type'] = 'normal') {
    // On "low" graphics quality, cut particle counts roughly in half to keep weaker
    // phones smooth without removing the effect entirely.
    const n = isLowQuality() ? Math.max(1, Math.ceil(count * 0.45)) : count;
    for (let i = 0; i < n; i++) {
      const angle = Math.random() * Math.PI * 2, speed = 0.5 + Math.random() * 2;
      const life = 300 + Math.random() * 300;
      this.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1,
        life, maxLife: life, color, size: size * (0.5 + Math.random()), type });
    }
  }

  spawnAnimal() {
    if (this.animals.length >= MAX_ANIMALS) return;
    const pcx = this.player.x + this.player.w / 2, pcy = this.player.y + this.player.h / 2;
    const angle = Math.random() * Math.PI * 2, dist = 120 + Math.random() * 140;
    const sx = pcx + Math.cos(angle) * dist, sy = pcy + Math.sin(angle) * dist;
    const tileX = Math.floor(sx / TILE_SIZE), tileY = Math.floor(sy / TILE_SIZE);
    if (tileX < 1 || tileX >= WORLD_WIDTH - 1 || tileY < 1 || tileY >= WORLD_HEIGHT - 1) return;
    if (isSolid(this.world[tileY][tileX].type)) return;

    const biome = this.world[tileY][tileX].biome;
    const candidates = (Object.keys(ANIMAL_STATS) as AnimalType[]).filter(t => ANIMAL_STATS[t].biomes.includes(biome));
    if (candidates.length === 0) return;
    const type = candidates[Math.floor(Math.random() * candidates.length)];
    this.animals.push(this.makeAnimal(type, sx - ANIMAL_STATS[type].size / 2, sy - ANIMAL_STATS[type].size / 2));
  }

  spawnEnemy() {
    if (this.enemies.length >= MAX_ENEMIES) return;
    // Only spawn at night
    const phase = this.dayTime / DAY_LENGTH;
    if (!(phase > 0.55 && phase < 0.9)) return;

    const pcx = this.player.x + this.player.w / 2, pcy = this.player.y + this.player.h / 2;
    const angle = Math.random() * Math.PI * 2, dist = 150 + Math.random() * 100;
    const sx = pcx + Math.cos(angle) * dist, sy = pcy + Math.sin(angle) * dist;
    const tileX = Math.floor(sx / TILE_SIZE), tileY = Math.floor(sy / TILE_SIZE);
    if (tileX < 1 || tileX >= WORLD_WIDTH - 1 || tileY < 1 || tileY >= WORLD_HEIGHT - 1) return;
    if (isSolid(this.world[tileY][tileX].type)) return;

    const difficulty = Math.min(this.gameTime / 60000, 1);
    const biome = this.world[tileY][tileX].biome;
    const roll = Math.random();
    let type: EnemyType = 'slime';

    if (biome === Biome.Snow) {
      const pool: EnemyType[] = ['stray', 'vampire', 'skeleton', 'slime'];
      type = pool[Math.floor(Math.random() * pool.length)];
    }
    else if (biome === Biome.Desert) {
      const pool: EnemyType[] = ['husk', 'spider', 'skeleton', 'slime', 'creeper', 'orc'];
      type = pool[Math.floor(Math.random() * pool.length)];
    }
    else if (biome === Biome.Swamp) {
      const pool: EnemyType[] = ['bogged', 'zombie', 'spider', 'witch', 'slime', 'demon', 'drowned', 'guardian'];
      type = pool[Math.floor(Math.random() * pool.length)];
    }
    else if (biome === Biome.Mountains) {
      const pool: EnemyType[] = ['golem', 'wraith', 'skeleton', 'spider', 'creeper', 'silverfish', 'orc'];
      type = pool[Math.floor(Math.random() * pool.length)];
    }
    else { // Forest/Plains/Caves
      const pool: EnemyType[] = ['zombie', 'skeleton', 'spider', 'creeper', 'enderman', 'witch', 'pillager', 'vindicator', 'evoker', 'vex', 'ravager', 'slime', 'bat', 'cave_spider', 'goblin', 'vampire'];
      type = pool[Math.floor(Math.random() * pool.length)];
    }

    const activeBosses = this.enemies.filter(e => e.isBoss).length;

    // Story boss: the very first Dragon Boss, gated behind level/time as before.
    if (!this.bossSpawned && this.gameTime > 120000 && this.player.level >= 5 && activeBosses === 0) {
      type = 'dragon_boss';
      this.bossSpawned = true;
      this.nextBossSpawnTime = this.gameTime + BOSS_RESPAWN_INTERVAL;
      SFX.bossRoar();
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 30, text: '🐉 BOSS INCOMING!', life: 3000, color: '#ff4444' });
      this.screenShake = { timer: 500, intensity: 6 };
    }
    // Recurring world bosses: once the story boss has appeared, more bosses keep
    // showing up periodically (biome-flavored), instead of the game only ever
    // having a single boss the whole run.
    else if (this.bossSpawned && this.gameTime > this.nextBossSpawnTime && activeBosses < MAX_ACTIVE_BOSSES) {
      const bossPool: EnemyType[] = biome === Biome.Snow || biome === Biome.Mountains
        ? ['frost_titan', 'golem', 'wraith']
        : biome === Biome.Swamp || biome === Biome.Desert
        ? ['shadow_lord', 'necromancer', 'minotaur', 'dinosaur']
        : ['minotaur', 'necromancer', 'frost_titan', 'shadow_lord', 'dragon_boss', 'dinosaur', 'three_headed_dragon'];
      type = bossPool[Math.floor(Math.random() * bossPool.length)];
      this.nextBossSpawnTime = this.gameTime + BOSS_RESPAWN_INTERVAL * (0.7 + Math.random() * 0.6);
      SFX.bossRoar();
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 30, text: '⚔️ A BOSS APPROACHES!', life: 3000, color: '#ff8844' });
      this.screenShake = { timer: 500, intensity: 6 };
    }
    // Regular rare mini-bosses, more frequent than before.
    else if (difficulty > 0.4 && roll < 0.08) type = 'minotaur';
    else if (difficulty > 0.6 && roll < 0.06) type = 'necromancer';

    this.enemies.push(this.makeEnemy(type, sx - ENEMY_SIZE / 2, sy - ENEMY_SIZE / 2, 1 + difficulty * 0.5));
  }

  // ─── Random World Events ───
  // Meteor Rơi -> Rừng Cháy -> Mưa Vàng -> Zombie Horde -> Blood Moon, picked randomly
  // (never repeating the previous one back-to-back) roughly every 1.5-2.5 minutes.
  startWorldEvent() {
    const pool = WORLD_EVENT_ORDER.filter(e => e !== this.lastWorldEvent);
    const type = pool[Math.floor(Math.random() * pool.length)];
    const info = WORLD_EVENT_INFO[type];
    this.worldEvent = type;
    this.lastWorldEvent = type;
    this.worldEventTimer = info.duration;
    this.worldEventDuration = info.duration;
    this.worldEventSpawnTimer = 0;
    this.meteors = [];
    this.burningTiles = [];
    this.quakeRocks = [];
    this.quakeRumbleTimer = 0;
    this.addToast(`${info.icon} ${info.name}!`, info.color);
    this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 30, text: `${info.icon} ${info.name}!`, life: 2500, color: info.color });
    this.screenShake = { timer: 400, intensity: 5 };
    SFX.bossRoar();

    if (type === WorldEventType.ForestFire) {
      // Ignite a handful of trees near the player to kick the spread off.
      const pcx = Math.floor(this.player.x / TILE_SIZE), pcy = Math.floor(this.player.y / TILE_SIZE);
      let ignited = 0;
      for (let attempt = 0; attempt < 60 && ignited < 5; attempt++) {
        const tx = pcx + Math.floor((Math.random() - 0.5) * 24);
        const ty = pcy + Math.floor((Math.random() - 0.5) * 24);
        if (tx < 0 || tx >= WORLD_WIDTH || ty < 0 || ty >= WORLD_HEIGHT) continue;
        if (BURNABLE_TREE_TYPES.includes(this.world[ty][tx].type)) {
          this.burningTiles.push({ tx, ty, timer: 5000 + Math.random() * 3000 });
          ignited++;
        }
      }
    }
  }

  endWorldEvent() {
    if (!this.worldEvent) return;
    const info = WORLD_EVENT_INFO[this.worldEvent];
    this.addToast(`${info.icon} ${info.name} đã kết thúc`, '#aaa');
    this.worldEvent = null;
    this.worldEventTimer = 0;
    this.meteors = [];
    this.burningTiles = [];
    this.quakeRocks = [];
    this.nextWorldEventTime = this.gameTime + WORLD_EVENT_GAP_MIN + Math.random() * (WORLD_EVENT_GAP_MAX - WORLD_EVENT_GAP_MIN);
  }

  // Fires when the "Sự Thanh Trừng" countdown reaches zero: a real zombie wave (not
  // nothing), sized and toughened a bit more each time via purgeWaveNumber, then the
  // countdown restarts shorter than before (down to PURGE_MIN_INTERVAL) so the pressure
  // keeps building across a play session instead of resetting to the same pace.
  triggerPurgeWave() {
    this.purgeWaveNumber++;
    const diffMult = Math.min(PURGE_MAX_DIFF_MULT, 1 + (this.purgeWaveNumber - 1) * PURGE_DIFF_STEP);
    const extra = Math.min(PURGE_MAX_EXTRA_ENEMIES, (this.purgeWaveNumber - 1) * PURGE_EXTRA_ENEMIES_PER_WAVE);
    const count = PURGE_BASE_ENEMY_COUNT + extra;
    for (let i = 0; i < count && this.enemies.length < MAX_ENEMIES; i++) {
      const angle = Math.random() * Math.PI * 2, dist = 100 + Math.random() * 70;
      const x = this.player.x + Math.cos(angle) * dist, y = this.player.y + Math.sin(angle) * dist;
      const tx = Math.floor(x / TILE_SIZE), ty = Math.floor(y / TILE_SIZE);
      if (tx < 0 || tx >= WORLD_WIDTH || ty < 0 || ty >= WORLD_HEIGHT || isSolid(this.world[ty][tx].type)) continue;
      this.enemies.push(this.makeEnemy('zombie', x - ENEMY_SIZE / 2, y - ENEMY_SIZE / 2, diffMult));
    }
    this.screenShake = { timer: 300, intensity: 4 };
    this.addToast('🩸 Đợt thanh trừng ập đến!', '#ff4444');

    // Next countdown is shorter than this one, down to the floor.
    this.purgeInterval = Math.max(PURGE_MIN_INTERVAL, this.purgeInterval - PURGE_SHRINK_MS);
    this.purgeTimer = this.purgeInterval;
  }

  updateWorldEvent(dt: number) {
    if (!this.worldEvent) return;
    switch (this.worldEvent) {
      case WorldEventType.MeteorShower: this.updateMeteorShower(dt); break;
      case WorldEventType.ForestFire: this.updateForestFire(dt); break;
      case WorldEventType.GoldenRain: this.updateGoldenRain(dt); break;
      case WorldEventType.ZombieHorde: this.updateZombieHorde(dt); break;
      case WorldEventType.BloodMoon: this.updateBloodMoon(dt); break;
      case WorldEventType.Earthquake: this.updateEarthquake(dt); break;
      case WorldEventType.SupplyDrop: this.updateSupplyDrop(dt); break;
    }
  }

  updateSupplyDrop(dt: number) {
    // Basic logic: a crate appears, player can interact, then it expires.
    // For now, let's just make it a "timed chest" event.
    // Simplified for now: just toast the player.
  }

  // ☄️ Meteor Rơi: meteors telegraph-fall around the player and explode, hurting anyone
  // (player included) caught in the blast, and sometimes leaving behind a rare ore drop.
  updateMeteorShower(dt: number) {
    this.worldEventSpawnTimer -= dt;
    if (this.worldEventSpawnTimer <= 0 && this.meteors.length < 5) {
      const angle = Math.random() * Math.PI * 2, dist = 20 + Math.random() * 140;
      const x = this.player.x + Math.cos(angle) * dist;
      const y = this.player.y + Math.sin(angle) * dist;
      this.meteors.push({ x, y, timer: 1100, total: 1100 });
      this.worldEventSpawnTimer = 500 + Math.random() * 500;
    }
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.timer -= dt;
      if (m.timer <= 300 && Math.random() < 0.35) this.spawnParticles(m.x, m.y, 1, '#ffaa33', 1.5, 'sparkle');
      if (m.timer <= 0) {
        SFX.hit();
        this.screenShake = { timer: 300, intensity: 5 };
        this.spawnParticles(m.x, m.y, 18, '#ff6a3a', 3.5);
        this.spawnParticles(m.x, m.y, 10, '#333333', 2.5);
        const RADIUS = 22;
        const pdist = Math.hypot((this.player.x + this.player.w / 2) - m.x, (this.player.y + this.player.h / 2) - m.y);
        if (pdist < RADIUS && this.player.invincibleTimer <= 0) {
          const dmg = Math.max(1, 4 - this.totalDefense());
          this.player.health -= dmg;
          this.player.invincibleTimer = 800;
          this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 10, text: `☄️-${dmg}`, life: 800, color: '#ff4444' });
          if (this.player.health <= 0) { this.player.health = 0; SFX.gameOver(); this.gameOver(); return; }
        }
        for (const enemy of this.enemies) {
          const edist = Math.hypot((enemy.x + enemy.w / 2) - m.x, (enemy.y + enemy.h / 2) - m.y);
          if (edist < RADIUS) { enemy.health -= 6; enemy.flashTimer = 200; }
        }
        this.enemies = this.enemies.filter(e => e.health > 0);
        if (Math.random() < 0.5) {
          const roll = Math.random();
          const dropType = roll < 0.5 ? ItemType.Iron : roll < 0.8 ? ItemType.Gold : ItemType.Crystal;
          this.droppedItems.push(this.makeDrop(m.x, m.y, dropType, 1 + Math.floor(Math.random() * 2), Rarity.Rare));
        }
        this.meteors.splice(i, 1);
      }
    }
  }

  // 🔥 Rừng Cháy: a handful of trees catch fire, damage anyone standing in the flames over
  // time, occasionally spread to a neighboring tree, then burn out into cleared ground
  // (which regrows normally afterwards) — same regrow mechanic as chopping a tree down.
  updateForestFire(dt: number) {
    for (let i = this.burningTiles.length - 1; i >= 0; i--) {
      const b = this.burningTiles[i];
      b.timer -= dt;
      const tpx = b.tx * TILE_SIZE + TILE_SIZE / 2, tpy = b.ty * TILE_SIZE + TILE_SIZE / 2;
      if (Math.random() < 0.4) this.spawnParticles(tpx, tpy, 2, '#ff6a2a', 2, 'fire');
      const nearPlayer = Math.abs(this.player.x + this.player.w / 2 - tpx) < TILE_SIZE &&
                          Math.abs(this.player.y + this.player.h / 2 - tpy) < TILE_SIZE;
      if (nearPlayer && this.player.invincibleTimer <= 0 && Math.random() < 0.03 * (dt / 16.7)) {
        const dmg = Math.max(1, 2 - this.totalDefense());
        this.player.health -= dmg;
        this.player.invincibleTimer = 500;
        this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 10, text: `🔥-${dmg}`, life: 700, color: '#ff6a2a' });
        if (this.player.health <= 0) { this.player.health = 0; SFX.gameOver(); this.gameOver(); return; }
      }
      if (b.timer <= 0) {
        const tile = this.world[b.ty]?.[b.tx];
        if (tile && BURNABLE_TREE_TYPES.includes(tile.type)) {
          const groundType = tile.biome === Biome.Snow ? TileType.Snow : tile.biome === Biome.Desert ? TileType.DesertSand :
                             tile.biome === Biome.Swamp ? TileType.SwampGrass : TileType.Grass;
          this.world[b.ty][b.tx] = { ...tile, type: groundType, health: 0, maxHealth: 0, regrowTimer: TREE_REGROW_TIME, regrowType: tile.type };
          this.markDirty(b.ty, b.tx);
          if (Math.random() < 0.6) this.droppedItems.push(this.makeDrop(tpx, tpy, ItemType.Coal, 1));
        }
        this.burningTiles.splice(i, 1);
        if (this.burningTiles.length < 14 && Math.random() < 0.5) {
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
          const ntx = b.tx + dx, nty = b.ty + dy;
          const ntile = this.world[nty]?.[ntx];
          if (ntile && BURNABLE_TREE_TYPES.includes(ntile.type) && !this.burningTiles.some(o => o.tx === ntx && o.ty === nty)) {
            this.burningTiles.push({ tx: ntx, ty: nty, timer: 5000 + Math.random() * 3000 });
          }
        }
      }
    }
  }

  // 🌟 Mưa Vàng: pure bonus event — coins/gold/rubies keep dropping from the sky near the
  // player for the duration, no danger involved.
  updateGoldenRain(dt: number) {
    this.worldEventSpawnTimer -= dt;
    if (this.worldEventSpawnTimer <= 0) {
      const angle = Math.random() * Math.PI * 2, dist = Math.random() * 130;
      const x = this.player.x + Math.cos(angle) * dist;
      const y = this.player.y + Math.sin(angle) * dist;
      const roll = Math.random();
      const dropType = roll < 0.6 ? ItemType.Coin : roll < 0.85 ? ItemType.Gold : ItemType.Ruby;
      this.droppedItems.push(this.makeDrop(x, y, dropType, dropType === ItemType.Coin ? 1 + Math.floor(Math.random() * 3) : 1, Rarity.Rare));
      this.spawnParticles(x, y, 6, '#ffd700', 2, 'sparkle');
      this.worldEventSpawnTimer = 350 + Math.random() * 350;
    }
  }

  // 🧟 Zombie Horde: zombies keep spawning in small waves around the player instead of the
  // usual slow trickle, capped by the normal MAX_ENEMIES limit.
  updateMerchant(dt: number) {
    if (this.merchant && this.merchant.active) {
      this.merchant.timer -= dt;
      if (this.merchant.timer <= 0) {
        this.merchant.active = false;
        this.npcs = this.npcs.filter(n => n.id !== this.merchant!.npc.id);
        this.addToast('Thương nhân đã rời đi.', '#666');
        this.merchant = null;
      }
    } else {
      this.merchantSpawnTimer -= dt;
      if (this.merchantSpawnTimer <= 0) {
        const npc: NPC = {
          x: this.player.x + (Math.random() - 0.5) * 200,
          y: this.player.y + (Math.random() - 0.5) * 200,
          type: 'merchant',
          id: 'travelling_merchant_' + Date.now(),
          name: 'Thương Nhân Lưu Động',
          dialogIndex: 0
        };
        this.npcs.push(npc);
        this.merchant = {
          active: true,
          timer: 60000, // 1 minute active
          npc: npc
        };
        this.merchantSpawnTimer = 180000 + Math.random() * 60000;
        this.addToast('Một Thương nhân đã xuất hiện gần đây!', '#4a9af5');
      }
    }
  }

  updateZombieHorde(dt: number) {
    this.worldEventSpawnTimer -= dt;
    if (this.worldEventSpawnTimer <= 0 && this.enemies.length < MAX_ENEMIES) {
      const count = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count && this.enemies.length < MAX_ENEMIES; i++) {
        const angle = Math.random() * Math.PI * 2, dist = 90 + Math.random() * 60;
        const x = this.player.x + Math.cos(angle) * dist, y = this.player.y + Math.sin(angle) * dist;
        const tx = Math.floor(x / TILE_SIZE), ty = Math.floor(y / TILE_SIZE);
        if (tx < 0 || tx >= WORLD_WIDTH || ty < 0 || ty >= WORLD_HEIGHT || isSolid(this.world[ty][tx].type)) continue;
        this.enemies.push(this.makeEnemy('zombie', x - ENEMY_SIZE / 2, y - ENEMY_SIZE / 2, 1));
      }
      this.worldEventSpawnTimer = 2200 + Math.random() * 1200;
    }
  }

  // 🌕 Blood Moon: enemies spawn stronger and more often (see makeEnemy/enemySpawnTimer) and
  // drop bonus loot on death (see bloodMoonBonusDrop below); this just keeps the ambient red
  // haze particles going for atmosphere.
  updateBloodMoon(dt: number) {
    this.worldEventSpawnTimer -= dt;
    if (this.worldEventSpawnTimer <= 0) {
      const dpr = window.devicePixelRatio || 1;
      const vw = this.width / (this.zoom * dpr), vh = this.height / (this.zoom * dpr);
      this.particles.push({
        x: this.camera.x + Math.random() * vw, y: this.camera.y + Math.random() * vh * 0.4,
        vx: 0, vy: 0.15, life: 2500, maxLife: 2500, color: 'rgba(200,20,20,0.35)', size: 1.5, type: 'sparkle',
      });
      this.worldEventSpawnTimer = 400;
    }
  }

  // Extra loot drop on an enemy kill during Blood Moon — called from all three
  // kill-handling spots (melee, projectile, bomb splash).
  bloodMoonBonusDrop(x: number, y: number, isBoss: boolean = false) {
    // Reward Treasure Keys on any enemy death!
    if (isBoss) {
      this.player.treasureKeys = (this.player.treasureKeys || 0) + 1;
      this.damageNumbers.push({ x, y: y - 30, text: '+1 Khóa Cổ Đại! 🔑', life: 1500, color: '#ffd700' });
    } else if (Math.random() < 0.12) {
      this.player.treasureKeys = (this.player.treasureKeys || 0) + 1;
      this.damageNumbers.push({ x, y: y - 30, text: '+1 Khóa Rương! 🔑', life: 1200, color: '#e0a04a' });
    }

    if (this.worldEvent !== WorldEventType.BloodMoon) return;
    this.player.bloodMoonShards = (this.player.bloodMoonShards || 0) + 1;
    this.damageNumbers.push({ x, y: y - 15, text: '+1 Mảnh Đỏ!', life: 1200, color: '#ff4444' });
    this.droppedItems.push(this.makeDrop(x, y, ItemType.Coin, 2 + Math.floor(Math.random() * 3), Rarity.Rare));
  }

  // 🌋 Động Đất: the ground cracks open around the player and chunks of rock telegraph-drop
  // (same telegraph feel as Meteor Rơi but shorter warning + tighter radius), plus a steady
  // low-level rumble/screen-shake the whole time so it reads as "the earth is shaking" even
  // between rock falls. Rocks sometimes leave behind ore when they land.
  updateEarthquake(dt: number) {
    // Continuous tremor: small periodic shake pulses and audio rumbles for atmosphere.
    this.quakeRumbleTimer -= dt;
    if (this.quakeRumbleTimer <= 0) {
      this.screenShake = { timer: 150, intensity: 2 };
      this.quakeRumbleTimer = 350 + Math.random() * 250;
    }
    if (Math.floor(this.time / 1200) !== Math.floor((this.time - dt) / 1200)) {
      SFX.earthquakeRumble();
    }

    this.worldEventSpawnTimer -= dt;
    if (this.worldEventSpawnTimer <= 0 && this.quakeRocks.length < 4) {
      const angle = Math.random() * Math.PI * 2, dist = 15 + Math.random() * 150;
      const x = this.player.x + Math.cos(angle) * dist;
      const y = this.player.y + Math.sin(angle) * dist;
      this.quakeRocks.push({ x, y, timer: 900, total: 900 });
      this.worldEventSpawnTimer = 600 + Math.random() * 500;
    }

    for (let i = this.quakeRocks.length - 1; i >= 0; i--) {
      const r = this.quakeRocks[i];
      r.timer -= dt;
      if (r.timer <= 250 && Math.random() < 0.3) this.spawnParticles(r.x, r.y, 1, '#8a6a45', 1.3, 'sparkle');
      if (r.timer <= 0) {
        SFX.hit();
        this.screenShake = { timer: 250, intensity: 4 };
        this.spawnParticles(r.x, r.y, 14, '#8a6a45', 3);
        this.spawnParticles(r.x, r.y, 8, '#4a4038', 2.2);
        const RADIUS = 18;
        const pdist = Math.hypot((this.player.x + this.player.w / 2) - r.x, (this.player.y + this.player.h / 2) - r.y);
        if (pdist < RADIUS && this.player.invincibleTimer <= 0) {
          const dmg = Math.max(1, 3 - this.totalDefense());
          this.player.health -= dmg;
          this.player.invincibleTimer = 800;
          this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 10, text: `🌋-${dmg}`, life: 800, color: '#a06a3a' });
          if (this.player.health <= 0) { this.player.health = 0; SFX.gameOver(); this.gameOver(); return; }
        }
        for (const enemy of this.enemies) {
          const edist = Math.hypot((enemy.x + enemy.w / 2) - r.x, (enemy.y + enemy.h / 2) - r.y);
          if (edist < RADIUS) { enemy.health -= 5; enemy.flashTimer = 200; }
        }
        this.enemies = this.enemies.filter(e => e.health > 0);
        if (Math.random() < 0.45) {
          const roll = Math.random();
          const dropType = roll < 0.55 ? ItemType.Stone : roll < 0.85 ? ItemType.Iron : ItemType.Gold;
          this.droppedItems.push(this.makeDrop(r.x, r.y, dropType, 1 + Math.floor(Math.random() * 2), Rarity.Common));
        }
        this.quakeRocks.splice(i, 1);
      }
    }
  }

  update(dt: number) {
    if (this.state !== GameState.Playing) return;

    // Pet attack logic
    if (this.pet && this.player) {
      if (this.petAttackCooldown > 0) this.petAttackCooldown -= dt;
      
      // Find nearest enemy
      let nearestEnemy: Enemy | null = null;
      let minDist = 100;
      for (const enemy of this.enemies) {
        const dist = Math.hypot((enemy.x + enemy.w / 2) - (this.pet.x + this.pet.w / 2), (enemy.y + enemy.h / 2) - (this.pet.y + this.pet.h / 2));
        if (dist < minDist) {
          minDist = dist;
          nearestEnemy = enemy;
        }
      }

      if (nearestEnemy && this.petAttackCooldown <= 0) {
        nearestEnemy.health -= PET_INFO[this.pet.type].baseDamage;
        nearestEnemy.flashTimer = 200;
        this.petAttackCooldown = 1500;
        this.pet.state = 'attack';
      } else {
        this.pet.state = 'follow';
      }
    }
    this.updateMerchant(dt);
    
    const dtFactor = dt / (1000 / 60);

    // Waypoint clear-on-reached logic
    if (this.waypoint && this.player) {
      const px = this.player.x + this.player.w / 2;
      const py = this.player.y + this.player.h / 2;
      const dx = this.waypoint.x - px;
      const dy = this.waypoint.y - py;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 18) {
        this.waypoint = null;
        this.addToast('📌 Đã đến điểm đánh dấu!', '#5aff7a');
        SFX.equip();
        this.onUIUpdate?.();
      }
    }

    if (this.insideHouse) {
      this.gameTime += dt; this.time += dt;
      this.dayTime = (this.dayTime + dt) % DAY_LENGTH;
      this.toasts.forEach(t => t.timer -= dt);
      this.toasts = this.toasts.filter(t => t.timer > 0);

      // Bed resting / healing logic
      if (this.isNearBed()) {
        this.player.healthRegenTimer += dt;
        if (this.player.healthRegenTimer > 800) {
          this.player.healthRegenTimer = 0;
          if (this.player.health < this.player.maxHealth) {
            this.player.health = Math.min(this.player.maxHealth, this.player.health + 1);
            this.spawnParticles(this.player.x + 7, this.player.y + 7, 3, '#ff80a0', 1.5, 'sparkle');
          }
        }
        this.player.stamina = Math.min(MAX_STAMINA, this.player.stamina + 2 * dtFactor);
        
        // Periodically spawn cozy "Zzz..." floating text above the player
        if (Math.floor(this.time / 1000) !== Math.floor((this.time - dt) / 1000)) {
          this.damageNumbers.push({
            x: this.player.x + 7,
            y: this.player.y - 12,
            text: 'Zzz...',
            life: 1200,
            color: '#80c0ff'
          });
        }
      }

      // Movement inside the house
      let dx = 0, dy = 0;
      if (!this.isAnyPanelOpen()) {
        if (this.keys.has('ArrowUp') || this.keys.has('w') || this.keys.has('W')) dy -= 1;
        if (this.keys.has('ArrowDown') || this.keys.has('s') || this.keys.has('S')) dy += 1;
        if (this.keys.has('ArrowLeft') || this.keys.has('a') || this.keys.has('A')) dx -= 1;
        if (this.keys.has('ArrowRight') || this.keys.has('d') || this.keys.has('D')) dx += 1;
        if (this.isTouching) { dx += this.touchDir.x; dy += this.touchDir.y; }
      }
      let speedMult = (this.player.stamina > 10 ? 1 : 0.5) * (this.player.speedBuffTimer > 0 ? 1.5 : 1);
      if (this.player.isRiding) {
        speedMult *= 1.5;
      }
      if (this.player.hasPet && this.player.petType === 'fox') {
        speedMult *= 1.25 + (this.player.petLevel || 1) * 0.02;
      }
      if (this.player.selectedTitle === 'Huyền Thoại Bất Tử') {
        speedMult *= 1.15;
      }
      const mag = Math.sqrt(dx * dx + dy * dy);
      if (this.isDodging) {
        dx = this.dodgeDirX * PLAYER_SPEED * 3.2 * dtFactor;
        dy = this.dodgeDirY * PLAYER_SPEED * 3.2 * dtFactor;
        this.player.moving = true;
        if (Math.abs(this.dodgeDirX) > Math.abs(this.dodgeDirY)) this.player.direction = this.dodgeDirX > 0 ? Direction.Right : Direction.Left;
        else this.player.direction = this.dodgeDirY > 0 ? Direction.Down : Direction.Up;
      } else if (mag > 0) {
        dx = dx / mag * PLAYER_SPEED * speedMult * dtFactor;
        dy = dy / mag * PLAYER_SPEED * speedMult * dtFactor;
        this.player.moving = true;
        if (Math.abs(dx) > Math.abs(dy)) this.player.direction = dx > 0 ? Direction.Right : Direction.Left;
        else this.player.direction = dy > 0 ? Direction.Down : Direction.Up;
        if (this.player.moving) this.player.stamina = Math.max(0, this.player.stamina - 0.03 * dtFactor);
      } else { this.player.moving = false; }

      const newX = this.player.x + dx, newY = this.player.y + dy;
      if (!this.checkCollision(newX, this.player.y, this.player.w, this.player.h)) this.player.x = newX;
      if (!this.checkCollision(this.player.x, newY, this.player.w, this.player.h)) this.player.y = newY;
      
      this.player.x = Math.max(40, Math.min(this.player.x, 240 - this.player.w));
      this.player.y = Math.max(40, Math.min(this.player.y, 240 - this.player.h));
      
      // Check exit threshold
      if (this.player.x >= 110 && this.player.x <= 170 && this.player.y >= 215) {
        this.toggleHouseEnterExit();
      }

      // Action timers inside
      if (this.player.attackCooldown > 0) this.player.attackCooldown -= dt;
      if (this.player.attackTimer > 0) { this.player.attackTimer -= dt; if (this.player.attackTimer <= 0) this.player.isAttacking = false; }
      if (this.player.flashTimer > 0) this.player.flashTimer -= dt;
      if (this.player.invincibleTimer > 0) this.player.invincibleTimer -= dt;
      if (this.player.speedBuffTimer > 0) this.player.speedBuffTimer = Math.max(0, this.player.speedBuffTimer - dt);
      if (this.player.strengthBuffTimer > 0) this.player.strengthBuffTimer = Math.max(0, this.player.strengthBuffTimer - dt);
      if (this.player.levelUpTimer && this.player.levelUpTimer > 0) this.player.levelUpTimer = Math.max(0, this.player.levelUpTimer - dt);
      if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
      if (this.isDodging) { this.dodgeTimer -= dt; if (this.dodgeTimer <= 0) this.isDodging = false; }

      // Hunger tick inside (slightly slower hunger decay when resting/staying inside!)
      this.player.hungerTimer += dt;
      if (this.player.hungerTimer > 5000 / this.hungerRateDecayMult()) {
        this.player.hungerTimer = 0;
        this.player.hunger = Math.max(0, this.player.hunger - 1);
      }
      this.updateHungerDegradation(dt);
      
      if (!this.player.moving && !this.player.isAttacking && !this.isNearBed()) {
        this.player.staminaRegenTimer += dt;
        if (this.player.staminaRegenTimer > 500) {
          this.player.staminaRegenTimer = 0;
          this.player.stamina = Math.min(MAX_STAMINA, this.player.stamina + 3);
        }
      }

      // Health regen when well-fed inside
      if (this.player.hunger > 60 && this.player.health < this.player.maxHealth && !this.isNearBed()) {
        this.player.healthRegenTimer += dt;
        if (this.player.healthRegenTimer > 5000) {
          this.player.healthRegenTimer = 0;
          this.player.health = Math.min(this.player.maxHealth, this.player.health + 1);
          this.spawnParticles(this.player.x + 7, this.player.y + 7, 3, '#4c4', 1.5);
        }
      }

      // Starving damage inside
      if (this.player.hunger <= 0 && Math.floor(this.time / 3000) !== Math.floor((this.time - dt) / 3000)) {
        this.player.health--;
        this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 10, text: 'Starving!', life: 800, color: '#a44' });
        if (this.player.health <= 0) { this.player.health = 0; SFX.gameOver(); this.gameOver(); return; }
      }

      // Update particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx; p.y += p.vy;
        p.life -= dt;
      }
      this.particles = this.particles.filter(p => p.life > 0);

      // Update damage numbers
      for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
        const dn = this.damageNumbers[i];
        dn.y -= 0.3 * dtFactor;
        dn.life -= dt;
      }
      this.damageNumbers = this.damageNumbers.filter(dn => dn.life > 0);

      // Pet follows the player indoors too, at a small trailing offset (mirrors the
      // outdoor follow behavior so the pet doesn't just sit frozen in the house).
      if (this.pet) {
        const pet = this.pet;
        pet.animTimer += dt;
        const pcx = this.player.x + this.player.w / 2, pcy = this.player.y + this.player.h / 2;
        const targetX = pcx - 12 - pet.w / 2, targetY = pcy + 4 - pet.h / 2;
        const fdx = targetX - pet.x, fdy = targetY - pet.y;
        const fdist = Math.hypot(fdx, fdy);
        if (fdist > 60) { pet.x = targetX; pet.y = targetY; }
        else if (fdist > 5) {
          const spd = Math.min(fdist * 0.07, 2.8);
          pet.x += (fdx / fdist) * spd; pet.y += (fdy / fdist) * spd;
          if (Math.abs(fdx) > Math.abs(fdy)) pet.direction = fdx > 0 ? Direction.Right : Direction.Left;
        }
      }

      // Trigger UI updates
      this.onUIUpdate?.();

      return; // Return early!
    }

    this.gameTime += dt; this.time += dt;
    // Frame-rate independent movement multiplier. Movement speeds below were tuned assuming
    // a steady 60fps (dt ~16.67ms). On phones the frame time jitters a lot (throttling, GC
    // pauses, slower GPUs), so multiplying every movement step by this factor keeps the
    // on-screen speed consistent instead of speeding up/slowing down/stuttering with FPS.
    // dtFactor is declared at the top of update

    // Achievement timer check
    this.checkAchievement('survive_5min', this.gameTime > 300000);
    this.checkAchievement('score_1000', this.player.score >= 1000);

    // Update toasts
    this.toasts.forEach(t => t.timer -= dt);
    this.toasts = this.toasts.filter(t => t.timer > 0);

    // Farming growth
    for (let y = 0; y < WORLD_HEIGHT; y++) {
      for (let x = 0; x < WORLD_WIDTH; x++) {
        const t = this.world[y][x];
        if (t.type === TileType.Crop) {
          t.cropGrowth = (t.cropGrowth || 0) + dt / 10000;
          this.markDirty(y, x);
          if (t.cropGrowth >= 1) t.type = TileType.MatureCrop;
        }
      }
    }

    // Show queued achievements
    if (this.showAchievementTimer > 0) { this.showAchievementTimer -= dt; }
    else if (this.achievementQueue.length > 0) {
      this.currentAchievement = this.achievementQueue.shift()!;
      this.showAchievementTimer = 3000;
    } else { this.currentAchievement = null; }

    // Day/night & weather
    this.dayTime = (this.dayTime + dt) % DAY_LENGTH;

    // Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx; p.y += p.vy;
      p.life -= dt;
      if (p.type === 'magic' && Math.random() < 0.3) this.spawnParticles(p.x, p.y, 1, '#a050f0', 1.5, 'sparkle');
      if (p.type === 'bomb' && Math.random() < 0.5) this.spawnParticles(p.x, p.y, 1, '#ffaa33', 1, 'sparkle');

      // Bomb: lob until it hits a wall/target or its fuse runs out, then explode in a radius
      // instead of the single-target hit logic used by arrows/bullets/magic below.
      if (p.type === 'bomb' && p.owner === 'player') {
        const btx = Math.floor(p.x / TILE_SIZE), bty = Math.floor(p.y / TILE_SIZE);
        const wallHit = btx < 0 || btx >= WORLD_WIDTH || bty < 0 || bty >= WORLD_HEIGHT || isSolid(this.world[bty][btx].type);
        let proximity = false;
        for (const enemy of this.enemies) {
          if (Math.hypot(p.x - (enemy.x + enemy.w / 2), p.y - (enemy.y + enemy.h / 2)) < 14) { proximity = true; break; }
        }
        if (!proximity) for (const animal of this.animals) {
          if (Math.hypot(p.x - (animal.x + animal.w / 2), p.y - (animal.y + animal.h / 2)) < 14) { proximity = true; break; }
        }
        if (wallHit || proximity || p.life <= 0) {
          this.explodeBomb(p.x, p.y, p.damage);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      let hit = false;
      if (p.owner === 'player') {
        for (const animal of this.animals) {
          if (Math.abs(p.x - (animal.x + animal.w/2)) < animal.w/2 + 4 && Math.abs(p.y - (animal.y + animal.h/2)) < animal.h/2 + 4) {
            hit = true;
            animal.health -= p.damage;
            animal.flashTimer = 200;
            SFX.hit();
            this.spawnParticles(p.x, p.y, 4, '#fff', 1.5);
            this.damageNumbers.push({ x: animal.x + animal.w/2, y: animal.y - 10, text: `-${p.damage}`, life: 600, color: '#ff4444' });
            if (animal.health <= 0) {
              SFX.enemyDeath();
              const s = ANIMAL_STATS[animal.type];
              this.player.score += s.scoreValue;
              this.addXP(Math.ceil(s.scoreValue / 2));
              this.spawnParticles(animal.x + animal.w/2, animal.y + animal.h/2, 10, '#c06040', 3);
              const meatCount = s.meatMin + Math.floor(Math.random() * (s.meatMax - s.meatMin + 1));
              this.droppedItems.push(this.makeDrop(animal.x, animal.y, ItemType.RawMeat, meatCount, Rarity.Common));
              this.damageNumbers.push({ x: animal.x, y: animal.y - 20, text: `+${s.scoreValue}`, life: 800, color: '#ffdd44' });
              this.recordBestiaryKill(animal.type);
            }
            break;
          }
        }
        this.animals = this.animals.filter(a => a.health > 0);
        if (!hit) for (const enemy of this.enemies) {
          if (Math.abs(p.x - (enemy.x + enemy.w/2)) < enemy.w/2 + 4 && Math.abs(p.y - (enemy.y + enemy.h/2)) < enemy.h/2 + 4) {
            hit = true;
            enemy.health -= p.damage;
            enemy.flashTimer = 200;
            SFX.hit();
            const angle = Math.atan2(enemy.y + enemy.h/2 - p.y, enemy.x + enemy.w/2 - p.x);
            enemy.knockbackX = Math.cos(angle) * 3;
            enemy.knockbackY = Math.sin(angle) * 3;
            this.spawnParticles(p.x, p.y, 5, p.type === 'magic' ? '#a050f0' : '#fff', 2);
            this.damageNumbers.push({ x: enemy.x + enemy.w/2, y: enemy.y - 10, text: `-${p.damage}`, life: 600, color: p.damage >= 5 ? '#ff8800' : '#ff4444' });

            if (enemy.health <= 0) {
              SFX.enemyDeath();
              this.player.score += enemy.scoreValue;
              this.addXP(enemy.xpValue);
              this.player.skills[SkillTree.Combat] = Math.min(10, this.player.skills[SkillTree.Combat] + 0.05);
              this.spawnParticles(enemy.x + enemy.w/2, enemy.y + enemy.h/2, 15, enemy.type === 'slime' ? '#5acc5a' : '#ddd', 3);

              for (const loot of enemy.lootTable) {
                if (Math.random() < loot.chance) {
                  this.droppedItems.push(this.makeDrop(enemy.x - 4 + Math.random() * 8, enemy.y - 4 + Math.random() * 8, loot.type, 1 + Math.floor(Math.random() * 3), loot.rarity));
                }
              }
              if (Math.random() < 0.25) this.droppedItems.push(this.makeDrop(enemy.x, enemy.y, ItemType.Heart, 1));
              if (enemy.type !== 'slime' && Math.random() < 0.3) this.droppedItems.push(this.makeDrop(enemy.x, enemy.y, ItemType.RawMeat, 1));
              this.bloodMoonBonusDrop(enemy.x, enemy.y, enemy.isBoss);
              this.damageNumbers.push({ x: enemy.x, y: enemy.y - 20, text: `+${enemy.scoreValue}`, life: 800, color: '#ffdd44' });
              this.trackDailyProgress('kill', 1);
              this.recordBestiaryKill(enemy.type);
              
              if (enemy.isBoss) {
                this.checkAchievement('boss_kill', true);
                if (enemy.type === 'frost_titan' || enemy.type === 'shadow_lord') this.checkAchievement('boss_kill2', true);
                if (enemy.type === 'dinosaur' || enemy.type === 'three_headed_dragon') this.checkAchievement('boss_kill3', true);
                this.giveItem(ItemType.Sword, 1, Rarity.Legendary);
                this.autoEquip(ItemType.Sword, Rarity.Legendary, false);
                this.damageNumbers.push({ x: enemy.x + enemy.w/2, y: enemy.y + enemy.h/2 - 30, text: '⚔️ Sword awarded!', life: 2000, color: '#f8f' });
                // Spawn a chest right where the boss died
                const tx = Math.floor((enemy.x + enemy.w/2) / TILE_SIZE);
                const ty = Math.floor((enemy.y + enemy.h/2) / TILE_SIZE);
                if (tx >= 0 && tx < WORLD_WIDTH && ty >= 0 && ty < WORLD_HEIGHT) {
                  this.world[ty][tx] = { ...this.world[ty][tx], type: TileType.Chest, health: 0, maxHealth: 0, regrowTimer: 0, regrowType: null };
                  this.markDirty(ty, tx);
                  this.spawnParticles(enemy.x + enemy.w/2, enemy.y + enemy.h/2, 20, '#d4b440', 4);
                }
              }
            }
            break;
          }
        }
      } else {
         if (Math.abs(p.x - (this.player.x + this.player.w/2)) < this.player.w/2 + 4 && Math.abs(p.y - (this.player.y + this.player.h/2)) < this.player.h/2 + 4) {
             hit = true;
             if (this.player.invincibleTimer <= 0) {
                const dmg = Math.max(1, p.damage - this.totalDefense());
                this.player.health -= dmg;
                this.player.invincibleTimer = 1000;
                SFX.hurt();
                this.screenShake = { timer: 200, intensity: 3 };
                this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 10, text: `-${dmg}`, life: 800, color: '#ff4444' });
                if (this.player.health <= 0) {
                  this.player.health = 0; SFX.gameOver(); this.gameOver(); return;
                }
             }
         }
      }
      
      const tx = Math.floor(p.x / TILE_SIZE);
      const ty = Math.floor(p.y / TILE_SIZE);
      if (tx < 0 || tx >= WORLD_WIDTH || ty < 0 || ty >= WORLD_HEIGHT || isSolid(this.world[ty][tx].type)) {
         hit = true;
         if (p.owner === 'player' && tx >= 0 && tx < WORLD_WIDTH && ty >= 0 && ty < WORLD_HEIGHT) {
           const tile = this.world[ty][tx];
           if (isMineable(tile.type)) {
             this.interactWithTile(tx, ty, p.damage);
           }
         }
      }
      
      if (hit || p.life <= 0) {
         this.projectiles.splice(i, 1);
      }
    }
    this.enemies = this.enemies.filter(e => e.health > 0);

    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      const prevWeather = this.weather;
      const r = Math.random();
      if (r < 0.40) this.weather = WeatherType.Clear;
      else if (r < 0.65) this.weather = WeatherType.Rain; // Mưa phùn / Mưa rải rác
      else if (r < 0.80) this.weather = WeatherType.Fog;
      else if (r < 0.90) this.weather = WeatherType.Snow_W;
      else this.weather = WeatherType.Storm;
      this.weatherTimer = 20000 + Math.random() * 25000;

      if (this.weather !== prevWeather) {
        SFX.weatherChange(this.weather);
        const nameMap: Record<string, string> = {
          [WeatherType.Clear]: '☀️ Nắng Rực Rỡ (Thời tiết trong lành)',
          [WeatherType.Rain]: '🌧️ Mưa Phùn Lấm Tấm (Tiếng mưa tự nhiên)',
          [WeatherType.Fog]: '🌫️ Sương Mù Mờ Ảo (Gió thổi rì rầm)',
          [WeatherType.Snow_W]: '❄️ Tuyết Rơi Giá Lạnh (Gió rít nhè nhẹ)',
          [WeatherType.Storm]: '🌩️ Mưa Bão Sấm Sét (Dông bão gầm rú)',
        };
        this.addToast(`Thời tiết thay đổi: ${nameMap[this.weather] || this.weather}`, '#80c0e0');
      }
    }

    // Random world events: Meteor Rơi / Rừng Cháy / Mưa Vàng / Zombie Horde / Blood Moon
    if (!this.worldEvent) {
      if (this.gameTime > this.nextWorldEventTime) this.startWorldEvent();
    } else {
      this.worldEventTimer -= dt;
      this.updateWorldEvent(dt);
      if (this.state !== GameState.Playing) return; // an event effect (fire/meteor) may have ended the game
      if (this.worldEventTimer <= 0) this.endWorldEvent();
    }

    // "Sự Thanh Trừng": always-ticking dread countdown, independent of the random
    // world-event system above. Runs down to a real (if modest) enemy wave, then
    // immediately restarts with a shorter interval — see triggerPurgeWave().
    this.purgeTimer -= dt;
    if (this.purgeTimer <= 0) this.triggerPurgeWave();

    // Weather particles & natural ambient sound effects
    if (Math.floor(this.time / 1400) !== Math.floor((this.time - dt) / 1400)) {
      if (this.weather === WeatherType.Rain) {
        SFX.drizzle();
      } else if (this.weather === WeatherType.Storm) {
        SFX.storm();
        if (Math.random() < 0.2) SFX.thunder();
      } else if (this.weather === WeatherType.Snow_W) {
        SFX.snow();
      } else if (this.weather === WeatherType.Fog) {
        SFX.breeze();
      } else if (this.weather === WeatherType.Clear && Math.random() < 0.3) {
        SFX.birdChirp();
      }
    }

    if (this.weather === WeatherType.Rain || this.weather === WeatherType.Storm) {
      const dpr = window.devicePixelRatio || 1;
      const vw = this.width / (this.zoom * dpr);
      for (let i = 0; i < (this.weather === WeatherType.Storm ? 4 : 2); i++) {
        this.particles.push({ x: this.camera.x + Math.random() * vw, y: this.camera.y - 5,
          vx: this.weather === WeatherType.Storm ? -1 : -0.3, vy: 3, life: 400, maxLife: 400,
          color: 'rgba(120,160,220,0.4)', size: 1, type: 'rain' });
      }
    }
    if (this.weather === WeatherType.Snow_W) {
      const dpr = window.devicePixelRatio || 1;
      const vw = this.width / (this.zoom * dpr);
      if (Math.random() < 0.3)
        this.particles.push({ x: this.camera.x + Math.random() * vw, y: this.camera.y - 5,
          vx: (Math.random() - 0.5) * 0.5, vy: 0.5 + Math.random() * 0.5, life: 1500, maxLife: 1500,
          color: '#fff', size: 1.5, type: 'snow' });
    }

    // Tree regrowth
    if (Math.floor(this.time / 1000) !== Math.floor((this.time - dt) / 1000)) {
      for (let y = 0; y < WORLD_HEIGHT; y++)
        for (let x = 0; x < WORLD_WIDTH; x++) {
          const t = this.world[y][x];
          if (t.regrowTimer > 0) {
            t.regrowTimer -= 1000;
            this.markDirty(y, x);
            if (t.regrowTimer <= 0 && t.regrowType !== null) {
              // Guard against trapping the player: if they're still standing on this exact
              // tile when it's about to regrow into solid terrain (tree/rock/ore...), delay
              // the regrow briefly instead of boxing them in. It'll keep re-checking every
              // tick until the player has moved off, then regrow normally.
              const tileLeft = x * TILE_SIZE, tileTop = y * TILE_SIZE;
              const playerOnTile = isSolid(t.regrowType) && this.player &&
                this.player.x < tileLeft + TILE_SIZE && this.player.x + this.player.w > tileLeft &&
                this.player.y < tileTop + TILE_SIZE && this.player.y + this.player.h > tileTop;
              if (playerOnTile) {
                t.regrowTimer = 500;
              } else {
                const mh = RESOURCE_TILE_HEALTH[t.regrowType] ?? 0;
                this.world[y][x] = { ...t, type: t.regrowType, health: mh, maxHealth: mh, regrowTimer: 0, regrowType: null };
                this.markDirty(y, x);
              }
            }
          }
          // Crop growth
          if (t.type === TileType.Crop) {
            t.cropGrowth += 1;
            this.markDirty(y, x);
            if (t.cropGrowth >= 30) {
              this.world[y][x] = { ...t, type: TileType.MatureCrop, cropGrowth: 0 };
              this.markDirty(y, x);
            }
          }
        }
    }

    // Hunger & stamina
    this.player.hungerTimer += dt;
    if (this.player.hungerTimer > 3000 / this.hungerRateDecayMult()) {
      this.player.hungerTimer = 0;
      this.player.hunger = Math.max(0, this.player.hunger - 1);
    }
    this.updateHungerDegradation(dt);
    this.flushPointerQueue();
    this.flushSoundMemory();
    if (!this.player.moving && !this.player.isAttacking) {
      this.player.staminaRegenTimer += dt;
      if (this.player.staminaRegenTimer > 500) {
        this.player.staminaRegenTimer = 0;
        this.player.stamina = Math.min(MAX_STAMINA, this.player.stamina + 3);
      }
    }
    // Health regen when well-fed
    if (this.player.hunger > 60 && this.player.health < this.player.maxHealth) {
      this.player.healthRegenTimer += dt;
      if (this.player.healthRegenTimer > 5000) {
        this.player.healthRegenTimer = 0;
        this.player.health = Math.min(this.player.maxHealth, this.player.health + 1);
        this.spawnParticles(this.player.x + 7, this.player.y + 7, 3, '#4c4', 1.5);
      }
    }
    // Starving damage
    if (this.player.hunger <= 0 && Math.floor(this.time / 3000) !== Math.floor((this.time - dt) / 3000)) {
      this.player.health--;
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 10, text: 'Starving!', life: 800, color: '#a44' });
      if (this.player.health <= 0) { this.player.health = 0; SFX.gameOver(); this.gameOver(); return; }
    }

    // Track nearest talkable NPC (only notify UI when it actually changes)
    const prevNearId = this.nearNPC?.id;
    this.nearNPC = this.dialogNPC ? null : this.findNearbyNPC();
    if (this.nearNPC?.id !== prevNearId) this.onUIUpdate?.();

    const prevNearBase = this.nearHomeBase;
    this.nearHomeBase = this.isNearHomeBase(40);
    if (this.nearHomeBase !== prevNearBase) this.onUIUpdate?.();

    // Safety net: if the player is somehow embedded in solid terrain (e.g. an older save
    // from before the tile-regrow fix, or any other edge case), nudge them out to the nearest
    // open tile instead of leaving them permanently stuck with nowhere to move.
    this.unstickPlayer();

    // Movement
    let dx = 0, dy = 0;
    if (!this.isAnyPanelOpen()) {
      if (this.keys.has('ArrowUp') || this.keys.has('w') || this.keys.has('W')) dy -= 1;
      if (this.keys.has('ArrowDown') || this.keys.has('s') || this.keys.has('S')) dy += 1;
      if (this.keys.has('ArrowLeft') || this.keys.has('a') || this.keys.has('A')) dx -= 1;
      if (this.keys.has('ArrowRight') || this.keys.has('d') || this.keys.has('D')) dx += 1;
      if (this.isTouching) { dx += this.touchDir.x; dy += this.touchDir.y; }
    }
    let speedMult = (this.player.stamina > 10 ? 1 : 0.5) * (this.player.speedBuffTimer > 0 ? 1.5 : 1);
    if (this.player.isRiding) {
      speedMult *= 1.5;
    }
    if (this.player.hasPet && this.player.petType === 'fox') {
      speedMult *= 1.25 + (this.player.petLevel || 1) * 0.02;
    }
    if (this.player.selectedTitle === 'Huyền Thoại Bất Tử') {
      speedMult *= 1.15;
    }
    if (this.weather === WeatherType.Snow_W) {
      speedMult *= 0.8;
    } else if (this.weather === WeatherType.Storm) {
      speedMult *= 0.85;
    }
    if (this.player.miningRushTimer && this.player.miningRushTimer > 0) {
      speedMult *= 1.3;
    }
    const mag = Math.sqrt(dx * dx + dy * dy);
    if (this.isDodging) {
      // Dodge overrides normal movement with a quick burst in the roll direction.
      dx = this.dodgeDirX * PLAYER_SPEED * 3.2 * dtFactor;
      dy = this.dodgeDirY * PLAYER_SPEED * 3.2 * dtFactor;
      this.player.moving = true;
      if (Math.abs(this.dodgeDirX) > Math.abs(this.dodgeDirY)) this.player.direction = this.dodgeDirX > 0 ? Direction.Right : Direction.Left;
      else this.player.direction = this.dodgeDirY > 0 ? Direction.Down : Direction.Up;
    } else if (mag > 0) {
      dx = dx / mag * PLAYER_SPEED * speedMult * dtFactor; dy = dy / mag * PLAYER_SPEED * speedMult * dtFactor;
      this.player.moving = true;
      if (Math.abs(dx) > Math.abs(dy)) this.player.direction = dx > 0 ? Direction.Right : Direction.Left;
      else this.player.direction = dy > 0 ? Direction.Down : Direction.Up;
      if (this.player.moving) this.player.stamina = Math.max(0, this.player.stamina - 0.03 * dtFactor);
    } else { this.player.moving = false; }
    const newX = this.player.x + dx, newY = this.player.y + dy;
    if (!this.checkCollision(newX, this.player.y, this.player.w, this.player.h)) this.player.x = newX;
    if (!this.checkCollision(this.player.x, newY, this.player.w, this.player.h)) this.player.y = newY;
    if (this.insideHouse) {
      this.player.x = Math.max(40, Math.min(this.player.x, 240 - this.player.w));
      this.player.y = Math.max(40, Math.min(this.player.y, 240 - this.player.h));
      if (this.player.x >= 110 && this.player.x <= 170 && this.player.y >= 215) {
        this.toggleHouseEnterExit();
      }
    } else {
      this.player.x = Math.max(0, Math.min(this.player.x, WORLD_WIDTH * TILE_SIZE - this.player.w));
      this.player.y = Math.max(0, Math.min(this.player.y, WORLD_HEIGHT * TILE_SIZE - this.player.h));
    }

    // Footstep sound-memory & real-time footstep SFX: plays terrain-specific sound and logs memory.
    if (this.player.moving && !this.isDodging) {
      this.footstepEchoTimer -= dt;
      if (this.footstepEchoTimer <= 0) {
        this.footstepEchoTimer = 320;
        if (this.insideHouse) {
          SFX.footstep('wood');
        } else {
          const ftx = Math.floor((this.player.x + this.player.w / 2) / TILE_SIZE);
          const fty = Math.floor((this.player.y + this.player.h) / TILE_SIZE);
          const underfoot = this.world[fty]?.[ftx];
          if (underfoot) {
            const t = underfoot.type;
            if (t === TileType.Grass || t === TileType.DarkGrass || t === TileType.SwampGrass) {
              SFX.footstep('grass');
              this.recordSoundMemory('footstep');
              this.spawnParticles(this.player.x + this.player.w / 2, this.player.y + this.player.h, 3, t === TileType.SwampGrass ? '#4a7a4a' : '#6aac5f', 1.8);
            } else if (t === TileType.Bush) {
              SFX.footstep('grass');
              this.spawnParticles(this.player.x + this.player.w / 2, this.player.y + this.player.h, 5, '#4a8a4a', 2.0);
            } else if (t === TileType.Flower) {
              SFX.footstep('grass');
              const petalCol = Math.random() < 0.5 ? '#ff69b4' : '#ffd700';
              this.spawnParticles(this.player.x + this.player.w / 2, this.player.y + this.player.h, 4, petalCol, 1.8);
            } else if (t === TileType.DesertSand || t === TileType.Sand) {
              SFX.footstep('sand');
              this.spawnParticles(this.player.x + this.player.w / 2, this.player.y + this.player.h, 3, '#d4c47a', 1.6);
            } else if (t === TileType.Ice || t === TileType.Snow) {
              SFX.footstep('snow');
              this.spawnParticles(this.player.x + this.player.w / 2, this.player.y + this.player.h, 3, '#e8f0f8', 1.5);
            } else if (t === TileType.Rock || t === TileType.MountainRock || t === TileType.CaveFloor || t === TileType.Ruins || t === TileType.IronOre || t === TileType.GoldOre || t === TileType.CoalOre || t === TileType.CrystalOre || t === TileType.RubyOre || t === TileType.SapphireOre) {
              SFX.footstep('stone');
              this.spawnParticles(this.player.x + this.player.w / 2, this.player.y + this.player.h, 3, '#999999', 1.6);
            } else {
              SFX.footstep('grass');
            }
          } else {
            SFX.footstep('grass');
          }
        }
      }
    }

    // Attack cooldown & timers
    if (this.player.attackCooldown > 0) this.player.attackCooldown -= dt;
    if (this.player.attackTimer > 0) { this.player.attackTimer -= dt; if (this.player.attackTimer <= 0) this.player.isAttacking = false; }
    if (this.player.flashTimer > 0) this.player.flashTimer -= dt;
    if (this.player.invincibleTimer > 0) this.player.invincibleTimer -= dt;
    if (this.player.speedBuffTimer > 0) this.player.speedBuffTimer = Math.max(0, this.player.speedBuffTimer - dt);
    if (this.player.strengthBuffTimer > 0) this.player.strengthBuffTimer = Math.max(0, this.player.strengthBuffTimer - dt);
    if (this.player.levelUpTimer && this.player.levelUpTimer > 0) this.player.levelUpTimer = Math.max(0, this.player.levelUpTimer - dt);
    if (this.dodgeCooldown > 0) this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    if (this.isDodging) { this.dodgeTimer -= dt; if (this.dodgeTimer <= 0) this.isDodging = false; }

    // Touch/key attack
    if (this.touchAttack) { if (!this.isAnyPanelOpen()) this.attack(); this.touchAttack = false; }
    if ((this.keys.has(' ') || this.keys.has('x') || this.keys.has('X')) && !this.isAnyPanelOpen()) this.attack();

    // Tick down custom feature timers
    if (this.player.miningRushTimer && this.player.miningRushTimer > 0) {
      this.player.miningRushTimer = Math.max(0, this.player.miningRushTimer - dt);
    }
    if (this.player.staminaPotionTimer && this.player.staminaPotionTimer > 0) {
      this.player.staminaPotionTimer = Math.max(0, this.player.staminaPotionTimer - dt);
      this.player.stamina = MAX_STAMINA;
    }

    // Touch/key dodge (Shift to roll on desktop)
    if (this.touchDodge) { if (!this.isAnyPanelOpen()) this.dodge(); this.touchDodge = false; }
    if (this.keys.has('Shift') && !this.isAnyPanelOpen()) this.dodge();

    // Touch/key jump (Z on desktop)
    this.updateJump(dt);
    if (this.touchJump) { if (!this.isAnyPanelOpen()) this.jump(); this.touchJump = false; }
    if ((this.keys.has('z') || this.keys.has('Z')) && !this.isAnyPanelOpen()) this.jump();

    // Enemy spawning
    this.enemySpawnTimer -= dt;
    if (this.enemySpawnTimer <= 0) {
      this.spawnEnemy();
      const minI = 2500, maxI = ENEMY_SPAWN_INTERVAL;
      const diff = Math.min(this.gameTime / 60000, 1);
      this.enemySpawnTimer = (maxI - (maxI - minI) * diff) * (this.worldEvent === WorldEventType.BloodMoon ? 0.55 : 1);
    }

    // Animal spawning (mostly during the day, so there's something to hunt while it's safe)
    this.animalSpawnTimer -= dt;
    if (this.animalSpawnTimer <= 0) {
      const phase = this.dayTime / DAY_LENGTH;
      if (phase < 0.55 || phase > 0.9) this.spawnAnimal();
      this.animalSpawnTimer = ANIMAL_SPAWN_INTERVAL;
    }

    // Update animals: wander around, flee when the player gets close, otherwise idle
    for (const animal of this.animals) {
      const acx = animal.x + animal.w / 2, acy = animal.y + animal.h / 2;
      const pcx0 = this.player.x + this.player.w / 2, pcy0 = this.player.y + this.player.h / 2;
      animal.knockbackX *= 0.85; animal.knockbackY *= 0.85;
      const adx = acx - pcx0, ady = acy - pcy0;
      const adist = Math.sqrt(adx * adx + ady * ady);

      if (adist < 45) animal.state = 'flee';
      else if (adist > 100) animal.state = 'wander';

      if (animal.state === 'flee' && adist > 0) {
        const s = ANIMAL_STATS[animal.type].fleeSpeed * dtFactor;
        const mx = (adx / adist) * s + animal.knockbackX;
        const my = (ady / adist) * s + animal.knockbackY;
        if (!this.checkCollision(animal.x + mx, animal.y, animal.w, animal.h)) animal.x += mx;
        if (!this.checkCollision(animal.x, animal.y + my, animal.w, animal.h)) animal.y += my;
        animal.direction = adx > 0 ? Direction.Right : Direction.Left;
      } else {
        animal.wanderTimer -= dt;
        if (animal.wanderTimer <= 0) { animal.wanderAngle = Math.random() * Math.PI * 2; animal.wanderTimer = 1500 + Math.random() * 2500; }
        const mx = Math.cos(animal.wanderAngle) * animal.speed * 0.5 * dtFactor + animal.knockbackX;
        const my = Math.sin(animal.wanderAngle) * animal.speed * 0.5 * dtFactor + animal.knockbackY;
        if (!this.checkCollision(animal.x + mx, animal.y, animal.w, animal.h)) animal.x += mx;
        if (!this.checkCollision(animal.x, animal.y + my, animal.w, animal.h)) animal.y += my;
        if (Math.abs(mx) > 0.05) animal.direction = mx > 0 ? Direction.Right : Direction.Left;
      }
      if (animal.flashTimer > 0) animal.flashTimer -= dt;
      animal.animTimer += dt;
    }
    // Despawn animals that wandered very far away, to keep the world tidy
    this.animals = this.animals.filter(a => {
      const dx = (a.x - this.player.x), dy = (a.y - this.player.y);
      return Math.sqrt(dx * dx + dy * dy) < 900;
    });

    // ─── Pet companion: follows the player and auto-attacks nearby monsters ───
    if (this.pet) {
      const pet = this.pet;
      const info = PET_INFO[pet.type];
      const prevX = pet.x, prevY = pet.y;
      pet.animTimer += dt;
      pet.attackCooldown -= dt;

      // Follow the player at a small offset behind/beside them, based on facing direction
      pet.state = 'follow';
      const pcx = this.player.x + this.player.w / 2, pcy = this.player.y + this.player.h / 2;
      let offX = -12, offY = 6;
      if (this.player.direction === Direction.Left) { offX = 12; offY = 6; }
      else if (this.player.direction === Direction.Right) { offX = -12; offY = 6; }
      else if (this.player.direction === Direction.Up) { offX = 0; offY = 12; }
      else if (this.player.direction === Direction.Down) { offX = 0; offY = -10; }
      const targetX = pcx + offX - pet.w / 2, targetY = pcy + offY - pet.h / 2;
      const fdx = targetX - pet.x, fdy = targetY - pet.y;
      const fdist = Math.hypot(fdx, fdy);
      if (fdist > 220) { pet.x = targetX; pet.y = targetY; } // teleport catch-up if it fell way behind
      else if (fdist > 5) {
        const spd = Math.min(fdist * 0.07, 2.8);
        pet.x += (fdx / fdist) * spd; pet.y += (fdy / fdist) * spd;
        if (Math.abs(fdx) > Math.abs(fdy)) pet.direction = fdx > 0 ? Direction.Right : Direction.Left;
      }

      // Sparkly movement trail — a little "xịn xò" flourish so the pet feels alive as it moves
      pet.trailTimer -= dt;
      const movedDist = Math.hypot(pet.x - prevX, pet.y - prevY);
      if (movedDist > 0.25 && pet.trailTimer <= 0) {
        pet.trailTimer = 90;
        this.particles.push({
          x: pet.x + pet.w / 2, y: pet.y + pet.h / 2 + 2,
          vx: (Math.random() - 0.5) * 0.3, vy: -0.3 - Math.random() * 0.3,
          life: 420, maxLife: 420, color: info.accent, size: 1.5, type: 'sparkle',
        });
      }
      this.enemies = this.enemies.filter(e => e.health > 0);
    }

    // Giant eagle: a purely ambient flyover that periodically sweeps across the map and vanishes
    if (this.eagle) {
      this.eagle.x += this.eagle.vx; this.eagle.y += this.eagle.vy;
      this.eagle.life -= dt;
      const margin = 200;
      if (this.eagle.life <= 0 ||
          this.eagle.x < this.player.x - this.width - margin || this.eagle.x > this.player.x + this.width + margin ||
          this.eagle.y < this.player.y - this.height - margin || this.eagle.y > this.player.y + this.height + margin) {
        this.eagle = null;
      }
    } else {
      this.eagleTimer -= dt;
      if (this.eagleTimer <= 0) {
        const pcx = this.player.x + this.player.w / 2, pcy = this.player.y + this.player.h / 2;
        const fromLeft = Math.random() < 0.5;
        const startX = pcx + (fromLeft ? -1 : 1) * (this.width / 2 + 150);
        const startY = pcy + (Math.random() - 0.5) * this.height * 0.6;
        const spd = 1.4 + Math.random() * 0.6;
        this.eagle = { x: startX, y: startY, vx: (fromLeft ? 1 : -1) * spd, vy: (Math.random() - 0.5) * 0.15, scale: 3 + Math.random(), life: 20000 };
        SFX.bossRoar();
        this.eagleTimer = EAGLE_MIN_INTERVAL + Math.random() * (EAGLE_MAX_INTERVAL - EAGLE_MIN_INTERVAL);
      }
    }

    // ── Ambient atmosphere: cloud shadows drifting overhead, occasional wind gusts that sway
    // the grass/trees and blow leaves across the screen, small bird flocks passing by, and
    // fish leaping out of nearby lakes/ponds. All purely visual/audio flavor, no gameplay effect. ──
    {
    const dpr = window.devicePixelRatio || 1;
    const vw = this.width / (this.zoom * dpr), vh = this.height / (this.zoom * dpr);

    // Clouds: slow independent drift; gusts push them along a little faster
    const cloudSpeed = (1 + this.windGust * 2.5) * (dt / 16.7);
    for (const c of this.clouds) {
      c.x += c.vx * cloudSpeed;
      if (Math.hypot(c.x - this.player.x, c.y - this.player.y) > 1100) {
        c.x = this.player.x - 950 + (Math.random() - 0.5) * 300;
        c.y = this.player.y + (Math.random() - 0.5) * 1400;
      }
    }

    // Wind gusts: ramp sway up then back down, blow a few leaves across the screen, soft whoosh sound
    if (this.windDuration > 0) {
      this.windDuration -= dt;
      const remain = Math.max(0, this.windDuration);
      this.windGust = remain > 700 ? 1 : remain / 700;
      if (Math.random() < 0.3) {
        this.particles.push({
          x: this.camera.x - 10, y: this.camera.y + Math.random() * vh,
          vx: 1.5 + Math.random() * 1.3, vy: (Math.random() - 0.5) * 0.4,
          life: 1800, maxLife: 1800, color: Math.random() < 0.5 ? '#6a8a3a' : '#8a9a4a',
          size: 2 + Math.random() * 1.5, type: 'leaf',
        });
      }
      if (this.windDuration <= 0) this.windGust = 0;
    } else {
      this.windTimer -= dt;
      if (this.windTimer <= 0) {
        this.windDuration = 2800 + Math.random() * 2400;
        SFX.wind();
        this.windTimer = WIND_GUST_MIN_INTERVAL + Math.random() * (WIND_GUST_MAX_INTERVAL - WIND_GUST_MIN_INTERVAL);
      }
    }

    // Fish leaping: animate the arc, then splash + sound on landing
    for (let i = this.fishJumps.length - 1; i >= 0; i--) {
      const f = this.fishJumps[i];
      f.timer -= dt;
      if (f.timer <= 0) {
        this.spawnParticles(f.x, f.y, 6, 'rgba(210,230,245,0.7)', 1.4, 'splash');
        SFX.splash();
        this.fishJumps.splice(i, 1);
      }
    }
    this.fishJumpTimer -= dt;
    if (this.fishJumpTimer <= 0 && this.fishJumps.length < 3) {
      this.fishJumpTimer = FISH_JUMP_MIN_INTERVAL + Math.random() * (FISH_JUMP_MAX_INTERVAL - FISH_JUMP_MIN_INTERVAL);
      const sTX = Math.max(0, Math.floor(this.camera.x / TILE_SIZE));
      const sTY = Math.max(0, Math.floor(this.camera.y / TILE_SIZE));
      const eTX = Math.min(WORLD_WIDTH, Math.ceil((this.camera.x + vw) / TILE_SIZE));
      const eTY = Math.min(WORLD_HEIGHT, Math.ceil((this.camera.y + vh) / TILE_SIZE));
      const candidates: { x: number; y: number }[] = [];
      for (let ty = sTY; ty < eTY; ty++)
        for (let tx = sTX; tx < eTX; tx++) {
          const t = this.world[ty]?.[tx];
          if (t && (t.type === TileType.Water || t.type === TileType.FishingSpot) && Math.random() < 0.2) candidates.push({ x: tx, y: ty });
        }
      if (candidates.length) {
        const c = candidates[Math.floor(Math.random() * candidates.length)];
        this.fishJumps.push({
          x: c.x * TILE_SIZE + TILE_SIZE / 2, y: c.y * TILE_SIZE + TILE_SIZE / 2,
          timer: 750, duration: 750, dir: Math.random() < 0.5 ? 1 : -1,
        });
        this.spawnParticles(c.x * TILE_SIZE + TILE_SIZE / 2, c.y * TILE_SIZE + TILE_SIZE / 2, 3, 'rgba(210,230,245,0.5)', 1, 'splash');
      }
    }

    // Bird flocks: sweep across the sky like the giant eagle, but small and in loose groups
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i];
      b.x += b.vx; b.y += b.vy;
      const margin = 150;
      if (b.x < this.player.x - this.width - margin || b.x > this.player.x + this.width + margin ||
          b.y < this.player.y - this.height - margin || b.y > this.player.y + this.height + margin) {
        this.birds.splice(i, 1);
      }
    }
    this.birdFlockTimer -= dt;
    if (this.birdFlockTimer <= 0 && this.birds.length === 0) {
      const pcx = this.player.x + this.player.w / 2, pcy = this.player.y + this.player.h / 2;
      const fromLeft = Math.random() < 0.5;
      const startX = pcx + (fromLeft ? -1 : 1) * (this.width / 2 + 100);
      const startY = pcy + (Math.random() - 0.5) * this.height * 0.5;
      const spd = 1.8 + Math.random() * 0.8;
      const count = 4 + Math.floor(Math.random() * 5);
      for (let i = 0; i < count; i++) {
        this.birds.push({
          x: startX - (fromLeft ? 1 : -1) * i * 9 + (Math.random() - 0.5) * 6,
          y: startY + (i % 2 === 0 ? -1 : 1) * i * 4 + (Math.random() - 0.5) * 6,
          vx: (fromLeft ? 1 : -1) * (spd + Math.random() * 0.3), vy: (Math.random() - 0.5) * 0.15,
          phase: Math.random() * Math.PI * 2, scale: 0.8 + Math.random() * 0.5,
        });
      }
      SFX.birdChirp();
      if (Math.random() < 0.6) setTimeout(() => SFX.birdChirp(), 300 + Math.random() * 400);
      this.birdFlockTimer = BIRD_FLOCK_MIN_INTERVAL + Math.random() * (BIRD_FLOCK_MAX_INTERVAL - BIRD_FLOCK_MIN_INTERVAL);
    }

    // Butterflies: flutter around during day, especially near flowers/grass
    const isNightTime = (this.dayTime / DAY_LENGTH) >= 0.5 && (this.dayTime / DAY_LENGTH) < 0.85;
    if (!isNightTime && this.butterflies.length < 15 && Math.random() < 0.04) {
      const bAngle = Math.random() * Math.PI * 2;
      const bDist = 100 + Math.random() * 200;
      const bx = this.player.x + Math.cos(bAngle) * bDist;
      const by = this.player.y + Math.sin(bAngle) * bDist;
      const colors = ['#ffd700', '#ff69b4', '#40e0d0', '#ff8c00', '#ba55d3'];
      this.butterflies.push({
        x: bx, y: by,
        vx: (Math.random() - 0.5) * 1.0, vy: (Math.random() - 0.5) * 1.0,
        color: colors[Math.floor(Math.random() * colors.length)],
        phase: Math.random() * Math.PI * 2,
        life: 5000 + Math.random() * 8000
      });
    }

    for (let i = this.butterflies.length - 1; i >= 0; i--) {
      const b = this.butterflies[i];
      b.life -= dt;
      b.phase += dt * 0.015;
      b.vx += Math.sin(b.phase) * 0.15;
      b.vy += Math.cos(b.phase) * 0.15;
      b.vx = Math.max(-1.5, Math.min(1.5, b.vx));
      b.vy = Math.max(-1.5, Math.min(1.5, b.vy));
      b.x += b.vx; b.y += b.vy;

      if (b.life <= 0 || Math.hypot(b.x - this.player.x, b.y - this.player.y) > 800) {
        this.butterflies.splice(i, 1);
      }
    }

    // Fireflies: drift and glow softly during night
    if (isNightTime && this.fireflies.length < 25 && Math.random() < 0.08) {
      const fAngle = Math.random() * Math.PI * 2;
      const fDist = 50 + Math.random() * 150;
      this.fireflies.push({
        x: this.player.x + Math.cos(fAngle) * fDist,
        y: this.player.y + Math.sin(fAngle) * fDist,
        vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
        brightness: 0,
        phase: Math.random() * Math.PI * 2
      });
    }

    for (let i = this.fireflies.length - 1; i >= 0; i--) {
      const f = this.fireflies[i];
      f.phase += dt * 0.003;
      f.brightness = (Math.sin(f.phase) + 1) / 2;
      f.x += f.vx + Math.sin(f.phase) * 0.1;
      f.y += f.vy + Math.cos(f.phase) * 0.1;

      if (Math.hypot(f.x - this.player.x, f.y - this.player.y) > 500) {
        this.fireflies.splice(i, 1);
      }
    }

    // Ambient Sound Ticker
    this.ambientCheckTimer -= dt;
    if (this.ambientCheckTimer <= 0) {
      this.ambientCheckTimer = 2500 + Math.random() * 1500;
      
      const ptx = Math.floor((this.player.x + this.player.w / 2) / TILE_SIZE);
      const pty = Math.floor((this.player.y + this.player.h) / TILE_SIZE);
      const currentTile = this.world[pty]?.[ptx];

      if (currentTile) {
        const pBiome = currentTile.biome;
        const pTileType = currentTile.type;

        if (isNightTime && Math.random() < 0.35) {
          SFX.owlHoot();
        } else if (pBiome === Biome.Forest && !isNightTime && Math.random() < 0.45) {
          SFX.birdChirp();
        }

        if (pBiome === Biome.Mountains || pBiome === Biome.Desert || pBiome === Biome.Snow || pBiome === Biome.Plains) {
          if (Math.random() < 0.35) {
            SFX.wind();
          }
        }

        if (pTileType === TileType.CaveFloor || pTileType === TileType.CaveWall || pTileType === TileType.CaveEntrance) {
          if (Math.random() < 0.6) {
            SFX.caveDrip();
          }
        }

        let nearWater = false;
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            const checkTile = this.world[pty + dy]?.[ptx + dx];
            if (checkTile && (checkTile.type === TileType.Water || checkTile.type === TileType.FishingSpot)) {
              nearWater = true;
              break;
            }
          }
          if (nearWater) break;
        }
        if (nearWater && Math.random() < 0.5) {
          SFX.waterLap();
        }
      }
    }

    // Boss heartbeat music
    const activeBosses = this.enemies.filter(e => e.isBoss && e.health > 0);
    if (activeBosses.length > 0) {
      this.bossMusicTimer -= dt;
      if (this.bossMusicTimer <= 0) {
        this.bossMusicTimer = 1000;
        SFX.bossBeat();
      }
    } else {
      this.bossMusicTimer = 0;
    }
    }

    // Update enemies
    for (const enemy of this.enemies) {
      const ecx = enemy.x + enemy.w / 2, ecy = enemy.y + enemy.h / 2;
      const pcx = this.player.x + this.player.w / 2, pcy = this.player.y + this.player.h / 2;
      enemy.knockbackX *= 0.85; enemy.knockbackY *= 0.85;
      const edx = pcx - ecx, edy = pcy - ecy;
      const edist = Math.sqrt(edx * edx + edy * edy);

      // State machine: patrol, chase, attack
      if (enemy.state === 'patrol') {
        enemy.patrolTimer -= dt;
        if (enemy.patrolTimer <= 0) { enemy.patrolAngle = Math.random() * Math.PI * 2; enemy.patrolTimer = 2000 + Math.random() * 3000; }
        const pmx = Math.cos(enemy.patrolAngle) * enemy.speed * 0.4 * dtFactor + enemy.knockbackX;
        const pmy = Math.sin(enemy.patrolAngle) * enemy.speed * 0.4 * dtFactor + enemy.knockbackY;
        if (!this.checkCollision(enemy.x + pmx, enemy.y, enemy.w, enemy.h)) enemy.x += pmx;
        if (!this.checkCollision(enemy.x, enemy.y + pmy, enemy.w, enemy.h)) enemy.y += pmy;
        if (edist < enemy.detectionRange) enemy.state = 'chase';
      } else if (enemy.state === 'chase') {
        if (edist > enemy.detectionRange * 2) { enemy.state = 'patrol'; }
        else if (edist > 2) {
          const emx = (edx / edist) * enemy.speed * dtFactor + enemy.knockbackX;
          const emy = (edy / edist) * enemy.speed * dtFactor + enemy.knockbackY;
          if (!this.checkCollision(enemy.x + emx, enemy.y, enemy.w, enemy.h)) enemy.x += emx;
          if (!this.checkCollision(enemy.x, enemy.y + emy, enemy.w, enemy.h)) enemy.y += emy;
        }
        if (Math.abs(edx) > Math.abs(edy)) enemy.direction = edx > 0 ? Direction.Right : Direction.Left;
        else enemy.direction = edy > 0 ? Direction.Down : Direction.Up;
      }

      // Enemy specific behaviors
      if (enemy.state === 'chase' || enemy.state === 'exploding') {
        enemy.attackTimer -= dt;

        switch (enemy.type) {
          case 'creeper':
            if (enemy.state !== 'exploding' && edist < 40) {
              enemy.state = 'exploding';
              enemy.attackTimer = 1500; // 1.5s to detonate
              enemy.flashTimer = 1500; // Flash red before explosion
              SFX.bossBeat(); // Placeholder for hiss
            } else if (enemy.state === 'exploding') {
              // Lock movement while exploding
              enemy.speed = 0;
              enemy.flashTimer = 100; // Constant flashing
              if (enemy.attackTimer <= 0) {
                // Explode!
                this.spawnParticles(ecx, ecy, 50, '#ff4444', 4);
                SFX.explosion(); // We'll add this if needed, or use hit()
                this.screenShake = { timer: 400, intensity: 10 };
                // Damage player if close
                if (edist < 80) {
                  const dmg = Math.max(1, 25 - this.totalDefense());
                  this.player.health -= dmg;
                  this.player.invincibleTimer = 1000;
                  this.player.flashTimer = 400;
                  this.damageNumbers.push({ x: pcx, y: pcy - 10, text: `-${dmg}`, life: 600, color: '#ff4444' });
                  SFX.hurt();
                  if (this.player.health <= 0) { this.player.health = 0; this.gameOver(); return; }
                }
                // Kill creeper
                enemy.health = 0;
              }
            }
            break;
            
          case 'skeleton':
          case 'stray':
          case 'pillager':
          case 'witch':
          case 'blaze':
          case 'ghast':
            if (enemy.attackTimer <= 0 && edist <= enemy.attackRange) {
              enemy.attackTimer = 2000; // 2 seconds between shots
              const a = Math.atan2(edy, edx);
              // Spawn projectile
              this.projectiles.push({
                x: ecx, y: ecy,
                vx: Math.cos(a) * 3, vy: Math.sin(a) * 3,
                life: 1000,
                damage: enemy.damage,
                isFriendly: false,
                type: 'arrow'
              });
              SFX.swing(); // Bow shoot sound
            }
            break;
        }
      }

      // Boss special attacks
      if (enemy.isBoss && enemy.state === 'chase') {
        enemy.bossTimer += dt;
        if (enemy.bossTimer > 3000) {
          enemy.bossTimer = 0;
          enemy.bossPhase = (enemy.bossPhase + 1) % 3;
          // Phase 0: charge, Phase 1: fire breath (particles), Phase 2: summon
          if (enemy.bossPhase === 1) {
            const a = Math.atan2(edy, edx);
            for (let i = 0; i < 8; i++) {
              this.particles.push({ x: ecx, y: ecy, vx: Math.cos(a + (Math.random() - 0.5)) * 3, vy: Math.sin(a + (Math.random() - 0.5)) * 3,
                life: 500, maxLife: 500, color: '#f80', size: 3, type: 'fire' });
            }
            // Area damage
            if (edist < 50) {
              this.player.health -= 2; this.player.flashTimer = 200;
              SFX.hurt(); this.screenShake = { timer: 200, intensity: 5 };
            }
          }
          if (enemy.bossPhase === 2 && this.enemies.length < MAX_ENEMIES - 2) {
            this.enemies.push(this.makeEnemy('slime', ecx + 20, ecy + 20, 1));
            this.enemies.push(this.makeEnemy('slime', ecx - 20, ecy - 20, 1));
          }
        }
      }

      // Contact damage
      if (this.player.invincibleTimer <= 0 && this.rectsOverlap(this.player.x, this.player.y, this.player.w, this.player.h, enemy.x, enemy.y, enemy.w, enemy.h)) {
        const dmg = Math.max(1, enemy.damage - this.totalDefense());
        this.player.health -= dmg;
        this.player.invincibleTimer = 1000;
        this.player.flashTimer = 400;
        SFX.hurt();
        this.screenShake = { timer: SCREEN_SHAKE_DURATION, intensity: SCREEN_SHAKE_INTENSITY };
        this.spawnParticles(pcx, pcy, 8, '#e44', 2);
        this.damageNumbers.push({ x: pcx, y: pcy - 10, text: `-${dmg}`, life: 600, color: '#ff4444' });
        if (edist > 0) {
          const kbx = (-edx / edist) * 8, kby = (-edy / edist) * 8;
          if (!this.checkCollision(this.player.x + kbx, this.player.y, this.player.w, this.player.h)) this.player.x += kbx;
          if (!this.checkCollision(this.player.x, this.player.y + kby, this.player.w, this.player.h)) this.player.y += kby;
        }
        if (this.player.health <= 0) {
          this.player.health = 0;
          this.spawnParticles(pcx, pcy, 30, '#e44', 3);
          this.screenShake = { timer: 400, intensity: 8 };
          SFX.gameOver(); this.gameOver(); return;
        }
      }
      if (enemy.flashTimer > 0) enemy.flashTimer -= dt;
    }

    // --- 20 Engagement Features: Automatic Sentry Turret & Baby Dragon Active Shooting ---
    this.turretCooldown = (this.turretCooldown || 0) - dt;
    this.petAttackCooldown = (this.petAttackCooldown || 0) - dt;

    if (this.player.baseTurretLevel && this.player.baseTurretLevel > 0 && this.turretCooldown <= 0) {
      // Find closest enemy
      let closestEnemy: any = null;
      let minDist = 160;
      for (const enemy of this.enemies) {
        if (enemy.health <= 0) continue;
        const dx = (enemy.x + enemy.w / 2) - (this.player.x + this.player.w / 2);
        const dy = (enemy.y + enemy.h / 2) - (this.player.y + this.player.h / 2);
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < minDist) {
          minDist = dist;
          closestEnemy = enemy;
        }
      }
      if (closestEnemy) {
        const damage = 2 * this.player.baseTurretLevel + 2;
        closestEnemy.health -= damage;
        closestEnemy.knockbackX = ((closestEnemy.x - this.player.x) > 0 ? 1 : -1) * 3;
        closestEnemy.knockbackY = ((closestEnemy.y - this.player.y) > 0 ? 1 : -1) * 3;
        closestEnemy.flashTimer = 200;

        // Visual feedback
        this.spawnParticles(closestEnemy.x + closestEnemy.w / 2, closestEnemy.y + closestEnemy.h / 2, 8, '#4ae0a0', 1.5);
        this.damageNumbers.push({
          x: closestEnemy.x + closestEnemy.w / 2,
          y: closestEnemy.y - 12,
          text: `💥 Trụ Thủ: -${damage}`,
          life: 800,
          color: '#4ae0a0'
        });

        // Trigger weekly quest update if boss/mobs killed
        if (closestEnemy.health <= 0) {
          this.handleWeeklyQuestProgress('wq_boss', closestEnemy.isBoss ? 1 : 0);
          this.player.score += closestEnemy.scoreValue || 10;
          this.addXP(closestEnemy.xpValue || 5);
        }

        this.turretCooldown = 1500; // 1.5 second shoot rate
      }
    }

    if (this.player.hasPet && this.player.petType === 'baby_dragon' && this.petAttackCooldown <= 0) {
      // Find closest enemy
      let closestEnemy: any = null;
      let minDist = 120;
      for (const enemy of this.enemies) {
        if (enemy.health <= 0) continue;
        const dx = (enemy.x + enemy.w / 2) - (this.player.x + this.player.w / 2);
        const dy = (enemy.y + enemy.h / 2) - (this.player.y + this.player.h / 2);
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < minDist) {
          minDist = dist;
          closestEnemy = enemy;
        }
      }
      if (closestEnemy) {
        const damage = 4 + (this.player.petLevel || 1);
        closestEnemy.health -= damage;
        closestEnemy.flashTimer = 200;

        // Fireball particles
        this.spawnParticles(closestEnemy.x + closestEnemy.w / 2, closestEnemy.y + closestEnemy.h / 2, 6, '#ff6600', 2);
        this.damageNumbers.push({
          x: closestEnemy.x + closestEnemy.w / 2,
          y: closestEnemy.y - 10,
          text: `🔥 Rồng Con: -${damage}`,
          life: 800,
          color: '#ff6600'
        });

        if (closestEnemy.health <= 0) {
          this.handleWeeklyQuestProgress('wq_boss', closestEnemy.isBoss ? 1 : 0);
          this.player.score += closestEnemy.scoreValue || 10;
          this.addXP(closestEnemy.xpValue || 5);
        }

        this.petAttackCooldown = 2000; // 2 seconds
      }
    }

    // Pickup items
    for (let i = this.droppedItems.length - 1; i >= 0; i--) {
      const item = this.droppedItems[i];
      item.life -= dt;
      if (item.noPickup && item.noPickup > 0) item.noPickup -= dt;
      const dist = Math.sqrt((this.player.x + 7 - item.x) ** 2 + (this.player.y + 7 - item.y) ** 2);
      const pickupLocked = !!item.noPickup && item.noPickup > 0;
      if (!pickupLocked && dist < 30) {
        const a = Math.atan2(this.player.y + 7 - item.y, this.player.x + 7 - item.x);
        item.x += Math.cos(a) * 3; item.y += Math.sin(a) * 3;
      }
      if (!pickupLocked && dist < 12) {
        if (item.type === ItemType.Heart) {
          this.player.health = Math.min(this.player.health + 3, this.player.maxHealth);
          this.spawnParticles(this.player.x + 7, this.player.y + 7, 8, '#e44', 2);
          SFX.heal();
        } else {
          this.giveItem(item.type, item.count, item.rarity);
          this.autoEquip(item.type, item.rarity, false);
          const scoreMap: Partial<Record<ItemType, number>> = {
            [ItemType.Wood]: 2, [ItemType.Stone]: 3, [ItemType.Iron]: 5, [ItemType.Gold]: 8,
            [ItemType.Coal]: 4, [ItemType.Crystal]: 12, [ItemType.Ruby]: 20, [ItemType.Sapphire]: 20,
            [ItemType.Coin]: 1, [ItemType.RawMeat]: 3, [ItemType.Berries]: 2, [ItemType.Apple]: 3,
          };
          this.player.score += (scoreMap[item.type] ?? 1) * item.count;
          SFX.pickup();
        }
        this.spawnParticles(item.x + 4, item.y + 4, 4, '#ffe', 1.5);
        this.droppedItems.splice(i, 1);
        continue;
      }
      if (item.life <= 0) this.droppedItems.splice(i, 1);
    }

    // Auto-upgrade tool level (preserve existing mechanic)
    if (this.player.toolLevel === 0 && this.player.iron >= 5 && this.player.stone >= 3) {
      this.player.toolLevel = 1; this.removeItem(ItemType.Iron, 5); this.removeItem(ItemType.Stone, 3);
      SFX.craft(); this.spawnParticles(this.player.x + 7, this.player.y + 7, 10, '#b0a090', 2);
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: 'Iron Tool!', life: 1200, color: '#b0a090' });
      this.screenShake = { timer: 200, intensity: 3 }; this.recalcStats();
    } else if (this.player.toolLevel === 1 && this.player.gold >= 5 && this.player.iron >= 3) {
      this.player.toolLevel = 2; this.removeItem(ItemType.Gold, 5); this.removeItem(ItemType.Iron, 3);
      SFX.craft(); this.spawnParticles(this.player.x + 7, this.player.y + 7, 15, '#ffe060', 3);
      this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: 'Gold Tool!', life: 1200, color: '#ffe060' });
      this.screenShake = { timer: 300, intensity: 5 }; this.recalcStats();
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx; p.y += p.vy;
      if (p.type !== 'rain' && p.type !== 'snow') p.vy += 0.05;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // Damage numbers
    for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
      const dn = this.damageNumbers[i]; dn.y -= 0.5; dn.life -= dt;
      if (dn.life <= 0) this.damageNumbers.splice(i, 1);
    }

    if (this.screenShake.timer > 0) this.screenShake.timer -= dt;
    if (this.gatherComboTimer > 0) {
      this.gatherComboTimer -= dt;
      if (this.gatherComboTimer <= 0) this.gatherCombo = 0;
    }

    // Decay tile wobbles
    for (let i = this.wobblingTiles.length - 1; i >= 0; i--) {
      const pos = this.wobblingTiles[i];
      const t = this.world[pos.y]?.[pos.x];
      if (t && t.hitWobble && t.hitWobble > 0) {
        t.hitWobble -= dt * 0.006;
        this.markDirty(pos.y, pos.x);
        if (t.hitWobble <= 0) {
          t.hitWobble = 0;
          this.wobblingTiles.splice(i, 1);
        }
      } else {
        this.wobblingTiles.splice(i, 1);
      }
    }

    // Passive score
    if (Math.floor(this.gameTime / 5000) > Math.floor((this.gameTime - dt) / 5000)) this.player.score += 5;

    // Autosave
    this.autosaveTimer -= dt;
    if (this.autosaveTimer <= 0) { this.autosaveTimer = AUTOSAVE_INTERVAL; this.autoSave(); }

    // Detect nearby stations for crafting
    const ptx = Math.floor((this.player.x + this.player.w / 2) / TILE_SIZE);
    const pty = Math.floor((this.player.y + this.player.h / 2) / TILE_SIZE);
    let nearStation: typeof this.craftingStation = 'none';
    for (let dy2 = -2; dy2 <= 2; dy2++)
      for (let dx2 = -2; dx2 <= 2; dx2++) {
        const tx2 = ptx + dx2, ty2 = pty + dy2;
        if (tx2 >= 0 && tx2 < WORLD_WIDTH && ty2 >= 0 && ty2 < WORLD_HEIGHT) {
          const tt = this.world[ty2][tx2].type;
          if (tt === TileType.CraftingTable) nearStation = 'crafting_table';
          else if (tt === TileType.Furnace) nearStation = nearStation !== 'crafting_table' ? 'furnace' : nearStation;
          else if (tt === TileType.Campfire) nearStation = nearStation === 'none' ? 'campfire' : nearStation;
        }
      }
    this.craftingStation = nearStation;

    // Fishing
    if (this.player.isFishing) {
      this.player.fishingTimer -= dt;
      if (this.player.fishingTimer <= 0) {
        this.player.isFishing = false;
        this.giveItem(ItemType.RawFish, 1);
        SFX.fish();
        this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 15, text: 'Caught a fish!', life: 1000, color: '#6090c0' });
        this.player.skills[SkillTree.Farming] = Math.min(10, this.player.skills[SkillTree.Farming] + 0.1);
      }
    }
  }

  tryFish() {
    if (this.player.isFishing) return;
    const ptx = Math.floor((this.player.x + this.player.w / 2) / TILE_SIZE);
    const pty = Math.floor((this.player.y + this.player.h / 2) / TILE_SIZE);
    for (let dy2 = -2; dy2 <= 2; dy2++)
      for (let dx2 = -2; dx2 <= 2; dx2++) {
        const tx2 = ptx + dx2, ty2 = pty + dy2;
        if (tx2 >= 0 && tx2 < WORLD_WIDTH && ty2 >= 0 && ty2 < WORLD_HEIGHT)
          if (this.world[ty2][tx2].type === TileType.FishingSpot || this.world[ty2][tx2].type === TileType.Water) {
            this.player.isFishing = true;
            this.player.fishingTimer = 2000 + Math.random() * 2000;
            this.damageNumbers.push({ x: this.player.x + 7, y: this.player.y - 10, text: 'Fishing...', life: 2000, color: '#6090c0' });
            return;
          }
      }
  }

  tryPlant() {
    if (this.countItem(ItemType.Seeds) <= 0) return;
    let ax = this.player.x + this.player.w / 2, ay = this.player.y + this.player.h / 2;
    switch (this.player.direction) {
      case Direction.Up: ay -= TILE_SIZE; break; case Direction.Down: ay += TILE_SIZE; break;
      case Direction.Left: ax -= TILE_SIZE; break; case Direction.Right: ax += TILE_SIZE; break;
    }
    const tx = Math.floor(ax / TILE_SIZE), ty = Math.floor(ay / TILE_SIZE);
    if (tx >= 0 && tx < WORLD_WIDTH && ty >= 0 && ty < WORLD_HEIGHT) {
      const t = this.world[ty][tx];
      if (t.type === TileType.Grass || t.type === TileType.DarkGrass || t.type === TileType.Farmland) {
        this.world[ty][tx] = { ...t, type: TileType.Crop, health: 0, maxHealth: 0, cropGrowth: 0 };
        this.markDirty(ty, tx);
        this.removeItem(ItemType.Seeds, 1);
        SFX.place();
        this.player.skills[SkillTree.Farming] = Math.min(10, this.player.skills[SkillTree.Farming] + 0.1);
      }
    }
  }

  // If the player's bounding box currently overlaps solid terrain, search outward in a small
  // ring for the closest non-solid tile and snap them there. No-op when they're not stuck.
  unstickPlayer() {
    if (!this.player) return;
    if (!this.checkCollision(this.player.x, this.player.y, this.player.w, this.player.h)) return;
    const cx = Math.floor((this.player.x + this.player.w / 2) / TILE_SIZE);
    const cy = Math.floor((this.player.y + this.player.h / 2) / TILE_SIZE);
    for (let r = 1; r <= 6; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; // only the ring edge at this radius
          const tx = cx + dx, ty = cy + dy;
          if (tx < 0 || tx >= WORLD_WIDTH || ty < 0 || ty >= WORLD_HEIGHT) continue;
          const px = tx * TILE_SIZE + (TILE_SIZE - this.player.w) / 2;
          const py = ty * TILE_SIZE + (TILE_SIZE - this.player.h) / 2;
          if (!this.checkCollision(px, py, this.player.w, this.player.h)) {
            this.player.x = px; this.player.y = py;
            return;
          }
        }
      }
    }
  }

  checkCollision(x: number, y: number, w: number, h: number): boolean {
    const m = 2;
    const left = Math.floor((x + m) / TILE_SIZE), right = Math.floor((x + w - m) / TILE_SIZE);
    const top = Math.floor((y + m) / TILE_SIZE), bottom = Math.floor((y + h - m) / TILE_SIZE);
    for (let ty = top; ty <= bottom; ty++)
      for (let tx = left; tx <= right; tx++) {
        if (tx < 0 || tx >= WORLD_WIDTH || ty < 0 || ty >= WORLD_HEIGHT) return true;
        if (isSolid(this.world[ty][tx].type)) return true;
      }
    return false;
  }

  rectsOverlap(x1: number, y1: number, w1: number, h1: number, x2: number, y2: number, w2: number, h2: number): boolean {
    return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
  }

  render() {
    const ctx = this.ctx, zoom = this.zoom, dpr = window.devicePixelRatio || 1;
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(0, 0, this.width, this.height);
    const viewW = this.width / (zoom * dpr), viewH = this.height / (zoom * dpr);
    if (this.insideHouse) {
      this.camera.x = 140 - viewW / 2;
      this.camera.y = 140 - viewH / 2;
    } else {
      this.camera.x = (this.player?.x ?? 0) + (this.player?.w ?? 0) / 2 - viewW / 2;
      this.camera.y = (this.player?.y ?? 0) + (this.player?.h ?? 0) / 2 - viewH / 2;
      this.camera.x = Math.max(0, Math.min(this.camera.x, WORLD_WIDTH * TILE_SIZE - viewW));
      this.camera.y = Math.max(0, Math.min(this.camera.y, WORLD_HEIGHT * TILE_SIZE - viewH));
    }
    // Snap the camera to whole pixels. Sprites are drawn at rounded integer coordinates, but the
    // camera itself was left as a fractional float (it follows the player's exact float x/y), so
    // every frame the whole world could be offset by a random sub-pixel amount relative to the
    // sprites — this reads as a constant tiny "vibration"/shimmer, and is more noticeable on small
    // screens where a non-integer zoom (2.5x) is used. Rounding removes that sub-pixel remainder.
    this.camera.x = Math.round(this.camera.x);
    this.camera.y = Math.round(this.camera.y);
    let shakeX = 0, shakeY = 0;
    if (this.screenShake.timer > 0) {
      const int = this.screenShake.intensity * (this.screenShake.timer / SCREEN_SHAKE_DURATION);
      shakeX = Math.round((Math.random() - 0.5) * int * 2); shakeY = Math.round((Math.random() - 0.5) * int * 2);
    }
    ctx.save(); ctx.scale(zoom * dpr, zoom * dpr); ctx.translate(-this.camera.x + shakeX, -this.camera.y + shakeY);

    if (this.insideHouse) {
      renderHouseInterior(ctx, this.time, this.player);
      
      // Still draw dropped items inside the house if any
      for (const item of this.droppedItems) renderDroppedItem(ctx, item, this.time);

      // Entity y-sort (only player and pet inside!)
      const entities: { y: number; fn: () => void }[] = [];
      entities.push({ y: this.player.y + this.player.h, fn: () => renderPlayer(ctx, this.player, this.time, this.jumpOffset) });
      if (this.pet) entities.push({ y: this.pet.y + this.pet.h, fn: () => renderPet(ctx, this.pet!, this.time, this.player.petEvolved) });
      entities.sort((a, b) => a.y - b.y);
      for (const e of entities) e.fn();



    } else {
      // Tiles
      const sTX = Math.max(0, Math.floor(this.camera.x / TILE_SIZE) - 1);
      const sTY = Math.max(0, Math.floor(this.camera.y / TILE_SIZE) - 1);
      const eTX = Math.min(WORLD_WIDTH, Math.ceil((this.camera.x + viewW) / TILE_SIZE) + 1);
      const eTY = Math.min(WORLD_HEIGHT, Math.ceil((this.camera.y + viewH) / TILE_SIZE) + 1);
      renderWorld(ctx, this.world, sTX, sTY, eTX, eTY, this.time, this.windGust);

      // Cloud shadows drifting across the ground (disabled to remove green stripes)
      // renderClouds(ctx, this.clouds);

      // Fish leaping out of nearby water
      for (const f of this.fishJumps) renderFishJump(ctx, f);

      // Dropped items
      for (const item of this.droppedItems) renderDroppedItem(ctx, item, this.time);

      // NPCs
      for (const npc of this.npcs) {
        const st = this.getNpcState(npc);
        const marker = npc.type === 'villager' ? 'none' : st === 'locked' ? 'none' : st === 'done' ? 'done' : this.canTurnInNpc(npc) ? 'ready' : 'active';
        renderNPC(ctx, npc, this.time, marker);
      }

      // Entity y-sort
      const entities: { y: number; fn: () => void }[] = [];
      entities.push({ y: this.player.y + this.player.h, fn: () => renderPlayer(ctx, this.player, this.time, this.jumpOffset) });
      const hbPos = this.getHomeBasePos();
      entities.push({ y: hbPos.y + 30, fn: () => renderHomeBase(ctx, hbPos.x, hbPos.y, this.player.homeBaseTier, this.time) });
      for (const e of this.enemies) entities.push({ y: e.y + e.h, fn: () => renderEnemy(ctx, e, this.time) });
      for (const a of this.animals) entities.push({ y: a.y + a.h, fn: () => renderAnimal(ctx, a, this.time) });
      if (this.pet) entities.push({ y: this.pet.y + this.pet.h, fn: () => renderPet(ctx, this.pet!, this.time, this.player.petEvolved) });
      entities.sort((a, b) => a.y - b.y);
      for (const e of entities) e.fn();



      // Giant eagle flyover (rendered above everything else, ambient only)
      if (this.eagle) renderGiantEagle(ctx, this.eagle, this.time);

      // Small bird flocks passing overhead
      for (const b of this.birds) renderBird(ctx, b, this.time);

      // Butterflies and Fireflies
      renderButterflies(ctx, this.butterflies, this.time);
      renderFireflies(ctx, this.fireflies);
    }

    // Rừng Cháy: warm glow under each burning tile
    if (this.burningTiles.length > 0) {
      for (const b of this.burningTiles) {
        const tpx = b.tx * TILE_SIZE + TILE_SIZE / 2, tpy = b.ty * TILE_SIZE + TILE_SIZE / 2;
        const flicker = 0.5 + Math.sin(this.time * 0.02 + b.tx) * 0.15;
        ctx.fillStyle = `rgba(255,100,30,${flicker * 0.35})`;
        ctx.beginPath(); ctx.arc(tpx, tpy, TILE_SIZE * 0.7, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Meteor Rơi: warning ring on the ground + falling streak converging on the target
    if (this.meteors.length > 0) {
      for (const m of this.meteors) {
        const progress = 1 - Math.max(0, m.timer) / m.total; // 0 → 1 as it falls
        const ringPulse = 0.5 + Math.sin(this.time * 0.02) * 0.2;
        ctx.strokeStyle = `rgba(255,80,40,${0.4 + ringPulse * 0.4})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(m.x, m.y, 12, 0, Math.PI * 2); ctx.stroke();
        if (progress < 1) {
          const fallFrom = 90 * (1 - progress);
          ctx.strokeStyle = 'rgba(255,170,60,0.8)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(m.x - fallFrom * 0.5, m.y - fallFrom); ctx.lineTo(m.x, m.y); ctx.stroke();
          ctx.fillStyle = '#ffcc55';
          ctx.beginPath(); ctx.arc(m.x, m.y - fallFrom, 2.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Động Đất: crack ring on the ground + falling rock converging on the target
    if (this.quakeRocks.length > 0) {
      for (const r of this.quakeRocks) {
        const progress = 1 - Math.max(0, r.timer) / r.total; // 0 → 1 as it falls
        const pulse = 0.5 + Math.sin(this.time * 0.025) * 0.2;
        ctx.strokeStyle = `rgba(160,106,58,${0.4 + pulse * 0.4})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(r.x, r.y, 10, 0, Math.PI * 2); ctx.stroke();
        if (progress < 1) {
          const fallFrom = 70 * (1 - progress);
          ctx.strokeStyle = 'rgba(120,90,60,0.8)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(r.x - fallFrom * 0.3, r.y - fallFrom); ctx.lineTo(r.x, r.y); ctx.stroke();
          ctx.fillStyle = '#7a6248';
          ctx.beginPath(); ctx.arc(r.x, r.y - fallFrom, 2.8, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Particles
    for (const p of this.particles) renderParticle(ctx, p);

    // Projectiles
    for (const p of this.projectiles) renderProjectile(ctx, p, this.time);

    // Damage numbers
    for (const dn of this.damageNumbers) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, dn.life / 200);
      
      const isDmg = dn.text.startsWith('-') || dn.text.includes('Combo') || dn.text.includes('🔥');
      const isCrimson = dn.color === '#ff4444' || dn.color === '#ff8800' || dn.color === '#ffdd44';
      
      let scale = 1;
      let rot = 0;
      
      if (isDmg) {
        const age = 600 - Math.max(0, dn.life); 
        if (age < 150) {
          scale = 1 + Math.sin((age / 150) * Math.PI) * 0.5;
        }
        if (dn.text.includes('COMBO') || dn.text.includes('🔥') || isCrimson) {
          scale *= 1.25;
          rot = Math.sin(dn.life * 0.015) * 0.08;
        }
      }
      
      ctx.translate(dn.x, dn.y);
      if (rot !== 0) ctx.rotate(rot);
      if (scale !== 1) ctx.scale(scale, scale);
      
      ctx.fillStyle = dn.color; 
      ctx.font = isDmg ? 'black 7px monospace' : 'bold 6px monospace'; 
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)'; 
      ctx.lineWidth = 1.8;
      ctx.strokeText(dn.text, 0, 0);
      ctx.fillText(dn.text, 0, 0);
      
      ctx.restore();
    }
    ctx.restore();

    if (this.insideHouse) {
      // Warm golden fireplace/indoor ambient glow overlay
      const pulse = Math.sin(this.time * 0.003) * 0.015 + 0.015;
      ctx.fillStyle = `rgba(255, 140, 40, ${0.05 + pulse})`;
      ctx.fillRect(0, 0, this.width, this.height);
    } else {
      // Day/night overlay
      renderDayNight(ctx, this.dayTime, DAY_LENGTH, this.width, this.height, 2 - this.nightVisionDecayMult());

      // Weather overlay
      renderWeather(ctx, this.weather, this.width, this.height, this.time);

      // Blood Moon: pulsing red haze over the whole screen
      if (this.worldEvent === WorldEventType.BloodMoon) {
        const pulse = 0.16 + Math.sin(this.time * 0.0015) * 0.05;
        ctx.fillStyle = `rgba(160,10,10,${pulse})`; ctx.fillRect(0, 0, this.width, this.height);
      }

      // Động Đất: faint dusty brown haze over the whole screen
      if (this.worldEvent === WorldEventType.Earthquake) {
        const pulse = 0.1 + Math.sin(this.time * 0.002) * 0.03;
        ctx.fillStyle = `rgba(120,90,50,${pulse})`; ctx.fillRect(0, 0, this.width, this.height);
      }
    }

    // Vignette
    const vG = ctx.createRadialGradient(this.width / 2, this.height / 2, this.height * 0.3, this.width / 2, this.height / 2, this.height * 0.8);
    vG.addColorStop(0, 'rgba(0,0,0,0)'); vG.addColorStop(1, 'rgba(0,0,0,0.4)');
    ctx.fillStyle = vG; ctx.fillRect(0, 0, this.width, this.height);

    // Low health warning
    if (this.player && this.player.health <= 3) {
      const pulse = Math.sin(this.time * 0.008) * 0.1 + 0.1;
      ctx.fillStyle = `rgba(180,20,20,${pulse})`; ctx.fillRect(0, 0, this.width, this.height);
    }

    // HUD
    if (this.player) renderHUD(ctx, this.player, this.width / dpr, this.time, this.gameTime, this.craftingStation, this.weather, this.dayTime, DAY_LENGTH, this.enemies.filter(e => e.isBoss && e.health > 0));

    // Random world-event banner (top-center): icon + name + remaining-time bar
    if (this.worldEvent) {
      const info = WORLD_EVENT_INFO[this.worldEvent];
      const canvasWidth = this.width / dpr;
      const sc2 = Math.min(canvasWidth / 400, 2);
      ctx.save(); ctx.setTransform(sc2, 0, 0, sc2, 0, 0);
      const hw2 = canvasWidth / sc2;
      const bw = 150, bh = 22, bx = hw2 / 2 - bw / 2, by = 60;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = info.color; ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, bw, bh);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '10px monospace';
      ctx.fillStyle = info.color;
      ctx.fillText(`${info.icon} ${info.name}`, bx + bw / 2, by + 9);
      // Countdown bar showing time left in the event
      const pct = this.worldEventDuration > 0 ? Math.max(0, Math.min(1, this.worldEventTimer / this.worldEventDuration)) : 0;
      const barW = bw - 8;
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(bx + 4, by + bh - 6, barW, 3);
      ctx.fillStyle = info.color;
      ctx.fillRect(bx + 4, by + bh - 6, barW * pct, 3);
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    // "Sự Thanh Trừng" dread countdown (top-center, below the world-event banner if one
    // is showing): big and always visible while playing. Pulses harder in the last 10s.
    // See triggerPurgeWave() for what actually happens when it hits zero.
    {
      const canvasWidth3 = this.width / dpr;
      const sc3 = Math.min(canvasWidth3 / 400, 2);
      ctx.save(); ctx.setTransform(sc3, 0, 0, sc3, 0, 0);
      const hw3 = canvasWidth3 / sc3;
      const pw = 190, ph = 38, px = hw3 / 2 - pw / 2, py = 60 + (this.worldEvent ? 24 : 0);
      const secLeft = Math.max(0, this.purgeTimer) / 1000;
      const urgent = secLeft <= 10;
      const flash = urgent ? Math.sin(this.time * 0.02) * 0.5 + 0.5 : 0;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = urgent ? `rgba(60,0,0,${0.55 + flash * 0.25})` : 'rgba(0,0,0,0.55)';
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = urgent ? `rgba(255,${Math.floor(60 - flash * 40)},${Math.floor(60 - flash * 40)},1)` : '#7a1e1e';
      ctx.lineWidth = urgent ? 2 : 1;
      ctx.strokeRect(px, py, pw, ph);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '9px monospace';
      ctx.fillStyle = urgent ? '#ffdddd' : '#e05050';
      ctx.fillText('☠ SỰ THANH TRỪNG SẼ DIỄN RA SAU', px + pw / 2, py + 11);
      const mm = Math.floor(secLeft / 60), ss = Math.floor(secLeft % 60);
      ctx.font = 'bold 18px monospace';
      ctx.fillStyle = urgent ? `rgb(255,${Math.floor(80 + flash * 100)},${Math.floor(80 + flash * 100)})` : '#ff5050';
      ctx.fillText(`${mm}:${ss.toString().padStart(2, '0')}`, px + pw / 2, py + 27);
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    // Quest guide arrow: points off-screen towards whichever story NPC has the player's next
    // objective, for the entire questline (not just the opening quest).
    if (this.player && !this.dialogNPC && !this.showMap && !this.showFullscreenMap) {
      const guideNpc = this.getGuideNpc();
      if (guideNpc) {
        const ready = this.canTurnInNpc(guideNpc);
        const label = `${ready ? '✓' : '!'} ${guideNpc.name}`;
        renderQuestArrow(ctx, guideNpc, this.player, this.camera, viewW, viewH, this.width / dpr, this.height / dpr, this.time, label);
      }
      
      if (this.waypoint) {
        renderWaypointArrow(ctx, this.waypoint, this.player, this.camera, viewW, viewH, this.width / dpr, this.height / dpr, this.time, '📌 ĐIỂM ĐÁNH DẤU');
      }
    }

    // Pet badge (name + level, top-right corner)
    if (this.player?.hasPet && this.player.petType) {
      renderPetBadge(ctx, this.player.petType, this.player.petLevel, this.player.petXp, 20 + this.player.petLevel * 15, this.width / dpr, this.time, this.player.petName ?? undefined, this.player.petEvolved);
    }

    // Minimap
    if (this.showMap) {
      const npcInfo = this.npcs.map(n => ({
        npc: n, state: this.getNpcState(n), canTurnIn: this.canTurnInNpc(n),
      }));
      renderMinimap(ctx, this.world, this.player, this.enemies, npcInfo, this.width / dpr, this.height / dpr, this.time);
    }

    // Fullscreen Map
    if (this.showFullscreenMap) {
      renderFullscreenMap(ctx, this.world, this.player, this.width / dpr, this.height / dpr, this.waypoint, this.time);
    }
    
    // Toasts
    renderToasts(ctx, this.toasts, this.width / dpr);

    // Achievement popup
    if (this.currentAchievement && this.showAchievementTimer > 0) {
      const scale2 = Math.min(this.width / dpr / 400, 2);
      ctx.save(); ctx.setTransform(scale2, 0, 0, scale2, 0, 0);
      const hw = (this.width / dpr) / scale2;
      const alpha = this.showAchievementTimer > 2500 ? (3000 - this.showAchievementTimer) / 500 :
                    this.showAchievementTimer < 500 ? this.showAchievementTimer / 500 : 1;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(hw / 2 - 90, 55, 180, 30);
      ctx.strokeStyle = '#ffe060'; ctx.lineWidth = 1; ctx.strokeRect(hw / 2 - 90, 55, 180, 30);
      ctx.fillStyle = '#ffe060'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${this.currentAchievement.icon} ${this.currentAchievement.name}`, hw / 2, 68);
      ctx.fillStyle = '#aaa'; ctx.font = '7px monospace';
      ctx.fillText(this.currentAchievement.description, hw / 2, 79);
      ctx.globalAlpha = 1; ctx.restore();
    }

    // Tutorial
    if (this.gameTime < 8000 && this.gameTime > 0) {
      const alpha2 = this.gameTime < 7000 ? 0.8 : 0.8 * (1 - (this.gameTime - 7000) / 1000);
      const sc = Math.min(this.width / dpr / 400, 2);
      ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, 0);
      const hw = (this.width / dpr) / sc, hy = (this.height / dpr) / sc - 70;
      ctx.globalAlpha = alpha2;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(hw / 2 - 120, hy - 6, 240, 36);
      ctx.fillStyle = '#ccc'; ctx.font = '9px monospace'; ctx.textAlign = 'center';
      const isMob = 'ontouchstart' in window;
      ctx.fillText(isMob ? 'Joystick to move, ⚔️ to attack' : 'WASD move, SPACE attack, I inventory', hw / 2, hy + 6);
      ctx.fillText(isMob ? 'Tap items to use, Talk near NPCs' : 'C craft, M map, K skills, F fish, R plant, T talk', hw / 2, hy + 20);
      ctx.globalAlpha = 1; ctx.restore();
    }

    this.renderHungerDegradation();
    this.renderLowHealthVignette();
  }

  // ─── Hunger visual degradation (post-process) ───
  // Runs after everything else has been drawn, so it affects the whole frame — world, HUD,
  // toasts, all of it — the same way real starvation would blur your vision and darken the
  // edges regardless of what you're looking at. Cost-free when the player isn't hungry.
  renderHungerDegradation() {
    const amt = this.hungerDegradation;
    if (amt <= 0.01) return;
    const ctx = this.ctx, w = this.width, h = this.height;

    // Pixelation/blur: downscale the just-rendered frame onto a small offscreen canvas,
    // then stretch it back up with smoothing on. The lower the downscale factor, the
    // blockier/softer the result. Blended in via alpha so it eases in with hunger.
    const scale = 1 - amt * 0.72;
    if (!this.blurCanvas) { this.blurCanvas = document.createElement('canvas'); this.blurCtx = this.blurCanvas.getContext('2d'); }
    const bw = Math.max(1, Math.round(w * scale)), bh = Math.max(1, Math.round(h * scale));
    if (this.blurCanvas.width !== bw || this.blurCanvas.height !== bh) { this.blurCanvas.width = bw; this.blurCanvas.height = bh; }
    const bctx = this.blurCtx!;
    bctx.imageSmoothingEnabled = true;
    bctx.clearRect(0, 0, bw, bh);
    bctx.drawImage(this.canvas, 0, 0, w, h, 0, 0, bw, bh);
    ctx.save();
    ctx.globalAlpha = Math.min(1, amt * 1.3);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.blurCanvas, 0, 0, bw, bh, 0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.restore();

    // Vignette: dim the camera edges by up to 15% at full intensity.
    const grad = ctx.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.72);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${(0.15 * amt).toFixed(3)})`);
    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // Vietnamese notification: "Ấn nút E nạp năng lượng"
    if (amt > 0.1 && this.player) {
      ctx.save();
      const dpr = window.devicePixelRatio || 1;
      const sc = Math.min(w / dpr / 400, 2);
      ctx.setTransform(sc * dpr, 0, 0, sc * dpr, 0, 0);
      const hw = (w / dpr) / sc;
      const hy = (h / dpr) / sc;

      const pulse = Math.abs(Math.sin(this.time * 0.003));
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 4;
      ctx.fillStyle = `rgba(255, 230, 80, ${(0.5 + pulse * 0.5).toFixed(2)})`;
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText("Ấn nút E nạp năng lượng", hw / 2, hy / 2 + 35);
      ctx.restore();
    }
  }

  renderLowHealthVignette() {
    if (!this.player) return;
    const healthRatio = this.player.health / this.player.maxHealth;
    if (healthRatio > 0.3) return;

    const ctx = this.ctx, w = this.width, h = this.height;
    const intensity = (0.3 - healthRatio) / 0.3;
    const speed = 0.005 + intensity * 0.007;
    const heartbeat = 0.5 + Math.sin(this.time * speed) * 0.35;
    
    const grad = ctx.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, h * 0.75);
    const alpha = (0.35 * intensity * heartbeat).toFixed(3);
    grad.addColorStop(0, 'rgba(120, 0, 0, 0)');
    grad.addColorStop(0.7, `rgba(180, 0, 0, ${parseFloat(alpha) * 0.45})`);
    grad.addColorStop(1, `rgba(230, 0, 0, ${alpha})`);
    
    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    
    if (this.time % 2000 < 800) {
      ctx.save();
      const dpr = window.devicePixelRatio || 1;
      const hw = w / dpr, hy = h / dpr;
      ctx.scale(dpr, dpr);
      ctx.fillStyle = 'rgba(255, 80, 80, 0.85)';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fillText('🔴 HP THẤP! CẦN ĂN HOẶC HỒI MÁU 🔴', hw / 2, hy - 95);
      ctx.restore();
    }
  }

  gameLoop = (timestamp: number) => {
    const dt = Math.min(timestamp - this.lastTime, 33);
    this.lastTime = timestamp;
    if (this.state === GameState.Playing) this.update(dt);
    if (this.state === GameState.Playing || this.state === GameState.Paused || this.state === GameState.GameOver) this.render();
    this.animFrameId = requestAnimationFrame(this.gameLoop);
  };

  start() { this.lastTime = performance.now(); this.animFrameId = requestAnimationFrame(this.gameLoop); }
  stop() { cancelAnimationFrame(this.animFrameId); }

  handleKeyDown = (e: KeyboardEvent) => {
    // Store movement/action letter keys in lowercase. While a key is held and Shift is
    // pressed/released mid-hold (very common: Shift = dodge), the browser's key-repeat events
    // report e.key as 'D' instead of 'd' (or vice versa on keyup). If we stored the raw e.key,
    // the keyup could delete 'D' while 'd' stays stuck in the set forever — the character then
    // keeps walking in that direction with no way to stop it. Normalizing avoids that entirely.
    this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    if (!e.repeat && e.key === 'Escape') { if (this.dialogNPC) { this.closeDialog(); } else if (this.showInventory || this.showMap || this.showSkills || this.showCrafting || this.showUpgrade || this.showSpin || this.showShop) { this.showInventory = false; this.showMap = false; this.showSkills = false; this.showCrafting = false; this.showUpgrade = false; this.showSpin = false; this.showShop = false; this.onUIUpdate?.(); } else this.togglePause(); }
    if (!e.repeat && (e.key === 'p' || e.key === 'P')) {
      let tx = Math.floor(this.player.x / TILE_SIZE);
      let ty = Math.floor(this.player.y / TILE_SIZE);
      switch(this.player.direction) {
        case Direction.Up: ty--; break;
        case Direction.Down: ty++; break;
        case Direction.Left: tx--; break;
        case Direction.Right: tx++; break;
      }
      if (tx >= 0 && tx < WORLD_WIDTH && ty >= 0 && ty < WORLD_HEIGHT && this.world[ty][tx].type === TileType.NPCHouse) {
        this.interactWithTile(tx, ty);
      } else {
        this.togglePause();
      }
    }
    if (this.state !== GameState.Playing) return;
    if (!e.repeat && (e.key === 't' || e.key === 'T' || e.code === 'KeyT')) { this.talkToNearby(); }
    if (this.dialogNPC) return;
    if (e.key === 'i' || e.key === 'I' || e.code === 'KeyI') { this.showInventory = !this.showInventory; this.showMap = false; this.showSkills = false; this.showCrafting = false; this.onUIUpdate?.(); }
    if (e.key === 'm' || e.key === 'M' || e.code === 'KeyM') { 
        if (e.shiftKey) {
            this.showFullscreenMap = !this.showFullscreenMap;                
            this.showMap = false;
        } else {                
            this.showMap = !this.showMap;
            this.showFullscreenMap = false;
        }
        this.showInventory = false; this.showSkills = false; this.showCrafting = false; this.onUIUpdate?.(); 
    }
    if (e.key === 'n' || e.key === 'N' || e.code === 'KeyN') {
        this.showMap = !this.showMap;
        this.onUIUpdate?.();
    }
    if (e.key === 'k' || e.key === 'K' || e.code === 'KeyK') { this.showSkills = !this.showSkills; this.showInventory = false; this.showMap = false; this.showCrafting = false; this.onUIUpdate?.(); }
    if (e.key === 'c' || e.key === 'C' || e.code === 'KeyC') { this.showCrafting = !this.showCrafting; this.showInventory = false; this.showMap = false; this.showSkills = false; this.onUIUpdate?.(); }
    if (e.key === 'f' || e.key === 'F' || e.code === 'KeyF') this.tryFish();
    if (e.key === 'r' || e.key === 'R' || e.code === 'KeyR') this.tryPlant();
    if (e.key === 'b' || e.key === 'B' || e.code === 'KeyB') this.upgradeHomeBase();
    if (e.key === 'v' || e.key === 'V' || e.code === 'KeyV') this.toggleHouseEnterExit();
    if (e.key >= '1' && e.key <= '9') {
      // Hotbar: slots 1-9 map directly to inventory[0..8] — use/equip instantly.
      const idx = Number(e.key) - 1;
      if (this.player.inventory[idx]) { this.useItem(idx); this.onUIUpdate?.(); }
    }
    if (e.key === 'e' || e.key === 'E') {
      // Use food from hotbar (first food in inventory)
      for (let i = 0; i < this.player.inventory.length; i++) {
        const s = this.player.inventory[i];
        if (s && isFood(s.type)) { this.useItem(i); break; }
      }
    }
  };
  handleKeyUp = (e: KeyboardEvent) => { this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); };
}
