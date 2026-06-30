export interface UserData {
    uid: string;
    groupId: string | null;
    version: string;
    currentReading: {
        book: string;
        chapter: number;
    };
    commentary: {
        [book: string]: {
            [chapter: string]: {
                [verse: string]: {
                    text: string;
                };
            };
        };
    }[];
    notes: {
        [title: string]: {
            text: string;
        };
    }
    prayers: {
        [title: string]: {
            text: string;
        };
    }
}

export interface BibleVersionData {
    books: {
        [key: string]: {
            chapters: number;
        };
    };
}
