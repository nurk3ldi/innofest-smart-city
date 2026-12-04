{
const form = document.getElementById('form');
const done = document.getElementById('done');
const file = document.getElementById('file');
const photo = document.getElementById('photo');
const media = document.getElementById('media');
const locBtn = document.getElementById('locBtn');
const text = document.getElementById('text');
const submit = document.getElementById('submit');
const again = document.getElementById('again');

let url = null;

const setLoc = v => { const el = document.getElementById('loc'); if (el) el.textContent = v; };

const detect = () => {
  setLoc('Анықталуда…');
  const fallback = () => setLoc('Абай даңғылы, 12');
  try {
    if (!navigator.geolocation) return fallback();
    navigator.geolocation.getCurrentPosition(
      p => setLoc(p.coords.latitude.toFixed(4) + ', ' + p.coords.longitude.toFixed(4)),
      fallback,
      { timeout: 4000 }
    );
  } catch (e) { fallback(); }
};

file.addEventListener('change', () => {
  const f = file.files[0];
  if (!f) return;
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(f);
  const el = document.createElement(f.type.startsWith('video') ? 'video' : 'img');
  el.src = url;
  if (el.tagName === 'VIDEO') { el.muted = true; el.playsInline = true; el.autoplay = true; el.loop = true; }
  else el.alt = '';
  media.replaceChildren(el);
  photo.classList.add('has');
  submit.disabled = false;
});

locBtn.addEventListener('click', () => {
  const input = document.createElement('input');
  input.type = 'text';
  input.id = 'locInput';
  const cur = document.getElementById('loc').textContent;
  input.value = cur === 'Анықталуда…' ? '' : cur;
  input.setAttribute('aria-label', 'Мекенжай');
  const finish = () => {
    const span = document.createElement('span');
    span.id = 'loc';
    span.textContent = input.value.trim() || 'Абай даңғылы, 12';
    input.replaceWith(span);
    locBtn.hidden = false;
  };
  input.addEventListener('blur', finish);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
  document.getElementById('loc').replaceWith(input);
  locBtn.hidden = true;
  input.focus();
});

form.addEventListener('submit', e => {
  e.preventDefault();
  if (submit.disabled) return;
  submit.disabled = true;
  submit.classList.add('busy');
  submit.textContent = 'AI талдап жатыр…';
  setTimeout(() => {
    form.hidden = true;
    done.hidden = false;
    again.focus();
  }, 1800);
});

again.addEventListener('click', () => {
  form.reset();
  media.replaceChildren();
  photo.classList.remove('has');
  submit.classList.remove('busy');
  submit.textContent = 'Жіберу';
  submit.disabled = true;
  done.hidden = true;
  form.hidden = false;
  detect();
});

detect();
}
