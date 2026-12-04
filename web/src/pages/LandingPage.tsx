import Header from '../components/Header'
import styles from './LandingPage.module.css'

export default function LandingPage() {
  return (
    <>
      <Header />
      <main className={styles.main}>
        <img className={styles.hero} src="/images/hero.jpg" alt="Қызылорда, орталық алаң" />
      </main>
    </>
  )
}
