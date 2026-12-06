// Installazione come app sulla schermata Home (PWA).
// Android/Edge/Chrome: usa la richiesta nativa del browser. iPhone: Apple non la permette,
// quindi mostriamo i passaggi esatti del menu Condividi.
const $ = (s) => document.querySelector(s);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ua = navigator.userAgent;
const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isEdgeIOS = /EdgiOS/.test(ua), isChromeIOS = /CriOS/.test(ua), isFirefoxIOS = /FxiOS/.test(ua);
const isMobile = isIOS || /Android/.test(ua);

let deferred = null;

export function initInstall() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  const btn = $('#btn-install'); if (!btn) return;
  if (standalone()) return; // già installata
  if (isMobile) btn.classList.remove('hidden');
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; btn.classList.remove('hidden'); });
  window.addEventListener('appinstalled', () => { btn.classList.add('hidden'); deferred = null; });
  btn.addEventListener('click', async () => {
    if (deferred) { deferred.prompt(); const r = await deferred.userChoice.catch(() => null); if (r?.outcome === 'accepted') btn.classList.add('hidden'); deferred = null; return; }
    showHelp();
  });
  $('#ih-ok').addEventListener('click', () => $('#install-help').classList.add('hidden'));
  $('#install-help').addEventListener('click', (e) => { if (e.target.id === 'install-help') $('#install-help').classList.add('hidden'); });
}

function showHelp() {
  const share = '<span class="ih-ico" aria-label="Condividi">⬆︎</span>', dots = '<span class="ih-ico" aria-label="Menu">···</span>';
  let html;
  if (isIOS && (isEdgeIOS || isChromeIOS || isFirefoxIOS)) {
    html = `<ol>
      <li>Tocca ${share} <b>Condividi</b> (in ${isEdgeIOS ? 'Edge è nella barra in basso, oppure nel menu ' + dots : 'alto a destra, vicino all’indirizzo'}).</li>
      <li>Scorri l’elenco e scegli <b>Aggiungi alla schermata Home</b>.</li>
      <li>Tocca <b>Aggiungi</b>: l’icona di Arcanus compare tra le app.</li></ol>
      <p class="ih-note">Se non vedi la voce, apri questa pagina in Safari: lì c’è sempre.</p>`;
  } else if (isIOS) {
    html = `<ol>
      <li>In Safari tocca ${dots} in basso a destra (oppure direttamente ${share}).</li>
      <li>Tocca ${share} <b>Condividi</b>, poi scorri l’elenco verso il basso.</li>
      <li>Scegli <b>Aggiungi alla schermata Home</b> e tocca <b>Aggiungi</b>.</li></ol>
      <p class="ih-note">La voce non è nel menu principale ma nel foglio Condividi, in fondo, sotto le app. Si apre a tutto schermo come un’app.</p>`;
  } else {
    html = `<ol>
      <li>Apri il menu del browser ${dots} (o ⋮).</li>
      <li>Scegli <b>Installa app</b> oppure <b>Aggiungi a schermata Home</b>.</li></ol>
      <p class="ih-note">Se la voce non c’è, ricarica la pagina una volta e riprova.</p>`;
  }
  $('#ih-body').innerHTML = html;
  $('#install-help').classList.remove('hidden');
}
