// Ember Reliquary — enemy definitions with original inline-SVG silhouettes.
// Each enemy is a creature of the flooded clocktower: drowned bells, wax
// things, silt spirits. Moves are weighted patterns; intents are rolled at
// the end of the enemy turn so the player can always plan around them.
//
// Move kinds: attack (dmg, hits), defend (block), buff (str), debuff
// (weak/vuln applied to player), attackDebuff, attackBuff, summon (boss).

export const ENEMIES = {
  'silt-rat': {
    name: 'Silt Rat', hp: [16, 20], tier: 1,
    blurb: 'It nests in the bell ropes and gnaws whatever glitters.',
    moves: [
      { kind: 'attack', dmg: 5, weight: 3, label: 'Gnaw' },
      { kind: 'attack', dmg: 3, hits: 2, weight: 2, label: 'Scurry Bite' },
      { kind: 'defend', block: 6, weight: 1, label: 'Curl Up' },
    ],
    svg: `<svg viewBox="0 0 200 160" aria-hidden="true">
      <path d="M30 128 Q14 96 44 78 Q60 40 108 44 Q150 48 162 84 L186 96 L160 104 Q158 132 116 136 L52 136 Q36 136 30 128Z" fill="currentColor"/>
      <circle cx="150" cy="82" r="5" fill="#ffd9a0"/>
      <path d="M52 66 Q34 34 52 22 Q70 36 66 62Z" fill="currentColor" opacity=".75"/>
      <path d="M86 58 Q78 28 98 18 Q110 38 100 58Z" fill="currentColor" opacity=".75"/>
      <path d="M34 130 Q4 138 8 152 Q40 150 58 138Z" fill="currentColor" opacity=".6"/>
      <path d="M70 136 l-4 12 M128 136 l2 12" stroke="currentColor" stroke-width="7" stroke-linecap="round"/>
    </svg>`,
  },
  'wax-acolyte': {
    name: 'Wax Acolyte', hp: [22, 27], tier: 1,
    blurb: 'A candle that learned to walk, and to resent the dark.',
    moves: [
      { kind: 'attack', dmg: 7, weight: 3, label: 'Wax Spit' },
      { kind: 'buff', str: 2, weight: 1, label: 'Feed the Flame' },
      { kind: 'defend', block: 8, weight: 1, label: 'Harden' },
    ],
    svg: `<svg viewBox="0 0 200 160" aria-hidden="true">
      <path d="M74 150 L78 66 Q80 44 100 44 Q120 44 122 66 L126 150Z" fill="currentColor"/>
      <path d="M100 8 Q116 28 104 42 Q96 48 90 40 Q86 24 100 8Z" fill="#ffb347"/>
      <path d="M100 20 Q108 30 101 38 Q95 40 93 33 Q94 26 100 20Z" fill="#ffe6b0"/>
      <circle cx="90" cy="84" r="4.5" fill="#1b2430"/><circle cx="110" cy="84" r="4.5" fill="#1b2430"/>
      <path d="M90 104 Q100 98 110 104" stroke="#1b2430" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M78 92 Q58 104 52 124 M122 92 Q142 104 148 124" stroke="currentColor" stroke-width="10" fill="none" stroke-linecap="round"/>
      <path d="M84 150 q4-18 10-4 q6-20 12-2 q6-14 10 6Z" fill="currentColor" opacity=".65"/>
    </svg>`,
  },
  'drowned-bell': {
    name: 'Drowned Bell', hp: [30, 36], tier: 1,
    blurb: 'It tolls under black water. Something inside still rings it.',
    moves: [
      { kind: 'attack', dmg: 9, weight: 3, label: 'Muffled Toll' },
      { kind: 'debuff', weak: 1, weight: 2, label: 'Dampening Peal' },
      { kind: 'defend', block: 10, weight: 1, label: 'Sink' },
    ],
    svg: `<svg viewBox="0 0 200 160" aria-hidden="true">
      <path d="M100 18 a10 10 0 1 1 .1 0 M100 28 L100 40" stroke="currentColor" stroke-width="8" fill="none"/>
      <path d="M62 128 Q64 76 82 52 Q100 38 118 52 Q136 76 138 128 L148 142 L52 142Z" fill="currentColor"/>
      <circle cx="100" cy="150" r="9" fill="currentColor"/>
      <circle cx="86" cy="92" r="5" fill="#bfe9ff"/><circle cx="114" cy="92" r="5" fill="#bfe9ff"/>
      <path d="M66 118 Q100 106 134 118" stroke="#0e2a33" stroke-width="5" fill="none" opacity=".55"/>
      <path d="M74 60 Q66 92 68 122" stroke="#ffffff" stroke-width="5" fill="none" opacity=".28" stroke-linecap="round"/>
    </svg>`,
  },
  'rope-wraith': {
    name: 'Rope Wraith', hp: [26, 31], tier: 2,
    blurb: 'The old ringer, or the rope that remembers him.',
    moves: [
      { kind: 'attack', dmg: 6, hits: 2, weight: 3, label: 'Lash Twice' },
      { kind: 'attackDebuff', dmg: 8, vuln: 1, weight: 2, label: 'Snaring Knot' },
      { kind: 'buff', str: 2, weight: 1, label: 'Tighten' },
    ],
    svg: `<svg viewBox="0 0 200 160" aria-hidden="true">
      <path d="M100 14 Q138 14 140 58 Q141 92 122 108 L128 146 L110 124 L100 150 L90 124 L72 146 L78 108 Q59 92 60 58 Q62 14 100 14Z" fill="currentColor"/>
      <circle cx="86" cy="56" r="6" fill="#ffe6b0"/><circle cx="114" cy="56" r="6" fill="#ffe6b0"/>
      <path d="M86 84 Q100 76 114 84" stroke="#ffe6b0" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M62 44 Q100 30 138 44 M64 96 Q100 110 136 96" stroke="#0e2a33" stroke-width="5" fill="none" opacity=".45"/>
      <path d="M60 78 Q34 88 30 116 M140 78 Q166 88 170 116" stroke="currentColor" stroke-width="9" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
  'censer-knight': {
    name: 'Censer Knight', hp: [38, 45], tier: 2,
    blurb: 'Armour full of ash. The smoke does the fighting.',
    moves: [
      { kind: 'attack', dmg: 12, weight: 3, label: 'Censer Arc' },
      { kind: 'defend', block: 12, weight: 2, label: 'Raise Visor' },
      { kind: 'attackBuff', dmg: 8, str: 1, weight: 1, label: 'Stoke' },
    ],
    svg: `<svg viewBox="0 0 200 160" aria-hidden="true">
      <path d="M70 150 L74 84 Q74 60 100 58 Q126 60 126 84 L130 150Z" fill="currentColor"/>
      <path d="M78 58 Q78 24 100 22 Q122 24 122 58 L112 66 L88 66Z" fill="currentColor"/>
      <rect x="84" y="40" width="32" height="7" rx="3.5" fill="#ffd9a0"/>
      <path d="M100 22 L100 6" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
      <circle cx="100" cy="104" r="13" fill="none" stroke="#ffd9a0" stroke-width="5"/>
      <path d="M74 92 Q46 100 40 128 M126 92 Q152 84 162 60" stroke="currentColor" stroke-width="11" fill="none" stroke-linecap="round"/>
      <circle cx="166" cy="52" r="13" fill="currentColor"/>
      <path d="M158 40 q6-12 0-20 M172 42 q8-10 4-20" stroke="#cfd8dc" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/>
    </svg>`,
  },
  'glass-singer': {
    name: 'Glass Singer', hp: [30, 35], tier: 2,
    blurb: 'Her high notes crack more than glass.',
    moves: [
      { kind: 'attackDebuff', dmg: 9, weak: 1, weight: 2, label: 'Shatter Note' },
      { kind: 'attack', dmg: 4, hits: 3, weight: 2, label: 'Trill' },
      { kind: 'debuff', vuln: 2, weight: 1, label: 'Resonant Hum' },
    ],
    svg: `<svg viewBox="0 0 200 160" aria-hidden="true">
      <path d="M100 12 L126 62 L112 150 L88 150 L74 62Z" fill="currentColor"/>
      <path d="M100 12 L100 150 M74 62 L126 62 M84 104 L116 104" stroke="#dff6ff" stroke-width="3" opacity=".5"/>
      <circle cx="90" cy="44" r="4.5" fill="#eaf9ff"/><circle cx="110" cy="44" r="4.5" fill="#eaf9ff"/>
      <ellipse cx="100" cy="60" rx="6" ry="9" fill="#0e2a33"/>
      <path d="M76 84 Q48 76 38 52 M124 84 Q152 76 162 52" stroke="currentColor" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path d="M30 40 a16 16 0 0 1 12-14 M170 40 a16 16 0 0 0-12-14" stroke="#bfe9ff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>
    </svg>`,
  },
  'flood-priest': {
    name: 'Flood Priest', hp: [44, 52], tier: 3,
    blurb: 'He baptises the tower, floor by floor, whether it wants it or not.',
    moves: [
      { kind: 'attack', dmg: 14, weight: 3, label: 'Deluge' },
      { kind: 'debuff', weak: 2, weight: 1, label: 'Cold Sermon' },
      { kind: 'buff', str: 3, weight: 1, label: 'Rising Water' },
      { kind: 'defend', block: 14, weight: 1, label: 'Font Shield' },
    ],
    svg: `<svg viewBox="0 0 200 160" aria-hidden="true">
      <path d="M64 152 L76 70 Q80 44 100 42 Q120 44 124 70 L136 152Z" fill="currentColor"/>
      <path d="M82 44 Q84 14 100 8 Q116 14 118 44 L108 52 L92 52Z" fill="currentColor"/>
      <circle cx="91" cy="36" r="4" fill="#bfe9ff"/><circle cx="109" cy="36" r="4" fill="#bfe9ff"/>
      <path d="M76 96 Q100 84 124 96 M72 122 Q100 110 128 122" stroke="#bfe9ff" stroke-width="5" fill="none" opacity=".65"/>
      <path d="M124 84 L158 34" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>
      <path d="M158 20 q12 16 0 26 q-12-10 0-26Z" fill="#7fd4ff"/>
      <path d="M76 84 Q52 96 48 120" stroke="currentColor" stroke-width="10" fill="none" stroke-linecap="round"/>
    </svg>`,
  },
  'ember-golem': {
    name: 'Ember Golem', hp: [58, 68], tier: 3, elite: true,
    blurb: 'Bell-metal and furnace slag, still warm from the casting.',
    moves: [
      { kind: 'attack', dmg: 16, weight: 3, label: 'Slag Fist' },
      { kind: 'attack', dmg: 7, hits: 2, weight: 2, label: 'Twin Hammers' },
      { kind: 'buff', str: 2, weight: 1, label: 'Rekindle' },
    ],
    svg: `<svg viewBox="0 0 200 160" aria-hidden="true">
      <path d="M56 152 L60 84 Q62 56 100 54 Q138 56 140 84 L144 152Z" fill="currentColor"/>
      <path d="M78 54 Q80 26 100 24 Q120 26 122 54Z" fill="currentColor"/>
      <rect x="84" y="38" width="32" height="7" rx="3.5" fill="#ffb347"/>
      <path d="M70 96 L92 112 L84 132 M126 88 L108 108 L120 128 M100 70 L100 92" stroke="#ff8a3c" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M60 84 Q28 92 24 128 L46 134 Q50 108 62 102Z" fill="currentColor"/>
      <path d="M140 84 Q172 92 176 128 L154 134 Q150 108 138 102Z" fill="currentColor"/>
      <circle cx="100" cy="104" r="10" fill="#ffb347"/>
    </svg>`,
  },
  'choir-of-nine': {
    name: 'Choir of Nine', hp: [52, 60], tier: 3, elite: true,
    blurb: 'Nine drowned voices sharing one set of robes.',
    moves: [
      { kind: 'attack', dmg: 5, hits: 3, weight: 3, label: 'Ninefold Note' },
      { kind: 'debuff', vuln: 2, weight: 2, label: 'Discord' },
      { kind: 'defend', block: 16, weight: 1, label: 'Crescendo Wall' },
    ],
    svg: `<svg viewBox="0 0 200 160" aria-hidden="true">
      <path d="M46 152 L58 82 Q62 58 82 56 L118 56 Q138 58 142 82 L154 152Z" fill="currentColor"/>
      <g fill="currentColor">
        <circle cx="66" cy="44" r="13"/><circle cx="100" cy="32" r="15"/><circle cx="134" cy="44" r="13"/>
        <circle cx="82" cy="62" r="11"/><circle cx="118" cy="62" r="11"/>
      </g>
      <g fill="#ffe6b0">
        <circle cx="61" cy="42" r="2.6"/><circle cx="71" cy="42" r="2.6"/>
        <circle cx="94" cy="30" r="3"/><circle cx="106" cy="30" r="3"/>
        <circle cx="129" cy="42" r="2.6"/><circle cx="139" cy="42" r="2.6"/>
        <circle cx="78" cy="60" r="2.4"/><circle cx="86" cy="60" r="2.4"/>
        <circle cx="114" cy="60" r="2.4"/><circle cx="122" cy="60" r="2.4"/>
      </g>
      <path d="M58 112 Q100 98 142 112 M54 134 Q100 120 146 134" stroke="#0e2a33" stroke-width="5" fill="none" opacity=".5"/>
    </svg>`,
  },
  'the-sunken-bell': {
    name: 'The Sunken Bell', hp: [150, 150], tier: 4, boss: true,
    blurb: 'The first bell, the drowned heart of the tower. Ring it true, or join it.',
    moves: [
      { kind: 'attack', dmg: 18, weight: 3, label: 'Funeral Toll' },
      { kind: 'attack', dmg: 8, hits: 3, weight: 2, label: 'Triple Peal' },
      { kind: 'debuff', weak: 2, vuln: 1, weight: 1, label: 'Drowning Chorus' },
      { kind: 'buff', str: 2, weight: 1, label: 'Gather the Flood' },
      { kind: 'defend', block: 20, weight: 1, label: 'Submerge' },
    ],
    svg: `<svg viewBox="0 0 200 160" aria-hidden="true">
      <path d="M100 6 a9 9 0 1 1 .1 0 M100 15 L100 26" stroke="currentColor" stroke-width="7" fill="none"/>
      <path d="M44 130 Q48 66 74 40 Q100 24 126 40 Q152 66 156 130 L168 146 L32 146Z" fill="currentColor"/>
      <circle cx="100" cy="152" r="8" fill="currentColor"/>
      <circle cx="80" cy="84" r="7" fill="#ffb347"/><circle cx="120" cy="84" r="7" fill="#ffb347"/>
      <path d="M78 112 Q100 100 122 112" stroke="#ffb347" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M52 118 Q100 104 148 118 M60 52 Q100 38 140 52" stroke="#0e2a33" stroke-width="6" fill="none" opacity=".5"/>
      <path d="M66 44 Q56 84 58 124" stroke="#ffffff" stroke-width="6" fill="none" opacity=".25" stroke-linecap="round"/>
      <path d="M40 146 q10-10 20 0 q10 10 20 0 q10-10 20 0 q10 10 20 0 q10-10 20 0 q10 10 20 0" stroke="#7fd4ff" stroke-width="4" fill="none" opacity=".8"/>
    </svg>`,
  },
};

// Encounter tables by map row depth. Each entry is a list of enemy ids.
export const ENCOUNTERS = {
  early: [
    ['silt-rat'],
    ['wax-acolyte'],
    ['silt-rat', 'silt-rat'],
    ['drowned-bell'],
    ['wax-acolyte', 'silt-rat'],
  ],
  mid: [
    ['rope-wraith'],
    ['censer-knight'],
    ['glass-singer', 'silt-rat'],
    ['drowned-bell', 'wax-acolyte'],
    ['rope-wraith', 'glass-singer'],
    ['censer-knight', 'silt-rat'],
  ],
  late: [
    ['flood-priest'],
    ['censer-knight', 'glass-singer'],
    ['rope-wraith', 'rope-wraith'],
    ['flood-priest', 'wax-acolyte'],
    ['glass-singer', 'glass-singer'],
  ],
  elite: [
    ['ember-golem'],
    ['choir-of-nine'],
    ['ember-golem', 'silt-rat'],
  ],
  boss: [['the-sunken-bell']],
};

export const ENEMY_COLORS = {
  'silt-rat': '#8a7a63',
  'wax-acolyte': '#e8dcc0',
  'drowned-bell': '#5f7d8c',
  'rope-wraith': '#9a8fb5',
  'censer-knight': '#7d7468',
  'glass-singer': '#a8d8e8',
  'flood-priest': '#4a7d9b',
  'ember-golem': '#6e5a4e',
  'choir-of-nine': '#7a6a8c',
  'the-sunken-bell': '#46626e',
};

export function intentInfo(move, enemy) {
  // Returns {icon, text, cls} describing what the enemy will do, with
  // Strength and Weak already folded into attack numbers.
  const str = enemy.str || 0;
  const weakMul = enemy.weak > 0 ? 0.75 : 1;
  const dmg = move.dmg != null
    ? Math.max(0, Math.floor((move.dmg + str) * weakMul))
    : null;
  switch (move.kind) {
    case 'attack':
      return {
        icon: '⚔️', cls: 'intent-attack',
        text: move.hits > 1 ? `${dmg}×${move.hits}` : `${dmg}`,
        title: `${move.label}: attacks for ${dmg}${move.hits > 1 ? ` damage ${move.hits} times` : ' damage'}`,
      };
    case 'defend':
      return { icon: '🛡️', cls: 'intent-defend', text: `${move.block}`, title: `${move.label}: gains ${move.block} Block` };
    case 'buff':
      return { icon: '⬆️', cls: 'intent-buff', text: `+${move.str} STR`, title: `${move.label}: gains ${move.str} Strength` };
    case 'debuff': {
      const bits = [];
      if (move.weak) bits.push(`${move.weak} Weak`);
      if (move.vuln) bits.push(`${move.vuln} Vuln`);
      return { icon: '⬇️', cls: 'intent-debuff', text: bits.join(' '), title: `${move.label}: applies ${bits.join(' and ')} to you` };
    }
    case 'attackDebuff': {
      const bits = [];
      if (move.weak) bits.push(`${move.weak} Weak`);
      if (move.vuln) bits.push(`${move.vuln} Vuln`);
      return {
        icon: '⚔️', cls: 'intent-attack',
        text: `${dmg} + ${bits.join(' ')}`,
        title: `${move.label}: attacks for ${dmg} and applies ${bits.join(' and ')}`,
      };
    }
    case 'attackBuff':
      return {
        icon: '⚔️', cls: 'intent-attack',
        text: `${dmg} +STR`,
        title: `${move.label}: attacks for ${dmg} and gains ${move.str} Strength`,
      };
    default:
      return { icon: '❓', cls: '', text: '', title: move.label };
  }
}
