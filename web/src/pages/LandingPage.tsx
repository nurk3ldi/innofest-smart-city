import {
  AiBrain01Icon,
  ArrowRight01Icon,
  Building03Icon,
  Camera01Icon,
  ComputerIcon,
  Download04Icon,
  TelegramIcon,
  CheckmarkCircle02Icon,
  Analytics01Icon,
  MapsLocation01Icon,
  ShieldUserIcon,
  UserIcon,
  Wrench01Icon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/client'
import Logo from '../components/Logo'
import { useDarkRoot } from '../hooks/useDarkRoot'
import styles from './LandingPage.module.css'

const NAV = [
  { href: '#how', label: 'Қалай жұмыс істейді' },
  { href: '#audit', label: 'Жөндеу аудиті' },
  { href: '#roles', label: 'Кімге арналған' },
  { href: '#desktop', label: 'Desktop' },
  { href: '#faq', label: 'Сұрақтар' },
]

const RELEASES = 'https://github.com/nurk3ldi/innofest-smart-city/releases/latest/download'

const DOWNLOADS = [
  { label: 'Windows', note: 'ZIP · 64-bit', href: `${RELEASES}/Snappo-1.0.0-win.zip` },
  { label: 'Linux', note: 'AppImage · 64-bit', href: `${RELEASES}/Snappo-1.0.0.AppImage` },
]

const TELEGRAM_BOT = 'https://t.me/snappoappbot'

const STEPS = [
  {
    icon: Camera01Icon,
    title: 'Суретке түсіріңіз',
    text: 'Фото, GPS бойынша орын және бір сөйлем. Тіркелу, санат таңдау, мекеме іздеу керек емес.',
  },
  {
    icon: AiBrain01Icon,
    title: 'ЖИ талдайды',
    text: 'Бір сұраныста мәселенің түрін, қауіптілігін, жауапты мекемені анықтап, ресми өтініш жазады. Спам мен жарамсыз суретті белгілейді.',
  },
  {
    icon: Wrench01Icon,
    title: 'Мекеме жөндейді',
    text: 'Бақылаушы бағыттайды, мекеме «кейінгі» фотомен жабады. ЖИ «дейін» және «кейін» суреттерін салыстырып, жұмыстың шын орындалғанын тексереді.',
  },
]

const AUDIT = [
  {
    title: 'Жөндеу тіркеледі',
    text: 'Мекеме шағымды жапқанда мердігер мен кепілдік мерзімін көрсетеді. Snappo «Жөндеу жұмысы туралы есепті» өзі құрастырады.',
  },
  {
    title: 'Сол жер қайта бұзылады',
    text: 'Кепілдік мерзімі ішінде дәл сол жерден, сол санат бойынша жаңа шағым түссе, Snappo бұрынғы жөндеуді табады.',
  },
  {
    title: 'Мердігер өз есебінен түзетеді',
    text: 'ЖИ ақаудың қайталанғанын фотодан растайды, ресми хат кепілдік бойынша жөндеуді талап етеді. Бюджет екінші рет жұмсалмайды.',
  },
]

const ROLES = [
  {
    key: 'citizen',
    icon: UserIcon,
    label: 'Тұрғын',
    title: 'Тіркелусіз, кез келген телефоннан',
    text: 'Мәселені суретке түсіріп жібереді, қала картасын көреді, өз шағымының күйін уақыт сызығымен бақылайды, жөндеуді растайды немесе даулайды.',
    image: '/images/landing/citizen-home.jpg',
  },
  {
    key: 'moderator',
    icon: ShieldUserIcon,
    label: 'Бақылаушы',
    title: 'ЖИ ұсынысы дайын тұрады',
    text: 'Жаңа шағымдарды қарап, ЖИ ұсынысын бір батырмамен растайды немесе түзетеді, мекемеге бағыттайды, спамды себебімен қабылдамайды.',
    image: '/images/landing/moderator.jpg',
  },
  {
    key: 'organization',
    icon: Building03Icon,
    label: 'Мекеме',
    title: 'Тек өз тапсырмалары',
    text: 'Өзіне бағытталған шағымдарды жұмысқа алады, «кейінгі» фотомен жабады, мердігер мен кепілдікті көрсетіп, жөндеу есебін PDF етіп жүктейді.',
    image: '/images/landing/organization.jpg',
  },
  {
    key: 'akimat',
    icon: Analytics01Icon,
    label: 'Әкімдік',
    title: 'Бүкіл қала бір экранда',
    text: 'Толық статистика, мерзімі өткен тапсырмалар, мердігерлер рейтингі. Бақылаушы мен мекемеге ішкі ескерту жазып, жауабын қадағалайды.',
    image: '/images/landing/akimat.jpg',
  },
]

const FAQ = [
  {
    q: 'Тіркелу керек пе?',
    a: 'Тұрғынға тіркелу керек емес. Құрылғыда кездейсоқ идентификатор сақталады, аты-жөні мен телефон нөмірі сұралмайды. Тіркелгі тек қызметкерлерге беріледі.',
  },
  {
    q: 'ЖИ қателессе не болады?',
    a: 'ЖИ тек ұсыныс береді. Шешімді бақылаушы қабылдайды: санатты, қауіптілікті және мекемені бір батырмамен түзетеді. ЖИ қолжетімсіз болса да, шағым қабылданады.',
  },
  {
    q: 'Кепілдік жағдайы қалай анықталады?',
    a: 'Жабылған жөндеудің орны, санаты және кепілдік мерзімі сақталады. Жаңа шағым сол радиуста, сол санатта және мерзім ішінде түссе, бұрынғы жөндеу мен мердігер автоматты түрде байланыстырылады.',
  },
  {
    q: 'Қай құрылғыда жұмыс істейді?',
    a: 'Кез келген заманауи браузерде: телефон, планшет, компьютер. Телефонға қолданба ретінде орнатуға болады, интернет нашар болса да ашылады.',
  },
  {
    q: 'Деректер қайдан алынған?',
    a: 'Демодағы барлық шағым синтетикалық, фотолар ашық лицензиялы. Нақты адамдардың жеке деректері қолданылмайды.',
  },
]

function useReveal(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const items = root.current?.querySelectorAll<HTMLElement>('[data-reveal]')
    if (!items?.length) return
    if (!('IntersectionObserver' in window)) {
      items.forEach((item) => (item.dataset.in = ''))
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          ;(entry.target as HTMLElement).dataset.in = ''
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
    )
    items.forEach((item) => observer.observe(item))
    return () => observer.disconnect()
  }, [root])
}

function formatHours(hours: number | null | undefined): string {
  if (hours == null) return '—'
  if (hours < 24) return `${Math.max(1, Math.round(hours))} сағ`
  return `${(hours / 24).toFixed(1)} күн`
}

interface Numbers {
  total: number
  resolved: number
  hours: number | null
  warranties: number
}

function Stats() {
  const [numbers, setNumbers] = useState<Numbers | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([api.stats(), api.contractors().catch(() => [])])
      .then(([stats, contractors]) => {
        if (!active) return
        setNumbers({
          total: stats.total,
          resolved: stats.resolved,
          hours: stats.avg_resolution_hours,
          warranties: contractors.reduce((sum, item) => sum + item.active_warranties, 0),
        })
      })
      .catch(() => active && setFailed(true))
    return () => {
      active = false
    }
  }, [])

  if (failed) return null

  const items = [
    { value: numbers?.total, label: 'шағым жүйеде' },
    { value: numbers?.resolved, label: 'мәселе шешілді' },
    { value: numbers ? formatHours(numbers.hours) : undefined, label: 'орташа шешу уақыты' },
    { value: numbers?.warranties, label: 'жөндеу кепілдікте бақылауда' },
  ]

  return (
    <section className={styles.stats} aria-label="Қала бүгін" data-reveal>
      {items.map((item) => (
        <div key={item.label} className={styles.stat}>
          <b className="num" aria-busy={item.value === undefined}>
            {item.value ?? <span className={styles.statSkeleton} />}
          </b>
          <span>{item.label}</span>
        </div>
      ))}
      <p className={styles.statsNote}>Демо деректер бойынша, нақты уақытта</p>
    </section>
  )
}

function Roles() {
  const [active, setActive] = useState(ROLES[0].key)
  const role = ROLES.find((item) => item.key === active) ?? ROLES[0]

  return (
    <div className={styles.roles}>
      <div className={styles.tabs} role="tablist" aria-label="Рөлдер" data-reveal>
        {ROLES.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            id={`tab-${item.key}`}
            aria-selected={item.key === active}
            aria-controls="role-panel"
            className={`${styles.tab} ${item.key === active ? styles.tabActive : ''}`}
            onClick={() => setActive(item.key)}
          >
            <HugeiconsIcon icon={item.icon} size={18} strokeWidth={1.8} />
            {item.label}
          </button>
        ))}
      </div>
      <div className={styles.rolePanel} id="role-panel" role="tabpanel" aria-labelledby={`tab-${role.key}`} data-reveal>
        <div key={role.key} className={styles.roleText}>
          <h3>{role.title}</h3>
          <p>{role.text}</p>
        </div>
        <div className={styles.roleShot}>
          {ROLES.map((item) => (
            <img
              key={item.key}
              src={item.image}
              alt={`${item.label} беті`}
              width={2160}
              height={1350}
              loading="lazy"
              decoding="async"
              className={item.key === active ? styles.shown : undefined}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function LandingPage() {
  useDarkRoot()
  const root = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)
  useReveal(root)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className={styles.page} ref={root}>
      <header className={`${styles.nav} ${scrolled ? styles.navScrolled : ''}`}>
        <div className={styles.navInner}>
          <Link to="/" className={styles.brand} aria-label="Snappo">
            <Logo className={styles.logo} />
            Snappo
          </Link>
          <nav className={styles.links} aria-label="Бет бөлімдері">
            {NAV.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
          </nav>
          <div className={styles.navEnd}>
            <Link to="/login" className={styles.ghostSmall}>
              Кіру
            </Link>
            <Link to="/report" className={styles.primarySmall}>
              Шағым жіберу
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className={styles.hero}>
          <div className={`${styles.stage} ${styles.in1}`}>
            <div className={styles.grid} aria-hidden="true" />
            <div className={styles.core} aria-hidden="true" />
            <svg className={styles.curveTop} viewBox="0 0 240 140" aria-hidden="true">
              <path d="M8 22 L196 92" />
              <path d="M196 92 C214 60 226 30 232 4" />
              <rect x="3" y="17" width="10" height="10" />
              <rect x="191" y="87" width="10" height="10" />
            </svg>
            <svg className={styles.curveBottom} viewBox="0 0 300 260" aria-hidden="true">
              <path d="M54 8 L282 196" />
              <circle cx="16" cy="196" r="128" />
              <rect x="49" y="3" width="10" height="10" />
              <rect x="277" y="191" width="10" height="10" />
            </svg>

            <h1 className={`${styles.title} ${styles.in2}`}>
              <span className={styles.l1}>Суретке түсір.</span>
              <span className={styles.l2}>Қалғанын ЖИ</span>
              <span className={styles.l3}>шешеді.</span>
            </h1>

            <Link to="/report" className={`${styles.chip} ${styles.chipTop} ${styles.in3}`}>
              Шағым жіберу
            </Link>
            <Link to="/home" className={`${styles.chip} ${styles.chipLeft} ${styles.chipGreen} ${styles.in3}`}>
              <HugeiconsIcon icon={MapsLocation01Icon} size={18} strokeWidth={1.8} />
              Қала картасы
            </Link>
            <Link to="/login" className={`${styles.chip} ${styles.chipRight} ${styles.chipMint} ${styles.in4}`}>
              Қызметкерлерге кіру
            </Link>

            <p className={`${styles.lead} ${styles.in4}`}>
              Тұрғын мәселені суретке түсіреді — ЖИ оның түрін, қауіптілігін және жауапты мекемені анықтайды, ал жөндеуден кейін
              жұмыстың сапасын тексереді.
            </p>
          </div>
          <figure className={`${styles.heroShot} ${styles.in5}`}>
            <img
              src="/images/landing/moderator.jpg"
              alt="Бақылаушы панелі: жаңа шағымдар және ЖИ ұсынысы"
              width={2160}
              height={1350}
              fetchPriority="high"
            />
          </figure>
        </section>

        <Stats />

        <section className={styles.section} id="how">
          <header className={styles.head} data-reveal>
            <span className={styles.kicker}>Қалай жұмыс істейді</span>
            <h2>Суреттен жөндеуге дейін үш қадам</h2>
            <p>Тұрғын тек көргенін түсіреді. Қалғанын Snappo мен ЖИ жасайды: кімге жіберу, қалай жазу, жұмыс шын орындалды ма.</p>
          </header>
          <div className={styles.how}>
            <ol className={styles.steps}>
              {STEPS.map((step, index) => (
                <li key={step.title} className={styles.step} data-reveal style={{ '--d': `${index * 80}ms` } as React.CSSProperties}>
                  <span className={styles.stepIcon}>
                    <HugeiconsIcon icon={step.icon} size={22} strokeWidth={1.8} />
                  </span>
                  <span className={styles.stepNo}>0{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
            <div className={styles.phones} data-reveal>
              <img src="/images/landing/phone-report.jpg" alt="Шағым жіберу беті телефонда" width={780} height={1688} loading="lazy" decoding="async" />
              <img src="/images/landing/phone-home.jpg" alt="Қала картасы телефонда" width={780} height={1688} loading="lazy" decoding="async" />
            </div>
          </div>
        </section>

        <section className={styles.section} id="ai">
          <header className={styles.head} data-reveal>
            <span className={styles.kicker}>Жасанды интеллект</span>
            <h2>ЖИ-дің екі тірегі</h2>
            <p>Көп функция емес, екі нақты міндет: мәселені түсіну және жөндеудің сапасын тексеру.</p>
          </header>
          <div className={styles.bento}>
            <article className={styles.tile} data-reveal>
              <div className={styles.tileText}>
                <span className={styles.badge}>01</span>
                <h3>Фотоны түсіну</h3>
                <p>Бір сұраныста: мәселенің түрі, қауіптілігі, жауапты мекеме және ресми өтініш мәтіні. Тұрғын ешқашан санат таңдамайды.</p>
                <ul className={styles.chips}>
                  <li>Санат</li>
                  <li>Қауіптілік</li>
                  <li>Мекеме</li>
                  <li>Ресми хат</li>
                  <li>Спам сүзгісі</li>
                </ul>
              </div>
              <div className={styles.tileShot}>
                <img src="/images/landing/moderator.jpg" alt="ЖИ ұсынысы: санаты, қауіптілігі, жауапты мекеме" width={2160} height={1350} loading="lazy" decoding="async" />
              </div>
            </article>
            <article className={styles.tile} data-reveal style={{ '--d': '80ms' } as React.CSSProperties}>
              <div className={styles.tileText}>
                <span className={styles.badge}>02</span>
                <h3>Жөндеу аудиті</h3>
                <p>«Дейін» және «кейін» фотоларын салыстырып, жалған жабуды тоқтатады. Кепілдік мерзімінде ақау қайталанса, оны фотодан растайды.</p>
                <ul className={styles.chips}>
                  <li>Жөндеуді тексеру</li>
                  <li>Кепілдік жағдайы</li>
                  <li>Жөндеу есебі</li>
                </ul>
              </div>
              <div className={styles.tileShot}>
                <img src="/images/landing/warranty.jpg" alt="Кепілдік жағдайы: сол жер қайта бұзылды" width={2160} height={1350} loading="lazy" decoding="async" />
              </div>
            </article>
          </div>
        </section>

        <section className={styles.section} id="audit">
          <div className={styles.audit}>
            <div className={styles.auditText}>
              <header className={styles.head} data-reveal>
                <span className={styles.kicker}>Жөндеу аудиті</span>
                <h2>Бір жерді екі рет төлемейміз</h2>
                <p>Келісімшартта кепілдік мерзімі бар. Snappo оны тұрғынның фотосымен байланыстырады.</p>
              </header>
              <ol className={styles.timeline}>
                {AUDIT.map((item, index) => (
                  <li key={item.title} data-reveal style={{ '--d': `${index * 80}ms` } as React.CSSProperties}>
                    <span className={styles.dot}>
                      <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} strokeWidth={2} />
                    </span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <figure className={styles.auditShot} data-reveal>
              <img src="/images/landing/contractors.jpg" alt="Мердігерлер рейтингі: кепілдік мерзімінде қайта бұзылу үлесі" width={1956} height={819} loading="lazy" decoding="async" />
              <figcaption>Әкімдік мердігерлерді жөндеудің сапасы бойынша көреді: кепілдік мерзімінде қанша жері қайта бұзылды.</figcaption>
            </figure>
          </div>
        </section>

        <section className={styles.section} id="roles">
          <header className={styles.head} data-reveal>
            <span className={styles.kicker}>Кімге арналған</span>
            <h2>Төрт рөл, бір жүйе</h2>
            <p>Әр қатысушы өз жұмысын көреді. Бір шағымның бүкіл тарихы барлығына бірдей ашық.</p>
          </header>
          <Roles />
        </section>

        <section className={styles.section}>
          <div className={styles.mapBlock} data-reveal>
            <div className={styles.mapText}>
              <span className={styles.kicker}>Қала картасы</span>
              <h2>Қай көшеде не болып жатыр</h2>
              <p>Әр шағым картада күйінің түсімен көрінеді. Шешілгендері жойылмайды: «дейін» және «кейін» фотолары сақталады.</p>
              <Link to="/home" className={styles.ghost}>
                Картаны ашу
                <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2} />
              </Link>
            </div>
            <div className={styles.mapShot}>
              <img src="/images/landing/akimat-map.jpg" alt="Шағымдар картасы, Қызылорда" width={2160} height={1350} loading="lazy" decoding="async" />
            </div>
          </div>
        </section>

        <section className={styles.section} id="telegram">
          <div className={styles.mapBlock} data-reveal>
            <div className={styles.mapText}>
              <span className={styles.kicker}>
                <HugeiconsIcon icon={TelegramIcon} size={16} strokeWidth={1.8} /> Telegram бот
              </span>
              <h2>Шағымды Telegram-нан да жіберуге болады</h2>
              <p>
                @snappoappbot-қа 1–5 фото мен орынды жіберіңіз, қаласаңыз қысқа мәтін қосыңыз. ЖИ мәселені анықтап, жауапты
                мекемеге бағыттайды. Бот шағым күйі өзгерген сайын хабарлайды, жөндеуді растауға немесе дау айтуға мүмкіндік береді.
              </p>
              <div className={styles.downloads}>
                <a href={TELEGRAM_BOT} className={styles.download} target="_blank" rel="noreferrer">
                  <HugeiconsIcon icon={TelegramIcon} size={20} strokeWidth={1.8} />
                  <span>
                    <strong>Telegram-да ашу</strong>
                    <small>@snappoappbot</small>
                  </span>
                </a>
              </div>
            </div>
            <div className={styles.mapShot}>
              <img src="/images/landing/telegram.jpg" alt="Snappo Telegram боты" width={640} height={360} loading="lazy" decoding="async" />
            </div>
          </div>
        </section>

        <section className={styles.section} id="desktop">
          <div className={`${styles.mapBlock} ${styles.desktopBlock}`} data-reveal>
            <div className={styles.mapShot}>
              <img src="/images/landing/desktop.jpg" alt="Snappo desktop қолданбасы: бақылаушы панелі" width={1440} height={900} loading="lazy" decoding="async" />
            </div>
            <div className={styles.mapText}>
              <span className={styles.kicker}>
                <HugeiconsIcon icon={ComputerIcon} size={16} strokeWidth={1.8} /> Desktop қолданба
              </span>
              <h2>Қызметкерлерге арналған бөлек қолданба</h2>
              <p>
                Бақылаушы, мекеме, әкімдік және әкімші Snappo-ны браузерсіз, өз терезесінде ашады. Сессия сақталады, есептерді
                Ctrl+P арқылы бірден PDF-ке басып шығаруға болады, байланыс үзілсе қолданба оны көрсетеді.
              </p>
              <div className={styles.downloads}>
                {DOWNLOADS.map((item) => (
                  <a key={item.label} href={item.href} className={styles.download} download>
                    <HugeiconsIcon icon={Download04Icon} size={20} strokeWidth={1.8} />
                    <span>
                      <strong>{item.label}</strong>
                      <small>{item.note}</small>
                    </span>
                  </a>
                ))}
              </div>
              <p className={styles.downloadNote}>
                Windows: архивті ашып, Snappo.exe іске қосыңыз. Linux: файлға орындау рұқсатын беріп (chmod +x), ашыңыз. Кіру — сол
                «Демо ретінде кіру» батырмалары.
              </p>
            </div>
          </div>
        </section>

        <section className={styles.section} id="faq">
          <header className={styles.head} data-reveal>
            <span className={styles.kicker}>Сұрақтар</span>
            <h2>Жиі қойылатын сұрақтар</h2>
          </header>
          <div className={styles.faq} data-reveal>
            {FAQ.map((item) => (
              <details key={item.q} className={styles.qa}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={styles.final} data-reveal>
          <div className={styles.finalGlow} aria-hidden="true" />
          <h2>Мәселені көрдіңіз бе?</h2>
          <p>Суретке түсіріңіз. Қалғанын Snappo жасайды.</p>
          <div className={styles.ctas}>
            <Link to="/report" className={styles.primary}>
              Шағым жіберу
              <HugeiconsIcon icon={ArrowRight01Icon} size={18} strokeWidth={2} />
            </Link>
            <Link to="/login" className={styles.ghost}>
              Қызметкерлерге кіру
            </Link>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrand}>
            <Link to="/" className={styles.brand}>
              <Logo className={styles.logo} />
              Snappo
            </Link>
            <p>INNOFEST Qyzylorda 2026 · AI Software · Ақылды қала</p>
          </div>
          <nav className={styles.footerLinks} aria-label="Сілтемелер">
            <div>
              <h4>Тұрғынға</h4>
              <Link to="/report">Шағым жіберу</Link>
              <Link to="/home">Қала картасы</Link>
              <Link to="/my">Менің шағымдарым</Link>
            </div>
            <div>
              <h4>Қызметкерге</h4>
              <Link to="/login">Жүйеге кіру</Link>
              <a href="#roles">Рөлдер</a>
              <a href="#audit">Жөндеу аудиті</a>
            </div>
          </nav>
        </div>
        <p className={styles.footerNote}>
          Демо деректер синтетикалық, фотолар Wikimedia Commons ашық лицензиясымен. ЖИ: Claude (Anthropic). Карта: © OpenStreetMap.
        </p>
      </footer>
    </div>
  )
}
