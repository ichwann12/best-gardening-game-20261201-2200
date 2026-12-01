// LUNAR PLOT — screenshot presets and the headless self-test.
// ?shot=cover|planting|harvest stages a real game state (the same code path
// a player reaches by playing) so a screenshot shows the garden at its best.
// ?autotest=1 plays a scripted game — plant, water, advance nights, harvest —
// and writes the numbers into the page for the maker to read back.

import { CROPS } from './crops.js';
import { newGameState, plantSeed, waterBed, harvestBed, endNight, buySeed, isRipe } from './state.js';
import { refillCan } from './water.js';

/** Build a mid-game state: beds at every growth stage, can in hand. */
function coverState() {
  const s = newGameState();
  s.started = true;
  s.night = 6;
  s.coins = 74;
  s.earnedTotal = 58;
  s.seeds = { moonpetal: 6, dewmint: 5, glowberry: 3, starroot: 2, nightmelon: 1 };
  s.harvest = { moonpetal: 3, dewmint: 2, glowberry: 1, starroot: 0, nightmelon: 0 };
  s.harvestedTotal = 6;
  const plan = [
    ['moonpetal', 2], ['glowberry', 1.5], ['starroot', 2], ['nightmelon', 1],
    ['dewmint', 2], ['moonpetal', 1], ['glowberry', 3], ['starroot', 0.5],
    ['nightmelon', 4], ['dewmint', 0.5], ['moonpetal', 2], ['glowberry', 2],
  ];
  s.beds.forEach((bed, i) => {
    const [cropId, growth] = plan[i];
    bed.cropId = cropId;
    bed.growth = growth;
    bed.moisture = 45 + ((i * 13) % 50);
  });
  s.beds[2].moth = true; // one moth to shoo, for life
  s.tool = 'can';
  s.message = 'Night 6 — Gibbous Moon. Two beds ripe — click them to harvest!';
  return s;
}

/** Build an early-night state: first plantings going in. */
function plantingState() {
  const s = newGameState();
  s.started = true;
  s.night = 1;
  s.coins = 24;
  s.earnedTotal = 0;
  s.seeds = { moonpetal: 3, dewmint: 3, glowberry: 2, starroot: 1, nightmelon: 0 };
  const plan = [
    ['moonpetal', 0], ['dewmint', 0.5], ['glowberry', 0], null,
    ['moonpetal', 1], null, null, null,
    null, null, null, null,
  ];
  s.beds.forEach((bed, i) => {
    const p = plan[i];
    if (!p) return;
    bed.cropId = p[0];
    bed.growth = p[1];
    bed.moisture = 40 + ((i * 17) % 45);
  });
  s.beds[0].moisture = 90;
  s.tool = 'seed';
  s.selectedSeed = 'glowberry';
  s.message = 'Night 1 — plant by moonlight, water, and end the night.';
  return s;
}

/** Build a full-moon harvest state: ripe beds, full baskets, big coins. */
function harvestState() {
  const s = newGameState();
  s.started = true;
  s.night = 13;
  s.coins = 168;
  s.earnedTotal = 152;
  s.seeds = { moonpetal: 2, dewmint: 4, glowberry: 1, starroot: 1, nightmelon: 1 };
  s.harvest = { moonpetal: 5, dewmint: 4, glowberry: 3, starroot: 2, nightmelon: 1 };
  s.harvestedTotal = 15;
  const plan = [
    ['nightmelon', 5], ['starroot', 4], ['glowberry', 3], ['moonpetal', 2],
    ['starroot', 4], ['nightmelon', 3], ['moonpetal', 2], ['glowberry', 3],
    ['dewmint', 2], ['moonpetal', 2], ['starroot', 1], ['glowberry', 1],
  ];
  s.beds.forEach((bed, i) => {
    const [cropId, growth] = plan[i];
    bed.cropId = cropId;
    bed.growth = growth;
    bed.moisture = 55 + ((i * 11) % 40);
  });
  s.tool = 'can';
  s.message = 'Night 13 — Full Moon! Nightmelons ripe — harvest before the moths come.';
  return s;
}

export function shotState(name) {
  if (name === 'cover') return coverState();
  if (name === 'planting') return plantingState();
  if (name === 'harvest') return harvestState();
  return null;
}

/**
 * Scripted play-through used by the headless test (?autotest=1).
 * Plays honestly through the public state functions: buy seeds, plant every
 * bed, water, end nights, harvest what ripens, repeat. Returns the numbers.
 */
export function runAutotest() {
  const s = newGameState();
  s.started = true;
  const log = [];
  let nightsPlayed = 0;
  while (s.night <= 14 && !s.won) {
    // Plant something in every empty bed we can afford.
    for (let i = 0; i < s.beds.length; i++) {
      const bed = s.beds[i];
      if (bed.cropId) continue;
      // Cheapest seed we hold, else buy the cheapest affordable.
      const owned = Object.keys(CROPS).filter((id) => s.seeds[id] > 0);
      let pick = owned.sort((a, b) => CROPS[a].seedCost - CROPS[b].seedCost)[0];
      if (!pick) {
        const affordable = Object.values(CROPS)
          .filter((c) => c.seedCost <= s.coins)
          .sort((a, b) => a.seedCost - b.seedCost)[0];
        if (affordable && buySeed(s, affordable.id)) pick = affordable.id;
      }
      if (pick) {
        s.selectedSeed = pick;
        plantSeed(s, i);
      }
    }
    // Water every bed, refilling at the well as needed.
    for (let i = 0; i < s.beds.length; i++) {
      if (s.can.poursLeft <= 0) refillCan(s.can);
      waterBed(s, i);
    }
    // Harvest anything ripe before the night turns.
    for (let i = 0; i < s.beds.length; i++) {
      if (isRipe(s.beds[i])) harvestBed(s, i);
    }
    const res = endNight(s);
    nightsPlayed += 1;
    log.push(
      `night ${s.night - 1} -> ${s.night}: grew ${res.grew}, ripe ${res.ripeNow}, moths ${res.moths}, coins ${s.coins}`,
    );
    // Harvest the new night's ripe beds too (morning harvest).
    for (let i = 0; i < s.beds.length; i++) {
      if (isRipe(s.beds[i])) harvestBed(s, i);
    }
  }
  return {
    nightsPlayed,
    finalNight: s.night,
    coins: s.coins,
    earnedTotal: s.earnedTotal,
    harvestedTotal: s.harvestedTotal,
    plantedTotal: s.plantedTotal,
    wateredTotal: s.wateredTotal,
    mothsShooed: s.mothsShooed,
    mothsEaten: s.mothsEaten,
    won: s.won,
    goalCoins: s.goalCoins,
    harvest: s.harvest,
    log,
  };
}
