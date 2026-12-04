{
const PAL = { bg: '#F3F3EF', surface: '#FFFFFF', ink: '#0B0B0B', muted: '#66665F', line: '#E3E3DC', accent: '#C6F135', on: '#0B0B0B', atext: '#4A6500', soft: '#EFFBC9', alt: '#0B0B0B', altOn: '#C6F135', map: '#EBEBE6', park: '#DDE8D2', water: '#D2E0E8' };

const SEV = { 'sev-high': '#E5484D', 'sev-mid': '#F2811D', 'sev-low': '#E2A800', 'sev-done': '#2EA66B' };

const F = [
  { id: 'unbounded', name: 'Unbounded + Onest', head: 'Unbounded', body: 'Onest', sub: 'Кең · батыл' },
  { id: 'geologica', name: 'Geologica', head: 'Geologica', body: 'Geologica', sub: 'Жол белгісі сияқты' },
  { id: 'manrope', name: 'Manrope', head: 'Manrope', body: 'Manrope', sub: 'Геометриялық · заманауи' },
  { id: 'golos', name: 'Golos Text', head: 'Golos Text', body: 'Golos Text', sub: 'Мемлекеттік сервис' },
  { id: 'rubik', name: 'Rubik', head: 'Rubik', body: 'Rubik', sub: 'Жұмсақ · достық' },
  { id: 'exo', name: 'Exo 2 + Onest', head: 'Exo 2', body: 'Onest', sub: 'Техно · футуристік' }
];

const PINS = [
  [150, 120, 'sev-high', 13], [62, 72, 'sev-mid', 10], [250, 156, 'sev-low', 10],
  [205, 88, 'sev-high', 10], [104, 168, 'sev-mid', 10], [272, 52, 'sev-done', 9]
];

const list = document.getElementById('list');
const stage = document.getElementById('stage');
const pins = document.getElementById('pins');
const copyBtn = document.getElementById('copy');

Object.entries(PAL).forEach(([k, v]) => stage.style.setProperty('--p-' + k, v));
Object.entries(SEV).forEach(([k, v]) => stage.style.setProperty('--' + k, v));

pins.innerHTML = PINS.map(([x, y, k, r]) => `
  <circle class="pin-halo" cx="${x}" cy="${y}" r="${r * 2.2}" fill="var(--${k})"/>
  <circle class="pin" cx="${x}" cy="${y}" r="${r}" fill="var(--${k})"/>`).join('');

const stack = n => `"${n}", system-ui, sans-serif`;

list.innerHTML = F.map(f => `
  <button class="opt" role="radio" data-id="${f.id}">
    <span class="opt-top">
      <span class="opt-name" style="font-family:${stack(f.head).replace(/"/g, "'")};font-weight:700">Ақылды Қызылорда</span>
      <span class="opt-sub">${f.name} · ${f.sub}</span>
    </span>
  </button>`).join('');

let current = F[0];
try {
  current = F.find(f => f.id === localStorage.getItem('font')) || F[0];
} catch (e) {}

const apply = f => {
  current = f;
  stage.style.setProperty('--f-head', stack(f.head));
  stage.style.setProperty('--f-body', stack(f.body));
  list.querySelectorAll('.opt').forEach(b => b.setAttribute('aria-checked', b.dataset.id === f.id));
  copyBtn.textContent = 'CSS көшіру';
  try { localStorage.setItem('font', f.id); } catch (e) {}
};

list.addEventListener('click', e => {
  const b = e.target.closest('.opt');
  if (b) apply(F.find(f => f.id === b.dataset.id));
});

list.addEventListener('keydown', e => {
  if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  const i = F.indexOf(current);
  const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
  apply(F[(i + d + F.length) % F.length]);
  list.querySelector(`[data-id="${current.id}"]`).focus();
});

copyBtn.addEventListener('click', async () => {
  const fams = [...new Set([current.head, current.body])].map(n => 'family=' + n.replace(/ /g, '+') + ':wght@400;500;600;700').join('&');
  const css = `@import url('https://fonts.googleapis.com/css2?${fams}&display=swap');\n:root {\n  --font-head: ${stack(current.head)};\n  --font-body: ${stack(current.body)};\n}`;
  try {
    await navigator.clipboard.writeText(css);
    copyBtn.textContent = 'Көшірілді';
  } catch (e) {
    copyBtn.textContent = 'Көшіру мүмкін емес';
  }
});

apply(current);
}
