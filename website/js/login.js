/**
 * Website Login Handler
 * AUTHENTICATES with Firebase and FETCHES real prompts.
 */

// Reusable Fetch & Redirect Logic
async function syncAndRedirect(user, extId) {
    const btn = document.getElementById('submitBtn');
    if (btn) {
        btn.textContent = 'Syncing data...';
        btn.disabled = true;
    }

    try {
        const token = await user.getIdToken();
        const urlParams = new URLSearchParams(window.location.search);
        const incomingData = urlParams.get('data');

        // DEBUG: Check if data arrived
        if (incomingData) {
            console.log(`DEBUG: Received data payload of ${incomingData.length} characters.`);
        } else {
            console.log('DEBUG: No data received from extension (Login only mode).');
        }

        // 1. Upload Local Prompts (if any)
        if (incomingData) {
            try {
                const payload = JSON.parse(decodeURIComponent(incomingData));

                // Handle both new Object structure {active, deleted} and legacy Array [prompts]
                let activePrompts = [];
                let deletedIds = [];

                if (Array.isArray(payload)) {
                    activePrompts = payload; // Legacy
                } else {
                    activePrompts = payload.active || [];
                    deletedIds = payload.deleted || [];
                }

                console.log(`Syncing: ${activePrompts.length} active, ${deletedIds.length} deleted.`);

                const batch = db.batch();
                const promptsRef = db.collection('users').doc(user.uid).collection('prompts');

                // Update Active
                activePrompts.forEach(prompt => {
                    const docRef = promptsRef.doc(prompt.id);
                    batch.set(docRef, {
                        name: prompt.name,
                        template: prompt.template,
                        updatedAt: prompt.updatedAt || Date.now()
                    }, { merge: true });
                });

                // Process Deletions
                deletedIds.forEach(id => {
                    const docRef = promptsRef.doc(id);
                    batch.delete(docRef);
                });

                await batch.commit();
                console.log('Upload complete.');
                console.log('DEBUG: Upload to Firestore SUCCESSFUL!');
            } catch (e) {
                console.error('Upload failed:', e);
                alert('DEBUG: Upload FAILED: ' + e.message); // Show the actual error
                // Continue anyway to at least fetch
            }
        }

        // 2. Fetch All Prompts (Merged)
        console.log('Fetching for UID:', user.uid);
        const snapshot = await db.collection('users').doc(user.uid).collection('prompts').get();

        // DEBUG: Alert is annoying now, let's remove it or make it console only
        console.log(`DEBUG: Found ${snapshot.size} prompts.`);

        const cloudPrompts = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            cloudPrompts.push({
                id: doc.id,
                name: data.name || 'Untitled',
                template: data.template || '',
                isCloud: true,
                updatedAt: data.updatedAt || Date.now()
            });
        });

        // Redirect
        const promptsJson = JSON.stringify(cloudPrompts);

        // --- NEW: External Messaging Flow ---
        const source = urlParams.get('source');
        if (source === 'extension' && chrome && chrome.runtime) {
            console.log('Detected source=extension. Sending message...');

            // Send to extension (Requires externally_connectable in manifest)
            chrome.runtime.sendMessage(extId, {
                type: 'AUTH_SUCCESS',
                token: token,
                uid: user.uid,
                email: user.email,
                prompts: cloudPrompts
            }, (response) => {
                console.log('Extension Response:', response);
                if (chrome.runtime.lastError) {
                    console.warn('Extension connection error:', chrome.runtime.lastError);
                    alert('Could not connect to extension. Please ensure it is installed.');
                } else {
                    // UI Feedback
                    document.body.innerHTML = `
                        <div style="font-family: sans-serif; text-align: center; margin-top: 50px; color: #10B981;">
                            <h1>✅ Login Successful</h1>
                            <p>You can close this tab and open the extension.</p>
                        </div>
                   `;
                }
            });

        } else {
            // --- Legacy Redirect Flow ---
            const encodedPrompts = encodeURIComponent(promptsJson);
            const redirectUrl = `chrome-extension://${extId}/callback.html?token=${encodeURIComponent(token)}&email=${encodeURIComponent(user.email)}&uid=${encodeURIComponent(user.uid)}#prompts=${encodedPrompts}`;
            window.location.href = redirectUrl;
        }

    } catch (error) {
        console.error('Sync Error:', error);
        alert('Sync Error: ' + error.message);
        if (btn) {
            btn.textContent = 'Sign In';
            btn.disabled = false;
        }
    }
}

// Force sign-out on load to ensure manual credential entry
auth.signOut().then(() => {
    console.log('Previous session cleared.');
});

// Check Auth State on Load
auth.onAuthStateChanged(async (user) => {
    const urlParams = new URLSearchParams(window.location.search);
    const extId = urlParams.get('ext');

    if (user && extId) {
        // Already logged in? Sync immediately.
        console.log('User already logged in. Syncing...');
        await syncAndRedirect(user, extId);
    }
});


// --- Page Context Logic ---
const isSignUpPage = window.location.pathname.includes('signup');

// Maintain Query Params on Navigation Link
const switchAuthLink = document.getElementById('switchAuthLink');
if (switchAuthLink) {
    const params = window.location.search; // e.g. "?ext=abc..."
    // Append params to the existing href
    const currentHref = switchAuthLink.getAttribute('href');
    if (params) {
        switchAuthLink.href = currentHref + params;
    }
}

// Form Submission
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    // Check for Name field only if on signup page
    let name = '';
    if (isSignUpPage) {
        const nameInput = document.getElementById('name');
        if (nameInput) name = nameInput.value;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const extId = urlParams.get('ext');

    if (!extId) {
        alert('Error: Missing Extension ID. Please stick to the extension flow.');
        return;
    }

    // Clear previous errors
    const existingError = document.getElementById('loginForm').querySelector('p');
    if (existingError) existingError.remove();

    try {
        if (isSignUpPage) {
            // Sign Up Flow
            if (!name) throw new Error('Full Name is required.');

            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;

            // 1. Update Auth Profile
            await user.updateProfile({
                displayName: name
            });

            // 2. Create User Doc in Firestore
            await db.collection('users').doc(user.uid).set({
                displayName: name,
                email: email,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            console.log('User profile created in DB');

        } else {
            // Sign In Flow
            await auth.signInWithEmailAndPassword(email, password);
        }
        // onAuthStateChanged will handle the rest (sync & redirect)

    } catch (error) {
        const errorMsg = document.createElement('p');
        errorMsg.style.color = 'red';
        errorMsg.textContent = error.message;
        document.getElementById('loginForm').appendChild(errorMsg);
    }
});
