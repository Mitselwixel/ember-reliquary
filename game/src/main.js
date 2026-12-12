// Ember Reliquary — game engine & UI.
// A complete roguelike deckbuilder run: title -> branching map -> rooms
// (battle / elite / rest / shop / event / treasure / boss) -> run summary.
// Deterministic per seed (mulberry32). Screenshot scenes via ?shot=.

import { CARDS, STARTER_DECK, EMBER_CARDS, RARITY_WEIGHTS, RELICS, rewardPool, cardView } from './cards.js';
import { ENEMIES, ENCOUNTERS, ENEMY_COLORS, intentInfo } from './enemies.js';
import { sfx, setMuted, isMuted } from './audio.js';

// ------------------------------------------------------------------- utils
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

// ------------------------------------------------------------------- state
let run = null;    // persistent run state
let combat = null; // active combat state, or null
let uidCounter = 1;
const nextUid = () => uidCounter++;

function newRun(seed) {
  const rng = mulberry32(seed);
  run = {
    seed,
    rng,
    hp: 75,
    maxHp: 75,
    gold: 99,
    deck: STARTER_DECK.map((id) => ({ id, up: false, uid: nextUid() })),
    relics: [],
    map: generateMap(rng),
    pos: null,          // current node id
    visited: new Set(),
    floor: 0,
    removeCost: 75,
    startedAt: Date.now(),
    stats: { kills: 0, cardsPlayed: 0, goldEarned: 0, combats: 0, elites: 0 },
    over: false,
  };
  combat = null;
  return run;
}

const ri = (lo, hi) => lo + Math.floor(run.rng() * (hi - lo + 1)); // inclusive
function pick(arr) { return arr[Math.floor(run.rng() * arr.length)]; }
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(run.rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function weighted(pairs, rng = run.rng) {
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  let roll = rng() * total;
  for (const [value, w] of pairs) {
    roll -= w;
    if (roll <= 0) return value;
  }
  return pairs[pairs.length - 1][0];
}
const hasRelic = (id) => run.relics.includes(id);
function relicFx(key, fallback = 0) {
  let total = fallback;
  for (const id of run.relics) {
    const v = RELICS[id].fx[key];
    if (v != null) total = key.endsWith('Mul') || key === 'shopDiscount' ? total * v : total + v;
  }
  return total;
}

// ------------------------------------------------------------------- map
const MAP_ROWS = 12; // rows 0..11, then boss row 12
const NODE_ICONS = {
  battle: '⚔️', elite: '💀', rest: '🔥', shop: '🛒',
  event: '❓', treasure: '💎', boss: '🔔',
};

function nodeTypeFor(row, rng) {
  if (row === 0) return 'battle';
  if (row === 5) return weighted([['treasure', 3], ['battle', 4], ['event', 2]], rng);
  if (row === 10) return weighted([['rest', 4], ['shop', 2], ['battle', 2]], rng);
  if (row === 11) return weighted([['rest', 3], ['elite', 2], ['battle', 3]], rng);
  const pairs = [['battle', 46], ['event', 16], ['rest', 12], ['shop', 10], ['treasure', 5]];
  if (row >= 3) pairs.push(['elite', 11]);
  return weighted(pairs, rng);
}

function generateMap(rng) {
  const nodes = [];
  const rows = [];
  for (let row = 0; row < MAP_ROWS; row++) {
    const count = row === 0 ? 3 : 3 + (rng() < 0.45 ? 1 : 0);
    const rowNodes = [];
    for (let col = 0; col < count; col++) {
      const node = {
        id: `n${row}-${col}`,
        row, col,
        type: nodeTypeFor(row, rng),
        x: count === 1 ? 0.5 : 0.14 + (0.72 * col) / (count - 1) + (rng() - 0.5) * 0.05,
        next: [],
      };
      // Avoid three rests/shops in a row feeling dead: reroll duplicates.
      if (col > 0 && (node.type === 'rest' || node.type === 'shop') && rowNodes[col - 1].type === node.type) {
        node.type = 'battle';
      }
      rowNodes.push(node);
      nodes.push(node);
    }
    rows.push(rowNodes);
  }
  const boss = { id: 'boss', row: MAP_ROWS, col: 0, type: 'boss', x: 0.5, next: [] };
  nodes.push(boss);
  rows.push([boss]);

  for (let row = 0; row < MAP_ROWS; row++) {
    const cur = rows[row];
    const nxt = rows[row + 1];
    for (const node of cur) {
      const sorted = [...nxt].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng() < 0.55 && Math.abs(sorted[1].x - node.x) < 0.34) {
        node.next.push(sorted[1].id);
      }
    }
    // Guarantee every node above is reachable from somewhere.
    for (const target of nxt) {
      if (!cur.some((n) => n.next.includes(target.id))) {
        const nearest = [...cur].sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return { nodes, rows, byId: Object.fromEntries(nodes.map((n) => [n.id, n])) };
}

function availableNodes() {
  if (!run.pos) return run.map.rows[0].map((n) => n.id);
  return run.map.byId[run.pos].next.filter((id) => !run.visited.has(id));
}

// ------------------------------------------------------------------- screens
function showScreen(name) {
  for (const id of ['title', 'map', 'combat', 'room']) {
    $(`#screen-${id}`).classList.toggle('hidden', id !== name);
  }
}

function renderTopbar() {
  const stats = $('#run-stats');
  if (!run) {
    stats.innerHTML = '';
    $('#relic-bar').innerHTML = '';
    $('#deck-count').textContent = '10';
    return;
  }
  const hpCls = run.hp <= run.maxHp * 0.3 ? ' class="hp-low"' : '';
  stats.innerHTML =
    `<span>❤️ <b${hpCls}>${run.hp}/${run.maxHp}</b></span>` +
    `<span>🪙 <b>${run.gold}</b></span>` +
    `<span>🗼 Floor <b>${run.floor}</b></span>` +
    `<span>🎲 Seed <b>${run.seed}</b></span>`;
  $('#deck-count').textContent = run.deck.length;
  $('#relic-bar').innerHTML = run.relics
    .map((id) => `<span class="relic-chip" title="${RELICS[id].name} — ${RELICS[id].text}">${RELICS[id].glyph}</span>`)
    .join('');
}

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

// ------------------------------------------------------------------- cards UI
function cardHTML(inst, { keyHint = null, extraCls = '', extraStyle = '' } = {}) {
  const c = cardView(inst.id, inst.up);
  const tags = [];
  if (c.fx.exhaustSelf) tags.push('Exhaust');
  if (c.fx.ethereal) tags.push('Ethereal');
  if (EMBER_CARDS.has(inst.id)) tags.push('Ember');
  const text = c.text.replace(/(\d+)/g, '<b>$1</b>');
  return `<div class="card rarity-${c.rarity} ${extraCls}" style="--hue:${c.hue};${extraStyle}" data-uid="${inst.uid}" role="option" aria-label="${c.name}, cost ${c.cost}. ${c.text}">
    <span class="card-cost">${c.cost}</span>
    ${keyHint != null ? `<span class="card-key">${keyHint}</span>` : ''}
    <div class="card-name">${c.name}</div>
    <div class="card-art">${c.glyph}</div>
    <div class="card-type">${c.type} · ${c.rarity}</div>
    <div class="card-text">${text}</div>
    ${tags.length ? `<div class="card-tags">${tags.join(' · ')}</div>` : ''}
  </div>`;
}

function openModal(title, bodyHTML) {
  $('#modal-title').textContent = title;
  $('#modal-body').innerHTML = bodyHTML;
  $('#modal-backdrop').classList.remove('hidden');
}
function closeModal() {
  $('#modal-backdrop').classList.add('hidden');
}

function viewCards(title, cards, note = '') {
  const sorted = [...cards].sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  openModal(title,
    (note ? `<p class="modal-note">${note}</p>` : '') +
    (sorted.length
      ? `<div class="deck-grid">${sorted.map((c) => cardHTML(c)).join('')}</div>`
      : '<p class="modal-note">Empty.</p>'));
}

function pickCardFromDeck(title, note, filter, onPick) {
  const candidates = run.deck.filter(filter);
  openModal(title,
    `<p class="modal-note">${note}</p><div class="deck-grid">` +
    candidates.map((c) => cardHTML(c, { extraCls: 'pickable' })).join('') +
    '</div>');
  $$('#modal-body .card').forEach((el) => {
    el.addEventListener('click', () => {
      const inst = run.deck.find((c) => c.uid === Number(el.dataset.uid));
      closeModal();
      if (inst) onPick(inst);
    });
  });
}

// ------------------------------------------------------------------- rewards helpers
function rollCardRewards(count = 3) {
  const pool = rewardPool();
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 80) {
    const rarity = weighted(RARITY_WEIGHTS);
    const options = pool.filter((id) => CARDS[id].rarity === rarity && !chosen.includes(id));
    if (options.length) chosen.push(pick(options));
  }
  while (chosen.length < count) {
    const id = pick(pool);
    if (!chosen.includes(id)) chosen.push(id);
  }
  return chosen.map((id) => ({ id, up: false, uid: nextUid() }));
}

function rollRelic() {
  const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  if (!unowned.length) return null;
  const rarity = weighted([['common', 50], ['uncommon', 35], ['rare', 15]]);
  const options = unowned.filter((id) => RELICS[id].rarity === rarity);
  return pick(options.length ? options : unowned);
}

function gainRelic(id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  const maxHp = RELICS[id].fx.maxHp;
  if (maxHp) {
    run.maxHp += maxHp;
    run.hp += maxHp;
  }
  renderTopbar();
}

function gainGold(amount) {
  run.gold += amount;
  run.stats.goldEarned += Math.max(0, amount);
  renderTopbar();
}

function heal(amount) {
  run.hp = clamp(run.hp + amount, 0, run.maxHp);
  renderTopbar();
}

// ------------------------------------------------------------------- map UI
const ROW_GAP = 96;
function renderMap() {
  showScreen('map');
  renderTopbar();
  const board = $('#map-board');
  const totalRows = MAP_ROWS + 1;
  const height = totalRows * ROW_GAP + 60;
  board.style.height = `${height}px`;
  const width = board.clientWidth || 880;
  const posOf = (node) => ({
    x: node.x * width,
    y: (totalRows - 1 - node.row) * ROW_GAP + 52,
  });
  const avail = new Set(availableNodes());
  let lines = '';
  for (const node of run.map.nodes) {
    const a = posOf(node);
    for (const nextId of node.next) {
      const b = posOf(run.map.byId[nextId]);
      const walked = run.visited.has(node.id) && run.visited.has(nextId);
      const open = node.id === run.pos && avail.has(nextId);
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${walked ? 'walked' : open ? 'open' : ''}"/>`;
    }
  }
  const edges = $('#map-edges');
  edges.setAttribute('viewBox', `0 0 ${width} ${height}`);
  edges.innerHTML = lines;

  const labels = {
    battle: 'Battle', elite: 'Elite', rest: 'Rest', shop: 'Shop',
    event: 'Event', treasure: 'Treasure', boss: 'The Sunken Bell',
  };
  $('#map-nodes').innerHTML =
    run.map.rows.map((rowNodes, row) =>
      `<span class="map-row-label" style="top:${posOf(rowNodes[0]).y}px">${row === MAP_ROWS ? 'Boss' : `Floor ${row + 1}`}</span>`).join('') +
    run.map.nodes.map((node) => {
      const p = posOf(node);
      const cls = [
        'map-node',
        node.type === 'boss' ? 'boss' : '',
        run.visited.has(node.id) ? 'visited' : '',
        node.id === run.pos ? 'current' : '',
        avail.has(node.id) ? 'available' : '',
        !run.visited.has(node.id) && !avail.has(node.id) ? 'locked' : '',
      ].join(' ');
      return `<button type="button" class="${cls}" data-node="${node.id}"
        style="left:${p.x}px;top:${p.y}px" title="${labels[node.type]}"
        ${avail.has(node.id) ? '' : 'disabled'}>${NODE_ICONS[node.type]}<small>${labels[node.type]}</small></button>`;
    }).join('');

  $$('#map-nodes .map-node.available').forEach((el) => {
    el.addEventListener('click', () => enterNode(el.dataset.node));
  });

  $('#map-title').textContent = run.pos ? 'The Descent' : 'The Flooded Clocktower';
  $('#map-sub').textContent = run.pos
    ? 'Choose your next room. The water is rising behind you.'
    : 'Choose where to begin the descent.';
  // Scroll so the current / available row is in view (boss is at the top).
  const focusRow = run.pos ? run.map.byId[run.pos].row : 0;
  const scroller = $('#map-scroll');
  requestAnimationFrame(() => {
    scroller.scrollTop = Math.max(0, (totalRows - 1 - focusRow) * ROW_GAP - scroller.clientHeight * 0.55);
  });
}

function enterNode(nodeId) {
  const node = run.map.byId[nodeId];
  if (!node || run.over) return;
  sfx.unlock();
  sfx.ui();
  run.pos = nodeId;
  run.visited.add(nodeId);
  run.floor = node.row + 1;
  renderTopbar();
  switch (node.type) {
    case 'battle': startCombat('battle', node.row); break;
    case 'elite': startCombat('elite', node.row); break;
    case 'boss': startCombat('boss', node.row); break;
    case 'rest': renderRest(); break;
    case 'shop': renderShop(); break;
    case 'event': renderEvent(); break;
    case 'treasure': renderTreasure(); break;
    default: renderMap();
  }
}

// ------------------------------------------------------------------- combat setup
function encounterFor(kind, row) {
  if (kind === 'boss') return [...ENCOUNTERS.boss[0]];
  if (kind === 'elite') return [...pick(ENCOUNTERS.elite)];
  const table = row <= 3 ? ENCOUNTERS.early : row <= 7 ? ENCOUNTERS.mid : ENCOUNTERS.late;
  return [...pick(table)];
}

function makeEnemy(id, row) {
  const def = ENEMIES[id];
  const scale = def.boss ? 1 : 1 + Math.max(0, row - 4) * 0.045;
  const hp = Math.round(ri(def.hp[0], def.hp[1]) * scale);
  return {
    uid: nextUid(), id, name: def.name, blurb: def.blurb,
    hp, maxHp: hp, block: 0, str: 0, weak: 0, vuln: 0, burn: 0,
    move: null, lastMove: null,
  };
}

function rollIntent(enemy) {
  const def = ENEMIES[enemy.id];
  let move = weighted(def.moves.map((m) => [m, m.weight]));
  // Don't buff three turns running; it makes fights feel stalled.
  if (move.kind === 'buff' && enemy.lastMove?.kind === 'buff') {
    move = def.moves.find((m) => m.kind === 'attack') || move;
  }
  enemy.move = move;
}

function startCombat(kind, row, forcedEnemies = null) {
  const enemyIds = forcedEnemies || encounterFor(kind, row);
  combat = {
    kind,
    row,
    enemies: enemyIds.map((id) => makeEnemy(id, row)),
    draw: shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [],
    discard: [],
    exhaust: [],
    energy: 3,
    baseEnergy: 3,
    bonusEnergy: 0,       // from powers (Heart of the Tower)
    turn: 1,
    playerBlock: 0,
    str: 0,
    weak: 0,
    vuln: 0,
    thorns: 0,
    regen: 0,
    retain: false,
    emberCount: 0,
    selectedUid: null,
    busy: false,
    over: false,
    log: [],
  };
  run.stats.combats++;
  if (kind === 'elite') run.stats.elites++;

  // Relic combat-start hooks.
  combat.playerBlock += relicFx('startBlock');
  combat.str += relicFx('startStr');
  combat.thorns += relicFx('thorns');
  combat.energy += relicFx('startEnergy');
  const burnAll = relicFx('burnAll');
  if (burnAll) combat.enemies.forEach((e) => { e.burn += burnAll; });

  for (const enemy of combat.enemies) rollIntent(enemy);
  drawCards(5 + relicFx('firstDraw'));
  log(kind === 'boss'
    ? '🔔 The Sunken Bell turns toward you.'
    : `${combat.enemies.map((e) => e.name).join(' and ')} ${combat.enemies.length > 1 ? 'block' : 'blocks'} the stair.`);
  showScreen('combat');
  renderCombat();
  banner(kind === 'boss' ? '🔔 The Sunken Bell' : 'Your Turn');
}

function log(msg, cls = '') {
  if (!combat) return;
  combat.log.push({ msg, cls });
  if (combat.log.length > 8) combat.log.shift();
}

function banner(text) {
  const el = $('#turn-banner');
  el.textContent = text;
  el.classList.remove('hidden');
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  setTimeout(() => el.classList.add('hidden'), 1180);
}

function drawCards(n) {
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (combat.hand.length >= 10) break;
    if (!combat.draw.length) {
      if (!combat.discard.length) break;
      combat.draw = shuffle(combat.discard);
      combat.discard = [];
      log('Discard pile shuffled into the draw pile.');
    }
    combat.hand.push(combat.draw.pop());
    drawn++;
  }
  if (drawn) sfx.draw();
  return drawn;
}

// ------------------------------------------------------------------- combat math
function playerDamage(base) {
  let dmg = base + combat.str;
  if (combat.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

function damageEnemy(enemy, raw, { ignoreVuln = false } = {}) {
  if (enemy.hp <= 0) return 0;
  let dmg = raw;
  if (!ignoreVuln && enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp = Math.max(0, enemy.hp - dealt);
  return { dealt, blocked, killed: enemy.hp <= 0 };
}

function damagePlayer(raw) {
  let dmg = raw;
  if (combat.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.playerBlock, dmg);
  combat.playerBlock -= blocked;
  const dealt = dmg - blocked;
  run.hp = Math.max(0, run.hp - dealt);
  renderTopbar();
  return { dealt, blocked };
}

const aliveEnemies = () => combat.enemies.filter((e) => e.hp > 0);

function floatNum(anchorEl, text, cls = '') {
  if (!anchorEl) return;
  const layer = $('#fx-layer');
  const layerRect = layer.getBoundingClientRect();
  const rect = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `float-num ${cls}`;
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2 - layerRect.left + (Math.random() - 0.5) * 36}px`;
  el.style.top = `${rect.top + rect.height * 0.32 - layerRect.top}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1050);
}
const enemyEl = (uid) => document.querySelector(`.enemy[data-uid="${uid}"] .enemy-art`);
const playerEl = () => $('.player-figure');

function flashHit(el) {
  if (!el) return;
  const target = el.closest('.enemy') || el;
  target.classList.remove('hit');
  void target.offsetWidth;
  target.classList.add('hit');
  setTimeout(() => target.classList.remove('hit'), 340);
}

// ------------------------------------------------------------------- playing cards
function trySelectCard(uid) {
  if (!combat || combat.busy || combat.over) return;
  const inst = combat.hand.find((c) => c.uid === uid);
  if (!inst) return;
  const card = cardView(inst.id, inst.up);
  if (card.cost > combat.energy) {
    sfx.error();
    toast(`Not enough energy for ${card.name} (costs ${card.cost}).`);
    return;
  }
  sfx.unlock();
  if (card.target === 'enemy') {
    combat.selectedUid = combat.selectedUid === uid ? null : uid;
    renderCombat();
    if (combat.selectedUid) toast(`${card.name}: choose a target.`);
  } else {
    playCard(inst, null);
  }
}

function playCard(inst, targetEnemy) {
  const card = cardView(inst.id, inst.up);
  const fx = card.fx;
  combat.energy -= card.cost;
  combat.hand = combat.hand.filter((c) => c.uid !== inst.uid);
  combat.selectedUid = null;
  run.stats.cardsPlayed++;
  if (EMBER_CARDS.has(inst.id)) combat.emberCount++;
  sfx.cardPlay(card.type);
  log(`You play <span class="log-strong">${card.name}</span>.`);

  const targets = card.target === 'all'
    ? aliveEnemies()
    : card.target === 'enemy' && targetEnemy
      ? [targetEnemy]
      : [];

  // Damage (possibly multi-hit, possibly Ember-scaled).
  if (fx.dmg != null && targets.length) {
    const perHit = playerDamage(fx.dmg) + (fx.ember ? fx.ember * (combat.emberCount - (EMBER_CARDS.has(inst.id) ? 1 : 0)) : 0);
    const hits = fx.hits || 1;
    for (const enemy of targets) {
      let total = 0;
      let totalBlocked = 0;
      for (let h = 0; h < hits && enemy.hp > 0; h++) {
        const res = damageEnemy(enemy, perHit);
        total += res.dealt;
        totalBlocked += res.blocked;
      }
      renderCombat();
      const el = enemyEl(enemy.uid);
      flashHit(el);
      if (total > 0) floatNum(el, `-${total}`, total >= 18 ? 'hurt' : '');
      if (totalBlocked > 0) floatNum(el, `🛡️${totalBlocked}`, 'block');
      if (enemy.hp <= 0) onEnemyKilled(enemy);
      sfx.hit(total >= 16);
    }
    if (perHit >= 16) shakeScreen();
  }

  // Status applied to targets.
  for (const enemy of targets) {
    if (enemy.hp <= 0) continue;
    if (fx.weak) { enemy.weak += fx.weak; log(`${enemy.name} is Weakened (${enemy.weak}).`); }
    if (fx.vuln) { enemy.vuln += fx.vuln; log(`${enemy.name} is Vulnerable (${enemy.vuln}).`); }
    if (fx.burn) {
      enemy.burn += fx.burn;
      floatNum(enemyEl(enemy.uid), `🔥${fx.burn}`, 'burn');
      sfx.burn();
    }
  }

  // Self effects.
  if (fx.block) {
    combat.playerBlock += fx.block;
    floatNum(playerEl(), `🛡️+${fx.block}`, 'block');
    sfx.block();
  }
  if (fx.str) { combat.str += fx.str; log(`Strength +${fx.str} (now ${combat.str}).`, 'log-good'); }
  if (fx.thorns) { combat.thorns += fx.thorns; log(`Thorns +${fx.thorns}.`, 'log-good'); }
  if (fx.regen) { combat.regen += fx.regen; log(`Regen +${fx.regen}.`, 'log-good'); }
  if (fx.retain) { combat.retain = true; log('You will retain your hand.', 'log-good'); }
  if (fx.maxEnergy) {
    combat.bonusEnergy += fx.maxEnergy;
    combat.energy += fx.maxEnergy;
    log('Energy per turn +1.', 'log-good');
  }
  if (fx.firstDraw && combat.turn === 1) drawCards(fx.firstDraw);
  if (fx.energy) combat.energy += fx.energy;
  if (fx.heal) {
    heal(fx.heal);
    floatNum(playerEl(), `+${fx.heal} ❤️`, 'heal');
    sfx.heal();
  }
  if (fx.gold) {
    gainGold(fx.gold);
    floatNum(playerEl(), `+${fx.gold} 🪙`, 'gold');
    sfx.coin();
  }
  if (fx.draw) drawCards(fx.draw);

  // Where does the card go?
  if (card.type === 'power' || fx.exhaustSelf) combat.exhaust.push(inst);
  else combat.discard.push(inst);

  renderCombat();
  checkCombatEnd();
}

function onEnemyKilled(enemy) {
  run.stats.kills++;
  log(`<span class="log-strong">${enemy.name}</span> is silenced.`, 'log-good');
  sfx.death();
}

function shakeScreen() {
  const screen = $('#screen-combat');
  screen.classList.remove('shake');
  void screen.offsetWidth;
  screen.classList.add('shake');
  setTimeout(() => screen.classList.remove('shake'), 360);
}

function checkCombatEnd() {
  if (!combat || combat.over) return false;
  if (run.hp <= 0) {
    combat.over = true;
    setTimeout(() => endRun(false), 900);
    return true;
  }
  if (aliveEnemies().length === 0) {
    combat.over = true;
    combat.busy = true;
    setTimeout(() => combatVictory(), 850);
    return true;
  }
  return false;
}

async function endTurn() {
  if (!combat || combat.busy || combat.over) return;
  combat.busy = true;
  combat.selectedUid = null;

  // Ethereal cards burn away; the rest discard (unless retaining).
  const kept = [];
  for (const inst of combat.hand) {
    const card = cardView(inst.id, inst.up);
    if (card.fx.ethereal) {
      combat.exhaust.push(inst);
      log(`${card.name} evaporates.`);
    } else if (combat.retain) {
      kept.push(inst);
    } else {
      combat.discard.push(inst);
    }
  }
  combat.hand = kept;
  if (combat.weak > 0) combat.weak--;
  if (combat.vuln > 0) combat.vuln--;
  renderCombat();
  banner('Enemy Turn');
  await sleep(620);

  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0 || run.hp <= 0) continue;
    enemy.block = 0;
    // Burn ticks before the enemy acts.
    if (enemy.burn > 0) {
      const res = damageEnemy(enemy, enemy.burn, { ignoreVuln: true });
      enemy.burn = Math.max(0, enemy.burn - 1);
      renderCombat();
      floatNum(enemyEl(enemy.uid), `🔥-${res.dealt}`, 'burn');
      flashHit(enemyEl(enemy.uid));
      sfx.burn();
      log(`${enemy.name} burns for ${res.dealt}.`);
      if (enemy.hp <= 0) {
        onEnemyKilled(enemy);
        renderCombat();
        await sleep(420);
        continue;
      }
      await sleep(420);
    }
    await enemyAct(enemy);
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.vuln > 0) enemy.vuln--;
    enemy.lastMove = enemy.move;
    rollIntent(enemy);
    renderCombat();
    await sleep(360);
  }

  if (checkCombatEnd()) return;

  // New player turn.
  combat.turn++;
  combat.playerBlock = 0;
  combat.energy = combat.baseEnergy + combat.bonusEnergy;
  const every = relicFx('energyEvery');
  if (every && combat.turn % every === 0) {
    combat.energy += 1;
    log('Everburning Wick: +1 Energy.', 'log-good');
  }
  if (combat.regen > 0 && run.hp > 0) {
    heal(combat.regen);
    floatNum(playerEl(), `+${combat.regen} ❤️`, 'heal');
  }
  drawCards(5);
  combat.busy = false;
  renderCombat();
  banner(`Turn ${combat.turn}`);
}

async function enemyAct(enemy) {
  const move = enemy.move;
  if (!move) return;
  log(`<span class="log-strong">${enemy.name}</span> uses ${move.label}.`);
  const attackOnce = async (base) => {
    let dmg = base + enemy.str;
    if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
    const res = damagePlayer(Math.max(0, dmg));
    renderCombat();
    flashHit(playerEl());
    if (res.dealt > 0) {
      floatNum(playerEl(), `-${res.dealt}`, 'hurt');
      sfx.hurt();
      if (res.dealt >= 12) shakeScreen();
    } else {
      floatNum(playerEl(), '🛡️ Blocked', 'block');
      sfx.block();
    }
    if (res.blocked > 0 && res.dealt > 0) floatNum(playerEl(), `🛡️${res.blocked}`, 'block');
    log(res.dealt > 0
      ? `You take ${res.dealt} damage${res.blocked ? ` (${res.blocked} blocked)` : ''}.`
      : 'Your block holds.', res.dealt > 0 ? 'log-bad' : '');
    if (combat.thorns > 0 && enemy.hp > 0) {
      const thornRes = damageEnemy(enemy, combat.thorns, { ignoreVuln: true });
      floatNum(enemyEl(enemy.uid), `🌿-${thornRes.dealt}`, 'burn');
      if (enemy.hp <= 0) onEnemyKilled(enemy);
      renderCombat();
    }
    await sleep(480);
  };

  switch (move.kind) {
    case 'attack': {
      const hits = move.hits || 1;
      for (let h = 0; h < hits && run.hp > 0; h++) await attackOnce(move.dmg);
      break;
    }
    case 'attackDebuff':
      await attackOnce(move.dmg);
      if (move.weak) combat.weak += move.weak;
      if (move.vuln) combat.vuln += move.vuln;
      log('You are afflicted.', 'log-bad');
      break;
    case 'attackBuff':
      await attackOnce(move.dmg);
      enemy.str += move.str || 0;
      break;
    case 'defend':
      enemy.block += move.block;
      floatNum(enemyEl(enemy.uid), `🛡️+${move.block}`, 'block');
      sfx.block();
      await sleep(420);
      break;
    case 'buff':
      enemy.str += move.str;
      floatNum(enemyEl(enemy.uid), `⬆️ +${move.str} STR`, 'heal');
      log(`${enemy.name} grows stronger.`, 'log-bad');
      await sleep(420);
      break;
    case 'debuff':
      if (move.weak) combat.weak += move.weak;
      if (move.vuln) combat.vuln += move.vuln;
      floatNum(playerEl(), '⬇️ Cursed', 'hurt');
      sfx.error();
      log('A cold curse settles on you.', 'log-bad');
      await sleep(420);
      break;
    default:
      break;
  }
  renderCombat();
}

// ------------------------------------------------------------------- combat UI
function statusChips({ str, weak, vuln, burn, thorns, regen }) {
  const chips = [];
  if (str) chips.push(`<span class="status-chip buff" title="Strength: attacks deal +${str} damage">💪 ${str}</span>`);
  if (weak) chips.push(`<span class="status-chip debuff" title="Weak: attacks deal 25% less damage">⬇️ Weak ${weak}</span>`);
  if (vuln) chips.push(`<span class="status-chip debuff" title="Vulnerable: takes 50% more attack damage">💔 Vuln ${vuln}</span>`);
  if (burn) chips.push(`<span class="status-chip burn" title="Burn: takes ${burn} damage at the start of its turn">🔥 Burn ${burn}</span>`);
  if (thorns) chips.push(`<span class="status-chip buff" title="Thorns: attackers take ${thorns} damage">🌿 Thorns ${thorns}</span>`);
  if (regen) chips.push(`<span class="status-chip buff" title="Regen: heal ${regen} at the start of your turn">💚 Regen ${regen}</span>`);
  return chips.join('');
}

function plateHTML(name, hp, maxHp, block, chips) {
  const pct = clamp((hp / maxHp) * 100, 0, 100);
  return `<div class="plate">
    <div class="plate-name">${name}</div>
    <div class="hp-bar">
      <div class="hp-fill" style="width:${pct}%"></div>
      <span class="hp-text">${hp} / ${maxHp}</span>
    </div>
    ${block > 0 ? `<span class="block-badge">🛡️ ${block}</span>` : ''}
    <div class="status-row">${chips}</div>
  </div>`;
}

function renderCombat() {
  if (!combat) return;
  renderTopbar();
  const targeting = combat.selectedUid != null;

  $('#player-panel').innerHTML =
    `<div class="player-figure" title="The last ringer">🧎</div>` +
    plateHTML('The Ringer', run.hp, run.maxHp, combat.playerBlock, statusChips(combat));

  $('#enemy-row').innerHTML = combat.enemies.map((enemy) => {
    const def = ENEMIES[enemy.id];
    const intent = enemy.hp > 0 && enemy.move ? intentInfo(enemy.move, enemy) : null;
    return `<div class="enemy ${def.boss ? 'boss' : ''} ${enemy.hp <= 0 ? 'dead' : ''} ${targeting && enemy.hp > 0 ? 'targetable' : ''}"
        data-uid="${enemy.uid}" title="${enemy.name} — ${enemy.blurb}">
      ${intent ? `<div class="intent ${intent.cls}" title="${intent.title}">${intent.icon} ${intent.text}</div>` : '<div class="intent" style="visibility:hidden">·</div>'}
      <div class="enemy-art" style="color:${ENEMY_COLORS[enemy.id]}">${def.svg}</div>
      ${plateHTML(enemy.name, enemy.hp, enemy.maxHp, enemy.block, statusChips(enemy))}
    </div>`;
  }).join('');

  $$('#enemy-row .enemy.targetable').forEach((el) => {
    el.addEventListener('click', () => {
      const enemy = combat.enemies.find((e) => e.uid === Number(el.dataset.uid));
      const inst = combat.hand.find((c) => c.uid === combat.selectedUid);
      if (enemy && inst && enemy.hp > 0) playCard(inst, enemy);
    });
  });

  const n = combat.hand.length;
  $('#hand').innerHTML = combat.hand.map((inst, i) => {
    const card = cardView(inst.id, inst.up);
    const tilt = n > 1 ? (i - (n - 1) / 2) * 3.2 : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 5 : 0;
    const cls = [
      card.cost > combat.energy ? 'unaffordable' : '',
      inst.uid === combat.selectedUid ? 'selected' : '',
    ].join(' ');
    return cardHTML(inst, {
      keyHint: i + 1,
      extraCls: cls,
      extraStyle: `--tilt:${tilt}deg;--lift:${lift}px;z-index:${i + 1}`,
    });
  }).join('');

  $$('#hand .card').forEach((el) => {
    el.addEventListener('click', () => trySelectCard(Number(el.dataset.uid)));
  });

  $('#energy-num').textContent = combat.energy;
  $('#energy-max').textContent = `/${combat.baseEnergy + combat.bonusEnergy}`;
  $('#energy-orb').classList.toggle('empty', combat.energy <= 0);
  $('#draw-count').textContent = combat.draw.length;
  $('#discard-count').textContent = combat.discard.length;
  $('#exhaust-count').textContent = combat.exhaust.length;
  $('#combat-log').innerHTML = combat.log
    .map((entry) => `<div class="${entry.cls}">${entry.msg}</div>`)
    .join('');
  const endBtn = $('#end-turn-btn');
  endBtn.disabled = combat.busy || combat.over;
  const anyPlayable = combat.hand.some((inst) => cardView(inst.id, inst.up).cost <= combat.energy);
  endBtn.classList.toggle('pulse', !combat.busy && !anyPlayable && !combat.over);
}

// ------------------------------------------------------------------- victory / rewards
function combatVictory() {
  const kind = combat.kind;
  sfx.victory();
  const healAfter = relicFx('healAfter');
  if (healAfter) heal(healAfter);
  if (kind === 'boss') {
    endRun(true);
    return;
  }
  const baseGold = kind === 'elite' ? ri(38, 55) : ri(14, 26);
  const gold = Math.round(baseGold * relicFx('goldMul', 1));
  gainGold(gold);
  const relicId = kind === 'elite' ? rollRelic() : null;
  if (relicId) gainRelic(relicId);
  const choices = rollCardRewards(3);
  renderReward({
    title: kind === 'elite' ? 'Elite Silenced' : 'Victory',
    icon: kind === 'elite' ? '💀' : '🏆',
    text: `The stair is quiet again. You gather <b>${gold} gold</b>${healAfter ? ` and mend <b>${healAfter} HP</b>` : ''}.` +
      (relicId ? `<br>Relic claimed: <b>${RELICS[relicId].glyph} ${RELICS[relicId].name}</b> — ${RELICS[relicId].text}` : ''),
    choices,
  });
}

function renderReward({ title, icon, text, choices }) {
  combat = null;
  showScreen('room');
  renderTopbar();
  $('#room-content').innerHTML = `
    <div class="room-icon">${icon}</div>
    <h2 class="room-title">${title}</h2>
    <p class="room-text">${text}</p>
    <p class="room-text"><b>Choose a card</b> to add to your deck:</p>
    <div class="reward-row">${choices.map((c) => cardHTML(c)).join('')}</div>
    <button class="chip-btn skip-btn" id="skip-reward" type="button">Skip — keep the deck lean</button>`;
  $$('#room-content .reward-row .card').forEach((el) => {
    el.addEventListener('click', () => {
      const inst = choices.find((c) => c.uid === Number(el.dataset.uid));
      if (inst) {
        run.deck.push({ id: inst.id, up: false, uid: nextUid() });
        toast(`${CARDS[inst.id].name} added to your deck.`);
        sfx.coin();
      }
      renderMap();
    });
  });
  $('#skip-reward').addEventListener('click', () => { sfx.ui(); renderMap(); });
}

// ------------------------------------------------------------------- rooms
function roomShell(icon, title, text, bodyHTML) {
  combat = null;
  showScreen('room');
  renderTopbar();
  $('#room-content').innerHTML = `
    <div class="room-icon">${icon}</div>
    <h2 class="room-title">${title}</h2>
    <p class="room-text">${text}</p>
    ${bodyHTML}`;
}

function renderRest() {
  const healAmt = Math.round(run.maxHp * 0.3 * relicFx('restHealMul', 1));
  const upgradable = run.deck.some((c) => !c.up && CARDS[c.id].up);
  roomShell('🔥', 'Rest Site',
    'A brazier still burns in a dry alcove. The bells above are silent, for now.',
    `<div class="choice-row">
      <button class="choice-btn" id="rest-heal" type="button" ${run.hp >= run.maxHp ? 'disabled' : ''}>
        <span class="choice-icon">🛌</span><span class="choice-name">Rest</span>
        <span class="choice-desc">Heal ${healAmt} HP (30% of max${relicFx('restHealMul', 1) > 1 ? ', boosted by the Drowned Psalter' : ''}).</span>
      </button>
      <button class="choice-btn" id="rest-upgrade" type="button" ${upgradable ? '' : 'disabled'}>
        <span class="choice-icon">🔨</span><span class="choice-name">Reforge</span>
        <span class="choice-desc">Upgrade a card in your deck — stronger numbers, same chime.</span>
      </button>
    </div>`);
  $('#rest-heal').addEventListener('click', () => {
    heal(healAmt);
    sfx.heal();
    toast(`Healed ${healAmt} HP.`);
    renderMap();
  });
  $('#rest-upgrade').addEventListener('click', () => {
    pickCardFromDeck('Reforge a Card', 'Choose a card to upgrade permanently.',
      (c) => !c.up && CARDS[c.id].up,
      (inst) => {
        inst.up = true;
        sfx.victory();
        toast(`${CARDS[inst.id].name} upgraded to ${CARDS[inst.id].name}+.`);
        renderMap();
      });
  });
}

function renderShop() {
  const discount = relicFx('shopDiscount', 1);
  const price = (base) => Math.max(1, Math.round(base * discount));
  const cards = rollCardRewards(3).map((inst) => ({
    inst,
    price: price({ common: ri(45, 60), uncommon: ri(70, 90), rare: ri(130, 160) }[CARDS[inst.id].rarity]),
    sold: false,
  }));
  const relicId = rollRelic();
  const shop = {
    cards,
    relic: relicId ? { id: relicId, price: price(ri(140, 175)), sold: false } : null,
    removed: false,
  };

  const draw = () => {
    roomShell('🛒', 'The Drowned Market',
      'A ferryman sells salvage from the flooded floors. He accepts gold, not questions.',
      `<div class="gold-line">🪙 ${run.gold} gold</div>
       <div class="shop-grid">
         ${shop.cards.map((item, i) => `
           <div class="shop-item ${item.sold ? 'sold' : ''}">
             ${cardHTML(item.inst)}
             <button class="price-btn" data-buy-card="${i}" type="button" ${item.sold || run.gold < item.price ? 'disabled' : ''}>
               ${item.sold ? 'Sold' : `🪙 ${item.price}`}</button>
           </div>`).join('')}
         ${shop.relic ? `
           <div class="shop-item ${shop.relic.sold ? 'sold' : ''}">
             <div class="relic-offer">
               <div class="card-type">Relic · ${RELICS[shop.relic.id].rarity}</div>
               <div class="relic-glyph">${RELICS[shop.relic.id].glyph}</div>
               <div class="relic-name">${RELICS[shop.relic.id].name}</div>
               <div class="relic-text">${RELICS[shop.relic.id].text}</div>
             </div>
             <button class="price-btn" data-buy-relic="1" type="button" ${shop.relic.sold || run.gold < shop.relic.price ? 'disabled' : ''}>
               ${shop.relic.sold ? 'Sold' : `🪙 ${shop.relic.price}`}</button>
           </div>` : ''}
       </div>
       <div class="choice-row">
         <button class="choice-btn" id="shop-remove" type="button" ${shop.removed || run.gold < run.removeCost ? 'disabled' : ''}>
           <span class="choice-icon">✂️</span><span class="choice-name">Card Removal — 🪙 ${run.removeCost}</span>
           <span class="choice-desc">${shop.removed ? 'The ferryman has done enough cutting today.' : 'Remove a card from your deck for good. Leaner decks ring truer.'}</span>
         </button>
         <button class="choice-btn" id="shop-leave" type="button">
           <span class="choice-icon">🚪</span><span class="choice-name">Leave</span>
           <span class="choice-desc">Back to the descent.</span>
         </button>
       </div>`);
    $$('#room-content [data-buy-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = shop.cards[Number(btn.dataset.buyCard)];
        if (item.sold || run.gold < item.price) return;
        run.gold -= item.price;
        item.sold = true;
        run.deck.push({ id: item.inst.id, up: false, uid: nextUid() });
        sfx.coin();
        toast(`${CARDS[item.inst.id].name} added to your deck.`);
        draw();
      });
    });
    const relicBtn = $('#room-content [data-buy-relic]');
    if (relicBtn) {
      relicBtn.addEventListener('click', () => {
        if (shop.relic.sold || run.gold < shop.relic.price) return;
        run.gold -= shop.relic.price;
        shop.relic.sold = true;
        gainRelic(shop.relic.id);
        sfx.victory();
        toast(`${RELICS[shop.relic.id].name} claimed.`);
        draw();
      });
    }
    $('#shop-remove').addEventListener('click', () => {
      if (shop.removed || run.gold < run.removeCost) return;
      pickCardFromDeck('Remove a Card', `The ferryman takes 🪙 ${run.removeCost} and one card, forever.`,
        () => true,
        (inst) => {
          run.gold -= run.removeCost;
          run.removeCost += 25;
          run.deck = run.deck.filter((c) => c.uid !== inst.uid);
          shop.removed = true;
          sfx.coin();
          toast(`${CARDS[inst.id].name} removed from your deck.`);
          draw();
        });
    });
    $('#shop-leave').addEventListener('click', () => { sfx.ui(); renderMap(); });
  };
  draw();
}

function renderTreasure() {
  const relicId = rollRelic();
  const gold = ri(25, 45);
  roomShell('💎', 'Sunken Reliquary',
    'A reliquary chest rests on a dry ledge, its lock long rusted open.',
    `<div class="choice-row">
      <button class="choice-btn" id="treasure-open" type="button">
        <span class="choice-icon">🗝️</span><span class="choice-name">Open It</span>
        <span class="choice-desc">Claim what the tower kept safe.</span>
      </button>
    </div>`);
  $('#treasure-open').addEventListener('click', () => {
    gainGold(gold);
    if (relicId) gainRelic(relicId);
    sfx.victory();
    roomShell('💎', 'Claimed',
      `Inside: <b>${gold} gold</b>${relicId ? ` and the <b>${RELICS[relicId].glyph} ${RELICS[relicId].name}</b> — ${RELICS[relicId].text}` : ''}.`,
      `<div class="choice-row">
        <button class="choice-btn" id="treasure-leave" type="button">
          <span class="choice-icon">🗺️</span><span class="choice-name">Continue</span>
          <span class="choice-desc">Back to the descent.</span>
        </button>
      </div>`);
    $('#treasure-leave').addEventListener('click', () => renderMap());
  });
}

const EVENTS = [
  {
    icon: '🕯️', title: 'The Candle Shrine',
    text: 'A hundred candles burn in a flooded chapel, none of them wet. One flame leans toward you, asking.',
    choices: [
      { icon: '🙏', name: 'Pray', desc: 'Heal 14 HP.', apply: () => { heal(14); return 'Warmth returns to your hands. +14 HP.'; } },
      { icon: '🔥', name: 'Take a Flame', desc: 'Lose 6 HP. Gain a random relic.', apply: () => {
        run.hp = Math.max(1, run.hp - 6);
        const id = rollRelic();
        if (id) gainRelic(id);
        return id ? `It burns, and it is yours. Relic: ${RELICS[id].glyph} ${RELICS[id].name}.` : 'It burns, but the shrine has nothing left to give.';
      } },
      { icon: '🚶', name: 'Leave', desc: 'Some flames are not yours.', apply: () => 'You bow and back away.' },
    ],
  },
  {
    icon: '🎲', title: 'The Ferryman\'s Dice',
    text: '"Double or nothing, ringer." The ferryman rattles bone dice in a tin cup.',
    choices: [
      { icon: '🪙', name: 'Wager 50 Gold', desc: '50% chance to win 110 gold.', needs: () => run.gold >= 50, apply: () => {
        run.gold -= 50;
        if (run.rng() < 0.5) { gainGold(110); return 'Six and six. The ferryman pays, grinning. +110 gold.'; }
        return 'Snake eyes. The cup closes over your gold.';
      } },
      { icon: '🚶', name: 'Decline', desc: 'Keep your gold dry.', apply: () => '"Suit yourself," he shrugs.' },
    ],
  },
  {
    icon: '📚', title: 'The Drowned Library',
    text: 'Psalters float spine-up like patient fish. One page is still legible: a ringing technique.',
    choices: [
      { icon: '📖', name: 'Study', desc: 'Upgrade a random card.', apply: () => {
        const options = run.deck.filter((c) => !c.up && CARDS[c.id].up);
        if (!options.length) return 'You already know everything this page teaches.';
        const inst = pick(options);
        inst.up = true;
        return `${CARDS[inst.id].name} becomes ${CARDS[inst.id].name}+.`;
      } },
      { icon: '🃏', name: 'Tear Out a Page', desc: 'Add a random rare card to your deck.', apply: () => {
        const rares = rewardPool().filter((id) => CARDS[id].rarity === 'rare');
        const id = pick(rares);
        run.deck.push({ id, up: false, uid: nextUid() });
        return `The page hums in your satchel: ${CARDS[id].name} added.`;
      } },
    ],
  },
  {
    icon: '🩸', title: 'The Blood Font',
    text: 'The font is full of something darker than water. Old ringers swore by it. Old ringers are gone.',
    choices: [
      { icon: '🩸', name: 'Drink', desc: 'Lose 8 HP. Gain 8 Max HP.', apply: () => {
        run.maxHp += 8;
        run.hp = Math.max(1, run.hp - 8);
        renderTopbar();
        return 'It tastes of iron and resolve. +8 Max HP.';
      } },
      { icon: '🚶', name: 'Refuse', desc: 'Walk on, thirsty and alive.', apply: () => 'The font ripples, disappointed.' },
    ],
  },
  {
    icon: '🧑‍🦯', title: 'The Blind Tuner',
    text: 'An old tuner sits by a workbench of chimes. "I can fix one of yours, or take one off your hands."',
    choices: [
      { icon: '🔨', name: 'Reforge a Card', desc: 'Upgrade a card of your choice.', special: 'upgrade' },
      { icon: '✂️', name: 'Surrender a Card', desc: 'Remove a card of your choice, free.', special: 'remove' },
      { icon: '🚶', name: 'Leave', desc: 'Your chimes are fine as they are.', apply: () => 'She nods, already listening to the next bell.' },
    ],
  },
  {
    icon: '🌊', title: 'The Rising Sluice',
    text: 'Water is pouring through a broken sluice. Something golden glints in the current — and something else moves.',
    choices: [
      { icon: '🤿', name: 'Dive for It', desc: 'Gain 70 gold. Take 9 damage.', apply: () => {
        gainGold(70);
        run.hp = Math.max(1, run.hp - 9);
        renderTopbar();
        return 'Gold in hand, ribs complaining. +70 gold, -9 HP.';
      } },
      { icon: '🚶', name: 'Stay Dry', desc: 'Let the river keep it.', apply: () => 'The glint sinks. So be it.' },
    ],
  },
];

function renderEvent() {
  const event = pick(EVENTS);
  roomShell(event.icon, event.title, event.text,
    `<div class="choice-row">${event.choices.map((choice, i) => `
      <button class="choice-btn" data-choice="${i}" type="button"
        ${choice.needs && !choice.needs() ? 'disabled' : ''}>
        <span class="choice-icon">${choice.icon}</span>
        <span class="choice-name">${choice.name}</span>
        <span class="choice-desc">${choice.desc}${choice.needs && !choice.needs() ? ' (not enough gold)' : ''}</span>
      </button>`).join('')}
    </div>`);
  $$('#room-content [data-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const choice = event.choices[Number(btn.dataset.choice)];
      const finish = (resultText) => {
        roomShell(event.icon, event.title, resultText,
          `<div class="choice-row">
            <button class="choice-btn" id="event-leave" type="button">
              <span class="choice-icon">🗺️</span><span class="choice-name">Continue</span>
              <span class="choice-desc">Back to the descent.</span>
            </button>
          </div>`);
        $('#event-leave').addEventListener('click', () => renderMap());
      };
      if (choice.special === 'upgrade') {
        pickCardFromDeck('Reforge a Card', 'The tuner waits, hammer raised.',
          (c) => !c.up && CARDS[c.id].up,
          (inst) => {
            inst.up = true;
            sfx.victory();
            finish(`${CARDS[inst.id].name} rings clearer now: ${CARDS[inst.id].name}+.`);
          });
      } else if (choice.special === 'remove') {
        pickCardFromDeck('Surrender a Card', 'She will melt it down for someone else.',
          () => true,
          (inst) => {
            run.deck = run.deck.filter((c) => c.uid !== inst.uid);
            sfx.coin();
            finish(`${CARDS[inst.id].name} is gone from your deck.`);
          });
      } else {
        const result = choice.apply();
        sfx.heal();
        renderTopbar();
        finish(result);
      }
    });
  });
}

// ------------------------------------------------------------------- run end
function endRun(victory) {
  run.over = true;
  combat = null;
  if (victory) sfx.victory(); else sfx.defeat();
  const seconds = Math.round((Date.now() - run.startedAt) / 1000);
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  roomShell(
    victory ? '🌅' : '🌊',
    victory ? 'The Bell Rings True' : 'The Water Takes Another',
    victory
      ? 'The Sunken Bell sounds one clear note, and the flood — slowly, politely — begins to drain. Dawn comes up the stairwell to meet you.'
      : 'Your chimes scatter across black water. Somewhere above, a bell tolls once, for you.',
    `<div class="end-stats">
      <div class="end-stat"><div class="stat-num">${run.floor}</div><div class="stat-label">Floors Descended</div></div>
      <div class="end-stat"><div class="stat-num">${run.stats.kills}</div><div class="stat-label">Enemies Silenced</div></div>
      <div class="end-stat"><div class="stat-num">${run.deck.length}</div><div class="stat-label">Cards in Deck</div></div>
      <div class="end-stat"><div class="stat-num">${run.relics.length}</div><div class="stat-label">Relics Claimed</div></div>
      <div class="end-stat"><div class="stat-num">${run.stats.goldEarned}</div><div class="stat-label">Gold Earned</div></div>
      <div class="end-stat"><div class="stat-num">${time}</div><div class="stat-label">Run Time</div></div>
    </div>
    <p class="room-text">Seed <b>${run.seed}</b> · ${run.stats.cardsPlayed} cards played · ${run.stats.elites} elites faced</p>
    <div class="choice-row">
      <button class="big-btn" id="new-run-btn" type="button">🔔 New Run</button>
      <button class="chip-btn" id="to-title-btn" type="button">Title Screen</button>
    </div>`);
  $('#new-run-btn').addEventListener('click', () => {
    startRun(Math.floor(Math.random() * 1_000_000));
  });
  $('#to-title-btn').addEventListener('click', showTitle);
}

// ------------------------------------------------------------------- title / boot
function startRun(seed) {
  sfx.unlock();
  newRun(seed);
  renderTopbar();
  renderMap();
  toast(`Seed ${seed} — choose your first room.`);
}

function showTitle() {
  run = null;
  combat = null;
  renderTopbar();
  showScreen('title');
  const seedInput = $('#seed-input');
  if (!seedInput.value) seedInput.value = Math.floor(Math.random() * 1_000_000);
}

function buildEmberField() {
  const field = $('#ember-field');
  let html = '';
  for (let i = 0; i < 42; i++) {
    const size = 3 + Math.random() * 6;
    html += `<span class="ember-dot" style="left:${Math.random() * 100}%;width:${size}px;height:${size}px;--drift:${(Math.random() - 0.5) * 160}px;animation-duration:${5 + Math.random() * 7}s;animation-delay:${-Math.random() * 10}s"></span>`;
  }
  field.innerHTML = html;
}

function bindChrome() {
  $('#start-btn').addEventListener('click', () => {
    const seed = Number.parseInt($('#seed-input').value, 10);
    startRun(Number.isFinite(seed) ? Math.abs(seed) : Math.floor(Math.random() * 1_000_000));
  });
  $('#random-seed-btn').addEventListener('click', () => {
    $('#seed-input').value = Math.floor(Math.random() * 1_000_000);
    sfx.ui();
  });
  $('#mute-btn').addEventListener('click', (event) => {
    setMuted(!isMuted());
    event.currentTarget.textContent = isMuted() ? '🔇' : '🔊';
    event.currentTarget.setAttribute('aria-pressed', String(isMuted()));
    if (!isMuted()) sfx.ui();
  });
  $('#deck-btn').addEventListener('click', () => {
    if (!run) { toast('Start a run to see your deck.'); return; }
    viewCards(`Your Deck (${run.deck.length})`, run.deck,
      'Upgraded cards carry a + and stronger numbers.');
  });
  $('#modal-close').addEventListener('click', closeModal);
  $('#modal-backdrop').addEventListener('click', (event) => {
    if (event.target === event.currentTarget) closeModal();
  });
  $('#end-turn-btn').addEventListener('click', endTurn);
  $('#pile-draw').addEventListener('click', () => {
    if (combat) viewCards('Draw Pile', combat.draw, 'Shown sorted — the draw order stays a secret.');
  });
  $('#pile-discard').addEventListener('click', () => {
    if (combat) viewCards('Discard Pile', combat.discard);
  });
  $('#pile-exhaust').addEventListener('click', () => {
    if (combat) viewCards('Exhaust Pile', combat.exhaust, 'Exhausted cards are gone for this combat.');
  });
  document.addEventListener('keydown', (event) => {
    if (!$('#modal-backdrop').classList.contains('hidden')) {
      if (event.key === 'Escape') closeModal();
      return;
    }
    if (!combat || combat.busy || combat.over) return;
    if (event.key >= '1' && event.key <= '9') {
      const inst = combat.hand[Number(event.key) - 1];
      if (inst) trySelectCard(inst.uid);
    } else if (event.key.toLowerCase() === 'e') {
      endTurn();
    } else if (event.key === 'Escape' && combat.selectedUid != null) {
      combat.selectedUid = null;
      renderCombat();
    }
  });
  window.addEventListener('resize', () => {
    if (run && !$('#screen-map').classList.contains('hidden')) renderMap();
  });
}

// Screenshot scenes: deterministic, fully-formed game states so the cover
// shots show real gameplay (hand + energy + intents, branching map, reward).
function setupShot(kind, seed) {
  newRun(seed);
  run.hp = 62;
  run.gold = 187;
  run.relics = ['brass-clapper', 'cinder-crown', 'gilded-rope'];
  run.deck.push(
    { id: 'grand-peal', up: true, uid: nextUid() },
    { id: 'kindle', up: false, uid: nextUid() },
    { id: 'censer-swing', up: false, uid: nextUid() },
    { id: 'bell-foundry', up: false, uid: nextUid() },
  );
  // Walk a plausible path down the first rows.
  let node = run.map.rows[0][1];
  for (let row = 0; row < 4 && node; row++) {
    run.visited.add(node.id);
    run.pos = node.id;
    run.floor = node.row + 1;
    node = run.map.byId[node.next[0]];
  }
  renderTopbar();

  if (kind === 'map') {
    renderMap();
    return;
  }
  if (kind === 'reward') {
    renderReward({
      title: 'Elite Silenced',
      icon: '💀',
      text: 'The stair is quiet again. You gather <b>64 gold</b> and mend <b>3 HP</b>.<br>Relic claimed: <b>👑 Cinder Crown</b> — Apply 3 Burn to ALL enemies at combat start.',
      choices: [
        { id: 'the-last-bell', up: false, uid: nextUid() },
        { id: 'resonance', up: false, uid: nextUid() },
        { id: 'unbroken-circle', up: false, uid: nextUid() },
      ],
    });
    return;
  }
  // combat (default shot): two enemies mid-fight, a strong hand, intents up.
  startCombat('battle', 4, ['censer-knight', 'glass-singer']);
  combat.enemies[0].hp = 31;
  combat.enemies[0].burn = 3;
  combat.enemies[0].move = ENEMIES['censer-knight'].moves[0]; // attack 12
  combat.enemies[1].hp = 24;
  combat.enemies[1].vuln = 2;
  combat.enemies[1].move = ENEMIES['glass-singer'].moves[0]; // attack 9 + Weak
  combat.hand = [
    { id: 'grand-peal', up: true, uid: nextUid() },
    { id: 'kindle', up: false, uid: nextUid() },
    { id: 'iron-chime', up: false, uid: nextUid() },
    { id: 'double-toll', up: false, uid: nextUid() },
    { id: 'steady-breath', up: false, uid: nextUid() },
  ];
  combat.energy = 3;
  combat.playerBlock = 5;
  combat.str = 2;
  combat.turn = 3;
  combat.log = [
    { msg: 'Censer Knight uses Censer Arc.', cls: '' },
    { msg: 'You take 7 damage (5 blocked).', cls: 'log-bad' },
    { msg: 'You play <span class="log-strong">Kindle</span>.', cls: '' },
  ];
  renderCombat();
  $('#turn-banner').classList.add('hidden');
}

function boot() {
  buildEmberField();
  bindChrome();
  const seedParam = Number.parseInt(params.get('seed'), 10);
  if (SHOT === 'title') {
    showTitle();
    $('#seed-input').value = Number.isFinite(seedParam) ? seedParam : 7;
  } else if (SHOT) {
    setupShot(SHOT, Number.isFinite(seedParam) ? seedParam : 7);
  } else {
    showTitle();
    if (Number.isFinite(seedParam)) $('#seed-input').value = seedParam;
  }
}

boot();
