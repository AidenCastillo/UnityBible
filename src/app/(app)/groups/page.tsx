import styles from "./page.module.css"
import Link from "next/link"
import GroupList from "./GroupList"

export default function GroupsPage() {
    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Groups</h1>
            <p className={styles.subtitle}>Manage your groups here.</p>
            <div className={styles.groupList}>
                <GroupList />
            </div>
            <div className={styles.cardGrid}>
                <Link href="/groups/create" className={styles.card}>
                    <h3>Create a Group</h3>
                    <p>Start a new group and invite members.</p>
                </Link>
                <Link href="/groups/join" className={styles.card}>
                    <h3>Join a Group</h3>
                    <p>Enter a group code to join an existing group.</p>
                </Link>
            </div>
        </div>
    )
}
