{
const COLORS = { high: '#E5484D', medium: '#F2811D', low: '#E2A800', resolved: '#2EA66B' };
const SEVERITY = { high: 'Жоғары қауіп', medium: 'Орташа қауіп', low: 'Төмен қауіп' };
const STATUS = { new: 'Жаңа', assigned: 'Мекемеде', in_progress: 'Жұмыста', resolved: 'Шешілді' };

const ISSUES = [
  { id: 1, title: 'Жолдағы терең шұңқыр', short: 'Шұңқыр', severity: 'high', status: 'assigned', org: 'Жол қызметі', votes: 7, age: '2 сағ', lat: 44.8571, lng: 65.4935 },
  { id: 2, title: 'Көше шамдары жанбайды', short: 'Жарық', severity: 'medium', status: 'new', org: 'Қалалық жарық қызметі', votes: 9, age: '5 сағ', lat: 44.8623, lng: 65.5152 },
  { id: 3, title: 'Кәріз люгі ашық', short: 'Люк', severity: 'high', status: 'in_progress', org: 'Су арнасы', votes: 4, age: '1 күн', lat: 44.8468, lng: 65.5031 },
  { id: 4, title: 'Қоқыс жәшіктері толып кеткен', short: 'Қоқыс', severity: 'medium', status: 'new', org: 'Тазалық қызметі', votes: 3, age: '40 мин', lat: 44.8512, lng: 65.5236 },
  { id: 5, title: 'Аялдама төбесі бұзылған', short: 'Аялдама', severity: 'low', status: 'assigned', org: 'Көлік бөлімі', votes: 2, age: '3 күн', lat: 44.8405, lng: 65.4889 },
  { id: 6, title: 'Бағдаршам жұмыс істемейді', short: 'Бағдаршам', severity: 'high', status: 'new', org: 'Көлік бөлімі', votes: 12, age: '1 сағ', lat: 44.8547, lng: 65.5102 },
  { id: 7, title: 'Саябақтағы суару жүйесі істемейді', short: 'Суару', severity: 'low', status: 'in_progress', org: 'Көгалдандыру қызметі', votes: 1, age: '2 күн', lat: 44.8662, lng: 65.4978 },
  { id: 8, title: 'Тротуар плиталары бұзылған', short: 'Тротуар', severity: 'medium', status: 'resolved', org: 'Жол қызметі', votes: 5, age: '6 күн', lat: 44.8489, lng: 65.4801 },
  { id: 9, title: 'Құлауға шақ қалған ағаш', short: 'Ағаш', severity: 'high', status: 'resolved', org: 'Көгалдандыру қызметі', votes: 6, age: '4 күн', lat: 44.8598, lng: 65.5287 },
];
const LABEL_BG = { high: '#FDE2E2', medium: '#FFE9D3', low: '#FFE58A', resolved: '#DDF3E7' };

const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([44.8535, 65.5060], 14);
L.control.attribution({ position: 'bottomright', prefix: false }).addTo(map);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '<a href="https://www.openstreetmap.org/copyright">© OSM</a>',
}).addTo(map);

const $ = id => document.getElementById(id);
const card = $('issue');
const toggle = $('resolvedToggle');
const seen = $('seen');
let showResolved = false;
let query = '';
let selected = null;
const markers = [];

const kindOf = i => i.status === 'resolved' ? 'resolved' : i.severity;
const visible = () => ISSUES.filter(i => (showResolved || i.status !== 'resolved') && i.title.toLowerCase().includes(query));

function render() {
  markers.forEach(m => m.remove());
  markers.length = 0;
  const list = visible();
  list.forEach(issue => {
    const kind = kindOf(issue);
    const icon = L.divIcon({
      className: '',
      html: `<div class="pin${selected?.id === issue.id ? ' selected' : ''}"><i style="background:${COLORS[kind]}"></i><span class="label" style="background:${LABEL_BG[kind]}">${issue.short}</span></div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
    const marker = L.marker([issue.lat, issue.lng], { icon, zIndexOffset: selected?.id === issue.id ? 1000 : 0 }).addTo(map);
    marker.on('click', () => open(issue));
    markers.push(marker);
  });
  $('count').textContent = list.length;
  $('countLabel').textContent = showResolved ? 'Барлығы' : 'Ашық';
  const open_ = ISSUES.filter(i => i.status !== 'resolved');
  $('statOpen').textContent = open_.length;
  $('statHigh').textContent = open_.filter(i => i.severity === 'high').length;
  $('statDone').textContent = ISSUES.length - open_.length;
}

function open(issue) {
  selected = issue;
  const kind = kindOf(issue);
  $('issueTitle').textContent = issue.title;
  const st = $('issueStatus');
  st.textContent = STATUS[issue.status];
  st.className = 'pill ' + (issue.status === 'resolved' ? 'resolved' : issue.status === 'in_progress' ? 'lime' : '');
  const sv = $('issueSeverity');
  sv.textContent = SEVERITY[issue.severity];
  sv.className = 'pill ' + issue.severity;
  $('issueOrg').textContent = issue.org;
  $('issueVotes').textContent = issue.votes;
  $('issueAge').textContent = issue.age + ' бұрын';
  $('issuePhoto').style.background = `linear-gradient(135deg, ${LABEL_BG[kind]}, #F3F3EF)`;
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

$('close').addEventListener('click', close);
map.on('click', close);
$('zoomIn').addEventListener('click', () => map.zoomIn());
$('zoomOut').addEventListener('click', () => map.zoomOut());
$('locate').addEventListener('click', () => map.flyTo([44.8528, 65.5089], 15));
$('search').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); render(); });

seen.addEventListener('click', () => {
  if (!selected || seen.classList.contains('done')) return;
  selected.votes += 1;
  $('issueVotes').textContent = selected.votes;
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
if (location.hash === '#demo') open(ISSUES[0]);
}
