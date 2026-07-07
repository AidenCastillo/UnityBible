import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { RouteContext } from "@/lib/Types";
import { verifyAuth } from "@/lib/auth";

type CommentaryRouteParams = {
    book: string;
    chapter: number;
    verse: number;
};
export async function GET(req: NextRequest, context: RouteContext) {
    const user = await verifyAuth(req);

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { group_id: guid } = await context.params;

    const { searchParams } = new URL(req.url);
    const book = searchParams.get("book");
    const chapter = parseInt(searchParams.get("chapter") || "0", 10);
    const verse = parseInt(searchParams.get("verse") || "0", 10);

    const commentaryRes = await db.query(
        `SELECT c.start_verse, c.end_verse, c.text, u.id AS user_id, u.display_name AS author
         FROM commentary c
            JOIN users u ON c.user_id = u.id
            WHERE c.group_id = $1 AND c.book = $2 AND c.chapter = $3 AND c.start_verse = $4
            ORDER BY c.start_verse`,
        [guid, book, chapter, verse]
    );

    return NextResponse.json(commentaryRes.rows);
}

export async function POST(req: NextRequest, context: RouteContext) {
    const user = await verifyAuth(req);

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { group_id: guid } = await context.params;

    const { searchParams } = new URL(req.url);
    const book = searchParams.get("book");
    const chapter = parseInt(searchParams.get("chapter") || "0", 10);
    const verse = parseInt(searchParams.get("verse") || "0", 10);

    const body = await req.json();

    console.log("Received POST request for commentary:", {
        group_id: guid,
        book,
        chapter,
        verse,
        text: body.text,
        user_id: user.id
    });

    // Check if user is a member of the group
    const membershipRes = await db.query(
        `SELECT * FROM group_members WHERE user_id = $1 AND group_id = $2`,
        [user.id, guid]
    );
    if (membershipRes.rows.length === 0) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Insert the new commentary entry in book, chapter, and verse
    const id = crypto.randomUUID()
    const insertRes = await db.query(
        `INSERT INTO commentary (id, group_id, book, chapter, start_verse, end_verse, text, user_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW()) RETURNING *`,
        [id, guid, book, chapter, verse, verse, body.text, user.id]
    );

    return NextResponse.json(insertRes.rows[0], { status: 201 });
}
