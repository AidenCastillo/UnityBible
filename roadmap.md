High priority / core product

Secure auth flow
Replace localStorage token storage with a secure session approach (preferably httpOnly cookies) and validate auth server-side.
Add route protection middleware
Protect authenticated pages like /home, /groups/\*, /bible, /notes, /prayers, /discussion, /verses so unauthenticated users are redirected before rendering.

Replace client-side redirects with router-based navigation
Use Next.js router navigation instead of window.location.href for smoother SPA behavior.
Add typed API responses and safer state handling
Introduce proper TypeScript types for auth/user/group responses and avoid loosely typed state like useState(null).
Improve home page data loading UX
Add skeleton loaders, error states, and retry handling for the initial auth/user fetch.
Implement real group join/create flows
Add validation, duplicate-group handling, invite links, success/error feedback, and server-side persistence for group actions.
Add tests for auth and core screens
Add unit/integration tests for login, logout, home page redirects, and group join/create flows.
Add robust error handling for API failures
Surface meaningful error messages for failed login, token refresh, group actions, and missing data.

Feature gaps / app functionality

Build the actual Bible reader experience
Add chapter/verse navigation, search, bookmarks, and reading progress.

Implement prayers feature
Support creating prayers, commenting, marking as answered, and viewing prayer history.
Implement discussion threads
Add thread creation, replies, editing, deletion, ordering, and basic moderation.
Add search and filtering
Search across notes, prayers, discussion threads, and verses.

Add real-time updates
Sync discussions/prayers in near real time for collaborative use.
Add group roles and permissions
Distinguish admins, moderators, and regular members with proper access controls.

Add invite management
Support sending invites, revoking invitations, and sharing join links.
Add moderation/reporting tools
Allow users or admins to report inappropriate content and moderate abuse.

UX / UI

Replace placeholder content on the home page
The “UnityBible” card currently links back to /; either remove it or wire it to a real feature.
Improve responsive layout
Make the home page and all feature pages work well on mobile, tablet, and desktop.
Add loading skeletons and empty states
Use consistent UI for blank lists, failed loads, and pending requests.
Improve accessibility
Add keyboard navigation, ARIA labels, better focus states, and screen-reader-friendly content.
Add dark mode and theme preferences
Support light/dark mode and save user preference.
Improve visual consistency
Standardize spacing, typography, card styles, and button behavior across the app.
Add page metadata and SEO basics
Add titles, descriptions, and social-sharing metadata for important pages.

Data / performance / reliability

Add pagination or infinite scroll
Prevent large lists from becoming unwieldy and slow.
Add caching for frequently used data
Cache user/group data and static content to improve performance.
Add server-side rendering or partial preloading where appropriate
Reduce perceived loading times and improve perceived performance.
Add error boundaries
Prevent app-wide crashes from broken component state or runtime errors.
Add graceful recovery for network failures
Retry requests, show offline-friendly messages, and preserve user input.
Add audit logging for sensitive actions
Track content changes, group joins, invites, bans, and admin actions.
Add content version/history
Support restoring previous versions of notes or prayers.

Quality / engineering

Add a real test suite
Add unit, integration, and end-to-end tests for core flows.
Add CI/CD pipeline
Run linting, type checking, tests, and build checks automatically on PRs.

Add rate limiting and abuse protection
Protect login, join, and content-creation endpoints from spam and abuse.
Add environment/config hardening
Standardize env vars, secrets handling, and deployment config.
Add linting and formatting enforcement
Enforce consistent code style and catch common issues automatically.
Add component documentation/storybook
Improve reusability and make UI components easier to maintain.
Refactor repeated page logic into reusable hooks/components
Reduce duplication across pages such as auth checks, loading states, and cards.

Nice-to-have / future enhancements

Add image/file upload support
Allow profile pictures, note attachments, or prayer media.
Add export/import features
Export notes, prayers, or group data for backup or migration.
Add analytics and event tracking
Measure feature adoption and identify friction points.
Add localization/i18n support
Prepare the app for multiple languages and regions.
Add password reset and email verification
Improve account recovery and onboarding flow.
