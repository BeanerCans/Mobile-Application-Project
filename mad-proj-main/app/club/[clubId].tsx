import { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Image, Linking, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useColorScheme, StatusBar, ActivityIndicator } from "react-native";
import { doc, getDoc, setDoc, collection, query, where, getDocs, updateDoc, arrayUnion } from "firebase/firestore";
import { getDownloadURL, getStorage, ref } from "firebase/storage";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged  } from "firebase/auth";
import { db, auth } from "@/firebase/firebaseConfig";
import colors from "@/assets/colors";
import { IndividualClubPage, ClubEvent, UserData } from "@/firebase/firebaseConfig";
import { useBinaryTheme } from "@/context/ThemeContext";
import { useLocalSearchParams, useRouter } from "expo-router";
import StyledStatusBar from "@/components/StyledStatusBar";



function formatEventDateTime(start: number, end: number) {
  const startDate = new Date(start);
  const endDate = new Date(end);
  return `${startDate.toLocaleDateString()} ${startDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – ${endDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}



export default function Screen() {
  const styles = useThemedStyles();
  const router = useRouter();
  const { clubId } = useLocalSearchParams();
  const [club, setClub] = useState<IndividualClubPage | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [isClubFollowed, setIsClubFollowed] = useState(false);
  const [followedEventIds, setFollowedEventIds] = useState<string[]>([]);
  const theme = useBinaryTheme();


  useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    if (user) {
      
      setUserId(user.uid);
    } else {
      console.warn("No user logged in.");
      setUserId(null); // optional, for clarity
    }
  });

  return () => unsubscribe(); // clean up listener
}, []);
  
  useEffect(() => {
    if (!userId) return; // don't run if no user yet
    async function fetchData() {
      const storage = getStorage();
      try {
        if (typeof clubId !== "string") {
          throw new Error("Invalid clubId, must be a string");
        }
        const docRef = doc(db, "individualClubPage", clubId);
        const snap = await getDoc(docRef);
        const data = snap.data() as IndividualClubPage;
        const logoUrl = await getDownloadURL(ref(storage, `logos/${data.logoUrl}`));
        setClub({ ...data, logoUrl });

        const eventQuery = query(collection(db, "events"), where("clubs", "array-contains", clubId));
        const eventSnap = await getDocs(eventQuery);
        const eventList = eventSnap.docs.map(doc => doc.data() as ClubEvent);
        setEvents(eventList);
        if (!userId) {
          console.warn("User ID is null, cannot fetch followed events.");
          return;
        }
        const userDocRef = doc(db, "users", userId);
        const userDocSnap = await getDoc(userDocRef);
        const userData = userDocSnap.data() as UserData;
        const followed = userData.followedEvents ?? [];
        setFollowedEventIds(followed);
        const followedClubs = userData.followedClubs ?? [];
        setIsClubFollowed(followedClubs.includes(clubId));
      } catch (e) {
        console.error("Error loading club or events:", e);
      }
    }

    fetchData();
  }, [userId]);

  async function toggleFollowEvent(event: ClubEvent) {
    setIsClubFollowed(true); // local UI update
  
    if (!userId) {
      console.warn("No user ID, skipping follow toggle");
      return;
    }
  
    const userDocRef = doc(db, "users", userId);
  const eventIsCurrentlyFollowed = followedEventIds.includes(event.id);

  try {
    if (eventIsCurrentlyFollowed) {
      // Unfollow
      await updateDoc(userDocRef, {
        followedEvents: followedEventIds.filter(id => id !== event.id)
      });
      setFollowedEventIds(prev => prev.filter(id => id !== event.id));
      console.log(`Unfollowed event ${event.id}`);
    } else {
      // Follow
      await updateDoc(userDocRef, {
        followedEvents: arrayUnion(event.id)
      });
      setFollowedEventIds(prev => [...prev, event.id]);
      console.log(`Followed event ${event.id}`);
    }
  } catch (e) {
    console.error("Error toggling follow:", e);
  }

}
async function toggleFollowClub() {
  
  if (!userId || typeof clubId !== "string") return;

  const userRef = doc(db, "users", userId);
  

  try {
    if (isClubFollowed) {
      // Unfollow
      await updateDoc(userRef, {
        followedClubs: arrayUnion() // remove manually since Firestore has no arrayRemove for unknown value
      });
      const snap = await getDoc(userRef);
      const data = snap.data() as UserData;
      const updated = (data.followedClubs ?? []).filter(id => id !== clubId);
      await setDoc(userRef, { followedClubs: updated }, { merge: true });
      setIsClubFollowed(false);
    } else {
      // Follow
      await updateDoc(userRef, {
        followedClubs: arrayUnion(clubId)
      });
      setIsClubFollowed(true);
    }
  } catch (e) {
    console.error("Failed to toggle followed club:", e);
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
          <Ionicons.Button
            name="menu-sharp"
            size={32}
            backgroundColor="transparent"
            iconStyle={{ opacity: 0 }}
          />
          <Text style={styles.title}>{club ? club.name : "Loading..."}</Text>
          <Ionicons.Button
            name="arrow-back-sharp"
            size={32}
            onPress={() => router.back()}
            {...styles.iconStyleProps}
            iconStyle={styles.menuIcon}
          />
        </View>
        {!club ? (
          <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
            <ActivityIndicator size="large" color={styles.title.color} />
          </View>
        ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Image source={{ uri: club.logoUrl }} style={styles.logo} />
          <Text style={styles.description}>{club.longDescription}</Text>

          {club.contacts.signUpLink && (
            <LinkBlock icon="clipboard-outline" label="Sign up here:" link={club.contacts.signUpLink} />
          )}
          {club.contacts.discord && (
            <LinkBlock icon="logo-discord" label="Discord:" link={club.contacts.discord} />
          )}
          {club.contacts.web && (
            <LinkBlock icon="globe-outline" label="Website:" link={club.contacts.web} />
          )}
          {club.contacts.facebook && (
            <LinkBlock icon="logo-facebook" label="Facebook:" link={club.contacts.facebook} />
          )}
          {club.contacts.instagram && (
            <LinkBlock icon="logo-instagram" label="Instagram:" link={club.contacts.instagram} />
          )}
          {club.contacts.otherLinks?.map((url, i) => (
            <LinkBlock key={i} icon="link-outline" link={url} />
          ))}

          <TouchableOpacity
          style={[
            styles.followButton,
            isClubFollowed && { backgroundColor: "green" }
          ]}
          onPress={toggleFollowClub}
        >
          <Text style={styles.followText}>
            {isClubFollowed ? "Followed!" : "Follow"}
          </Text>
        </TouchableOpacity>

          <Text style={styles.eventsHeader}>Events</Text>
          {events.map((event) => (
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
              <TouchableOpacity
                style={styles.mapButton}
                onPress={() => router.push(`/map/${event.id}` as any)}
              >
                <Ionicons name="map-outline" size={20} color="white" style={{ marginRight: 6 }} />
                <Text style={styles.eventButtonText}>Map</Text>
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

function LinkBlock({ icon, label, link }: { icon: string; label?: string; link: string }) {
  const styles = useThemedStyles();
  return (
    <TouchableOpacity onPress={() => Linking.openURL(link)} style={styles.linkBlock}>
      <Ionicons name={icon as any} size={20} color={styles.linkText.color} style={styles.linkIcon} />
      <Text style={styles.linkText}>{label ? `${label} ` : ""}{link}</Text>
    </TouchableOpacity>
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
      paddingHorizontal: 10,
      height: 80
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
      flexWrap: "wrap",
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
    },
    getNotifiedButtonFollowed: {
      backgroundColor: "green", 
    },
    mapButton: {
      backgroundColor: c.primaryContainer,
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 8,
    },
    titleWrapper: {
      flex: 1,
      paddingRight: 40,
      alignItems: "center",
      justifyContent: "center",
    },
  });
}
