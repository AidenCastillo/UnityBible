import Link from 'next/link'
import styles from './page.module.css'

export default function RoadmapPage() {


    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <h1 className={styles.logo} >
                    <Link href="/">Unity Bible</Link>
                </h1>

                <nav className={styles.nav}>
                <Link href="/roadmap" className={styles.navLink}>Roadmap</Link>
                <Link href="/login" className={styles.navLink}>Login</Link>
                <Link href="/register" className={styles.navLink}>Register</Link>
                </nav>
            </header>
            <section className={styles.hero}>
                <h1 className={styles.heroTitle}>Unity Bible Roadmap</h1>
                <p className={styles.heroDescription}>
                    Discover the future of the Unity Bible project and explore our upcoming features and plans for enhancing your Bible study experience.
                </p>
            </section>
            <section className={styles.roadmapSection}>
                <h2 className={styles.sectionTitle}>Upcoming Features</h2>
                <ul className={styles.featureList}>
                    <li className={styles.featureItem}>
                        <strong>Offline Bible Reading:</strong> Access Scripture anywhere, even without an internet connection.
                    </li>
                    <li className={styles.featureItem}>
                        <strong>Group Collaboration:</strong> Study together with shared notes, commentary, and discussions.
                    </li>
                    <li className={styles.featureItem}>
                        <strong>Personal Notes:</strong> Write private reflections or share insights with your group.
                    </li>
                    <li className={styles.featureItem}>
                        <strong>Shared Commentary:</strong> See what your group is learning and contribute your own insights.
                    </li>
                </ul>
            </section>
            <section className={styles.githubSection}>
                <h2 className={styles.sectionTitle}>Contribute on GitHub</h2>
                <p className={styles.description}>
                    We welcome contributions from the community! If you're interested in helping us improve Unity Bible, check out our GitHub repository. You can report issues, suggest new features, or even contribute code.
                </p>
                <button className={styles.primaryButton}>
                    <Link href="https://github.com/unitybible/unitybible" passHref>
                        Visit our GitHub repository
                    </Link>
                </button>
            </section>
        </div>
    )
}
