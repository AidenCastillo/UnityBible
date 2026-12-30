import type { ReactNode } from "react";
import styles from "./GroupFeed.module.css";

export function GroupFeed({
	label,
	children,
}: {
	label: string;
	children: ReactNode;
}) {
	return (
		<section className={styles.feed} aria-label={label}>
			{children}
		</section>
	);
}

export function GroupFeedCard({
	id,
	authorName,
	createdAt,
	avatarText = "",
	settingsLabel,
	settingsIcon,
	onSettings,
	contentClassName = "",
	children,
	actions,
}: {
	id?: string;
	authorName: string;
	createdAt: string;
	avatarText?: string;
	settingsLabel: string;
	settingsIcon: ReactNode;
	onSettings: () => void;
	contentClassName?: string;
	children: ReactNode;
	actions: ReactNode;
}) {
	return (
		<article className={styles.card} id={id}>
			<header className={styles.header}>
				<div className={styles.avatar} aria-hidden="true">
					{avatarText}
				</div>
				<div className={styles.authorDetails}>
					<p className={styles.authorName}>{authorName}</p>
					<time className={styles.timestamp} dateTime={createdAt}>
						{new Date(createdAt).toLocaleString()}
					</time>
				</div>
				<button
					className={styles.settingsButton}
					type="button"
					onClick={onSettings}
					aria-label={settingsLabel}
				>
					{settingsIcon}
				</button>
			</header>
			<div className={`${styles.content} ${contentClassName}`}>{children}</div>
			<footer className={styles.actions}>{actions}</footer>
		</article>
	);
}
