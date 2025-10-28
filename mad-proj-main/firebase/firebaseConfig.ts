import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAS5noMXkQv1mpCoNBPVUJpGVuKWEjVpm8", //don't hard code this in production
  authDomain: "uniclubevents.firebaseapp.com",
  projectId: "uniclubevents",
  storageBucket: "uniclubevents.firebasestorage.app",
  messagingSenderId: "969025888102",
  appId: "1:969025888102:web:d6d3d7c401b1cc6c42b2a7",
  measurementId: "G-231PPG7VKM",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

interface Club {
  id: string;
  name: string;
  description: string;
  logoUrl: string;
}

interface ClubEvent {
  id: string;
  title: string;
  description: string;
  dateTimeStart: number;
  dateTimeEnd: number;
  latitude: number;
  longitude: number;
  locationName: string;
  clubs: string[];
  signUpLinkEvent?: string;
}


interface IndividualClubPage {
  id: string;
  name: string;
  shortDescription: string;
  longDescription: string;
  logoUrl: string;

  contacts: {
    discord?: string;
    facebook?: string;
    instagram?: string;
    signUpLink?: string;
    web?: string;
    otherLinks?: string[];
  };
}
export interface UserData {
  email: string;
  firstName: string;
  lastName: string;
  studentNumber: string;
  university: string;
  createdAt: Date;
  followedEvents: string[];
  followedClubs: string[];
}


export { db, auth, Club, ClubEvent, IndividualClubPage };
