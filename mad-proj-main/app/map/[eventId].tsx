import { StyleSheet, Text, useColorScheme, View } from "react-native";
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import colors from "@/assets/colors";
import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/firebase/firebaseConfig";
import type { ClubEvent } from "@/firebase/firebaseConfig";
import * as dayjs from "dayjs";
import { useBinaryTheme } from "@/context/ThemeContext";

export default function EventMapScreen() {
  const { eventId } = useLocalSearchParams();
  const router = useRouter();
  const [event, setEvent] = useState<ClubEvent | null>(null);
  const theme = useBinaryTheme();
  const styles = useThemedStyles();
  const { bottom: safeAreaBottomOffset } = useSafeAreaInsets();

  useEffect(() => {
    if (!eventId || typeof eventId !== "string") return;

    const fetchEvent = async () => {
      try {
        const eventRef = doc(db, "events", eventId);
        const snap = await getDoc(eventRef);
        if (snap.exists()) {
          setEvent(snap.data() as ClubEvent);
        } else {
          console.warn("Event not found");
        }
      } catch (e) {
        console.error("Error fetching event:", e);
      }
    };

    fetchEvent();
  }, [eventId]);

  if (!event) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.rootView}>
          <Text style={styles.bodyText}>Loading event...</Text>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.rootView}>
        <View>
          <View style={styles.headingView}>
            <Ionicons.Button
                name="menu-sharp"
                size={32}
                backgroundColor="transparent"
                iconStyle={{ opacity: 0 }}
                onPress={() => {}}
                />
            <Text style={styles.eventTitle}>Map</Text>
            <Ionicons.Button
              name="arrow-back-sharp"
              size={LARGE_ICON_SIZE}
              {...styles.iconStyleProps}
              iconStyle={styles.icon}
              onPress={() => router.back()}
            />
          </View>
          <View style={styles.locationView}>
            <Text style={styles.bodyText}>{event.title}</Text>
          </View>
          <View style={styles.locationView}>
            <Ionicons name="location-sharp" size={ICON_SIZE} color={styles.iconStyleProps.color} style={styles.icon} />
            <Text style={styles.bodyText}>{event.locationName}</Text>
          </View>
          
          <EventDate startTime={event.dateTimeStart} endTime={event.dateTimeEnd} />
        </View>

        <MapView
          provider={PROVIDER_DEFAULT}
          initialRegion={{
            latitude: event.latitude,
            longitude: event.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          userInterfaceStyle={theme!}
          style={{ ...styles.mapView, marginBottom: -safeAreaBottomOffset }}
          zoomControlEnabled={true}
        >
          <Marker coordinate={{ latitude: event.latitude, longitude: event.longitude }} />
        </MapView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function EventDate({ startTime, endTime }: { startTime: number; endTime: number }) {
  const styles = useThemedStyles();
  const start = dayjs.unix(startTime);
  const end = dayjs.unix(endTime);

  const formatted =
    start.date() !== end.date()
      ? `${start.format("ddd D/M/YY HH:mm")} - ${end.format("ddd D/M/YY HH:mm")}`
      : `${start.format("ddd D/M/YY HH:mm")} - ${end.format("HH:mm")}`;

  return (
    <View style={styles.dateView}>
      <Ionicons name="calendar-sharp" size={ICON_SIZE} color={styles.iconStyleProps.color} style={styles.icon} />
      <Text style={styles.bodyText}>{formatted}</Text>
    </View>
  );
}

function useThemedStyles() {
  const theme = useBinaryTheme() ?? "light";
  const c = colors[theme];

  return StyleSheet.create({
    rootView: {
      backgroundColor: c.background,
      color: c.onBackground,
      display: "flex",
      height: "100%",
      gap: 20,
    },
    headingView: {
      flexDirection: "row",
      height: HEADING_HEIGHT,
    },
    eventTitle: {
      flexGrow: 1,
      textAlign: "center",
      lineHeight: HEADING_HEIGHT,
      fontSize: L_FONT_SIZE,
      color: c.onBackground,
    },
    locationView: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 12,
    },
    dateView: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
    },
    icon: {
      textAlign: "center",
    },
    bodyText: {
      fontSize: FONT_SIZE,
      marginLeft: 4,
      color: c.onBackground,
    },
    iconStyleProps: {
      color: c.onBackground,
      backgroundColor: "rgba(0,0,0,0)",
    },
    mapView: {
      flexGrow: 1,
    },
  });
}

const LARGE_ICON_SIZE = 40;
const ICON_SIZE = 20;
const HEADING_HEIGHT = 72;
const L_FONT_SIZE = 24;
const FONT_SIZE = 16;
