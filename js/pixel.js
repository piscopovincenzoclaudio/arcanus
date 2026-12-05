// Arcanus — arena in pixel art al centro del tavolo.
// Ogni giocatore ha il suo personaggio in piedi accanto al mazzo: respira, avanza quando è il suo turno,
// esulta, barcolla. Gli sprite sono disegnati qui, pixel per pixel (16×24), e animati a fotogrammi.

import { PAUSE } from './engine.js';

const W = 16, H = 24;
const BASE_PAL = {
  k: '#2a1a10', s: '#e8b48a', S: '#b97d58', e: '#1a0d08', b: '#6b4a1e', p: '#7a4e24',
  g: '#e6c97a', l: '#7f9a3e', w: '#f4ead2', m: '#c3cbd3', M: '#7a8490', r: '#b3362c', y: '#f0d060',
};
// metà sinistra di ogni riga: viene specchiata per ottenere la figura intera
const HALF = [
  '......kk', '.....khh', '....khhh', '....khss', '....kses', '....ksss', '.....kSs', '......ks',
  '....kktt', '...kttTt', '..ksktTt', '..ksktTt', '..ksktTt', '..kskbbb', '..kskttT', '...kktTt',
  '....kttT', '....kttt', '....ktTt', '....kkkk', '.....ks.', '.....ks.', '.....kp.', '....kkp.',
];
const mirror = (h) => h + h.split('').reverse().join('');
const grid = (rows) => rows.map((r) => r.split(''));
const clone = (g) => g.map((r) => r.slice());
const set = (g, x, y, c) => { if (y >= 0 && y < H && x >= 0 && x < W) g[y][x] = c; };

function base() { return grid(HALF.map(mirror)); }
function bob(g) { // respiro: busto giù di un pixel
  const o = clone(g);
  for (let y = 18; y >= 1; y--) o[y] = g[y - 1].slice();
  o[0] = '.'.repeat(W).split('');
  return o;
}
function armUp(g, side) { // side: 1 = destra dello schermo, -1 = sinistra
  const o = clone(g);
  const xs = side > 0 ? [12, 13, 14] : [3, 2, 1];
  for (let y = 10; y <= 15; y++) { set(o, xs[1], y, '.'); set(o, xs[0], y, y === 15 ? 'k' : '.'); }
  for (let y = 10; y <= 15; y++) set(o, side > 0 ? 11 : 4, y, 'k');
  for (let y = 3; y <= 9; y++) { set(o, xs[0], y, 'k'); set(o, xs[1], y, 's'); set(o, xs[2], y, 'k'); }
  set(o, xs[1], 2, 'k');
  return o;
}
function hit(g) { // spinto indietro: occhi chiusi, inclinato
  const o = grid(Array(H).fill('.'.repeat(W)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = x + (y < 12 ? 1 : 0); if (sx < W) o[y][x] = g[y][sx]; }
  for (let x = 0; x < W; x++) if (o[4][x] === 'e') o[4][x] = 'k';
  return o;
}
function yawn(g) { const o = clone(g); for (let x = 0; x < W; x++) { if (o[4][x] === 'e') o[4][x] = 'k'; } set(o, 7, 6, 'e'); set(o, 8, 6, 'e'); return o; }

// accessori per riconoscere i personaggi
const ACC = {
  laurel(g) { for (const [x, y] of [[4, 2], [11, 2], [5, 1], [10, 1], [4, 3], [11, 3]]) set(g, x, y, 'l'); set(g, 7, 0, 'l'); set(g, 8, 0, 'l'); },
  goldLaurel(g) { for (const [x, y] of [[4, 2], [11, 2], [5, 1], [10, 1], [4, 3], [11, 3]]) set(g, x, y, 'g'); },
  helmet(g) { for (let y = 1; y <= 3; y++) for (let x = 4; x <= 11; x++) if (g[y][x] === 'h') g[y][x] = y === 3 ? 'M' : 'm'; for (let x = 6; x <= 9; x++) set(g, x, 0, 'r'); set(g, 7, -1, 'r'); },
  beard(g) { for (const [x, y] of [[5, 5], [10, 5], [6, 6], [9, 6], [7, 6], [8, 6], [6, 7], [9, 7]]) if (g[y][x] !== 'k') set(g, x, y, 'h'); set(g, 7, 7, 'h'); set(g, 8, 7, 'h'); },
  hood(g) { for (let y = 1; y <= 7; y++) { set(g, 3, y, 'h'); set(g, 12, y, 'h'); } for (let y = 0; y <= 2; y++) for (let x = 4; x <= 11; x++) if (g[y][x] !== 'k') g[y][x] = 'h'; },
  stripe(g) { for (let y = 8; y <= 18; y++) { if (g[y][6] === 't' || g[y][6] === 'T') g[y][6] = 'r'; } },
  sash(g) { for (let y = 8; y <= 12; y++) { const x = 6 + (y - 8); if (g[y][x] === 't' || g[y][x] === 'T') g[y][x] = 'g'; } },
};
export const LOOKS = {
  Valerius: { t: '#9c2f2a', T: '#6e1f1c', h: '#3b2618', acc: ['laurel'] },
  Flavius: { t: '#3f6ea8', T: '#2b4c78', h: '#2a1c12', acc: ['sash'] },
  Gaius: { t: '#6b2f73', T: '#4a1f50', h: '#4a3020', acc: ['goldLaurel', 'sash'] },
  Claudius: { t: '#ece2c8', T: '#c9bb98', h: '#5a3a22', acc: ['stripe'] },
  Annius: { t: '#4a4038', T: '#2f2822', h: '#3a302a', acc: ['hood'] },
  Iulius: { t: '#4f7a3a', T: '#355428', h: '#1e140c', acc: ['laurel'] },
  Severus: { t: '#8a3a2e', T: '#5e2820', h: '#2a1c12', acc: ['helmet'] },
  Vitellius: { t: '#c08a30', T: '#8e6420', h: '#6a4428', acc: ['beard'] },
  Gladiator: { t: '#a8322a', T: '#74221d', h: '#2a1c12', acc: ['helmet'] },
};

function framesFor(look) {
  const g0 = base(); look.acc.forEach((a) => ACC[a](g0));
  return {
    idle: [g0, bob(g0)],
    act: [armUp(g0, 1), armUp(bob(g0), 1)],
    cheer: [armUp(armUp(g0, 1), -1), armUp(armUp(bob(g0), 1), -1)],
    hit: [hit(g0)],
    yawn: [yawn(g0), yawn(bob(g0))],
  };
}
// gladiatore: spada e scudo
function gladiatorFrames() {
  const L = LOOKS.Gladiator, f = framesFor(L);
  const sword = (g, up) => { const o = clone(g); if (up) { for (let y = 0; y <= 3; y++) set(o, 13, y, 'm'); set(o, 12, 3, 'g'); set(o, 14, 3, 'g'); } else { for (let x = 11; x <= 15; x++) set(o, x, 12, 'm'); set(o, 11, 11, 'g'); set(o, 11, 13, 'g'); } return o; };
  const shield = (g) => { const o = clone(g); for (let y = 9; y <= 15; y++) for (let x = 0; x <= 3; x++) set(o, x, y, (x === 0 || x === 3 || y === 9 || y === 15) ? 'k' : (x + y) % 3 ? 'r' : 'g'); return o; };
  return { idle: [shield(sword(f.idle[0], false)), shield(sword(f.idle[1], false))], slash: [shield(sword(f.act[0], true)), shield(sword(f.idle[0], false))] };
}

const sheetCache = new Map();
function sheet(name, frames, pal) {
  if (sheetCache.has(name)) return sheetCache.get(name);
  const order = Object.keys(frames); let n = 0; const index = {};
  for (const k of order) { index[k] = n; n += frames[k].length; }
  const c = document.createElement('canvas'); c.width = W * n; c.height = H;
  const x2 = c.getContext('2d'); let fx = 0;
  for (const k of order) for (const g of frames[k]) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = g[y][x]; const col = pal[ch]; if (ch !== '.' && col) { x2.fillStyle = col; x2.fillRect(fx * W + x, y, 1, 1); } }
    fx++;
  }
  const out = { url: c.toDataURL(), n, index, counts: Object.fromEntries(order.map((k) => [k, frames[k].length])) };
  sheetCache.set(name, out);
  return out;
}

class Sprite {
  constructor(parent, name, frames, pal) {
    this.sh = sheet(name, frames, pal);
    this.el = document.createElement('div'); this.el.className = 'px-sprite';
    this.el.innerHTML = '<i class="px-shadow"></i><b class="px-img"></b>';
    this.img = this.el.querySelector('.px-img');
    this.img.style.backgroundImage = `url(${this.sh.url})`;
    parent.appendChild(this.el);
    this.anim = 'idle'; this.f = 0; this.once = null; this.scale = 3;
  }
  size(S) { this.scale = S; this.img.style.width = W * S + 'px'; this.img.style.height = H * S + 'px'; this.img.style.backgroundSize = `${W * S * this.sh.n}px ${H * S}px`; this.el.style.width = W * S + 'px'; this.el.style.height = H * S + 'px'; this.draw(); }
  at(x, yFeet) { this.x = x; this.y = yFeet; this.el.style.transform = `translate(${Math.round(x - (W * this.scale) / 2)}px, ${Math.round(yFeet - H * this.scale)}px)`; }
  play(anim, ms = 900) { if (!(anim in this.sh.index)) return; this.once = { anim, until: performance.now() + ms }; this.f = 0; this.draw(); }
  loop(anim) { if (anim in this.sh.index) this.anim = anim; }
  tick() {
    if (this.once && performance.now() > this.once.until) this.once = null;
    this.f++; this.draw();
  }
  draw() {
    const a = this.once ? this.once.anim : this.anim;
    const k = this.sh.index[a] + (this.f % this.sh.counts[a]);
    this.img.style.backgroundPosition = `${-k * W * this.scale}px 0`;
  }
  remove() { this.el.remove(); }
}

export class Arena {
  constructor(ui) {
    this.ui = ui; this.sprites = []; this.el = null;
    this.timer = setInterval(() => { if (!PAUSE.on) this.tick(); }, 280);
  }
  mount(plane) {
    if (this.el) return;
    this.el = document.createElement('div'); this.el.id = 'arena';
    plane.insertBefore(this.el, plane.querySelector('#cards'));
  }
  build(players) {
    this.mount(this.ui.plane);
    this.sprites.forEach((s) => s.remove());
    this.el.querySelectorAll('.px-floor, .px-name').forEach((x) => x.remove());
    this.sprites = players.map((p) => {
      const look = LOOKS[p.character] || LOOKS.Valerius;
      const s = new Sprite(this.el, p.character, framesFor(look), { ...BASE_PAL, ...look });
      s.el.dataset.idx = p.idx;
      return s;
    });
    this.active = null; this.turnT0 = 0;
  }
  // posizione: ai lati di mazzo e scarti, piedi alla base delle carte centrali (schermo largo);
  // in fila sotto le carte centrali (schermo stretto)
  layout() {
    const ui = this.ui, L = ui.L, g = ui.game; if (!L || !g || !this.sprites.length) return;
    const C = L.center, cardH = C.cw * 1.383, feet = C.cy + cardH;
    const n = this.sprites.length;
    // ordine del giro a partire da me: io, poi gli altri in senso orario
    const order = []; for (let k = 0; k < n; k++) order.push((ui.me + k) % n);
    const leftEdge = C.deck.x - 18, rightEdge = C.drawn.x + C.cw + 18;
    let S = Math.max(2, Math.min(5, Math.round((cardH * 0.72) / H)));
    const sideRoomL = leftEdge - (L.portrait ? 12 : (L.sideLeft || L.W * 0.2)), sideRoomR = (L.portrait ? L.W - 12 : (L.sideRight || L.W * 0.8)) - rightEdge;
    const half = Math.ceil(n / 2);
    // scala più grande che entra ai lati (fino alla misura ideale)
    const fit = (room, k) => (k ? Math.floor((room / k - 14) / W) : 99);
    S = Math.min(S, fit(sideRoomL, half), fit(sideRoomR, n - half));
    if (!L.portrait && S >= 3) {
      const left = order.slice(0, half), right = order.slice(half);
      left.forEach((i, k) => this.sprites[i].size(S) || this.sprites[i].at(leftEdge - (W * S) / 2 - k * (W * S + 14), feet));
      right.forEach((i, k) => this.sprites[i].size(S) || this.sprites[i].at(rightEdge + (W * S) / 2 + k * (W * S + 14), feet));
    } else {
      const gap = 10;
      const fitW = Math.floor((L.W - 40 - (n - 1) * gap) / (n * W));
      let y;
      if (L.portrait) {
        // telefono: nella fascia libera tra mazzo/scarti e la barra delle richieste, il più grandi possibile
        const top = feet + 14, bot = L.H - (L.promptBottom || 0) - 70;
        S = Math.max(Math.min(3, fitW), Math.min(6, fitW, Math.floor((bot - top) / (H + 2))));
        y = Math.round(top + (bot - top + H * S) / 2);
      } else {
        S = Math.max(2, Math.min(4, fitW, Math.round((cardH * 0.6) / H)));
        y = feet + 12 + H * S;
      }
      const tot = n * W * S + (n - 1) * gap;
      order.forEach((i, k) => { this.sprites[i].size(S); this.sprites[i].at(L.W / 2 - tot / 2 + (W * S) / 2 + k * (W * S + gap), y); });
    }
    this.sprites.forEach((s, i) => s.el.classList.toggle('active', i === this.active));
  }
  tick() {
    const now = performance.now();
    this.sprites.forEach((s, i) => {
      // chi aspetta troppo sbadiglia
      if (i === this.active && now - this.turnT0 > 12000 && !s.once && Math.random() < 0.15) s.play('yawn', 1400);
      s.tick();
    });
    this.glad?.tick();
  }
  setActive(i) { this.active = i; this.turnT0 = performance.now(); this.sprites.forEach((s, k) => s.el.classList.toggle('active', k === i)); }
  play(i, anim, ms) { const s = this.sprites[i]; if (!s) return; s.play(anim, ms); if (anim === 'hit') { s.el.classList.remove('shake'); void s.el.offsetWidth; s.el.classList.add('shake'); } }
  cheer(list) { list.forEach((i) => this.play(i, 'cheer', 2200)); }

  // effetto Gladiator: entra nell'arena, colpisce tre volte e saluta chi l'ha giocato
  async gladiator(actor, wait, sfx, sparks) {
    const L = this.ui.L; if (!L) return;
    const a = this.sprites[actor];
    const S = (a?.scale || 3) + 1;
    const gl = new Sprite(this.el, 'Gladiator', gladiatorFrames(), { ...BASE_PAL, ...LOOKS.Gladiator });
    gl.el.classList.add('glad'); gl.size(S);
    const C = L.center, feet = (a?.y ?? C.cy + C.cw * 1.383) + 18;
    const tx = a ? a.x + (a.x < L.W / 2 ? 1 : -1) * W * S * 0.55 : L.W / 2;
    const fromX = a && a.x < L.W / 2 ? -W * S : L.W + W * S;
    gl.at(fromX, feet); this.glad = gl;
    await new Promise((r) => requestAnimationFrame(r));
    gl.el.style.transition = 'transform .7s steps(7)';
    gl.at(tx, feet); await wait(750);
    gl.el.style.transition = '';
    for (let k = 0; k < 3; k++) {
      gl.play('slash', 260); sfx('clash'); sparks?.(tx + W * S * 0.4, feet - H * S * 0.75); await wait(330);
    }
    a && this.play(actor, 'cheer', 1400);
    gl.loop('idle'); await wait(700);
    gl.el.style.transition = 'transform .6s steps(6), opacity .6s'; gl.el.style.opacity = '0'; gl.at(fromX, feet);
    await wait(600);
    gl.remove(); this.glad = null;
  }
  clear() { this.sprites.forEach((s) => s.remove()); this.sprites = []; this.glad?.remove(); this.glad = null; }
}

// =================== EFFETTI IN PIXEL ART ===================
// Sprite di dimensioni libere: righe di caratteri (vedi PAL), più fotogrammi per animazione.
const FX_PAL = {
  ...BASE_PAL, G: '#8d8780', D: '#5c5650', P: '#e6a3a3', W: '#f6f1e6', O: '#d9d2c4', B: '#3a2a1e', F: '#7a5230', f: '#a87444',
  L: '#ff8a1e', R: '#ffd23a', V: '#5a4636', v: '#3c2e24', E: '#6fb3a4', C: '#c9a227', c: '#8a6a14', n: '#2c2c3a', N: '#4a4a5e',
  t: '#a8322a', T: '#74221d', h: '#2a1c12', u: '#3f6ea8', U: '#2b4c78', q: '#4f7a3a', Q: '#355428', z: '#6b2f73', Z: '#4a1f50',
};
const S_ = (rows) => rows.map((r) => r.split(''));
function pad(g, w, h) { // centra la figura in una tela w×h (piedi in basso)
  const gh = g.length, gw = g[0].length, o = Array.from({ length: h }, () => Array(w).fill('.'));
  const ox = Math.floor((w - gw) / 2), oy = h - gh;
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (g[y][x] !== '.') o[oy + y][ox + x] = g[y][x];
  return o;
}
const FXDEF = {};
FXDEF.rat = { w: 12, h: 7, frames: { run: [S_([
  '......kk.k..', '..kkkkGGkGk.', '.kGGGGGGGGek', 'PkGGGGGGGGGk', 'P.kGGGGGGkk.', '...k.k..k.k.', '............']), S_([
  '......kk.k..', '..kkkkGGkGk.', '.kGGGGGGGGek', 'PkGGGGGGGGGk', '.PkGGGGGGkk.', '..k.k..k.k..', '............'])] } };
FXDEF.cat = { w: 14, h: 10, frames: {
  walk: [S_(['..........k.k.', '.........kWkWk', 'k........kWeWk', 'Wk.......kWWWk', '.WkkkkkkkkWWk.', '..kWWGWWGWWk..', '..kWWWWWWWWk..', '..kWkWkkWkWk..', '..kk.k..k.kk..', '..............']),
         S_(['..........k.k.', '.........kWkWk', 'k........kWeWk', 'Wk.......kWWWk', '.WkkkkkkkkWWk.', '..kWWGWWGWWk..', '..kWWWWWWWWk..', '..kWkkWWkkWk..', '...kk.kk.kk...', '..............'])],
  pounce: [S_(['..............', '..........k.k.', 'Wk.......kWkWk', '.WkkkkkkkkWeWk', '..kWWGWWGWWWWk', '.kWWWWWWWWWWk.', 'kWk.......kWk.', 'k...........k.', '..............', '..............'])],
} };
FXDEF.eye = { w: 18, h: 10, frames: {
  look: [S_(['......kkkkkk......', '...kkWWWWWWWWkk...', '.kkWWWWnnnnWWWWkk.', 'kWWWWWnNEENnWWWWWk', 'kWWWWWnEkkEnWWWWWk', 'kWWWWWnNEENnWWWWWk', '.kkWWWWnnnnWWWWkk.', '...kkWWWWWWWWkk...', '......kkkkkk......', '..................'])],
  blink: [S_(['..................', '..................', '..................', '.kkkkkkkkkkkkkkkk.', 'kkkkkkkkkkkkkkkkkk', '.kkkkkkkkkkkkkkkk.', '..................', '..................', '..................', '..................'])],
} };
FXDEF.coin = { w: 6, h: 6, frames: { spin: [S_(['.kkkk.', 'kCRRCk', 'kRCcRk', 'kRccRk', 'kCRRCk', '.kkkk.']), S_(['..kk..', '.kRCk.', '.kCck.', '.kRck.', '.kCRk.', '..kk..'])] } };
FXDEF.chest = { w: 14, h: 11, frames: {
  shut: [S_(['..............', '..............', '.kkkkkkkkkkkk.', 'kFFFFFFFFFFFFk', 'kFfffffffffFFk', 'kkkkkkCCkkkkkk', 'kFFFFFkkFFFFFk', 'kFfffffffffffk', 'kFfffffffffffk', 'kFFFFFFFFFFFFk', '.kkkkkkkkkkkk.']), S_(['..............', '..............', '.kkkkkkkkkkkk.', 'kFFFFFFFFFFFFk', 'kFfffffffffFFk', 'kkkkkkCCkkkkkk', 'kFFFFFkkFFFFFk', 'kFfffffffffffk', 'kFfffffffffffk', 'kFFFFFFFFFFFFk', '.kkkkkkkkkkkk.'])],
  open: [S_(['.kkkkkkkkkkkk.', 'kFFFFFFFFFFFFk', 'kkkkkkkkkkkkkk', 'kRCRCRCRCRCRCk', 'kCRCRCRCRCRCRk', 'kkkkkkCCkkkkkk', 'kFFFFFkkFFFFFk', 'kFfffffffffffk', 'kFfffffffffffk', 'kFFFFFFFFFFFFk', '.kkkkkkkkkkkk.'])],
} };
FXDEF.shield = { w: 14, h: 16, frames: { up: [S_([
  '..kkkkkkkkkk..', '.kttttttttttk.', 'kttCCCCCCCCttk', 'ktCtttttttCtk.', 'ktCtWWWWtCttk.', 'ktCtWkkWtCttk.', 'ktCttWWttCttk.', 'ktCtttttttCttk', 'kttCttttttCttk', 'kttCttttttCttk', '.kttCttttCttk.', '.kttCttttCttk.', '..kttCCCCttk..', '...kttttttk...', '....kkkkkk....', '..............'].map((r) => (r + '..').slice(0, 14)))] } };
FXDEF.volcano = { w: 30, h: 24, frames: {
  rumble: [S_([
    '..............................', '..............................', '..............................', '..............................', '..............................', '..............................',
    '............kkkkkk............', '...........kLLLLLLk...........', '..........kVLLLLLLVk..........', '.........kVVVLLLLVVVk.........', '........kVVVVVLLVVVVVk........', '.......kVVVvVVVVVVvVVVk.......',
    '......kVVVvvVVVVVVvvVVVk......', '.....kVVVvvVVVLVVVVvvVVVk.....', '....kVVVvvVVVVLLVVVVvvVVVk....', '...kVVVvvVVVVVVLVVVVVvvVVVk...', '..kVVVvvVVVVVVVVVVVVVVvvVVVk..', '.kVVVvvVVVVVVVVVVVVVVVVvvVVVk.',
    'kVVVvvVVVVVVVVVVVVVVVVVVvvVVVk', 'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', '..............................', '..............................', '..............................', '..............................'])],
  erupt: [S_([
    '..........R..LL..R............', '.......L..LRRLLRRL..L..........', '.........LRRRRRRRRL.....L......', '....L.....LRRRRRRL..L..........', '..........LLRRRRLL.............', '...........LLRRLL..............',
    '............kLLLLk............', '...........kLRRRRLk...........', '..........kVLRRRRLVk..........', '.........kVVVLLLLVVVk.........', '........kVVVVVLLVVVVVk........', '.......kVVVvVVLLVVvVVVk.......',
    '......kVVVvvVVVLVVVvvVVVk.....', '.....kVVVvvVVVLLVVVVvvVVVk....', '....kVVVvvVVVVLLVVVVvvVVVk....', '...kVVVvvVVVVVVLLVVVVvvVVVk...', '..kVVVvvVVVVVVVVLVVVVVvvVVVk..', '.kVVVvvVVVVVVVVVVLVVVVVvvVVVk.',
    'kVVVvvVVVVVVVVVVVVVVVVVVvvVVVk', 'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk', '..............................', '..............................', '..............................', '..............................'].map((r) => r.padEnd(30, '.').slice(0, 30)))],
} };
// personaggi a figura intera per gli effetti: stessa base dei giocatori, con oggetti in mano
function humanFrames(look, extra = {}) {
  const f = framesFor(look);
  const withItem = (fr, fn) => fr.map((g) => { const o = clone(g); fn(o); return o; });
  const out = { idle: f.idle, act: f.act, cheer: f.cheer, hit: f.hit };
  if (extra.axe) { out.act = withItem(f.act, (o) => { for (let y = 0; y <= 4; y++) set(o, 13, y, 'b'); for (const [x, y] of [[12, 0], [14, 0], [12, 1], [14, 1], [15, 1]]) set(o, x, y, 'm'); }); }
  if (extra.horns) { for (const k of Object.keys(out)) out[k] = withItem(out[k], (o) => { set(o, 3, 1, 'W'); set(o, 12, 1, 'W'); set(o, 3, 0, 'W'); set(o, 12, 0, 'W'); }); }
  if (extra.dagger) { out.act = withItem(f.act, (o) => { for (let y = 0; y <= 2; y++) set(o, 13, y, 'm'); set(o, 12, 3, 'k'); set(o, 14, 3, 'k'); }); }
  if (extra.scroll) { out.act = withItem(f.act, (o) => { for (let x = 11; x <= 15; x++) { set(o, x, 1, 'W'); set(o, x, 2, 'O'); } set(o, 11, 1, 'k'); set(o, 15, 1, 'k'); }); }
  if (extra.sack) { for (const k of ['idle']) out[k] = withItem(out[k], (o) => { for (let y = 13; y <= 19; y++) for (let x = 0; x <= 2; x++) set(o, x, y, y === 13 || x === 0 ? 'k' : 'f'); }); out.act = withItem(f.act, (o) => { set(o, 13, 2, 'C'); set(o, 13, 1, 'R'); }); }
  if (extra.shieldSpear) {
    const sp = (o) => { for (let y = 9; y <= 16; y++) for (let x = 0; x <= 3; x++) set(o, x, y, (x === 0 || x === 3 || y === 9 || y === 16) ? 'k' : (y === 12 ? 'C' : 't')); };
    out.idle = withItem(f.idle, (o) => { sp(o); for (let y = 2; y <= 19; y++) set(o, 13, y, 'b'); set(o, 13, 1, 'm'); set(o, 13, 0, 'm'); });
    out.act = withItem(f.act, (o) => { sp(o); for (let x = 9; x <= 15; x++) set(o, x, 3, 'b'); set(o, 15, 2, 'm'); set(o, 15, 4, 'm'); });
  }
  if (extra.bowl) { out.idle = withItem(f.idle, (o) => { for (let x = 12; x <= 15; x++) set(o, x, 16, 'F'); set(o, 12, 15, 'k'); set(o, 15, 15, 'k'); }); out.act = withItem(f.hit, (o) => { for (let x = 11; x <= 14; x++) set(o, x, 17, 'F'); }); }
  return out;
}
const HUMANS = {
  barbarian: (col) => ({ look: { t: col, T: '#3b2a1c', h: '#c8732a', acc: ['beard', 'helmet'] }, extra: { axe: 1, horns: 1 } }),
  senator: () => ({ look: LOOKS.Claudius, extra: { scroll: 1 } }),
  conspirator: () => ({ look: { t: '#2e2a30', T: '#1c1a1e', h: '#26222a', acc: ['hood'] }, extra: { dagger: 1 } }),
  merchant: (col) => ({ look: { t: col, T: '#3a2a1e', h: '#3b2618', acc: ['sash'] }, extra: { sack: 1 } }),
  beggar: () => ({ look: { t: '#7a6a52', T: '#5a4c3a', h: '#6a6a6a', acc: ['beard', 'hood'] }, extra: { bowl: 1 } }),
  citizen: (col) => ({ look: { t: col, T: '#3a2a1e', h: '#2a1c12', acc: [] }, extra: {} }),
  legionary: (col) => ({ look: { t: col, T: '#3a1a14', h: '#2a1c12', acc: ['helmet'] }, extra: { shieldSpear: 1 } }),
};

class FxSprite {
  constructor(parent, key, frames, w, h, pal) {
    this.w = w; this.h = h;
    const norm = {}; for (const [k, fr] of Object.entries(frames)) norm[k] = fr.map((g) => (g.length === h && g[0].length === w ? g : pad(g, w, h)));
    const cacheKey = 'fx:' + key;
    let sh = sheetCache.get(cacheKey);
    if (!sh) {
      const order = Object.keys(norm); let n = 0; const index = {};
      for (const k of order) { index[k] = n; n += norm[k].length; }
      const c = document.createElement('canvas'); c.width = w * n; c.height = h; const x2 = c.getContext('2d'); let fx = 0;
      for (const k of order) for (const g of norm[k]) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const col = pal[g[y][x]]; if (g[y][x] !== '.' && col) { x2.fillStyle = col; x2.fillRect(fx * w + x, y, 1, 1); } } fx++; }
      sh = { url: c.toDataURL(), n, index, counts: Object.fromEntries(order.map((k) => [k, norm[k].length])) };
      sheetCache.set(cacheKey, sh);
    }
    this.sh = sh; this.anim = Object.keys(norm)[0]; this.f = 0;
    this.el = document.createElement('div'); this.el.className = 'px-sprite px-fx';
    this.el.innerHTML = '<i class="px-shadow"></i><b class="px-img"></b>';
    this.img = this.el.querySelector('.px-img'); this.img.style.backgroundImage = `url(${sh.url})`;
    parent.appendChild(this.el);
  }
  size(S) { this.S = S; const { w, h } = this; this.img.style.width = w * S + 'px'; this.img.style.height = h * S + 'px'; this.img.style.backgroundSize = `${w * S * this.sh.n}px ${h * S}px`; this.el.style.width = w * S + 'px'; this.el.style.height = h * S + 'px'; this.draw(); return this; }
  at(x, y) { this.x = x; this.y = y; this.el.style.transform = `translate(${Math.round(x - (this.w * this.S) / 2)}px, ${Math.round(y - this.h * this.S)}px)`; return this; }
  face(left) { this.img.style.transform = left ? 'scaleX(-1)' : ''; return this; }
  set(anim) { if (anim in this.sh.index) { this.anim = anim; this.f = 0; this.draw(); } return this; }
  tick() { this.f++; this.draw(); }
  draw() { const k = this.sh.index[this.anim] + (this.f % this.sh.counts[this.anim]); this.img.style.backgroundPosition = `${-k * this.w * this.S}px 0`; }
  async go(x, y, ms, steps) { this.el.style.transition = `transform ${ms}ms steps(${steps || Math.max(3, Math.round(ms / 90))})`; this.at(x, y); await new Promise((r) => setTimeout(r, ms)); this.el.style.transition = ''; return this; }
  hide(ms = 300) { this.el.style.transition = `opacity ${ms}ms steps(3)`; this.el.style.opacity = '0'; setTimeout(() => this.remove(), ms + 20); }
  remove() { this.el.remove(); }
}

Arena.prototype.fx = function (kind, arg) {
  this.mount(this.ui.plane);
  if (!this.fxEl || !this.fxEl.isConnected) { this.fxEl = document.createElement('div'); this.fxEl.id = 'arena-fx'; this.ui.plane.appendChild(this.fxEl); }
  let s;
  if (FXDEF[kind]) { const d = FXDEF[kind]; s = new FxSprite(this.fxEl, kind, d.frames, d.w, d.h, FX_PAL); }
  else { const hdef = HUMANS[kind](arg); const fr = humanFrames(hdef.look, hdef.extra); s = new FxSprite(this.fxEl, kind + ':' + (arg || ''), fr, W, H, { ...FX_PAL, ...hdef.look }); }
  (this.fxs ||= new Set()).add(s);
  const rm = s.remove.bind(s); s.remove = () => { this.fxs.delete(s); rm(); };
  return s;
};
// le figure degli effetti si animano anche loro col ticker dell'arena
const _tick = Arena.prototype.tick;
Arena.prototype.tick = function () { _tick.call(this); this.fxs?.forEach((s) => s.tick()); };
const _clear = Arena.prototype.clear;
Arena.prototype.clear = function () { _clear.call(this); this.fxs?.forEach((s) => s.remove()); };
Arena.prototype.scale = function () { return (this.sprites[0]?.scale || 3) + 1; };
Arena.prototype.posOf = function (i) { const s = this.sprites[i]; return s ? { x: s.x, y: s.y } : null; };

// coreografie: ctx = { name, p, players, stage:{x,y}, W, wait, sfx, burst(type,x,y,n,opts), quake(on) }
Arena.prototype.choreo = async function (ctx) {
  const { name, p, players, stage: St, wait, sfx, burst } = ctx;
  const S = this.scale(), L = this.ui.L;
  const near = (i, dx = 0) => { const q = this.posOf(i); return q ? { x: q.x + dx, y: q.y } : St; };
  const hitAll = (list) => list.forEach((i) => this.play(i, 'hit', 1100));
  switch (name) {
    case 'Pestis': {
      sfx('squeak'); burst('miasma', St.x, St.y - 20, 30, { speed: 90, spread: 70 });
      const runs = [];
      players.forEach((i, k) => {
        for (let r = 0; r < 2; r++) {
          const rat = this.fx('rat').size(S - 1).at(St.x + (r ? 12 : -12), St.y);
          const T = near(i, r ? 14 : -14);
          rat.face(T.x < St.x);
          runs.push(wait(k * 160 + r * 240).then(() => rat.go(T.x, T.y + 6, 900)).then(() => { this.play(i, 'hit', 900); rat.hide(); }));
        }
      });
      setTimeout(() => sfx('squeak'), 600);
      await Promise.all(runs); await wait(300); return;
    }
    case 'Feles': {
      sfx('meow');
      const cat = this.fx('cat').size(S).at(-40, St.y).set('walk');
      await cat.go(St.x, St.y, 900);
      for (const i of players) {
        const T = near(i); cat.face(T.x < cat.x).set('pounce'); sfx('hiss');
        await cat.go(T.x, T.y, 380, 4); this.play(i, 'hit', 900); burst('dust', T.x, T.y - 10, 10, { speed: 80 });
        cat.set('walk'); await wait(160);
      }
      cat.face(false); await cat.go(L.W + 60, St.y, 800); cat.remove(); return;
    }
    case 'Barbari': {
      sfx('horn'); sfx('roar');
      const cols = ['#6b4a2a', '#4a5a2a', '#5a2a2a', '#3a3a4a'];
      const bs = players.map((i, k) => { const fromL = k % 2 === 0; const b = this.fx('barbarian', cols[k % 4]).size(S).at(fromL ? -40 : L.W + 40, St.y); b.face(!fromL); return { b, fromL }; });
      await Promise.all(bs.map(({ b }, k) => b.go(St.x + (k - (bs.length - 1) / 2) * this.ui.L.W * 0.06, St.y, 900)));
      for (let r = 0; r < 2; r++) { bs.forEach(({ b }) => b.set('act')); sfx('clash'); burst('ember', St.x, St.y - 30, 18, { speed: 160 }); await wait(320); bs.forEach(({ b }) => b.set('idle')); await wait(160); }
      hitAll(players); sfx('rumble');
      await Promise.all(bs.map(({ b, fromL }) => b.face(fromL).go(fromL ? L.W + 40 : -40, St.y, 900)));
      bs.forEach(({ b }) => b.remove()); return;
    }
    case 'Gladiator': return this.gladiator(p, wait, sfx, (x, y) => burst('spark', x, y, 24, { speed: 150 }));
    case 'Pompeii': {
      sfx('rumble'); ctx.quake?.(true);
      const v = this.fx('volcano').size(S + 1).at(St.x, St.y + 60);
      await v.go(St.x, St.y, 700, 6);
      await wait(300); v.set('erupt'); sfx('boom');
      for (let k = 0; k < 4; k++) { burst('ember', St.x, St.y - v.h * v.S * 0.9, 30, { speed: 260 }); await wait(260); }
      hitAll(players); ctx.quake?.(false);
      await wait(400); await v.go(St.x, St.y + 80, 600, 5); v.remove(); return;
    }
    case 'ResPublica': {
      sfx('choir');
      const ss = [-1, 0, 1].map((d) => this.fx('senator').size(S).at(St.x + d * W * S * 1.3, St.y + 40));
      ss.forEach((s) => { s.el.style.opacity = '0'; });
      await wait(30); ss.forEach((s) => { s.el.style.transition = 'opacity .4s steps(4)'; s.el.style.opacity = '1'; });
      await Promise.all(ss.map((s, k) => s.go(s.x, St.y, 500)));
      for (let r = 0; r < 2; r++) { ss.forEach((s, k) => s.set(k === 1 || r ? 'act' : 'idle')); await wait(450); }
      this.cheer(players); burst('magic', St.x, St.y - 60, 30, { speed: 140 });
      await wait(600); ss.forEach((s) => s.hide(400)); await wait(420); return;
    }
    case 'Oculus': case 'Manifestum': {
      sfx('whisper');
      const e = this.fx('eye').size(S + (name === 'Manifestum' ? 1 : 0)).at(St.x, St.y - 30);
      e.el.style.opacity = '0'; await wait(30); e.el.style.transition = 'opacity .35s steps(4)'; e.el.style.opacity = '1';
      for (let k = 0; k < 3; k++) { await wait(420); e.set('blink'); await wait(140); e.set('look'); }
      burst('magic', St.x, St.y - 60, 26, { speed: 130 });
      p != null && this.play(p, 'act', 900);
      await wait(300); e.hide(350); await wait(360); return;
    }
    case 'Coniuratio': {
      sfx('whisper');
      const fromL = p != null && near(p).x < St.x;
      const c = this.fx('conspirator').size(S).at(fromL ? -40 : L.W + 40, St.y).face(!fromL);
      await c.go(St.x, St.y, 900);
      for (let k = 0; k < 2; k++) { c.set('act'); sfx('stab'); burst('spark', St.x + (fromL ? 20 : -20), St.y - 50, 14, { speed: 120 }); await wait(300); c.set('idle'); await wait(200); }
      c.face(fromL); await c.go(fromL ? -40 : L.W + 40, St.y, 700); c.remove(); return;
    }
    case 'Negotium': {
      sfx('coins');
      const a = this.fx('merchant', '#2f6b8a').size(S).at(-40, St.y), b = this.fx('merchant', '#8a2a3a').size(S).at(L.W + 40, St.y).face(true);
      await Promise.all([a.go(St.x - W * S * 0.8, St.y, 900), b.go(St.x + W * S * 0.8, St.y, 900)]);
      for (let k = 0; k < 2; k++) { a.set('act'); b.set('act'); sfx('coins'); burst('gold', St.x, St.y - 50, 16, { speed: 120 }); await wait(380); a.set('idle'); b.set('idle'); await wait(200); }
      await Promise.all([a.face(true).go(-40, St.y, 800), b.face(false).go(L.W + 40, St.y, 800)]); a.remove(); b.remove(); return;
    }
    case 'Tributum': {
      sfx('coins');
      const ch = this.fx('chest').size(S).at(St.x, St.y);
      await wait(350); ch.set('open'); sfx('chime');
      const T = p != null ? near(p) : St;
      const coins = [];
      for (let k = 0; k < 6; k++) {
        const cn = this.fx('coin').size(S).at(St.x, St.y - 30);
        coins.push(wait(k * 120).then(async () => { await cn.go(St.x + (T.x - St.x) * 0.5, Math.min(St.y, T.y) - 90, 300, 3); await cn.go(T.x, T.y - 20, 300, 3); sfx('coin'); cn.remove(); }));
      }
      await Promise.all(coins); p != null && this.play(p, 'cheer', 1200);
      await wait(300); ch.hide(300); await wait(320); return;
    }
    case 'Trepidatio': {
      sfx('crowd');
      const cols = ['#3f6ea8', '#a8322a', '#4f7a3a', '#c08a30'];
      const cs = cols.map((c, k) => this.fx('citizen', c).size(S - 1).at(St.x + (k - 1.5) * W * S * 0.9, St.y));
      for (let r = 0; r < 3; r++) {
        await Promise.all(cs.map((c, k) => { const nx = St.x + (Math.random() - 0.5) * W * S * 5; c.face(nx < c.x); c.set(r % 2 ? 'hit' : 'cheer'); return c.go(nx, St.y + (Math.random() - 0.5) * 20, 380, 4); }));
      }
      hitAll(players.filter((i) => i !== p));
      cs.forEach((c) => c.hide(300)); await wait(320); return;
    }
    case 'Mendicus': {
      const bg = this.fx('beggar').size(S).at(-40, St.y);
      await bg.go(St.x, St.y, 1200, 10);
      bg.set('act'); sfx('whisper'); await wait(500);
      const cn = this.fx('coin').size(S).at(St.x + 40, St.y - 120); await cn.go(St.x + 20, St.y - 30, 400, 4); sfx('coin'); cn.remove();
      bg.set('idle'); await wait(300); await bg.go(-40, St.y, 900); bg.remove(); return;
    }
    default: await wait(400);
  }
};

// Oppositio: scudo che compare davanti a chi si oppone
Arena.prototype.shieldAt = async function (i, wait, sfx, burst) {
  const S = this.scale(); const q = this.posOf(i) || { x: this.ui.L.W / 2, y: this.ui.stage().y };
  const s = this.fx('shield').size(S).at(q.x, q.y + 4);
  s.el.style.opacity = '0'; await wait(20); s.el.style.transition = 'opacity .25s steps(3)'; s.el.style.opacity = '1';
  sfx('shield'); burst('magic', q.x, q.y - 40, 30, { speed: 160 }); this.play(i, 'act', 900);
  await wait(700); s.hide(300); await wait(320);
};

// Guerra: due legionari si scontrano al centro
Arena.prototype.war = async function (a, d, aCol, dCol, center, wait, sfx, burst) {
  const S = this.scale(), L = this.ui.L;
  const fa = this.fx('legionary', aCol).size(S).at(-40, center.y), fd = this.fx('legionary', dCol).size(S).at(L.W + 40, center.y).face(true);
  this.play(a, 'act', 900); this.play(d, 'act', 900);
  await Promise.all([fa.go(center.x - W * S * 0.7, center.y, 900), fd.go(center.x + W * S * 0.7, center.y, 900)]);
  return {
    async clash() { fa.set('act'); fd.set('act'); sfx('clash'); burst('spark', center.x, center.y - H * S * 0.6, 24, { speed: 180 }); await wait(260); fa.set('idle'); fd.set('idle'); await wait(120); },
    async end(winnerIsA) {
      const win = winnerIsA ? fa : fd, lose = winnerIsA ? fd : fa;
      lose.set('hit'); win.set('cheer'); await wait(900);
      lose.hide(300); await win.go(win.x, center.y - 10, 300, 3); await wait(300); win.hide(300); await wait(320);
    },
  };
};
