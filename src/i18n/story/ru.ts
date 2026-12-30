import type { GameDetails } from "../../lib/nhl";
import { topSkater, sum } from "./shared";
import { plural } from "../index";
import { buildLiveGameStory, buildUnknownGameStory, getGameStoryState } from "./gameState";

function goalieSummaryRu(details: GameDetails, side: "away" | "home"): string {
  const g = side === "away" ? details.awayGoalies[0] : details.homeGoalies[0];
  const team = side === "away" ? details.awayTeam.abbrev : details.homeTeam.abbrev;
  if (!g) return "Вратарская линия не блещет цифрами, но без вратаря никуда.";
  const pct = typeof g.savePctg === "number" ? `${(g.savePctg * 100).toFixed(1)}%` : "—";
  let decision = "";
  if (g.decision === "W") decision = ", победа";
  else if (g.decision === "L") decision = ", поражение";
  else if (g.decision === "O") decision = ", поражение в овертайме";
  else if (g.decision) decision = `, ${g.decision}`;
  const saves = g.saves;
  const shots = g.shotsAgainst;
  const savesText = plural("ru", saves, { one: "сейв", few: "сейва", many: "сейвов", other: "сейвов" });
  return `Вратарь ${team} — ${g.name}: ${saves}/${shots} ${savesText} (${pct}), ${g.toi}${decision}.`;
}

export function buildRuStory(details: GameDetails): string[] {
  const a = details.awayTeam;
  const h = details.homeTeam;
  const aScore = a.score ?? 0;
  const hScore = h.score ?? 0;
  const state = getGameStoryState(details.gameState);
  const lines: string[] = [];
  const awayHits = sum(details.awaySkaters, "hits");
  const homeHits = sum(details.homeSkaters, "hits");
  const awayPim = sum(details.awaySkaters, "pim");
  const homePim = sum(details.homeSkaters, "pim");
  const awaySog = a.sog ?? sum(details.awaySkaters, "sog");
  const homeSog = h.sog ?? sum(details.homeSkaters, "sog");
  const topA = topSkater(details.awaySkaters);
  const topH = topSkater(details.homeSkaters);
  const totalGoals = aScore + hScore;

  if (state === "upcoming") {
    lines.push(`${a.name} (${a.abbrev}) приезжают к ${h.name} (${h.abbrev}) — вывеска понятная, а вот сценарий пока спрятан.`);
    const startStr = details.startTimeUTC
      ? new Date(details.startTimeUTC).toLocaleString("ru-RU", { timeZone: "Europe/Moscow", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
      : "уточняется время";
    lines.push(`Старт назначен на ${startStr} по Москве.`);
    lines.push(`Арена встречи: ${details.venue ?? "данные по площадке пока не подтянулись"}.`);
    lines.push("Для гостей ключевой вопрос — как быстро они войдут в игру на чужом льду и не отдадут первую инициативу.");
    lines.push("Хозяевам важно не превращать первые смены в разведку, иначе соперник быстро почувствует себя комфортно.");
    lines.push("До вбрасывания любая статистика — только фон, но именно из таких матчей потом вырастают большие серии.");
    lines.push("Если счёт будет открыт рано, смотреть будет интересно; если затянется, цена первого гола вырастет в разы.");
    lines.push("В таких встречах обычно выигрывает тот, кто меньше спорит с эпизодами и лучше работает на добиваниях.");
    lines.push("Отдельный интерес — вратарская дуэль: один спокойный сейв в нужный момент иногда меняет весь вечер.");
    lines.push("Гостям полезно проверять пятак и второй темп, а не надеяться только на чистый вход в зону.");
    lines.push("Хозяева, в свою очередь, будут искать преимущество через давление и контроль нейтральной зоны.");
    lines.push("Матч ещё не начался, но интрига уже есть: характер этой вывески обычно раскрывается быстро.");
    lines.push("После сирены всё сведётся к простым вещам — скорость, дисциплина и готовность терпеть неудобный хоккей.");
    lines.push("Пока берём паузу, но следим за игрой: такие матчи редко бывают пустыми.");
    lines.push("Как только начнётся игра, статистика начнёт говорить громче любых ожиданий.");
    return lines.slice(0, 16);
  }

  if (state === "live") return buildLiveGameStory(details, "ru");
  if (state === "unknown") return buildUnknownGameStory(details, "ru");

  const winner = aScore === hScore ? null : aScore > hScore ? a : h;
  const loser = aScore === hScore ? null : aScore > hScore ? h : a;
  const diff = Math.abs(aScore - hScore);
  const shotsLeader = awaySog === homeSog ? "по броскам команды шли ноздря в ноздрю" : awaySog > homeSog ? `по броскам активнее были ${a.abbrev} (${awaySog}:${homeSog})` : `по броскам больше нагружали ${h.abbrev} (${homeSog}:${awaySog})`;

  if (winner && loser) {
    lines.push(`Финальный счёт ${a.abbrev} ${aScore}:${hScore} ${h.abbrev}, и этот результат вполне объясняет ход вечера.`);
    if (diff >= 3) lines.push(`${winner.abbrev} не просто забрали очки — они методично разложили матч на удобные для себя отрезки.`);
    else if (diff === 1) lines.push(`${winner.abbrev} дожали встречу на тонкой грани, где каждый выезд из зоны имел значение.`);
    else lines.push(`${winner.abbrev} выглядели собраннее в ключевые моменты и заслуженно увезли победу.`);
  } else {
    lines.push(`На табло ${aScore}:${hScore}, и по делу: команды долго не давали друг другу почувствовать себя комфортно.`);
  }

  lines.push(`По объёму работы ${shotsLeader}, хотя качество моментов важнее голого количества.`);
  const hitsA = plural("ru", awayHits, { one: "силовой приём", few: "силовых приёма", many: "силовых приёмов", other: "силовых приёмов" });
  const hitsH = plural("ru", homeHits, { one: "силовой приём", few: "силовых приёма", many: "силовых приёмов", other: "силовых приёмов" });
  lines.push(`Силовой фон: ${a.abbrev} нанесли ${awayHits} ${hitsA}, ${h.abbrev} ответили ${homeHits} ${hitsH} — игра не была вялой.`);
  const pimA = plural("ru", awayPim, { one: "минута", few: "минуты", many: "минут", other: "минут" });
  const pimH = plural("ru", homePim, { one: "минута", few: "минуты", many: "минут", other: "минут" });
  lines.push(`Штрафное время: ${a.abbrev} набрали ${awayPim} ${pimA}, ${h.abbrev} — ${homePim} ${pimH}.`);
  if (topA) {
    const goals = plural("ru", topA.goals, { one: "гол", few: "гола", many: "голов", other: "голов" });
    const assists = plural("ru", topA.assists, { one: "передача", few: "передачи", many: "передач", other: "передач" });
    const sog = plural("ru", topA.sog, { one: "бросок", few: "броска", many: "бросков", other: "бросков" });
    const hits = plural("ru", topA.hits, { one: "силовой приём", few: "силовых приёма", many: "силовых приёмов", other: "силовых приёмов" });
    lines.push(`У гостей заметнее всех был ${topA.name}: ${topA.goals} ${goals}, ${topA.assists} ${assists}, ${topA.sog} ${sog}, ${topA.hits} ${hits}, время на льду ${topA.toi}.`);
  }
  if (topH) {
    const goals = plural("ru", topH.goals, { one: "гол", few: "гола", many: "голов", other: "голов" });
    const assists = plural("ru", topH.assists, { one: "передача", few: "передачи", many: "передач", other: "передач" });
    const sog = plural("ru", topH.sog, { one: "бросок", few: "броска", many: "бросков", other: "бросков" });
    const hits = plural("ru", topH.hits, { one: "силовой приём", few: "силовых приёма", many: "силовых приёмов", other: "силовых приёмов" });
    lines.push(`У хозяев выделялся ${topH.name}: ${topH.goals} ${goals}, ${topH.assists} ${assists}, ${topH.sog} ${sog}, ${topH.hits} ${hits}, время на льду ${topH.toi}.`);
  }
  lines.push(goalieSummaryRu(details, "away"));
  lines.push(goalieSummaryRu(details, "home"));
  if (totalGoals >= 7) lines.push(`Матч получился открытым: при ${totalGoals} шайбах оборона регулярно становилась темой для разбора.`);
  else if (totalGoals <= 3) lines.push(`Шайб было немного (${totalGoals}), поэтому цена каждой потери и каждого отскока резко росла.`);
  else lines.push(`По голам (${totalGoals}) игра держалась в рабочем диапазоне, но напряжение не проседало.`);
  if (awaySog - homeSog >= 10) lines.push(`${a.abbrev} заметно больше бросали, и это давление рано или поздно должно было сказаться.`);
  else if (homeSog - awaySog >= 10) lines.push(`${h.abbrev} чаще доставляли шайбу к воротам, заставляя гостей долго жить в обороне.`);
  else lines.push("Разрыв по броскам был умеренным, так что исход во многом решался реализацией и мелкими ошибками.");
  if (diff === 1) lines.push("При разнице в одну шайбу особенно бросались в глаза детали: выигранное вбрасывание, неудачная смена, лишний отскок.");
  if (diff >= 3) lines.push("При таком разрыве уже не спасают отдельные всплески — нужна была целая перестройка игры, а её так и не произошло.");
  lines.push("В сумме это был матч не про одну цифру, а про сочетание темпа, дисциплины и вратарской устойчивости.");
  lines.push(`Для ${a.abbrev} этот вечер полезно разбирать по эпизодам входа в зону и работы на пятаке, а не только по счёту.`);
  lines.push(`Для ${h.abbrev} выводы тоже лежат в деталях: где терялась позиция, где не хватило свежести, где упустили второй шанс.`);
  lines.push("Итоговая картина получилась объёмной: здесь есть и тактика, и характер, и пара цифр, которые лучше любой громкой фразы.");
  return lines.slice(0, 18);
}
