// src/firebase.js
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAz15z8s4W2cUrqzqkn326lr0ICKSa1DxA",
  authDomain: "runbound-3b9bb.firebaseapp.com",
  projectId: "runbound-3b9bb",
  storageBucket: "runbound-3b9bb.firebasestorage.app",
  messagingSenderId: "930948913391",
  appId: "1:930948913391:web:1c062ba88748ebe308e31a",
  measurementId: "G-50G4ZKXMVE"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
