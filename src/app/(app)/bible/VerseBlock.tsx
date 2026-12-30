"use client";

import styles from "./VerseBlock.module.css";

export default function VerseBlock({
	verse,
	text,
	hasCommentary,
	onClick,
}: {
	verse: string;
	text: string;
	hasCommentary: boolean;
	onClick: (verse: number) => void;
}) {
	return (
		<button
			className={`${styles.verse} ${hasCommentary ? styles.hasCommentary : ""}`}
			onClick={() => onClick(Number(verse))}
			type="button"
			aria-label={`Verse ${verse}${hasCommentary ? ", has group commentary" : ""}`}
		>
			<span className={styles.verseNumber}>{verse}</span>
			<span className={styles.verseText}>{text}</span>
			{hasCommentary && (
				<span className={styles.commentaryMarker} aria-hidden="true">
					Note
				</span>
			)}
		</button>
	);
}
