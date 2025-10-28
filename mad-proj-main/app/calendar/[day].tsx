import colors from "@/assets/colors";
import StyledStatusBar from "@/components/StyledStatusBar";
import { useBinaryTheme } from "@/context/ThemeContext";
import { ClubEvent, db, auth, UserData } from "@/firebase/firebaseConfig";
import Ionicons from "@expo/vector-icons/Ionicons";
import dayjs from "dayjs";
import { collection, getDocs, getDoc, doc, query, documentId, where, } from "firebase/firestore";
import { useEffect, useState } from "react";
import { View, Text, StyleSheet, useColorScheme } from "react-native";
import { Timeline, TimelineEventProps } from "react-native-calendars";
import { PackedEvent } from "react-native-calendars/src/timeline/EventBlock";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged  } from "firebase/auth";
import { chunk } from "@/assets/chunk";

export default function Screen() {
  const { day } = useLocalSearchParams();
  const router = useRouter();
  const props = fakeArgs;
  const [date, setDate] = useState(() =>
    typeof day === "string" ? day : dayjs().format("YYYY-MM-DD")
  );
  const styles = useThemedStyles();
  const theme = useBinaryTheme();
  const [events, setEvents] = useState<ClubEvent[] | null>(null); // null = not loaded yet
  const [userId, setUserId] = useState<string | null>(null);
  function navigateOffset(offset: number) {
    const newDate = computeDateOffset(date, offset);
    router.push(`/calendar/${newDate}` as any);
  }
  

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
    if (typeof day === "string") {
      setDate(day);
    }
  }, [day]);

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

      // Split into chunks of 10
      const chunks = chunk(followed, 10);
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
      setEvents([]);
    }
  }

  run();
}, [userId]);
  if (events === null) {
    return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.rootView}>
        <Text style={styles.title}>Loading events...</Text>
        <StyledStatusBar />
      </SafeAreaView>
    </SafeAreaProvider>
  );
  }
  const firstEvent = getEventsOnDate(events, date).sort((a, b) => a.dateTimeStart - b.dateTimeStart)[0];
  const initialTime = firstEvent
  ? {
      hour: dayjs(firstEvent.dateTimeStart).hour(),
      minutes: dayjs(firstEvent.dateTimeStart).minute(),
    }
  : {
      hour: 8,
      minutes: 0,
    };
  const timelineTheme = {
    line: styles.timelineHorizontalLine,
    verticalLine: styles.timelineVerticalLine,
    timeLabel: styles.timelineHourLabel,
    event: styles.timelineEventWrapper,
    contentStyle: styles.timelineContent,
    timelineContainer: styles.timelineContainer,
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.rootView}>
        <View style={styles.headingView}>
          {/* Spacer */}
          <Ionicons.Button
            name="arrow-back-sharp"
            size={LARGE_ICON_SIZE}
            backgroundColor="transparent"
            iconStyle={{ opacity: 0 }}
            onPress={() => {}}
          />
          {/* Event title/name */}
          <Text style={styles.title}>{props.title}</Text>

          {/* Return button */}
          <Ionicons.Button
            name="arrow-back-sharp"
            testID="arrow-back-sharp"
            size={LARGE_ICON_SIZE}
            {...styles.iconStyleProps}
            iconStyle={styles.icon}
            onPress={() => router.back()}
          />
        </View>
        <View style={styles.dateNavigationView}>
          <Ionicons
            name="caret-back-sharp"
            testID="caret-back-sharp"
            onPress={() => navigateOffset(-1)}
            size={32}
            {...styles.iconStyleProps}
            iconStyle={styles.icon}
          />
          <Text style={styles.dateNavigationTodayText}>{getDay(date)}</Text>
          <Ionicons
            name="caret-forward-sharp"
            testID="caret-forward-sharp"
            onPress={() => navigateOffset(1)}
            size={40}
            {...styles.iconStyleProps}
            iconStyle={styles.icon}
          />
        </View>
        {/* There's an ongoing bug in react-native-calendars where if the calender was already rendered and the user switches between dark/light theme, the calendar doesn't reflect the update. The key prop is necessary to force the calendar to update */}
        <Timeline
          key={theme}
          events={getEventsOnDate(events, date).map((e) => {
            return {...dbEventToTimelineEvent(e), color: styles.timelineEvent.backgroundColor};
          })}
          date={date}
          theme={timelineTheme}
          timelineLeftInset={92}
          renderEvent={(e) => <EventBlock event={e} />}
          initialTime={initialTime}
        />
        
        <StyledStatusBar/>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}


const fakeArgs = {
  title: "Day view",
  date: dayjs.unix(Date.now()/1000).format("YYYY-MM-DD"),
};

/**
 * Get events on a particular date
 * 
 * @param date ISO YYYY-MM-DD format
 */
function getEventsOnDate(events: ClubEvent[], date: string) {
  const START_MS = dayjs(date).startOf("day").unix() * 1000;
  const END_MS = dayjs(date).endOf("day").unix() * 1000;

  return events.filter((e) => {
    return e.dateTimeStart >= START_MS && e.dateTimeEnd <= END_MS;
  });
}

/**
 * Gets day of the month
 *
 * @param dateTime ISO YYYY-MM-DD format
 */
function getDay(dateTime: string) {
  return dayjs(dateTime).format("ddd D/M/YY");
}

/**
 * Computes the date offseted by the number of days.
 *
 * For example, computeDateOffset("2025-04-18", 3) returns "2025-04-21", 3 days past the original date
 *
 * @param date ISO YYYY-MM-DD format
 * @param days The number of days to offset by; could be negative to offset backwards or could be positive to offset forwards
 * @returns Offseted date in ISO YYYY-MM-DD
 */
function computeDateOffset(date: string, days: number) {
  if (days > 0) return dayjs(date).add(days, "day").format("YYYY-MM-DD");
  return dayjs(date).subtract(-days, "day").format("YYYY-MM-DD");
}

function dbEventToTimelineEvent(event: ClubEvent): TimelineEventProps {
  const start = dayjs.unix(event.dateTimeStart / 1000);
  const end = dayjs.unix(event.dateTimeEnd / 1000);

  return {
    title: event.title,
    start: start.format("YYYY-MM-DDTHH:mm:ss"),
    end: end.format("YYYY-MM-DDTHH:mm:ss"),
    summary: event.description
  };
}

function EventBlock({ event }: { event: PackedEvent }) {
  const start = dayjs(event.start).format("H:mm");
  const end = dayjs(event.end).format("H:mm");
  const styles = useThemedStyles();

  return (
    <View style={{ flex: 1, width: "100%", padding: 12, borderRadius: 0 }}>
      <Text style={[styles.textOnBackground, styles.textMediumFontSize]} numberOfLines={1}>
        {event.title}
      </Text>

      <Text style={[styles.textOnBackground, styles.smallMarginBottom]}>
        {`${start} - ${end}`}
      </Text>

      <Text style={styles.textOnBackground} numberOfLines={2}>
        {event.summary}
      </Text>
    </View>
  );
}

function useThemedStyles() {
  const theme = useBinaryTheme();
  const themedColors = colors[theme];

  return StyleSheet.create({
    rootView: {
      display: "flex",
      height: "100%",
      backgroundColor: themedColors.background,
      paddingLeft: ROOT_VIEW_PADDING,
      paddingRight: ROOT_VIEW_PADDING,
    },
    headingView: {
      display: "flex",
      flexDirection: "row",
      height: HEADING_HEIGHT,
      flexGrow: 0,
      flexShrink: 0,
    },
    iconStyleProps: {
      color: themedColors.onBackground,
      backgroundColor: "rgba(0,0,0,0)",
    },
    icon: {
      textAlign: "center",
    },
    title: {
      flexGrow: 1,
      flexShrink: 1,
      textAlign: "center",
      lineHeight: HEADING_HEIGHT,
      fontSize: L_FONT_SIZE,
      color: themedColors.onBackground,
    },
    dateNavigationView: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      height: DAY_NAVIGATION_HEIGHT,
    },
    dateNavigationTodayText: {
      flex: 1,
      textAlign: "center",
      fontSize: L_FONT_SIZE,
      color: themedColors.onBackground,
    },
    timelineContainer: {
      backgroundColor: themedColors.background,
    },
    timelineEventWrapper: {
      paddingTop: 0,
      borderRadius: 0,
      borderWidth: 1,
      borderColor: themedColors.outline,
    },
    timelineEvent: {
      backgroundColor: themedColors.primaryContainer
    },
    timelineHourLabel: {
      textAlign: "right",
      fontSize: 14,
      color: themedColors.onBackground,
    },
    timelineHorizontalLine: {
      backgroundColor: themedColors.outline,
      marginLeft: 16,
    },
    timelineVerticalLine: {
      backgroundColor: themedColors.outline,
    },
    timelineContent: {
      backgroundColor: themedColors.background,
      position: "relative",
      right: TIMELINE_CONTENT_RIGHT_OFFSET,
    },
    textOnBackground: {
      color: themedColors.onPrimaryContainer,
    },
    textMediumFontSize: {
      fontSize: 18
    },
    smallMarginBottom: {
      marginBottom: 16,
    },
  });
}



const HEADING_HEIGHT = 60;
const L_FONT_SIZE = 24;
const DAY_NAVIGATION_HEIGHT = 52;
const LARGE_ICON_SIZE = 40;
const EVENT_BLOCK_RADIUS = 16;
const ROOT_VIEW_PADDING = 20;
const TIMELINE_CONTENT_RIGHT_OFFSET = ROOT_VIEW_PADDING;
