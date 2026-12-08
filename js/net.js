// Arcanus — trasporto di rete per il gioco online.
// Il PC di chi ospita tiene la partita; gli altri si collegano direttamente al suo browser (WebRTC via PeerJS).
// Il server pubblico di PeerJS serve solo a "presentare" i browser all'inizio: le mosse viaggiano da browser a browser.
// Per i test in locale (?net=bc) lo stesso protocollo passa su BroadcastChannel tra schede dello stesso browser.

const PREFIX = 'arcanus-v1-';
// STUN basta in casa/Wi-Fi. Sulle reti mobili (4G/5G) gli operatori usano NAT "stretti": serve un relay TURN
// che inoltri i dati quando il collegamento diretto non riesce.
// TURN_API: chiave gratuita di Metered (20 GB/mese) — https://dashboard.metered.ca/signup → "TURN Server" → API key.
const TURN_API = { app: '', key: '' }; // es. { app: 'arcanus', key: 'abc123…' }
const STUN = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  { urls: 'stun:global.stun.twilio.com:3478' },
];
// relay pubblico di riserva (senza account, best-effort)
const OPEN_RELAY = [
  { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' },
];
let iceCache = null;
function iceConfig() {
  if (iceCache) return iceCache;
  iceCache = (async () => {
    let turn = OPEN_RELAY;
    if (TURN_API.app && TURN_API.key) {
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 4000);
        const r = await fetch(`https://${TURN_API.app}.metered.live/api/v1/turn/credentials?apiKey=${TURN_API.key}`, { signal: ctl.signal });
        clearTimeout(t);
        if (r.ok) { const list = await r.json(); if (Array.isArray(list) && list.length) turn = list; }
      } catch { /* resta il relay di riserva */ }
    }
    return { iceServers: [...STUN, ...turn] };
  })();
  return iceCache;
}

export const useBC = () => new URLSearchParams(location.search).get('net') === 'bc';

// codice partita: 5 caratteri facili da dettare (niente 0/O, 1/I)
export function makeCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += A[Math.floor(Math.random() * A.length)];
  return s;
}
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

// connessione astratta: send / onMessage / onClose / close
function wrapConn(sendFn, closeFn) {
  const c = { _msg: [], _close: [], open: true };
  c.send = (obj) => { if (c.open) try { sendFn(obj); } catch { /* canale chiuso */ } };
  c.onMessage = (fn) => c._msg.push(fn);
  c.onClose = (fn) => c._close.push(fn);
  c._emit = (obj) => c._msg.forEach((f) => f(obj));
  c._closed = () => { if (!c.open) return; c.open = false; c._close.forEach((f) => f()); };
  c.close = () => { try { closeFn(); } catch {} c._closed(); };
  return c;
}

// ---------- PeerJS ----------
let peerLib = null;
function loadPeer() {
  if (window.Peer) return Promise.resolve(window.Peer);
  if (peerLib) return peerLib;
  peerLib = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = new URL('./vendor/peerjs.min.js', import.meta.url).href;
    s.onload = () => (window.Peer ? res(window.Peer) : rej(new Error('PeerJS non caricato')));
    s.onerror = () => rej(new Error('Impossibile caricare il modulo di rete'));
    document.head.appendChild(s);
  });
  return peerLib;
}

function peerError(e) {
  const t = e?.type || '';
  if (t === 'unavailable-id') return 'Codice già in uso: riprova.';
  if (t === 'peer-unavailable') return 'Partita non trovata: controlla il codice o chiedi a chi ospita se è ancora aperta.';
  if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'Connessione al servizio di rete non riuscita. Controlla internet e riprova.';
  if (t === 'browser-incompatible') return 'Questo browser non supporta il gioco online.';
  return 'Errore di rete' + (t ? ` (${t})` : '') + '.';
}

async function peerHost(code, onConnect) {
  const [Peer, config] = await Promise.all([loadPeer(), iceConfig()]);
  return new Promise((resolve, reject) => {
    const peer = new Peer(PREFIX + code, { config, debug: 0 });
    let opened = false;
    const revive = () => { if (!peer.destroyed && peer.disconnected) { try { peer.reconnect(); } catch {} } };
    // telefono: cambiando app (es. WhatsApp per mandare il codice) la pagina viene sospesa; al ritorno ci si ripresenta
    const onVis = () => { if (document.visibilityState === 'visible') revive(); };
    document.addEventListener('visibilitychange', onVis);
    addEventListener('online', revive);
    peer.on('open', () => { opened = true; resolve({ close: () => { document.removeEventListener('visibilitychange', onVis); removeEventListener('online', revive); peer.destroy(); } }); });
    peer.on('error', (e) => { if (!opened) reject(new Error(peerError(e))); else console.warn('peer', e.type); });
    // se cade solo il collegamento al server di presentazione, le partite in corso continuano: ci si ricollega
    peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(revive, 1500); });
    peer.on('connection', (dc) => {
      dc.on('open', () => {
        const c = wrapConn((o) => dc.send(o), () => dc.close());
        dc.on('data', (d) => c._emit(d));
        dc.on('close', () => c._closed());
        dc.on('error', () => c._closed());
        onConnect(c);
      });
    });
  });
}

const NO_ANSWER = 'La partita non risponde. Chi ospita deve tenere aperta la pagina del gioco (se ospita da telefono, non deve cambiare app). Riprova tra poco.';
const NO_ROUTE = 'Le due reti non riescono a collegarsi (succede spesso in 4G). Riprova, oppure collegatevi al Wi-Fi.';

async function peerJoin(code) {
  const [Peer, config] = await Promise.all([loadPeer(), iceConfig()]);
  return new Promise((resolve, reject) => {
    const peer = new Peer({ config, debug: 0 });
    let done = false, iceFailed = false;
    const fail = (msg) => { if (done) return; done = true; clearTimeout(to); try { peer.destroy(); } catch {} reject(new Error(msg)); };
    const to = setTimeout(() => fail(iceFailed ? NO_ROUTE : NO_ANSWER), 10000);
    peer.on('error', (e) => fail(peerError(e)));
    peer.on('open', () => {
      const dc = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
      // se il collegamento diretto fallisce lo diciamo subito, senza aspettare il timeout
      const watchIce = () => {
        const pc = dc.peerConnection;
        if (!pc) return setTimeout(watchIce, 200);
        pc.addEventListener('iceconnectionstatechange', () => {
          if (pc.iceConnectionState === 'failed') { iceFailed = true; fail(NO_ROUTE); }
        });
      };
      watchIce();
      dc.on('open', () => {
        if (done) return; done = true; clearTimeout(to);
        const c = wrapConn((o) => dc.send(o), () => { dc.close(); peer.destroy(); });
        dc.on('data', (d) => c._emit(d));
        dc.on('close', () => { c._closed(); try { peer.destroy(); } catch {} });
        dc.on('error', () => c._closed());
        resolve(c);
      });
    });
  });
}

// ---------- stanza a messaggi (BroadcastChannel in locale, MQTT come riserva su internet) ----------
// Stesso protocollo: ogni messaggio ha "to" ('host' o l'id dell'amico). Il canale MQTT passa da un server
// pubblico via WebSocket: funziona su qualunque rete (anche 4G) quando il collegamento diretto non riesce.
function roomHost(ch, onConnect) {
  const conns = new Map();
  ch.onmsg((m, via) => {
    if (!m || m.to !== 'host') return;
    if (m.k === 'open') {
      const cid = m.cid;
      conns.get(cid)?._closed();
      const c = wrapConn((o) => via.post({ to: cid, k: 'data', d: o }), () => via.post({ to: cid, k: 'bye' }));
      conns.set(cid, c);
      via.post({ to: cid, k: 'opened' });
      onConnect(c);
    } else if (m.k === 'data') conns.get(m.cid)?._emit(m.d);
    else if (m.k === 'bye') { conns.get(m.cid)?._closed(); conns.delete(m.cid); }
  });
  return { close: () => { conns.forEach((c) => c.close()); ch.close(); } };
}
function roomJoin(ch, cid, ms) {
  return new Promise((resolve, reject) => {
    let c = null;
    const to = setTimeout(() => { ch.close(); reject(new Error('Partita non trovata: controlla il codice.')); }, ms);
    ch.onmsg((m) => {
      if (!m || m.to !== cid) return;
      if (m.k === 'opened' && !c) {
        clearTimeout(to);
        c = wrapConn((o) => ch.post({ to: 'host', cid, k: 'data', d: o }), () => { ch.post({ to: 'host', cid, k: 'bye' }); ch.close(); });
        addEventListener('pagehide', () => c.close());
        resolve(c);
      } else if (m.k === 'data') c?._emit(m.d);
      else if (m.k === 'bye') c?._closed();
    });
    ch.post({ to: 'host', cid, k: 'open' });
  });
}
const newCid = () => Math.random().toString(36).slice(2, 10);

function bcChannel(code) {
  const ch = new BroadcastChannel('arcanus-' + code);
  const api = { post: (m) => ch.postMessage(m), onmsg: (fn) => { ch.onmessage = ({ data }) => fn(data, api); }, close: () => ch.close() };
  return api;
}

const BROKERS = new URLSearchParams(location.search).get('mqtt')?.split(',') || [   // ?mqtt=… solo per i test
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://broker.emqx.io:8084/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];
let mqttLib = null;
const loadMqtt = () => (mqttLib ||= import('./vendor/mqtt.esm.js').then((m) => m.connect || m.default?.connect));
const topic = (code, who) => `arcanus-v1/${code}/${who === 'host' ? 'h' : who}`;

// un client MQTT su un server; me = 'host' oppure l'id dell'amico
async function mqttChannel(url, code, me, ms = 6000) {
  const connect = await loadMqtt();
  return new Promise((resolve, reject) => {
    const cl = connect(url, { clientId: 'arc-' + newCid(), clean: true, connectTimeout: ms, reconnectPeriod: 2000, keepalive: 30 });
    let fn = null, ok = false;
    const to = setTimeout(() => { if (!ok) { cl.end(true); reject(new Error('mqtt timeout')); } }, ms);
    cl.on('message', (_t, buf) => { try { fn?.(JSON.parse(buf.toString()), api); } catch {} });
    const api = {
      url,
      post: (m) => cl.publish(topic(code, m.to), JSON.stringify(m), { qos: 1 }),
      onmsg: (f) => { fn = f; },
      close: () => { try { cl.end(true); } catch {} },
    };
    cl.on('connect', () => {
      if (ok) return;
      cl.subscribe(topic(code, me), { qos: 1 }, (err) => {
        if (err) { clearTimeout(to); cl.end(true); reject(err); return; }
        ok = true; clearTimeout(to); resolve(api);
      });
    });
  });
}
// chi ospita ascolta su tutti i server raggiungibili; risponde su quello da cui arriva l'amico
async function mqttHost(code, onConnect) {
  const chans = (await Promise.allSettled(BROKERS.map((u) => mqttChannel(u, code, 'host')))).filter((r) => r.status === 'fulfilled').map((r) => r.value);
  if (!chans.length) throw new Error('mqtt non raggiungibile');
  const merged = { onmsg: (f) => chans.forEach((c) => c.onmsg(f)), close: () => chans.forEach((c) => c.close()) };
  return roomHost(merged, onConnect);
}
async function mqttJoin(code) {
  for (const u of BROKERS) {
    const cid = newCid();
    let ch;
    try { ch = await mqttChannel(u, code, cid); } catch { continue; }
    try { return await roomJoin(ch, cid, 6000); } catch { /* prova il server successivo */ }
  }
  throw new Error(NO_ANSWER);
}

// ---------- scelta del trasporto ----------
function netHost(code, onConnect) {
  // collegamento diretto + riserva MQTT insieme: si parte appena uno dei due è pronto, l'altro si aggiunge dopo
  const rooms = [];
  let closed = false;
  const handle = { close: () => { closed = true; rooms.forEach((r) => { try { r.close(); } catch {} }); } };
  const add = (p) => p.then((r) => { if (closed) r.close(); else rooms.push(r); return r; });
  return Promise.any([add(peerHost(code, onConnect)), add(mqttHost(code, onConnect))])
    .then(() => handle)
    .catch((e) => { throw e.errors?.[0] || e; });
}
async function netJoin(code) {
  try { return await peerJoin(code); }
  catch (e) {
    console.warn('diretto non riuscito, passo alla riserva:', e.message);
    try { return await mqttJoin(code); }
    catch { throw e; }
  }
}

export const hostRoom = (code, onConnect) => (useBC() ? Promise.resolve(roomHost(bcChannel(code), onConnect)) : netHost(code, onConnect));
export const joinRoom = (code) => { if (useBC()) { const cid = newCid(); return roomJoin(bcChannel(code), cid, 3000); } return netJoin(code); };
