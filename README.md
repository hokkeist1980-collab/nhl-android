# NHL Android (Expo)

Мобильное приложение (Expo / React Native) для просмотра расписания и результатов NHL.

## Что внутри

- `src/` — приложение Expo Router (экраны расписания, матча, логина).
- `backend/` — NestJS + Prisma backend (auth/users/NHL proxy; для полного запуска нужен PostgreSQL).
- `assets/` — иконки и логотипы команд.
- `.github/workflows/android-apk.yml` — CI-сборка Android APK.

## Требования

- Node.js 22+
- npm
- Для Android-сборки/запуска: Android SDK / emulator или устройство
- Для backend: PostgreSQL

## Запуск мобильного приложения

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

## Переменные окружения (app)

Приложение читает URL backend из `EXPO_PUBLIC_API_URL`.

Пример (PowerShell):

```powershell
$env:EXPO_PUBLIC_API_URL="http://192.168.1.10:4000"
npm run start
```

По умолчанию в коде используется `http://localhost:4000` (для реального телефона обычно нужно указать LAN/IP хоста).

## Запуск backend (опционально)

```bash
cd backend
npm ci
cp .env.example .env
# настройте DATABASE_URL и JWT_* в .env
npm run prisma:generate
npm run prisma:migrate
npm run start:dev
```

Backend по умолчанию слушает `http://localhost:4000`, Swagger: `/docs`.

## Ассеты

Скрипт генерации базовых иконок (требует `Pillow`):

```bash
python make_assets.py
```

## Примечания

- Данные матчей загружаются из публичного NHL API (`api-web.nhle.com`).
- В репозитории есть store/checklist документы: `PLAY_STORE_CHECKLIST.md`, `PRIVACY_POLICY.md`, `DATA_SAFETY_DRAFT.md`.
