"use client";
import { useEffect, useState } from "react";
import styles from "./page.module.css";
// import styles from "../globals.css";

interface BibleData {
    books: {
        [key: string]: {
            chapters: number;
        };
    };
}

interface UserData {
    version: string;
    versionData: BibleData;
    currentReading: {
        book: string;
        chapter: number;
    };
}


async function loadBibleData(version: string): Promise<BibleData> {
    // Get bible data from cache
    const url = `/${version}/bible.json`;
    const response = await fetch(url);
    const data = await response.json();
    console.log("Bible data loaded:", data);
    return data;
}

async function loadUserData() {
    // Get user data from cache
    const response = await fetch("/user.json");
    const data = await response.json();
    console.log("User data loaded:", data);
    return data;
}

async function saveUserData(data: UserData) {
    const url = "/user.json";
    const result = await fetch(url);
    const cache = await caches.open("unitybible-cache-v1");
    await cache.put(url, new Response(JSON.stringify(data)));
    console.log("User data saved:", result);
    return result.json();
}



export default function Bible() {
    const [userData, setUserData] = useState(null as UserData | null);
    const [bibleData, setBibleData] = useState(null as BibleData | null);

    async function updateReading(data: UserData, book: string, chapter: number) {
        const newData = {
            ...data,
            currentReading: {
                book,
                chapter,
            },
        };
        await saveUserData(newData);
        setUserData(newData);
    }
    useEffect(() => {
        loadUserData().then(data => setUserData(data));
        loadBibleData(userData?.version || "NIV").then(data => setBibleData(data));
    }, []);
    return (
        <div>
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
                    <div className={styles.readingInfo}>
                        <p>{userData.currentReading.book} {userData.currentReading.chapter}</p>
                    </div>
                    <div className={styles.readingContainer}>
                        <p>Reading content for {userData.currentReading.book} {userData.currentReading.chapter} goes here.</p>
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
