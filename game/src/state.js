// LUNAR PLOT — game state: beds, seeds, harvests, coins, nights, moths and
// the rules that move a night forward. Pure logic, no drawing, no DOM.

import { CROPS, CROP_LIST, cropSellPrice, nightlyGrowth } from './crops.js';
import {
  NIGHTS_PER_SEASON,
  SEASON_GOAL_COINS,
  phaseForNight,
  seasonForNight,
  featuredCropForSeason,
  seasonName,
} from './moon.js';
import { newCan, refillCan, pourCan, applyDew, drySoil } from './water.js';

export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;
export const START_COINS = 30;

export function newBed() {
  return { cropId: null, growth: 0, moisture: 40, moth: false };
}

export function newGameState() {
  const state = {
    night: 1,
    coins: START_COINS,
    goalCoins: SEASON_GOAL_COINS,
    earnedTotal: 0,
    harvestedTotal: 0,
    plantedTotal: 0,
    wateredTotal: 0,
    seeds: { moonpetal: 4, dewmint: 4, glowberry: 2, starroot: 1, nightmelon: 0 },
    harvest: { moonpetal: 0, dewmint: 0, glowberry: 0, starroot: 0, nightmelon: 0 },
    beds: Array.from({ length: BED_COUNT }, () => newBed()),
    can: newCan(),
    tool: 'can', // 'can' | 'harvest' | a crop id (seed selected)
    selectedSeed: 'moonpetal',
    message: 'Night 1 — plant by moonlight, water, and end the night.',
    log: [],
    started: false,
    won: false,
    over: false,
    mothsEaten: 0,
    mothsShooed: 0,
  };
  return state;
}

export function currentPhase(state) {
  return phaseForNight(state.night);
}

export function currentFeaturedCrop(state) {
  const season = Math.floor((state.night - 1) / NIGHTS_PER_SEASON) + 1;
  return featuredCropForSeason(season, CROP_LIST.map((c) => c.id));
}

export function seasonLabel(state) {
  const season = Math.floor((state.night - 1) / NIGHTS_PER_SEASON) + 1;
  return `${seasonName(season)} · Night ${seasonForNight(state.night)} of ${NIGHTS_PER_SEASON}`;
}

export function isRipe(bed) {
  if (!bed.cropId) return false;
  return bed.growth >= CROPS[bed.cropId].nightsToGrow;
}

export function growthStage(bed) {
  if (!bed.cropId) return 0;
  const crop = CROPS[bed.cropId];
  const frac = Math.min(1, bed.growth / crop.nightsToGrow);
  return Math.min(3, Math.floor(frac * 4));
}

function say(state, text) {
  state.message = text;
  state.log.unshift(`Night ${state.night}: ${text}`);
  if (state.log.length > 6) state.log.pop();
}

/** Plant the selected seed in an empty bed. Returns true on success. */
export function plantSeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.cropId) return false;
  const cropId = state.selectedSeed;
  if ((state.seeds[cropId] ?? 0) <= 0) {
    say(state, `No ${CROPS[cropId].name} seeds left — buy more at the seed stall.`);
    return false;
  }
  state.seeds[cropId] -= 1;
  bed.cropId = cropId;
  bed.growth = 0;
  bed.moth = false;
  state.plantedTotal += 1;
  say(state, `Planted ${CROPS[cropId].name}. It needs ${CROPS[cropId].nightsToGrow} watered nights.`);
  return true;
}

/** Water a bed with the can. Returns true when water flowed. */
export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return false;
  if (state.can.poursLeft <= 0) {
    say(state, 'The can is empty — click the well to refill it.');
    return false;
  }
  if (pourCan(state.can, bed)) {
    state.wateredTotal += 1;
    say(state, `Watered a bed (${bed.moisture}% damp). ${state.can.poursLeft} pours left.`);
    return true;
  }
  return false;
}

/** Harvest a ripe bed. Returns the coins earned, or 0. */
export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !isRipe(bed)) return 0;
  const crop = CROPS[bed.cropId];
  const price = cropSellPrice(bed.cropId, currentFeaturedCrop(state));
  state.coins += price;
  state.earnedTotal += price;
  state.harvestedTotal += 1;
  state.harvest[bed.cropId] += 1;
  if (crop.harvestSoak) bed.moisture = Math.min(100, bed.moisture + crop.harvestSoak);
  bed.cropId = null;
  bed.growth = 0;
  bed.moth = false;
  say(state, `Harvested ${crop.name} for ${price} mooncoins${price > crop.sellPrice ? ' (season bonus ×2!)' : ''}.`);
  if (state.earnedTotal >= state.goalCoins && !state.won) {
    state.won = true;
    say(state, `🌕 ${state.goalCoins} mooncoins! The night garden is yours — keep growing or start a new season.`);
  }
  return price;
}

/** Shoo a moth off a bed before it eats. Returns true when a moth was there. */
export function shooMoth(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.moth) return false;
  bed.moth = false;
  state.mothsShooed += 1;
  say(state, 'Shooed a moon moth away. The crop is safe — for now.');
  return true;
}

/** Buy one seed of a crop. Returns true on success. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return false;
  if (state.coins < crop.seedCost) {
    say(state, `A ${crop.name} seed costs ${crop.seedCost} — you have ${state.coins}.`);
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  say(state, `Bought a ${crop.name} seed for ${crop.seedCost} mooncoins.`);
  return true;
}

/** End the night: grow crops, dew the beds, dry the soil, invite moths. */
export function endNight(state) {
  const phase = currentPhase(state);
  // Moths left overnight eat one night of growth.
  for (const bed of state.beds) {
    if (bed.moth && bed.cropId) {
      bed.growth = Math.max(0, bed.growth - 1);
      state.mothsEaten += 1;
      bed.moth = false;
    }
  }
  // Grow what is watered.
  let grew = 0;
  let ripeNow = 0;
  for (const bed of state.beds) {
    if (!bed.cropId) continue;
    const before = bed.growth;
    bed.growth = Math.min(
      CROPS[bed.cropId].nightsToGrow,
      bed.growth + nightlyGrowth(bed.cropId, phase.id, bed.moisture),
    );
    if (bed.growth > before) grew += 1;
    if (isRipe(bed)) ripeNow += 1;
  }
  applyDew(state.beds, phase.dew);
  drySoil(state.beds, 8);
  refillCan(state.can);
  state.night += 1;
  const nextPhase = phaseForNight(state.night);
  // New moths arrive with the new night.
  let moths = 0;
  for (let i = 0; i < nextPhase.mothRisk; i++) {
    const grown = state.beds
      .map((b, idx) => ({ b, idx }))
      .filter(({ b }) => b.cropId && !isRipe(b) && !b.moth);
    if (grown.length === 0) break;
    const pick = grown[Math.floor(Math.random() * grown.length)];
    pick.b.moth = true;
    moths += 1;
  }
  const mothNote = moths > 0 ? ` ${moths} moon moth${moths > 1 ? 's have' : ' has'} landed — click to shoo!` : '';
  say(
    state,
    `Night ${state.night} — ${nextPhase.name}. ${grew} crop${grew === 1 ? '' : 's'} grew, ${ripeNow} ripe.${mothNote}`,
  );
  if (seasonForNight(state.night) === 1 && state.night > NIGHTS_PER_SEASON) {
    // Season rolled over: the featured crop changes.
    say(state, `${seasonName(Math.floor((state.night - 1) / NIGHTS_PER_SEASON) + 1)} begins — featured crop is now ${CROPS[currentFeaturedCrop(state)].name} (double price!).`);
  }
  return { grew, ripeNow, moths };
}

/** What a click on a bed does with the current tool. */
export function actOnBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return 'none';
  if (bed.moth) {
    shooMoth(state, bedIndex);
    return 'shoo';
  }
  if (isRipe(bed)) {
    harvestBed(state, bedIndex);
    return 'harvest';
  }
  if (state.tool === 'can') {
    return waterBed(state, bedIndex) ? 'water' : 'empty-can';
  }
  if (state.tool === 'seed') {
    return plantSeed(state, bedIndex) ? 'plant' : 'no-plant';
  }
  return 'none';
}

export { refillCan };
