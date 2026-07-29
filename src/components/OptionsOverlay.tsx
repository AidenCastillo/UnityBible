"use client";

import styles from "./overlay.module.css";

export default function OptionsOverlay({
	visible,
	title,
	children,
	onClose,
}: {
	visible: boolean;
	title: string;
	children: React.ReactNode;
	onClose: () => void;
}) {
	if (!visible) return null;

	return (
		<div className={styles.overlay}>
			<div className={styles.modal}>
				<div className={styles.header}>
					<h2>{title}</h2>
					<button className={styles.close} onClick={onClose}>
						✕
					</button>
				</div>

				<div className={styles.content}>{children}</div>
			</div>
		</div>
	);
}
