"use client"

import styles from "./navigation.module.css"

export default function FAB({
	onClick,
	icon = "➕",
	ariaLabel = "Create",
}: {
	onClick: () => void;
	icon?: string;
	ariaLabel?: string;
}) {
	return (
		<button
			className={styles.fab}
			type="button"
			onClick={onClick}
			aria-label={ariaLabel}
		>
			{icon}
		</button>
	);
}
