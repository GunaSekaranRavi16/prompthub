const loginForm = document.getElementById('loginForm');
const loginBtn = document.getElementById('loginBtn');
const errorMessage = document.getElementById('errorMessage');
const successMessage = document.getElementById('successMessage');
const signupLink = document.getElementById('signupLink');

// Setup navigation
signupLink.href = chrome.runtime.getURL('signup.html');

// Check if already logged in (via chrome storage)
chrome.storage.local.get(['firebaseUser'], (result) => {
    if (result.firebaseUser) {
        window.location.href = chrome.runtime.getURL('popup.html');
    }
});

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    loginBtn.disabled = true;
    loginBtn.textContent = 'Signing in...';
    hideMessages();

    try {
        // Set persistence to LOCAL (crucial for extensions)
        await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);

        // Sign in with Firebase Auth (Compat)
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        const user = userCredential.user;

        // Save user to storage
        await chrome.storage.local.set({
            firebaseUser: {
                email: user.email,
                uid: user.uid,
                displayName: user.displayName || user.email.split('@')[0]
            }
        });

        showSuccess('Login successful! Redirecting to ChatGPT...');
        // Redirect to ChatGPT
        chrome.tabs.update({ url: 'https://chat.openai.com/' });

    } catch (error) {
        console.error('Login error:', error);
        showError(getErrorMessage(error.code));
        loginBtn.disabled = false;
        loginBtn.textContent = 'Sign In';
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
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
            return 'Invalid email or password';
        case 'auth/too-many-requests':
            return 'Too many attempts. Try again later.';
        default:
            return 'An error occurred (' + code + ')';
    }
}
