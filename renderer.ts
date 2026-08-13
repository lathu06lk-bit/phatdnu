import { TILE_SIZE, WORLD_WIDTH, WORLD_HEIGHT, TileType, Direction, WeatherType, MAX_HUNGER, MAX_STAMINA,
  Player, Enemy, DroppedItem, Particle, NPC, ItemType, Rarity, DAY_LENGTH, Projectile,
  Animal, AnimalType, GiantEagle, Pet, PetType, PET_INFO, Cloud, Bird, FishJump,
  RARITY_COLORS, ITEM_COLORS, TILE_COLORS, HOME_BASE_TIERS, ITEM_ICONS, ENEMY_INFO,
} from './constants';
import { WorldTile } from './world';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) {
  ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

export function renderWorld(ctx: CanvasRenderingContext2D, world: WorldTile[][], sx: number, sy: number, ex: number, ey: number, time: number, wind = 0) {
  for (let ty = sy; ty < ey; ty++)
    for (let tx = sx; tx < ex; tx++) renderTile(ctx, world[ty][tx], tx, ty, time, wind);
}

function renderTile(ctx: CanvasRenderingContext2D, tile: WorldTile, x: number, y: number, time: number, wind = 0) {
  const p0 = x * TILE_SIZE, p1 = y * TILE_SIZE;
  const base = TILE_COLORS[tile.type] || '#5a9c4f';

  const wobble = tile.hitWobble || 0;
  const hasWobble = wobble > 0;
  if (hasWobble) {
    ctx.save();
    const centerX = p0 + TILE_SIZE / 2;
    const centerY = p1 + TILE_SIZE / 2;
    ctx.translate(centerX, centerY);
    const scaleX = 1 + Math.sin(time * 0.05) * 0.22 * wobble;
    const scaleY = 1 - Math.sin(time * 0.05) * 0.22 * wobble;
    const rotation = Math.cos(time * 0.04) * 0.12 * wobble;
    ctx.scale(scaleX, scaleY);
    ctx.rotate(rotation);
    ctx.translate(-centerX, -centerY);
  }

  switch (tile.type) {
    case TileType.Grass: case TileType.DarkGrass: case TileType.SwampGrass: {
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, base);
      const gsw = Math.sin(time * 0.004 + x * 2 + y) * wind * 1.6;
      px(ctx, p0 + 3 + gsw, p1 + 4, 2, 2, tile.type === TileType.SwampGrass ? '#4a8a4a' : '#6aac5f');
      px(ctx, p0 + 10 + gsw * 0.7, p1 + 10, 2, 2, tile.type === TileType.SwampGrass ? '#4a8a4a' : '#6aac5f');
      break;
    }
    case TileType.Sand: case TileType.DesertSand:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, base);
      px(ctx, p0 + 4, p1 + 7, 2, 1, '#c4b46a'); px(ctx, p0 + 11, p1 + 3, 2, 1, '#c4b46a');
      break;
    case TileType.Snow:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#d8e8f0');
      px(ctx, p0 + 5, p1 + 5, 2, 1, '#e8f0f8'); px(ctx, p0 + 10, p1 + 9, 2, 1, '#e8f0f8');
      break;
    case TileType.Ice:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#a0d0f0');
      ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.sin(time * 0.003 + x) * 0.1})`;
      ctx.fillRect(p0 + 2, p1 + 4, 5, 1);
      break;
    case TileType.Swamp:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#4a7a4a');
      px(ctx, p0 + 4, p1 + 6, 3, 2, '#3a6a3a');
      if (Math.sin(time * 0.002 + x * y) > 0.7) px(ctx, p0 + 8, p1 + 3, 2, 2, '#5a8a5a');
      break;
    case TileType.Water: case TileType.FishingSpot: {
      const w = Math.sin(time * 0.003 + x * 0.5 + y * 0.3) * 0.15;
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, `rgb(${58 + w * 20|0},${126 + w * 30|0},${207 + w * 20|0})`);
      ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.sin(time * 0.004 + x + y) * 0.15})`;
      ctx.fillRect(p0 + 2, p1 + 4 + Math.sin(time * 0.002 + x) * 2, 4, 1);
      if (tile.type === TileType.FishingSpot) { px(ctx, p0 + 6, p1 + 6, 4, 4, 'rgba(255,255,255,0.15)'); }
      break;
    }
    case TileType.Tree: case TileType.PineTree: case TileType.PalmTree: case TileType.DeadTree: case TileType.CactusTree: case TileType.FruitTree: {
      const ground = tile.biome === 'snow' ? '#d8e8f0' : tile.biome === 'desert' ? '#d4c47a' : tile.biome === 'swamp' ? '#4a7a4a' : '#5a9c4f';
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, ground);
      const sw = Math.sin(time * 0.002 + x * 3 + y * 2) * (0.5 + wind * 2.5) + Math.sin(time * 0.008 + x) * wind * 1.2;
      if (tile.type === TileType.PineTree) {
        px(ctx, p0 + 6, p1 + 10, 4, 6, '#5a3a1a');
        px(ctx, p0 + 3 + sw, p1 + 1, 10, 3, '#1a5a18');
        px(ctx, p0 + 4 + sw, p1 + 3, 8, 4, '#2a6a28');
        px(ctx, p0 + 5 + sw, p1 + 6, 6, 4, '#1a5a18');
      } else if (tile.type === TileType.PalmTree) {
        px(ctx, p0 + 7, p1 + 6, 3, 10, '#8a6a3a');
        px(ctx, p0 + 2 + sw, p1 + 1, 12, 3, '#3a8a28');
        px(ctx, p0 + 4 + sw, p1 + 3, 8, 2, '#4a9a38');
      } else if (tile.type === TileType.CactusTree) {
        px(ctx, p0 + 6, p1 + 3, 4, 12, '#5a8a3a');
        px(ctx, p0 + 3, p1 + 6, 3, 4, '#5a8a3a');
        px(ctx, p0 + 10, p1 + 5, 3, 3, '#5a8a3a');
        px(ctx, p0 + 7, p1 + 4, 2, 2, '#6a9a4a');
      } else if (tile.type === TileType.DeadTree) {
        px(ctx, p0 + 6, p1 + 5, 4, 10, '#6a5a4a');
        px(ctx, p0 + 3, p1 + 3, 3, 2, '#6a5a4a');
        px(ctx, p0 + 10, p1 + 5, 3, 2, '#6a5a4a');
      } else if (tile.type === TileType.FruitTree) {
        px(ctx, p0 + 6, p1 + 9, 4, 6, '#7a5a3a');
        px(ctx, p0 + 3 + sw, p1 + 1, 10, 4, '#3a8a28');
        px(ctx, p0 + 2 + sw, p1 + 3, 12, 4, '#4a9a34');
        px(ctx, p0 + 4 + sw, p1 + 5, 8, 4, '#3a8a28');
        // Fruits
        px(ctx, p0 + 4, p1 + 3, 2, 2, '#d04040');
        px(ctx, p0 + 9, p1 + 5, 2, 2, '#d04040');
      } else { // regular tree
        px(ctx, p0 + 6, p1 + 9, 4, 6, '#7a5a3a');
        px(ctx, p0 + 7, p1 + 10, 2, 5, '#8a6a4a');
        px(ctx, p0 + 3 + sw, p1 + 1, 10, 4, '#2d7a28');
        px(ctx, p0 + 2 + sw, p1 + 3, 12, 4, '#3a8a34');
        px(ctx, p0 + 4 + sw, p1 + 5, 8, 4, '#2d7a28');
        px(ctx, p0 + 5 + sw, p1 + 2, 4, 2, '#4a9a44');
      }
      if (tile.health < tile.maxHealth && tile.maxHealth > 0) {
        const r = 1 - tile.health / tile.maxHealth;
        ctx.fillStyle = `rgba(0,0,0,${r * 0.4})`; ctx.fillRect(p0, p1, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = `rgba(60,40,20,${r * 0.8})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p0 + 8, p1 + 5); ctx.lineTo(p0 + 10, p1 + 10); ctx.lineTo(p0 + 7, p1 + 13); ctx.stroke();
      }
      break;
    }
    case TileType.Rock: case TileType.MountainRock:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, tile.type === TileType.MountainRock ? '#6a6a7a' : '#5a9c4f');
      px(ctx, p0 + 2, p1 + 3, 12, 10, '#8a8a8a'); px(ctx, p0 + 3, p1 + 4, 10, 8, '#9a9a9a');
      px(ctx, p0 + 4, p1 + 5, 4, 3, '#aaa');
      renderDamageOverlay(ctx, tile, p0, p1);
      break;
    case TileType.IronOre:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 2, p1 + 3, 12, 10, '#7a6a5a'); px(ctx, p0 + 3, p1 + 4, 10, 8, '#8a7a6a');
      px(ctx, p0 + 4, p1 + 5, 2, 2, '#b0a090'); px(ctx, p0 + 9, p1 + 7, 2, 2, '#b0a090'); px(ctx, p0 + 6, p1 + 9, 2, 2, '#b0a090');
      renderDamageOverlay(ctx, tile, p0, p1); break;
    case TileType.GoldOre: {
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 2, p1 + 3, 12, 10, '#7a6a5a'); px(ctx, p0 + 3, p1 + 4, 10, 8, '#8a7a6a');
      const sp = Math.sin(time * 0.005 + x * 7) > 0.3;
      px(ctx, p0 + 4, p1 + 6, 2, 2, sp ? '#ffe040' : '#c4a442');
      px(ctx, p0 + 9, p1 + 8, 2, 2, !sp ? '#ffe040' : '#c4a442');
      px(ctx, p0 + 7, p1 + 5, 2, 2, '#c4a442');
      renderDamageOverlay(ctx, tile, p0, p1); break;
    }
    case TileType.CoalOre:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 2, p1 + 3, 12, 10, '#4a4a4a'); px(ctx, p0 + 3, p1 + 4, 10, 8, '#3a3a3a');
      px(ctx, p0 + 5, p1 + 6, 2, 2, '#222'); px(ctx, p0 + 8, p1 + 8, 2, 2, '#222');
      renderDamageOverlay(ctx, tile, p0, p1); break;
    case TileType.CrystalOre:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 2, p1 + 3, 12, 10, '#5a7a8a');
      px(ctx, p0 + 4, p1 + 4, 3, 6, `rgba(130,210,240,${0.7 + Math.sin(time * 0.004 + x) * 0.3})`);
      px(ctx, p0 + 8, p1 + 5, 3, 5, `rgba(130,210,240,${0.6 + Math.sin(time * 0.005 + y) * 0.3})`);
      renderDamageOverlay(ctx, tile, p0, p1); break;
    case TileType.RubyOre:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 2, p1 + 3, 12, 10, '#6a4a4a');
      px(ctx, p0 + 5, p1 + 5, 3, 3, `rgba(220,50,50,${0.7 + Math.sin(time * 0.004 + x) * 0.3})`);
      px(ctx, p0 + 9, p1 + 7, 2, 2, '#c03030');
      renderDamageOverlay(ctx, tile, p0, p1); break;
    case TileType.SapphireOre:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 2, p1 + 3, 12, 10, '#4a4a6a');
      px(ctx, p0 + 5, p1 + 5, 3, 3, `rgba(60,90,220,${0.7 + Math.sin(time * 0.004 + x) * 0.3})`);
      px(ctx, p0 + 9, p1 + 7, 2, 2, '#3050c0');
      renderDamageOverlay(ctx, tile, p0, p1); break;
    case TileType.Flower: {
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      const fsw = Math.sin(time * 0.005 + x * 4 + y * 2) * wind * 2;
      px(ctx, p0 + 7, p1 + 8, 2, 5, '#4a7a3a');
      const cs = ['#e74c4c', '#e7e04c', '#e74ca0', '#4c7ce7'][(x * 3 + y * 7) % 4];
      px(ctx, p0 + 6 + fsw, p1 + 5, 4, 4, cs); px(ctx, p0 + 7 + fsw, p1 + 6, 2, 2, '#ffe840');
      break;
    }
    case TileType.Bush:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 2, p1 + 5, 12, 8, '#3a7a30'); px(ctx, p0 + 3, p1 + 4, 10, 8, '#4a8a40');
      if ((x + y) % 3 === 0) { px(ctx, p0 + 4, p1 + 7, 2, 2, '#cc3333'); px(ctx, p0 + 9, p1 + 8, 2, 2, '#cc3333'); }
      renderDamageOverlay(ctx, tile, p0, p1); break;
    case TileType.CraftingTable:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 1, p1 + 3, 14, 10, '#8a6a3a'); px(ctx, p0 + 2, p1 + 2, 12, 3, '#a07a4a');
      px(ctx, p0 + 4, p1 + 3, 3, 2, '#6a5020'); px(ctx, p0 + 9, p1 + 3, 3, 2, '#6a5020'); break;
    case TileType.Furnace:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 2, p1 + 2, 12, 12, '#6a4a3a'); px(ctx, p0 + 3, p1 + 3, 10, 10, '#5a3a2a');
      px(ctx, p0 + 5, p1 + 7, 6, 4, `rgba(255,${100 + Math.sin(time * 0.01) * 50|0},30,0.8)`); break;
    case TileType.Campfire: {
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 4, p1 + 10, 8, 4, '#6a5a4a'); px(ctx, p0 + 5, p1 + 11, 6, 2, '#5a4a3a');
      const fl = Math.sin(time * 0.01) * 2;
      px(ctx, p0 + 6, p1 + 5 + fl, 4, 5, '#f80'); px(ctx, p0 + 7, p1 + 3 + fl, 2, 4, '#ff0');
      break;
    }
    case TileType.Chest:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 2, p1 + 5, 12, 8, '#9a7a30'); px(ctx, p0 + 3, p1 + 6, 10, 6, '#b09040');
      px(ctx, p0 + 6, p1 + 7, 4, 2, '#6a5020'); break;
    case TileType.CaveEntrance:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#3a3a4a');
      px(ctx, p0 + 3, p1 + 2, 10, 12, '#222'); px(ctx, p0 + 4, p1 + 3, 8, 10, '#1a1a2a');
      ctx.fillStyle = `rgba(100,80,200,${0.2 + Math.sin(time * 0.003) * 0.1})`; ctx.fillRect(p0 + 5, p1 + 5, 6, 6); break;
    case TileType.Ruins:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 1, p1 + 4, 4, 10, '#7a7a7a'); px(ctx, p0 + 7, p1 + 6, 4, 8, '#7a7a7a');
      px(ctx, p0 + 4, p1 + 8, 5, 2, '#6a6a6a'); break;
    case TileType.TreasureCamp:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 3, p1 + 3, 10, 10, '#8a7a50'); px(ctx, p0 + 5, p1 + 5, 6, 6, '#a09060');
      px(ctx, p0 + 7, p1 + 7, 2, 2, `rgba(255,215,0,${0.5 + Math.sin(time * 0.005) * 0.3})`); break;
    case TileType.NPCHouse:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#5a9c4f');
      px(ctx, p0 + 1, p1 + 5, 14, 10, '#9a7a5a'); px(ctx, p0 + 2, p1 + 6, 12, 8, '#b09060');
      px(ctx, p0 + 3, p1 + 1, 10, 5, '#8a4a2a'); // roof
      px(ctx, p0 + 6, p1 + 9, 4, 5, '#6a4a2a'); // door
      const phase = time / DAY_LENGTH;
      if (phase > 0.55 && phase < 0.9) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 6px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Click here', p0 + TILE_SIZE / 2, p1 - 2);
      }
      break;
    case TileType.Crop:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#6a5030');
      px(ctx, p0 + 3, p1 + 8, 2, 4, '#5a8a30'); px(ctx, p0 + 7, p1 + 7, 2, 5, '#5a8a30');
      px(ctx, p0 + 11, p1 + 9, 2, 3, '#5a8a30'); break;
    case TileType.MatureCrop:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#6a5030');
      px(ctx, p0 + 2, p1 + 4, 3, 8, '#c0a030'); px(ctx, p0 + 6, p1 + 3, 3, 9, '#c0a030');
      px(ctx, p0 + 10, p1 + 5, 3, 7, '#c0a030');
      px(ctx, p0 + 3, p1 + 3, 2, 2, '#d0b040'); px(ctx, p0 + 7, p1 + 2, 2, 2, '#d0b040'); break;
    case TileType.Farmland:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, '#6a5030');
      for (let i = 0; i < 4; i++) px(ctx, p0 + 1, p1 + 2 + i * 4, 14, 1, '#5a4020'); break;
    default:
      px(ctx, p0, p1, TILE_SIZE, TILE_SIZE, base); break;
  }

  if (tile.hitWobble && tile.hitWobble > 0) {
    ctx.restore();
  }
}

function renderDamageOverlay(ctx: CanvasRenderingContext2D, tile: WorldTile, p0: number, p1: number) {
  if (tile.health < tile.maxHealth && tile.maxHealth > 0) {
    const r = 1 - tile.health / tile.maxHealth;
    ctx.fillStyle = `rgba(0,0,0,${r * 0.35})`; ctx.fillRect(p0, p1, TILE_SIZE, TILE_SIZE);
    ctx.strokeStyle = `rgba(40,40,40,${r * 0.7})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(p0 + 5, p1 + 5); ctx.lineTo(p0 + 9, p1 + 9); ctx.lineTo(p0 + 6, p1 + 12); ctx.stroke();
  }
}

let cachedSelectedTitle: string | null = null;
let lastTitleCheckTime = 0;

export function renderPlayer(ctx: CanvasRenderingContext2D, player: Player, time: number, jumpOffset: number = 0) {
  const ppx = Math.round(player.x), ppy = Math.round(player.y - jumpOffset);
  if (player.flashTimer > 0 && Math.floor(player.flashTimer / 50) % 2 === 0) return;
  if (player.invincibleTimer > 0 && Math.floor(time / 80) % 2 === 0) ctx.globalAlpha = 0.5;
  const bobY = player.moving ? Math.sin(time * 0.015) * 1.5 : 0;
  // Shadow stays on the ground and shrinks the higher the player hops.
  const shadowScale = Math.max(0.4, 1 - jumpOffset / 16);
  const shadowW = (player.w + 2) * shadowScale;
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(ppx - 1 + (player.w + 2 - shadowW) / 2, ppy + jumpOffset + player.h - 3, shadowW, 3);
  
  // Level up spectacular pulsing golden aura
  if (player.levelUpTimer && player.levelUpTimer > 0) {
    const sizeRatio = (1500 - player.levelUpTimer) / 1500; // expand outwards
    ctx.save();
    ctx.strokeStyle = `rgba(255, 224, 96, ${Math.sin(sizeRatio * Math.PI) * 0.85})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 2]);
    ctx.beginPath();
    ctx.arc(ppx + player.w / 2, ppy + player.h / 2, 8 + sizeRatio * 20, 0, Math.PI * 2);
    ctx.stroke();
    
    // Draw an inner glowing circular aura
    ctx.fillStyle = `rgba(255, 224, 96, ${Math.sin(sizeRatio * Math.PI) * 0.2})`;
    ctx.beginPath();
    ctx.arc(ppx + player.w / 2, ppy + player.h / 2, 4 + sizeRatio * 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Armor tint (falls back to the player's chosen skin color when unarmored)
  const isFemale = player.gender === 'female';
  const SKIN_COLORS = isFemale ? ['#ec4899', '#f43f5e', '#a855f7', '#db2777'] : ['#4a7abc', '#bc4a4a', '#4abc7a', '#bc9a4a'];
  const skinColor = SKIN_COLORS[player.skin ?? 0] ?? SKIN_COLORS[0];
  const bodyColor = player.equipment.chest?.type === ItemType.GoldChest ? '#c0a030' :
    player.equipment.chest?.type === ItemType.IronChest ? '#8a8a9a' :
    player.equipment.chest?.type === ItemType.LeatherChest ? '#7a5a3a' : skinColor;

  // Render hair behind / around head
  const renderYOffset = player.isRiding ? 4 : 0;

  if (player.isRiding) {
    // Horse legs
    const hla1 = player.moving ? Math.sin(time * 0.02) * 2.5 : 0;
    const hla2 = player.moving ? Math.cos(time * 0.02) * 2.5 : 0;
    // Four cute horse legs (dark brown/black boots)
    px(ctx, ppx + 2, ppy + 11 + bobY + hla1, 2, 4, '#3a2211');
    px(ctx, ppx + 5, ppy + 11 + bobY - hla1, 2, 4, '#3a2211');
    px(ctx, ppx + 9, ppy + 11 + bobY + hla2, 2, 4, '#3a2211');
    px(ctx, ppx + 12, ppy + 11 + bobY - hla2, 2, 4, '#3a2211');

    // Horse body (brown)
    px(ctx, ppx, ppy + 6 + bobY, 15, 6, '#8b5a2b');

    // Horse neck & head based on player direction
    const facingLeft = player.direction === Direction.Left;
    const hnx = facingLeft ? ppx - 1 : ppx + 12;
    const hhx = facingLeft ? ppx - 4 : ppx + 14;
    const hsx = facingLeft ? ppx - 5 : ppx + 18;
    const hex = facingLeft ? ppx - 1 : ppx + 15;
    const heyex = facingLeft ? ppx - 3 : ppx + 16;

    // Neck
    px(ctx, hnx, ppy + 3 + bobY, 4, 4, '#8b5a2b');
    // Head
    px(ctx, hhx, ppy + 1 + bobY, 5, 4, '#8b5a2b');
    // Snout
    px(ctx, hsx, ppy + 2 + bobY, 2, 2, '#5c3a21');
    // Ear
    px(ctx, hex, ppy, 1, 2, '#5c3a21');
    // Eye
    px(ctx, heyex, ppy + 2 + bobY, 1, 1, '#fff');

    // Saddle (red/gray)
    px(ctx, ppx + 4, ppy + 5 + bobY, 7, 2, '#dc2626');
  }

  if (isFemale) {
    // Beautiful long orange-brown survival hair flowing behind the head
    px(ctx, ppx + 2, ppy - renderYOffset + bobY, 10, 2, '#b45309'); // Top hair
    px(ctx, ppx + 1, ppy - renderYOffset + 2 + bobY, 2, 8, '#b45309'); // Left side ponytail
    px(ctx, ppx + 11, ppy - renderYOffset + 2 + bobY, 2, 8, '#b45309'); // Right side ponytail
  } else {
    // Cool short dark survival hair for Male
    px(ctx, ppx + 3, ppy - renderYOffset + bobY, 8, 2, '#1e293b'); // Top hair
  }

  px(ctx, ppx + 2, ppy - renderYOffset + 5 + bobY, 10, 8, bodyColor);
  px(ctx, ppx + 3, ppy - renderYOffset + 1 + bobY, 8, 6, '#f0c8a0');
  
  // Render Name & Legendary Title
  const now = Date.now();
  if (now - lastTitleCheckTime > 2000) {
    try {
      cachedSelectedTitle = localStorage.getItem('phatcraft_selected_title');
    } catch {
      cachedSelectedTitle = null;
    }
    lastTitleCheckTime = now;
  }

  if (cachedSelectedTitle) {
    let titleColor = '#facc15';
    let symbol = '👑';
    
    if (cachedSelectedTitle === 'Chúa Tể Hoang Dã') {
      titleColor = '#fbbf24';
      symbol = '👑';
    } else if (cachedSelectedTitle === 'Kỵ Sĩ Gió Lốc') {
      titleColor = '#22d3ee';
      symbol = '🌪️';
    } else if (cachedSelectedTitle === 'Vua Đào Mỏ') {
      titleColor = '#34d399';
      symbol = '💎';
    } else if (cachedSelectedTitle === 'Kẻ Bất Tử Đêm Trăng') {
      titleColor = '#a78bfa';
      symbol = '🛡️';
    } else if (cachedSelectedTitle === 'Vua Huấn Luyện Thú') {
      titleColor = '#38bdf8';
      symbol = '🦊';
    } else if (cachedSelectedTitle === 'Thợ Săn Tiền Thưởng') {
      titleColor = '#f43f5e';
      symbol = '🎯';
    }

    ctx.save();
    ctx.fillStyle = titleColor;
    ctx.font = 'bold 3.2px monospace';
    ctx.textAlign = 'center';
    
    // Slight shadow to pop against backgrounds
    ctx.shadowBlur = 1.2;
    ctx.shadowColor = '#000000';
    ctx.fillText(`${symbol}⟨ ${cachedSelectedTitle} ⟩`, ppx + player.w / 2, ppy - renderYOffset - 7 + bobY);
    ctx.restore();
  }

  ctx.fillStyle = '#fff';
  ctx.font = '4px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(player.name, ppx + player.w / 2, ppy - renderYOffset - 2 + bobY);

  // Helm
  const helmColor = player.equipment.helm?.type === ItemType.GoldHelm ? '#c0a030' :
    player.equipment.helm?.type === ItemType.IronHelm ? '#8a8a9a' : '#5a3a1a';
  px(ctx, ppx + 3, ppy - renderYOffset + bobY, 8, 3, helmColor);
  const ed = player.direction === Direction.Left ? -1 : player.direction === Direction.Right ? 1 : 0;
  px(ctx, ppx + 5 + ed, ppy - renderYOffset + 3 + bobY, 2, 2, '#222');
  px(ctx, ppx + 8 + ed, ppy - renderYOffset + 3 + bobY, 2, 2, '#222');
  const la = player.moving ? Math.sin(time * 0.02) * 2 : 0;
  if (player.isRiding) {
    // Bent riding legs on horse body
    px(ctx, ppx + 3, ppy - renderYOffset + 11 + bobY, 3, 4, '#3a2a1a');
    px(ctx, ppx + 8, ppy - renderYOffset + 11 + bobY, 3, 4, '#3a2a1a');
  } else {
    px(ctx, ppx + 3, ppy + 12 + bobY, 3, 3, '#5a4a3a');
    px(ctx, ppx + 8, ppy + 12 + bobY + la, 3, 3, '#5a4a3a');
  }

  // Fishing indicator
  if (player.isFishing) {
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ppx + 14, ppy + 5); ctx.lineTo(ppx + 24, ppy - 5);
    ctx.lineTo(ppx + 24, ppy + 10 + Math.sin(time * 0.008) * 3); ctx.stroke();
    px(ctx, ppx + 23, ppy + 10 + Math.sin(time * 0.008) * 3, 2, 2, '#aaa');
  }

  // Idle-held weapon: shown whenever not mid-swing so switching weapons via the
  // hotbar (1-9) is immediately visible on the character, not just during an attack.
  const heldWpn = player.equipment.weapon;
  if (heldWpn && !player.isAttacking) {
    ctx.save();
    let tX = ppx + player.w / 2, tY = ppy - renderYOffset + player.h / 2 + bobY;
    // Position the hand/weapon naturally relative to player facing direction
    switch (player.direction) {
      case Direction.Right: tX += 4; tY += 2; ctx.translate(tX, tY); ctx.rotate(0.5); break;
      case Direction.Left: tX -= 4; tY += 2; ctx.translate(tX, tY); ctx.rotate(-0.5); break;
      case Direction.Up: tX -= 3; tY -= 2; ctx.translate(tX, tY); ctx.rotate(-2.2); break;
      case Direction.Down: default: tX += 3; tY += 2; ctx.translate(tX, tY); ctx.rotate(2.2); break;
    }
    const type = heldWpn.type;
    const isSword = [ItemType.WoodSword, ItemType.IronSword, ItemType.GoldSword, ItemType.CrystalSword, ItemType.Sword].includes(type);
    const isAxe = [ItemType.WoodAxe, ItemType.IronAxe, ItemType.GoldAxe].includes(type);
    const isPickaxe = [ItemType.WoodPickaxe, ItemType.IronPickaxe, ItemType.GoldPickaxe].includes(type);
    const isHoe = [ItemType.WoodHoe, ItemType.IronHoe, ItemType.GoldHoe].includes(type);
    const isBow = type === ItemType.WoodBow;
    const isGun = type === ItemType.Gun;
    const isWand = type === ItemType.MagicWand;

    const tc = type === ItemType.CrystalSword ? '#80d0f0' :
      type === ItemType.GoldSword || type === ItemType.GoldAxe || type === ItemType.GoldPickaxe || type === ItemType.GoldHoe || type === ItemType.GoldHammer ? '#ffe060' :
      type === ItemType.IronSword || type === ItemType.IronAxe || type === ItemType.IronPickaxe || type === ItemType.IronHoe || type === ItemType.IronHammer ? '#b0b0c0' :
      type === ItemType.WoodSword || type === ItemType.Sword ? '#8a7a6a' :
      '#8a7a6a'; // Wood / default

    if (isSword) {
      px(ctx, -1, -2, 2, 3, '#5a4a3a'); // hilt handle
      px(ctx, -3, -3, 6, 1, '#ffe060'); // gold crossguard
      px(ctx, -1, -11, 2, 8, tc);       // sword blade
      px(ctx, 0, -12, 1, 1, tc);        // blade tip
      if (type === ItemType.CrystalSword) {
        ctx.fillStyle = `rgba(130,210,240,${0.35 + Math.sin(time * 0.01) * 0.2})`;
        ctx.fillRect(-2, -12, 4, 10);
      }
    } else if (isAxe) {
      px(ctx, -1, -6, 2, 8, '#6a5a4a'); // Handle
      px(ctx, -3, -7, 3, 3, tc);        // Axe head blade
      px(ctx, -4, -6, 1, 1, tc);        // Blade tip
    } else if (isPickaxe) {
      px(ctx, -1, -6, 2, 8, '#6a5a4a'); // Handle
      px(ctx, -4, -7, 8, 2, tc);        // Pickaxe head
      px(ctx, -5, -6, 1, 1, tc);        // Curve tip left
      px(ctx, 4, -6, 1, 1, tc);         // Curve tip right
    } else if (isHoe) {
      px(ctx, -1, -6, 2, 8, '#6a5a4a'); // Handle
      px(ctx, -3, -7, 5, 2, tc);        // Hoe blade
    } else if (isBow) {
      ctx.strokeStyle = tc; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -2, 6, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(-5, -4); ctx.lineTo(-5, 0);
      ctx.stroke();
    } else if (isGun) {
      px(ctx, -1, -2, 2, 4, '#333');     // Grip
      px(ctx, -1, -5, 6, 2, '#555');     // Barrel
    } else if (isWand) {
      px(ctx, -1, -6, 2, 8, '#8a4a2a'); // Wand body
      px(ctx, -2, -8, 4, 2, '#d080ff'); // Magic gem tip
    } else {
      // Fallback: Hammer
      px(ctx, -1, -6, 2, 8, '#6a5a4a');
      px(ctx, -3, -7, 6, 3, tc);
    }
    ctx.restore();
  }

  if (player.isAttacking) {
    const prog = 1 - player.attackTimer / 200;
    const swing = Math.sin(prog * Math.PI) * 1.5;
    const alpha = Math.sin(prog * Math.PI);

    // Draw a beautiful crescent slash arc trail!
    ctx.save();
    ctx.translate(ppx + player.w / 2, ppy - renderYOffset + player.h / 2 + bobY);
    let arcAngle = 0;
    switch (player.direction) {
      case Direction.Right: arcAngle = 0; break;
      case Direction.Left: arcAngle = Math.PI; break;
      case Direction.Up: arcAngle = -Math.PI / 2; break;
      case Direction.Down: arcAngle = Math.PI / 2; break;
    }
    ctx.rotate(arcAngle);

    const currentWpn = player.equipment.weapon;
    const isMagic = currentWpn && (currentWpn.type === ItemType.CrystalSword || currentWpn.type === ItemType.MagicWand || currentWpn.type === ItemType.Sword);
    
    // Base radius of the slash
    const arcRadius = isMagic ? 19 : 16;
    const startAngle = -Math.PI * 0.45 + (swing * 0.6);
    const endAngle = Math.PI * 0.45 + (swing * 0.6);

    // 1. Outer Glow layer (Wide, low opacity)
    let glowColor = 'rgba(180, 230, 255, 0.2)';
    if (currentWpn?.type === ItemType.CrystalSword) {
      glowColor = `rgba(128, 208, 240, ${alpha * 0.35})`;
    } else if (currentWpn?.type === ItemType.MagicWand) {
      glowColor = `rgba(160, 80, 240, ${alpha * 0.35})`;
    } else if (currentWpn?.type === ItemType.Sword) {
      glowColor = `rgba(255, 85, 238, ${alpha * 0.35})`;
    } else {
      glowColor = `rgba(180, 230, 255, ${alpha * 0.25})`;
    }

    ctx.strokeStyle = glowColor;
    ctx.lineWidth = isMagic ? 9.0 : 6.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, arcRadius, startAngle - 0.1, endAngle + 0.1);
    ctx.stroke();

    // 2. Medium Blade Aura layer
    let auraColor = 'rgba(100, 200, 255, 0.45)';
    if (currentWpn?.type === ItemType.CrystalSword) {
      auraColor = `rgba(128, 220, 255, ${alpha * 0.6})`;
    } else if (currentWpn?.type === ItemType.MagicWand) {
      auraColor = `rgba(130, 100, 255, ${alpha * 0.6})`;
    } else if (currentWpn?.type === ItemType.Sword) {
      auraColor = `rgba(255, 110, 220, ${alpha * 0.6})`;
    } else {
      auraColor = `rgba(140, 210, 255, ${alpha * 0.45})`;
    }

    ctx.strokeStyle = auraColor;
    ctx.lineWidth = isMagic ? 5.0 : 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, arcRadius, startAngle, endAngle);
    ctx.stroke();

    // 3. Ultra-bright razor sharp core (Very narrow, high opacity white)
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.95})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, arcRadius, startAngle + 0.05, endAngle - 0.05);
    ctx.stroke();

    // 4. Special Magical elements (Sparkles and energy beads along the arc)
    if (isMagic) {
      const sparklesCount = 4;
      const primaryColor = currentWpn?.type === ItemType.CrystalSword ? '#80d0f0' :
                           currentWpn?.type === ItemType.MagicWand ? '#d080ff' : '#ff55ee';
      const secondaryColor = currentWpn?.type === ItemType.CrystalSword ? '#ffffff' :
                             currentWpn?.type === ItemType.MagicWand ? '#80e0ff' : '#ffe060';

      for (let i = 0; i < sparklesCount; i++) {
        const ratio = i / (sparklesCount - 1);
        const angle = startAngle + (endAngle - startAngle) * ratio;
        const x = Math.cos(angle) * arcRadius;
        const y = Math.sin(angle) * arcRadius;

        // Draw animated energy node beads
        const nodeSize = 1.8 + Math.sin(time * 0.01 + i) * 0.8;
        ctx.fillStyle = ratio < 0.5 ? primaryColor : secondaryColor;
        ctx.beginPath();
        ctx.arc(x, y, nodeSize, 0, Math.PI * 2);
        ctx.fill();

        // Draw subtle star sparkle at the center of each bead
        if (ratio === 0.5 || ratio === 0 || ratio === 1) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(time * 0.005 + i);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-0.8, -2.5, 1.6, 5);
          ctx.fillRect(-2.5, -0.8, 5, 1.6);
          ctx.restore();
        }
      }

      // Add extra dramatic dual-tipped light extensions (Crescent tips)
      ctx.fillStyle = primaryColor;
      const tx1 = Math.cos(startAngle) * arcRadius;
      const ty1 = Math.sin(startAngle) * arcRadius;
      const tx2 = Math.cos(endAngle) * arcRadius;
      const ty2 = Math.sin(endAngle) * arcRadius;
      
      ctx.beginPath();
      ctx.arc(tx1, ty1, 2.5, 0, Math.PI * 2);
      ctx.arc(tx2, ty2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    let tX = ppx + player.w / 2, tY = ppy - renderYOffset + player.h / 2 + bobY;
    switch (player.direction) {
      case Direction.Right: tX += 6; ctx.translate(tX, tY); ctx.rotate(swing - 0.5); break;
      case Direction.Left: tX -= 6; ctx.translate(tX, tY); ctx.rotate(-swing + 0.5); break;
      case Direction.Up: tY -= 6; ctx.translate(tX, tY); ctx.rotate(-swing); break;
      case Direction.Down: tY += 6; ctx.translate(tX, tY); ctx.rotate(swing); break;
    }
    const wpn = player.equipment.weapon;
    if (wpn) {
      const type = wpn.type;
      const isSword = [ItemType.WoodSword, ItemType.IronSword, ItemType.GoldSword, ItemType.CrystalSword, ItemType.Sword].includes(type);
      const isAxe = [ItemType.WoodAxe, ItemType.IronAxe, ItemType.GoldAxe].includes(type);
      const isPickaxe = [ItemType.WoodPickaxe, ItemType.IronPickaxe, ItemType.GoldPickaxe].includes(type);
      const isHoe = [ItemType.WoodHoe, ItemType.IronHoe, ItemType.GoldHoe].includes(type);
      const isBow = type === ItemType.WoodBow;
      const isGun = type === ItemType.Gun;
      const isWand = type === ItemType.MagicWand;

      const tc = type === ItemType.CrystalSword ? '#80d0f0' :
        type === ItemType.GoldSword || type === ItemType.GoldAxe || type === ItemType.GoldPickaxe || type === ItemType.GoldHoe || type === ItemType.GoldHammer ? '#ffe060' :
        type === ItemType.IronSword || type === ItemType.IronAxe || type === ItemType.IronPickaxe || type === ItemType.IronHoe || type === ItemType.IronHammer ? '#b0b0c0' :
        type === ItemType.WoodSword || type === ItemType.Sword ? '#8a7a6a' :
        '#8a7a6a'; // Wood / default

      if (isSword) {
        px(ctx, -1, -2, 2, 3, '#5a4a3a'); // hilt handle
        px(ctx, -3, -3, 6, 1, '#ffe060'); // gold crossguard
        px(ctx, -1, -11, 2, 8, tc);       // sword blade
        px(ctx, 0, -12, 1, 1, tc);        // blade tip
        if (type === ItemType.CrystalSword) {
          ctx.fillStyle = `rgba(130,210,240,${0.35 + Math.sin(time * 0.01) * 0.2})`;
          ctx.fillRect(-2, -12, 4, 10);
        }
      } else if (isAxe) {
        px(ctx, -1, -6, 2, 8, '#6a5a4a'); // Handle
        px(ctx, -3, -7, 3, 3, tc);        // Axe head blade
        px(ctx, -4, -6, 1, 1, tc);        // Blade tip
      } else if (isPickaxe) {
        px(ctx, -1, -6, 2, 8, '#6a5a4a'); // Handle
        px(ctx, -4, -7, 8, 2, tc);        // Pickaxe head
        px(ctx, -5, -6, 1, 1, tc);        // Curve tip left
        px(ctx, 4, -6, 1, 1, tc);         // Curve tip right
      } else if (isHoe) {
        px(ctx, -1, -6, 2, 8, '#6a5a4a'); // Handle
        px(ctx, -3, -7, 5, 2, tc);        // Hoe blade
      } else if (isBow) {
        ctx.strokeStyle = tc; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, -2, 6, Math.PI * 0.1, Math.PI * 0.9);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(-5, -4); ctx.lineTo(-5, 0);
        ctx.stroke();
      } else if (isGun) {
        px(ctx, -1, -2, 2, 4, '#333');     // Grip
        px(ctx, -1, -5, 6, 2, '#555');     // Barrel
      } else if (isWand) {
        px(ctx, -1, -6, 2, 8, '#8a4a2a'); // Wand body
        px(ctx, -2, -8, 4, 2, '#d080ff'); // Magic gem tip
      } else {
        // Fallback: Hammer
        px(ctx, -1, -6, 2, 8, '#6a5a4a');
        px(ctx, -3, -7, 6, 3, tc);
      }
    } else {
      const tc = ['#8a7a6a', '#a0a0b0', '#c4a442'][Math.min(player.toolLevel, 2)];
      px(ctx, -1, -6, 2, 8, '#6a5a4a');
      px(ctx, -3, -7, 6, 3, tc);
    }
    ctx.restore();
  }

  // XP bar under player (offset further below the feet so it doesn't overlap/clip into the character sprite)
  if (player.xpToNext > 0) {
    const xpRatio = player.xp / player.xpToNext;
    const xpBarY = ppy + player.h + 4;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(ppx, xpBarY, player.w, 2);
    ctx.fillStyle = '#4af'; ctx.fillRect(ppx, xpBarY, player.w * xpRatio, 2);
  }

  ctx.globalAlpha = 1;
}

export function renderEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, time: number) {
  const epx = Math.round(enemy.x), epy = Math.round(enemy.y);
  if (enemy.flashTimer > 0 && Math.floor(enemy.flashTimer / 40) % 2 === 0) return;
  const bobY = Math.sin(time * 0.008 + enemy.x) * 1;
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(epx - 1, epy + enemy.h - 3, enemy.w + 2, 3);

  switch (enemy.type) {
    case 'slime': {
      const sq = Math.sin(time * 0.008) * 1;
      px(ctx, epx + 1 - sq, epy + 4 + bobY + sq, 12 + sq * 2, 10 - sq, '#4aaa4a');
      px(ctx, epx + 2 - sq, epy + 3 + bobY + sq, 10 + sq * 2, 8 - sq, '#5acc5a');
      px(ctx, epx + 4, epy + 5 + bobY + sq, 2, 2, '#fff'); px(ctx, epx + 9, epy + 5 + bobY + sq, 2, 2, '#fff');
      px(ctx, epx + 4, epy + 6 + bobY + sq, 1, 1, '#222'); px(ctx, epx + 10, epy + 6 + bobY + sq, 1, 1, '#222');
      px(ctx, epx + 3, epy + 4 + bobY + sq, 2, 1, 'rgba(255,255,255,0.5)'); break;
    }
    case 'skeleton':
      px(ctx, epx + 3, epy + 1 + bobY, 8, 6, '#e8e0d0');
      px(ctx, epx + 4, epy + 3 + bobY, 2, 2, '#222'); px(ctx, epx + 8, epy + 3 + bobY, 2, 2, '#222');
      px(ctx, epx + 5, epy + 5 + bobY, 4, 1, '#222');
      px(ctx, epx + 4, epy + 7 + bobY, 6, 6, '#d8d0c0'); px(ctx, epx + 5, epy + 7 + bobY, 4, 5, '#e8e0d0');
      px(ctx, epx + 4, epy + 12 + bobY, 2, 3, '#d8d0c0'); px(ctx, epx + 8, epy + 12 + bobY + Math.sin(time * 0.012) * 1.5, 2, 3, '#d8d0c0'); break;
    case 'zombie':
      px(ctx, epx + 3, epy + 1 + bobY, 8, 6, '#6a9a5a');
      px(ctx, epx + 4, epy + 3 + bobY, 2, 2, '#a02020'); px(ctx, epx + 8, epy + 3 + bobY, 2, 2, '#a02020');
      px(ctx, epx + 3, epy + 7 + bobY, 8, 7, '#5a4a3a');
      px(ctx, epx + 4, epy + 13 + bobY, 3, 3, '#4a3a2a'); px(ctx, epx + 8, epy + 13 + bobY + Math.sin(time * 0.01), 3, 3, '#4a3a2a');
      px(ctx, epx + 6 + (enemy.direction === Direction.Left ? -4 : 4), epy + 8 + bobY, 3, 2, '#6a9a5a'); break;
    case 'spider':
      px(ctx, epx + 3, epy + 5 + bobY, 8, 6, '#3a2a1a');
      px(ctx, epx + 4, epy + 6 + bobY, 6, 4, '#4a3a2a');
      px(ctx, epx + 5, epy + 6 + bobY, 2, 2, '#a02020'); px(ctx, epx + 8, epy + 6 + bobY, 2, 2, '#a02020');
      for (let i = 0; i < 4; i++) {
        const lx = i < 2 ? -2 : 10, ly = 6 + i * 2 + Math.sin(time * 0.015 + i) * 1;
        px(ctx, epx + lx, epy + ly + bobY, 3, 1, '#3a2a1a');
      }
      break;
    case 'bat': {
      const flap = Math.sin(time * 0.02) * 3;
      px(ctx, epx + 5, epy + 5 + bobY, 4, 4, '#3a2a3a');
      px(ctx, epx + 1, epy + 4 + bobY + flap, 5, 3, '#4a3a4a'); px(ctx, epx + 8, epy + 4 + bobY - flap, 5, 3, '#4a3a4a');
      px(ctx, epx + 6, epy + 5 + bobY, 1, 1, '#e44'); px(ctx, epx + 8, epy + 5 + bobY, 1, 1, '#e44'); break;
    }
    case 'golem':
      px(ctx, epx + 2, epy + 2 + bobY, 10, 8, '#7a7a8a');
      px(ctx, epx + 3, epy + 3 + bobY, 8, 6, '#8a8a9a');
      px(ctx, epx + 4, epy + 4 + bobY, 2, 2, '#ff8'); px(ctx, epx + 8, epy + 4 + bobY, 2, 2, '#ff8');
      px(ctx, epx + 1, epy + 8 + bobY, 12, 6, '#6a6a7a');
      px(ctx, epx + 2, epy + 13 + bobY, 4, 3, '#5a5a6a'); px(ctx, epx + 8, epy + 13 + bobY, 4, 3, '#5a5a6a'); break;
    case 'wraith': {
      const wf = Math.sin(time * 0.006) * 2;
      ctx.globalAlpha = 0.7;
      px(ctx, epx + 3, epy + 1 + wf, 8, 6, '#6040a0');
      px(ctx, epx + 5, epy + 3 + wf, 2, 2, '#c0f'); px(ctx, epx + 8, epy + 3 + wf, 2, 2, '#c0f');
      px(ctx, epx + 2, epy + 6 + wf, 10, 8, '#5030a0');
      ctx.globalAlpha = 1; break;
    }
    case 'phantom': {
      const pf = Math.sin(time * 0.01) * 2;
      ctx.globalAlpha = 0.65;
      px(ctx, epx + 2, epy + 2 + pf, 10, 7, '#3a3a5a');
      px(ctx, epx + 4, epy + 4 + pf, 2, 2, '#8ef'); px(ctx, epx + 8, epy + 4 + pf, 2, 2, '#8ef');
      px(ctx, epx + 1, epy + 8 + pf, 12, 6, '#2a2a4a');
      ctx.globalAlpha = 1; break;
    }
    case 'minotaur': {
      px(ctx, epx + 1, epy + 1 + bobY, 12, 8, '#6a4a3a');
      px(ctx, epx + 2, epy + 2 + bobY, 10, 6, '#7a5a4a');
      px(ctx, epx, epy + 1 + bobY, 3, 2, '#d8d0c0'); px(ctx, epx + 11, epy + 1 + bobY, 3, 2, '#d8d0c0'); // horns
      px(ctx, epx + 3, epy + 4 + bobY, 2, 2, '#e44'); px(ctx, epx + 9, epy + 4 + bobY, 2, 2, '#e44');
      px(ctx, epx, epy + 9 + bobY, 14, 6, '#5a3a2a');
      px(ctx, epx + 2, epy + 14 + bobY, 4, 3, '#4a2a1a'); px(ctx, epx + 8, epy + 14 + bobY, 4, 3, '#4a2a1a');
      break;
    }
    case 'necromancer': {
      const nf = Math.sin(time * 0.005) * 1.5;
      px(ctx, epx + 3, epy + 1 + nf, 8, 6, '#2a1a3a');
      px(ctx, epx + 4, epy + 3 + nf, 2, 2, '#7f4'); px(ctx, epx + 8, epy + 3 + nf, 2, 2, '#7f4');
      px(ctx, epx + 1, epy + 6 + nf, 12, 10, '#1a0a2a');
      px(ctx, epx + 2, epy + 6 + nf, 10, 3, '#3a1a5a');
      break;
    }
    case 'frost_titan': {
      const sc = 1.3;
      ctx.save(); ctx.translate(epx + enemy.w / 2, epy + enemy.h / 2); ctx.scale(sc, sc); ctx.translate(-enemy.w / 2, -enemy.h / 2);
      px(ctx, 2, 2 + bobY, 16, 9, '#a0d8f0');
      px(ctx, 3, 3 + bobY, 14, 7, '#c0e8ff');
      px(ctx, 5, 4 + bobY, 3, 3, '#0af'); px(ctx, 12, 4 + bobY, 3, 3, '#0af');
      px(ctx, 1, 10 + bobY, 18, 6, '#80c0e0');
      px(ctx, 3, 15 + bobY, 4, 3, '#6098c0'); px(ctx, 13, 15 + bobY, 4, 3, '#6098c0');
      if (enemy.bossPhase === 1 && enemy.bossTimer < 1000) {
        ctx.fillStyle = `rgba(180,220,255,${0.5 + Math.random() * 0.3})`;
        ctx.fillRect(4, 9, 12, 6 + Math.random() * 3);
      }
      ctx.restore(); break;
    }
    case 'shadow_lord': {
      const sc = 1.3;
      ctx.save(); ctx.globalAlpha = 0.85; ctx.translate(epx + enemy.w / 2, epy + enemy.h / 2); ctx.scale(sc, sc); ctx.translate(-enemy.w / 2, -enemy.h / 2);
      px(ctx, 2, 2 + bobY, 16, 9, '#241030');
      px(ctx, 3, 3 + bobY, 14, 7, '#3a1a50');
      px(ctx, 5, 4 + bobY, 3, 3, '#f4f'); px(ctx, 12, 4 + bobY, 3, 3, '#f4f');
      px(ctx, 0, 9 + bobY, 20, 7, '#180820');
      if (enemy.bossPhase === 1 && enemy.bossTimer < 1000) {
        ctx.fillStyle = `rgba(160,60,220,${0.5 + Math.random() * 0.3})`;
        ctx.fillRect(4, 9, 12, 6 + Math.random() * 3);
      }
      ctx.globalAlpha = 1; ctx.restore(); break;
    }
    case 'dragon_boss': {
      const sc = 1.4;
      ctx.save(); ctx.translate(epx + enemy.w / 2, epy + enemy.h / 2); ctx.scale(sc, sc); ctx.translate(-enemy.w / 2, -enemy.h / 2);
      px(ctx, 2, 2 + bobY, 16, 10, '#8a2020');
      px(ctx, 3, 3 + bobY, 14, 8, '#a03030');
      px(ctx, 5, 4 + bobY, 3, 3, '#ff0'); px(ctx, 12, 4 + bobY, 3, 3, '#ff0');
      px(ctx, 0, 1 + bobY + Math.sin(time * 0.008) * 2, 6, 4, '#9a2020'); // wing
      px(ctx, 14, 1 + bobY - Math.sin(time * 0.008) * 2, 6, 4, '#9a2020');
      px(ctx, 5, 12 + bobY, 4, 3, '#7a1a1a'); px(ctx, 11, 12 + bobY, 4, 3, '#7a1a1a');
      // Fire breath effect
      if (enemy.bossPhase === 1 && enemy.bossTimer < 1000) {
        ctx.fillStyle = `rgba(255,${100 + Math.random() * 100|0},0,0.6)`;
        ctx.fillRect(6, 10, 8, 8 + Math.random() * 4);
      }
      ctx.restore(); break;
    }
    case 'dinosaur': {
      const sc = 1.35;
      ctx.save(); ctx.translate(epx + enemy.w / 2, epy + enemy.h / 2); ctx.scale(sc, sc); ctx.translate(-enemy.w / 2, -enemy.h / 2);
      // Thick tail trailing behind
      px(ctx, enemy.direction === Direction.Left ? 14 : -2, 11 + bobY, 6, 4, '#3a6a3a');
      // Powerful hind legs
      px(ctx, 3, 15 + bobY, 5, 4, '#2a4a2a'); px(ctx, 11, 15 + bobY + Math.sin(time * 0.01) * 1.5, 5, 4, '#2a4a2a');
      // Body
      px(ctx, 2, 6 + bobY, 15, 9, '#4a8a4a');
      px(ctx, 3, 7 + bobY, 13, 7, '#5aa05a');
      // Tiny arms
      px(ctx, 2, 10 + bobY, 2, 3, '#4a8a4a'); px(ctx, 15, 10 + bobY, 2, 3, '#4a8a4a');
      // Big head with teeth
      px(ctx, 3, 0 + bobY, 9, 7, '#4a8a4a');
      px(ctx, 4, 1 + bobY, 7, 5, '#5aa05a');
      px(ctx, 5, 2 + bobY, 2, 2, '#e04040'); // eye
      px(ctx, 4, 6 + bobY, 6, 1, '#fff'); // teeth
      // Roar / bite lunge effect
      if (enemy.bossPhase === 1 && enemy.bossTimer < 1000) {
        ctx.fillStyle = `rgba(255,${60 + Math.random() * 60|0},60,0.55)`;
        ctx.fillRect(1, 5, 16, 6 + Math.random() * 4);
      }
      ctx.restore(); break;
    }
    case 'three_headed_dragon': {
      const sc = 1.5;
      ctx.save(); ctx.translate(epx + enemy.w / 2, epy + enemy.h / 2); ctx.scale(sc, sc); ctx.translate(-enemy.w / 2, -enemy.h / 2);
      // Wings
      px(ctx, -2, 2 + bobY + Math.sin(time * 0.008) * 2, 7, 5, '#3a1a5a');
      px(ctx, 15, 2 + bobY - Math.sin(time * 0.008) * 2, 7, 5, '#3a1a5a');
      // Body
      px(ctx, 4, 9 + bobY, 12, 8, '#5a2a8a');
      px(ctx, 5, 10 + bobY, 10, 6, '#6a3aa0');
      px(ctx, 6, 15 + bobY, 3, 3, '#4a1a70'); px(ctx, 11, 15 + bobY, 3, 3, '#4a1a70');
      // Three heads on separate necks
      px(ctx, 1, 3 + bobY, 5, 5, '#6a3aa0'); px(ctx, 2, 4 + bobY, 2, 2, '#0ff'); // left head
      px(ctx, 7, 0 + bobY, 6, 5, '#7a4ab0'); px(ctx, 8, 1 + bobY, 2, 2, '#ff0'); px(ctx, 11, 1 + bobY, 2, 2, '#ff0'); // center head
      px(ctx, 14, 3 + bobY, 5, 5, '#6a3aa0'); px(ctx, 16, 4 + bobY, 2, 2, '#f0f'); // right head
      // Triple elemental breath: fire / ice / poison
      if (enemy.bossPhase === 1 && enemy.bossTimer < 1000) {
        ctx.fillStyle = `rgba(255,${90 + Math.random() * 60|0},20,0.6)`;
        ctx.fillRect(0, 6, 5, 6 + Math.random() * 3);
        ctx.fillStyle = `rgba(120,${200 + Math.random() * 40|0},255,0.6)`;
        ctx.fillRect(8, 3, 5, 6 + Math.random() * 3);
        ctx.fillStyle = `rgba(${120 + Math.random() * 40|0},255,80,0.6)`;
        ctx.fillRect(15, 6, 5, 6 + Math.random() * 3);
      }
      ctx.restore(); break;
    }
    case 'goblin':
      px(ctx, epx + 3, epy + 2 + bobY, 7, 6, '#5a9a4a');
      px(ctx, epx + 2, epy + 1 + bobY, 2, 2, '#5a9a4a'); px(ctx, epx + 9, epy + 1 + bobY, 2, 2, '#5a9a4a'); // ears
      px(ctx, epx + 4, epy + 4 + bobY, 2, 2, '#e44'); px(ctx, epx + 7, epy + 4 + bobY, 2, 2, '#e44');
      px(ctx, epx + 3, epy + 8 + bobY, 7, 6, '#3a5a2a');
      break;
    case 'orc':
      px(ctx, epx + 2, epy + 1 + bobY, 10, 8, '#4a7a3a');
      px(ctx, epx + 3, epy + 4 + bobY, 2, 2, '#e44'); px(ctx, epx + 8, epy + 4 + bobY, 2, 2, '#e44');
      px(ctx, epx + 3, epy + 6 + bobY, 1, 2, '#fff'); px(ctx, epx + 9, epy + 6 + bobY, 1, 2, '#fff'); // tusks
      px(ctx, epx + 1, epy + 9 + bobY, 12, 7, '#3a5a2a');
      px(ctx, epx + 2, epy + 15 + bobY, 3, 3, '#2a4a1a'); px(ctx, epx + 9, epy + 15 + bobY, 3, 3, '#2a4a1a');
      break;
    case 'demon': {
      const df = Math.sin(time * 0.01) * 1.5;
      px(ctx, epx + 2, epy + 1 + df, 10, 8, '#8a1a1a');
      px(ctx, epx + 1, epy - 1 + df, 2, 3, '#3a0a0a'); px(ctx, epx + 11, epy - 1 + df, 2, 3, '#3a0a0a'); // horns
      px(ctx, epx + 4, epy + 4 + df, 2, 2, '#ff0'); px(ctx, epx + 8, epy + 4 + df, 2, 2, '#ff0');
      px(ctx, epx + 1, epy + 9 + df, 12, 7, '#5a0a0a');
      ctx.globalAlpha = 0.5; px(ctx, epx - 2, epy + 6 + df, 3, 4, '#a02020'); px(ctx, epx + 13, epy + 6 + df, 3, 4, '#a02020'); ctx.globalAlpha = 1; // wings
      break;
    }
    case 'vampire':
      px(ctx, epx + 3, epy + 1 + bobY, 8, 6, '#e8d8d8');
      px(ctx, epx + 4, epy + 3 + bobY, 2, 2, '#a02020'); px(ctx, epx + 8, epy + 3 + bobY, 2, 2, '#a02020');
      px(ctx, epx + 5, epy + 5 + bobY, 1, 1, '#fff'); px(ctx, epx + 8, epy + 5 + bobY, 1, 1, '#fff'); // fangs
      px(ctx, epx + 2, epy + 7 + bobY, 10, 8, '#1a1a2a');
      px(ctx, epx + 1, epy + 7 + bobY, 2, 5, '#3a1a3a'); px(ctx, epx + 11, epy + 7 + bobY, 2, 5, '#3a1a3a'); // cape
      break;
    default:
      px(ctx, epx + 1, epy + 1 + bobY, enemy.w - 2, enemy.h - 2, '#c03030');
      px(ctx, epx + enemy.w / 2, epy + 4 + bobY, 4, 2, '#222');
      break;
  }
  // Health bar
  if (enemy.health < enemy.maxHealth) {
    const bw = enemy.w + (enemy.isBoss ? 10 : 0); const hr = enemy.health / enemy.maxHealth;
    ctx.fillStyle = '#222'; ctx.fillRect(epx - (enemy.isBoss ? 5 : 0), epy - 5, bw, 3);
    ctx.fillStyle = hr > 0.5 ? '#4a4' : hr > 0.25 ? '#aa4' : '#a44';
    ctx.fillRect(epx - (enemy.isBoss ? 5 : 0), epy - 5, bw * hr, 3);
    if (enemy.isBoss) {
      ctx.fillStyle = '#fff'; ctx.font = 'bold 4px monospace'; ctx.textAlign = 'center';
      ctx.fillText('BOSS', epx + enemy.w / 2, epy - 7);
    }
  }
}

const ANIMAL_COLORS: Record<AnimalType, { body: string; accent: string }> = {
  rabbit: { body: '#c0a888', accent: '#fff' },
  chicken: { body: '#e8e0d0', accent: '#c04030' },
  sheep: { body: '#f0eee0', accent: '#6a5a4a' },
  deer: { body: '#a06a3a', accent: '#5a3a1a' },
  boar: { body: '#5a4a3a', accent: '#3a2a1a' },
  arctic_hare: { body: '#f0f8ff', accent: '#c8d8e8' },
  desert_lizard: { body: '#8aa050', accent: '#5a7030' },
  fox_wild: { body: '#e07a30', accent: '#fff0d0' },
  bear: { body: '#5a3a1a', accent: '#3a200a' },
  // Farm animals
  cow: { body: '#e8e0d0', accent: '#3a2a2a' },
  pig: { body: '#e8a0a8', accent: '#c07080' },
  horse: { body: '#7a4a2a', accent: '#2a1a10' },
  donkey: { body: '#8a8078', accent: '#4a4038' },
  mule: { body: '#7a6858', accent: '#3a3028' },
  llama: { body: '#d8c8a0', accent: '#8a7050' },
  goat: { body: '#e0dcd0', accent: '#3a3a3a' },
  // Tameable / companion animals
  wolf: { body: '#8a94a0', accent: '#e8eef2' },
  cat: { body: '#e8a850', accent: '#fff0d0' },
  parrot: { body: '#4ac060', accent: '#e04030' },
  // Wild animals
  panda: { body: '#f0f0f0', accent: '#2a2a2a' },
  polar_bear: { body: '#f0f4f8', accent: '#d0dae0' },
  fox: { body: '#e07a30', accent: '#fff0d0' },
  turtle: { body: '#4a8a5a', accent: '#2a5a3a' },
  frog: { body: '#5aae5a', accent: '#e0d060' },
  camel: { body: '#d0a870', accent: '#8a6a40' },
  bee: { body: '#f0c030', accent: '#2a2a2a' },
  bat: { body: '#3a2a3a', accent: '#e44' },
  squid: { body: '#c090c0', accent: '#8050a0' },
  dolphin: { body: '#7a9ab0', accent: '#e8f0f4' },
  glow_squid: { body: '#80e0e0', accent: '#40a0c0' },
  cod: { body: '#c0a878', accent: '#8a7050' },
  salmon: { body: '#e08a70', accent: '#c05a40' },
  pufferfish: { body: '#e0c060', accent: '#a08030' },
  tropical_fish: { body: '#f0a030', accent: '#3050c0' },
  axolotl: { body: '#f0a0b0', accent: '#c06080' },
};

export function renderAnimal(ctx: CanvasRenderingContext2D, animal: Animal, time: number) {
  const apx = Math.round(animal.x), apy = Math.round(animal.y);
  if (animal.flashTimer > 0 && Math.floor(animal.flashTimer / 40) % 2 === 0) return;
  const bobY = Math.sin(time * 0.008 + animal.x) * (animal.state === 'flee' ? 2 : 0.6);
  const col = (ANIMAL_COLORS as Record<string, {body: string, accent: string}>)[animal.type] || { body: '#c0c0c0', accent: '#a0a0a0' };
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(apx - 1, apy + animal.h - 3, animal.w + 2, 3);

  switch (animal.type) {
    case 'rabbit': case 'arctic_hare':
      px(ctx, apx + 2, apy + 4 + bobY, 7, 6, col.body);
      px(ctx, apx + 3, apy + 1 + bobY, 2, 4, col.body); px(ctx, apx + 6, apy + 1 + bobY, 2, 4, col.body); // ears
      px(ctx, apx + 3, apy + 5 + bobY, 1, 1, '#222'); px(ctx, apx + 7, apy + 9 + bobY, 2, 2, col.accent); // tail
      break;
    case 'chicken':
      px(ctx, apx + 2, apy + 3 + bobY, 7, 6, col.body);
      px(ctx, apx + 7, apy + 3 + bobY, 3, 2, col.accent); // comb/beak area
      px(ctx, apx + 3, apy + 4 + bobY, 1, 1, '#222');
      px(ctx, apx + 1, apy + 8 + bobY, 2, 2, '#e0a030'); px(ctx, apx + 6, apy + 8 + bobY, 2, 2, '#e0a030');
      break;
    case 'sheep':
      px(ctx, apx + 1, apy + 2 + bobY, 11, 8, col.body);
      px(ctx, apx + 8, apy + 3 + bobY, 4, 4, col.accent);
      px(ctx, apx + 9, apy + 4 + bobY, 1, 1, '#222');
      px(ctx, apx + 2, apy + 10 + bobY, 3, 3, col.accent); px(ctx, apx + 7, apy + 10 + bobY, 3, 3, col.accent);
      break;
    case 'deer':
      px(ctx, apx + 2, apy + 3 + bobY, 10, 7, col.body);
      px(ctx, apx + 9, apy + 1 + bobY, 3, 4, col.accent); // head/snout
      px(ctx, apx + 8, apy - 1 + bobY, 1, 3, col.accent); px(ctx, apx + 11, apy - 1 + bobY, 1, 3, col.accent); // antlers
      px(ctx, apx + 10, apy + 3 + bobY, 1, 1, '#222');
      px(ctx, apx + 2, apy + 11 + bobY, 2, 3, col.accent); px(ctx, apx + 9, apy + 11 + bobY, 2, 3, col.accent);
      break;
    case 'boar':
      px(ctx, apx + 1, apy + 3 + bobY, 11, 7, col.body);
      px(ctx, apx + 10, apy + 4 + bobY, 3, 3, col.accent);
      px(ctx, apx + 11, apy + 5 + bobY, 1, 1, '#fff'); // tusk
      px(ctx, apx + 2, apy + 11 + bobY, 2, 2, col.accent); px(ctx, apx + 8, apy + 11 + bobY, 2, 2, col.accent);
      break;
    case 'desert_lizard':
      px(ctx, apx + 1, apy + 4 + bobY, 9, 5, col.body);
      px(ctx, apx + 8, apy + 4 + bobY, 3, 3, col.accent);
      px(ctx, apx, apy + 6 + bobY, 3, 1, col.accent); // tail
      px(ctx, apx + 9, apy + 5 + bobY, 1, 1, '#222');
      break;
    case 'fox_wild':
      // Orange wild fox with fluffy white-tipped tail
      px(ctx, apx + 1, apy + 3 + bobY, 8, 5, col.body); // body
      px(ctx, apx + 7, apy + 1 + bobY, 3, 3, col.body); // head
      px(ctx, apx + 8, apy + bobY, 1, 1, col.body); // ear
      px(ctx, apx + 9, apy + 2 + bobY, 2, 2, col.accent); // white snout
      px(ctx, apx + 10, apy + 2 + bobY, 1, 1, '#222'); // nose
      px(ctx, apx, apy + 4 + bobY, 3, 2, col.body); // tail
      px(ctx, apx - 1, apy + 4 + bobY, 1, 1, col.accent); // tail tip white
      break;
    case 'bear':
      // Big bulky bear
      px(ctx, apx + 1, apy + 1 + bobY, 14, 11, col.body); // bulky body
      px(ctx, apx + 11, apy + bobY, 4, 4, col.body); // head
      px(ctx, apx + 12, apy - 1 + bobY, 1, 1, col.accent); // ear
      px(ctx, apx + 14, apy - 1 + bobY, 1, 1, col.accent); // ear
      px(ctx, apx + 13, apy + 2 + bobY, 1, 1, '#222'); // eye
      px(ctx, apx + 2, apy + 12 + bobY, 3, 3, col.accent); // thick leg
      px(ctx, apx + 10, apy + 12 + bobY, 3, 3, col.accent); // thick leg
      break;
    case 'cow': case 'goat': case 'pig':
      // Stocky farm quadruped
      px(ctx, apx + 1, apy + 3 + bobY, 11, 7, col.body);
      px(ctx, apx + 9, apy + 2 + bobY, 4, 4, col.accent);
      px(ctx, apx + 11, apy + 3 + bobY, 1, 1, '#222');
      px(ctx, apx + 2, apy + 10 + bobY, 2, 3, col.accent); px(ctx, apx + 8, apy + 10 + bobY, 2, 3, col.accent);
      break;
    case 'horse': case 'donkey': case 'mule': case 'camel': case 'llama':
      // Taller long-legged quadruped
      px(ctx, apx + 1, apy + 2 + bobY, 11, 7, col.body);
      px(ctx, apx + 10, apy + 0 + bobY, 4, 5, col.accent);
      px(ctx, apx + 13, apy + 1 + bobY, 1, 1, '#222');
      px(ctx, apx + 2, apy + 9 + bobY, 2, 5, col.accent); px(ctx, apx + 8, apy + 9 + bobY, 2, 5, col.accent);
      break;
    case 'wolf': case 'fox':
      px(ctx, apx + 1, apy + 3 + bobY, 8, 5, col.body);
      px(ctx, apx + 7, apy + 1 + bobY, 4, 4, col.body);
      px(ctx, apx + 8, apy + bobY, 1, 2, col.body);
      px(ctx, apx + 10, apy + 2 + bobY, 1, 1, '#222');
      px(ctx, apx, apy + 4 + bobY, 2, 2, col.accent);
      break;
    case 'cat':
      px(ctx, apx + 2, apy + 4 + bobY, 7, 5, col.body);
      px(ctx, apx + 7, apy + 2 + bobY, 3, 3, col.body);
      px(ctx, apx + 7, apy + 1 + bobY, 1, 1, col.body); px(ctx, apx + 9, apy + 1 + bobY, 1, 1, col.body); // ears
      px(ctx, apx + 8, apy + 3 + bobY, 1, 1, '#222');
      px(ctx, apx, apy + 4 + bobY, 3, 1, col.accent); // tail
      break;
    case 'parrot':
      px(ctx, apx + 2, apy + 2 + bobY, 5, 6, col.body);
      px(ctx, apx + 6, apy + 3 + bobY, 3, 2, col.accent);
      px(ctx, apx + 8, apy + 3 + bobY, 1, 1, '#222');
      px(ctx, apx, apy + 3 + bobY, 3, 3, col.accent); // wing
      break;
    case 'panda': case 'polar_bear':
      px(ctx, apx + 1, apy + 1 + bobY, 14, 11, col.body);
      px(ctx, apx + 11, apy + bobY, 4, 4, col.body);
      px(ctx, apx + 12, apy - 1 + bobY, 2, 2, col.accent); px(ctx, apx + 14, apy - 1 + bobY, 1, 1, col.accent);
      px(ctx, apx + 13, apy + 2 + bobY, 1, 1, '#222');
      px(ctx, apx + 2, apy + 12 + bobY, 3, 3, col.accent); px(ctx, apx + 10, apy + 12 + bobY, 3, 3, col.accent);
      break;
    case 'turtle':
      px(ctx, apx + 2, apy + 3 + bobY, 9, 7, col.accent);
      px(ctx, apx + 3, apy + 4 + bobY, 7, 5, col.body);
      px(ctx, apx + 10, apy + 5 + bobY, 2, 2, col.accent);
      px(ctx, apx + 11, apy + 5 + bobY, 1, 1, '#222');
      break;
    case 'frog': case 'axolotl':
      px(ctx, apx + 2, apy + 3 + bobY, 7, 5, col.body);
      px(ctx, apx + 2, apy + 2 + bobY, 2, 2, col.accent); px(ctx, apx + 6, apy + 2 + bobY, 2, 2, col.accent);
      px(ctx, apx + 3, apy + 2 + bobY, 1, 1, '#222'); px(ctx, apx + 7, apy + 2 + bobY, 1, 1, '#222');
      break;
    case 'bee':
      px(ctx, apx + 2, apy + 3 + bobY, 6, 4, col.body);
      px(ctx, apx + 3, apy + 3 + bobY, 1, 4, col.accent); px(ctx, apx + 5, apy + 3 + bobY, 1, 4, col.accent); // stripes
      px(ctx, apx, apy + 2 + bobY, 3, 2, 'rgba(255,255,255,0.5)'); // wing
      break;
    case 'squid': case 'glow_squid':
      px(ctx, apx + 2, apy + 2 + bobY, 7, 6, col.body);
      px(ctx, apx + 2, apy + 8 + bobY, 1, 3, col.accent); px(ctx, apx + 4, apy + 8 + bobY, 1, 3, col.accent); px(ctx, apx + 7, apy + 8 + bobY, 1, 3, col.accent);
      break;
    case 'dolphin':
      px(ctx, apx + 1, apy + 3 + bobY, 10, 5, col.body);
      px(ctx, apx + 10, apy + 4 + bobY, 3, 3, col.accent);
      px(ctx, apx + 4, apy + 1 + bobY, 3, 2, col.body); // dorsal fin
      break;
    case 'cod': case 'salmon': case 'pufferfish': case 'tropical_fish':
      px(ctx, apx + 1, apy + 2 + bobY, 8, 5, col.body);
      px(ctx, apx, apy + 2 + bobY, 2, 5, col.accent); // tail
      px(ctx, apx + 7, apy + 3 + bobY, 1, 1, '#222');
      break;
    default:
      px(ctx, apx + 1, apy + 2 + bobY, animal.w - 2, animal.h - 4, col.body);
      px(ctx, apx + animal.w - 4, apy + 4 + bobY, 2, 2, '#222');
      break;
  }
}

export function renderPet(ctx: CanvasRenderingContext2D, pet: Pet, time: number, evolved: boolean = false) {
  const ppx = Math.round(pet.x), ppy = Math.round(pet.y);
  const info = PET_INFO[pet.type];
  const attacking = pet.state === 'attack';
  const bobY = Math.sin(time * 0.01 + pet.x) * (attacking ? 0.3 : 0.8);
  const facingLeft = pet.direction === Direction.Left;

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(ppx + pet.w / 2, ppy + pet.h - 1, pet.w / 2, 1.6, 0, 0, Math.PI * 2); ctx.fill();

  // Evolved pets get a soft golden aura pulsing behind them
  if (evolved) {
    const pulse = 0.5 + Math.sin(time * 0.006) * 0.2;
    ctx.save();
    ctx.globalAlpha = pulse * 0.4;
    ctx.fillStyle = '#ffe060';
    ctx.beginPath(); ctx.ellipse(ppx + pet.w / 2, ppy + pet.h / 2 + bobY, pet.w * 0.9, pet.h * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(ppx + pet.w / 2, 0);
  if (facingLeft) ctx.scale(-1, 1);
  const x0 = -pet.w / 2;

  switch (pet.type) {
    case 'fox':
      px(ctx, x0 + 1, ppy + 3 + bobY, 8, 6, info.body);
      px(ctx, x0 + 7, ppy + 1 + bobY, 3, 3, info.body); // head
      px(ctx, x0 + 9, ppy + bobY, 2, 2, '#2a1a10'); // ear
      px(ctx, x0 + 8, ppy + 2 + bobY, 1, 1, '#222'); // eye
      px(ctx, x0 - 2, ppy + 4 + bobY, 3, 2, info.body); // tail base
      px(ctx, x0 - 3, ppy + 2 + bobY, 2, 3, info.accent); // tail tip
      px(ctx, x0 + 2, ppy + 8 + bobY, 2, 2, '#2a1a10'); px(ctx, x0 + 6, ppy + 8 + bobY, 2, 2, '#2a1a10');
      break;
    case 'wolf':
      px(ctx, x0 + 1, ppy + 2 + bobY, 9, 6, info.body);
      px(ctx, x0 + 8, ppy + bobY, 3, 3, info.body);
      px(ctx, x0 + 9, ppy - 1 + bobY, 2, 2, '#4a5460'); // ear
      px(ctx, x0 + 9, ppy + 1 + bobY, 1, 1, '#ffe060'); // eye
      px(ctx, x0 - 2, ppy + 2 + bobY, 3, 2, info.accent); // tail
      px(ctx, x0 + 2, ppy + 8 + bobY, 2, 2, '#4a5460'); px(ctx, x0 + 6, ppy + 8 + bobY, 2, 2, '#4a5460');
      break;
    case 'baby_dragon':
      px(ctx, x0 + 1, ppy + 3 + bobY, 8, 6, info.body);
      px(ctx, x0 + 7, ppy + 1 + bobY, 3, 3, info.body);
      px(ctx, x0 + 7, ppy - 1 + bobY, 1, 2, info.accent); px(ctx, x0 + 9, ppy - 1 + bobY, 1, 2, info.accent); // horns
      px(ctx, x0 + 8, ppy + 2 + bobY, 1, 1, info.accent); // eye
      px(ctx, x0 - 2, ppy + 3 + bobY, 3, 1, info.accent); // tail
      px(ctx, x0, ppy + 2 + bobY, 3, 2, info.accent); // little wing
      px(ctx, x0 + 2, ppy + 8 + bobY, 2, 2, '#2a2a2a'); px(ctx, x0 + 6, ppy + 8 + bobY, 2, 2, '#2a2a2a');
      break;
  }

  // Combat flourish: a tiny colored slash when engaging an enemy
  if (attacking) {
    ctx.strokeStyle = info.accent; ctx.lineWidth = 1; ctx.globalAlpha = 0.7;
    ctx.beginPath(); ctx.arc(x0 + 10, ppy + 3 + bobY, 3, -0.6, 0.6); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (evolved) {
    ctx.font = '6px monospace'; ctx.textAlign = 'center';
    ctx.fillText('👑', x0 + 5, ppy - 3 + bobY);
  }
  ctx.restore();
}

// Small persistent HUD readout: pet portrait, name, level & XP bar (top-right corner)
export function renderPetBadge(ctx: CanvasRenderingContext2D, type: PetType, level: number, xp: number, xpNeed: number, canvasWidth: number, time: number, name?: string, evolved: boolean = false) {
  const info = PET_INFO[type];
  const displayName = name || info.name;
  const sc = Math.min(canvasWidth / 400, 2);
  ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, 0);
  const hw = canvasWidth / sc;
  const bx = hw - 92, by = 6, bw = 86, bh = 24;

  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = evolved ? '#ffe060' : info.body; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

  const bob = Math.sin(time * 0.006) * 1;
  px(ctx, bx + 3, by + 5 + bob, 8, 8, info.body);
  px(ctx, bx + 8, by + 3 + bob, 3, 3, info.accent);

  ctx.fillStyle = '#fff'; ctx.font = 'bold 5px monospace'; ctx.textAlign = 'left';
  ctx.fillText(`${evolved ? '👑' : ''}${displayName} Lv.${level}`, bx + 15, by + 9);

  // XP bar
  const barX = bx + 15, barY = by + 13, barW = bw - 20, barH = 3;
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = evolved ? '#ffe060' : info.accent; ctx.fillRect(barX, barY, barW * Math.max(0, Math.min(1, xp / xpNeed)), barH);
  ctx.restore();
}

export function renderGiantEagle(ctx: CanvasRenderingContext2D, eagle: GiantEagle, time: number) {
  const ex = Math.round(eagle.x), ey = Math.round(eagle.y);
  const flap = Math.sin(time * 0.012) * 8 * eagle.scale / 3;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.scale(eagle.scale, eagle.scale);
  const facingLeft = eagle.vx < 0;
  if (facingLeft) ctx.scale(-1, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath(); ctx.ellipse(0, 40, 14, 3, 0, 0, Math.PI * 2); ctx.fill();
  // Wings
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-18, -6 + flap); ctx.lineTo(-14, 2 + flap * 0.4); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(18, -6 - flap); ctx.lineTo(14, 2 - flap * 0.4); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
  // Body
  ctx.fillStyle = '#4a3423';
  ctx.beginPath(); ctx.ellipse(0, 1, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Head
  ctx.fillStyle = '#e8e0d0';
  ctx.beginPath(); ctx.arc(3, -6, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0a030';
  ctx.fillRect(5, -6, 3, 1.5);
  ctx.restore();
}


const NPC_COLORS: Record<string, { body: string; robe: string }> = {
  elder: { body: '#7a7a6a', robe: '#8a6a3a' },
  blacksmith: { body: '#6a5a5a', robe: '#5a3a3a' },
  merchant: { body: '#6a5a8a', robe: '#8a3a3a' },
  knight: { body: '#6a7a8a', robe: '#3a4a6a' },
  alchemist: { body: '#5a8a5a', robe: '#8a5aac' },
  queen: { body: '#9ad0f0', robe: '#3a6aac' },
  villager: { body: '#8a9a6a', robe: '#6a8a4a' },
  farmer: { body: '#8f7a66', robe: '#d2b48c' }, // Wheat color
  librarian: { body: '#5d6d7e', robe: '#f4f6f7' },
  armorer: { body: '#4a4e52', robe: '#2e3133' },
  weaponsmith: { body: '#3e4144', robe: '#212325' },
  toolsmith: { body: '#4e3b31', robe: '#2e231d' },
  butcher: { body: '#805a5a', robe: '#f0f0f0' }, // White apron
  fletcher: { body: '#665d50', robe: '#5e432c' }, // Wood/leather
  mason: { body: '#757575', robe: '#424242' },
  fisherman: { body: '#455a64', robe: '#81d4fa' }, // Blue accents
  cleric: { body: '#5e35b1', robe: '#7e57c2' }, // Purple
  cartographer: { body: '#795548', robe: '#ffecb3' }, // Map paper
  shepherd: { body: '#8d6e63', robe: '#ffffff' }, // White wool
  leatherworker: { body: '#5d4037', robe: '#8d6e63' },
  guard: { body: '#4a5568', robe: '#2d3748' }, // Steel armor
  wizard: { body: '#4a2a6a', robe: '#7a3ac0' }, // Purple mystic robe
};

export function renderNPC(ctx: CanvasRenderingContext2D, npc: NPC, time: number, marker: 'none' | 'active' | 'ready' | 'done' = 'active') {
  const nx = Math.round(npc.x), ny = Math.round(npc.y);
  const bobY = Math.sin(time * 0.004 + npc.x) * 0.5;
  const col = NPC_COLORS[npc.type] || NPC_COLORS.elder;
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(nx, ny + 13, 12, 2);
  px(ctx, nx + 2, ny + 5 + bobY, 8, 8, col.body);
  px(ctx, nx + 3, ny + 1 + bobY, 6, 5, '#f0c8a0');
  px(ctx, nx + 3, ny + bobY, 6, 2, col.robe);
  px(ctx, nx + 4, ny + 3 + bobY, 1, 1, '#222'); px(ctx, nx + 7, ny + 3 + bobY, 1, 1, '#222');
  // Name
  ctx.fillStyle = '#fff'; ctx.font = '4px monospace'; ctx.textAlign = 'center';
  ctx.fillText(npc.name, nx + 6, ny - 2);
  // Interaction indicator: '!' = quest available, '✓' = ready to turn in, small dot = done
  if (marker !== 'none') {
    const float = Math.sin(time * 0.005) * 2;
    if (marker === 'ready') { ctx.fillStyle = '#5aff7a'; ctx.font = 'bold 5px monospace'; ctx.fillText('✓', nx + 6, ny - 6 + float); }
    else if (marker === 'active') { ctx.fillStyle = '#ffe060'; ctx.font = 'bold 5px monospace'; ctx.fillText('!', nx + 6, ny - 6 + float); }
    else { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(nx + 6, ny - 5, 1, 0, Math.PI * 2); ctx.fill(); }
  }
}

// ─── Home Base (long-term progression: Nhà Gỗ → Nhà Đá → Lâu Đài → Căn Cứ Hiện Đại → Thành Phố) ───
// x,y is the top-left of a roughly 34x34 footprint; anchor stays fixed across tiers so the
// building "grows in place" as the player upgrades it instead of jumping around.
export function renderHomeBase(ctx: CanvasRenderingContext2D, x: number, y: number, tier: number, time: number) {
  const nx = Math.round(x), ny = Math.round(y);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(nx + 15, ny + 30, 16, 4, 0, 0, Math.PI * 2); ctx.fill();

  if (tier === 0) {
    // Nhà Gỗ: tiny wood hut
    px(ctx, nx + 6, ny + 14, 18, 14, '#8a6a42');
    px(ctx, nx + 6, ny + 24, 18, 4, '#6a4e30');
    ctx.fillStyle = '#5a3f22';
    ctx.beginPath(); ctx.moveTo(nx + 2, ny + 15); ctx.lineTo(nx + 15, ny + 3); ctx.lineTo(nx + 28, ny + 15); ctx.closePath(); ctx.fill();
    px(ctx, nx + 13, ny + 19, 5, 9, '#3a2814');
    px(ctx, nx + 9, ny + 17, 3, 3, '#ffdc8a'); px(ctx, nx + 19, ny + 17, 3, 3, '#ffdc8a');
  } else if (tier === 1) {
    // Nhà Đá: sturdier stone house
    px(ctx, nx + 4, ny + 12, 22, 17, '#8a8a8a');
    px(ctx, nx + 4, ny + 12, 22, 3, '#767676');
    ctx.fillStyle = '#5a3f22';
    ctx.beginPath(); ctx.moveTo(nx, ny + 13); ctx.lineTo(nx + 15, ny + 1); ctx.lineTo(nx + 30, ny + 13); ctx.closePath(); ctx.fill();
    px(ctx, nx + 12, ny + 20, 6, 9, '#3a2814');
    px(ctx, nx + 7, ny + 17, 3, 3, '#ffdc8a'); px(ctx, nx + 20, ny + 17, 3, 3, '#ffdc8a');
    px(ctx, nx + 3, ny + 15, 2, 14, '#6a6a6a'); px(ctx, nx + 25, ny + 15, 2, 14, '#6a6a6a');
  } else if (tier === 2) {
    // Lâu Đài: castle with two turrets + flag
    px(ctx, nx + 2, ny + 14, 26, 16, '#9a9aa2');
    px(ctx, nx, ny + 6, 8, 24, '#86868e'); px(ctx, nx + 22, ny + 6, 8, 24, '#86868e');
    for (let i = 0; i < 3; i++) { px(ctx, nx + i * 3, ny + 4, 2, 3, '#86868e'); px(ctx, nx + 22 + i * 3, ny + 4, 2, 3, '#86868e'); }
    for (let i = 0; i < 4; i++) px(ctx, nx + 3 + i * 6, ny + 12, 3, 3, '#9a9aa2');
    px(ctx, nx + 12, ny + 21, 6, 9, '#2a2018');
    ctx.strokeStyle = '#6a6a72'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(nx + 4, ny + 2); ctx.lineTo(nx + 4, ny + 6); ctx.stroke();
    const flap = Math.sin(time * 0.006) * 2;
    ctx.fillStyle = '#cc3333'; ctx.beginPath(); ctx.moveTo(nx + 4, ny + 2); ctx.lineTo(nx + 9 + flap, ny + 3); ctx.lineTo(nx + 4, ny + 5); ctx.closePath(); ctx.fill();
  } else if (tier === 3) {
    // Căn Cứ Hiện Đại: flat-roofed modern building, glowing window strip, blinking antenna
    px(ctx, nx + 3, ny + 10, 24, 20, '#3a4048');
    px(ctx, nx + 3, ny + 10, 24, 3, '#4a5058');
    px(ctx, nx + 5, ny + 15, 20, 3, '#5ac8ff');
    px(ctx, nx + 5, ny + 21, 20, 3, 'rgba(90,200,255,0.55)');
    px(ctx, nx + 13, ny + 27, 4, 3, '#22262c');
    ctx.strokeStyle = '#5a6068'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(nx + 15, ny + 10); ctx.lineTo(nx + 15, ny + 2); ctx.stroke();
    const blink = Math.sin(time * 0.012) > 0.3;
    ctx.fillStyle = blink ? '#ff5050' : '#7a2020';
    ctx.beginPath(); ctx.arc(nx + 15, ny + 2, 1.4, 0, Math.PI * 2); ctx.fill();
  } else {
    // Thành Phố: a small skyline cluster with twinkling windows
    const towers = [
      { dx: -2, w: 10, h: 24, c: '#454b55' },
      { dx: 9, w: 12, h: 30, c: '#3a4048' },
      { dx: 22, w: 9, h: 20, c: '#4a5058' },
    ];
    for (const t of towers) {
      const tx = nx + t.dx, ty = ny + (30 - t.h);
      px(ctx, tx, ty, t.w, t.h, t.c);
      for (let wy = 3; wy < t.h - 2; wy += 4) {
        for (let wx = 2; wx < t.w - 1; wx += 3) {
          const twinkle = Math.sin(time * 0.004 + tx * 0.7 + wy * 1.3 + wx) > 0.15;
          px(ctx, tx + wx, ty + wy, 1, 1, twinkle ? '#ffe38a' : 'rgba(255,227,138,0.15)');
        }
      }
    }
  }

  // Floating tier name + icon above the building, always visible so its stage reads at a glance.
  const info = HOME_BASE_TIERS[tier];
  const bob = Math.sin(time * 0.003) * 1;
  ctx.textAlign = 'center'; ctx.font = '4px monospace';
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillText(`${info.icon} ${info.name}`, nx + 16, ny - 1 + bob + 0.5);
  ctx.fillStyle = '#fff'; ctx.fillText(`${info.icon} ${info.name}`, nx + 15, ny - 2 + bob);
}

export function renderQuestArrow(
  ctx: CanvasRenderingContext2D, npc: NPC, player: Player,
  camera: { x: number; y: number }, viewW: number, viewH: number,
  canvasWidth: number, canvasHeight: number, time: number, label: string,
) {
  const npcCx = npc.x + 6, npcCy = npc.y + 8;
  const margin = 24;
  // If the NPC is already visible on screen, its own '!'/'✓' head marker is guidance enough.
  const inView = npcCx > camera.x + margin && npcCx < camera.x + viewW - margin &&
                 npcCy > camera.y + margin && npcCy < camera.y + viewH - margin;
  if (inView) return;

  const px = player.x + player.w / 2, py = player.y + player.h / 2;
  const dx = npcCx - px, dy = npcCy - py;
  const angle = Math.atan2(dy, dx);

  const sc = Math.min(canvasWidth / 400, 2);
  ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, 0);
  const hw = canvasWidth / sc, hh = canvasHeight / sc;
  const cx = hw / 2, cy = hh / 2 - 6;
  const radius = Math.min(hw, hh) / 2 - 30;
  const ax = cx + Math.cos(angle) * radius;
  const ay = cy + Math.sin(angle) * radius;

  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  const pulse = 1 + Math.sin(time * 0.006) * 0.15;
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffe060';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(9, 0); ctx.lineTo(-6, -6); ctx.lineTo(-2, 0); ctx.lineTo(-6, 6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#ffe060'; ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 2;
  const labelX = ax + Math.cos(angle) * 12;
  const labelY = ay + Math.sin(angle) * 12 + (Math.sin(angle) >= 0 ? 9 : -6);
  ctx.strokeText(label, labelX, labelY);
  ctx.fillText(label, labelX, labelY);
  ctx.restore();
}

export function renderDroppedItem(ctx: CanvasRenderingContext2D, item: DroppedItem, time: number) {
  const bob = Math.sin(time * 0.005 + item.bobTimer) * 2;
  const ipx = Math.round(item.x), ipy = Math.round(item.y + bob);
  // Rarity glow
  const rc = RARITY_COLORS[item.rarity] || '#aaa';
  if (item.rarity !== Rarity.Common) {
    ctx.fillStyle = rc.replace(')', ',0.15)').replace('rgb', 'rgba');
    ctx.beginPath(); ctx.arc(ipx + 4, ipy + 4, 10, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,200,0.12)'; ctx.beginPath(); ctx.arc(ipx + 4, ipy + 4, 7, 0, Math.PI * 2); ctx.fill();
  
  const type = item.type;
  if (type === ItemType.Wood) {
    px(ctx, ipx + 1, ipy + 2, 6, 4, '#8a5a3a'); // center body
    px(ctx, ipx, ipy + 2, 1, 4, '#5a3a1a');     // left dark ring
    px(ctx, ipx + 7, ipy + 2, 1, 4, '#5a3a1a');  // right dark ring
    px(ctx, ipx + 2, ipy + 1, 4, 1, '#a6704a'); // top highlights
  } else if (type === ItemType.Stone) {
    px(ctx, ipx + 2, ipy + 1, 4, 6, '#8a8a8a'); // main block
    px(ctx, ipx + 1, ipy + 2, 6, 4, '#7a7a7a'); // width
    px(ctx, ipx + 3, ipy + 2, 2, 2, '#aaaaaa'); // highlighted top-left
    px(ctx, ipx + 2, ipy + 5, 4, 1, '#5a5a5a'); // bottom shadow
  } else if (type === ItemType.Iron) {
    px(ctx, ipx + 2, ipy + 2, 4, 4, '#9c8c7c'); // base
    px(ctx, ipx + 1, ipy + 3, 6, 2, '#8a7a6a'); 
    px(ctx, ipx + 4, ipy + 1, 1, 1, '#ffc080'); // shiny copper highlight
    px(ctx, ipx + 2, ipy + 4, 1, 1, '#ffc080'); 
  } else if (type === ItemType.Gold) {
    px(ctx, ipx + 2, ipy + 2, 4, 4, '#c4a442'); // base gold
    px(ctx, ipx + 1, ipy + 3, 6, 2, '#a48422'); // shadow
    px(ctx, ipx + 4, ipy + 1, 1, 1, '#ffea70'); // shiny bright highlights
    px(ctx, ipx + 2, ipy + 2, 1, 1, '#ffffff'); // pure white glint
  } else if (type === ItemType.Coal) {
    px(ctx, ipx + 2, ipy + 1, 4, 5, '#2a2a2a');
    px(ctx, ipx + 1, ipy + 2, 6, 3, '#1e1e1e');
    px(ctx, ipx + 3, ipy + 2, 1, 1, '#555555'); // specular light reflection
  } else if (type === ItemType.Crystal) {
    px(ctx, ipx + 3, ipy, 2, 8, '#80d0f0');     // vertical stem
    px(ctx, ipx + 2, ipy + 2, 4, 4, '#a0e0ff'); // bright center
    px(ctx, ipx + 1, ipy + 3, 6, 2, '#40a0d0'); // darker sides
  } else if (type === ItemType.Ruby) {
    px(ctx, ipx + 3, ipy + 1, 2, 6, '#e03030');
    px(ctx, ipx + 2, ipy + 2, 4, 4, '#ff6060'); // center shine
    px(ctx, ipx + 1, ipy + 3, 6, 2, '#a01010'); // border shadow
  } else if (type === ItemType.Sapphire) {
    px(ctx, ipx + 3, ipy + 1, 2, 6, '#3060e0');
    px(ctx, ipx + 2, ipy + 2, 4, 4, '#6090ff'); // center shine
    px(ctx, ipx + 1, ipy + 3, 6, 2, '#1030a0'); // border shadow
  } else if (type === ItemType.Coin) {
    px(ctx, ipx + 2, ipy + 2, 4, 4, '#ffd700'); // gold disc
    px(ctx, ipx + 3, ipy + 3, 2, 2, '#b8860b'); // center details
    px(ctx, ipx + 2, ipy + 2, 1, 1, '#ffffff'); // white glint
  } else if (type === ItemType.Plank) {
    px(ctx, ipx, ipy + 2, 8, 3, '#c09050'); // plank body
    px(ctx, ipx + 1, ipy + 1, 6, 1, '#e0b070'); // highlights
    px(ctx, ipx, ipy + 5, 8, 1, '#806030'); // bottom shadow
  } else if (type === ItemType.IronBar) {
    px(ctx, ipx + 1, ipy + 2, 6, 3, '#c0b0c0'); // metallic ingot shape
    px(ctx, ipx + 2, ipy + 1, 4, 1, '#e0d0e0'); // top bright highlight
    px(ctx, ipx + 1, ipy + 5, 6, 1, '#807080'); // base shadow
  } else if (type === ItemType.GoldBar) {
    px(ctx, ipx + 1, ipy + 2, 6, 3, '#ffd700'); // golden bar
    px(ctx, ipx + 2, ipy + 1, 4, 1, '#ffea70'); // shining highlight
    px(ctx, ipx + 1, ipy + 5, 6, 1, '#b8860b'); // base shadow
  } else if (type === ItemType.Heart) {
    ctx.fillStyle = '#e44';
    ctx.beginPath(); ctx.moveTo(ipx + 4, ipy + 7); ctx.lineTo(ipx, ipy + 3); ctx.lineTo(ipx + 2, ipy + 1);
    ctx.lineTo(ipx + 4, ipy + 3); ctx.lineTo(ipx + 6, ipy + 1); ctx.lineTo(ipx + 8, ipy + 3);
    ctx.lineTo(ipx + 4, ipy + 7); ctx.fill();
  } else {
    const icon = ITEM_ICONS[type];
    if (icon) {
      ctx.save();
      ctx.font = '9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, ipx + 4, ipy + 4);
      ctx.restore();
    } else {
      const c = ITEM_COLORS[type] || '#aaa';
      px(ctx, ipx, ipy + 1, 8, 6, c);
      px(ctx, ipx + 1, ipy + 2, 6, 4, `${c}dd`);
    }
  }

  if (item.count > 1) {
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 5px monospace';
    ctx.textAlign = 'right';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 1;
    ctx.fillText(`${item.count}`, ipx + 10, ipy + 10);
    ctx.restore();
  }
}

export function renderParticle(ctx: CanvasRenderingContext2D, p: Particle) {
  const alpha = p.life / p.maxLife;
  ctx.globalAlpha = alpha; ctx.fillStyle = p.color;
  if (p.type === 'fire') {
    ctx.fillStyle = `rgba(255,${150 + Math.random() * 100|0},0,${alpha * 0.8})`;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(p.size * 1.5), Math.ceil(p.size * 1.5));
  } else if (p.type === 'xp') {
    ctx.fillStyle = `rgba(80,200,255,${alpha})`;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
  } else if (p.type === 'sparkle') {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.x + p.y) * 0.15 + p.life * 0.02);
    ctx.fillStyle = p.color;
    // Draw a beautiful 4-point pixel sparkle (shining star)
    ctx.beginPath();
    ctx.moveTo(0, -p.size * 1.6);
    ctx.quadraticCurveTo(0, 0, p.size * 1.6, 0);
    ctx.quadraticCurveTo(0, 0, 0, p.size * 1.6);
    ctx.quadraticCurveTo(0, 0, -p.size * 1.6, 0);
    ctx.quadraticCurveTo(0, 0, 0, -p.size * 1.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (p.type === 'leaf') {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.x + p.y) * 0.3 + p.life * 0.01);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
    ctx.restore();
  } else if (p.type === 'splash') {
    ctx.strokeStyle = p.color; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - alpha) * 2 + 0.5, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(p.size), Math.ceil(p.size));
  }
  ctx.globalAlpha = 1;
}

// ─── Ambient life: drifting cloud shadows, small bird flocks, fish leaping out of the water ───
export function renderClouds(ctx: CanvasRenderingContext2D, clouds: Cloud[]) {
  for (const c of clouds) {
    const grd = ctx.createRadialGradient(c.x, c.y, 4 * c.scale, c.x, c.y, 34 * c.scale);
    grd.addColorStop(0, `rgba(8,14,24,${c.alpha})`);
    grd.addColorStop(1, 'rgba(8,14,24,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 34 * c.scale, 20 * c.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderBird(ctx: CanvasRenderingContext2D, b: Bird, time: number) {
  const flap = Math.sin(time * 0.018 + b.phase) * 3;
  ctx.save();
  ctx.translate(Math.round(b.x), Math.round(b.y));
  ctx.scale(b.scale, b.scale);
  if (b.vx < 0) ctx.scale(-1, 1);
  ctx.strokeStyle = 'rgba(35,28,22,0.85)';
  ctx.lineWidth = 1.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.quadraticCurveTo(-2, -3 - flap, 0, -0.5);
  ctx.quadraticCurveTo(2, -3 + flap, 4, 0);
  ctx.stroke();
  ctx.restore();
}

export function renderButterflies(ctx: CanvasRenderingContext2D, butterflies: any[], time: number) {
  for (const b of butterflies) {
    const wingFlap = Math.sin(time * 0.02 + b.phase) * 2.5;
    ctx.save();
    ctx.translate(Math.round(b.x), Math.round(b.y));
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.ellipse(-2, -wingFlap/2, 2.5, 2.5 + Math.abs(wingFlap)/2, 0, 0, Math.PI * 2);
    ctx.ellipse(2, -wingFlap/2, 2.5, 2.5 + Math.abs(wingFlap)/2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function renderFireflies(ctx: CanvasRenderingContext2D, fireflies: any[]) {
  for (const f of fireflies) {
    ctx.save();
    ctx.translate(Math.round(f.x), Math.round(f.y));
    const alpha = f.brightness * 0.75;
    if (alpha > 0) {
      const grd = ctx.createRadialGradient(0, 0, 1, 0, 0, 4);
      grd.addColorStop(0, `rgba(180, 255, 60, ${alpha})`);
      grd.addColorStop(1, 'rgba(180, 255, 60, 0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(220, 255, 120, ${alpha})`;
      ctx.fillRect(-0.5, -0.5, 1, 1);
    }
    ctx.restore();
  }
}

export function renderFishJump(ctx: CanvasRenderingContext2D, f: FishJump) {
  const t = 1 - f.timer / f.duration; // 0 = just left water, 1 = about to land
  if (t <= 0 || t >= 1) return;
  const arc = Math.sin(t * Math.PI); // 0..1..0
  const jx = f.x, jy = f.y - arc * 11;
  ctx.save();
  ctx.translate(jx, jy);
  ctx.rotate(f.dir * (-0.5 + arc * 0.9));
  ctx.fillStyle = '#82aec6';
  ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 1.7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5e8ba3';
  ctx.beginPath();
  ctx.moveTo(-3.8 * f.dir, 0); ctx.lineTo(-6.2 * f.dir, -1.6); ctx.lineTo(-6.2 * f.dir, 1.6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(1, -0.6, 1.4, 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function renderDayNight(ctx: CanvasRenderingContext2D, dayTime: number, dayLength: number, w: number, h: number, darknessMult: number = 1) {
  const phase = dayTime / dayLength; // 0..1
  let darkness = 0;
  if (phase < 0.2) darkness = 0; // morning
  else if (phase < 0.3) darkness = 0; // midday
  else if (phase < 0.5) darkness = 0; // afternoon
  else if (phase < 0.6) darkness = (phase - 0.5) * 5 * 0.35; // sunset
  else if (phase < 0.85) darkness = 0.35; // night
  else darkness = 0.35 * (1 - (phase - 0.85) / 0.15); // dawn
  darkness = Math.min(0.85, darkness * darknessMult); // cap: never a full blackout
  if (darkness > 0) {
    ctx.fillStyle = `rgba(10,10,40,${darkness})`; ctx.fillRect(0, 0, w, h);
  }
}

export function renderWeather(ctx: CanvasRenderingContext2D, weather: WeatherType, w: number, h: number, _time: number) {
  if (weather === WeatherType.Fog) {
    ctx.fillStyle = 'rgba(180,190,200,0.2)'; ctx.fillRect(0, 0, w, h);
  } else if (weather === WeatherType.Storm) {
    ctx.fillStyle = 'rgba(20,20,40,0.15)'; ctx.fillRect(0, 0, w, h);
  }
}

const LANDMARK_ICONS: Partial<Record<number, string>> = {
  [TileType.Ruins]: '🏛', [TileType.TreasureCamp]: '📦', [TileType.CaveEntrance]: '🕳',
  [TileType.NPCHouse]: '🏠', [TileType.CraftingTable]: '⚒', [TileType.Campfire]: '🏕',
};

const LANDMARK_NAMES: Partial<Record<number, string>> = {
  [TileType.Ruins]: 'Di tích', [TileType.TreasureCamp]: 'Kho báu', [TileType.CaveEntrance]: 'Hầm ngục',
  [TileType.NPCHouse]: 'Nhà',
};

export interface MapNpcInfo { npc: NPC; state: 'locked' | 'active' | 'done'; canTurnIn: boolean; }

export function renderMinimap(ctx: CanvasRenderingContext2D, world: WorldTile[][], player: Player, _enemies: Enemy[], _npcInfo: MapNpcInfo[], cw: number, ch: number, _time: number) {
  const scale = Math.min(cw / 400, 2.5);
  ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const mw = Math.min(600, (cw / scale) - 16), mh = Math.min(500, (ch / scale) - 64);
  const mx = ((cw / scale) - mw) / 2, my = ((ch / scale) - mh) / 2 - 6;
  ctx.fillStyle = 'rgba(10,14,10,0.92)'; ctx.fillRect(mx - 3, my - 16, mw + 6, mh + 40);
  ctx.strokeStyle = '#5aac4f'; ctx.lineWidth = 1; ctx.strokeRect(mx - 3, my - 16, mw + 6, mh + 40);
  ctx.fillStyle = '#5aac4f'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
  ctx.fillText('BẢN ĐỒ THẾ GIỚI', mx + mw / 2, my - 4);

  const sx = mw / WORLD_WIDTH, sy = mh / WORLD_HEIGHT;
  const landmarks: { x: number; y: number; icon: string; type: number }[] = [];
  for (let y = 0; y < WORLD_HEIGHT; y++) {
    for (let x = 0; x < WORLD_WIDTH; x++) {
      const t = world[y][x];
      ctx.fillStyle = TILE_COLORS[t.type] || '#555';
      ctx.fillRect(mx + x * sx, my + y * sy, Math.max(1, sx), Math.max(1, sy));
      
      const icon = LANDMARK_ICONS[t.type];
      if (icon) landmarks.push({ x, y, icon, type: t.type });
    }
  }

  // Landmark icons and names
  ctx.font = `${Math.max(6, sx * 2.4)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const l of landmarks) {
    ctx.fillText(l.icon, mx + l.x * sx, my + l.y * sy);
    const name = LANDMARK_NAMES[l.type];
    if (name) {
      ctx.fillStyle = '#fff'; ctx.font = '5px monospace';
      ctx.fillText(name, mx + l.x * sx, my + l.y * sy + sx * 1.5);
    }
  }

  // Player marker
  const px2 = mx + (player.x / TILE_SIZE) * sx, py2 = my + (player.y / TILE_SIZE) * sy;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(px2, py2, 3.5, 0, Math.PI * 2); ctx.stroke();

  // Legend
  const ly = my + mh + 8;
  const legend: { icon: string; label: string; color: string }[] = [
    { icon: '●', label: 'Bạn', color: '#fff' },
    { icon: '!', label: 'Nhiệm vụ', color: '#ffe060' },
    { icon: '✓', label: 'Trả NV', color: '#5eff5e' },
    { icon: '🐉', label: 'Trùm', color: '#f55' },
    { icon: '🏛', label: 'Di tích', color: '#ccc' },
  ];
  ctx.font = '7px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  let lx = mx;
  for (const item of legend) {
    ctx.fillStyle = item.color; ctx.fillText(item.icon, lx, ly);
    ctx.fillStyle = '#aaa'; ctx.fillText(item.label, lx + 10, ly);
    lx += 10 + item.label.length * 4.4 + 8;
  }
  ctx.fillStyle = '#888'; ctx.textAlign = 'center';
  ctx.fillText('Nhấn M hoặc 🗺 để đóng', mx + mw / 2, ly + 12);
  ctx.restore();
}

export function renderFullscreenMap(ctx: CanvasRenderingContext2D, world: WorldTile[][], player: Player, cw: number, ch: number, waypoint: { x: number; y: number } | null = null, time: number = 0) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.9)';
  ctx.fillRect(0, 0, cw, ch);
  
  const padding = 50;
  const mw = cw - padding * 2;
  const mh = ch - padding * 2;
  const mx = padding;
  const my = padding;

  const sx = mw / WORLD_WIDTH, sy = mh / WORLD_HEIGHT;
  for (let y = 0; y < WORLD_HEIGHT; y++) {
    for (let x = 0; x < WORLD_WIDTH; x++) {
      const t = world[y][x];
      ctx.fillStyle = TILE_COLORS[t.type] || '#555';
      ctx.fillRect(mx + x * sx, my + y * sy, Math.max(2, sx), Math.max(2, sy));
    }
  }

  // Waypoint marker
  if (waypoint) {
    const wx = mx + (waypoint.x / TILE_SIZE) * sx;
    const wy = my + (waypoint.y / TILE_SIZE) * sy;
    
    // Pulsating circle
    const ping = (time % 1200) / 1200;
    ctx.save();
    ctx.strokeStyle = '#ffdd33';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wx, wy, 4 + ping * 12, 0, Math.PI * 2);
    ctx.globalAlpha = 1 - ping;
    ctx.stroke();
    ctx.restore();

    // Beacon point
    ctx.save();
    ctx.fillStyle = '#ff3333';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    
    // Tiny text label
    ctx.save();
    ctx.fillStyle = '#ffdd33';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 3;
    ctx.fillText('ĐIỂM ĐÁNH DẤU', wx, wy - 8);
    ctx.restore();
  }

  // Player marker
  const px2 = mx + (player.x / TILE_SIZE) * sx, py2 = my + (player.y / TILE_SIZE) * sy;
  ctx.strokeStyle = 'white'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px2, py2, 6, 0, Math.PI * 2); ctx.stroke();

  ctx.fillStyle = 'white'; ctx.font = '20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BẢN ĐỒ TOÀN MÀN HÌNH', cw / 2, padding / 2);
  
  // Toggle Minimap Button Visual
  ctx.fillStyle = '#444';
  ctx.fillRect(cw - padding - 160, padding / 2 - 25, 160, 30);
  ctx.fillStyle = '#aaa';
  ctx.font = '12px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('Bật/Tắt Minimap (N)', cw - padding - 10, padding / 2 - 5);

  ctx.fillStyle = '#aaa'; ctx.font = '10px monospace';
  ctx.fillText('Nhấn M hoặc Click bản đồ để đóng | Nhấn Shift + M để ghim điểm đến | N: Minimap', cw / 2, ch - 22);
  ctx.restore();
}

export function renderWaypointArrow(
  ctx: CanvasRenderingContext2D, waypoint: { x: number; y: number }, player: Player,
  camera: { x: number; y: number }, viewW: number, viewH: number,
  canvasWidth: number, canvasHeight: number, time: number, label: string
) {
  const wx = waypoint.x, wy = waypoint.y;
  const margin = 24;
  
  const inView = wx > camera.x + margin && wx < camera.x + viewW - margin &&
                 wy > camera.y + margin && wy < camera.y + viewH - margin;
                 
  if (inView) {
    const wxScreen = wx - camera.x;
    const wyScreen = wy - camera.y;
    
    ctx.save();
    ctx.translate(wxScreen, wyScreen);
    
    const ping = (time % 1000) / 1000;
    ctx.fillStyle = 'rgba(255, 60, 60, 0.25)';
    ctx.beginPath();
    ctx.moveTo(-10 - ping * 4, 0);
    ctx.lineTo(10 + ping * 4, 0);
    ctx.lineTo(3, -150);
    ctx.lineTo(-3, -150);
    ctx.closePath();
    ctx.fill();
    
    ctx.strokeStyle = '#ffd700';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 4 + ping * 8, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.fillStyle = '#ff3333';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
    ctx.fillText('📍 ĐÃ ĐẾN NƠI', 0, -10);
    
    ctx.restore();
    return;
  }

  const px = player.x + player.w / 2, py = player.y + player.h / 2;
  const dx = wx - px, dy = wy - py;
  const angle = Math.atan2(dy, dx);

  const sc = Math.min(canvasWidth / 400, 2);
  ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, 0);
  const hw = canvasWidth / sc, hh = canvasHeight / sc;
  const cx = hw / 2, cy = hh / 2 - 6;
  const radius = Math.min(hw, hh) / 2 - 40;
  const ax = cx + Math.cos(angle) * radius;
  const ay = cy + Math.sin(angle) * radius;

  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  const pulse = 1 + Math.sin(time * 0.008) * 0.12;
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff4444';
  ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(9, 0); ctx.lineTo(-6, -5); ctx.lineTo(-2, 0); ctx.lineTo(-6, 5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = '#ffd700'; ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center';
  ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
  ctx.fillText(label, ax, ay - 10);
  ctx.restore();

  ctx.restore();
}

export function renderToasts(ctx: CanvasRenderingContext2D, toasts: { text: string; timer: number; color: string }[], cw: number) {
  ctx.save();
  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  toasts.forEach((toast, i) => {
    const y = 30 + i * 40;
    const alpha = toast.timer < 500 ? toast.timer / 500 : 1;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(cw / 2 - 100, y - 20, 200, 30);
    ctx.fillStyle = toast.color;
    ctx.fillText(toast.text, cw / 2, y);
  });
  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number) {
  const s = sz / 10;
  ctx.beginPath();
  ctx.moveTo(x + 5 * s, y + 9 * s);
  ctx.bezierCurveTo(x + 5 * s, y + 7 * s, x, y + 3 * s, x, y + 5 * s);
  ctx.bezierCurveTo(x, y + 1 * s, x + 5 * s, y, x + 5 * s, y + 3.5 * s);
  ctx.bezierCurveTo(x + 5 * s, y, x + 10 * s, y + 1 * s, x + 10 * s, y + 5 * s);
  ctx.bezierCurveTo(x + 10 * s, y + 3 * s, x + 5 * s, y + 7 * s, x + 5 * s, y + 9 * s);
  ctx.fill();
}

export function renderHUD(ctx: CanvasRenderingContext2D, player: Player, canvasWidth: number, time: number,
  gameTime: number, station: string, weather: WeatherType, dayTime: number, dayLength: number, activeBosses: Enemy[] = []) {
  const sc = Math.min(canvasWidth / 400, 2);
  ctx.save(); ctx.setTransform(sc, 0, 0, sc, 0, 0);
  const hw = canvasWidth / sc, pad = 6;

  // Top bar
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, hw, 54);
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(0, 54, hw, 1);

  // Hearts
  const isMobile = canvasWidth < 600;
  for (let i = 0; i < player.maxHealth; i++) {
    const hx = pad + i * (isMobile ? 18 : 11), hy = isMobile ? 8 : 4;
    ctx.fillStyle = i < player.health ? '#e44' : '#333';
    if (i < player.health && player.health <= 3) {
      const pulse = Math.sin(time * 0.01) * 1;
      drawHeart(ctx, hx, hy - pulse, isMobile ? 12 : 8);
    } else drawHeart(ctx, hx, hy, isMobile ? 12 : 8);
  }

  // Player name
  if (player.name) {
    ctx.fillStyle = '#ffd080'; ctx.font = '7px monospace'; ctx.textAlign = 'left';
    ctx.fillText(player.name, pad, 30);
  }

  // Level
  ctx.fillStyle = '#4af'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'left';
  ctx.fillText(`Lv ${player.level}`, pad, 22);
  // XP bar
  const xpW = 50, xpR = player.xp / player.xpToNext;
  ctx.fillStyle = '#222'; ctx.fillRect(pad + 30, 17, xpW, 5);
  ctx.fillStyle = '#4af'; ctx.fillRect(pad + 30, 17, xpW * xpR, 5);
  ctx.strokeStyle = '#555'; ctx.lineWidth = 0.5; ctx.strokeRect(pad + 30, 17, xpW, 5);

  // Score + time
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'right';
  ctx.fillText(`${player.score}`, hw - pad, 13);
  ctx.fillStyle = '#999'; ctx.font = '8px monospace';
  ctx.fillText('SCORE', hw - pad, 21);
  const mm = Math.floor(gameTime / 60000), ss = Math.floor((gameTime % 60000) / 1000);
  ctx.fillStyle = '#aac'; ctx.font = '9px monospace'; ctx.textAlign = 'center';
  ctx.fillText(`${mm}:${ss.toString().padStart(2, '0')}`, hw / 2, 10);

  // Day/night icon
  const phase = dayTime / dayLength;
  const isNight = phase > 0.55 && phase < 0.9;
  ctx.fillText(isNight ? '🌙' : '☀️', hw / 2, 22);

  // Weather icon
  const wIcons: Record<WeatherType, string> = { clear: '', rain: '🌧', snow_weather: '❄', storm: '⛈', fog: '🌫' };
  if (wIcons[weather]) { ctx.fillText(wIcons[weather], hw / 2 + 20, 22); }

  // Hunger bar
  const hbx = pad, hby = isMobile ? 32 : 27, barW = isMobile ? 120 : 60, barH = isMobile ? 10 : 5;
  ctx.fillStyle = '#222'; ctx.fillRect(hbx, hby, barW, barH);
  ctx.fillStyle = player.hunger > 30 ? '#c90' : '#a33'; ctx.fillRect(hbx, hby, barW * (player.hunger / MAX_HUNGER), barH);
  ctx.fillStyle = '#eee'; ctx.font = (isMobile ? 10 : 5) + 'px monospace'; ctx.textAlign = 'left';
  ctx.fillText('🍖', hbx + 1, hby + (isMobile ? 9 : 5));

  // Stamina bar
  ctx.fillStyle = '#222'; ctx.fillRect(hbx, hby + (isMobile ? 12 : 7), barW, barH);
  ctx.fillStyle = player.stamina > 20 ? '#3a8' : '#a55'; ctx.fillRect(hbx, hby + (isMobile ? 12 : 7), barW * (player.stamina / MAX_STAMINA), barH);
  ctx.fillText('⚡', hbx + 1, hby + (isMobile ? 21 : 12));

  // Resources
  const res = [
    { l: 'W', c: player.wood, col: '#a07a4a' }, { l: 'S', c: player.stone, col: '#bbb' },
    { l: 'I', c: player.iron, col: '#c0b0a0' }, { l: 'G', c: player.gold, col: '#ffe060' },
    { l: 'C', c: player.coal, col: '#555' }, { l: '💎', c: player.crystal, col: '#80d0f0' },
    { l: '🪙', c: player.coins, col: '#ffd700' },
  ];
  let rx = pad;
  ctx.font = '8px monospace'; ctx.textAlign = 'left';
  for (const r of res) {
    ctx.fillStyle = r.col; ctx.fillText(r.l, rx, 48);
    ctx.fillStyle = '#fff'; ctx.fillText(`${r.c}`, rx + 9, 48);
    rx += 24;
  }

  // Equipment + atk/def
  ctx.fillStyle = '#f88'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'right';
  ctx.fillText(`⚔${player.attackPower}`, hw - pad, 36);
  ctx.fillStyle = '#88f';
  ctx.fillText(`🛡${player.defense}`, hw - pad, 46);

  // Station indicator
  if (station !== 'none') {
    ctx.fillStyle = '#5aac4f'; ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center';
    const sn = station === 'crafting_table' ? '⚒ Workbench' : station === 'furnace' ? '🔥 Furnace' : '🏕 Campfire';
    ctx.fillText(sn + ' — C to craft', hw / 2, 52);
  }

  // Hotbar hint
  ctx.fillStyle = '#666'; ctx.font = '6px monospace'; ctx.textAlign = 'right';
  ctx.fillText('I:Inv M:Map K:Skills E:Eat', hw - pad, 53);

  // Draw Souls-like Boss Health Bar if there is an active boss
  if (activeBosses && activeBosses.length > 0) {
    const boss = activeBosses[0];
    const info = ENEMY_INFO[boss.type] || { name: 'BOSS', icon: '💀' };
    
    const bx = hw / 2 - 100;
    const by = 60; // Just below header bar
    const bw = 200;
    const bh = 8;
    
    // Shadow / border
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    
    // Red fill background
    ctx.fillStyle = '#401010';
    ctx.fillRect(bx, by, bw, bh);
    
    // Health bar fill
    const pct = Math.max(0, Math.min(1, boss.health / boss.maxHealth));
    ctx.fillStyle = '#dc2626'; // Vibrant red
    ctx.fillRect(bx, by, bw * pct, bh);
    
    // Golden border
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, bh);
    
    // Text
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${info.icon} ${info.name.toUpperCase()} [LV ${boss.level || 1}] (HP: ${boss.health}/${boss.maxHealth})`, hw / 2, by - 3);
  }

  ctx.restore();
}

export function renderProjectile(ctx: CanvasRenderingContext2D, p: Projectile, time: number) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.type === 'arrow') {
    const angle = Math.atan2(p.vy, p.vx);
    ctx.rotate(angle);
    ctx.fillStyle = '#7a5a2a'; ctx.fillRect(-4, -1, 8, 2);
    ctx.fillStyle = '#ddd'; ctx.fillRect(-5, -2, 3, 4);
    ctx.fillStyle = '#999'; ctx.fillRect(3, -1.5, 2, 3);
  } else if (p.type === 'bullet') {
    ctx.fillStyle = '#ffaa00'; ctx.fillRect(-1, -1, 3, 2);
    ctx.fillStyle = '#fff'; ctx.fillRect(-2, -0.5, 2, 1);
  } else if (p.type === 'magic') {
    const pulse = 2 + Math.sin(time * 0.02) * 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, pulse, 0, Math.PI * 2);
    ctx.fillStyle = '#a050f0';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, pulse * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = '#e0a0ff';
    ctx.fill();
  } else if (p.type === 'bomb') {
    ctx.rotate(time * 0.01);
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#2a2a2a';
    ctx.fill();
    ctx.strokeStyle = '#555'; ctx.lineWidth = 0.6; ctx.stroke();
    ctx.strokeStyle = '#d4832a'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -3.5); ctx.lineTo(1.5, -5.5); ctx.stroke();
    ctx.fillStyle = Math.sin(time * 0.03) > 0 ? '#ffcc33' : '#ff6600';
    ctx.beginPath(); ctx.arc(1.5, -5.5, 1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function renderHouseInterior(ctx: CanvasRenderingContext2D, time: number, _player: Player) {
  // Clear the area with a deep dark background
  ctx.fillStyle = '#111116';
  ctx.fillRect(0, 0, 280, 280);

  // 1. Draw Wood Plank Floor in [32, 248]
  const floorLeft = 32, floorTop = 32, floorRight = 248, floorBottom = 248;
  const floorW = floorRight - floorLeft; // 216
  const floorH = floorBottom - floorTop; // 216

  // Horizontal wood planks
  const plankH = 16;
  for (let py = floorTop; py < floorBottom; py += plankH) {
    const isEven = (py / plankH) % 2 === 0;
    px(ctx, floorLeft, py, floorW, plankH, isEven ? '#6b4c30' : '#5a3f25');
    // Plank lines
    px(ctx, floorLeft, py, floorW, 1, '#422d1a');
    // Vertical joints
    for (let pxCoord = floorLeft + (isEven ? 32 : 64); pxCoord < floorRight; pxCoord += 96) {
      px(ctx, pxCoord, py, 1, plankH, '#422d1a');
    }
  }

  // 2. Draw surrounding brick/wood walls
  const wallThick = 8;
  // Top wall
  px(ctx, floorLeft - wallThick, floorTop - wallThick, floorW + wallThick * 2, wallThick, '#3d2815');
  // Bottom wall (excluding the doorway at the center [110, 170])
  px(ctx, floorLeft - wallThick, floorBottom, 110 - (floorLeft - wallThick), wallThick, '#3d2815');
  px(ctx, 170, floorBottom, (floorRight + wallThick) - 170, wallThick, '#3d2815');
  // Left wall
  px(ctx, floorLeft - wallThick, floorTop, wallThick, floorH, '#3d2815');
  // Right wall
  px(ctx, floorRight, floorTop, wallThick, floorH, '#3d2815');

  // Wall highlights and detailing
  px(ctx, floorLeft - wallThick, floorTop - wallThick, floorW + wallThick * 2, 2, '#50351c'); // Top wall highlight

  // 3. Draw Cozy Rug in the center
  const rx = 140, ry = 140;
  ctx.fillStyle = '#b23b3b'; // Cozy red
  ctx.beginPath();
  ctx.ellipse(rx, ry, 45, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#d98038'; // Gold inner ring
  ctx.beginPath();
  ctx.ellipse(rx, ry, 30, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#eed159'; // Center star/circle
  ctx.beginPath();
  ctx.ellipse(rx, ry, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Draw cozy Fireplace in the top-right corner
  const fx = 190, fy = 32;
  // Fireplace mantle
  px(ctx, fx, fy, 40, 14, '#636363');
  px(ctx, fx + 3, fy + 14, 34, 12, '#484848');
  // Hearth opening
  px(ctx, fx + 10, fy + 14, 20, 12, '#181818');
  // Fire embers
  const wave = Math.sin(time * 0.02) * 2;
  px(ctx, fx + 12 + wave / 2, fy + 20 - Math.abs(wave), 14, 6, '#e05322');
  px(ctx, fx + 14 - wave / 2, fy + 22 - Math.abs(wave) * 0.6, 10, 4, '#f59d22');
  px(ctx, fx + 17, fy + 24, 4, 2, '#ffe350');

  // 5. Draw cozy Bed in the top-left corner
  const bx = 45, by = 40;
  // Bed wood headboard
  px(ctx, bx, by, 32, 6, '#4d3018');
  // Bed frame base
  px(ctx, bx + 2, by + 6, 28, 44, '#5d3c1e');
  // Mattress / blanket (deep blue quilt)
  px(ctx, bx + 3, by + 16, 26, 32, '#315485');
  px(ctx, bx + 3, by + 42, 26, 6, '#20395c'); // Quilt shadow/fold
  // Pillows
  px(ctx, bx + 6, by + 8, 10, 6, '#eaeaea');
  px(ctx, bx + 18, by + 8, 10, 6, '#eaeaea');
  // Quilt border trim (yellow fringe)
  px(ctx, bx + 3, by + 16, 26, 2, '#dca035');

  // 6. Draw Dining Table in center-left
  const tx = 55, ty = 140;
  // Table shadows
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(tx - 4, ty + 12, 38, 18);
  // Table top
  px(ctx, tx, ty, 30, 20, '#784d25');
  px(ctx, tx, ty, 30, 3, '#8e5b2d'); // Table edge highlight
  // Table legs
  px(ctx, tx + 2, ty + 20, 3, 8, '#523418');
  px(ctx, tx + 25, ty + 20, 3, 8, '#523418');
  // Plates on table
  px(ctx, tx + 5, ty + 6, 6, 6, '#ffffff');
  px(ctx, tx + 6, ty + 7, 4, 4, '#e0dede');
  px(ctx, tx + 18, ty + 8, 5, 5, '#ffffff');
  // Food on plates (red berry / yellow cheese)
  px(ctx, tx + 7, ty + 8, 2, 2, '#d02525');
  px(ctx, tx + 20, ty + 9, 2, 2, '#ffd040');

  // 7. Draw the open entrance Doorway at the bottom-center
  const dx = 110, dy = 248;
  // Door archway frame
  px(ctx, dx, dy, 60, 8, '#70563b');
  // Draw glowing threshold mat
  ctx.fillStyle = 'rgba(255,230,120,0.18)';
  ctx.fillRect(dx + 5, dy - 20, 50, 20); // Light spill inside
  px(ctx, dx + 6, dy - 2, 48, 6, '#ffd150'); // Warm mat
  px(ctx, dx + 12, dy - 1, 36, 4, '#d5a020'); // Mat pattern
}
