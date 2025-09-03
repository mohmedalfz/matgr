// firebase.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBn4ME7e_8X9dsDn64PByTJXQWfkG-KeqM",
  authDomain: "mohmed-bd0e4.firebaseapp.com",
  databaseURL: "https://mohmed-bd0e4-default-rtdb.firebaseio.com",
  projectId: "mohmed-bd0e4",
  storageBucket: "mohmed-bd0e4.appspot.com",
  messagingSenderId: "282528036646",
  appId: "1:282528036646:web:dfa2244b1cb93d5bd173e7",
  measurementId: "G-E1YCF87MYR"
};

export const app = initializeApp(firebaseConfig);
export const database = getDatabase(app);
