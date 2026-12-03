# Data safety draft (Google Play Console) — review carefully

Based on the current app behavior (as in repo): fetches public NHL data over the network; no account/login in the app UI; no explicit code for analytics/ads SDKs added in `package.json` beyond Expo/RN stack (verify your final build).

## Suggested answers (typical) — confirm in Console
1. **Does your app collect or share any of the required user data types?**  
   - Likely: **No** for personal identifiers you collect from users (name/email/phone not asked). Network requests go to NHL servers for game data (this is not “collecting personal data from the user” in the same way as profiling them) — but read Play’s current definitions carefully.
2. **Data collected:** if you truly collect nothing about the user, state **No data collected**. If Play treats IP/device info in transit as something you must declare depending on policy wording, follow the wizard prompts honestly (common for apps that call APIs: often you still say data is transmitted to servers for functionality — check “Data is processed ephemerally?” / “Is data collected?” options carefully).
3. **Data shared:** if you send requests to `api-web.nhle.com`, that’s transmitting data to a third party to provide functionality — declare appropriately in the wizard (type: app activity / other as prompted). No selling of data.
4. **Security:** data in transit — use HTTPS (NHL API is HTTPS). No account data stored by you described.
5. **Deletion:** not applicable if no account and no server-side user data stored by you.

## You must also
- Match this to the **final** app binary and any SDKs added later (crashlytics, analytics, ads).  
- Put the real **privacy policy URL** in Play Console.  
- Replace contact email in `PRIVACY_POLICY.html` / `.md` before publishing.
