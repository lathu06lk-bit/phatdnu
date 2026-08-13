import { WORLD_WIDTH, WORLD_HEIGHT, TileType, Biome, RESOURCE_TILE_HEALTH } from './constants';

function seededRandom(seed: number) {
  let s = seed;
  return () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646; };
}

function createNoise(seed: number) {
  const rng = seededRandom(seed);
  const perm = Array.from({ length: 256 }, () => rng());
  return (x: number, y: number, scale = 1) => {
    const nx = x * scale, ny = y * scale;
    const ix = Math.floor(nx) & 255, iy = Math.floor(ny) & 255;
    const fx = nx - Math.floor(nx), fy = ny - Math.floor(ny);
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = perm[(ix + iy * 17) % 256], b = perm[(ix + 1 + iy * 17) % 256];
    const c = perm[(ix + (iy + 1) * 17) % 256], d = perm[(ix + 1 + (iy + 1) * 17) % 256];
    return a * (1 - sx) * (1 - sy) + b * sx * (1 - sy) + c * (1 - sx) * sy + d * sx * sy;
  };
}

export interface WorldTile {
  type: TileType; health: number; maxHealth: number; biome: Biome;
  regrowTimer: number; regrowType: TileType | null; cropGrowth: number;
  hitWobble?: number;
}

export function getBiome(elevation: number, moisture: number, temperature: number): Biome {
  if (elevation > 0.72) return Biome.Mountains;
  if (temperature < 0.28) return Biome.Snow;
  if (temperature > 0.72 && moisture < 0.35) return Biome.Desert;
  if (moisture > 0.65 && temperature > 0.4) return Biome.Swamp;
  if (moisture > 0.45) return Biome.Forest;
  return Biome.Plains;
}

function canPlaceArea(world: WorldTile[][], sx: number, sy: number, w: number, h: number, cx: number, cy: number, allowedBiomes?: Biome[]): boolean {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const tx = sx + dx, ty = sy + dy;
      if (tx < 0 || tx >= WORLD_WIDTH || ty < 0 || ty >= WORLD_HEIGHT) return false;
      if (Math.abs(tx - cx) < 18 && Math.abs(ty - cy) < 18) return false;
      const tile = world[ty]?.[tx];
      if (!tile || tile.type === TileType.Water) return false;
      if (allowedBiomes && !allowedBiomes.includes(tile.biome)) return false;
    }
  }
  return true;
}

export function generateWorld(seed?: number): { tiles: WorldTile[][]; seed: number } {
  const s = seed ?? Math.floor(Math.random() * 999999);
  const noise = createNoise(s);
  const rng = seededRandom(s + 1);
  const tempNoise = createNoise(s + 50);
  const world: WorldTile[][] = [];

  for (let y = 0; y < WORLD_HEIGHT; y++) {
    world[y] = [];
    for (let x = 0; x < WORLD_WIDTH; x++) {
      const elev = noise(x, y, 0.05) * 0.6 + noise(x, y, 0.12) * 0.3 + noise(x, y, 0.25) * 0.1;
      const moist = noise(x + 100, y + 100, 0.06);
      const temp = tempNoise(x + 200, y + 200, 0.04);
      const detail = noise(x + 300, y + 300, 0.18);
      const biome = getBiome(elev, moist, temp);
      let type: TileType;

      if (elev < 0.22) { type = TileType.Water; }
      else if (elev < 0.28) { type = biome === Biome.Snow ? TileType.Ice : TileType.Sand; }
      else {
        switch (biome) {
          case Biome.Snow:
            if (detail > 0.65) type = TileType.PineTree;
            else if (detail > 0.75) type = TileType.Rock;
            else type = rng() < 0.2 ? TileType.Snow : TileType.Snow;
            break;
          case Biome.Desert:
            if (detail > 0.7) type = TileType.CactusTree;
            else if (detail > 0.78) type = TileType.Rock;
            else if (rng() < 0.03) type = TileType.PalmTree;
            else type = TileType.DesertSand;
            break;
          case Biome.Swamp:
            if (detail > 0.6 && moist > 0.7) type = TileType.DeadTree;
            else if (detail > 0.55) type = TileType.Bush;
            else if (elev < 0.35) type = TileType.Water;
            else type = rng() < 0.3 ? TileType.SwampGrass : TileType.Swamp;
            break;
          case Biome.Mountains:
            if (detail > 0.6) {
              const oreRoll = rng();
              if (oreRoll > 0.85) type = TileType.GoldOre;
              else if (oreRoll > 0.7) type = TileType.IronOre;
              else if (oreRoll > 0.6) type = TileType.CoalOre;
              else if (oreRoll > 0.55) type = TileType.CrystalOre;
              else if (oreRoll > 0.52) type = TileType.RubyOre;
              else if (oreRoll > 0.49) type = TileType.SapphireOre;
              else type = TileType.MountainRock;
            } else type = TileType.Rock;
            break;
          case Biome.Forest:
            if (moist > 0.6 && detail > 0.45) type = TileType.Tree;
            else if (detail > 0.65) type = TileType.FruitTree;
            else if (detail > 0.55) type = TileType.Bush;
            else if (detail > 0.72) type = TileType.Flower;
            else type = rng() < 0.3 ? TileType.DarkGrass : TileType.Grass;
            break;
          default: // Plains
            if (moist > 0.55 && detail > 0.55) type = TileType.Tree;
            else if (detail > 0.7) type = TileType.Bush;
            else if (detail > 0.78) type = TileType.Flower;
            else if (rng() < 0.02) type = TileType.FruitTree;
            else type = rng() < 0.25 ? TileType.DarkGrass : TileType.Grass;
        }
      }

      const maxH = RESOURCE_TILE_HEALTH[type] ?? 0;
      world[y][x] = { type, health: maxH, maxHealth: maxH, biome, regrowTimer: 0, regrowType: null, cropGrowth: 0 };
    }
  }

  // Clear spawn area
  const cx = Math.floor(WORLD_WIDTH / 2), cy = Math.floor(WORLD_HEIGHT / 2);
  for (let dy = -4; dy <= 4; dy++)
    for (let dx = -4; dx <= 4; dx++) {
      const tx = cx + dx, ty = cy + dy;
      if (tx >= 0 && tx < WORLD_WIDTH && ty >= 0 && ty < WORLD_HEIGHT)
        world[ty][tx] = { type: TileType.Grass, health: 0, maxHealth: 0, biome: Biome.Plains, regrowTimer: 0, regrowType: null, cropGrowth: 0 };
    }

  // Place starter structures near spawn
  if (cx + 6 < WORLD_WIDTH) world[cy][cx + 6] = { ...world[cy][cx + 6], type: TileType.CraftingTable, health: 0, maxHealth: 0 };
  if (cy + 6 < WORLD_HEIGHT) world[cy + 6][cx] = { ...world[cy + 6][cx], type: TileType.Campfire, health: 0, maxHealth: 0 };

  // Scatter structures (increased count for expanded map)
  const structs: { x: number; y: number; t: TileType }[] = [];
  for (let i = 0; i < 35; i++) {
    const sx = 10 + Math.floor(rng() * (WORLD_WIDTH - 20));
    const sy = 10 + Math.floor(rng() * (WORLD_HEIGHT - 20));
    if (Math.abs(sx - cx) < 12 && Math.abs(sy - cy) < 12) continue;
    const tile = world[sy]?.[sx];
    if (!tile || tile.type === TileType.Water) continue;
    const st = rng() > 0.5 ? TileType.Ruins : TileType.TreasureCamp;
    structs.push({ x: sx, y: sy, t: st });
    world[sy][sx] = { ...world[sy][sx], type: st, health: 0, maxHealth: 0 };
  }

  // Place cave entrances in mountains (increased count)
  for (let i = 0; i < 18; i++) {
    const sx = 5 + Math.floor(rng() * (WORLD_WIDTH - 10));
    const sy = 5 + Math.floor(rng() * (WORLD_HEIGHT - 10));
    if (world[sy]?.[sx] && world[sy][sx].biome === Biome.Mountains && world[sy][sx].type !== TileType.Water) {
      world[sy][sx] = { ...world[sy][sx], type: TileType.CaveEntrance, health: 0, maxHealth: 0 };
    }
  }

  // Place NPC houses (increased count)
  for (let i = 0; i < 12; i++) {
    const sx = 10 + Math.floor(rng() * (WORLD_WIDTH - 20));
    const sy = 10 + Math.floor(rng() * (WORLD_HEIGHT - 20));
    if (Math.abs(sx - cx) < 12 && Math.abs(sy - cy) < 12) continue;
    const tile = world[sy]?.[sx];
    if (!tile || isSolid(tile.type)) continue;
    world[sy][sx] = { ...world[sy][sx], type: TileType.NPCHouse, health: 0, maxHealth: 0 };
  }

  // Generate Custom Landmarks (Special points of interest)

  // 1. Ancient Temples (Đền Thờ Cổ Đại) - 6 places
  for (let i = 0; i < 6; i++) {
    const sx = 15 + Math.floor(rng() * (WORLD_WIDTH - 30));
    const sy = 15 + Math.floor(rng() * (WORLD_HEIGHT - 30));
    if (canPlaceArea(world, sx, sy, 5, 5, cx, cy, [Biome.Plains, Biome.Forest])) {
      for (let dy = 0; dy < 5; dy++) {
        for (let dx = 0; dx < 5; dx++) {
          const tx = sx + dx, ty = sy + dy;
          let type = TileType.Grass;
          if (dy === 0 || dy === 4 || dx === 0 || dx === 4) {
            type = ((dx === 0 || dx === 4) && (dy === 0 || dy === 4)) ? TileType.Ruins : (rng() > 0.5 ? TileType.MountainRock : TileType.Rock);
          } else if (dx === 2 && dy === 2) {
            type = rng() > 0.4 ? TileType.Chest : TileType.RubyOre;
          } else {
            type = rng() > 0.7 ? TileType.GoldOre : (rng() > 0.4 ? TileType.Flower : TileType.DarkGrass);
          }
          const maxH = RESOURCE_TILE_HEALTH[type] ?? 0;
          world[ty][tx] = { type, health: maxH, maxHealth: maxH, biome: world[ty][tx].biome, regrowTimer: 0, regrowType: null, cropGrowth: 0 };
        }
      }
    }
  }

  // 2. Desert Oases (Ốc đảo Sa mạc) - 8 places
  for (let i = 0; i < 8; i++) {
    const sx = 15 + Math.floor(rng() * (WORLD_WIDTH - 30));
    const sy = 15 + Math.floor(rng() * (WORLD_HEIGHT - 30));
    if (canPlaceArea(world, sx, sy, 5, 5, cx, cy, [Biome.Desert])) {
      for (let dy = 0; dy < 5; dy++) {
        for (let dx = 0; dx < 5; dx++) {
          const tx = sx + dx, ty = sy + dy;
          let type = TileType.DesertSand;
          if (dy === 0 || dy === 4 || dx === 0 || dx === 4) {
            const roll = rng();
            type = roll > 0.65 ? TileType.PalmTree : (roll > 0.4 ? TileType.SwampGrass : (roll > 0.25 ? TileType.Flower : TileType.Bush));
          } else {
            type = (dx === 2 && dy === 2 && rng() > 0.5) ? TileType.FishingSpot : TileType.Water;
          }
          const maxH = RESOURCE_TILE_HEALTH[type] ?? 0;
          world[ty][tx] = { type, health: maxH, maxHealth: maxH, biome: Biome.Desert, regrowTimer: 0, regrowType: null, cropGrowth: 0 };
        }
      }
    }
  }

  // 3. Mysterious Crystal Groves (Rừng Pha Lê Thần Bí) - 6 places
  for (let i = 0; i < 6; i++) {
    const sx = 15 + Math.floor(rng() * (WORLD_WIDTH - 30));
    const sy = 15 + Math.floor(rng() * (WORLD_HEIGHT - 30));
    if (canPlaceArea(world, sx, sy, 6, 6, cx, cy, [Biome.Forest])) {
      for (let dy = 0; dy < 6; dy++) {
        for (let dx = 0; dx < 6; dx++) {
          const tx = sx + dx, ty = sy + dy;
          let type = TileType.DarkGrass;
          const roll = rng();
          if (roll > 0.78) {
            type = TileType.CrystalOre;
          } else if (roll > 0.6) {
            type = TileType.FruitTree;
          } else if (roll > 0.45) {
            type = TileType.Flower;
          } else if (roll > 0.3) {
            type = TileType.Bush;
          } else if (dx === 3 && dy === 3 && rng() > 0.4) {
            type = TileType.Chest;
          }
          const maxH = RESOURCE_TILE_HEALTH[type] ?? 0;
          world[ty][tx] = { type, health: maxH, maxHealth: maxH, biome: Biome.Forest, regrowTimer: 0, regrowType: null, cropGrowth: 0 };
        }
      }
    }
  }

  // 4. Dragon's Treasure Nests (Thung Lũng Rồng) - 6 places
  for (let i = 0; i < 6; i++) {
    const sx = 15 + Math.floor(rng() * (WORLD_WIDTH - 30));
    const sy = 15 + Math.floor(rng() * (WORLD_HEIGHT - 30));
    if (canPlaceArea(world, sx, sy, 5, 5, cx, cy, [Biome.Mountains])) {
      for (let dy = 0; dy < 5; dy++) {
        for (let dx = 0; dx < 5; dx++) {
          const tx = sx + dx, ty = sy + dy;
          let type = TileType.MountainRock;
          if (dy === 0 || dy === 4 || dx === 0 || dx === 4) {
            type = TileType.MountainRock;
          } else if (dx === 2 && dy === 2) {
            type = TileType.TreasureCamp;
          } else {
            const roll = rng();
            type = roll > 0.7 ? TileType.RubyOre : (roll > 0.45 ? TileType.CoalOre : TileType.GoldOre);
          }
          const maxH = RESOURCE_TILE_HEALTH[type] ?? 0;
          world[ty][tx] = { type, health: maxH, maxHealth: maxH, biome: Biome.Mountains, regrowTimer: 0, regrowType: null, cropGrowth: 0 };
        }
      }
    }
  }

  // 5. Frozen Sanctuaries (Thần Điện Băng Giá) - 6 places
  for (let i = 0; i < 6; i++) {
    const sx = 15 + Math.floor(rng() * (WORLD_WIDTH - 30));
    const sy = 15 + Math.floor(rng() * (WORLD_HEIGHT - 30));
    if (canPlaceArea(world, sx, sy, 5, 5, cx, cy, [Biome.Snow])) {
      for (let dy = 0; dy < 5; dy++) {
        for (let dx = 0; dx < 5; dx++) {
          const tx = sx + dx, ty = sy + dy;
          let type = TileType.Snow;
          if (dy === 0 || dy === 4 || dx === 0 || dx === 4) {
            type = rng() > 0.5 ? TileType.Ice : TileType.PineTree;
          } else if (dx === 2 && dy === 2) {
            type = TileType.Chest;
          } else {
            type = rng() > 0.65 ? TileType.SapphireOre : TileType.CrystalOre;
          }
          const maxH = RESOURCE_TILE_HEALTH[type] ?? 0;
          world[ty][tx] = { type, health: maxH, maxHealth: maxH, biome: Biome.Snow, regrowTimer: 0, regrowType: null, cropGrowth: 0 };
        }
      }
    }
  }

  // Place fishing spots near water
  for (let y2 = 1; y2 < WORLD_HEIGHT - 1; y2++)
    for (let x2 = 1; x2 < WORLD_WIDTH - 1; x2++) {
      if (world[y2][x2].type === TileType.Water && rng() < 0.02) {
        const adj = [world[y2-1]?.[x2], world[y2+1]?.[x2], world[y2]?.[x2-1], world[y2]?.[x2+1]];
        if (adj.some(t => t && !isSolidType(t.type))) {
          world[y2][x2] = { ...world[y2][x2], type: TileType.FishingSpot };
        }
      }
    }

  return { tiles: world, seed: s };
}

function isSolidType(t: TileType): boolean {
  return t === TileType.Water || t === TileType.Tree || t === TileType.Rock ||
    t === TileType.IronOre || t === TileType.GoldOre || t === TileType.PineTree ||
    t === TileType.CactusTree || t === TileType.PalmTree || t === TileType.DeadTree ||
    t === TileType.CoalOre || t === TileType.CrystalOre || t === TileType.RubyOre ||
    t === TileType.SapphireOre || t === TileType.MountainRock || t === TileType.CaveWall ||
    t === TileType.FruitTree || t === TileType.FishingSpot || t === TileType.Ice ||
    t === TileType.WoodBlock || t === TileType.StoneBlock || t === TileType.Door ||
    t === TileType.CraftingTable || t === TileType.Furnace || t === TileType.Chest;
}

export function isSolid(tile: TileType): boolean { return isSolidType(tile); }

export function isMineable(tile: TileType): boolean {
  return (RESOURCE_TILE_HEALTH[tile] ?? 0) > 0;
}

export function isInteractable(tile: TileType): boolean {
  return [TileType.CraftingTable, TileType.Furnace, TileType.Chest, TileType.Campfire,
    TileType.CaveEntrance, TileType.NPCHouse, TileType.Ruins, TileType.TreasureCamp,
    TileType.FishingSpot, TileType.Farmland, TileType.MatureCrop].includes(tile);
}
