import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';


const firebaseConfig = {
  apiKey: "AIzaSyCDEjP5zuHCmBgg0OVtUcc95ltabN-Gj30",
  authDomain: "dhruvfirstapp.firebaseapp.com",
  projectId: "dhruvfirstapp",
  storageBucket: "dhruvfirstapp.appspot.com",
  messagingSenderId: "708063171404",
  appId: "1:708063171404:web:ad4aca4a7af6b8319775e9",
  measurementId: "G-MGG9ESCH12"
};

export const FIREBASE_APP = initializeApp(firebaseConfig);
export const FIREBASE_AUTH = initializeAuth(FIREBASE_APP, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});
export const FIREBASE_DB = getFirestore(FIREBASE_APP);