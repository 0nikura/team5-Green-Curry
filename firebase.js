import { initializeApp } from
  "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

import { getFirestore } from
  "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

import { getAuth } from
  "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyA81s_C4CUlgfepl54HweN8at3YFWzzO2c",
  authDomain: "team5-green-curry.firebaseapp.com",
  databaseURL: "https://team5-green-curry-default-rtdb.firebaseio.com",
  projectId: "team5-green-curry",
  storageBucket: "team5-green-curry.firebasestorage.app",
  messagingSenderId: "298973319644",
  appId: "1:298973319644:web:1fb36346862e173ef5ff19",
  measurementId: "G-VY4FZRDC0T"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
