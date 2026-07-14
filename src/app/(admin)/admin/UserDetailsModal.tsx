import { User } from "@/lib/Types";
import styles from "./page.module.css";


export default function UserDetailsModal({ visible, user, onClose }: { visible: boolean, user: User | null, onClose: () => void }) {
    if (!visible || !user) return null;
    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
                <h2 className={styles.title}>User Details</h2>
                <p className={styles.entry}><strong>Display Name:</strong> {user.display_name}</p>
                <p className={styles.entry}><strong>Email:</strong> {user.email}</p>
                <p className={styles.entry}><strong>Role:</strong> {user.role}</p>
                <button className={styles.primaryButton} onClick={onClose}>
                    Close
                </button>
            </div>
        </div>
    );
}
