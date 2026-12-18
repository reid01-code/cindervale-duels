'use strict';
/* Cindervale Duels — an original three-lane card duel.
   Static page, no network: everything below is the whole game.
   Mouse: click a card, then a lane. Keys: 1-6 select, arrows aim,
   Enter plays, Space ends the turn, Esc cancels, H help, M mute. */

/* ---------------- card pool ----------------
   suit: ember/tide/thorn/stone. kind: creature or spell.
   kw: swift (strikes first), pierce (excess hits hero),
       ward (ignores first hit), bloom (heals hero on wound),
       guard (soaks 2 hero damage in its lane).            */
const SUITS = {
  ember: { glyph: '▲', label: 'Ember' },
  tide:  { glyph: '●', label: 'Tide' },
  thorn: { glyph: '❧', label: 'Thorn' },
  stone: { glyph: '◆', label: 'Stone' },
};
const POOL = [
  { id:'cinder-imp',   name:'Cinder Imp',      suit:'ember', kind:'creature', cost:1, atk:2, hp:1, kw:[],            art:'♨', text:'A giggle with a fuse.' },
  { id:'ash-hound',    name:'Ash Hound',       suit:'ember', kind:'creature', cost:2, atk:3, hp:2, kw:['swift'],     art:'♞', text:'<b>Swift.</b> It arrives already biting.' },
  { id:'pyre-knight',  name:'Pyre Knight',     suit:'ember', kind:'creature', cost:3, atk:4, hp:3, kw:['pierce'],    art:'♜', text:'<b>Pierce.</b> Excess damage burns the hero.' },
  { id:'magma-titan',  name:'Magma Titan',     suit:'ember', kind:'creature', cost:5, atk:6, hp:6, kw:['pierce'],    art:'♟', text:'<b>Pierce.</b> The valley walks.' },
  { id:'ember-fox',    name:'Ember Fox',       suit:'ember', kind:'creature', cost:2, atk:2, hp:3, kw:['bloom'],     art:'✿', text:'<b>Lifebloom.</b> Wounding heals your hero 1.' },
  { id:'tide-sprite',  name:'Tide Sprite',     suit:'tide',  kind:'creature', cost:1, atk:1, hp:2, kw:['ward'],      art:'☂', text:'<b>Ward.</b> Ignores the first hit.' },
  { id:'reef-lancer',  name:'Reef Lancer',     suit:'tide',  kind:'creature', cost:3, atk:4, hp:4, kw:[],            art:'⚓', text:'Steady as the pull of moons.' },
  { id:'storm-eel',    name:'Storm Eel',       suit:'tide',  kind:'creature', cost:2, atk:3, hp:1, kw:['swift'],     art:'ϟ', text:'<b>Swift.</b> Lightning with fins.' },
  { id:'leviathan',    name:'Lantern Leviathan', suit:'tide', kind:'creature', cost:6, atk:7, hp:7, kw:['ward'],     art:'☾', text:'<b>Ward.</b> Its light drowns armies.' },
  { id:'mist-heron',   name:'Mist Heron',      suit:'tide',  kind:'creature', cost:2, atk:2, hp:2, kw:['bloom'],     art:'♩', text:'<b>Lifebloom.</b> Wounding heals your hero 1.' },
  { id:'briar-cub',    name:'Briar Cub',       suit:'thorn', kind:'creature', cost:1, atk:1, hp:3, kw:['guard'],     art:'♣', text:'<b>Guard.</b> Soaks 2 hero damage here.' },
  { id:'thorn-archer', name:'Thorn Archer',    suit:'thorn', kind:'creature', cost:2, atk:3, hp:2, kw:['pierce'],    art:'➶', text:'<b>Pierce.</b> Excess damage finds the hero.' },
  { id:'elder-oak',    name:'Elder Oak',       suit:'thorn', kind:'creature', cost:4, atk:3, hp:7, kw:['guard','bloom'], art:'♧', text:'<b>Guard, Lifebloom.</b> Rooted and kind.' },
  { id:'rose-duelist', name:'Rose Duelist',    suit:'thorn', kind:'creature', cost:3, atk:4, hp:3, kw:['swift'],     art:'❀', text:'<b>Swift.</b> Petals, then steel.' },
  { id:'stone-sentry', name:'Stone Sentry',    suit:'stone', kind:'creature', cost:2, atk:1, hp:5, kw:['guard'],     art:'♜', text:'<b>Guard.</b> Soaks 2 hero damage here.' },
  { id:'rune-golem',   name:'Rune Golem',      suit:'stone', kind:'creature', cost:4, atk:4, hp:6, kw:['ward'],      art:'✚', text:'<b>Ward.</b> Ignores the first hit.' },
  { id:'crystal-owl',  name:'Crystal Owl',     suit:'stone', kind:'creature', cost:2, atk:2, hp:2, kw:['ward'],      art:'◉', text:'<b>Ward.</b> Saw it coming.' },
  { id:'mountain-king',name:'Mountain King',   suit:'stone', kind:'creature', cost:6, atk:6, hp:9, kw:['guard'],     art:'♔', text:'<b>Guard.</b> The pass is closed.' },
  { id:'flare',        name:'Lantern Flare',   suit:'ember', kind:'spell', cost:2, dmg:3, art:'✹', text:'Deal <b>3</b> in a lane — hero if empty.' },
  { id:'surge',        name:'Tidal Surge',     suit:'tide',  kind:'spell', cost:3, dmg:4, art:'≈', text:'Deal <b>4</b> in a lane — hero if empty.' },
  { id:'mend',         name:'Thorn Mend',      suit:'thorn', kind:'spell', cost:1, heal:4, art:'✿', text:'Heal <b>4</b> in a lane — hero if empty.' },
  { id:'aegis',        name:'Stone Aegis',     suit:'stone', kind:'spell', cost:2, buff:3, art:'⛨', text:'Ally in a lane: <b>+3 ♥</b> and Ward.' },
];
const byId = Object.fromEntries(POOL.map(c => [c.id, c]));

/* ---------------- deterministic rng (seedable for screenshots) ---------------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const params = new URLSearchParams(location.search);
let rng = mulberry32(params.has('seed') ? Number(params.get('seed')) : (Date.now() % 2147483647));
const rand = () => rng();
function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------------- state ---------------- */
const DIFFS = {
  easy:   { foeHp: 20, foeEnergyCap: 5, aiSkill: 0.35, label: 'Kindling' },
  normal: { foeHp: 24, foeEnergyCap: 6, aiSkill: 0.7,  label: 'Bonfire' },
  hard:   { foeHp: 28, foeEnergyCap: 6, aiSkill: 1.0,  label: 'Wildfire' },
};
let S = null;            // whole duel state
let difficulty = 'normal';
let busy = false;        // animation lock
let muted = false;

function buildDeck() {
  const ids = [];
  for (const c of POOL) { ids.push(c.id); if (c.cost <= 3) ids.push(c.id); }
  return shuffled(ids).slice(0, 26);
}
function newDuel() {
  const d = DIFFS[difficulty];
  S = {
    turn: 1, phase: 'player', score: 0,
    you: { hp: 24, maxHp: 24, energy: 1, energyCap: 1, deck: buildDeck(), hand: [], discard: 0 },
    foe: { hp: d.foeHp, maxHp: d.foeHp, energy: 1, energyCap: 1, deck: buildDeck(), hand: [], discard: 0 },
    lanes: [0, 1, 2].map(() => ({ you: null, foe: null })),
    selected: -1, aimedLane: 1,
    stats: { played: 0, damage: 0, slain: 0, healed: 0 },
    over: false,
  };
  drawCards(S.you, 5);
  drawCards(S.foe, 5);
  log(`The lanterns are lit. <b>${d.label}</b> duel — good hunting, Keeper.`);
}
function drawCards(side, n) {
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) { side.hp -= 1; continue; } // fatigue
    if (side.hand.length < 7) side.hand.push(side.deck.pop());
  }
}
function makeCreature(cardId) {
  const c = byId[cardId];
  return { id: cardId, hp: c.hp, maxHp: c.hp, wardUp: c.kw.includes('ward'), justPlayed: true };
}
function kinshipBonus(sideKey, laneIdx) {
  const me = S.lanes[laneIdx][sideKey];
  if (!me) return 0;
  const suit = byId[me.id].suit;
  let bonus = 0;
  for (const d of [-1, 1]) {
    const n = S.lanes[laneIdx + d] && S.lanes[laneIdx + d][sideKey];
    if (n && byId[n.id].suit === suit) bonus = 1;
  }
  return bonus;
}
function effectiveAtk(sideKey, laneIdx) {
  const me = S.lanes[laneIdx][sideKey];
  return me ? byId[me.id].atk + kinshipBonus(sideKey, laneIdx) : 0;
}

/* ---------------- sound (synth, no files) ---------------- */
let audioCtx = null;
function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* audio is decoration */ }
}
const sfx = {
  pick:  () => tone(660, 0.08, 'triangle', 0.05),
  play:  () => { tone(392, 0.14, 'triangle', 0.09); setTimeout(() => tone(587, 0.16, 'triangle', 0.09), 70); },
  hit:   () => tone(160, 0.18, 'sawtooth', 0.07, 70),
  hero:  () => tone(110, 0.3, 'sawtooth', 0.1, 55),
  heal:  () => tone(523, 0.25, 'sine', 0.07, 784),
  spell: () => tone(880, 0.3, 'sine', 0.07, 1320),
  win:   () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.1), i * 140)),
  lose:  () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.45, 'triangle', 0.1), i * 170)),
};

/* ---------------- rendering ---------------- */
const $ = id => document.getElementById(id);
function cardHTML(cardId, opts) {
  const c = byId[cardId];
  const o = opts || {};
  const hpNow = o.creature ? o.creature.hp : c.hp;
  const atkNow = o.creature ? o.atk : c.atk;
  const kin = o.creature && o.kin ? '<span class="kin" title="Kinship +1">✦+1</span>' : '';
  const stats = c.kind === 'creature'
    ? `<div class="stats"><span class="atk">⚔ ${atkNow}</span><span class="hpv${hpNow < c.hp ? ' wounded' : ''}">♥ ${hpNow}</span></div>`
    : `<div class="stats"><span class="atk">✹ spell</span><span class="hpv">${c.dmg ? '−' + c.dmg + ' ♥' : c.heal ? '+' + c.heal + ' ♥' : '+3 ♥'}</span></div>`;
  const ward = o.creature && o.creature.wardUp ? ' · Ward up' : '';
  return `<div class="cost">${c.cost}</div>${kin}
    <div class="card-name">${c.name}</div>
    <div class="card-suit">${SUITS[c.suit].glyph} ${SUITS[c.suit].label} ${c.kind}${ward}</div>
    <div class="art"><span class="glyph">${c.art}</span></div>
    <div class="card-text">${c.text}</div>${stats}`;
}
function cardEl(cardId, className, opts) {
  const el = document.createElement('div');
  const c = byId[cardId];
  el.className = `card suit-${c.suit}${c.kind === 'spell' ? ' spell' : ''} ${className || ''}`;
  el.innerHTML = cardHTML(cardId, opts);
  return el;
}
function log(html) {
  const box = $('log');
  const line = document.createElement('div');
  line.innerHTML = html;
  box.prepend(line);
  while (box.children.length > 7) box.lastChild.remove();
}
function banner(text) {
  const b = $('banner');
  b.textContent = text;
  b.classList.remove('hidden');
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  setTimeout(() => b.classList.add('hidden'), 1150);
}
function floater(anchorEl, text, cls) {
  if (!anchorEl) return;
  const r = anchorEl.getBoundingClientRect();
  const f = document.createElement('div');
  f.className = `floater ${cls}`;
  f.textContent = text;
  f.style.left = (r.left + r.width / 2 - 20) + 'px';
  f.style.top = (r.top + 10) + 'px';
  f.style.position = 'fixed';
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1050);
}
function render() {
  if (!S) return;
  $('foe-hp').textContent = Math.max(0, S.foe.hp);
  $('you-hp').textContent = Math.max(0, S.you.hp);
  $('foe-hand-count').textContent = S.foe.hand.length;
  $('foe-deck-count').textContent = S.foe.deck.length;
  $('you-deck-count').textContent = S.you.deck.length;
  $('you-discard-count').textContent = S.you.discard;
  $('turn-pill').textContent = `Turn ${S.turn} · ${S.phase === 'player' ? 'your move' : 'Morvain moves'}`;
  $('score').textContent = S.score;
  $('foe-hand').innerHTML = S.foe.hand.map(() => '<div class="card-back"></div>').join('');
  // energy orbs
  $('energy').innerHTML =
    Array.from({ length: S.you.energyCap }, (_, i) =>
      `<div class="energy-orb${i < S.you.energy ? '' : ' spent'}"></div>`).join('') +
    `<span class="energy-label">${S.you.energy}/${S.you.energyCap} energy</span>`;
  // lanes
  const lanesEl = $('lanes');
  lanesEl.innerHTML = '';
  S.lanes.forEach((lane, i) => {
    const laneEl = document.createElement('div');
    const canPlayHere = S.phase === 'player' && !busy && S.selected >= 0 && legalLane(i);
    laneEl.className = 'lane' + (i === S.aimedLane && S.selected >= 0 ? ' aimed' : '') + (canPlayHere ? ' playable' : '');
    laneEl.dataset.lane = i;
    laneEl.appendChild(slotEl('foe', i));
    const mid = document.createElement('div');
    mid.className = 'lane-mid'; mid.textContent = '⚔';
    laneEl.appendChild(mid);
    laneEl.appendChild(slotEl('you', i));
    laneEl.addEventListener('click', () => onLaneClick(i));
    lanesEl.appendChild(laneEl);
  });
  // hand
  const handEl = $('hand');
  handEl.innerHTML = '';
  S.you.hand.forEach((cardId, i) => {
    const c = byId[cardId];
    const el = cardEl(cardId, 'in-hand' +
      (i === S.selected ? ' selected' : '') +
      (c.cost > S.you.energy || S.phase !== 'player' ? ' unaffordable' : ''));
    el.innerHTML += `<span class="key-hint">${i + 1}</span>`;
    el.addEventListener('click', () => onHandClick(i));
    handEl.appendChild(el);
  });
  $('end-turn').disabled = busy || S.phase !== 'player' || S.over;
  updateHint();
}
function slotEl(sideKey, laneIdx) {
  const creature = S.lanes[laneIdx][sideKey];
  if (!creature) {
    const el = document.createElement('div');
    el.className = 'slot' + (sideKey === 'foe' ? ' foe-slot' : '');
    el.textContent = sideKey === 'foe' ? 'empty lane — strikes reach Morvain' : 'empty lane — play a creature here';
    return el;
  }
  const el = cardEl(creature.id, 'on-table', {
    creature, atk: effectiveAtk(sideKey, laneIdx), kin: kinshipBonus(sideKey, laneIdx) > 0,
  });
  el.dataset.side = sideKey; el.dataset.lane = laneIdx;
  return el;
}
function updateHint() {
  const hint = $('hint');
  if (S.over) { hint.textContent = 'The duel is decided.'; return; }
  if (S.phase !== 'player') { hint.textContent = 'Morvain is moving…'; return; }
  if (S.selected >= 0) {
    const c = byId[S.you.hand[S.selected]];
    hint.textContent = c.kind === 'creature'
      ? `${c.name}: click an empty lane on your side (or ←/→ + Enter).`
      : `${c.name}: click any lane to cast it there (or ←/→ + Enter).`;
  } else if (S.you.hand.some(id => byId[id].cost <= S.you.energy)) {
    hint.textContent = 'Pick a card, then a lane. Keys 1–6 select, ←/→ aim, Enter plays, Space ends turn.';
  } else {
    hint.textContent = 'Nothing affordable — press Space or End Turn to strike.';
  }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------------- player actions ---------------- */
function legalLane(laneIdx) {
  if (S.selected < 0) return false;
  const c = byId[S.you.hand[S.selected]];
  if (c.cost > S.you.energy) return false;
  if (c.kind === 'creature') return !S.lanes[laneIdx].you;
  return true; // spells may target any lane
}
function onHandClick(i) {
  if (busy || S.phase !== 'player' || S.over) return;
  const c = byId[S.you.hand[i]];
  if (c.cost > S.you.energy) { banner('Not enough energy'); return; }
  S.selected = S.selected === i ? -1 : i;
  if (S.selected >= 0) {
    // aim at the first legal lane so Enter just works
    for (let l = 0; l < 3; l++) if (legalLane(l)) { S.aimedLane = l; break; }
    sfx.pick();
  }
  render();
}
function onLaneClick(i) {
  if (busy || S.phase !== 'player' || S.over) return;
  S.aimedLane = i;
  if (S.selected >= 0 && legalLane(i)) playSelected(i);
  else render();
}
function playSelected(laneIdx) {
  const cardId = S.you.hand[S.selected];
  const c = byId[cardId];
  S.you.energy -= c.cost;
  S.you.hand.splice(S.selected, 1);
  S.selected = -1;
  S.stats.played++;
  S.score += c.cost * 10;
  if (c.kind === 'creature') {
    S.lanes[laneIdx].you = makeCreature(cardId);
    log(`You summon <b>${c.name}</b> to lane ${laneIdx + 1}.`);
    sfx.play();
    render();
    const el = document.querySelector(`.card[data-side="you"][data-lane="${laneIdx}"]`);
    if (el) el.classList.add('played-in');
  } else {
    castSpell('you', cardId, laneIdx);
    render();
  }
  checkEnd();
}
function castSpell(sideKey, cardId, laneIdx) {
  const c = byId[cardId];
  const foeKey = sideKey === 'you' ? 'foe' : 'you';
  const lane = S.lanes[laneIdx];
  sfx.spell();
  if (c.dmg) {
    if (lane[foeKey]) {
      log(`${sideKey === 'you' ? 'You cast' : 'Morvain casts'} <b>${c.name}</b> on ${byId[lane[foeKey].id].name}.`);
      damageCreature(foeKey, laneIdx, c.dmg, sideKey);
    } else {
      log(`<b>${c.name}</b> strikes ${foeKey === 'foe' ? 'Morvain' : 'you'} directly.`);
      damageHero(foeKey, c.dmg, laneIdx);
    }
  } else if (c.heal) {
    if (lane[sideKey]) {
      lane[sideKey].hp = Math.min(lane[sideKey].maxHp, lane[sideKey].hp + c.heal);
      log(`<b>${c.name}</b> mends ${byId[lane[sideKey].id].name}.`);
    } else {
      S[sideKey].hp = Math.min(S[sideKey].maxHp, S[sideKey].hp + c.heal);
      if (sideKey === 'you') S.stats.healed += c.heal;
      log(`<b>${c.name}</b> mends ${sideKey === 'you' ? 'you' : 'Morvain'}.`);
    }
    sfx.heal();
  } else if (c.buff) {
    if (lane[sideKey]) {
      lane[sideKey].maxHp += c.buff;
      lane[sideKey].hp += c.buff;
      lane[sideKey].wardUp = true;
      log(`<b>${c.name}</b> armours ${byId[lane[sideKey].id].name} (+${c.buff} ♥, Ward).`);
    } else {
      S[sideKey].hp = Math.min(S[sideKey].maxHp + 3, S[sideKey].hp + 2);
      log(`<b>${c.name}</b> shields ${sideKey === 'you' ? 'you' : 'Morvain'} (+2 ♥).`);
    }
    sfx.heal();
  }
}

/* ---------------- combat ---------------- */
function damageCreature(sideKey, laneIdx, amount, sourceKey) {
  const creature = S.lanes[laneIdx][sideKey];
  if (!creature || amount <= 0) return 0;
  if (creature.wardUp) {
    creature.wardUp = false;
    log(`${byId[creature.id].name}'s <b>Ward</b> swallows the blow.`);
    floater(document.querySelector(`.card[data-side="${sideKey}"][data-lane="${laneIdx}"]`), 'WARD', 'buff');
    return 0;
  }
  creature.hp -= amount;
  const el = document.querySelector(`.card[data-side="${sideKey}"][data-lane="${laneIdx}"]`);
  floater(el, `−${amount}`, 'dmg');
  if (el) el.classList.add('shake');
  if (sourceKey === 'you') { S.stats.damage += amount; S.score += amount * 15; }
  if (creature.hp <= 0) {
    if (el) el.classList.add('dying');
    log(`<b>${byId[creature.id].name}</b> falls in lane ${laneIdx + 1}.`);
    if (sourceKey === 'you') { S.stats.slain++; S.score += 60; }
    S[sideKey].discard++;
    S.lanes[laneIdx][sideKey] = null;
  }
  return amount;
}
function damageHero(sideKey, amount, laneIdx) {
  // a Guard in that lane soaks 2 of it
  const guard = S.lanes[laneIdx] && S.lanes[laneIdx][sideKey];
  if (guard && byId[guard.id].kw.includes('guard') && amount > 0) {
    const soaked = Math.min(2, amount);
    amount -= soaked;
    log(`${byId[guard.id].name} <b>guards</b> — ${soaked} damage soaked.`);
  }
  if (amount <= 0) return;
  S[sideKey].hp -= amount;
  const badge = sideKey === 'foe' ? $('foe-badge') : $('player-bar');
  floater(badge, `−${amount} ♥`, 'dmg');
  const hpEl = $(sideKey === 'foe' ? 'foe-hp' : 'you-hp').parentElement;
  hpEl.classList.remove('hurt'); void hpEl.offsetWidth; hpEl.classList.add('hurt');
  sfx.hero();
  if (sideKey === 'foe') { S.stats.damage += amount; S.score += amount * 25; }
}
async function combatPhase(attackerKey) {
  const defenderKey = attackerKey === 'you' ? 'foe' : 'you';
  for (let laneIdx = 0; laneIdx < 3; laneIdx++) {
    if (S.over) return;
    const attacker = S.lanes[laneIdx][attackerKey];
    if (!attacker) continue;
    const atk = effectiveAtk(attackerKey, laneIdx);
    const el = document.querySelector(`.card[data-side="${attackerKey}"][data-lane="${laneIdx}"]`);
    if (el) el.classList.add(attackerKey === 'you' ? 'lunge-up' : 'lunge-down');
    sfx.hit();
    await sleep(300);
    const defender = S.lanes[laneIdx][defenderKey];
    if (defender) {
      const defCard = byId[defender.id];
      const swift = byId[attacker.id].kw.includes('swift');
      const pierce = byId[attacker.id].kw.includes('pierce');
      // Swift strikes first: a swift defender hits before a non-swift
      // attacker (that hit replaces its retaliation, it is not extra).
      // A swift attacker already strikes first; swift vs swift cancels.
      let defenderStruck = false;
      if (defCard.kw.includes('swift') && !swift) {
        defenderStruck = true;
        log(`${defCard.name}'s <b>Swift</b> strikes first.`);
        await sleep(220);
        damageCreature(attackerKey, laneIdx, effectiveAtk(defenderKey, laneIdx), defenderKey);
        if (defCard.kw.includes('bloom')) healHero(defenderKey, 1);
      }
      if (S.lanes[laneIdx][attackerKey]) { // attacker survived to strike
        const before = defender.hp;
        damageCreature(defenderKey, laneIdx, atk, attackerKey);
        if (pierce && before > 0 && atk > before) damageHero(defenderKey, atk - before, laneIdx);
        if (byId[attacker.id].kw.includes('bloom')) healHero(attackerKey, 1);
        // retaliation, unless it died or already struck first
        const stillThere = S.lanes[laneIdx][defenderKey];
        if (stillThere && !defenderStruck) {
          await sleep(220);
          damageCreature(attackerKey, laneIdx, effectiveAtk(defenderKey, laneIdx), defenderKey);
          if (defCard.kw.includes('bloom')) healHero(defenderKey, 1);
        }
      }
    } else {
      damageHero(defenderKey, atk, laneIdx);
      if (byId[attacker.id].kw.includes('bloom')) healHero(attackerKey, 1);
      log(`${byId[attacker.id].name} strikes ${defenderKey === 'foe' ? 'Morvain' : 'you'} for <b>${atk}</b>.`);
    }
    render();
    await sleep(320);
    if (checkEnd()) return;
  }
}
function healHero(sideKey, amount) {
  if (S[sideKey].hp >= S[sideKey].maxHp) return;
  S[sideKey].hp = Math.min(S[sideKey].maxHp, S[sideKey].hp + amount);
  if (sideKey === 'you') S.stats.healed += amount;
  floater(sideKey === 'foe' ? $('foe-badge') : $('player-bar'), `+${amount} ♥`, 'heal');
}
function checkEnd() {
  if (S.over) return true;
  if (S.foe.hp <= 0 || S.you.hp <= 0) {
    S.over = true;
    const won = S.foe.hp <= 0 && S.you.hp > 0;
    if (won) S.score += 500 + S.you.hp * 20;
    setTimeout(() => showEnd(won), 650);
    return true;
  }
  return false;
}
function showEnd(won) {
  const panel = document.querySelector('.end-panel');
  panel.classList.toggle('lost', !won);
  $('end-glyph').textContent = won ? '✦' : '☾';
  $('end-title').textContent = won ? 'Victory — the lanterns hold' : 'Defeat — the ash prevails';
  $('end-text').textContent = won
    ? `Morvain's regency crumbles after ${S.turn} turns. Cindervale keeps its light for one more winter, Keeper.`
    : `Your lantern gutters out on turn ${S.turn}. Morvain bows, almost kindly. Shuffle up and duel again.`;
  $('end-stats').innerHTML =
    `<div><b>${S.score}</b>score</div><div><b>${S.turn}</b>turns</div>` +
    `<div><b>${S.stats.slain}</b>foes slain</div><div><b>${S.stats.damage}</b>damage dealt</div>` +
    `<div><b>${Math.max(0, S.you.hp)} ♥</b>lantern left</div>`;
  $('end-screen').classList.remove('hidden');
  if (won) sfx.win(); else sfx.lose();
  render();
}

/* ---------------- opponent AI ---------------- */
function aiChoosePlays() {
  const skill = DIFFS[difficulty].aiSkill;
  const plays = [];
  let energy = S.foe.energy;
  const hand = [...S.foe.hand];
  const emptyLanes = () => [0, 1, 2].filter(l => !S.lanes[l].foe &&
    !plays.some(p => p.kind === 'creature' && p.lane === l));
  // score a candidate play; higher is better for Morvain
  function value(cardId, lane) {
    const c = byId[cardId];
    let v = c.cost * 2 + rand() * (1 - skill) * 8;
    if (c.kind === 'creature') {
      v += c.atk * 1.6 + c.hp;
      const target = S.lanes[lane].you;
      if (target) {
        if (c.atk >= target.hp) v += 6;                    // clean kill
        if (effectiveAtk('you', lane) >= c.hp && !c.kw.includes('ward')) v -= 3;
      } else v += 4;                                       // open lane hits hero
      // kinship with a neighbour already standing
      for (const d of [-1, 1]) {
        const n = S.lanes[lane + d] && S.lanes[lane + d].foe;
        if (n && byId[n.id].suit === c.suit) v += 2.5;
      }
      if (c.kw.includes('guard') && S.foe.hp <= 10) v += 4;
    } else if (c.dmg) {
      const target = S.lanes[lane].you;
      if (target && c.dmg >= target.hp) v += 7;
      else if (!target && S.you.hp <= c.dmg + 2) v += 9;   // reach for lethal
      else v -= 2;
    } else if (c.heal) {
      const target = S.lanes[lane].foe;
      v += target && target.hp <= target.maxHp - 3 ? 4 : -4;
    } else if (c.buff) {
      v += S.lanes[lane].foe ? 4 : -4;
    }
    return v;
  }
  let guard = 0;
  while (guard++ < 8) {
    let best = null;
    hand.forEach((cardId, handIdx) => {
      const c = byId[cardId];
      if (c.cost > energy) return;
      const lanes = c.kind === 'creature' ? emptyLanes() : [0, 1, 2];
      for (const lane of lanes) {
        const v = value(cardId, lane);
        if (!best || v > best.v) best = { cardId, handIdx, lane, v, kind: c.kind };
      }
    });
    if (!best || best.v < 2.5) break;
    plays.push(best);
    energy -= byId[best.cardId].cost;
    hand.splice(best.handIdx, 1);
  }
  return plays;
}
async function foeTurn() {
  S.phase = 'foe';
  banner("Morvain's turn");
  render();
  await sleep(750);
  S.foe.energyCap = Math.min(DIFFS[difficulty].foeEnergyCap, S.foe.energyCap + (S.turn > 1 ? 1 : 0));
  S.foe.energy = S.foe.energyCap;
  drawCards(S.foe, 1);
  render();
  await sleep(450);
  for (const play of aiChoosePlays()) {
    if (S.over) return;
    const idx = S.foe.hand.indexOf(play.cardId);
    if (idx < 0) continue;
    const c = byId[play.cardId];
    if (c.cost > S.foe.energy) continue;
    S.foe.energy -= c.cost;
    S.foe.hand.splice(idx, 1);
    if (c.kind === 'creature') {
      if (S.lanes[play.lane].foe) continue;
      S.lanes[play.lane].foe = makeCreature(play.cardId);
      log(`Morvain summons <b>${c.name}</b> to lane ${play.lane + 1}.`);
      sfx.play();
      render();
      const el = document.querySelector(`.card[data-side="foe"][data-lane="${play.lane}"]`);
      if (el) el.classList.add('played-in');
    } else {
      castSpell('foe', play.cardId, play.lane);
      render();
    }
    await sleep(650);
    if (checkEnd()) return;
  }
  await combatPhase('foe');
  if (S.over) return;
  // back to the player
  S.turn++;
  S.you.energyCap = Math.min(6, S.you.energyCap + 1);
  S.you.energy = S.you.energyCap;
  drawCards(S.you, 1);
  S.phase = 'player';
  S.selected = -1;
  banner(`Turn ${S.turn} — your move`);
  log(`<b>Turn ${S.turn}.</b> Energy ${S.you.energyCap}.`);
  render();
  const handCards = document.querySelectorAll('#hand .card');
  if (handCards.length) handCards[handCards.length - 1].classList.add('dealt');
}
async function endTurn() {
  if (busy || S.phase !== 'player' || S.over) return;
  busy = true;
  S.selected = -1;
  banner('Your creatures strike');
  render();
  await sleep(500);
  await combatPhase('you');
  busy = false;
  if (!S.over) { busy = true; await foeTurn(); busy = false; render(); }
}

/* ---------------- input ---------------- */
document.addEventListener('keydown', e => {
  if (!$('help-screen').classList.contains('hidden')) {
    if (e.key === 'Escape' || e.key.toLowerCase() === 'h') $('help-screen').classList.add('hidden');
    return;
  }
  if (!$('title-screen').classList.contains('hidden')) {
    if (e.key === 'Enter' || e.key === ' ') startDuel();
    return;
  }
  if (!$('end-screen').classList.contains('hidden')) {
    if (e.key === 'Enter') { $('end-screen').classList.add('hidden'); startDuel(); }
    return;
  }
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '6') onHandClick(Number(k) - 1);
  else if (e.key === 'ArrowLeft') { S.aimedLane = Math.max(0, S.aimedLane - 1); render(); }
  else if (e.key === 'ArrowRight') { S.aimedLane = Math.min(2, S.aimedLane + 1); render(); }
  else if (e.key === 'Enter') { if (S.selected >= 0 && legalLane(S.aimedLane)) playSelected(S.aimedLane); }
  else if (e.key === ' ') { e.preventDefault(); endTurn(); }
  else if (e.key === 'Escape') { S.selected = -1; render(); }
  else if (k === 'h') $('help-screen').classList.remove('hidden');
  else if (k === 'm') toggleMute();
});
function toggleMute() {
  muted = !muted;
  $('mute-btn').textContent = muted ? '✕' : '♪';
}
$('end-turn').addEventListener('click', endTurn);
$('mute-btn').addEventListener('click', toggleMute);
$('help-btn').addEventListener('click', () => $('help-screen').classList.remove('hidden'));
$('help-close').addEventListener('click', () => $('help-screen').classList.add('hidden'));
document.querySelectorAll('.diff').forEach(btn => {
  btn.addEventListener('click', () => {
    difficulty = btn.dataset.diff;
    document.querySelectorAll('.diff').forEach(b => b.classList.toggle('selected', b === btn));
    sfx.pick();
  });
});
function startDuel() {
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  $('log').innerHTML = '';
  newDuel();
  render();
  banner('Turn 1 — your move');
}
$('start-btn').addEventListener('click', startDuel);
$('again-btn').addEventListener('click', startDuel);
$('menu-btn').addEventListener('click', () => {
  $('end-screen').classList.add('hidden');
  $('title-screen').classList.remove('hidden');
});

/* ---------------- ember particles ---------------- */
function emberLoop() {
  const cv = $('embers'), ctx = cv.getContext('2d');
  let W, H;
  const resize = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
  resize(); addEventListener('resize', resize);
  const motes = Array.from({ length: 70 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.2,
    s: 0.0004 + Math.random() * 0.0012, drift: (Math.random() - 0.5) * 0.0006,
    hue: 18 + Math.random() * 30,
  }));
  (function frame() {
    ctx.clearRect(0, 0, W, H);
    for (const m of motes) {
      m.y -= m.s; m.x += m.drift + Math.sin(m.y * 22) * 0.0004;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      ctx.beginPath();
      ctx.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${m.hue}, 95%, 65%, 0.55)`;
      ctx.shadowColor = 'rgba(255,140,60,.9)'; ctx.shadowBlur = 9;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  })();
}

/* ---------------- boot + screenshot states ----------------
   ?shot=title|play|win|loss&seed=N renders a fixed, real game
   state so screenshots are honest renders of this code.      */
function boot() {
  emberLoop();
  // title screen fan of three showcase cards
  const fan = $('title-cards');
  ['pyre-knight', 'leviathan', 'elder-oak'].forEach(id => fan.appendChild(cardEl(id, '')));
  newDuel();
  render();
  const shot = params.get('shot');
  if (shot === 'play' || shot === 'win' || shot === 'loss') {
    $('title-screen').classList.add('hidden');
    stageMidGame();
    if (shot === 'win') { S.foe.hp = 0; S.score += 940; S.over = true; render(); showEnd(true); }
    if (shot === 'loss') { S.you.hp = 0; S.over = true; render(); showEnd(false); }
  }
}
function stageMidGame() {
  // a lively mid-duel board, built through the same state the game uses
  S.turn = 5;
  S.you.hp = 17; S.foe.hp = 13; S.score = 640;
  S.you.energyCap = 5; S.you.energy = 3;
  S.you.hand = ['magma-titan', 'rose-duelist', 'flare', 'crystal-owl'];
  S.foe.hand = ['ash-hound', 'rune-golem', 'surge', 'briar-cub'];
  S.lanes[0].you = makeCreature('pyre-knight');
  S.lanes[0].foe = makeCreature('stone-sentry'); S.lanes[0].foe.hp = 3;
  S.lanes[1].you = makeCreature('elder-oak'); S.lanes[1].you.hp = 5;
  S.lanes[1].foe = makeCreature('storm-eel');
  S.lanes[2].you = makeCreature('ember-fox');
  S.lanes[2].foe = makeCreature('reef-lancer'); S.lanes[2].foe.hp = 2;
  S.selected = 2; S.aimedLane = 2; // Lantern Flare selected, aimed at lane 3
  S.stats = { played: 7, damage: 19, slain: 3, healed: 2 };
  $('log').innerHTML = '';
  log('Morvain summons <b>Reef Lancer</b> to lane 3.');
  log('Your <b>Pyre Knight</b> pierces for <b>2</b>.');
  log('<b>Turn 5.</b> Energy 5.');
  render();
}
boot();
