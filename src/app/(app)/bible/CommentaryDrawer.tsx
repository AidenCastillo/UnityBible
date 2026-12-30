"use client";

import Link from "next/link";
import {
	FormEvent,
	Fragment,
	MouseEvent,
	ReactNode,
	useEffect,
	useState,
} from "react";
import { useRouter } from "next/navigation";
import styles from "./CommentaryDrawer.module.css";
import CommentBox from "./CommentBox";

type CommentaryEntry = {
	id: string;
	startVerse: number;
	endVerse: number;
	text: string;
	author: string;
	createdAt: string;
	canManage: boolean;
};

function isSafeHref(href: string) {
	return (
		(href.startsWith("/") && !href.startsWith("//")) ||
		/^https?:\/\//i.test(href) ||
		/^mailto:/i.test(href)
	);
}

function groupAwareHref(href: string, groupId: string, origin?: string) {
	if (!groupId) return href;
	if (/^\/bible(?:[?#]|$)/.test(href)) {
		return `/groups/${encodeURIComponent(groupId)}/bible${href.slice("/bible".length)}`;
	}
	if (origin) {
		try {
			const target = new URL(href, origin);
			if (target.origin === origin && target.pathname === "/bible") {
				return `/groups/${encodeURIComponent(groupId)}/bible${target.search}${target.hash}`;
			}
		} catch {
			return href;
		}
	}
	return href;
}

function renderInline(
	text: string,
	keyPrefix: string,
	groupId: string,
	onLinkClick: (
		sourceHref: string,
		renderedHref: string,
		event: MouseEvent<HTMLAnchorElement>,
	) => void,
): ReactNode[] {
	const tokens = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);

	return tokens.map((token, index) => {
		const key = `${keyPrefix}-${index}`;
		const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
		if (linkMatch && isSafeHref(linkMatch[2])) {
			const [, label, sourceHref] = linkMatch;
			const href = groupAwareHref(sourceHref, groupId);
			return href.startsWith("/") ? (
				<Link
					key={key}
					href={href}
					onClick={(event) => onLinkClick(sourceHref, href, event)}
				>
					{label}
				</Link>
			) : (
				<a
					key={key}
					href={href}
					target="_blank"
					rel="noopener noreferrer"
					onClick={(event) => onLinkClick(sourceHref, href, event)}
				>
					{label}
				</a>
			);
		}
		if (token.startsWith("**") && token.endsWith("**")) {
			return <strong key={key}>{token.slice(2, -2)}</strong>;
		}
		if (token.startsWith("*") && token.endsWith("*")) {
			return <em key={key}>{token.slice(1, -1)}</em>;
		}
		if (token.startsWith("`") && token.endsWith("`")) {
			return <code key={key}>{token.slice(1, -1)}</code>;
		}
		return token;
	});
}

function MarkdownNote({ text, groupId }: { text: string; groupId: string }) {
	const router = useRouter();
	function handleLinkClick(
		sourceHref: string,
		renderedHref: string,
		event: MouseEvent<HTMLAnchorElement>,
	) {
		const contextualHref = groupAwareHref(
			sourceHref,
			groupId,
			window.location.origin,
		);
		if (contextualHref !== renderedHref) {
			event.preventDefault();
			router.push(contextualHref);
		}
	}

	const paragraphs = text.split(/\n{2,}/);
	return (
		<>
			{paragraphs.map((paragraph, index) => {
				const heading = paragraph.match(/^(#{1,3})\s+(.+)$/);
				const lines = (heading ? heading[2] : paragraph).split("\n");
				const content = lines.map((line, lineIndex) => (
					<Fragment key={`${index}-${lineIndex}`}>
						{renderInline(
							line,
							`${index}-${lineIndex}`,
							groupId,
							handleLinkClick,
						)}
						{lineIndex < lines.length - 1 && <br />}
					</Fragment>
				));

				if (heading?.[1].length === 1) return <h3 key={index}>{content}</h3>;
				if (heading?.[1].length === 2) return <h4 key={index}>{content}</h4>;
				if (heading) return <h5 key={index}>{content}</h5>;
				return <p key={index}>{content}</p>;
			})}
		</>
	);
}

function passageLabel(book: string, chapter: number, startVerse: number, endVerse: number) {
	return `${book} ${chapter}:${startVerse}${endVerse > startVerse ? `–${endVerse}` : ""}`;
}

export default function CommentaryDrawer({
	visible,
	onClose,
	book,
	chapter,
	verse,
	verseCount,
	groupId,
	onCommentaryAdded,
	onCommentaryChanged,
}: {
	visible: boolean;
	onClose: () => void;
	book: string;
	chapter: number;
	verse: number | null;
	verseCount: number;
	groupId: string;
	onCommentaryAdded: (startVerse: number, endVerse: number) => void;
	onCommentaryChanged: () => void;
}) {
	const [entries, setEntries] = useState<CommentaryEntry[]>([]);
	const [startVerse, setStartVerse] = useState(verse || 1);
	const [endVerse, setEndVerse] = useState(verse || 1);
	const [loading, setLoading] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState("");
	const [editingId, setEditingId] = useState<string | null>(null);
	const [editText, setEditText] = useState("");
	const [editStartVerse, setEditStartVerse] = useState(verse || 1);
	const [editEndVerse, setEditEndVerse] = useState(verse || 1);
	const [savingId, setSavingId] = useState<string | null>(null);
	const [deletingId, setDeletingId] = useState<string | null>(null);

	useEffect(() => {
		if (!visible) return;

		const body = document.body;
		const root = document.documentElement;
		const previousBodyOverflow = body.style.overflow;
		const previousRootOverflow = root.style.overflow;
		body.style.overflow = "hidden";
		root.style.overflow = "hidden";

		return () => {
			body.style.overflow = previousBodyOverflow;
			root.style.overflow = previousRootOverflow;
		};
	}, [visible]);

	useEffect(() => {
		if (!visible || verse === null) return;
		if (!groupId) return;

		const controller = new AbortController();
		async function loadCommentary() {
			setLoading(true);
			setError("");
			const params = new URLSearchParams({
				book,
				chapter: String(chapter),
				verse: String(verse),
			});
			try {
				const response = await fetch(
					`/api/groups/${encodeURIComponent(groupId)}/commentary?${params}`,
					{
						headers: {
							Authorization: `Bearer ${localStorage.getItem("token")}`,
						},
						signal: controller.signal,
					},
				);
				if (!response.ok) {
					throw new Error(
						response.status === 403
							? "You need to be a member of this group to view its notes."
							: "Could not load group notes. Please try again.",
					);
				}
				setEntries((await response.json()) as CommentaryEntry[]);
			} catch (loadError) {
				if (loadError instanceof DOMException && loadError.name === "AbortError") {
					return;
				}
				setError(
					loadError instanceof Error
						? loadError.message
						: "Could not load group notes.",
				);
			} finally {
				if (!controller.signal.aborted) setLoading(false);
			}
		}

		void loadCommentary();
		return () => controller.abort();
	}, [visible, groupId, book, chapter, verse]);

	async function handleSubmit(text: string): Promise<boolean> {
		if (!groupId || verse === null) return false;
		setSubmitting(true);
		setError("");
		const params = new URLSearchParams({
			book,
			chapter: String(chapter),
		});
		try {
			const response = await fetch(
				`/api/groups/${encodeURIComponent(groupId)}/commentary?${params}`,
				{
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
					body: JSON.stringify({ text, startVerse, endVerse }),
				},
			);
			if (!response.ok) {
				const result = (await response.json().catch(() => null)) as
					| { error?: string }
					| null;
				throw new Error(result?.error || "Could not share this note.");
			}
			const newEntry = (await response.json()) as CommentaryEntry;
			setEntries((current) => [...current, newEntry]);
			onCommentaryAdded(startVerse, endVerse);
			return true;
		} catch (submitError) {
			setError(
				submitError instanceof Error
					? submitError.message
					: "Could not share this note.",
			);
			return false;
		} finally {
			setSubmitting(false);
		}
	}

	function beginEdit(entry: CommentaryEntry) {
		setEditingId(entry.id);
		setEditText(entry.text);
		setEditStartVerse(entry.startVerse);
		setEditEndVerse(entry.endVerse);
		setError("");
	}

	async function saveEdit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		if (!editingId || !editText.trim() || verse === null) return;
		const viewedVerse = verse;
		setSavingId(editingId);
		setError("");
		try {
			const response = await fetch(
				`/api/groups/${encodeURIComponent(groupId)}/commentary`,
				{
					method: "PATCH",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
					body: JSON.stringify({
						id: editingId,
						text: editText,
						startVerse: editStartVerse,
						endVerse: editEndVerse,
					}),
				},
			);
			const result = (await response.json().catch(() => null)) as
				| { error?: string; text: string; startVerse: number; endVerse: number }
				| null;
			if (
				!response.ok ||
				!result ||
				typeof result.text !== "string" ||
				typeof result.startVerse !== "number" ||
				typeof result.endVerse !== "number"
			) {
				throw new Error(result?.error || "Could not update this note.");
			}
			setEntries((current) =>
				current.flatMap((entry) => {
					if (entry.id !== editingId) return [entry];
					if (
						viewedVerse < result.startVerse ||
						viewedVerse > result.endVerse
					) {
						return [];
					}
					return [{
						...entry,
						text: result.text,
						startVerse: result.startVerse,
						endVerse: result.endVerse,
					}];
				}),
			);
			setEditingId(null);
			onCommentaryChanged();
		} catch (saveError) {
			setError(
				saveError instanceof Error
					? saveError.message
					: "Could not update this note.",
			);
		} finally {
			setSavingId(null);
		}
	}

	async function removeEntry(entry: CommentaryEntry) {
		if (!window.confirm("Remove this group note? This cannot be undone.")) return;
		setDeletingId(entry.id);
		setError("");
		try {
			const response = await fetch(
				`/api/groups/${encodeURIComponent(groupId)}/commentary`,
				{
					method: "DELETE",
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${localStorage.getItem("token")}`,
					},
					body: JSON.stringify({ id: entry.id }),
				},
			);
			if (!response.ok) {
				const result = (await response.json().catch(() => null)) as
					| { error?: string }
					| null;
				throw new Error(result?.error || "Could not remove this note.");
			}
			setEntries((current) => current.filter((item) => item.id !== entry.id));
			if (editingId === entry.id) setEditingId(null);
			onCommentaryChanged();
		} catch (deleteError) {
			setError(
				deleteError instanceof Error
					? deleteError.message
					: "Could not remove this note.",
			);
		} finally {
			setDeletingId(null);
		}
	}

	if (!visible || verse === null) return null;

	return (
		<div className={styles.overlay} onClick={onClose}>
			<aside
				className={styles.drawer}
				aria-labelledby="commentary-title"
				aria-modal="true"
				role="dialog"
				onClick={(event) => event.stopPropagation()}
			>
				<header className={styles.drawerHeader}>
					<div>
						<h2 id="commentary-title" className={styles.title}>
							Verse notes
						</h2>
						<p className={styles.passage}>
							{passageLabel(book, chapter, verse, verse)}
						</p>
					</div>
					<button
						className={styles.closeButton}
						type="button"
						onClick={onClose}
						aria-label="Close verse notes"
					>
						×
					</button>
				</header>

				{!groupId ? (
					<p className={styles.groupPrompt}>
						Choose a group above to read and share notes with its members.
					</p>
				) : (
					<>
						<div className={styles.entryList} aria-live="polite">
							{loading && <p className={styles.noCommentary}>Loading group notes…</p>}
							{!loading && entries.length === 0 && !error && (
								<p className={styles.noCommentary}>
									No notes on this verse yet. Add the first group note below.
								</p>
							)}
							{entries.map((entry) => (
								<article key={entry.id} className={styles.entry}>
									<p className={styles.range}>
										{passageLabel(
											book,
											chapter,
											entry.startVerse,
											entry.endVerse,
										)}
									</p>
									<div className={styles.text}>
										{editingId === entry.id ? (
											<form className={styles.editForm} onSubmit={saveEdit}>
												<label className={styles.rangeField}>
													First verse
													<select
														value={editStartVerse}
														onChange={(event) => {
															const nextVerse = Number(event.target.value);
															setEditStartVerse(nextVerse);
															if (nextVerse > editEndVerse) {
																setEditEndVerse(nextVerse);
															}
														}}
													>
														{Array.from(
															{ length: verseCount },
															(_, index) => index + 1,
														).map((number) => (
															<option key={number} value={number}>{number}</option>
														))}
													</select>
												</label>
												<label className={styles.rangeField}>
													Last verse
													<select
														value={editEndVerse}
														onChange={(event) =>
															setEditEndVerse(Number(event.target.value))
														}
													>
														{Array.from(
															{
																length: Math.max(
																	verseCount - editStartVerse + 1,
																	0,
																),
															},
															(_, index) => editStartVerse + index,
														).map((number) => (
															<option key={number} value={number}>{number}</option>
														))}
													</select>
												</label>
												<textarea
													className={styles.editInput}
													value={editText}
													onChange={(event) => setEditText(event.target.value)}
													maxLength={20000}
													required
													aria-label="Edit note text"
												/>
												<div className={styles.entryActions}>
													<button
														className={styles.actionButton}
														type="submit"
														disabled={savingId === entry.id || !editText.trim()}
													>
														{savingId === entry.id ? "Saving…" : "Save changes"}
													</button>
													<button
														className={styles.actionButton}
														type="button"
														onClick={() => setEditingId(null)}
														disabled={savingId === entry.id}
													>
														Cancel
													</button>
												</div>
											</form>
										) : (
											<MarkdownNote text={entry.text} groupId={groupId} />
										)}
									</div>
									<div className={styles.entryFooter}>
										<span className={styles.author}>{entry.author}</span>
										{entry.createdAt && (
											<time dateTime={entry.createdAt}>
												{new Date(entry.createdAt).toLocaleDateString()}
											</time>
										)}
									</div>
									{entry.canManage && editingId !== entry.id && (
										<div className={styles.entryActions}>
											<button
												className={styles.actionButton}
												type="button"
												onClick={() => beginEdit(entry)}
											>
												Edit
											</button>
											<button
												className={`${styles.actionButton} ${styles.removeButton}`}
												type="button"
												onClick={() => removeEntry(entry)}
												disabled={deletingId === entry.id}
											>
												{deletingId === entry.id ? "Removing…" : "Remove"}
											</button>
										</div>
									)}
								</article>
							))}
						</div>

						{error && <p className={styles.notice} role="alert">{error}</p>}

						<div className={styles.rangeFields}>
							<label className={styles.rangeField}>
								First verse
								<select
									value={startVerse}
									onChange={(event) => {
										const nextVerse = Number(event.target.value);
										setStartVerse(nextVerse);
										if (nextVerse > endVerse) setEndVerse(nextVerse);
									}}
								>
									{Array.from({ length: verseCount }, (_, index) => index + 1).map(
										(number) => (
											<option key={number} value={number}>{number}</option>
										),
									)}
								</select>
							</label>
							<label className={styles.rangeField}>
								Last verse
								<select
									value={endVerse}
									onChange={(event) => setEndVerse(Number(event.target.value))}
								>
									{Array.from(
										{ length: Math.max(verseCount - startVerse + 1, 0) },
										(_, index) => startVerse + index,
									).map((number) => (
										<option key={number} value={number}>{number}</option>
									))}
								</select>
							</label>
						</div>
						<CommentBox onSubmit={handleSubmit} disabled={submitting} />
					</>
				)}
			</aside>
		</div>
	);
}
