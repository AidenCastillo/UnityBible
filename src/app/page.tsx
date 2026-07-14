import styles from "./page.module.css"
import Link from "next/link"

export default function LandingPage() {
  return (
    <div className={styles.container}>
      
      <header className={styles.header}>
        <h1 className={styles.logo}>Unity Bible</h1>

        <nav className={styles.nav}>
          <Link href="/roadmap" className={styles.navLink}>Roadmap</Link>
          <Link href="/login" className={styles.navLink}>Login</Link>
          <Link href="/register" className={styles.navLink}>Register</Link>
        </nav>
      </header>

      <section className={styles.hero}>
        <h1 className={styles.title}>Read. Study. Grow. Together.</h1>
        <p className={styles.subtitle}>
          A collaborative Bible reading and study platform built for groups, churches, and communities.
        </p>

        <div className={styles.heroButtons}>
          <Link href="/register" className={styles.primaryButton}>Get Started</Link>
          <Link href="/login" className={styles.secondaryButton}>Login</Link>
        </div>
      </section>

      <section className={styles.features}>
        <h2 className={styles.sectionTitle}>Features</h2>

        <div className={styles.featureGrid}>
          <div className={styles.featureCard}>
            <h3>Offline Bible Reading</h3>
            <p>Access Scripture anywhere — even without internet.</p>
          </div>

          <div className={styles.featureCard}>
            <h3>Group Collaboration</h3>
            <p>Study together with shared notes, commentary, and discussions.</p>
          </div>

          <div className={styles.featureCard}>
            <h3>Personal Notes</h3>
            <p>Write private reflections or share insights with your group.</p>
          </div>

          <div className={styles.featureCard}>
            <h3>Shared Commentary</h3>
            <p>See what your group is learning and contribute your own insights.</p>
          </div>
        </div>
      </section>

      <section className={styles.support}>
        <h2 className={styles.sectionTitle}>Support Unity Bible</h2>
        <p className={styles.supportText}>
          Unity Bible is built with love. If you find it helpful, consider supporting development.
        </p>

        <div className={styles.supportButtons}>
          <Link
            href="https://github.com/sponsors/chimpsource"
            target="_blank"
            className={styles.supportButton}
          >
            GitHub Sponsors
          </Link>

          <Link
            href="https://www.buymeacoffee.com/chimpsource"
            target="_blank"
            className={styles.supportButton}
          >
            Buy Me a Coffee
          </Link>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerLinks}>
          <Link href="/privacy" className={styles.footerLink}>Privacy Policy</Link>
          <Link href="/terms" className={styles.footerLink}>Terms of Service</Link>
          <Link href="/contact" className={styles.footerLink}>Contact</Link>
          <Link href="https://github.com/AidenCastillo/unitybible" className={styles.footerLink} target="_blank">
            GitHub
          </Link>
        </div>

        <p className={styles.footerText}>© 2026 Unity Bible. All rights reserved.</p>
      </footer>
    </div>
  )
}
