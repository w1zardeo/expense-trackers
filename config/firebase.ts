// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
// @ts-ignore
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB2fIERzU_AjnASJx1WunVzwQj6f9rIXbM",
  authDomain: "expense-trackers-4412c.firebaseapp.com",
  projectId: "expense-trackers-4412c",
  storageBucket: "expense-trackers-4412c.firebasestorage.app",
  messagingSenderId: "69374091769",
  appId: "1:69374091769:web:e8209d6a94a4e38445dd28"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);