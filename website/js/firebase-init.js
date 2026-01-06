// Replace with your actual Firebase Config
const firebaseConfig = {
    apiKey: "AIzaSyBKUJlOequECZIndCTz6h_lzCJsPTFvWBQ",
    authDomain: "prompthub-edcaa.firebaseapp.com",
    projectId: "prompthub-edcaa",
    storageBucket: "prompthub-edcaa.firebasestorage.app",
    messagingSenderId: "313350945124",
    appId: "1:313350945124:web:03f21ec1ff30c33ae6e271"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
