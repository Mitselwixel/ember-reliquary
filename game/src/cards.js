// Ember Reliquary — card & relic definitions.
// Every name, glyph and effect here is original to this game: the cards are
// chimes, embers and bell-metal carried by a ringer descending a flooded
// clocktower. Effects are plain data; main.js interprets them, which keeps
// the rules engine small and lets upgrades be simple value overrides.
//
// Effect keys understood by the engine:
//   dmg     damage per hit (before Strength / Weak / Vulnerable)
//   hits    number of hits (default 1)
//   block   block gained
//   draw    cards drawn
//   energy  energy gained this turn
//   str     Strength gained (permanent for the combat)
//   weak    Weak applied to target(s)
//   vuln    Vulnerable applied to target(s)
//   burn    Burn applied to target(s) — ticks at the start of enemy turn
//   heal    HP healed
//   gold    gold gained immediately
//   thorns  Thorns gained for the combat
//   regen   Regen gained (heal at start of your turn)
//   maxEnergy  permanent +energy each turn (powers)
//   firstDraw  extra cards drawn on turn 1 (powers)
//   ember   "Ember" scaling: each Ember card played this combat adds damage
//   retain  hand is retained at end of turn while this power is active
//   exhaustSelf  this card exhausts when played
//   ethereal     exhausts if still in hand at end of turn

export const STARTER_DECK = [
  'peal-strike', 'peal-strike', 'peal-strike', 'peal-strike',
  'iron-chime', 'iron-chime', 'iron-chime', 'iron-chime',
  'ember-toss', 'steady-breath',
];

export const CARDS = {
  // ---------------------------------------------------------- starter set
  'peal-strike': {
    name: 'Peal Strike', cost: 1, type: 'attack', rarity: 'starter',
    target: 'enemy', glyph: '🔔', hue: 32,
    text: 'Deal 6 damage.',
    fx: { dmg: 6 },
    up: { text: 'Deal 9 damage.', fx: { dmg: 9 } },
  },
  'iron-chime': {
    name: 'Iron Chime', cost: 1, type: 'skill', rarity: 'starter',
    target: 'self', glyph: '🛡️', hue: 190,
    text: 'Gain 5 Block.',
    fx: { block: 5 },
    up: { text: 'Gain 8 Block.', fx: { block: 8 } },
  },
  'ember-toss': {
    name: 'Ember Toss', cost: 0, type: 'attack', rarity: 'starter',
    target: 'enemy', glyph: '✨', hue: 18,
    text: 'Deal 3 damage. Apply 1 Burn.',
    fx: { dmg: 3, burn: 1 },
    up: { text: 'Deal 4 damage. Apply 2 Burn.', fx: { dmg: 4, burn: 2 } },
  },
  'steady-breath': {
    name: 'Steady Breath', cost: 1, type: 'skill', rarity: 'starter',
    target: 'self', glyph: '🌬️', hue: 160,
    text: 'Gain 7 Block. Draw 1 card.',
    fx: { block: 7, draw: 1 },
    up: { text: 'Gain 10 Block. Draw 1 card.', fx: { block: 10, draw: 1 } },
  },

  // ---------------------------------------------------------- commons
  'clapper-jab': {
    name: 'Clapper Jab', cost: 0, type: 'attack', rarity: 'common',
    target: 'enemy', glyph: '👊', hue: 28,
    text: 'Deal 4 damage.',
    fx: { dmg: 4 },
    up: { text: 'Deal 6 damage.', fx: { dmg: 6 } },
  },
  'double-toll': {
    name: 'Double Toll', cost: 1, type: 'attack', rarity: 'common',
    target: 'enemy', glyph: '🎐', hue: 36,
    text: 'Deal 4 damage twice.',
    fx: { dmg: 4, hits: 2 },
    up: { text: 'Deal 5 damage twice.', fx: { dmg: 5, hits: 2 } },
  },
  'censer-swing': {
    name: 'Censer Swing', cost: 1, type: 'attack', rarity: 'common',
    target: 'all', glyph: '💨', hue: 14,
    text: 'Deal 5 damage to ALL enemies. Apply 1 Burn to ALL.',
    fx: { dmg: 5, burn: 1 },
    up: { text: 'Deal 7 damage to ALL enemies. Apply 1 Burn to ALL.', fx: { dmg: 7, burn: 1 } },
  },
  'muffled-bell': {
    name: 'Muffled Bell', cost: 1, type: 'skill', rarity: 'common',
    target: 'enemy', glyph: '🔕', hue: 210,
    text: 'Apply 2 Weak. Gain 4 Block.',
    fx: { weak: 2, block: 4 },
    up: { text: 'Apply 3 Weak. Gain 6 Block.', fx: { weak: 3, block: 6 } },
  },
  'cracked-note': {
    name: 'Cracked Note', cost: 1, type: 'attack', rarity: 'common',
    target: 'enemy', glyph: '🎵', hue: 265,
    text: 'Deal 7 damage. Apply 1 Vulnerable.',
    fx: { dmg: 7, vuln: 1 },
    up: { text: 'Deal 9 damage. Apply 2 Vulnerable.', fx: { dmg: 9, vuln: 2 } },
  },
  'rope-and-pulley': {
    name: 'Rope & Pulley', cost: 1, type: 'skill', rarity: 'common',
    target: 'self', glyph: '🪢', hue: 95,
    text: 'Draw 2 cards.',
    fx: { draw: 2 },
    up: { text: 'Draw 3 cards.', fx: { draw: 3 } },
  },
  'wax-seal': {
    name: 'Wax Seal', cost: 1, type: 'skill', rarity: 'common',
    target: 'self', glyph: '🕯️', hue: 45,
    text: 'Gain 9 Block.',
    fx: { block: 9 },
    up: { text: 'Gain 13 Block.', fx: { block: 13 } },
  },
  'spark-pocket': {
    name: 'Spark Pocket', cost: 0, type: 'skill', rarity: 'common',
    target: 'self', glyph: '⚡', hue: 52,
    text: 'Gain 1 Energy. Exhaust.',
    fx: { energy: 1, exhaustSelf: true },
    up: { text: 'Gain 2 Energy. Exhaust.', fx: { energy: 2, exhaustSelf: true } },
  },
  'ashen-step': {
    name: 'Ashen Step', cost: 1, type: 'skill', rarity: 'common',
    target: 'self', glyph: '👣', hue: 200,
    text: 'Gain 6 Block. Draw 1 card.',
    fx: { block: 6, draw: 1 },
    up: { text: 'Gain 9 Block. Draw 1 card.', fx: { block: 9, draw: 1 } },
  },
  'kindle': {
    name: 'Kindle', cost: 1, type: 'attack', rarity: 'common',
    target: 'enemy', glyph: '🔥', hue: 10,
    text: 'Deal 5 damage. Apply 3 Burn.',
    fx: { dmg: 5, burn: 3 },
    up: { text: 'Deal 7 damage. Apply 4 Burn.', fx: { dmg: 7, burn: 4 } },
  },
  'low-tide': {
    name: 'Low Tide', cost: 1, type: 'skill', rarity: 'common',
    target: 'all', glyph: '🌊', hue: 195,
    text: 'Apply 1 Weak and 1 Vulnerable to ALL enemies.',
    fx: { weak: 1, vuln: 1 },
    up: { text: 'Apply 2 Weak and 1 Vulnerable to ALL enemies.', fx: { weak: 2, vuln: 1 } },
  },
  'foundry-gloves': {
    name: 'Foundry Gloves', cost: 1, type: 'skill', rarity: 'common',
    target: 'self', glyph: '🧤', hue: 24,
    text: 'Gain 5 Block and 3 Thorns.',
    fx: { block: 5, thorns: 3 },
    up: { text: 'Gain 7 Block and 5 Thorns.', fx: { block: 7, thorns: 5 } },
  },
  'coin-in-the-font': {
    name: 'Coin in the Font', cost: 1, type: 'attack', rarity: 'common',
    target: 'enemy', glyph: '🪙', hue: 48,
    text: 'Deal 8 damage. Gain 6 gold.',
    fx: { dmg: 8, gold: 6 },
    up: { text: 'Deal 11 damage. Gain 9 gold.', fx: { dmg: 11, gold: 9 } },
  },

  // ---------------------------------------------------------- uncommons
  'grand-peal': {
    name: 'Grand Peal', cost: 2, type: 'attack', rarity: 'uncommon',
    target: 'enemy', glyph: '🔔', hue: 38,
    text: 'Deal 16 damage.',
    fx: { dmg: 16 },
    up: { text: 'Deal 21 damage.', fx: { dmg: 21 } },
  },
  'triple-chime': {
    name: 'Triple Chime', cost: 2, type: 'attack', rarity: 'uncommon',
    target: 'enemy', glyph: '🎶', hue: 280,
    text: 'Deal 5 damage 3 times.',
    fx: { dmg: 5, hits: 3 },
    up: { text: 'Deal 6 damage 3 times.', fx: { dmg: 6, hits: 3 } },
  },
  'bell-foundry': {
    name: 'Bell Foundry', cost: 1, type: 'power', rarity: 'uncommon',
    target: 'self', glyph: '🏭', hue: 20,
    text: 'Power: gain 2 Strength.',
    fx: { str: 2 },
    up: { text: 'Power: gain 3 Strength.', fx: { str: 3 } },
  },
  'second-wind': {
    name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon',
    target: 'self', glyph: '💨', hue: 150,
    text: 'Gain 1 Energy. Draw 2 cards. Exhaust.',
    fx: { energy: 1, draw: 2, exhaustSelf: true },
    up: { text: 'Gain 1 Energy. Draw 3 cards. Exhaust.', fx: { energy: 1, draw: 3, exhaustSelf: true } },
  },
  'drowned-choir': {
    name: 'Drowned Choir', cost: 2, type: 'attack', rarity: 'uncommon',
    target: 'all', glyph: '🎤', hue: 205,
    text: 'Deal 10 damage to ALL enemies.',
    fx: { dmg: 10 },
    up: { text: 'Deal 14 damage to ALL enemies.', fx: { dmg: 14 } },
  },
  'ember-heart': {
    name: 'Ember Heart', cost: 1, type: 'power', rarity: 'uncommon',
    target: 'self', glyph: '❤️‍🔥', hue: 6,
    text: 'Power: Regen 3 (heal 3 at start of your turn).',
    fx: { regen: 3 },
    up: { text: 'Power: Regen 4 (heal 4 at start of your turn).', fx: { regen: 4 } },
  },
  'tower-shield': {
    name: 'Tower Shield', cost: 2, type: 'skill', rarity: 'uncommon',
    target: 'self', glyph: '🏰', hue: 215,
    text: 'Gain 16 Block.',
    fx: { block: 16 },
    up: { text: 'Gain 21 Block.', fx: { block: 21 } },
  },
  'resonance': {
    name: 'Resonance', cost: 1, type: 'attack', rarity: 'uncommon',
    target: 'enemy', glyph: '〰️', hue: 300,
    text: 'Deal 6 damage, +3 for each Ember card played this combat.',
    fx: { dmg: 6, ember: 3 },
    up: { text: 'Deal 8 damage, +4 for each Ember card played this combat.', fx: { dmg: 8, ember: 4 } },
  },
  'glass-harmonica': {
    name: 'Glass Harmonica', cost: 1, type: 'skill', rarity: 'uncommon',
    target: 'enemy', glyph: '🥂', hue: 185,
    text: 'Apply 2 Vulnerable. Draw 1 card.',
    fx: { vuln: 2, draw: 1 },
    up: { text: 'Apply 3 Vulnerable. Draw 1 card.', fx: { vuln: 3, draw: 1 } },
  },
  'oil-and-rag': {
    name: 'Oil & Rag', cost: 0, type: 'skill', rarity: 'uncommon',
    target: 'enemy', glyph: '🛢️', hue: 30,
    text: 'Apply 4 Burn. Exhaust.',
    fx: { burn: 4, exhaustSelf: true },
    up: { text: 'Apply 6 Burn. Exhaust.', fx: { burn: 6, exhaustSelf: true } },
  },
  'patient-ringer': {
    name: 'Patient Ringer', cost: 2, type: 'power', rarity: 'uncommon',
    target: 'self', glyph: '🧘', hue: 170,
    text: 'Power: retain your hand at end of turn.',
    fx: { retain: true },
    up: { cost: 1, text: 'Power: retain your hand at end of turn.' },
  },
  'floodgate': {
    name: 'Floodgate', cost: 2, type: 'skill', rarity: 'uncommon',
    target: 'all', glyph: '🚪', hue: 198,
    text: 'Gain 10 Block. Apply 2 Weak to ALL enemies.',
    fx: { block: 10, weak: 2 },
    up: { text: 'Gain 13 Block. Apply 3 Weak to ALL enemies.', fx: { block: 13, weak: 3 } },
  },
  'smoke-veil': {
    name: 'Smoke Veil', cost: 0, type: 'skill', rarity: 'uncommon',
    target: 'self', glyph: '🌫️', hue: 220,
    text: 'Gain 4 Block. Ethereal.',
    fx: { block: 4, ethereal: true },
    up: { text: 'Gain 7 Block. Ethereal.', fx: { block: 7, ethereal: true } },
  },
  'hearth-mend': {
    name: 'Hearth Mend', cost: 1, type: 'skill', rarity: 'uncommon',
    target: 'self', glyph: '🩹', hue: 130,
    text: 'Heal 6 HP. Exhaust.',
    fx: { heal: 6, exhaustSelf: true },
    up: { text: 'Heal 9 HP. Exhaust.', fx: { heal: 9, exhaustSelf: true } },
  },

  // ---------------------------------------------------------- rares
  'cathedral-drop': {
    name: 'Cathedral Drop', cost: 3, type: 'attack', rarity: 'rare',
    target: 'enemy', glyph: '⛪', hue: 42,
    text: 'Deal 30 damage.',
    fx: { dmg: 30 },
    up: { text: 'Deal 38 damage.', fx: { dmg: 38 } },
  },
  'the-last-bell': {
    name: 'The Last Bell', cost: 3, type: 'attack', rarity: 'rare',
    target: 'all', glyph: '🌅', hue: 16,
    text: 'Deal 18 damage to ALL enemies. Apply 3 Burn to ALL.',
    fx: { dmg: 18, burn: 3 },
    up: { text: 'Deal 23 damage to ALL enemies. Apply 4 Burn to ALL.', fx: { dmg: 23, burn: 4 } },
  },
  'heart-of-the-tower': {
    name: 'Heart of the Tower', cost: 2, type: 'power', rarity: 'rare',
    target: 'self', glyph: '💛', hue: 46,
    text: 'Power: gain 1 Energy at the start of each turn.',
    fx: { maxEnergy: 1 },
    up: { cost: 1, text: 'Power: gain 1 Energy at the start of each turn.' },
  },
  'dawn-chorus': {
    name: 'Dawn Chorus', cost: 2, type: 'power', rarity: 'rare',
    target: 'self', glyph: '🐦', hue: 55,
    text: 'Power: draw 2 extra cards on your first turn; gain 1 Strength.',
    fx: { firstDraw: 2, str: 1 },
    up: { text: 'Power: draw 3 extra cards on your first turn; gain 1 Strength.', fx: { firstDraw: 3, str: 1 } },
  },
  'phoenix-psalm': {
    name: 'Phoenix Psalm', cost: 2, type: 'skill', rarity: 'rare',
    target: 'self', glyph: '🦅', hue: 8,
    text: 'Heal 12 HP. Gain 1 Energy. Exhaust.',
    fx: { heal: 12, energy: 1, exhaustSelf: true },
    up: { text: 'Heal 16 HP. Gain 1 Energy. Exhaust.', fx: { heal: 16, energy: 1, exhaustSelf: true } },
  },
  'sevenfold-toll': {
    name: 'Sevenfold Toll', cost: 2, type: 'attack', rarity: 'rare',
    target: 'enemy', glyph: '7️⃣', hue: 320,
    text: 'Deal 3 damage 7 times.',
    fx: { dmg: 3, hits: 7 },
    up: { text: 'Deal 4 damage 7 times.', fx: { dmg: 4, hits: 7 } },
  },
  'unbroken-circle': {
    name: 'Unbroken Circle', cost: 2, type: 'skill', rarity: 'rare',
    target: 'self', glyph: '⭕', hue: 175,
    text: 'Gain 12 Block. Draw 2 cards.',
    fx: { block: 12, draw: 2 },
    up: { text: 'Gain 16 Block. Draw 3 cards.', fx: { block: 16, draw: 3 } },
  },
  'reliquary-key': {
    name: 'Reliquary Key', cost: 1, type: 'skill', rarity: 'rare',
    target: 'self', glyph: '🗝️', hue: 50,
    text: 'Gain 2 Energy. Draw 1 card. Exhaust.',
    fx: { energy: 2, draw: 1, exhaustSelf: true },
    up: { text: 'Gain 2 Energy. Draw 2 cards. Exhaust.', fx: { energy: 2, draw: 2, exhaustSelf: true } },
  },
  'storm-of-cinders': {
    name: 'Storm of Cinders', cost: 2, type: 'attack', rarity: 'rare',
    target: 'all', glyph: '🌪️', hue: 12,
    text: 'Deal 8 damage to ALL enemies twice.',
    fx: { dmg: 8, hits: 2 },
    up: { text: 'Deal 10 damage to ALL enemies twice.', fx: { dmg: 10, hits: 2 } },
  },
  'saint-of-ashes': {
    name: 'Saint of Ashes', cost: 3, type: 'power', rarity: 'rare',
    target: 'self', glyph: '😇', hue: 60,
    text: 'Power: gain 3 Strength and Regen 2.',
    fx: { str: 3, regen: 2 },
    up: { text: 'Power: gain 4 Strength and Regen 3.', fx: { str: 4, regen: 3 } },
  },
};

// Cards whose play counts toward the "Ember" scaling counter.
export const EMBER_CARDS = new Set([
  'ember-toss', 'kindle', 'censer-swing', 'oil-and-rag',
  'resonance', 'the-last-bell', 'storm-of-cinders', 'ember-heart',
]);

export const RARITY_WEIGHTS = [
  ['common', 62],
  ['uncommon', 30],
  ['rare', 8],
];

export function rewardPool() {
  return Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
}

export function cardView(id, upgraded) {
  const base = CARDS[id];
  if (!base) return null;
  if (!upgraded || !base.up) return { id, upgraded: false, ...base };
  const merged = { id, upgraded: true, ...base, ...base.up };
  merged.fx = { ...base.fx, ...(base.up.fx || {}) };
  merged.name = base.name + '+';
  return merged;
}

// ------------------------------------------------------------------ relics
// Relic hooks are interpreted in main.js:
//   startBlock   block gained at combat start
//   startEnergy  extra energy on turn 1
//   startStr     Strength at combat start
//   maxHp        max HP gained on pickup (and healed)
//   goldMul      gold rewards multiplier
//   healAfter    heal after each combat victory
//   firstDraw    extra cards drawn on turn 1 of each combat
//   thorns       Thorns at combat start
//   burnAll      Burn applied to all enemies at combat start
//   shopDiscount shop price multiplier
//   restHealMul  rest-site heal multiplier
//   energyEvery  +1 energy every N turns
export const RELICS = {
  'brass-clapper': {
    name: 'Brass Clapper', glyph: '🔔', rarity: 'common',
    text: 'Start each combat with 6 Block.',
    fx: { startBlock: 6 },
  },
  'tallow-candle': {
    name: 'Tallow Candle', glyph: '🕯️', rarity: 'common',
    text: 'Start each combat with 1 extra Energy on turn 1.',
    fx: { startEnergy: 1 },
  },
  'pilgrim-sandals': {
    name: 'Pilgrim Sandals', glyph: '🩴', rarity: 'common',
    text: 'Draw 1 extra card on turn 1 of each combat.',
    fx: { firstDraw: 1 },
  },
  'soot-locket': {
    name: 'Soot Locket', glyph: '📿', rarity: 'common',
    text: 'Heal 3 HP after each combat.',
    fx: { healAfter: 3 },
  },
  'gilded-rope': {
    name: 'Gilded Rope', glyph: '🪢', rarity: 'uncommon',
    text: 'Gain 40% more gold from combats.',
    fx: { goldMul: 1.4 },
  },
  'iron-lung': {
    name: 'Iron Lung', glyph: '🫁', rarity: 'uncommon',
    text: 'Gain 12 Max HP.',
    fx: { maxHp: 12 },
  },
  'cinder-crown': {
    name: 'Cinder Crown', glyph: '👑', rarity: 'uncommon',
    text: 'Apply 3 Burn to ALL enemies at combat start.',
    fx: { burnAll: 3 },
  },
  'thorn-wreath': {
    name: 'Thorn Wreath', glyph: '🌿', rarity: 'uncommon',
    text: 'Start each combat with 4 Thorns.',
    fx: { thorns: 4 },
  },
  'merchants-seal': {
    name: "Merchant's Seal", glyph: '🧾', rarity: 'uncommon',
    text: 'Shop prices are 25% lower.',
    fx: { shopDiscount: 0.75 },
  },
  'bellmetal-heart': {
    name: 'Bellmetal Heart', glyph: '💛', rarity: 'rare',
    text: 'Start each combat with 2 Strength.',
    fx: { startStr: 2 },
  },
  'everburning-wick': {
    name: 'Everburning Wick', glyph: '🪔', rarity: 'rare',
    text: 'Gain 1 extra Energy every 3rd turn.',
    fx: { energyEvery: 3 },
  },
  'drowned-psalter': {
    name: 'Drowned Psalter', glyph: '📖', rarity: 'rare',
    text: 'Rest sites heal 50% more.',
    fx: { restHealMul: 1.5 },
  },
};
