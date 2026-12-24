import * as S from './seiten.js';
import { oeffne, schliesse } from './buchung.js';

const inhalt = document.getElementById('inhalt'), menue = document.getElementById('menue'), kopf = document.getElementById('kopf');
const SEITEN = { '': [S.start, 'Start'], spiele: [S.spiele, 'Spiele'], team: [S.teamSeite, 'Team'], arena: [S.arenaSeite, 'Uber Arena'], impressum: [S.impressum, 'Impressum'], datenschutz: [S.datenschutz, 'Datenschutz'], bildnachweis: [S.bildnachweis, 'Bildnachweis'] };
let erste = true;
function menueZu() { kopf.classList.remove('offen'); menue.setAttribute('aria-expanded', 'false'); }
function route() {
  const [, seite = '', id] = location.hash.split('/'); menueZu();
  if (seite === 'tickets') { if (!inhalt.firstChild) inhalt.innerHTML = S.start(); document.title = 'Tickets, Eisbären Berlin (Konzept)'; oeffne(id); erste = false; return; }
  schliesse(); const [f, t] = SEITEN[seite] || SEITEN['']; inhalt.innerHTML = f(); document.title = `${t}, Eisbären Berlin (Konzept)`;
  document.querySelectorAll('#nav a').forEach((a) => (a.hash === '#/' + seite && seite ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  document.body.classList.toggle('mitheld', !SEITEN[seite] || !seite); scrollTo(0, 0); if (!erste) inhalt.focus({ preventScroll: true }); erste = false;
}
menue.addEventListener('click', () => { const an = kopf.classList.toggle('offen'); menue.setAttribute('aria-expanded', an); });
document.querySelector('.sprung').addEventListener('click', (e) => { e.preventDefault(); inhalt.focus(); inhalt.scrollIntoView(); });
inhalt.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (!b) return; document.querySelectorAll('[data-f]').forEach((x) => x.setAttribute('aria-pressed', x === b)); document.getElementById('liste').classList.toggle('nurheim', b.dataset.f === 'heim'); });
addEventListener('hashchange', route); route();
