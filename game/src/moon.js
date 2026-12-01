// LUNAR PLOT — moon phases and the season calendar. The night garden runs on
// an 8-night moon cycle inside a 28-night season; the calendar on screen shows
// every night of the season with its moon, the current night, and the crop the
// season rewards at double price.

export const PHASES = [
  { id: 'new', name: 'New Moon', icon: '🌑', dew: 10, mothRisk: 0 },
  { id: 'crescent', name: 'Crescent Moon', icon: '🌒', dew: 15, mothRisk: 1 },
  { id: 'quarter', name: 'Quarter Moon', icon: '🌓', dew: 20, mothRisk: 1 },
  { id: 'gibbous', name: 'Gibbous Moon', icon: '🌔', dew: 25, mothRisk: 2 },
  { id: 'full', name: 'Full Moon', icon: '🌕', dew: 35, mothRisk: 2 },
  { id: 'gibbous', name: 'Gibbous Moon', icon: '🌖', dew: 25, mothRisk: 2 },
  { id: 'quarter', name: 'Quarter Moon', icon: '🌗', dew: 20, mothRisk: 1 },
  { id: 'crescent', name: 'Crescent Moon', icon: '🌘', dew: 15, mothRisk: 1 },
];

export const NIGHTS_PER_SEASON = 28;
export const SEASON_GOAL_COINS = 300;

/** Moon phase for a given night number (night 1 is the first night). */
export function phaseForNight(night) {
  return PHASES[(night - 1) % PHASES.length];
}

/** Season number (1-based) for a night number. */
export function seasonForNight(night) {
  return Math.floor((night - 1) / NIGHTS_PER_SEASON) + 1;
}

/** Night of the season (1..28) for a night number. */
export function nightOfSeason(night) {
  return ((night - 1) % NIGHTS_PER_SEASON) + 1;
}

/** The season's featured crop sells for double. It rotates each season. */
export function featuredCropForSeason(season, cropIds) {
  return cropIds[(season - 1) % cropIds.length];
}

/** Season names, one per season, cycling. */
const SEASON_NAMES = ['Season of Moths', 'Season of Dew', 'Season of Stars', 'Season of Tides'];

export function seasonName(season) {
  return SEASON_NAMES[(season - 1) % SEASON_NAMES.length];
}

/** Calendar rows for the on-screen strip: one cell per night of the season. */
export function seasonCalendar(night) {
  const season = seasonForNight(night);
  const firstNight = (season - 1) * NIGHTS_PER_SEASON + 1;
  const cells = [];
  for (let i = 0; i < NIGHTS_PER_SEASON; i++) {
    const n = firstNight + i;
    cells.push({
      night: n,
      phase: phaseForNight(n),
      isCurrent: n === night,
      isPast: n < night,
    });
  }
  return cells;
}
