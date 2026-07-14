export type ReaderProfile = {
    version: string;
    currentReading: {
        book: string;
        chapter: number;
    };
}

export type User = {
    id: string;
    display_name: string;
    email: string;
    role: "admin" | "member" | "guest";
    created_at: string;
}

export type BibleVersionData = {
    books: {
        [key: string]: {
            chapters: number;
        };
    };
}

export type Group = {
    id: string;
    name: string;
    code: string;
    description: string;
    settings: {
        [key: string]: boolean;
    };
    created_at: string;
}

export type GroupMember = {
    id: string;
    display_name: string;
    email: string;
    role: "admin" | "member";
}

export interface GroupJoinRequest {
    id: string;
    user_id: string;
    group_id: string;
    status: "pending" | "approved" | "rejected";
    created_at: string;
}

export type Prayer = {
    id: string;
    user_id: string;
    group_id: string;
    text: string;
    created_at: string;
}

export type RouteContext = {
  params: Promise<{ group_id: string }> // Must be a Promise in Next.js 15+
}
