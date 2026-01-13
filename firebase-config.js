// firebase-config.js

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyA36tHz_Attu-z1YDBy-iadzqAOeAJP2Hc",
  authDomain: "ecommerce-backend-design-96755.firebaseapp.com",
  projectId: "ecommerce-backend-design-96755",
  storageBucket: "ecommerce-backend-design-96755.firebasestorage.app",
  messagingSenderId: "182457272034",
  appId: "1:182457272034:web:12bba7438c60bedc7880bb",
  measurementId: "G-8VBC0KD81Z"
};

// Initialize Firebase using the compatibility SDK (recommended for your current script setup)
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();