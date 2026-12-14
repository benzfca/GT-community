# GT Community

A Thai-language personal growth web app with a members-only daily feed.

- Track reading, listening, notes, exercise, and personal goals.
- Review membership applications and manage access.
- Choose daily activity totals to share with approved members, update or withdraw a report, and send encouragement.

## V1.4 preview

The release includes daily check-ins, listening lists, bookshelves, and optional email OTP. To enable email login, set `GT_AUTH_URL` to the Supabase project URL and `GT_AUTH_PUBLISHABLE_KEY` to its publishable key. Both are visible to browsers. Use a six-digit OTP with `{{ .Token }}` in the sign-up and magic link templates. Configure SMTP for external recipients. Without these settings the app uses ChatGPT sign-in.

Existing active members can link a verified matching email in Settings while signed in with ChatGPT. New email members require approval. Run `npm run dev` or `npm run build` to generate the browser authentication bundle.

## Development

Use Node.js 22.13+ and npm. See [Setup](SETUP.md) for installation, local development, and D1 migration commands. Apply the SQL migrations in `drizzle/` in numeric order to a fresh database.

## Configuration

This source snapshot excludes the production database, project ID, and owner identity. Configure a separate D1 binding named `DB` and supply the server-side variable `GT_OWNER_SHA256` as the lowercase hexadecimal SHA-256 digest of the owner's trimmed, lowercased sign-in email. Without this setting no account receives administrator privileges.

The app expects a trusted ChatGPT Sites identity layer. For an independent deployment, replace the authentication adapter with server-verified authentication and prevent direct clients from supplying identity headers. Keep development sign-in simulation local. GitHub Pages alone cannot run the API.

The GitHub copy is independent of the running site. Changes here do not deploy automatically.
