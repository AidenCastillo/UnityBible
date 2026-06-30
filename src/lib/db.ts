import { Client, Pool } from "pg"
// const client = await new Client().connect();
export const db = new Pool({
    // connectionString: process.env.DATABASE_URL,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    host: process.env.POSTGRES_HOST,
    port: Number(process.env.POSTGRES_PORT),
    database: process.env.POSTGRES_DB,
})

// export async function query() {
//     const res = await client.query("SELECT $1::text as message", ["Hello world!"])
//     console.log(res.rows[0].message) // Hello world!
//     await client.end()
// }
