{
const COLORS = { high: '#E5484D', medium: '#F2811D', low: '#E2A800', resolved: '#2EA66B' };
const SEVERITY = { high: 'Жоғары', medium: 'Орташа', low: 'Төмен' };
const STATUS = { new: 'Жаңа', assigned: 'Мекемеге жіберілді', in_progress: 'Жұмыста', resolved: 'Шешілді' };

const ISSUES = [
  { id: 1, title: 'Жолдағы терең шұңқыр', severity: 'high', status: 'assigned', org: 'Жол қызметі', votes: 7, lat: 44.8571, lng: 65.4935 },
  { id: 2, title: 'Көше шамдары жанбайды', severity: 'medium', status: 'new', org: 'Қалалық жарық қызметі', votes: 9, lat: 44.8623, lng: 65.5152 },
  { id: 3, title: 'Кәріз люгі ашық', severity: 'high', status: 'in_progress', org: 'Су арнасы', votes: 4, lat: 44.8468, lng: 65.5031 },
  { id: 4, title: 'Қоқыс жәшіктері толып кеткен', severity: 'medium', status: 'new', org: 'Тазалық қызметі', votes: 3, lat: 44.8512, lng: 65.5236 },
  { id: 5, title: 'Аялдама төбесі бұзылған', severity: 'low', status: 'assigned', org: 'Көлік және жол қозғалысы бөлімі', votes: 2, lat: 44.8405, lng: 65.4889 },
  { id: 6, title: 'Бағдаршам жұмыс істемейді', severity: 'high', status: 'new', org: 'Көлік және жол қозғалысы бөлімі', votes: 12, lat: 44.8547, lng: 65.5102 },
  { id: 7, title: 'Саябақтағы суару жүйесі істемейді', severity: 'low', status: 'in_progress', org: 'Көгалдандыру қызметі', votes: 1, lat: 44.8662, lng: 65.4978 },
  { id: 8, title: 'Тротуар плиталары бұзылған', severity: 'medium', status: 'resolved', org: 'Жол қызметі', votes: 5, lat: 44.8489, lng: 65.4801 },
  { id: 9, title: 'Құлауға шақ қалған ағаш', severity: 'high', status: 'resolved', org: 'Көгалдандыру қызметі', votes: 6, lat: 44.8598, lng: 65.5287 },
];

const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([44.8528, 65.5089], 14);
L.control.attribution({ position: 'topright', prefix: false }).addTo(map);
L.control.zoom({ position: 'bottomright' }).addTo(map);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '<a href="https://www.openstreetmap.org/copyright">© OSM</a>',
}).addTo(map);

const card = document.getElementById('issue');
const toggle = document.getElementById('resolvedToggle');
const seen = document.getElementById('seen');
let showResolved = false;
let selected = null;
const markers = new Map();

const colorOf = i => i.status === 'resolved' ? COLORS.resolved : COLORS[i.severity];

function render() {
  markers.forEach(m => m.remove());
  markers.clear();
  ISSUES.filter(i => showResolved || i.status !== 'resolved').forEach(issue => {
    const icon = L.divIcon({
      className: '',
      html: `<div class="marker${selected?.id === issue.id ? ' selected' : ''}" style="background:${colorOf(issue)}"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
    const marker = L.marker([issue.lat, issue.lng], { icon }).addTo(map);
    marker.on('click', () => open(issue));
    markers.set(issue.id, marker);
  });
}

function open(issue) {
  selected = issue;
  document.getElementById('issueTitle').textContent = issue.title;
  const status = document.getElementById('issueStatus');
  status.textContent = STATUS[issue.status];
  status.className = 'status' + (issue.status === 'in_progress' ? ' progress' : '');
  document.getElementById('issueDot').style.background = colorOf(issue);
  document.getElementById('issueSeverity').textContent = SEVERITY[issue.severity];
  document.getElementById('issueOrg').textContent = issue.org;
  document.getElementById('issueVotes').textContent = issue.votes + ' адам';
  seen.textContent = 'Мен де көрдім';
  seen.classList.remove('done');
  seen.hidden = issue.status === 'resolved';
  card.hidden = false;
  map.panTo([issue.lat, issue.lng], { animate: true });
  render();
}

function close() {
  selected = null;
  card.hidden = true;
  render();
}

document.getElementById('close').addEventListener('click', close);
map.on('click', close);

seen.addEventListener('click', () => {
  if (!selected || seen.classList.contains('done')) return;
  selected.votes += 1;
  document.getElementById('issueVotes').textContent = selected.votes + ' адам';
  seen.textContent = 'Расталды';
  seen.classList.add('done');
});

toggle.addEventListener('click', () => {
  showResolved = !showResolved;
  toggle.setAttribute('aria-pressed', String(showResolved));
  if (!showResolved && selected?.status === 'resolved') close();
  else render();
});

render();
}
