// @ts-nocheck
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator, Animated, Image, Pressable, RefreshControl,
  ScrollView, StyleSheet, Text, View, useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { getGamesByDate, type Game } from "../lib/nhl";
import { useAuth } from "../lib/auth";

const C = {
  bg: "#080D13", surface: "#111A24", surface2: "#182431",
  stroke: "rgba(226,238,248,0.10)", text: "#F2F6FA", muted: "#8D9BA9",
  red: "#D83D48", ice: "#9CC8E8", gold: "#E8C88A",
};

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}
function dayLabel(date: Date) {
  return new Intl.DateTimeFormat("ru-RU",{weekday:"short"}).format(date).replace(".","").toUpperCase();
}
function dateLabel(date: Date) {
  return new Intl.DateTimeFormat("ru-RU",{day:"2-digit",month:"2-digit"}).format(date);
}
function fullDate(date: Date) {
  return new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"long",weekday:"long"}).format(date);
}
function moscowTime(game: Game) {
  if (!game.startTimeUTC) return "Время уточняется";
  return new Intl.DateTimeFormat("ru-RU",{timeZone:"Europe/Moscow",hour:"2-digit",minute:"2-digit"}).format(new Date(game.startTimeUTC))+" МСК";
}
function stateLabel(game: Game) {
  const s=(game.gameState||"").toUpperCase();
  if (s==="LIVE"||s==="CRIT") return "В игре";
  if (s==="FINAL"||s==="OFF") return "Матч окончен";
  if (s==="PRE"||s==="FUT") return "Ещё не начался";
  return "Статус неизвестен";
}

function DateWheel({selected,onSelect}:{selected:string;onSelect:(key:string)=>void}) {
  const ref=useRef<ComponentRef<typeof Animated.ScrollView>>(null);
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
    requestAnimationFrame(()=>{
      const x=active*ITEM_WIDTH;
      ref.current?.scrollTo({x:active*ITEM_WIDTH,animated:false});
      scrollX.setValue(x);
      initialized.current=true;
    });
  },[active,width,scrollX]);

  const selectDate=(index:number)=>{
    const date=dates[index];
    if(!date) return;
    onSelect(dateKey(date));
    ref.current?.scrollTo({x:index*ITEM_WIDTH,animated:true});
  };

  return <View style={styles.wheelWrap}>
    <View style={styles.wheelHeader}>
      <Text style={styles.eyebrow}>ВЫБОР ДАТЫ</Text>
      <Text style={styles.wheelHint}>ЛИСТАЙТЕ В СТОРОНЫ</Text>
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
      onMomentumScrollEnd={e=>{
        const i=Math.max(0,Math.min(dates.length-1,Math.round(e.nativeEvent.contentOffset.x/ITEM_WIDTH)));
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
            <Text style={[styles.dateDay,isActive&&styles.dateActiveText]}>{dayLabel(d)}</Text>
            <Text style={[styles.dateNumber,isActive&&styles.dateActiveText]}>{dateLabel(d)}</Text>
          </Animated.View>
        </Pressable>;
      })}
    </Animated.ScrollView>
  </View>;
}

function LiveBadge() {
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(()=>{const a=Animated.loop(Animated.sequence([
    Animated.timing(opacity,{toValue:.45,duration:750,useNativeDriver:true}),
    Animated.timing(opacity,{toValue:1,duration:750,useNativeDriver:true}),
  ]));a.start();return()=>a.stop();},[opacity]);
  return <View style={styles.liveBadge}><Animated.View style={[styles.liveDot,{opacity}]}/><Text style={styles.liveBadgeText}>LIVE</Text></View>;
}

const TEAM_LOGOS: Record<string, any> = {
  ANA: require("../../assets/team-logos/ANA.png"), BOS: require("../../assets/team-logos/BOS.png"), BUF: require("../../assets/team-logos/BUF.png"), CAR: require("../../assets/team-logos/CAR.png"),
  CBJ: require("../../assets/team-logos/CBJ.png"), CGY: require("../../assets/team-logos/CGY.png"), CHI: require("../../assets/team-logos/CHI.png"), COL: require("../../assets/team-logos/COL.png"),
  DAL: require("../../assets/team-logos/DAL.png"), DET: require("../../assets/team-logos/DET.png"), EDM: require("../../assets/team-logos/EDM.png"), FLA: require("../../assets/team-logos/FLA.png"),
  LAK: require("../../assets/team-logos/LAK.png"), MIN: require("../../assets/team-logos/MIN.png"), MTL: require("../../assets/team-logos/MTL.png"), NJD: require("../../assets/team-logos/NJD.png"),
  NSH: require("../../assets/team-logos/NSH.png"), NYI: require("../../assets/team-logos/NYI.png"), NYR: require("../../assets/team-logos/NYR.png"), OTT: require("../../assets/team-logos/OTT.png"),
  PHI: require("../../assets/team-logos/PHI.png"), PIT: require("../../assets/team-logos/PIT.png"), SEA: require("../../assets/team-logos/SEA.png"), SJS: require("../../assets/team-logos/SJS.png"),
  STL: require("../../assets/team-logos/STL.png"), TBL: require("../../assets/team-logos/TBL.png"), TOR: require("../../assets/team-logos/TOR.png"), UTA: require("../../assets/team-logos/UTA.png"),
  VAN: require("../../assets/team-logos/VAN.png"), VGK: require("../../assets/team-logos/VGK.png"), WPG: require("../../assets/team-logos/WPG.png"), WSH: require("../../assets/team-logos/WSH.png"),
};

function teamLogo(abbrev:string){ return TEAM_LOGOS[abbrev]; }

const TEAM_TINTS:Record<string,string>={VGK:"#8B1E32",EDM:"#123B70",NYR:"#174A86",BOS:"#8A7135",TOR:"#164B91",MTL:"#8B1F35",CHI:"#8B1F35",DET:"#8C1F32",WSH:"#8C1F32",CAR:"#8C1F32",FLA:"#8C1F32",NJD:"#8C1F32",COL:"#7B2638",DAL:"#176044",SEA:"#155B61",LAK:"#4A4D55"};

function MatchCard({game,onPress}:{game:Game;onPress:()=>void}) {
  const a=game.awayTeam,h=game.homeTeam,s=(game.gameState||"").toUpperCase();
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
    if (periodType === "OT") underScore = inInt ? "Перерыв перед буллитами" : `Овертайм${timeRem ? " " + timeRem : ""}`;
    else if (periodType === "SO") underScore = "Буллиты";
    else if (periodNum === 1) underScore = inInt ? "Перерыв 1-й период" : `1-й период${timeRem ? " " + timeRem : ""}`;
    else if (periodNum === 2) underScore = inInt ? "Перерыв 2-й период" : `2-й период${timeRem ? " " + timeRem : ""}`;
    else if (periodNum === 3) underScore = inInt ? "Перерыв 3-й период" : `3-й период${timeRem ? " " + timeRem : ""}`;
    else underScore = timeRem ? timeRem : "Идёт матч";
  } else if (final) {
    const lpt = (game.gameOutcome?.lastPeriodType || "").toUpperCase();
    const pdType = (game.periodDescriptor?.periodType || "").toUpperCase();
    const t = lpt || pdType;
    if (t === "OT") underScore = "Овертайм";
    else if (t === "SO") underScore = "По буллитам";
    else underScore = "Основное время";
  }
  return <Pressable onPress={onPress} style={({pressed})=>[styles.matchCard,pressed&&styles.cardPressed]}>
    <View style={styles.matchTopline}>
      <Text style={styles.matchTimeCenter}>{moscowTime(game)}</Text>
      {live?<LiveBadge/>:<Text style={[styles.matchStatus,final?styles.finalStatus:styles.futureStatus]}>{stateLabel(game)}</Text>}
    </View>
        <View style={styles.matchBody}>
      <View style={[styles.teamHalf,{backgroundColor:(TEAM_TINTS[a.abbrev]||"#26384E")+"CC"}]}>
        {teamLogo(a.abbrev)?<View style={styles.teamLogoBgWrap}><Image source={teamLogo(a.abbrev)} style={styles.teamLogoBg} resizeMode="contain" /></View>:null}
        <View style={styles.teamLogoShade} />
        <View style={styles.teamNameWrap}>
          <Text numberOfLines={2} style={styles.teamName}>{a.name}</Text>
          <Text style={styles.teamCode}>{a.abbrev}</Text>
        </View>
      </View>
      <View style={styles.scoreOverlay}><Text style={styles.score}>{known?`${a.score} : ${h.score}`:"- : -"}</Text>{underScore?<Text style={styles.periodText}>{underScore}</Text>:null}</View>
      <View style={[styles.teamHalf,styles.teamHalfRight,{backgroundColor:(TEAM_TINTS[h.abbrev]||"#26384E")+"CC"}]}>
        {teamLogo(h.abbrev)?<View style={styles.teamLogoBgWrap}><Image source={teamLogo(h.abbrev)} style={styles.teamLogoBg} resizeMode="contain" /></View>:null}
        <View style={styles.teamLogoShade} />
        <View style={styles.teamNameWrap}>
          <Text numberOfLines={2} style={styles.teamName}>{h.name}</Text>
          <Text style={styles.teamCode}>{h.abbrev}</Text>
        </View>
      </View>
    </View>
    <View style={styles.cardFooter}><Text style={styles.cardFooterText}>{game.venue||"NHL REGULAR SEASON"}</Text><Text style={styles.detailsLink}>Подробнее о матче</Text></View>
  </Pressable>;
}

export default function HomeScreen() {
  const router=useRouter();
  const { signOut, user } = useAuth();
  const [selected,setSelected]=useState(dateKey(new Date()));
  const [games,setGames]=useState<Game[]>([]);
  const [loading,setLoading]=useState(true);
  const [refreshing,setRefreshing]=useState(false);
  const [error,setError]=useState("");
  const load=useCallback(async(showSpinner:boolean)=>{
    if(showSpinner)setLoading(true);
    setError("");
    try {const result=await getGamesByDate(selected);setGames(result);}
    catch {setError("Не удалось загрузить расписание NHL. Проверьте интернет или попробуйте обновить экран.");}
    finally{setLoading(false);setRefreshing(false);}
  },[selected]);
  useEffect(()=>{ void load(true); },[load]);
  const onRefresh=useCallback(()=>{setRefreshing(true);load(false);},[load]);
  const liveCount=games.filter(g=>["LIVE","CRIT"].includes((g.gameState||"").toUpperCase())).length;
  return <SafeAreaView edges={["top"]} style={styles.safe}>
    <View style={styles.topBar}>
      <Text style={styles.topBarUser} numberOfLines={1}>{user?.email}</Text>
      <Pressable onPress={() => void signOut()} style={styles.logoutBtn}><Text style={styles.logoutBtnT}>Выйти</Text></Pressable>
    </View>
    <DateWheel selected={selected} onSelect={setSelected}/>
    <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.ice}/>}>
      <View style={styles.sectionHeading}><View><Text style={styles.sectionTitle}>Расписание дня</Text><Text style={styles.sectionDate}>{fullDate(new Date(selected+"T12:00:00"))}</Text></View><Text style={styles.gameCount}>{games.length} игр{games.length===1?"а":games.length>1&&games.length<5?"ы":""}{liveCount>0? " • "+liveCount+" LIVE":""}</Text></View>
      {loading?<View style={styles.stateBox}><ActivityIndicator color={C.ice} size="large"/><Text style={styles.stateText}>Загружаем расписание</Text></View>:
       error?<View style={styles.stateBox}><Text style={styles.errorTitle}>Не удалось загрузить</Text><Text style={styles.stateText}>{error}</Text><Pressable onPress={()=>load(true)} style={styles.retryButton}><Text style={styles.retryText}>Повторить</Text></Pressable></View>:
       games.length===0?<View style={styles.stateBox}><Text style={styles.emptyTitle}>В этот день игр нет</Text><Text style={styles.stateText}>Выберите другую дату в карусели.</Text></View>:
       <View style={styles.gamesList}>{games.map(g=><MatchCard key={g.id} game={g} onPress={()=>router.push({pathname:"/game/[id]",params:{id:String(g.id)}})}/>)}</View>}
      <Text style={styles.footerNote}>Данные получены с NHL OFFICIAL API</Text>
    </ScrollView>
  </SafeAreaView>;
}

const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:C.bg},
 topBar:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",paddingHorizontal:16,paddingVertical:8},
 topBarUser:{color:C.muted,fontSize:12,flex:1,marginRight:12},
 logoutBtn:{paddingVertical:6,paddingHorizontal:12,borderRadius:8,borderWidth:1,borderColor:C.stroke},
 logoutBtnT:{color:C.ice,fontSize:12,fontWeight:"700"},
 header:{flexDirection:"row",alignItems:"center",paddingHorizontal:22,paddingTop:18,paddingBottom:16,gap:14},
 brandIcon:{width:54,height:54,borderRadius:17,backgroundColor:"#18D927",alignItems:"center",justifyContent:"center",overflow:"hidden"},
 brandN:{position:"absolute",fontSize:29,fontWeight:"900",color:"#07110A",transform:[{rotate:"-28deg"},{translateX:-4},{translateY:-5}]},
 brandHL:{fontSize:18,fontWeight:"900",color:"#07110A",transform:[{rotate:"-28deg"},{translateX:5},{translateY:6}]},
 brandCopy:{flex:1},brandTitle:{fontSize:34,color:C.text,fontWeight:"300",letterSpacing:1},brandSub:{fontSize:9,color:C.muted,letterSpacing:1.6,marginTop:4},
 wheelWrap:{paddingTop:10,paddingBottom:12,backgroundColor:"#0A1017"},
 wheelHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingHorizontal:22,paddingBottom:12},
 eyebrow:{color:C.muted,fontSize:10,fontWeight:"800",letterSpacing:1.7},wheelHint:{color:"#5F6F80",fontSize:8,letterSpacing:1.2},
 wheelContent:{alignItems:"center",paddingVertical:30},dateSlot:{width:120,alignItems:"center"},
 dateCard:{width:96,height:96,borderRadius:15,backgroundColor:"#1B2A39",alignItems:"center",justifyContent:"center",gap:3,overflow:"hidden"},
 dateLeft:{transform:[{scale:.91}],opacity:.74},dateRight:{transform:[{scale:.91}],opacity:.74},
 dateActive:{shadowColor:"#36D6FF",shadowOpacity:.45,shadowRadius:14,elevation:6},
 dateIcon:{...StyleSheet.absoluteFill,width:96,height:96,opacity:.92},
 dateOverlay:{...StyleSheet.absoluteFill,backgroundColor:"rgba(8,13,19,0.28)"},
 dateOverlayActive:{backgroundColor:"rgba(8,13,19,0.08)"},
 dateDay:{fontFamily:"Tektur_700Bold",fontSize:14,color:"#FFFFFF",letterSpacing:1.2,textShadowColor:"rgba(0,0,0,1)",textShadowOffset:{width:0,height:1},textShadowRadius:3},
 dateNumber:{fontFamily:"Tektur_900Black",fontSize:22,color:"#FFFFFF",letterSpacing:0.3,fontVariant:["tabular-nums"],textShadowColor:"rgba(0,0,0,1)",textShadowOffset:{width:0,height:1},textShadowRadius:4},
 dateActiveText:{color:"#FFFFFF"},
 sectionHeading:{paddingHorizontal:22,paddingTop:24,paddingBottom:14,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
 sectionTitle:{color:C.text,fontSize:18,fontWeight:"700",letterSpacing:1.1},sectionDate:{color:C.muted,fontSize:10,marginTop:5,textTransform:"capitalize"},
 gameCount:{color:C.muted,fontSize:10,letterSpacing:1},
 gamesList:{paddingHorizontal:16,gap:14,paddingBottom:18},
 matchCard:{borderRadius:28,backgroundColor:C.surface,borderWidth:1,borderColor:C.stroke,overflow:"hidden"},
 cardPressed:{opacity:.88,transform:[{scale:.995}]},
 matchTopline:{minHeight:46,flexDirection:"row",alignItems:"center",justifyContent:"center",paddingHorizontal:16,position:"relative"},
 matchTimeCenter:{color:C.muted,fontSize:11,fontWeight:"700",letterSpacing:1.2},
 matchStatus:{position:"absolute",left:18,fontSize:9,fontWeight:"900",letterSpacing:1.2},
 finalStatus:{color:C.gold},futureStatus:{color:C.muted},
 liveBadge:{position:"absolute",right:17,flexDirection:"row",alignItems:"center",gap:6},
 liveDot:{width:7,height:7,borderRadius:4,backgroundColor:"#F04452"},
 liveBadgeText:{color:"#F04452",fontSize:10,fontWeight:"900",letterSpacing:1.2,textShadowColor:"#FFFFFF",textShadowRadius:1},
 matchBody:{flexDirection:"row",minHeight:190,position:"relative"},
 teamHalf:{flex:1,alignItems:"center",justifyContent:"flex-end",paddingVertical:14,paddingHorizontal:10,overflow:"hidden",position:"relative"},
 teamHalfRight:{},
 teamLogoBgWrap:{position:"absolute",left:"6%",top:"4%",width:"88%",height:"62%"},
 teamLogoBg:{position:"absolute",left:0,top:0,right:0,bottom:0,width:"100%",height:"100%"},
 teamLogoShade:{position:"absolute",left:0,right:0,bottom:0,height:76,backgroundColor:"rgba(8,13,19,0.22)"},
 teamNameWrap:{alignItems:"center",gap:4,paddingTop:0,zIndex:1},
 teamName:{color:C.text,fontFamily:"Orbitron_700Bold",fontSize:20,textAlign:"center",minHeight:27,textShadowColor:"rgba(0,0,0,0.85)",textShadowRadius:10},
 teamCode:{color:"#EAF3FB",fontSize:10,fontWeight:"900",letterSpacing:1.6,textShadowColor:"rgba(0,0,0,0.85)",textShadowRadius:8},
 crest:{borderRadius:100,backgroundColor:"rgba(20,31,44,0.72)",alignItems:"center",justifyContent:"center"},
 crestFallback:{color:C.text,fontSize:16,fontWeight:"900"},
 scoreOverlay:{position:"absolute",left:"35%",right:"35%",top:0,bottom:0,alignItems:"center",justifyContent:"center",zIndex:2,pointerEvents:"none"},
 score:{color:C.text,fontSize:31,fontWeight:"800",letterSpacing:-1.3,fontVariant:["tabular-nums"],textShadowColor:"#080D13",textShadowRadius:8},
 periodText:{color:C.red,fontSize:8,fontWeight:"900",letterSpacing:1.2,marginTop:5},
 cardFooter:{borderTopWidth:1,borderTopColor:C.stroke,minHeight:38,paddingHorizontal:17,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
 cardFooterText:{color:"#718294",fontSize:16,letterSpacing:.8},detailsLink:{color:C.ice,fontSize:8,fontWeight:"800",letterSpacing:1},
 stateBox:{marginHorizontal:18,marginTop:8,marginBottom:30,minHeight:180,borderRadius:24,backgroundColor:C.surface,alignItems:"center",justifyContent:"center",padding:24,gap:12,borderWidth:1,borderColor:C.stroke},
 stateText:{color:C.muted,fontSize:13,lineHeight:20,textAlign:"center"},errorTitle:{color:"#FF858C",fontSize:12,fontWeight:"900",letterSpacing:2},
 emptyTitle:{color:C.text,fontSize:13,fontWeight:"900",letterSpacing:1.3},
 retryButton:{backgroundColor:C.red,borderRadius:20,paddingHorizontal:22,paddingVertical:11,marginTop:4},retryText:{color:"#FFFFFF",fontSize:10,fontWeight:"900",letterSpacing:1},
 footerNote:{color:"#506174",fontSize:8,textAlign:"center",letterSpacing:1.4,paddingTop:8,paddingBottom:28},
});

