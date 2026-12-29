# ShellSprint (Phase 2 in progress)

A simulated Linux terminal. No host commands run and no network requests are made by commands.

    npm install
    npm run dev                      # http://localhost:5173
    npm test                         # engine tests
    npx playwright install chromium  # once
    npm run e2e

61 of 61 commands, with pipes, > and >>. Each command's type and limit are shown beside the terminal.

## Firebase
Put VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_APP_ID in `.env.local`.

Test the security rules (needs Java 21 or newer):

    npx firebase emulators:exec --only firestore --project demo-shellsprint "npx vitest run rules-tests"

Publish the rules: `npx firebase login`, then `npx firebase deploy --only firestore:rules --project shellsprint-d0658`
