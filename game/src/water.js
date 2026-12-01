// LUNAR PLOT — the watering can, soil moisture and dew. Water carries between
// nights: a bed you soak tonight is still damp tomorrow, and the moon leaves
// dew on every bed when the night turns.

export const CAN_CAPACITY = 6; // pours before the can runs dry
export const WATER_PER_POUR = 40; // moisture points per pour (0..100)
export const DEW_BASE = 10; // dew is the phase's dew value (see moon.js)

/** A fresh watering can, full. */
export function newCan() {
  return { poursLeft: CAN_CAPACITY, capacity: CAN_CAPACITY };
}

/** Pour once on a bed. Returns true when water actually flowed. */
export function pourCan(can, bed) {
  if (can.poursLeft <= 0) return false;
  can.poursLeft -= 1;
  bed.moisture = Math.min(100, bed.moisture + WATER_PER_POUR);
  return true;
}

/** Refill the can at the well. Free, but it costs a click. */
export function refillCan(can) {
  can.poursLeft = can.capacity;
}

/** Overnight dew: every bed gains moisture from the moon's dew. */
export function applyDew(beds, dewAmount) {
  for (const bed of beds) {
    bed.moisture = Math.min(100, bed.moisture + dewAmount);
  }
}

/** Soil dries a little each night; wet beds stay workable longer. */
export function drySoil(beds, amount = 8) {
  for (const bed of beds) {
    bed.moisture = Math.max(0, bed.moisture - amount);
  }
}

/** Words for a bed's dampness, for tooltips and the HUD. */
export function moistureLabel(moisture) {
  if (moisture >= 75) return 'soaked';
  if (moisture >= 50) return 'damp';
  if (moisture >= 25) return 'dry-ish';
  return 'parched';
}
