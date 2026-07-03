"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import styles from "./page.module.css";
import VerseBlock from "./VerseBlock";
import CommentaryDrawer from "./CommentaryDrawer";
import type { UserData as ReaderProfile, BibleVersionData } from "../../../lib/Types";

interface BookData {
  Info: {
    Copyright: string;
    Language: string;
    Meaningless: string;
    Timestamp: string;
    Translation: string;
  };
  bookName: {
    [chapter: string]: {
      [verse: string]: string;
    };
  };
}

async function loadReaderProfile(): Promise<ReaderProfile> {
  const cache = await caches.open("unitybible-cache-v1");
  const cached = await cache.match("unitybible-user");

  if (cached) {
    const data = await cached.json();
    console.log("Loaded reader profile from cache:", data);
    return data;
  }

  // fallback to default
  const defaultProfile: ReaderProfile = {
    uid: "",
    groupId: null,
    version: "NIV",
    currentReading: { book: "Genesis", chapter: 1 },
    commentary: [],
    notes: {},
    prayers: {}
  };

  console.log("No cached reader profile found, using default.");
  return defaultProfile;
}

async function saveReaderProfile(data: ReaderProfile) {
  const cache = await caches.open("unitybible-cache-v1");
  await cache.put("unitybible-user", new Response(JSON.stringify(data)));
  console.log("Saved reader profile to cache:", data);
}

async function loadBibleData(version: string): Promise<BibleVersionData> {
  const response = await fetch(`/${version}/bible.json`);
  return response.json();
}

async function loadBookData(version: string, book: string): Promise<BookData> {
  const response = await fetch(`/${version}/${book}.json`);
  return response.json();
}

export default function Bible() {
  const searchParams = useSearchParams();

  const [readerProfile, setReaderProfile] = useState<ReaderProfile | null>(null);
  const [bibleData, setBibleData] = useState<BibleVersionData | null>(null);
  const [bookData, setBookData] = useState<BookData | null>(null);
  const [selectedVerse, setSelectedVerse] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const urlBook = searchParams.get("book");
  const urlChapter = searchParams.get("chapter");
  const urlVerse = searchParams.get("verse");

  useEffect(() => {
    loadReaderProfile()
      .then((profile) => {
        // override with URL params if present
        const book = urlBook ? urlBook.charAt(0).toUpperCase() + urlBook.slice(1) : profile.currentReading.book;
        const chapter = urlChapter ? parseInt(urlChapter) : profile.currentReading.chapter;

        const updated = {
          ...profile,
          currentReading: { book, chapter }
        };

        setReaderProfile(updated);

        if (urlVerse) {
          setSelectedVerse(parseInt(urlVerse));
        }
      })
      .catch(() => setError("Failed to load reader profile."));
  }, []);

  useEffect(() => {
    if (!readerProfile) return;

    const version = readerProfile.version;
    const book = readerProfile.currentReading.book;

    setLoading(true);

    Promise.all([
      loadBibleData(version),
      loadBookData(version, book)
    ])
      .then(([bible, book]) => {
        setBibleData(bible);
        setBookData(book);
        setLoading(false);
      })
      .catch((err) => {
        setError("Failed to load Bible text.");
        setLoading(false);
      });
  }, [readerProfile?.version, readerProfile?.currentReading.book]);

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
      currentReading: { book, chapter }
    };

    await saveReaderProfile(updated);
    setReaderProfile(updated);
  }

  if (loading || !readerProfile || !bibleData || !bookData) {
    return <p>Loading...</p>;
  }

  const bookName = readerProfile.currentReading.book;
  const chapter = readerProfile.currentReading.chapter.toString();
  const chapterData = bookData[bookName]?.[chapter];

  return (
    <div>
      <h1>{readerProfile.version}</h1>

      {/* Book + Chapter Select */}
      <div className={styles.bookSelection}>
        <select
          value={bookName}
          onChange={(e) => updateReading(e.target.value, 1)}
        >
          {Object.keys(bibleData.books).map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>

        <select
          value={chapter}
          onChange={(e) => updateReading(bookName, parseInt(e.target.value))}
        >
          {Array.from({ length: bibleData.books[bookName].chapters }, (_, i) => i + 1)
            .map((ch) => (
              <option key={ch} value={ch}>{ch}</option>
            ))}
        </select>
      </div>

      <div className={styles.buttonContainer}>
        <button className={styles.button}
          onClick={() => {
            const prevChapter = readerProfile.currentReading.chapter - 1;
            if (prevChapter >= 1) {
              updateReading(bookName, prevChapter);
            }
          }}
          disabled={readerProfile.currentReading.chapter <= 1}
        >
          Previous Chapter
        </button>
        <button className={styles.button}
          onClick={() => {
            const nextChapter = readerProfile.currentReading.chapter + 1;
            if (nextChapter <= bibleData.books[bookName].chapters) {
              updateReading(bookName, nextChapter);
            }
          }}
          disabled={readerProfile.currentReading.chapter >= bibleData.books[bookName].chapters}
        >
          Next Chapter
        </button>
      </div>

      {/* Chapter Text */}
      <div className={styles.readingContainer}>
        {chapterData
          ? Object.entries(chapterData).map(([verse, text]) => (
              <VerseBlock
                key={verse}
                verse={verse}
                text={text}
                onClick={(v) => setSelectedVerse(v)}
              />
            ))
          : <p>Chapter not found.</p>
        }

        <CommentaryDrawer
          visible={selectedVerse !== null}
          onClose={() => setSelectedVerse(null)}
          entries={[]} // plug in your commentary logic
        />
      </div>
      <div className={styles.buttonContainer}>
        <button className={styles.button}
          onClick={() => {
            const prevChapter = readerProfile.currentReading.chapter - 1;
            if (prevChapter >= 1) {
              updateReading(bookName, prevChapter);
            }
          }}
          disabled={readerProfile.currentReading.chapter <= 1}
        >
          Previous Chapter
        </button>
        <button className={styles.button}
          onClick={() => {
            const nextChapter = readerProfile.currentReading.chapter + 1;
            if (nextChapter <= bibleData.books[bookName].chapters) {
              updateReading(bookName, nextChapter);
            }
          }}
          disabled={readerProfile.currentReading.chapter >= bibleData.books[bookName].chapters}
        >
          Next Chapter
        </button>
      </div>
    </div>
  );
}
