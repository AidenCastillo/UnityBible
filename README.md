# Unity Bible

A collaborative Bible study app built with Next.js, TypeScript, and Tailwind CSS. It allows users to read the Bible, join groups, create prayers, and engage in discussions. Want groups to have a shared collection of study notes, bible commentaries, and prayer requests? Unity Bible is designed to facilitate that.

When groups come together to meet, topics are often lost in the shuffle. Unity Bible helps groups stay organized and focused on their shared goals.

Groups also come with member roles, management, and permissions, so that group leaders can manage their members and content effectively.

## Features

- User authentication and registration
- Bible reading and study tools
- Group management with member roles and permissions
- Prayer requests and discussion forums
- Responsive design for mobile and desktop devices
- Integration with external Bible resources

## API Documentation

View the full API documentation for Unity Bible at [docs/RestAPI.md](docs/RestAPI.md).

## Getting Started

Local development defaults to Postgres. Set `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, and `JWT_SECRET`. Supabase credentials can remain in `.env`; they do not switch the local backend.

To test Supabase before deployment, set `NEXT_PUBLIC_DATABASE_MODE=supabase`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. The mode is inlined into the browser bundle at build time, so set it to `supabase` for the Vercel build. Keep the service-role key server-only; it is required for server-side profile management.

Run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

We current have a vercel deployment at [https://unitybible.vercel.app](https://unitybible.vercel.app). This does not have the current database, several features are not included yet and the app is not fully functional. It is a old version of the app. We are working on a new deployment that will be fully functional and up to date with the current database.

We recommend you deploy your own instance of the app to Vercel and connect it to your own Postgres database. You can use the provided `.env.example` file as a template for your environment variables.
