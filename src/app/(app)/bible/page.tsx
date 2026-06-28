"use client";
import { useEffect, useState } from "react";
import styles from "./page.module.css";
import VerseBlock from "./VerseBlock";
import CommentaryPanel from "./ComentaryPanel";
import CommentBox from "./CommentBox";
import CommentaryDrawer from "./CommentaryDrawer";
// import styles from "../globals.css";

interface BibleVersionData {
    books: {
        [key: string]: {
            chapters: number;
        };
    };
}

interface UserData {
    version: string;
    versionData: BibleVersionData;
    currentReading: {
        book: string;
        chapter: number;
    };
    commentary: {
        verse: string;
        text: string;
    }[];
}
interface BookData {
    // @ts-expect-error Ignore the info property, it's not relevant to the book data structure
    Info: {
    Copyright: string;
    Language: string;
    Meaningless: string;
    Timestamp: string;
    Translation: string;
  };
  [bookName: string]: {
    [chapter: string]: {
      [verse: string]: string;
    };
  };
}



async function loadBibleData(version: string): Promise<BibleVersionData> {
    // Get bible data from cache
    const url = `/${version}/bible.json`;
    const response = await fetch(url);
    const data = await response.json();
    console.log("Bible data loaded:", data);
    return data;
}

async function loadUserData(): Promise<UserData> {
    // Get user data from cache
    const response = await fetch("/user.json");
    const data = await response.json();

    const userData: UserData = {
        version: data.version || "NIV",
        versionData: data.versionData || (await loadBibleData(data.version || "NIV")),
        currentReading: data.currentReading || { book: "Genesis", chapter: 1 },
        commentary: data.commentary || [],
    }

    console.log("User data loaded:", data);
    return userData;
}

async function loadBookData(version: string, book: string): Promise<BookData> {
    // Get book data from cache
    const url = `/${version}/${book}.json`;
    const response = await fetch(url);
    const data = await response.json();
    console.log("Book data loaded:", data);
    return data;
}



async function saveUserData(data: UserData){
    const url = "/user.json";
    const result = await fetch(url);
    const cache = await caches.open("unitybible-cache-v1");
    await cache.put(url, new Response(JSON.stringify(data)));
    console.log("User data saved:", result);
    return result.json();
}



export default function Bible() {
    const [userData, setUserData] = useState(null as UserData | null);
    const [bibleData, setBibleData] = useState(null as BibleVersionData | null);
    const [bookData, setBookData] = useState(null as BookData | null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null as string | null);
    const [selectedVerse, setSelectedVerse] = useState<number | null>(null);

    const commentaryEntries = [
    { startVerse: 1, endVerse: 3, text: "Nahum opens with...", author: "John Doe" },
    { startVerse: 7, endVerse: 7, text: "The Lord is good...", author: "Jane Smith" }
    ];

    function getCommentaryForVerse(verse: number) {
    return commentaryEntries.filter(
        entry => verse >= entry.startVerse && verse <= entry.endVerse
    );
    }

    async function updateReading(data: UserData, book: string, chapter: number) {
        const newData = {
            ...data,
            currentReading: {
                book,
                chapter,
            },
        };

        if (!bibleData?.books[book]) {
            setError(`Book ${book} does not exist in version ${data.version}.`);
            return;
        }

        if (chapter < 1 || chapter > bibleData?.books[book]?.chapters) {
            setError(`Chapter ${chapter} is out of range for book ${book}.`);
            return;
        }

        await saveUserData(newData);
        setUserData(newData);
    }



    useEffect(() => {
        loadUserData()
            .then((data) => setUserData(data))
            .catch((err) => setError("Failed to load user settings."));
    }, []);

    useEffect(() => {
        if (!userData) return;

        const version = userData.version || "NIV";
        const book = userData.currentReading.book || "Genesis";

        Promise.resolve()
            .then(() => setLoading(true))
            .then(() => Promise.all([loadBibleData(version), loadBookData(version, book)]))
            .then(([bData, bkData]) => {
                setBibleData(bData);
                setBookData(bkData);
                setLoading(false);
        })
        .catch((err) => {
            setError(`Error loading chapter text: ${err.message}`);
            setLoading(false);
        });
    }, [userData?.version, userData?.currentReading.book]);
    return (
        <div>
            <div>
                
            </div>
            {userData && (
                <div>
                    <h1>{userData.version}</h1>
                    <div className={styles.bookSelection}>
                        <select
                            value={userData.currentReading.book}
                            onChange={e => updateReading(userData, e.target.value, 1)}
                        >
                            {Object.keys(bibleData?.books || {}).map(book => (
                                <option key={book} value={book}>
                                    {book}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className={styles.buttonContainer}>
                        <button className={styles.button} onClick={() => updateReading(userData, userData.currentReading.book, userData.currentReading.chapter - 1)}>
                            Previous
                        </button>
                        <button className={styles.button} onClick={() => updateReading(userData, userData.currentReading.book, userData.currentReading.chapter + 1)}>
                            Next
                        </button>
                    </div>
                    <div className={styles.readingInfo}>
                        <p>{userData.currentReading.book} {userData.currentReading.chapter}</p>
                    </div>
                    <div className={styles.readingContainer}>
                        {bookData && userData && (() => {
                            const bookName = userData.currentReading.book;
                            const chapter = userData.currentReading.chapter.toString();

                            const chapterData = bookData[bookName]?.[chapter];

                            if (!chapterData) return <p>Chapter not found.</p>;

                            return Object.entries(chapterData).map(([verse, text]) => (
                                <VerseBlock key={verse} verse={verse} text={text} onClick={(v) => setSelectedVerse(v)}/>
                            ));
                        })()}
                        {/* <CommentaryPanel commentary={userData.commentary} /> */}
                        <CommentaryDrawer
                        visible={selectedVerse !== null}
                        onClose={() => setSelectedVerse(null)}
                        entries={selectedVerse ? getCommentaryForVerse(selectedVerse) : []}
                        />

                    </div>
                    <div className={styles.buttonContainer}>
                        <button className={styles.button} onClick={() => updateReading(userData, userData.currentReading.book, userData.currentReading.chapter - 1)}>
                            Previous
                        </button>
                        <button className={styles.button} onClick={() => updateReading(userData, userData.currentReading.book, userData.currentReading.chapter + 1)}>
                            Next
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}
