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
      S = Math.max(2, Math.min(4, Math.floor((L.W - 40 - (n - 1) * gap) / (n * W)), Math.round((cardH * 0.6) / H)));
      const tot = n * W * S + (n - 1) * gap;
      // schermo stretto: in fila sopra mazzo e scarti (sotto c'è la barra delle richieste)
      const y = L.portrait ? C.cy - 10 : feet + 10 + H * S;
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
