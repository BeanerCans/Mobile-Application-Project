import { StyleSheet } from "react-native";
import { Redirect } from "expo-router";
import { auth } from "@/firebase/firebaseConfig";

export default function Screen() {
    const user = auth.currentUser;
    if (user)
        return <Redirect href="/calendarMonthView"/>
    else
        return <Redirect href="/login"/>
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: "gray",
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    button: {
        backgroundColor: "white",
        padding: 10,
        marginVertical: 5,
        borderRadius: 5,
        width: "80%",
        textAlign: "center", // Ensures text is centered
    },
    linkText: {
        fontSize: 20,
        color: "blue",
    },
});

