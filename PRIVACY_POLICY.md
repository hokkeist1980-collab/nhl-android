# Privacy Policy (NHL Companion)

Last updated: 2026-12-16

This app displays NHL schedule and game information using public data from the NHL API (api-web.nhle.com). The schedule and game details are available without an account.

## Data collection

- **Guest mode:** no account is required. The app does not intentionally collect your name, phone number, precise location, contacts, photos, or payment information.
- **Optional account:** if you choose to sign in or register, the app sends your email address and password to the app's backend (the server address is configured by the app operator). The backend stores your email address, a one-way password hash (Argon2), optional display name, hashed refresh tokens, your notification/timezone preferences, and your favorite teams and games.
- Network requests are made to fetch public game and team data from the NHL API.

## Data sharing

- No personal data is sold.
- Account data is stored only on the app operator's backend and is not shared with third parties, except network calls to the NHL public API to display game data.
- No advertising or analytics SDKs are included.

## Account deletion

You can delete your account at any time from the app: sign in, then press «Удалить» in the home screen header and confirm. Deleting the account removes the account record, refresh tokens, preferences, and favorite teams/games from the backend. You can also request deletion by calling `DELETE /me` with a valid access token.

## Security

- Passwords are stored only as Argon2 hashes.
- Refresh tokens are stored only as SHA-256 hashes and are rotated on every refresh.
- On Android/iOS, session tokens are stored in the platform secure storage (expo-secure-store).

## Children

The app is a general sports information viewer and is not directed to children under 13 for data collection purposes beyond what is described above.

## Contact

Replace this section with your support email before publishing, for example: your-email@example.com

## Changes

This policy may be updated; the "Last updated" date will change.

**Note:** You must host this policy at a public URL and enter that URL in Google Play Console (App content -> Privacy policy).
