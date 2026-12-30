"use client";

import { FormEvent, useState } from "react";
import styles from "./comments.module.css";

export default function CommentBox({
	onSubmit,
	disabled = false,
}: {
	onSubmit: (text: string) => Promise<boolean>;
	disabled?: boolean;
}) {
	const [text, setText] = useState("");

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const content = text.trim();
		if (!content || disabled) return;
		if (await onSubmit(content)) setText("");
	}

	return (
		<form className={styles.commentForm} onSubmit={submit}>
			<label className={styles.inputLabel} htmlFor="commentary-text">
				Your note
			</label>
			<textarea
				id="commentary-text"
				className={styles.commentInput}
				placeholder="Share an observation, question, or insight…"
				value={text}
				onChange={(event) => setText(event.target.value)}
				maxLength={20000}
				rows={5}
				required
				disabled={disabled}
			/>
			<p className={styles.markdownHint}>
				Markdown: **bold**, *italic*, and [John 3:16](/bible?book=John&chapter=3&verse=16).
			</p>
			<button
				className={styles.commentButton}
				type="submit"
				disabled={disabled || !text.trim()}
			>
				{disabled ? "Posting…" : "Share note"}
			</button>
		</form>
	);
}
