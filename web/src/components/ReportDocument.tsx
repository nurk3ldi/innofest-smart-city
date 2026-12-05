import type { RepairReport } from '../api/types'
import styles from './ReportDocument.module.css'

const pad = (value: number) => String(value).padStart(2, '0')

export function formatDay(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value)
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`
}

export function money(value: number): string {
  return value.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(',', '.')
}

function quantity(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toLocaleString('ru-RU', { maximumFractionDigits: 2 })
}

const STAMP: Record<RepairReport['status'], string> = {
  pending: '',
  draft: 'Жоба · қол қойылмаған',
  signed: 'Расталды',
}

function Blank({ value }: { value: string }) {
  return value ? <>{value}</> : <span className={styles.blank}>—</span>
}

export default function ReportDocument({ report }: { report: RepairReport }) {
  const customer = report.customer
  const feedback =
    report.citizen_feedback === 'confirmed'
      ? 'Тұрғын жұмыстың орындалғанын растады.'
      : report.citizen_feedback === 'disputed'
        ? 'Тұрғын жұмыстың сапасына дау айтты.'
        : 'Тұрғынның растауы күтілуде.'

  return (
    <article className={styles.paper}>
      {report.status !== 'pending' && (
        <div className={`${styles.stamp} ${styles[report.status]}`}>
          {STAMP[report.status]}
          {report.status === 'signed' && report.signed_at ? ` · ${formatDay(report.signed_at)}` : ''}
        </div>
      )}

      <header className={styles.top}>
        <p className={styles.kicker}>Орындалған жұмыстар актісіне қосымша фото-есеп</p>
        <h1 className={styles.title}>Жөндеу жұмысы туралы есеп № {report.number}</h1>
        <p className={styles.meta}>
          Жасалған күні: {formatDay(report.created_at)} · Есепті кезең: {formatDay(report.period_from)} —{' '}
          {formatDay(report.period_to)}
        </p>
      </header>

      <table className={styles.parties}>
        <tbody>
          <tr>
            <th>Тапсырыс беруші (қабылдады)</th>
            <td>
              <b>
                <Blank value={customer.legal_name || report.customer_name} />
              </b>
              <br />
              БСН <Blank value={customer.bin} /> · <Blank value={customer.address} />
            </td>
          </tr>
          <tr>
            <th>Мердігер (тапсырды)</th>
            <td>
              <b>
                <Blank value={report.contractor_name} />
              </b>
              <br />
              БСН <Blank value={report.contractor_bin} />
            </td>
          </tr>
          <tr>
            <th>Шарт</th>
            <td>
              № <Blank value={report.contract_number} />, {formatDay(report.contract_date || null)}
            </td>
          </tr>
          <tr>
            <th>Объект</th>
            <td>
              {report.issue_title} · {report.category_label}
              <br />
              {report.address || `${report.lat.toFixed(5)}, ${report.lng.toFixed(5)}`}
            </td>
          </tr>
        </tbody>
      </table>

      <h2 className={styles.section}>1. Орындалған жұмыстар</h2>
      <table className={styles.works}>
        <thead>
          <tr>
            <th>№</th>
            <th>Жұмыс атауы</th>
            <th>Өлш. бірл.</th>
            <th>Көлемі</th>
            <th>Бағасы, ₸</th>
            <th>Сомасы, ₸</th>
          </tr>
        </thead>
        <tbody>
          {report.items.map((item) => (
            <tr key={item.number}>
              <td>{item.number}</td>
              <td className={styles.left}>{item.name}</td>
              <td>{item.unit}</td>
              <td>{quantity(item.quantity)}</td>
              <td className={styles.num}>{money(item.price)}</td>
              <td className={styles.num}>{money(item.cost)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={5}>Барлығы</td>
            <td className={styles.num}>{money(report.subtotal)}</td>
          </tr>
          <tr>
            <td colSpan={5}>ҚҚС {report.vat_rate}%</td>
            <td className={styles.num}>{money(report.vat)}</td>
          </tr>
          <tr className={styles.grand}>
            <td colSpan={5}>Жиыны</td>
            <td className={styles.num}>{money(report.total)}</td>
          </tr>
        </tfoot>
      </table>

      <h2 className={styles.section}>2. Фото-тіркеу</h2>
      <div className={styles.photos}>
        <figure>
          <div className={styles.shot} style={report.before_photo_url ? { backgroundImage: `url(${report.before_photo_url})` } : undefined}>
            {!report.before_photo_url && <span className={styles.noShot}>Сурет тіркелмеген</span>}
          </div>
          <figcaption>Жұмысқа дейін · {formatDay(report.reported_at)}</figcaption>
        </figure>
        <figure>
          <div className={styles.shot} style={report.after_photo_url ? { backgroundImage: `url(${report.after_photo_url})` } : undefined}>
            {!report.after_photo_url && <span className={styles.noShot}>Сурет тіркелмеген</span>}
          </div>
          <figcaption>Жұмыстан кейін · {formatDay(report.resolved_at ?? report.period_to)}</figcaption>
        </figure>
      </div>

      <h2 className={styles.section}>3. Жұмыстың сипаттамасы</h2>
      <p className={styles.text}>{report.ai_text}</p>
      {report.note && <p className={styles.text}>Мекеме жазбасы: {report.note}</p>}

      <h2 className={styles.section}>4. Тексеріс және кепілдік</h2>
      <ul className={styles.checks}>
        <li>
          ЖИ тексерісі (бұрын/кейін суреттерін салыстыру):{' '}
          {report.fix_verified === null
            ? 'жүргізілмеді.'
            : report.fix_verified
              ? `расталды. ${report.fix_comment ?? ''}`
              : `расталмады. ${report.fix_comment ?? ''}`}
        </li>
        <li>
          Кепілдік мерзімі:{' '}
          {report.warranty_until ? `${formatDay(report.warranty_until)} дейін. Осы мерзімде анықталған ақаулар мердігердің есебінен жөнделеді.` : 'көзделмеген.'}
        </li>
        <li>
          Шағым: {formatDay(report.reported_at)}, {report.reports_count} тұрғын хабарлады. {feedback}
        </li>
      </ul>

      <div className={styles.signs}>
        <div>
          <p className={styles.signRole}>Қабылдады</p>
          <p>
            <Blank value={customer.head_position} />
          </p>
          <p className={styles.line}>
            <span />
            <Blank value={customer.head_name} />
          </p>
        </div>
        <div>
          <p className={styles.signRole}>Тапсырды</p>
          <p>
            <Blank value={report.contractor_name} />
          </p>
          <p className={styles.line}>
            <span />
            &nbsp;
          </p>
        </div>
      </div>

      <footer className={styles.footer}>Snappo · қалалық жөндеу аудиті · {report.number}</footer>
    </article>
  )
}
