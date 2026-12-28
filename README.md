# Captain Sparrow V12 — No Login

Captain Sparrow is an AI-powered learning website. V12 removes the complete sign-in and account system. Visitors can open the website and use the learning workspace without creating an account or logging in.

## V12 changes
- Removed login, sign-up, Google OAuth, account/session checks, and account-only API routes.
- Removed cloud chat history and owner dashboard that depended on accounts. Chat history exists only while the current browser tab/session remains open.
- Study focus timer and learning progress work locally in the browser.
- Keeps the current ship, compass, and antique wheel image assets.
- Gemini API key is read only by the server from `GEMINI_API_KEY`; it is not exposed in frontend code.

## Run locally
1. Install Node.js 18 or newer.
2. Run `npm install`.
3. Set `GEMINI_API_KEY` in the hosting environment (or a local `.env` file if you use a dotenv loader; this package does not load `.env` automatically).
4. Run `npm start`.
5. Open `http://localhost:3000`.

## Hosting requirements
Use a Node.js hosting service that runs `npm start`. Set `GEMINI_API_KEY` and optionally `GEMINI_MODEL` as server environment variables. Do not paste the API key into `public/app.js`, `public/index.html`, or a public GitHub commit.

## Important
No-login means anyone who can access the website can use its AI features. Protect the Gemini key on the server and configure usage limits/monitoring in Google AI Studio. This version does not provide per-user chat history or account-based owner controls.
