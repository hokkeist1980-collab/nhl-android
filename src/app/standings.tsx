import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { getStandings, type StandingRow } from "../lib/nhl";
import { teamLogo } from "../lib/teams";
import { useFavorites } from "../favorites";
import { useI18n } from "../i18n";
import { localizeError } from "../i18n/errors";
import { useTheme, type Palette } from "../theme";

function createStyles(c: Palette) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: c.bg },
    stateBox: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
    stateText: { color: c.muted, fontSize: 13, lineHeight: 20, textAlign: "center" },
    retryButton: { backgroundColor: c.red, borderRadius: 20, paddingHorizontal: 22, paddingVertical: 11, marginTop: 4 },
    retryText: { color: "#FFFFFF", fontSize: 11, fontWeight: "900", letterSpacing: 1 },
    tableCard: { margin: 12, borderRadius: 16, borderWidth: 1, borderColor: c.stroke, backgroundColor: c.surface, overflow: "hidden", flex: 1 },
    headerRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 10, backgroundColor: c.panel2, borderBottomWidth: 1, borderBottomColor: c.line },
    headCell: { color: c.muted, fontSize: 9, fontWeight: "900", letterSpacing: 0.8, textTransform: "uppercase" },
    row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.line },
    altRow: { backgroundColor: c.standingsRowAlt },
    lastRow: { borderBottomWidth: 0 },
    rank: { color: c.muted, fontSize: 12, fontWeight: "800", textAlign: "center", fontVariant: ["tabular-nums"] },
    logoCol: { alignItems: "center", justifyContent: "center" },
    logo: { width: 24, height: 24 },
    teamCol: { flex: 1, paddingLeft: 4, paddingRight: 4 },
    teamName: { color: c.text, fontSize: 12, fontWeight: "700" },
    teamMeta: { color: c.muted, fontSize: 9, marginTop: 2, letterSpacing: 0.4 },
    favStar: { color: "#FF4500", fontSize: 13, textAlign: "center" },
    num: { color: c.muted, fontSize: 12, fontWeight: "600", textAlign: "right", fontVariant: ["tabular-nums"] },
    pts: { color: c.text, fontSize: 13, fontWeight: "900" },
    footerSpace: { height: 16 },
  });
}

const RANK_W = 26;
const LOGO_W = 32;
const FAV_W = 16;
const GP_W = 26;
const W_W = 22;
const L_W = 22;
const OTL_W = 26;
const PTS_W = 32;

export default function StandingsScreen() {
  const { t, lang } = useI18n();
  const { colors } = useTheme();
  const { favoriteTeams } = useFavorites();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [rows, setRows] = useState<StandingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(
    async (showSpinner: boolean) => {
      const requestId = ++requestIdRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      if (showSpinner) setLoading(true);
      setError("");
      try {
        const result = await getStandings({ signal: controller.signal });
        if (requestId !== requestIdRef.current) return;
        setRows(result);
      } catch (e) {
        if (requestId !== requestIdRef.current || controller.signal.aborted) return;
        setError(localizeError(e, lang, "standings"));
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [lang],
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void load(true);
    }, 0);
    return () => {
      clearTimeout(timer);
      requestIdRef.current += 1;
      abortRef.current?.abort();
    };
  }, [load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load(false);
  }, [load]);

  if (loading) {
    return (
      <View style={styles.stateBox}>
        <ActivityIndicator color={colors.ice} size="large" />
        <Text style={styles.stateText}>{t("standings.loading")}</Text>
      </View>
    );
  }

  if (error && rows.length === 0) {
    return (
      <View style={styles.stateBox}>
        <Text style={styles.stateText}>{error}</Text>
        <Pressable onPress={() => void load(true)} style={styles.retryButton}>
          <Text style={styles.retryText}>{t("common.retry")}</Text>
        </Pressable>
      </View>
    );
  }

  if (rows.length === 0) {
    return (
      <View style={styles.stateBox}>
        <Text style={styles.stateText}>{t("standings.empty")}</Text>
        <Pressable onPress={() => void load(true)} style={styles.retryButton}>
          <Text style={styles.retryText}>{t("common.retry")}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.safe}>
      <View style={styles.tableCard}>
        <View style={styles.headerRow}>
          <Text style={[styles.headCell, { width: RANK_W, textAlign: "center" }]}>#</Text>
          <View style={{ width: LOGO_W }} />
          <Text style={[styles.headCell, styles.teamCol, { paddingLeft: 4 }]}>{t("standings.team")}</Text>
          <View style={{ width: FAV_W }} />
          <Text style={[styles.headCell, { width: GP_W, textAlign: "right" }]}>{t("standings.gp")}</Text>
          <Text style={[styles.headCell, { width: W_W, textAlign: "right" }]}>{t("standings.w")}</Text>
          <Text style={[styles.headCell, { width: L_W, textAlign: "right" }]}>{t("standings.l")}</Text>
          <Text style={[styles.headCell, { width: OTL_W, textAlign: "right" }]}>{t("standings.otl")}</Text>
          <Text style={[styles.headCell, { width: PTS_W, textAlign: "right" }]}>{t("standings.pts")}</Text>
        </View>
        <FlatList
          data={rows}
          keyExtractor={(item) => item.abbrev || item.name}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.ice} />}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => {
            const logo = teamLogo(item.abbrev);
            const favorite = favoriteTeams.has(item.abbrev);
            return (
              <View style={[styles.row, index % 2 === 1 && styles.altRow, index === rows.length - 1 && styles.lastRow]}>
                <Text style={[styles.rank, { width: RANK_W }]}>{item.leagueRank > 0 ? item.leagueRank : index + 1}</Text>
                <View style={{ width: LOGO_W }}>{logo ? <Image source={logo} style={styles.logo} resizeMode="contain" /> : null}</View>
                <View style={styles.teamCol}>
                  <Text style={styles.teamName} numberOfLines={1}>{item.name}</Text>
                  <Text style={styles.teamMeta} numberOfLines={1}>
                    {item.abbrev}
                    {item.divisionName ? ` · ${item.divisionName}` : ""}
                  </Text>
                </View>
                <View style={{ width: FAV_W }}>{favorite ? <Text style={styles.favStar}>{"\u2605"}</Text> : null}</View>
                <Text style={[styles.num, { width: GP_W }]}>{item.gamesPlayed}</Text>
                <Text style={[styles.num, { width: W_W }]}>{item.wins}</Text>
                <Text style={[styles.num, { width: L_W }]}>{item.losses}</Text>
                <Text style={[styles.num, { width: OTL_W }]}>{item.otLosses}</Text>
                <Text style={[styles.num, styles.pts, { width: PTS_W }]}>{item.points}</Text>
              </View>
            );
          }}
        />
      </View>
    </View>
  );
}
