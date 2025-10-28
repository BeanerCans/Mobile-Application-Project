import { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Image, Linking, TouchableOpacity, Platform } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import * as Calendar from "expo-calendar";
import { useColorScheme, StatusBar, ActivityIndicator } from "react-native";
import { documentId, doc, getDoc, setDoc, collection, query, where, getDocs, updateDoc, arrayUnion } from "firebase/firestore";
import { getDownloadURL, getStorage, ref } from "firebase/storage";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged } from "firebase/auth";
import { db, auth } from "@/firebase/firebaseConfig";
import colors from "@/assets/colors";
import { useBinaryTheme } from "@/context/ThemeContext";
import StyledStatusBar from "@/components/StyledStatusBar";
import { IndividualClubPage, ClubEvent } from "@/firebase/firebaseConfig";
import { chunk } from "@/assets/chunk";


const LOCAL_CALENDAR_NAME = "La Trobe Clubs";





function formatEventDateTime(start: number, end: number) {
  const startDate = new Date(start);
  const endDate = new Date(end);
  return `${startDate.toLocaleDateString()} ${startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – ${endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

async function getDefaultCalendarSource() {
  const defaultCalendar = await Calendar.getDefaultCalendarAsync();
  return defaultCalendar.source;
}

async function getLocalCalendar() {
  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  for (const c of calendars) {
    if (c.title === LOCAL_CALENDAR_NAME)
      return c.id;
  }

  const defaultCalendarSource = Platform.OS === 'ios' ? await getDefaultCalendarSource() : { isLocalAccount: true, name: LOCAL_CALENDAR_NAME };
  return await Calendar.createCalendarAsync({
    title: LOCAL_CALENDAR_NAME,
    color: colors.light.primaryContainer,
    entityType: Calendar.EntityTypes.EVENT,
    sourceId: (defaultCalendarSource as Calendar.Source).id,
    source: defaultCalendarSource as Calendar.Source,
    name: LOCAL_CALENDAR_NAME,
    ownerAccount: 'personal',
    accessLevel: Calendar.CalendarAccessLevel.OWNER,
  });
}

async function addEventToLocalCalendar(event: ClubEvent) {
  const calendarId = await getLocalCalendar();
  console.log(`Calendar id ${calendarId}`);
  const id = await Calendar.createEventAsync(calendarId || "6", {
    title: event.title,
    location: event.locationName,
    creationDate: new Date(Date.now()),
    startDate: new Date(event.dateTimeStart),
    endDate: new Date(event.dateTimeEnd),
    calendarId: calendarId,
  });
  const res = await Calendar.editEventInCalendarAsync({
    id: id,
  });
  console.log(`Event id: ${id}`);
}

export default function Screen() {
  const styles = useThemedStyles();
  const [userId, setUserId] = useState<string | null>(null);
  const [followedEvents, setFollowedEvents] = useState<ClubEvent[]>([]);
  const [followedEventIds, setFollowedEventIds] = useState<string[]>([]);
  const theme = useColorScheme();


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
    if (!userId) return; // don't run if no user yet
  
    async function fetchData() {
      try {
        if (typeof userId !== "string") {
          throw new Error("Invalid userId, must be a string");
        }
        const userDocRef = doc(db, "users", userId);
        const userDocSnap = await getDoc(userDocRef);
        const followed = userDocSnap.data()?.followedEvents ?? [];
        setFollowedEventIds(followed);
  
        if (followed.length === 0) {
          setFollowedEvents([]); // no events followed
          return;
        }
        const chunks = chunk(followed, 10);
        const followedEvents: ClubEvent[] = [];

        for (const chunked of chunks) {
          const eventQuery = query(
            collection(db, "events"),
            where(documentId(), "in", chunked)
          );
          const eventSnap = await getDocs(eventQuery);
          const chunkEvents = eventSnap.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          } as ClubEvent));
          followedEvents.push(...chunkEvents);
        }

        setFollowedEvents(followedEvents);
      } catch (e) {
        console.error("Error loading followed events:", e);
        setFollowedEvents([]);
      }
    }
  
    fetchData();
  }, [userId]);
  

  async function toggleFollowEvent(event: ClubEvent) {
  if (!userId) {
    console.warn("No user ID, skipping follow toggle");
    return;
  }

  const userDocRef = doc(db, "users", userId);
  const isCurrentlyFollowed = followedEventIds.includes(event.id);

  try {
    if (isCurrentlyFollowed) {
      // Unfollow the event
      await updateDoc(userDocRef, {
        followedEvents: followedEventIds.filter((id) => id !== event.id),
      });
      setFollowedEventIds((prev) => prev.filter((id) => id !== event.id));
      console.log(`Unfollowed event ${event.id}`);
    } else {
      // Follow the event
      await updateDoc(userDocRef, {
        followedEvents: arrayUnion(event.id),
      });
      addEventToLocalCalendar(event);
      setFollowedEventIds((prev) => [...prev, event.id]);
      console.log(`Followed event ${event.id}`);

      // Optionally add the event to the local calendar
      await addEventToLocalCalendar(event);
    }
  } catch (e) {
    console.error("Error toggling follow:", e);
  }
}



  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle={theme === "dark" ? "light-content" : "dark-content"}
        backgroundColor={styles.rootView.backgroundColor}
      />
      <SafeAreaView style={styles.rootView}>
        <View style={styles.header}>
          <Text style={styles.title}>{userId ? "My Events" : "Loading..."}</Text>
        </View>
        {!userId ? (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <ActivityIndicator size="large" color={styles.title.color} />
          </View>
        ) : (
        <ScrollView contentContainerStyle={styles.content}>
          

          
          {followedEvents.map((event) => (
            <View key={event.id} style={styles.eventCard}>
            <Text style={styles.eventTitle}>{event.title}</Text>
            <Text style={styles.eventMeta}>
              <Ionicons name="location-sharp" size={14} /> {event.locationName}
            </Text>
            <Text style={styles.eventMeta}>
              <Ionicons name="calendar-outline" size={14} /> {formatEventDateTime(event.dateTimeStart, event.dateTimeEnd)}
            </Text>
            <Text style={styles.eventDescription}>{event.description}</Text>
          
            <View style={styles.eventButtonsRow}>
              {event.signUpLinkEvent && (
                <TouchableOpacity
                  style={styles.eventButton}
                  onPress={() => Linking.openURL(event.signUpLinkEvent!)}
                >
                  <Text style={styles.eventButtonText}>Sign up</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.getNotifiedButton, followedEventIds.includes(event.id) && styles.getNotifiedButtonFollowed]}
                onPress={() => toggleFollowEvent(event)}
              >
                <Ionicons
                  name={followedEventIds.includes(event.id) ? "checkmark-circle" : "notifications-outline"}
                  size={20}
                  color={followedEventIds.includes(event.id) ? "white" : styles.eventButtonText.color}
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.eventButtonText}>
                  {followedEventIds.includes(event.id) ? "Followed!" : "Follow"}
                </Text>
              </TouchableOpacity>
            </View>

          </View>
          ))}
        </ScrollView>
        )}
        
        <StyledStatusBar/>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}


function useThemedStyles() {
  const theme = useBinaryTheme();
  const c = colors[theme];

  return StyleSheet.create({
    rootView: {
      flex: 1,
      backgroundColor: c.background,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      height: 80,
    },
    iconStyleProps: {
      color: c.onBackground,
      backgroundColor: "rgba(0,0,0,0)",
    },
    menuIcon: {
      textAlign: "center",
    },
    title: {
      flex: 1,
      textAlign: "center",
      fontSize: 24,
      color: c.onBackground,
    },
    content: {
      padding: 20,
    },
    logo: {
      alignSelf: "center",
      width: 80,
      height: 80,
      marginVertical: 12,
      borderRadius: 8,
      backgroundColor: "#ccc",
    },
    description: {
      color: c.onBackground,
      marginBottom: 16,
    },
    linkBlock: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 8,
    },
    linkText: {
      color: c.onBackground,
    },
    linkIcon: {
      marginRight: 8,
    },
    followButton: {
      marginTop: 16,
      backgroundColor: c.primaryContainer,
      alignSelf: "flex-start",
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 8,
    },
    followText: {
      color: c.onPrimaryContainer,
      fontWeight: "bold",
    },
    eventsHeader: {
      marginTop: 24,
      fontSize: 20,
      fontWeight: "bold",
      color: c.onBackground,
    },
    eventCard: {
      backgroundColor: c.surfaceVariant,
      borderRadius: 12,
      padding: 12,
      marginTop: 12,
    },
    eventTitle: {
      fontSize: 16,
      fontWeight: "bold",
      color: c.onSurfaceVariant,
    },
    eventDescription: {
      fontSize: 14,
      color: c.onSurfaceVariant,
      marginTop: 4,
    },
    eventMeta: {
      marginTop: 4,
      color: c.onSurfaceVariant,
      fontSize: 12,
    },
    eventButtonsRow: {
      flexDirection: "row",
      gap: 12,
      marginTop: 12,
    },
    eventButton: {
      backgroundColor: c.primaryContainer,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 6,
      alignItems: "center",
      justifyContent: "center"
    },
    eventButtonText: {
      color: c.onPrimaryContainer,
      fontWeight: "bold",
    },
    getNotifiedButton: {
      backgroundColor: c.primaryContainer,
      flexDirection: "row",
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 8,
      alignItems: "center",
      justifyContent: "center"
    },
    getNotifiedButtonFollowed: {
      backgroundColor: "green", // or c.tertiary if you want to stay in palette
    },
  });
} 