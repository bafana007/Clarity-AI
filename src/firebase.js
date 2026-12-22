import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyDrYjZUI8591tL1IrUtAExuUGYQLPn5iPs",
  authDomain: "clarityai-1231b.firebaseapp.com",
  projectId: "clarityai-1231b",
  storageBucket: "clarityai-1231b.firebasestorage.app",
  messagingSenderId: "642335979073",
  appId: "1:642335979073:web:c7ede5fac3e173e30078c0",
  measurementId: "G-YF71NPB39X"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
