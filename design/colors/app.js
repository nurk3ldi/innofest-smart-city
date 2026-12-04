{
const SEV = [
  { key: 'sev-high', name: 'Жоғары қауіп', c: '#E5484D' },
  { key: 'sev-mid', name: 'Орташа қауіп', c: '#F2811D' },
  { key: 'sev-low', name: 'Төмен қауіп', c: '#E2A800' },
  { key: 'sev-done', name: 'Шешілді', c: '#2EA66B' }
];

const P = [
  { id: 'dala', name: 'Дала күні', bg: '#FAF9F5', surface: '#FFFFFF', ink: '#16140F', muted: '#6E6A5E', line: '#ECE9E0', accent: '#F2B705', on: '#16140F', atext: '#8A6400', soft: '#FFF5D1', alt: '#16140F', altOn: '#F2B705', map: '#F2F0E8', park: '#E2EBD3', water: '#D3E6EA' },
  { id: 'bayraq', name: 'Көк байрақ', bg: '#F4FAFB', surface: '#FFFFFF', ink: '#082A31', muted: '#567278', line: '#DDECEF', accent: '#00AFCA', on: '#04262D', atext: '#007488', soft: '#DDF4F8', alt: '#FEC50C', altOn: '#3D2E00', map: '#EAF3F4', park: '#DCEEDB', water: '#BFE7EF' },
  { id: 'syr', name: 'Сырдария', bg: '#F6F3EC', surface: '#FFFFFF', ink: '#11221F', muted: '#66706A', line: '#E7E1D4', accent: '#0F5F5C', on: '#FFFFFF', atext: '#0F5F5C', soft: '#E1EEEA', alt: '#E6CF9C', altOn: '#3A2C0C', map: '#EEE9DD', park: '#DCE7CF', water: '#B9D9D3' },
  { id: 'signal', name: 'Сигнал', bg: '#F3F3EF', surface: '#FFFFFF', ink: '#0B0B0B', muted: '#66665F', line: '#E3E3DC', accent: '#C6F135', on: '#0B0B0B', atext: '#4A6500', soft: '#EFFBC9', alt: '#0B0B0B', altOn: '#C6F135', map: '#EBEBE6', park: '#DDE8D2', water: '#D2E0E8' },
  { id: 'kurish', name: 'Күріш алқабы', bg: '#F5F7EE', surface: '#FFFFFF', ink: '#15200F', muted: '#65705A', line: '#E3E8D6', accent: '#3E7C1F', on: '#FFFFFF', atext: '#3E7C1F', soft: '#E6F1DA', alt: '#EFE4BD', altOn: '#433A12', map: '#EDF0E2', park: '#CFE3B8', water: '#C9DFE4' },
  { id: 'qyzyl', name: 'Қызыл Орда', bg: '#FAF6F4', surface: '#FFFFFF', ink: '#24100F', muted: '#76615E', line: '#EEE4E1', accent: '#9E1B32', on: '#FFFFFF', atext: '#9E1B32', soft: '#F8E4E7', alt: '#E9C98B', altOn: '#3E2A06', map: '#F2ECE8', park: '#E1E9D5', water: '#D3E2E8' }
];

const TOKENS = [
  ['bg', 'Фон'], ['surface', 'Карточка'], ['ink', 'Мәтін'], ['muted', 'Қосымша мәтін'],
  ['line', 'Сызық'], ['accent', 'Акцент'], ['atext', 'Акцент мәтіні'], ['soft', 'Акцент фоны'], ['alt', 'Екінші түс']
];

const PINS = [
  [150, 120, 'sev-high', 13], [62, 72, 'sev-mid', 10], [250, 156, 'sev-low', 10],
  [205, 88, 'sev-high', 10], [104, 168, 'sev-mid', 10], [272, 52, 'sev-done', 9]
];

const list = document.getElementById('list');
const stage = document.getElementById('stage');
const tokens = document.getElementById('tokens');
const sevs = document.getElementById('sevs');
const pins = document.getElementById('pins');
const copyBtn = document.getElementById('copy');

let current = P[0];
try {
  const saved = localStorage.getItem('palette');
  current = P.find(p => p.id === saved) || P[0];
} catch (e) {}

list.innerHTML = P.map(p => `
  <button class="opt" role="radio" data-id="${p.id}">
    <span class="opt-top">${p.name}<small>${p.accent}</small></span>
    <span class="strip">
      <span style="background:${p.bg}"></span>
      <span style="background:${p.soft}"></span>
      <span class="a" style="background:${p.accent}"></span>
      <span style="background:${p.alt}"></span>
      <span style="background:${p.ink}"></span>
    </span>
  </button>`).join('');

sevs.innerHTML = SEV.map(s => `
  <div class="tk"><span class="sw" style="background:${s.c}"></span><b>${s.name}</b><code>${s.c}</code></div>`).join('');

pins.innerHTML = PINS.map(([x, y, k, r]) => `
  <circle class="pin-halo" cx="${x}" cy="${y}" r="${r * 2.2}" fill="var(--${k})"/>
  <circle class="pin" cx="${x}" cy="${y}" r="${r}" fill="var(--${k})"/>`).join('');

SEV.forEach(s => stage.style.setProperty('--' + s.key, s.c));

const apply = p => {
  current = p;
  Object.entries(p).forEach(([k, v]) => { if (k !== 'id' && k !== 'name') stage.style.setProperty('--p-' + k, v); });
  list.querySelectorAll('.opt').forEach(b => b.setAttribute('aria-checked', b.dataset.id === p.id));
  tokens.innerHTML = TOKENS.map(([k, n]) => `
    <div class="tk"><span class="sw" style="background:${p[k]}"></span><b>${n}</b><code>${p[k]}</code></div>`).join('');
  copyBtn.textContent = 'CSS көшіру';
  try { localStorage.setItem('palette', p.id); } catch (e) {}
};

list.addEventListener('click', e => {
  const b = e.target.closest('.opt');
  if (b) apply(P.find(p => p.id === b.dataset.id));
});

list.addEventListener('keydown', e => {
  if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  const i = P.indexOf(current);
  const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
  apply(P[(i + d + P.length) % P.length]);
  list.querySelector(`[data-id="${current.id}"]`).focus();
});

copyBtn.addEventListener('click', async () => {
  const p = current;
  const css = ':root {\n' +
    TOKENS.map(([k]) => `  --${k}: ${p[k]};`).join('\n') +
    `\n  --on-accent: ${p.on};\n  --on-alt: ${p.altOn};\n` +
    SEV.map(s => `  --${s.key}: ${s.c};`).join('\n') + '\n}';
  try {
    await navigator.clipboard.writeText(css);
    copyBtn.textContent = 'Көшірілді';
  } catch (e) {
    copyBtn.textContent = 'Көшіру мүмкін емес';
  }
});

apply(current);
}
