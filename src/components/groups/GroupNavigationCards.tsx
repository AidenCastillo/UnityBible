import type { ReactNode } from "react";
import Link from "next/link";
import styles from "./GroupNavigationCards.module.css";

export function GroupNavigationGrid({ children }: { children: ReactNode }) {
	return <div className={styles.grid}>{children}</div>;
}

export function GroupNavigationCard({
	href,
	title,
	description,
}: {
	href: string;
	title: string;
	description: string;
}) {
	return (
		<Link className={styles.card} href={href}>
			<h3>{title}</h3>
			<p>{description}</p>
		</Link>
	);
}
