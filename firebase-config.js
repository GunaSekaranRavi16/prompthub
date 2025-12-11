const firebaseConfig = {
    apiKey: "AIzaSyBKUJlOequECZIndCTz6h_lzCJsPTFvWBQ",
    authDomain: "prompthub-edcaa.firebaseapp.com",
    projectId: "prompthub-edcaa",
    storageBucket: "prompthub-edcaa.firebasestorage.app",
    messagingSenderId: "313350945124",
    appId: "1:313350945124:web:03f21ec1ff30c33ae6e271",
    measurementId: "G-XFLTGP7D9Y"
};

// Initialize Firebase (compat style) if firebase global exists
if (typeof firebase !== 'undefined') {
    firebase.initializeApp(firebaseConfig);
    // Enable offline persistence
    firebase.firestore().enablePersistence()
        .catch((err) => {
            if (err.code == 'failed-precondition') {
                console.warn('Persistence failed: Multiple tabs open');
            } else if (err.code == 'unimplemented') {
                console.warn('Persistence failed: Browser not supported');
            }
        });

    // Make these available globally for other scripts
    window.db = firebase.firestore();
    window.auth = firebase.auth();
}
