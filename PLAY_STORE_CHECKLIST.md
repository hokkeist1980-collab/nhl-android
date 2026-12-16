# Google Play Store checklist (NHL companion)

## App identity (done in repo)
- App name: **NHL** (`app.json`)
- Android package: **com.hokke.nhlbox**
- Android versionCode starts at **1** in `app.json`; CI overrides it with the monotonically increasing `github.run_number` and `versionName` with the release tag. EAS `production` uses `autoIncrement` with remote version source (`eas.json`).

## Build (EAS)
1. Install EAS CLI: `npm i -g eas-cli`
2. `cd D:\NHL-Android` then `npx eas login`
3. `npx eas build:configure` if needed (project linked to Expo account)
4. Production AAB: `npx eas build -p android --profile production`
5. Keep your upload keystore safe (EAS can manage it). First upload sets app signing; follow Play Console guidance.

## Build (GitHub Actions)
- Release APK is built and attached to GitHub Releases on push to `master`.
- Set repository variable `EXPO_PUBLIC_API_URL` (HTTPS) to enable sign-in; without it the app ships in guest mode.
- CI APK is debug-signed and suitable for GitHub Releases / sideloading; for Play upload use EAS production (AAB, upload keystore).

## Required in Play Console
- **Privacy policy URL** (host `PRIVACY_POLICY.md` / `.html` content, e.g. GitHub Pages or your site)
- **Data safety** form: follow `DATA_SAFETY_DRAFT.md` — guest mode collects nothing, optional account collects email/credentials, favorites and preferences
- **App access**: sign-in is optional (schedule and game details work in guest mode). Document that the account unlocks profile features only
- **Data deletion**: in-app account deletion («Удалить» in the home screen header) and `DELETE /me`; provide the deletion URL in Play Console
- **Ads**: declare whether ads are shown (currently none)
- **Content rating** questionnaire
- **Target audience** and **government apps** questions as applicable
- **Store listing**: title, short/full description, screenshots (phone), feature graphic (1024×500), app icon (512×512 exported from your master asset)
- **Contact details**: email (and optionally phone/website)

## Legal / content risks (important)
- Team names, logos, and NHL marks may require permission. Using official API data does not automatically grant trademark/logo usage rights for a commercial Play listing. Review NHL/league terms and consider using only text/stats if you lack rights.
- Ensure your use complies with NHL terms of service for API consumers.
- Host the backend over HTTPS in production and set a real `JWT_ACCESS_SECRET` (≥ 32 random characters) and `CORS_ORIGIN`.

## Technical notes
- Removed extra `blockedPermissions` from `app.json` (was blocking system alert/storage permissions unnecessarily).
- If you add analytics, crash reporting, or ads later, update privacy policy and Data Safety before release.

## After store approval
- Test closed/internal track first (`preview` profile builds APK for internal testing if desired).
