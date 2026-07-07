"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import styles from "./page.module.css";
import VerseBlock from "./VerseBlock";
import CommentaryDrawer from "./CommentaryDrawer";
import type { Group, User, ReaderProfile, BibleVersionData } from "@/lib/Types";
import { useRouter } from "next/navigation";

interface BookData {
  Info: {
    Copyright: string;
    Language: string;
    Meaningless: string;
    Timestamp: string;
    Translation: string;
  };
  [book: string]: {
    [chapter: string]: {
      [verse: string]: string;
    };
  };
}

async function loadReaderProfile(): Promise<ReaderProfile> {
  const cache = await caches.open("unitybible-cache-v1");
  const cached = await cache.match("unitybible-reader");

  if (cached) {
    return cached.json();
  }

  return {
    version: "NIV",
    currentReading: { book: "Genesis", chapter: 1 }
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
  const response = await fetch(`/${version}/${book}.json`);
  return response.json();
}

export default function Bible() {
  const searchParams = useSearchParams();

  const [readerProfile, setReaderProfile] = useState<ReaderProfile | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [bibleData, setBibleData] = useState<BibleVersionData | null>(null);
  const [bookData, setBookData] = useState<BookData | null>(null);
  const [selectedVerse, setSelectedVerse] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const urlBook = searchParams.get("book");
  const urlChapter = searchParams.get("chapter");
  const urlVerse = searchParams.get("verse");

  const params = useParams();
  const group_id = params.group_id || null;

  useEffect(() => {
    async function init() {
      const token = localStorage.getItem("token");
      if (!token) {
        window.location.href = "/login";
        return;
      }

      // Load user from JWT
      const userRes = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!userRes.ok) {
        localStorage.removeItem("token");
        window.location.href = "/login";
        return;
      }

      const userData = await userRes.json();
      setUser(userData);

      // Load groups user belongs to
      const groupsRes = await fetch("/api/groups", {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (groupsRes.ok) {
        setGroups(await groupsRes.json());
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
        currentReading: { book, chapter }
      };

      setReaderProfile(updated);

      if (urlVerse) {
        setSelectedVerse(parseInt(urlVerse));
      }
    }

    init();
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
      .catch(() => {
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
  const router = useRouter();
  function changeGroup(newGroupId: string, book: string, chapter: number) {
    if (newGroupId) {
      router.push(`/groups/${newGroupId}/bible?book=${book}&chapter=${chapter}`);
    } else {
      router.push(`/bible?book=${book}&chapter=${chapter}`);
    }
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

      {/* Book + Chapter + Group Select */}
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
          {Array.from(
            { length: bibleData.books[bookName].chapters },
            (_, i) => i + 1
          ).map((ch) => (
            <option key={ch} value={ch}>{ch}</option>
          ))}
        </select>

        <select
          value={group_id || ""}
          onChange={(e) => {
            const newGroup = e.target.value || null;
            if (newGroup) {
              changeGroup(newGroup, bookName, parseInt(chapter));
            }else {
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
          book={bookName}
          chapter={readerProfile.currentReading.chapter}
          verse={selectedVerse}
          group_id={group_id || ""}
        />
      </div>
    </div>
  );
}
