import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  AppState,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { getGamesByDate, type Game } from "../lib/nhl";
import { teamLogo } from "../lib/teams";
import { useAuth } from "../lib/auth";
import { useTheme, type Palette } from "../theme";
import { dateKey, dayLabel, dateLabel, fullDate, formatGameState, moscowTimeForGame, formatPeriodLabel, formatFinalOutcome } from "../lib/format";
import { useI18n } from "../i18n";
import { LanguageSwitch } from "../i18n/LanguageSwitch";
import { ThemeSwitch } from "../components/ThemeSwitch";
import { FavoriteStar } from "../components/FavoriteStar";
import { FavoriteFlag } from "../components/FavoriteFlag";
import { localizeError } from "../i18n/errors";

function useHomeStyles() {
  const { colors } = useTheme();
  return useMemo(() => createStyles(colors), [colors]);
}

function DateWheel({selected,onSelect}:{selected:string;onSelect:(key:string)=>void}) {
  const { t, lang } = useI18n();
  const styles = useHomeStyles();
  const ref = useRef<ScrollViewInstance>(null);
  const {width}=useWindowDimensions();
  const [scrollX] = useState(() => new Animated.Value(0));
  const ITEM_WIDTH=120;
  const dates=useMemo(()=>Array.from({length:91},(_,i)=>{
    const d=new Date();
    d.setHours(12,0,0,0);
    d.setDate(d.getDate()+i-45);
    return d;
  }),[]);
  const active=dates.findIndex(d=>dateKey(d)===selected);

  const initialized = useRef(false);
  useEffect(()=>{
    if(active<0 || initialized.current) return;
    const frame = requestAnimationFrame(()=>{
      ref.current?.scrollTo({x:active*ITEM_WIDTH,animated:false});
      scrollX.setValue(active*ITEM_WIDTH);
      initialized.current=true;
    });
    return () => cancelAnimationFrame(frame);
  },[active,scrollX]);

  const selectDate=(index:number)=>{
    const date=dates[index];
    if(!date) return;
    onSelect(dateKey(date));
    ref.current?.scrollTo({x:index*ITEM_WIDTH,animated:true});
  };

  return <View style={styles.wheelWrap}>
    <View style={styles.wheelHeader}>
      <Text style={styles.eyebrow}>{t("dateWheel.title")}</Text>
      <Text style={styles.wheelHint}>{t("dateWheel.hint")}</Text>
    </View>
    <Animated.ScrollView
      ref={ref}
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={ITEM_WIDTH}
      snapToAlignment="start"
      scrollEventThrottle={16}
      contentContainerStyle={[styles.wheelContent,{paddingHorizontal:Math.max(0,(width-ITEM_WIDTH)/2)}]}
      onScroll={Animated.event(
        [{nativeEvent:{contentOffset:{x:scrollX}}}],
        {useNativeDriver:true}
      )}
      onMomentumScrollEnd={(e) => {
        const i = Math.max(0, Math.min(dates.length - 1, Math.round(e.nativeEvent.contentOffset.x / ITEM_WIDTH)));
        onSelect(dateKey(dates[i]));
      }}
    >
      {dates.map((d,i)=>{
        const key=dateKey(d),isActive=key===selected;
        const offsets=[-4,-3,-2,-1,0,1,2,3,4];
        const inputRange=offsets.map(offset=>(i+offset)*ITEM_WIDTH);
        const scale=scrollX.interpolate({
          inputRange,
          outputRange:[0.72,0.78,0.87,0.99,1.16,0.99,0.87,0.78,0.72],
          extrapolate:"clamp"
        });
        const opacity=scrollX.interpolate({
          inputRange,
          outputRange:[0.30,0.40,0.56,0.80,1,0.80,0.56,0.40,0.30],
          extrapolate:"clamp"
        });
        const lift=scrollX.interpolate({
          inputRange,
          outputRange:[16,13,7,0,-9,0,7,13,16],
          extrapolate:"clamp"
        });
        return <Pressable key={key} onPress={()=>selectDate(i)} style={styles.dateSlot}>
          <Animated.View style={[
            styles.dateCard,
            {opacity,transform:[{scale},{translateY:lift}]},
            isActive&&styles.dateActive
          ]}>
            <Image source={isActive ? require("../../assets/nhl_date_tile_red_blank.png") : require("../../assets/nhl_date_tile_ice_blue_blank.png")} style={styles.dateIcon} resizeMode="cover" />
            <View style={[styles.dateOverlay, isActive&&styles.dateOverlayActive]} />
            <Text style={[styles.dateDay,isActive&&styles.dateActiveText]}>{dayLabel(d, lang)}</Text>
            <Text style={[styles.dateNumber,isActive&&styles.dateActiveText]}>{dateLabel(d, lang)}</Text>
          </Animated.View>
        </Pressable>;
      })}
    </Animated.ScrollView>
  </View>;
}

function LiveBadge({ styles }: { styles: ReturnType<typeof createStyles> }) {
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(()=>{const a=Animated.loop(Animated.sequence([
    Animated.timing(opacity,{toValue:.45,duration:750,useNativeDriver:true}),
    Animated.timing(opacity,{toValue:1,duration:750,useNativeDriver:true}),
  ]));a.start();return()=>a.stop();},[opacity]);
  return <View style={styles.liveBadge}><Animated.View style={[styles.liveDot,{opacity}]}/><Text style={styles.liveBadgeText}>LIVE</Text></View>;
}

const TEAM_TINTS:Record<string,string>={VGK:"#8B1E32",EDM:"#123B70",NYR:"#174A86",BOS:"#8A7135",TOR:"#164B91",MTL:"#8B1F35",CHI:"#8B1F35",DET:"#8C1F32",WSH:"#8C1F32",CAR:"#8C1F32",FLA:"#8C1F32",NJD:"#8C1F32",COL:"#7B2638",DAL:"#176044",SEA:"#155B61",LAK:"#4A4D55"};

function MatchCard({game,onPress}:{game:Game;onPress:()=>void}) {
  const { t, lang } = useI18n();
  const styles = useHomeStyles();
  const a=game.awayTeam,h=game.homeTeam,s=(game.gameState||"").toUpperCase();
  const awayLogo = teamLogo(a.abbrev);
  const homeLogo = teamLogo(h.abbrev);
  const final=s==="FINAL"||s==="OFF",live=s==="LIVE"||s==="CRIT";
  const known=typeof a.score==="number"&&typeof h.score==="number";
  let underScore = "";
  if (live) {
    const pd = game.periodDescriptor;
    const clock = game.clock;
    const periodNum = pd?.number;
    const periodType = (pd?.periodType || "").toUpperCase();
    const inInt = clock?.inIntermission;
    const timeRem = clock?.timeRemaining || "";
    if (periodType === "OT") {
      underScore = inInt ? (lang === "ru" ? "Перерыв перед серией буллитов" : "Intermission before shootout") : `${t("period.overtime")}${timeRem ? " " + timeRem : ""}`;
    } else if (periodType === "SO") {
      underScore = t("period.shootout");
    } else {
      underScore = formatPeriodLabel(periodNum, !!inInt, timeRem, lang);
    }
  } else if (final) {
    const lpt = (game.gameOutcome?.lastPeriodType || "").toUpperCase();
    const pdType = (game.periodDescriptor?.periodType || "").toUpperCase();
    const tOut = lpt || pdType;
    underScore = formatFinalOutcome(tOut, lang);
  }
  return <Pressable onPress={onPress} style={({ pressed }: { pressed: boolean }) => [styles.matchCard, pressed && styles.cardPressed]}>
    <View style={styles.matchTopline}>
      <Text style={styles.matchTimeCenter}>{moscowTimeForGame(game, lang)}</Text>
      {live?<LiveBadge styles={styles}/>:<Text style={[styles.matchStatus,final?styles.finalStatus:styles.futureStatus]}>{formatGameState(game.gameState, lang)}</Text>}
    </View>
    <FavoriteFlag gameId={game.id} style={styles.favoriteFlag} />
    <View style={styles.matchBody}>
      <View style={[styles.teamHalf,{backgroundColor:(TEAM_TINTS[a.abbrev]||"#26384E")+"CC"}]}>
        {awayLogo?<View style={styles.teamLogoBgWrap}><Image source={awayLogo} style={styles.teamLogoBg} resizeMode="contain" /></View>:null}
        <View style={styles.teamLogoShade} />
        <View style={styles.teamNameWrap}>
          <Text numberOfLines={2} style={styles.teamName}>{a.name}</Text>
          <Text style={styles.teamCode}>{a.abbrev}</Text>
        </View>
        <FavoriteStar teamAbbrev={a.abbrev} style={styles.teamStarLeft} />
      </View>
      <View style={styles.scoreOverlay}><Text style={styles.score}>{known?`${a.score} : ${h.score}`:"- : -"}</Text>{underScore?<Text style={styles.periodText}>{underScore}</Text>:null}</View>
      <View style={[styles.teamHalf,styles.teamHalfRight,{backgroundColor:(TEAM_TINTS[h.abbrev]||"#26384E")+"CC"}]}>
        {homeLogo?<View style={styles.teamLogoBgWrap}><Image source={homeLogo} style={styles.teamLogoBg} resizeMode="contain" /></View>:null}
        <View style={styles.teamLogoShade} />
        <View style={styles.teamNameWrap}>
          <Text numberOfLines={2} style={styles.teamName}>{h.name}</Text>
          <Text style={styles.teamCode}>{h.abbrev}</Text>
        </View>
        <FavoriteStar teamAbbrev={h.abbrev} style={styles.teamStarRight} />
      </View>
    </View>
    <View style={styles.cardFooter}><Text style={styles.cardFooterText}>{game.venue||t("home.venueTbd")}</Text><Text style={styles.detailsLink}>{t("home.matchDetails")}</Text></View>
  </Pressable>;
}

export default function HomeScreen() {
  const router=useRouter();
  const { signOut, deleteAccount, user } = useAuth();
  const { t, lang, plural } = useI18n();
  const { colors: c } = useTheme();
  const styles = useHomeStyles();
  const [selected,setSelected]=useState(dateKey(new Date()));
  const [games,setGames]=useState<Game[]>([]);
  const [loading,setLoading]=useState(true);
  const [refreshing,setRefreshing]=useState(false);
  const [error,setError]=useState("");
  const [appActive,setAppActive]=useState(AppState.currentState === "active");
  // Tracks the latest request so that a slow response for a previously
  // selected date can never overwrite the schedule of the current date.
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const load=useCallback(async(showSpinner:boolean)=>{
    const requestId = ++requestIdRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    if(showSpinner)setLoading(true);
    setError("");
    try {
      const result=await getGamesByDate(selected,{signal:controller.signal});
      if(requestId !== requestIdRef.current) return;
      setGames(result);
    }
    catch {
      if(requestId !== requestIdRef.current || controller.signal.aborted) return;
      setError(t("error.scheduleLoadFailed"));
    }
    finally{
      if(requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  },[selected, t]);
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
  const onRefresh=useCallback(()=>{setRefreshing(true);void load(false);},[load]);
  const liveCount=games.filter(g=>["LIVE","CRIT"].includes((g.gameState||"").toUpperCase())).length;
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => setAppActive(state === "active"));
    return () => sub.remove();
  }, []);
  // While there are live games, refresh the schedule periodically (paused in
  // background). Pull-to-refresh keeps working as before.
  useEffect(() => {
    if (!appActive || liveCount === 0) return;
    const timer = setInterval(() => {
      void load(false);
    }, 30000);
    return () => clearInterval(timer);
  }, [appActive, liveCount, load]);
  const confirmDeleteAccount = useCallback(() => {
    Alert.alert(
      t("account.deleteConfirmTitle"),
      t("account.deleteConfirmBody"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.delete"),
          style: "destructive",
          onPress: () => {
            void deleteAccount().catch((e: any) => {
              Alert.alert(t("account.deleteFailed"), localizeError(e, lang, "session"));
            });
          },
        },
      ],
    );
  }, [deleteAccount, t, lang]);
  return <SafeAreaView edges={["top"]} style={styles.safe}>
    <View style={styles.topBar}>
      <View style={styles.topRow}>
        <Text style={styles.topBarUser} numberOfLines={1}>{user ? user.email : t("home.guestMode")}</Text>
        <View style={styles.switches}>
          <ThemeSwitch />
          <LanguageSwitch />
        </View>
      </View>
      <View style={styles.actionRow}>
        <Pressable onPress={() => router.push("/standings")} style={styles.standingsButton} accessibilityRole="button" accessibilityLabel={t("standings.open")}>
          <Text style={styles.standingsButtonT}>{t("standings.button")}</Text>
        </Pressable>
        <View style={styles.accountActions}>
          {user ? (
            <>
              <Pressable onPress={confirmDeleteAccount} style={styles.logoutBtn}><Text style={styles.deleteBtnT}>{t("common.delete")}</Text></Pressable>
              <Pressable onPress={() => void signOut()} style={styles.logoutBtn}><Text style={styles.logoutBtnT}>{t("common.signOut")}</Text></Pressable>
            </>
          ) : (
            <Pressable onPress={() => router.push("/login")} style={styles.logoutBtn}><Text style={styles.logoutBtnT}>{t("common.signIn")}</Text></Pressable>
          )}
        </View>
      </View>
    </View>
    <DateWheel selected={selected} onSelect={setSelected}/>
    <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.ice}/>}>
      <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>{t("home.scheduleTitle")}</Text><Text style={styles.sectionDate}>{fullDate(new Date(selected+"T12:00:00"), lang)}</Text></View><Text style={styles.gameCount}>{plural(games.length, { one: lang === "ru" ? `${games.length} игра` : `${games.length} game`, few: `${games.length} игры`, many: `${games.length} игр`, other: `${games.length} games` })}{liveCount>0? (lang === "ru" ? ` • ${liveCount} LIVE` : ` • ${liveCount} LIVE`) : ""}</Text></View>
      {loading?<View style={styles.stateBox}><ActivityIndicator color={c.ice} size="large"/><Text style={styles.stateText}>{t("home.loadingSchedule")}</Text></View>:
       error && games.length===0?<View style={styles.stateBox}><Text style={styles.errorTitle}>{t("home.loadFailed")}</Text><Text style={styles.stateText}>{error}</Text><Pressable onPress={()=>load(true)} style={styles.retryButton}><Text style={styles.retryText}>{t("common.retry")}</Text></Pressable></View>:
       games.length===0?<View style={styles.stateBox}><Text style={styles.emptyTitle}>{t("home.emptyTitle")}</Text><Text style={styles.stateText}>{t("home.emptyHint")}</Text></View>:
       <>
         {error?<View style={styles.errorBanner}><Text style={styles.errorBannerText} numberOfLines={2}>{error}</Text><Pressable onPress={()=>load(true)} style={styles.retrySmall}><Text style={styles.retryText}>{t("common.retry")}</Text></Pressable></View>:null}
         <View style={styles.gamesList}>{games.map(g=><MatchCard key={g.id} game={g} onPress={()=>router.push({pathname:"/game/[id]",params:{id:String(g.id)}})}/>)}</View>
       </>}
      <Text style={styles.footerNote}>{t("home.footer")}</Text>
    </ScrollView>
  </SafeAreaView>;
}

const createStyles = (c: Palette) => StyleSheet.create({
 safe:{flex:1,backgroundColor:c.bg},
 topBar:{paddingHorizontal:16,paddingVertical:8,gap:8},
 topRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},
 topBarUser:{color:c.muted,fontSize:12,flex:1},
 switches:{flexDirection:"row",alignItems:"center",gap:8},
 actionRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},
 accountActions:{flexDirection:"row",alignItems:"center",gap:8},
 standingsButton:{backgroundColor:"#F0E68C",borderRadius:8,paddingVertical:6,paddingHorizontal:12,alignItems:"center",justifyContent:"center"},
 standingsButtonT:{color:"#171717",fontSize:12,fontWeight:"800",letterSpacing:0.4},
 logoutBtn:{paddingVertical:6,paddingHorizontal:10,borderRadius:8,borderWidth:1,borderColor:c.stroke},
 logoutBtnT:{color:c.ice,fontSize:12,fontWeight:"700"},
 deleteBtnT:{color:c.loss,fontSize:12,fontWeight:"700"},
 errorBanner:{marginHorizontal:16,marginBottom:12,borderRadius:16,backgroundColor:c.surface,borderWidth:1,borderColor:c.stroke,paddingHorizontal:14,paddingVertical:10,flexDirection:"row",alignItems:"center",gap:10},
 errorBannerText:{color:c.muted,fontSize:11,flex:1,lineHeight:16},
 retrySmall:{backgroundColor:c.red,borderRadius:16,paddingHorizontal:14,paddingVertical:8},
 header:{flexDirection:"row",alignItems:"center",paddingHorizontal:22,paddingTop:18,paddingBottom:16,gap:14},
 brandIcon:{width:54,height:54,borderRadius:17,backgroundColor:"#18D927",alignItems:"center",justifyContent:"center",overflow:"hidden"},
 brandN:{position:"absolute",fontSize:29,fontWeight:"900",color:"#07110A",transform:[{rotate:"-28deg"},{translateX:-4},{translateY:-5}]},
 brandHL:{fontSize:18,fontWeight:"900",color:"#07110A",transform:[{rotate:"-28deg"},{translateX:5},{translateY:6}]},
 brandCopy:{flex:1},brandTitle:{fontSize:34,color:c.text,fontWeight:"300",letterSpacing:1},brandSub:{fontSize:9,color:c.muted,letterSpacing:1.6,marginTop:4},
 wheelWrap:{paddingTop:10,paddingBottom:12,backgroundColor:c.wheelBg},
 wheelHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingHorizontal:22,paddingBottom:12},
 eyebrow:{color:c.muted,fontSize:10,fontWeight:"800",letterSpacing:1.7},wheelHint:{color:c.hint,fontSize:8,letterSpacing:1.2},
 wheelContent:{alignItems:"center",paddingVertical:30},dateSlot:{width:120,alignItems:"center"},
 dateCard:{width:96,height:96,borderRadius:15,backgroundColor:c.panel2,alignItems:"center",justifyContent:"center",gap:3,overflow:"hidden"},
 dateLeft:{transform:[{scale:.91}],opacity:.74},dateRight:{transform:[{scale:.91}],opacity:.74},
 dateActive:{shadowColor:"#36D6FF",shadowOpacity:.45,shadowRadius:14,elevation:6},
 dateIcon:{...StyleSheet.absoluteFill,width:96,height:96,opacity:.92},
 dateOverlay:{...StyleSheet.absoluteFill,backgroundColor:c.dateOverlay},
 dateOverlayActive:{backgroundColor:c.dateOverlayActive},
 dateDay:{fontFamily:"Tektur_700Bold",fontSize:14,color:"#FFFFFF",letterSpacing:1.2,textShadowColor:"rgba(0,0,0,1)",textShadowOffset:{width:0,height:1},textShadowRadius:3},
 dateNumber:{fontFamily:"Tektur_900Black",fontSize:22,color:"#FFFFFF",letterSpacing:0.3,fontVariant:["tabular-nums"],textShadowColor:"rgba(0,0,0,1)",textShadowOffset:{width:0,height:1},textShadowRadius:4},
 dateActiveText:{color:"#FFFFFF"},
 sectionHeading:{paddingHorizontal:22,paddingTop:24,paddingBottom:14,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
 sectionTitle:{color:c.text,fontSize:18,fontWeight:"700",letterSpacing:1.1},sectionDate:{color:c.muted,fontSize:10,marginTop:5},
 gameCount:{color:c.muted,fontSize:10,letterSpacing:1},
 gamesList:{paddingHorizontal:16,gap:14,paddingBottom:18},
 matchCard:{borderRadius:28,backgroundColor:c.surface,borderWidth:1,borderColor:c.stroke,overflow:"hidden"},
 cardPressed:{opacity:.88,transform:[{scale:.995}]},
 favoriteFlag:{position:"absolute",top:8,right:10},
 matchTopline:{minHeight:46,flexDirection:"row",alignItems:"center",justifyContent:"center",paddingHorizontal:16,position:"relative"},
 matchTimeCenter:{color:c.muted,fontSize:11,fontWeight:"700",letterSpacing:1.2},
 matchStatus:{position:"absolute",left:18,fontSize:9,fontWeight:"900",letterSpacing:1.2},
 finalStatus:{color:c.gold},futureStatus:{color:c.muted},
 liveBadge:{position:"absolute",left:17,flexDirection:"row",alignItems:"center",gap:6},
 liveDot:{width:7,height:7,borderRadius:4,backgroundColor:"#F04452"},
 liveBadgeText:{color:"#F04452",fontSize:10,fontWeight:"900",letterSpacing:1.2,textShadowColor:"#FFFFFF",textShadowRadius:1},
 matchBody:{flexDirection:"row",minHeight:190,position:"relative"},
 teamHalf:{flex:1,alignItems:"center",justifyContent:"flex-end",paddingVertical:14,paddingHorizontal:10,overflow:"hidden",position:"relative"},
 teamHalfRight:{},
 teamStarLeft:{position:"absolute",top:8,left:8},
 teamStarRight:{position:"absolute",top:8,right:8},
 teamLogoBgWrap:{position:"absolute",left:"6%",top:"4%",width:"88%",height:"62%"},
 teamLogoBg:{position:"absolute",left:0,top:0,right:0,bottom:0,width:"100%",height:"100%"},
 teamLogoShade:{position:"absolute",left:0,right:0,bottom:0,height:76,backgroundColor:"rgba(8,13,19,0.22)"},
 teamNameWrap:{alignItems:"center",gap:4,paddingTop:0,zIndex:1},
 teamName:{color:"#F2F6FA",fontFamily:"Orbitron_700Bold",fontSize:20,textAlign:"center",minHeight:27,textShadowColor:"rgba(0,0,0,0.85)",textShadowRadius:10},
 teamCode:{color:"#EAF3FB",fontSize:10,fontWeight:"900",letterSpacing:1.6,textShadowColor:"rgba(0,0,0,0.85)",textShadowRadius:8},
 crest:{borderRadius:100,backgroundColor:"rgba(20,31,44,0.72)",alignItems:"center",justifyContent:"center"},
 crestFallback:{color:"#F2F6FA",fontSize:16,fontWeight:"900"},
 scoreOverlay:{position:"absolute",left:"35%",right:"35%",top:0,bottom:0,alignItems:"center",justifyContent:"center",zIndex:2,pointerEvents:"none"},
 score:{color:"#F2F6FA",fontSize:31,fontWeight:"800",letterSpacing:-1.3,fontVariant:["tabular-nums"],textShadowColor:"#080D13",textShadowRadius:8},
 periodText:{color:c.red,fontSize:8,fontWeight:"900",letterSpacing:1.2,marginTop:5},
 cardFooter:{borderTopWidth:1,borderTopColor:c.stroke,minHeight:38,paddingHorizontal:17,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
 cardFooterText:{color:c.footerText,fontSize:16,letterSpacing:.8},detailsLink:{color:c.ice,fontSize:8,fontWeight:"800",letterSpacing:1},
 stateBox:{marginHorizontal:18,marginTop:8,marginBottom:30,minHeight:180,borderRadius:24,backgroundColor:c.surface,alignItems:"center",justifyContent:"center",padding:24,gap:12,borderWidth:1,borderColor:c.stroke},
 stateText:{color:c.muted,fontSize:13,lineHeight:20,textAlign:"center"},errorTitle:{color:c.loss,fontSize:12,fontWeight:"900",letterSpacing:2},
 emptyTitle:{color:c.text,fontSize:13,fontWeight:"900",letterSpacing:1.3},
 retryButton:{backgroundColor:c.red,borderRadius:20,paddingHorizontal:22,paddingVertical:11,marginTop:4},retryText:{color:"#FFFFFF",fontSize:10,fontWeight:"900",letterSpacing:1},
 footerNote:{color:c.footerNote,fontSize:8,textAlign:"center",letterSpacing:1.4,paddingTop:8,paddingBottom:28},
});
