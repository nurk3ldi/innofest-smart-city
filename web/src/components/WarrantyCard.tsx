import type { IssueDetail } from '../api/types'
import styles from './WarrantyCard.module.css'

const pad = (value: number) => String(value).padStart(2, '0')

function shortDate(value: string | null): string {
  if (!value) return '—'
  const date = new Date(value)
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`
}

export default function WarrantyCard({ issue, onOpen }: { issue: IssueDetail; onOpen: (url: string) => void }) {
  const warranty = issue.warranty
  if (!warranty) return null
  const photos = [
    { url: warranty.before_photo_url, label: 'Бұрын' },
    { url: warranty.after_photo_url, label: 'Жөндеуден кейін' },
  ].filter((item): item is { url: string; label: string } => Boolean(item.url))
  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <span className={styles.chip}>Кепілдік жағдайы</span>
        <p>Бұл орын бұрын жөнделген, кепілдік мерзімі әлі бітпеген. Қайта жөндеу — мердігердің есебінен.</p>
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>Жөнделген</dt>
          <dd>{shortDate(warranty.fixed_at)}</dd>
        </div>
        <div>
          <dt>Кепілдік</dt>
          <dd>{shortDate(warranty.warranty_until)} дейін</dd>
        </div>
        <div className={styles.wide}>
          <dt>Мердігер</dt>
          <dd>{warranty.contractor ?? 'көрсетілмеген'}</dd>
        </div>
      </dl>
      {photos.length > 0 && (
        <div className={styles.photos}>
          {photos.map((photo) => (
            <button key={photo.url} type="button" onClick={() => onOpen(photo.url)}>
              <img src={photo.url} alt="" />
              <span>{photo.label}</span>
            </button>
          ))}
        </div>
      )}
      {warranty.ai_comment && (
        <p className={styles.ai}>
          <b>ЖИ:</b> {warranty.ai_comment}
        </p>
      )}
    </section>
  )
}
