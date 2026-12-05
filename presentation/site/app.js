const deck = document.getElementById('deck')
const slides = [...document.querySelectorAll('.slide')]
const dots = document.getElementById('dots')
const counter = document.getElementById('counter')
const demo = document.getElementById('demoVideo')
const playBtn = document.getElementById('playBtn')
let current = 0
let gesture = false

function fit() {
  const k = Math.min(innerWidth / 1920, innerHeight / 1080)
  document.documentElement.style.setProperty('--k', k)
}
fit()
addEventListener('resize', fit)

slides.forEach((s, i) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.setAttribute('aria-label', `${i + 1}-слайд`)
  b.addEventListener('click', () => go(i))
  dots.appendChild(b)
})

function go(i) {
  i = Math.max(0, Math.min(slides.length - 1, i))
  slides[i].scrollIntoView({ behavior: 'smooth' })
}

function activate(i) {
  if (i === current && slides[i].classList.contains('on')) return
  current = i
  slides.forEach((s, j) => {
    const on = j === i
    s.classList.toggle('on', on)
    s.querySelectorAll('.tile video').forEach(v => { if (on) { v.currentTime = 0; v.play().catch(() => {}) } else v.pause() })
  })
  ;[...dots.children].forEach((d, j) => d.classList.toggle('on', j === i))
  counter.textContent = `${i + 1} / ${slides.length}`
  if (slides[i].id === 'demo') { if (gesture) playDemo() }
  else if (!demo.paused) demo.pause()
}

const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting && e.intersectionRatio > .6) activate(slides.indexOf(e.target)) })
}, { root: deck, threshold: [.6] })
slides.forEach(s => io.observe(s))

function playDemo() {
  demo.muted = false
  demo.volume = 1
  demo.play().then(() => playBtn.classList.add('hide')).catch(() => playBtn.classList.remove('hide'))
}
playBtn.addEventListener('click', () => { gesture = true; playDemo() })
demo.addEventListener('play', () => playBtn.classList.add('hide'))
demo.addEventListener('pause', () => { if (!demo.ended) playBtn.classList.remove('hide') })
demo.addEventListener('ended', () => playBtn.classList.remove('hide'))

addEventListener('keydown', e => {
  gesture = true
  if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)) { if (e.key === ' ' && slides[current].id === 'demo') return; e.preventDefault(); go(current + 1) }
  if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(current - 1) }
  if (e.key === 'Home') { e.preventDefault(); go(0) }
  if (e.key === 'End') { e.preventDefault(); go(slides.length - 1) }
})
addEventListener('pointerdown', () => { gesture = true })

requestAnimationFrame(() => activate(0))
