import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, TouchableWithoutFeedback , PixelRatio, StyleSheet, Text, useColorScheme, View, TouchableOpacity } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Calendar, DateData } from "react-native-calendars";
import dayjs from "dayjs";
import colors from "@/assets/colors";
import { ClubEvent, db, auth, UserData } from "@/firebase/firebaseConfig";
import { createContext, useContext, useEffect, useState } from "react";
import { collection, getDocs, query, where, doc, getDoc, documentId } from "firebase/firestore";
import { useBinaryTheme } from "@/context/ThemeContext";
import StyledStatusBar from "@/components/StyledStatusBar";
import { useRouter } from "expo-router";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged  } from "firebase/auth";
import { chunk } from "@/assets/chunk"
const title = "Events Calendar";
const EventsProvider = createContext<ClubEvent[]>([]);

export default function Screen() {
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUserId(user.uid);
      } else {
        console.warn("No user logged in.");
        setUserId(null);
      }
    });
    return () => unsubscribe();
  }, []);
  useEffect(() => {
  if (!userId) return;

  async function run() {
    try {
      if (typeof userId !== "string") {
          throw new Error("Invalid userId, must be a string");
        }
      const userDocRef = doc(db, "users", userId);
      const userDocSnap = await getDoc(userDocRef);
      const userData = userDocSnap.data() as UserData;
      const followed = userData.followedEvents ?? [];

      if (followed.length === 0) {
        setEvents([]);
        return;
      }

      const chunks = chunk(followed, 10); // Firestore 'in' clause limit
      const allEvents: ClubEvent[] = [];

      for (const chunk of chunks) {
        const eventQuery = query(
          collection(db, "events"),
          where(documentId(), "in", chunk)
        );
        const eventSnap = await getDocs(eventQuery);
        const chunkEvents = eventSnap.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as ClubEvent));
        allEvents.push(...chunkEvents);
      }

      setEvents(allEvents);
    } catch (e) {
      console.error("Error loading followed events:", e);
    }
  }

  run();
}, [userId]);

  const styles = useThemedStyles();
  const theme = useBinaryTheme();
  const isDark = theme === "dark";
const textColor = isDark ? "#fddbd6" : "#291714"; // ← your real theme values
  const themedColors = colors[theme];
 
  const calendarTheme = {
  textMonthColor: textColor,
  textMonthFontSize: L_FONT_SIZE,
  textMonthFontWeight: "bold",
  textDayHeaderFontSize: NORMAL_FONT_SIZE,
  textSectionTitleColor: textColor,
  
  "stylesheet.calendar.main": {
    monthView: styles.calendarMonthView,
    week: styles.calendarWeekView,
    dayContainer: styles.calendarDayContainer,
  },
};

  return (
    <SafeAreaProvider>
      <EventsProvider.Provider value={events}>
        <SafeAreaView style={styles.rootView}>
          <View style={styles.headingView}>
            {/* Burger menu */}
            <Ionicons.Button
              name="menu-sharp"
              size={LARGE_ICON_SIZE}
              backgroundColor="transparent"
              iconStyle={{ opacity: 0 }}
              onPress={() => {}} 
            />

            {/* Event title/name */}
            <Text style={styles.title}>{title}</Text>

            {/* Return button */}
            <Ionicons.Button
              name="arrow-back-sharp"
              size={LARGE_ICON_SIZE}
              backgroundColor="transparent"
              iconStyle={{ opacity: 0 }}
              onPress={() => {}} 
            />
          </View>

          <View style={styles.calendarWrapper}>
            {/* There's an ongoing bug in react-native-calendars where if the calender was already rendered and the user switches between dark/light theme, the calendar doesn't reflect the update. The key prop is necessary to force the calendar to update */}
            <Calendar
              key={theme}
              theme={calendarTheme}
              style={styles.calendar}
              customHeader={({ month, addMonth }: { month: Date; addMonth: (count: number) => void }) => (
  <View style={{
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 10,
  }}>
    <Ionicons
      name="chevron-back"
      size={24}
      testID="viewPreviousMonth"
      onPress={() => addMonth(-1)}
      color={themedColors.onBackground}
    />
    <Text style={{ fontSize: 22, color: themedColors.onBackground, fontWeight: "bold" }}>
      {dayjs(month).format("MMMM YYYY")}
    </Text>
    <Ionicons
      name="chevron-forward"
      size={24}
      testID="viewNextMonth"
      onPress={() => addMonth(1)}
      color={themedColors.onBackground}
    />
  </View>
)}
              dayComponent={DayComponent}
              renderArrow={(dir: "left" | "right") => <Arrow dir={dir} />}
              enableSwipeMonths={true}
            />
          </View>
        </SafeAreaView>
        
        <StyledStatusBar/>
      </EventsProvider.Provider>
    </SafeAreaProvider>
  );
}

function DayComponent({ date, state }: { date: DateData; state: DateState }) {
  const styles = useThemedStyles();
  const allEvents = useContext(EventsProvider);
  const router = useRouter(); 
  const isDisabled = state === "disabled";

  const dayStyle = isDisabled
    ? styles.textOutsideMonth
    : styles.textInsideMonth;

  const DAY_START_MS = dayjs(date.dateString).startOf("day").valueOf();
  const DAY_END_MS = dayjs(date.dateString).endOf("day").valueOf();

  const events = allEvents.filter(
    (e) => e.dateTimeStart >= DAY_START_MS && e.dateTimeEnd <= DAY_END_MS
  );

  return (
    <TouchableOpacity
      onPress={() => router.push(`/calendar/${date.dateString}` as any)}
      
      accessibilityLabel={"day" + date.day}
      accessibilityHint={"Tap to view all events on day " + date.day}
      style={styles.dayView}
    >
      <Text style={[styles.dateNumber, dayStyle]}>{date.day}</Text>

      {events.slice(0, 3).map((event, index) => (
        <Text
          key={index}
          numberOfLines={1}
          style={[styles.eventTitleLine, styles.textOnBackground]}
        >
          {event.title}
        </Text>
      ))}

      {events.length > 3 && (
        <Text style={[styles.eventTitleLine, styles.textPrimaryContainer]}>
          +{events.length - 3} more
        </Text>
      )}
    </TouchableOpacity>
  );
}
function MoreEvents({ count, state }: { count: number; state: DateState }) {
  const styles = useThemedStyles();
  return <Text style={[styles.baseEventTitle, styles.textPrimaryContainer]}> &#43;{count} more</Text>;
}

function Arrow({ dir }: { dir: "left" | "right" }) {
  const styles = useThemedStyles();
  let name: "caret-back-sharp" | "caret-forward-sharp" =
    dir === "left" ? "caret-back-sharp" : "caret-forward-sharp";

  return <Ionicons {...styles.textOnBackground} name={name} size={24} />;
}

function useThemedStyles() {
  const theme = useBinaryTheme();
  const themedColors = colors[theme];
  
  return StyleSheet.create({
    rootView: {
      display: "flex",
      flexDirection: "column",
      height: "100%",
      backgroundColor: themedColors.background,
    },
    headingView: {
      display: "flex",
      flexDirection: "row",
      height: HEADING_HEIGHT,
      flexGrow: 0,
      flexShrink: 0,
    },
    menuIconStyleProps: {
      color: themedColors.onBackground,
      backgroundColor: "rgb(0,0,0,0)",
    },
    menuIcon: {
      textAlign: "center",
    },
    eventEllipsisStyleProps: {
      color: themedColors.primaryContainer,
      backgroundColor: "rgb(0,0,0,0)",
    },
    eventEllipsis: {},
    title: {
      flexGrow: 1,
      flexShrink: 1,
      textAlign: "center",
      lineHeight: HEADING_HEIGHT,
      fontSize: L_FONT_SIZE,
      color: themedColors.onBackground,
    },
    calendarWrapper: {
      flexGrow: 1,
      flexShrink: 1,
      
      overflow: "hidden",
      marginBottom: CALENDAR_MARGIN_BOTTOM,
    },
    calendar: {
      height: "100%",
      backgroundColor: themedColors.background,
      paddingLeft: 0,
      paddingRight: 0,
    },
    calendarMonthView: {
      flexGrow: 7,
      flexShrink: 7,
      display: "flex",
      flexDirection: "column",
    },
    calendarWeekView: {
      flexGrow: 1,
      flexShrink: 1,
      flexDirection: "row",
      justifyContent: "space-around",
    },
    calendarDayContainer: {
      flex: 1,
      justifyContent: "flex-start",
      alignItems: "center",
      borderColor: themedColors.outline,
      borderWidth: StyleSheet.hairlineWidth,
      paddingHorizontal: 0,
      margin: 0
    },
    calendarHeaderStyle: {},
    dayView: {
      width: "100%",
      height: "100%",
      paddingLeft: 0,
      paddingTop: 4,
      alignItems: "center"
    },
    todayDayView: {
      width: "100%",
      height: "100%",
      paddingLeft: 4,
      paddingTop: 4,
      backgroundColor: themedColors.surfaceVariant,
    },
    baseEventTitle: {
      fontSize: NORMAL_FONT_SIZE,
    },
    textPrimaryContainer: {
      color: themedColors.primaryContainer,
    },
    textOnBackground: {
      color: themedColors.onBackground,
    },
    textPrimaryContainerTransparent: {
      color: themedColors.surfaceVariant,
    },
    textOnBackgroundTransparent: {
      color: themedColors.surfaceVariant,
    },
    disabledDayView: {
      opacity: DISABLED_OPACITY,
    },
    eventTitleLine: {
      fontSize: 9,
      paddingTop: 1,
      textAlign: "left",
      width: "100%",
      paddingLeft: 2,
      overflow: "hidden",
    },
    dateNumber: {
      textAlign: "center",
      fontSize: NORMAL_FONT_SIZE,
      width: "100%"
    },

    textOutsideMonth: {
      color: themedColors.outlineVariant, // greyed-out
    },

    textInsideMonth: {
      color: themedColors.onBackground, // normal date
    },
  });
}


type DateState = "selected" | "today" | "disabled" | undefined;

const HEADING_HEIGHT = 72;
const L_FONT_SIZE = 24;
const NORMAL_FONT_SIZE = 12;
const LARGE_ICON_SIZE = 40;
const BORDER_WIDTH_PX = 1;
const CALENDAR_MARGIN_X = 20;
const CALENDAR_MARGIN_BOTTOM = 50;
const DISABLED_OPACITY = 0.4;
