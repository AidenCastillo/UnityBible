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

export interface Group {
    id: string;
    name: string;
    code: string;
    description: string;
    settings: {
        [key: string]: any;
    };
    created_at: string;
}
