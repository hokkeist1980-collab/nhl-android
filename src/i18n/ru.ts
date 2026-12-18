export const ru = {
  // common
  "common.retry": "Повторить",
  "common.loading": "Загрузка",
  "common.back": "Назад",
  "common.cancel": "Отмена",
  "common.delete": "Удалить",
  "common.signIn": "Войти",
  "common.signOut": "Выйти",

  // language / theme switches
  "language.ru": "Русский",
  "language.en": "English",
  "theme.dark": "Тёмная тема",
  "theme.light": "Светлая тема",

  // favorites
  "favorites.addTeam": "Добавить команду {team} в избранное",
  "favorites.removeTeam": "Убрать команду {team} из избранного",
  "favorites.addGame": "Добавить матч в избранное",
  "favorites.removeGame": "Убрать матч из избранного",

  // standings
  "standings.title": "Турнирная таблица",
  "standings.button": "Таблица",
  "standings.open": "Открыть турнирную таблицу",
  "standings.loading": "Загружаем турнирную таблицу",
  "standings.empty": "Турнирная таблица пока пуста",
  "standings.team": "Команда",
  "standings.gp": "И",
  "standings.w": "В",
  "standings.l": "П",
  "standings.otl": "ПО",
  "standings.pts": "О",

  // home
  "home.guestMode": "Гостевой режим",
  "home.scheduleTitle": "Расписание дня",
  "home.loadingSchedule": "Загружаем расписание",
  "home.loadFailed": "Не удалось загрузить",
  "home.emptyTitle": "В этот день игр нет",
  "home.emptyHint": "Выберите другую дату в ленте дат.",
  "home.footer": "Данные получены из официального API NHL",
  "home.matchDetails": "Подробнее о матче",
  "home.venueTbd": "Регулярный сезон NHL",
  "home.gamesCount": "{n} игр",

  // date wheel
  "dateWheel.title": "ВЫБОР ДАТЫ",
  "dateWheel.hint": "ЛИСТАЙТЕ ВЛЕВО И ВПРАВО",

  // game screen
  "game.title": "Матч",
  "game.breakdown": "Подробный разбор",
  "game.quickSummary": "Быстрая сводка",
  "game.stats.shots": "Броски",
  "game.stats.score": "Счёт",
  "game.stats.hits": "Силовые приёмы",
  "game.stats.pim": "Штраф, мин",
  "game.topPlayers": "Лидеры {team}",
  "game.venueUnknown": "Арена: уточняется",
  "game.badId": "Некорректный идентификатор матча",
  "game.noData": "Нет данных",
  "game.loadFailed": "Не удалось загрузить матч",

  // player line
  "game.playerLine": "{name} — {goals}+{assists} ({points} очка), {sog} броска, {toi}",
  "game.goalieLine": "{name} — {saves} сейвов из {shotsAgainst} бросков{decision}",

  // login
  "login.title": "NHL Companion",
  "login.subtitleIn": "Вход в аккаунт",
  "login.subtitleUp": "Создать аккаунт",
  "login.emailPlaceholder": "Email",
  "login.passwordPlaceholder": "Пароль",
  "login.submitIn": "Войти",
  "login.submitUp": "Зарегистрироваться",
  "login.toggleToUp": "Нет аккаунта? Регистрация",
  "login.toggleToIn": "Уже есть аккаунт? Войти",
  "login.continueGuest": "Продолжить без аккаунта",
  "login.validationError": "Введите корректный email и пароль (минимум 8 символов).",
  "login.errorFallback": "Ошибка входа",

  // account
  "account.deleteConfirmTitle": "Удалить аккаунт?",
  "account.deleteConfirmBody": "Аккаунт, избранное и настройки будут удалены безвозвратно.",
  "account.deleteFailed": "Не удалось удалить аккаунт",

  // game states
  "state.live": "В игре",
  "state.final": "Матч окончен",
  "state.pre": "Ещё не начался",
  "state.unknown": "Статус неизвестен",
  "state.liveBadge": "LIVE",

  // period / live text
  "period.intermissionBeforeShootout": "Перерыв перед серией буллитов",
  "period.overtime": "Овертайм",
  "period.shootout": "Буллиты",
  "period.intermission": "Перерыв после {n}-го периода",
  "period.period": "{n}-й период",
  "period.inProgress": "Идёт матч",

  // final outcome
  "outcome.regulation": "В основное время",
  "outcome.overtime": "Овертайм",
  "outcome.shootout": "По буллитам",

  // time
  "time.tbd": "Время уточняется",
  "time.mskSuffix": " МСК",

  // errors
  "error.generic": "Что-то пошло не так. Попробуйте ещё раз.",
  "error.network": "Не удалось подключиться к серверу. Проверьте подключение к интернету.",
  "error.loginInvalid": "Неверный email или пароль.",
  "error.registerExists": "Этот email уже зарегистрирован.",
  "error.registerInvalid": "Проверьте введённые данные.",
  "error.rateLimit": "Слишком много попыток. Попробуйте позже.",
  "error.serverUnavailable": "Сервер временно недоступен. Попробуйте позже.",
  "error.sessionExpired": "Сессия истекла. Войдите снова.",
  "error.gameLoadNetwork": "Не удалось загрузить данные NHL. Проверьте подключение к интернету.",
  "error.gameLoadUnavailable": "Сервис NHL временно недоступен. Попробуйте позже.",
  "error.gameNotFound": "Матч не найден.",
  "error.gameLoadFailed": "Не удалось загрузить матч. Попробуйте ещё раз.",
  "error.scheduleLoadFailed": "Не удалось загрузить расписание NHL. Проверьте подключение к интернету или попробуйте обновить экран.",
} as const;

export type RuDict = typeof ru;
