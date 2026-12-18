import type { RuDict } from "./ru";

export const en: Record<keyof RuDict, string> = {
  // common
  "common.retry": "Retry",
  "common.loading": "Loading",
  "common.back": "Back",
  "common.cancel": "Cancel",
  "common.delete": "Delete",
  "common.signIn": "Sign in",
  "common.signOut": "Sign out",

  // language / theme switches
  "language.ru": "Russian",
  "language.en": "English",
  "theme.dark": "Dark theme",
  "theme.light": "Light theme",

  // favorites
  "favorites.addTeam": "Add {team} to favorites",
  "favorites.removeTeam": "Remove {team} from favorites",
  "favorites.addGame": "Add match to favorites",
  "favorites.removeGame": "Remove match from favorites",

  // standings
  "standings.title": "Standings",
  "standings.button": "Standings",
  "standings.open": "Open standings",
  "standings.loading": "Loading standings",
  "standings.empty": "Standings are empty for now",
  "standings.team": "Team",
  "standings.gp": "GP",
  "standings.w": "W",
  "standings.l": "L",
  "standings.otl": "OTL",
  "standings.pts": "PTS",

  // home
  "home.guestMode": "Guest mode",
  "home.scheduleTitle": "Schedule of the day",
  "home.loadingSchedule": "Loading schedule",
  "home.loadFailed": "Could not load",
  "home.emptyTitle": "No games on this date",
  "home.emptyHint": "Pick another date in the date strip.",
  "home.footer": "Data from the official NHL API",
  "home.matchDetails": "Match details",
  "home.venueTbd": "NHL Regular Season",
  "home.gamesCount": "{n} games",

  // date wheel
  "dateWheel.title": "SELECT DATE",
  "dateWheel.hint": "SWIPE LEFT OR RIGHT",

  // game screen
  "game.title": "Game",
  "game.breakdown": "Detailed breakdown",
  "game.quickSummary": "Quick summary",
  "game.stats.shots": "Shots",
  "game.stats.score": "Score",
  "game.stats.hits": "Hits",
  "game.stats.pim": "Penalty minutes",
  "game.topPlayers": "Top players for {team}",
  "game.venueUnknown": "Venue: TBD",
  "game.badId": "Invalid game ID",
  "game.noData": "No data",
  "game.loadFailed": "Could not load the game",

  // player line
  "game.playerLine": "{name} — {goals}+{assists} ({points} pts), {sog} shots, {toi}",
  "game.goalieLine": "{name} — {saves} saves on {shotsAgainst} shots{decision}",

  // login
  "login.title": "NHL Companion",
  "login.subtitleIn": "Sign in to your account",
  "login.subtitleUp": "Create account",
  "login.emailPlaceholder": "Email",
  "login.passwordPlaceholder": "Password",
  "login.submitIn": "Sign in",
  "login.submitUp": "Sign up",
  "login.toggleToUp": "No account? Sign up",
  "login.toggleToIn": "Already have an account? Sign in",
  "login.continueGuest": "Continue without an account",
  "login.validationError": "Enter a valid email and a password (at least 8 characters).",
  "login.errorFallback": "Sign-in error",

  // account
  "account.deleteConfirmTitle": "Delete account?",
  "account.deleteConfirmBody": "Your account, favorites and settings will be deleted permanently.",
  "account.deleteFailed": "Could not delete account",

  // game states
  "state.live": "Live",
  "state.final": "Final",
  "state.pre": "Not started",
  "state.unknown": "Unknown status",
  "state.liveBadge": "LIVE",

  // period / live text
  "period.intermissionBeforeShootout": "Intermission before shootout",
  "period.overtime": "Overtime",
  "period.shootout": "Shootout",
  "period.intermission": "{n} intermission",
  "period.period": "{n} period",
  "period.inProgress": "In progress",

  // final outcome
  "outcome.regulation": "Regulation",
  "outcome.overtime": "Overtime",
  "outcome.shootout": "Shootout",

  // time
  "time.tbd": "Time TBD",
  "time.mskSuffix": " MSK",

  // errors
  "error.generic": "Something went wrong. Try again.",
  "error.network": "Could not connect to the server. Check your connection.",
  "error.loginInvalid": "Invalid email or password.",
  "error.registerExists": "This email is already registered.",
  "error.registerInvalid": "Check the entered data.",
  "error.rateLimit": "Too many attempts. Try again later.",
  "error.serverUnavailable": "Server is temporarily unavailable. Try again later.",
  "error.sessionExpired": "Session expired. Please sign in again.",
  "error.gameLoadNetwork": "Could not load NHL data. Check your internet connection.",
  "error.gameLoadUnavailable": "The NHL service is temporarily unavailable. Try again later.",
  "error.gameNotFound": "Game not found.",
  "error.gameLoadFailed": "Could not load the game. Try again.",
  "error.scheduleLoadFailed": "Could not load the schedule. Check your connection and try again.",
};
