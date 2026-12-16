# Data safety draft (Google Play Console) — review carefully

Last updated: 2026-12-16. Based on the current app behavior.

## Actual app behavior (as in repo)

- Guest mode: the app fetches public NHL data over HTTPS (`api-web.nhle.com`); no account required, no personal data collected in guest mode.
- Optional account (email + password) served by the operator's own backend:
  - collected: email address, password (stored as Argon2 hash), optional display name, notification/timezone preferences, favorite teams and games, refresh tokens (stored as SHA-256 hashes);
  - purpose: account management and app functionality (App functionality / Account management);
  - shared with third parties: no (the backend operator is the developer);
  - encrypted in transit: only if the backend is served over HTTPS (recommended and required for production);
  - deletion: available in-app («Удалить» in the home screen header when signed in) and via `DELETE /me`.
- No analytics, crash reporting, ads, or payment SDKs are included in `package.json`.
- Session tokens on the device are stored in expo-secure-store (Android Keystore / iOS Keychain); on web the build falls back to localStorage.

## Suggested answers for the Play Console wizard

1. **Does your app collect or share any of the required user data types?**
   - Yes, because the optional account feature collects **Email address** (and account credentials) and **App activity** (favorites/preferences) for App functionality and Account management.
   - If you ship the app strictly in guest mode without a configured backend (`EXPO_PUBLIC_API_URL` unset), account features are unreachable, but the binary still contains the login UI — declare the account data honestly rather than claiming "No data collected".
2. **Is all user data encrypted in transit?**
   - Yes, only if the backend is served over HTTPS. Do not enable plain HTTP for production builds.
3. **Do you provide a way for users to request that their data be deleted?**
   - Yes — in-app account deletion and `DELETE /me`.
4. **Data shared:** no selling; NHL API requests are functional requests for public game data.
5. **Security practices:** data encrypted in transit (HTTPS), deletion mechanism available.

## You must also

- Match this to the **final** app binary and any SDKs added later (crashlytics, analytics, ads).
- Put the real **privacy policy URL** in Play Console and replace the contact email in `PRIVACY_POLICY.html` / `.md`.
- Provide the account-deletion URL (Play Console → App content → Data deletion) pointing to your privacy policy / deletion instructions.
