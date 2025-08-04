import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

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
export const FIREBASE_AUTH = getAuth(FIREBASE_APP);
export const FIREBASE_DB = getFirestore(FIREBASE_APP);
