# NHL Android (Expo)

Мобильное приложение для просмотра расписания, результатов и подробной статистики матчей NHL.

## Структура

- `src/` — мобильное приложение на Expo Router (главный экран с каруселью дат, экран матча, вход в аккаунт).
- `backend/` — NestJS + Prisma (auth/users/NHL proxy; для продакшена требуется PostgreSQL).
- `assets/` — иконки, плитки карусели и логотипы команд.
- `.github/workflows/android-apk.yml` — CI: APK, релиз на GitHub и проверка backend.
- `docs/` — планы и рабочие заметки.

## Требования

- Node.js 22+
- npm
- Для Android-сборки: Android SDK / emulator либо устройство
- Для backend: PostgreSQL

## Запуск приложения

```bash
npm ci
npm run start
```

Полезные команды:

```bash
npm run android
npm run web
npm run typecheck
npm run lint
```

### Язык интерфейса

По умолчанию приложение открывается на русском языке. В верхней панели главного экрана и на экране входа есть переключатель `RU | EN`; выбранный язык сохраняется между запусками.

### Режим работы и backend

Расписание, счёт и разбор матчей берутся напрямую из публичного NHL API и доступны **без входа** (гостевой режим). Аккаунт нужен только для функций, привязанных к профилю (избранное, настройки), и включается кнопкой «Войти».

URL backend задаётся переменной `EXPO_PUBLIC_API_URL` на этапе сборки. Если переменная не задана, используется `http://localhost:4000` — на телефоне это приведёт к недоступности входа, но гостевой режим продолжит работать.

```powershell
$env:EXPO_PUBLIC_API_URL="http://192.168.1.10:4000"
npm run start
```

Для Android release-сборок по HTTP нужен разрешённый cleartext-трафик; для продакшена используйте HTTPS.

## Запуск backend (опционально)

```bash
cd backend
npm ci
cp .env.example .env
# укажите DATABASE_URL и JWT_ACCESS_SECRET (минимум 32 случайных символа)
npm run prisma:generate
npm run prisma:migrate
npm run start:dev
```

Backend слушает `http://localhost:4000`, Swagger: `/docs`.

Команды backend:

```bash
npm run build        # сборка
npm run lint         # ESLint
npm test             # unit-тесты (jest)
npm run prisma:deploy
```

Основные эндпоинты: `POST /auth/register|login|refresh|logout`, `GET /me`, `DELETE /me` (удаление аккаунта), `PATCH /me/preferences`, `GET/PATCH /favorites/...`, `GET /nhl/schedule|game/:id`. Вход валидируется через DTO (`ValidationPipe` с `whitelist`), включён rate limiting (`ThrottlerGuard`), в продакшене обязателен `CORS_ORIGIN`.

## CI и релизы

Workflow `.github/workflows/android-apk.yml`:

- собирает release APK и публикует его в GitHub Releases (тег `vX.Y.Z` вычисляется из предыдущего тега);
- запускает smoke-тест на эмуляторе;
- выполняет `npm run lint` и `npm run typecheck`;
- отдельная job `backend` устанавливает зависимости, генерирует Prisma Client, запускает тесты и сборку.

Чтобы в APK был зашит адрес backend, задайте переменную репозитория `EXPO_PUBLIC_API_URL` (Settings → Secrets and variables → Actions → Variables). Без неё APK работает в гостевом режиме.

## Ассеты

Иконки генерируются скриптом `make_assets.py` (нужен Python с `Pillow`):

```bash
python make_assets.py
```

Скрипт перезаписывает `icon.png`, `splash-icon.png`, `favicon.png` и `android-icon-*.png` сгенерированными вариантами.

## Документы для Google Play

- `PLAY_STORE_CHECKLIST.md` — чек-лист публикации.
- `PRIVACY_POLICY.md` / `PRIVACY_POLICY.html` — политика конфиденциальности.
- `DATA_SAFETY_DRAFT.md` — черновик ответов для Data Safety.
