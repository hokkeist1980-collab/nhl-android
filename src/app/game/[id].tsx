import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useTheme, fonts, type Palette } from "../../theme";
import { getGameDetails, type GameDetails } from "../../lib/nhl";
import { formatGameState, formatMoscowTime } from "../../lib/format";
import { buildGameStory } from "../../i18n/story";
import { useI18n } from "../../i18n";
import { localizeError } from "../../i18n/errors";

function StatRow({ label, away, home, styles }: { label: string; away: string | number; home: string | number; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.statRow}>
      <Text style={styles.statValue}>{away}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{home}</Text>
    </View>
  );
}

function parseGameId(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return null;
  const gameId = Number(value);
  return Number.isInteger(gameId) && gameId > 0 ? gameId : null;
}

export default function GameScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const gameId = parseGameId(id);
  const { t, lang } = useI18n();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [data, setData] = useState<GameDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (gameId === null) return;
    const controller = new AbortController();
    let alive = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const d = await getGameDetails(gameId, { signal: controller.signal });
        if (alive) setData(d);
      } catch (e: any) {
        if (alive && !controller.signal.aborted) setError(localizeError(e, lang, "game"));
      } finally {
        if (alive) setLoading(false);
      }
    };
    void load();
    return () => {
      alive = false;
      controller.abort();
    };
  }, [gameId, attempt, lang]);

  if (gameId === null) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{t("game.badId")}</Text>
      </View>
    );
  }
  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.accent} /></View>;
  if (error || !data) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error ?? t("game.noData")}</Text>
        <Pressable style={styles.retryButton} onPress={() => setAttempt((n) => n + 1)}>
          <Text style={styles.retryText}>{t("common.retry")}</Text>
        </Pressable>
      </View>
    );
  }

  const story = buildGameStory(data, lang);
  const awayTop = [...data.awaySkaters].sort((a, b) => b.points - a.points || b.goals - a.goals).slice(0, 3);
  const homeTop = [...data.homeSkaters].sort((a, b) => b.points - a.points || b.goals - a.goals).slice(0, 3);

  return (
    <ScrollView style={styles.safe} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={styles.heroSplit} pointerEvents="none">
          <View style={styles.heroHalf}>{data.awayTeam.logo ? <Image source={{ uri: data.awayTeam.logo }} style={styles.heroLogo} /> : null}</View>
          <View style={styles.heroHalf}>{data.homeTeam.logo ? <Image source={{ uri: data.homeTeam.logo }} style={styles.heroLogo} /> : null}</View>
          <View style={styles.heroDivider} />
          <View style={styles.heroOverlay} />
        </View>
        <Text style={styles.kicker}>{formatGameState(data.gameState, lang)} · {formatMoscowTime(data.startTimeUTC, lang, "")}</Text>
        <Text style={styles.title}>{data.awayTeam.abbrev} {data.awayTeam.score ?? "-"} : {data.homeTeam.score ?? "-"} {data.homeTeam.abbrev}</Text>
        <Text style={styles.sub}>{data.awayTeam.name} — {data.homeTeam.name} · {data.venue ?? t("game.venueUnknown")}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{t("game.breakdown")}</Text>
        {story.map((line, i) => <Text key={i} style={styles.story}>{line}</Text>)}
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{t("game.quickSummary")}</Text>
        <StatRow styles={styles} label={t("game.stats.shots")} away={data.awayTeam.sog ?? "-"} home={data.homeTeam.sog ?? "-"} />
        <StatRow styles={styles} label={t("game.stats.score")} away={data.awayTeam.score ?? "-"} home={data.homeTeam.score ?? "-"} />
        <StatRow styles={styles} label={t("game.stats.hits")} away={data.awaySkaters.reduce((s, p) => s + p.hits, 0)} home={data.homeSkaters.reduce((s, p) => s + p.hits, 0)} />
        <StatRow styles={styles} label={t("game.stats.pim")} away={data.awaySkaters.reduce((s, p) => s + p.pim, 0)} home={data.homeSkaters.reduce((s, p) => s + p.pim, 0)} />
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{t("game.topPlayers", { team: data.awayTeam.abbrev })}</Text>
        {awayTop.map((p) => <Text key={p.playerId} style={styles.player}>{p.name} — {p.goals} Г + {p.assists} П, {p.sog} брос., {p.toi}</Text>)}
        {data.awayGoalies.map((g) => <Text key={g.playerId} style={styles.playerMuted}>{g.name} — {g.saves}/{g.shotsAgainst} сейвов{g.decision ? `, ${g.decision}` : ""}</Text>)}
      </View>

      <View style={styles.card}>
        <Text style={styles.section}>{t("game.topPlayers", { team: data.homeTeam.abbrev })}</Text>
        {homeTop.map((p) => <Text key={p.playerId} style={styles.player}>{p.name} — {p.goals} Г + {p.assists} П, {p.sog} брос., {p.toi}</Text>)}
        {data.homeGoalies.map((g) => <Text key={g.playerId} style={styles.playerMuted}>{g.name} — {g.saves}/{g.shotsAgainst} сейвов{g.decision ? `, ${g.decision}` : ""}</Text>)}
      </View>
    </ScrollView>
  );
}

const createStyles = (c: Palette) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.bg },
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, backgroundColor: c.bg, alignItems: "center", justifyContent: "center", padding: 16 },
  error: { color: c.loss, textAlign: "center", marginBottom: 16 },
  retryButton: { backgroundColor: c.accent, borderRadius: 20, paddingHorizontal: 22, paddingVertical: 11 },
  retryText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800", letterSpacing: 0.8 },
  hero: { borderRadius: 20, overflow: "hidden", borderWidth: 1, borderColor: c.heroBorder, marginBottom: 12, padding: 14, backgroundColor: c.heroBg },
  heroSplit: { ...StyleSheet.absoluteFill, flexDirection: "row" },
  heroHalf: { flex: 1, overflow: "hidden" },
  heroLogo: { width: "180%", height: "180%", left: "-40%", top: "-40%", opacity: 0.18 },
  heroDivider: { position: "absolute", left: "50%", top: 0, bottom: 0, width: 1, backgroundColor: c.heroDivider },
  heroOverlay: { ...StyleSheet.absoluteFill, backgroundColor: c.heroOverlay },
  kicker: { color: c.heroKicker, fontSize: 11, fontWeight: "800", letterSpacing: 1.1, textTransform: "uppercase" },
  title: { color: c.text, fontSize: 34, fontWeight: "900", marginTop: 8, fontFamily: fonts.mono },
  sub: { color: c.heroSub, fontSize: 13, marginTop: 6 },
  card: { backgroundColor: c.cardBg, borderWidth: 1, borderColor: c.cardBorder, borderRadius: 16, padding: 14, marginBottom: 12 },
  section: { color: c.text, fontSize: 14, fontWeight: "800", marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.6 },
  story: { color: c.heroStory, fontSize: 15, lineHeight: 23, marginBottom: 8, fontFamily: fonts.body },
  statRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
  statValue: { color: c.text, fontSize: 16, fontWeight: "800", width: 60, textAlign: "center", fontFamily: fonts.mono },
  statLabel: { color: c.muted, fontSize: 13, flex: 1, textAlign: "center" },
  player: { color: c.text, fontSize: 14, lineHeight: 21, marginBottom: 6 },
  playerMuted: { color: c.muted, fontSize: 13, lineHeight: 20, marginTop: 2 },
});
