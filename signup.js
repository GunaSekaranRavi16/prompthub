const signupForm = document.getElementById('signupForm');
const signupBtn = document.getElementById('signupBtn');
const errorMessage = document.getElementById('errorMessage');
const successMessage = document.getElementById('successMessage');
const loginLink = document.getElementById('loginLink');

// Setup navigation
loginLink.href = chrome.runtime.getURL('login.html');

// Check auth state
chrome.storage.local.get(['firebaseUser'], (result) => {
    if (result.firebaseUser) {
        window.location.href = chrome.runtime.getURL('popup.html');
    }
});

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (password !== confirmPassword) {
        showError('Passwords do not match');
        return;
    }

    signupBtn.disabled = true;
    signupBtn.textContent = 'Creating account...';
    hideMessages();

    try {
        // Set persistence to LOCAL (crucial for extensions)
        await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);

        // Sign up with Firebase Auth
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;

        // Create user document in Firestore (Users Collection)
        await db.collection('users').doc(user.uid).set({
            email: email,
            displayName: name,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        // Save to chrome storage
        await chrome.storage.local.set({
            firebaseUser: {
                email: user.email,
                uid: user.uid,
                displayName: name
            }
        });

        showSuccess('Account created successfully! Redirecting to ChatGPT...');
        // Redirect to ChatGPT
        chrome.tabs.update({ url: 'https://chat.openai.com/' });

    } catch (error) {
        console.error('Signup error:', error);
        showError(getErrorMessage(error.code));
        signupBtn.disabled = false;
        signupBtn.textContent = 'Create Account';
    }
});

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    successMessage.classList.remove('show');
}

function showSuccess(message) {
    successMessage.textContent = message;
    successMessage.classList.add('show');
    errorMessage.classList.remove('show');
}

function hideMessages() {
    errorMessage.classList.remove('show');
    successMessage.classList.remove('show');
}

function getErrorMessage(code) {
    switch (code) {
        case 'auth/email-already-in-use':
            return 'Email already in use';
        case 'auth/invalid-email':
            return 'Invalid email address';
        case 'auth/weak-password':
            return 'Password is too weak';
        default:
            return 'An error occurred (' + code + ')';
    }
}
