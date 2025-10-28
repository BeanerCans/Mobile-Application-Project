import colors from "@/assets/colors";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useColorScheme } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { Image } from 'expo-image';
import { useEffect, useState } from "react";
import { collection, getDocs, getDoc, updateDoc, arrayUnion, arrayRemove, doc, query, documentId, where } from "firebase/firestore";
import { getStorage, ref, getDownloadURL } from "firebase/storage";
import { auth, db, UserData } from "@/firebase/firebaseConfig";
import { Club } from "@/firebase/firebaseConfig";
import { useBinaryTheme } from "@/context/ThemeContext";
import { useRouter } from "expo-router";
import { TouchableOpacity } from "react-native";
import StyledStatusBar from "@/components/StyledStatusBar";
import { onAuthStateChanged } from "firebase/auth";
import { chunk } from "@/assets/chunk";


export default function Screen() {
    const [userId, setUserId] = useState<string | null>(null);
    const [followedClubs, setFollowedClubs] = useState<string[]>([]);
    const [clubsLoaded, setClubsLoaded] = useState(false);
    const router = useRouter();
    const styles = useThemedStyles();
    const [clubs, setClubs] = useState<Club[]>([]);

    // console.log(`✅ Loaded logo URL for ${data.logoUrl}:`, logoUrl);
    console.log("About to load from firebase...");
    useEffect(() => {
        if (!userId || followedClubs.length === 0 || clubsLoaded) return;
       
        async function fetchClubs() {
            try {
                console.log("Fetching followed clubs from Firebase...");
                const storage = getStorage();
                const chunks = chunk(followedClubs, 10);
                const followedClubDocs: Club[] = [];

                for (const chunked of chunks) {
                    const clubQuery = query(
                        collection(db, "clubs"),
                        where(documentId(), "in", chunked)
                    );
                    const clubSnap = await getDocs(clubQuery);
                    const chunkClubs = await Promise.all(
                        clubSnap.docs.map(async (doc) => {
                            const data = doc.data() as Club;
                            let logoUrl = "";
                            try {
                                logoUrl = await getDownloadURL(ref(storage, `logos/${data.logoUrl}`));
                                console.log(`✅ Loaded logo for ${data.name}`);
                            } catch (e) {
                                console.warn("Couldn't load logo:", data.logoUrl, e);
                            }
                            return { ...data, logoUrl };
                        })
                    );
                    followedClubDocs.push(...chunkClubs);
                }

                setClubs(followedClubDocs);
                setClubsLoaded(true);
            } catch (error) {
                console.error("❌ Error fetching clubs:", error);
            }
        }

        fetchClubs();
    }, [userId, followedClubs]);
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                setUserId(user.uid);
                const userRef = doc(db, "users", user.uid);
                const userSnap = await getDoc(userRef);
                const userData = userSnap.data() as UserData;
                setFollowedClubs(userData.followedClubs ?? []);
            } else {
                setUserId(null);
                setFollowedClubs([]);
            }
        });
        return () => unsubscribe();
    }, []);

    async function toggleFollowClub(clubId: string) {
        if (!userId) return;

        const userRef = doc(db, "users", userId);
        const isFollowed = followedClubs.includes(clubId);

        try {
            if (isFollowed) {
                await updateDoc(userRef, {
                    followedClubs: arrayRemove(clubId),
                });
                setFollowedClubs(prev => prev.filter(id => id !== clubId));
            } else {
                await updateDoc(userRef, {
                    followedClubs: arrayUnion(clubId),
                });
                setFollowedClubs(prev => [...prev, clubId]);
            }
        } catch (e) {
            console.error("Error toggling followed club:", e);
        }
    }
    return (
        <SafeAreaProvider>
            <SafeAreaView style={styles.rootView}>
                <View style={styles.headingView}>

                    {/* Title */}
                    <Text style={styles.title}>Followed Clubs</Text>



                </View>

                <ScrollView contentContainerStyle={styles.scrollContainer}>
                    {clubs.map((club, index) => (
                        <View key={index} style={styles.card}>
                            <View style={styles.cardContent}>
                                <Text style={styles.clubTitle}>{club.name}</Text>
                                <Text style={styles.clubDescription}>
                                    {club.description}
                                </Text>
                                <View style={styles.buttonRow}>
                                    <TouchableOpacity
                                        style={[
                                            styles.button,
                                            followedClubs.includes(club.id) && { backgroundColor: "green" }
                                        ]}
                                        onPress={() => toggleFollowClub(club.id)}
                                        accessibilityLabel={"Follow " + club.name}
                                        accessibilityHint={"Tap to follow the club " + club.name}
                                    >
                                        <Text style={styles.buttonText}>
                                            {followedClubs.includes(club.id) ? "Followed!" : "Follow"}
                                        </Text>
                                    </TouchableOpacity>
                                    <View style={styles.button}>
                                        <TouchableOpacity
                                            onPress={() => router.push(`/club/${club.id}` as any)}
                                            accessibilityLabel={"Info and events for " + club.name}
                                            accessibilityHint={"Tap to go to the " + club.name + " page and see their info and events"}
                                        >
                                            <Text style={styles.buttonText}>Info & Events</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>

                            <Image
                                source={{ uri: club.logoUrl }}
                                style={styles.logo}
                                contentFit="contain"
                            />
                        </View>
                    ))}
                </ScrollView>

                <StyledStatusBar />
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

// === Styles ===
const HEADING_HEIGHT = 80;
const L_FONT_SIZE = 24;
const LARGE_ICON_SIZE = 40;
const CARD_RADIUS = 12;
const CARD_SPACING = 16;
const ROOT_PADDING = 20;

function useThemedStyles() {
    const theme = useBinaryTheme();
    const c = colors[theme];

    return StyleSheet.create({
        rootView: {
            flex: 1,
            backgroundColor: c.background,
            paddingLeft: ROOT_PADDING,
            paddingRight: ROOT_PADDING,
        },
        headingView: {
            flexDirection: "row",
            height: HEADING_HEIGHT,
            alignItems: "center",
        },
        menuIconStyleProps: {
            color: c.onBackground,
            backgroundColor: "rgba(0,0,0,0)",
        },
        menuIcon: {
            textAlign: "center",
        },
        title: {
            flex: 1,
            textAlign: "center",
            lineHeight: HEADING_HEIGHT,
            fontSize: L_FONT_SIZE,
            color: c.onBackground,
        },
        scrollContainer: {
            paddingTop: 16,
            paddingBottom: 32,
        },
        card: {
            flexDirection: "row",
            backgroundColor: c.surfaceVariant,
            borderRadius: CARD_RADIUS,
            padding: 16,
            marginBottom: CARD_SPACING,
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
        },
        cardContent: {
            flex: 1,
        },
        clubTitle: {
            fontSize: 18,
            fontWeight: "bold",
            color: c.onSurfaceVariant,
            marginBottom: 4,
        },
        clubSubtitle: {
            fontSize: 14,
            color: c.surfaceTint,
            marginBottom: 8,
        },
        clubDescription: {
            fontSize: 14,
            color: c.onSurfaceVariant,
            marginBottom: 12,
        },
        button: {
            backgroundColor: c.primaryContainer,
            alignSelf: "flex-start",
            paddingVertical: 6,
            paddingHorizontal: 12,
            borderRadius: 6,
        },
        buttonText: {
            color: c.onPrimaryContainer,
            fontWeight: "bold",
        },
        buttonRow: {
            flexDirection: 'row',
            gap: 12,
        },
        followButton: {
            backgroundColor: c.outlineVariant,
            alignSelf: "flex-start",
            paddingVertical: 6,
            paddingHorizontal: 12,
            borderRadius: 6,
        },
        followButtonText: {
            color: c.onSurfaceVariant,
            fontWeight: "bold",
        },
        logo: {
            width: 64,
            height: 64,
            borderRadius: 8,
            backgroundColor: "#ccc", // fallback if image doesn't load
        },
    });
}
