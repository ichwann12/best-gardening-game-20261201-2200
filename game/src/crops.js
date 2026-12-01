// LUNAR PLOT — crop definitions: what grows in the night garden, how long it
// takes, what it pays, and which moonlight it loves. All names and art are
// original to this game.

export const CROPS = {
  moonpetal: {
    id: 'moonpetal',
    name: 'Moonpetal',
    plural: 'Moonpetals',
    seedCost: 4,
    sellPrice: 7,
    nightsToGrow: 2,
    // Growth multiplier by moon phase id (see moon.js).
    phaseBonus: { crescent: 2, quarter: 1, gibbous: 1, full: 1, new: 1 },
    blurb: 'Fast and fearless. Blooms under any moon.',
    petal: '#e8d5ff',
    stem: '#7ddb8a',
    fruit: '#c9a7ff',
  },
  dewmint: {
    id: 'dewmint',
    name: 'Dewmint',
    plural: 'Dewmint',
    seedCost: 3,
    sellPrice: 5,
    nightsToGrow: 2,
    phaseBonus: { crescent: 1, quarter: 1, gibbous: 1, full: 1, new: 2 },
    blurb: 'Sips the dew. Harvesting it soaks the bed.',
    petal: '#a7f3d0',
    stem: '#4ade80',
    fruit: '#6ee7b7',
    harvestSoak: 30,
  },
  glowberry: {
    id: 'glowberry',
    name: 'Glowberry',
    plural: 'Glowberries',
    seedCost: 7,
    sellPrice: 14,
    nightsToGrow: 3,
    phaseBonus: { crescent: 1, quarter: 1, gibbous: 2, full: 1, new: 1 },
    blurb: 'Berries that glow like fireflies. Loves a fat moon.',
    petal: '#fde68a',
    stem: '#86efac',
    fruit: '#fbbf24',
  },
  starroot: {
    id: 'starroot',
    name: 'Starroot',
    plural: 'Starroots',
    seedCost: 10,
    sellPrice: 24,
    nightsToGrow: 4,
    phaseBonus: { crescent: 1, quarter: 1, gibbous: 1, full: 2, new: 1 },
    blurb: 'Slow, deep and dear. A full moon doubles its pace.',
    petal: '#c4b5fd',
    stem: '#a78bfa',
    fruit: '#8b5cf6',
  },
  nightmelon: {
    id: 'nightmelon',
    name: 'Nightmelon',
    plural: 'Nightmelons',
    seedCost: 15,
    sellPrice: 40,
    nightsToGrow: 5,
    phaseBonus: { crescent: 1, quarter: 1, gibbous: 1, full: 2, new: 1 },
    blurb: 'The prize of the plot. Thirsty: it only grows in wet soil.',
    petal: '#fda4af',
    stem: '#34d399',
    fruit: '#fb7185',
    needsWetSoil: true,
  },
};

export const CROP_LIST = Object.values(CROPS);

/** How many visible growth stages a crop shows, including the ripe stage. */
export const GROWTH_STAGES = 4;

/** Coins earned for one harvested crop, before any season bonus. */
export function cropSellPrice(cropId, seasonFeaturedId) {
  const crop = CROPS[cropId];
  if (!crop) return 0;
  return cropId === seasonFeaturedId ? crop.sellPrice * 2 : crop.sellPrice;
}

/** Growth points a crop gains in one night under this moon phase. */
export function nightlyGrowth(cropId, phaseId, moisture) {
  const crop = CROPS[cropId];
  if (!crop) return 0;
  if (moisture < 25) return 0; // dry soil: nothing grows tonight
  if (crop.needsWetSoil && moisture < 50) return 0.25; // thirsty crop creeps along
  const bonus = crop.phaseBonus[phaseId] ?? 1;
  return bonus;
}
