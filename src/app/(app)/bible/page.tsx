"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import styles from "./page.module.css";
import VerseBlock from "./VerseBlock";
import CommentaryDrawer from "./CommentaryDrawer";
import type { Group, ReaderProfile, BibleVersionData } from "@/lib/Types";
import { loadUser } from "@/components/AuthProvider";

type CommentaryMarkerState = {
	key: string;
	verses: Set<number>;
	error: string;
};

type BookData = {
	Info: {
		Copyright: string;
		Language: string;
		Meaningless: string;
		Timestamp: string;
		Translation: string;
	};
	Chapters: {
		[book: string]: {
			[chapter: string]: {
				[verse: string]: string;
			};
		};
	};
};

async function loadReaderProfile(): Promise<ReaderProfile> {
	const cache = await caches.open("unitybible-cache-v1");
	const cached = await cache.match("unitybible-reader");

	if (cached) {
		return cached.json();
	}

	return {
		version: "NIV",
		currentReading: { book: "Genesis", chapter: 1 },
	};
}

async function saveReaderProfile(data: ReaderProfile) {
	const cache = await caches.open("unitybible-cache-v1");
	await cache.put("unitybible-reader", new Response(JSON.stringify(data)));
}

async function loadBibleData(version: string): Promise<BibleVersionData> {
	const response = await fetch(`/${version}/bible.json`);
	return response.json();
}

async function loadBookData(version: string, book: string): Promise<BookData> {
	const response = (await fetch(`/${version}/${book}.json`)).json();
	// needs to restrucutre to fit the BookData type
	const data = await response;
	const bookData: BookData = {
		Info: data.Info,
		Chapters: {
			[book]: data[book],
		},
	};
	return bookData;
}

export default function Bible() {
	const searchParams = useSearchParams();

	const [readerProfile, setReaderProfile] = useState<ReaderProfile | null>(
		null,
	);
	const [groups, setGroups] = useState<Group[]>([]);
	const [bibleData, setBibleData] = useState<BibleVersionData | null>(null);
	const [bookData, setBookData] = useState<BookData | null>(null);
	const [selectedVerse, setSelectedVerse] = useState<number | null>(null);
	const [commentaryMarkers, setCommentaryMarkers] =
		useState<CommentaryMarkerState | null>(null);
	const [commentaryRefresh, setCommentaryRefresh] = useState(0);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const urlBook = searchParams.get("book");
	const urlChapter = searchParams.get("chapter");
	const urlVerse = searchParams.get("verse");

	const params = useParams();
	const group_id: string = Array.isArray(params.group_id)
		? params.group_id[0]
		: params.group_id || "";

	useEffect(() => {
		async function init() {
			const userData = await loadUser();

			if (userData) {
				setGroups(userData.group || []);
			}

			// Load cached reader profile
			const profile = await loadReaderProfile();

			// Apply URL overrides
			const book = urlBook
				? urlBook.charAt(0).toUpperCase() + urlBook.slice(1)
				: profile.currentReading.book;

			const chapter = urlChapter
				? parseInt(urlChapter)
				: profile.currentReading.chapter;

			const updated = {
				...profile,
				currentReading: { book, chapter },
			};

			setReaderProfile(updated);

			if (urlVerse) {
				setSelectedVerse(parseInt(urlVerse));
			}
		}

		init();
	}, [urlBook, urlChapter, urlVerse]);
	useEffect(() => {
		if (!readerProfile) return;

		const version = readerProfile.version;
		const book = readerProfile.currentReading.book;

		Promise.all([loadBibleData(version), loadBookData(version, book)])
			.then(([bible, book]) => {
				setBibleData(bible);
				setBookData(book);
				setLoading(false);
			})
			.catch(() => {
				setError("Failed to load Bible text.");
				setLoading(false);
			});
	}, [readerProfile]);

	useEffect(() => {
		if (!readerProfile || !bibleData || !bookData) return;
		if (!group_id) return;

		const controller = new AbortController();
		const currentProfile = readerProfile;
		const key = `${group_id}|${currentProfile.currentReading.book}|${currentProfile.currentReading.chapter}`;
		const maxVerse = Object.keys(
			bookData.Chapters[currentProfile.currentReading.book]?.[
				String(currentProfile.currentReading.chapter)
			] || {},
		).length;
		async function loadCommentaryMarkers() {
			const params = new URLSearchParams({
				book: currentProfile.currentReading.book,
				chapter: String(currentProfile.currentReading.chapter),
			});
			try {
				const response = await fetch(
					`/api/groups/${encodeURIComponent(group_id)}/commentary?${params}`,
					{
						headers: {
							Authorization: `Bearer ${localStorage.getItem("token")}`,
						},
						signal: controller.signal,
					},
				);
				if (!response.ok) {
					throw new Error(
						"Could not check for group notes on this chapter.",
					);
				}
				const entries = (await response.json()) as {
					startVerse: number;
					endVerse: number;
				}[];
				const marked = new Set<number>();
				for (const entry of entries) {
					for (
						let number = Math.max(1, entry.startVerse);
						number <= Math.min(entry.endVerse, maxVerse);
						number += 1
					) {
						marked.add(number);
					}
				}
				setCommentaryMarkers({ key, verses: marked, error: "" });
			} catch (loadError) {
				if (
					loadError instanceof DOMException &&
					loadError.name === "AbortError"
				) {
					return;
				}
				setCommentaryMarkers({
					key,
					verses: new Set(),
					error:
						loadError instanceof Error
							? loadError.message
							: "Could not check for group notes on this chapter.",
				});
			}
		}

		void loadCommentaryMarkers();
		return () => controller.abort();
	}, [group_id, readerProfile, bibleData, bookData, commentaryRefresh]);

	async function updateReading(book: string, chapter: number) {
		if (!bibleData?.books[book]) {
			setError(`Book ${book} does not exist.`);
			return;
		}

		if (chapter < 1 || chapter > bibleData.books[book].chapters) {
			setError(`Chapter ${chapter} is out of range.`);
			return;
		}

		const updated = {
			...readerProfile!,
			currentReading: { book, chapter },
		};

		await saveReaderProfile(updated);
		setReaderProfile(updated);
	}
	const router = useRouter();
	function changeGroup(newGroupId: string, book: string, chapter: number) {
		const url = newGroupId
			? `/groups/${encodeURIComponent(newGroupId)}/bible?book=${encodeURIComponent(book)}&chapter=${chapter}`
			: `/bible?book=${encodeURIComponent(book)}&chapter=${chapter}`;

		router.push(url, { scroll: false });
	}

	if (loading) {
		return <p>Loading...</p>;
	}
	if (error || !readerProfile || !bibleData || !bookData) {
		return (
			<p role="alert">{error || "Bible reader could not be loaded."}</p>
		);
	}

	const bookName = readerProfile.currentReading.book;
	const chapter = readerProfile.currentReading.chapter.toString();
	const chapterData = bookData.Chapters[bookName]?.[chapter];
	const verseCount = Object.keys(chapterData || {}).length;
	const markerKey = `${group_id}|${bookName}|${chapter}`;
	const commentaryVerses =
		commentaryMarkers?.key === markerKey
			? commentaryMarkers.verses
			: new Set<number>();
	const commentaryError =
		commentaryMarkers?.key === markerKey ? commentaryMarkers.error : "";

	function markCommentaryRange(startVerse: number, endVerse: number) {
		setCommentaryMarkers((current) => {
			const verses =
				current?.key === markerKey
					? new Set(current.verses)
					: new Set<number>();
			for (let number = startVerse; number <= endVerse; number += 1) {
				verses.add(number);
			}
			return { key: markerKey, verses, error: "" };
		});
	}

	function refreshCommentaryMarkers() {
		setCommentaryMarkers(null);
		setCommentaryRefresh((current) => current + 1);
	}

	return (
		<div>
			<h1 className={styles.readerHeading}>
				{readerProfile.version} Bible
			</h1>

			<div className={styles.bookSelection}>
				<select
					value={bookName}
					onChange={(e) => updateReading(e.target.value, 1)}
				>
					{Object.keys(bibleData.books).map((b) => (
						<option key={b} value={b}>
							{b}
						</option>
					))}
				</select>

				<select
					value={chapter}
					onChange={(e) =>
						updateReading(bookName, parseInt(e.target.value))
					}
				>
					{Array.from(
						{ length: bibleData.books[bookName].chapters },
						(_, i) => i + 1,
					).map((ch) => (
						<option key={ch} value={ch}>
							{ch}
						</option>
					))}
				</select>

				<select
					value={group_id || ""}
					onChange={(e) => {
						const newGroup = e.target.value || null;
						if (newGroup) {
							changeGroup(newGroup, bookName, parseInt(chapter));
						} else {
							changeGroup("", bookName, parseInt(chapter));
						}
					}}
				>
					<option value="">No Group</option>
					{groups.map((group) => (
						<option key={group.id} value={group.id}>
							{group.name}
						</option>
					))}
				</select>
			</div>

			<h2 className={styles.readerHeading}>
				{bookName} {chapter}
			</h2>
			<p className={styles.readerSubheading}>
				Select a verse to read and share notes.
				{group_id &&
					" Marked verses have notes shared with your group."}
			</p>
			{commentaryError && (
				<p className={styles.commentaryError} role="status">
					{commentaryError}
				</p>
			)}
			<div className={styles.readingContainer}>
				{chapterData ? (
					Object.entries(chapterData).map(([verse, text]) => (
						<VerseBlock
							key={verse}
							verse={verse}
							text={text}
							hasCommentary={commentaryVerses.has(Number(verse))}
							onClick={(v) => setSelectedVerse(v)}
						/>
					))
				) : (
					<p>Chapter not found.</p>
				)}

				<CommentaryDrawer
					key={`${group_id}|${bookName}|${chapter}|${selectedVerse}`}
					visible={selectedVerse !== null}
					onClose={() => setSelectedVerse(null)}
					book={bookName}
					chapter={readerProfile.currentReading.chapter}
					verse={selectedVerse}
					verseCount={verseCount}
					groupId={group_id || ""}
					onCommentaryAdded={markCommentaryRange}
					onCommentaryChanged={refreshCommentaryMarkers}
				/>
			</div>
		</div>
	);
}
