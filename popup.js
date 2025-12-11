/**
 * ChatGPT Prompt Buttons - Popup Script
 * Integrates with Firestore for user-specific prompt storage
 */

let currentUser = null;
let promptsUnsubscribe = null;

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
    // Initial Auth State Check
    // We rely on both storage (fast load) and Firebase Auth listener (truth)
    const result = await chrome.storage.local.get(['firebaseUser']);
    currentUser = result.firebaseUser || null;
    updateUI(currentUser);

    // If we have a stored user, start listening immediately for perceived speed
    if (currentUser) {
        subscribeToPrompts(currentUser.uid);
    }

    // Initialize Firebase Auth listener to ensure token validity and persistence
    if (window.auth) {
        window.auth.onAuthStateChanged((user) => {
            if (user) {
                // User is signed in.
                currentUser = {
                    email: user.email,
                    uid: user.uid,
                    displayName: user.displayName || user.email.split('@')[0]
                };

                // Update storage to keep it fresh
                chrome.storage.local.set({ firebaseUser: currentUser });

                updateUI(currentUser);
                subscribeToPrompts(currentUser.uid);

                // Show guide if a new session for this user
                checkAndShowGuide(currentUser);
            } else {
                // User is signed out.
                currentUser = null;
                chrome.storage.local.remove(['firebaseUser']); // Clear storage
                updateUI(null);

                if (promptsUnsubscribe) {
                    promptsUnsubscribe();
                    promptsUnsubscribe = null;
                }
                renderPrompts([]);
                chrome.storage.local.remove(['customPrompts']);
            }
        });
    }

    // Auth Listeners
    document.getElementById('loginBtn').addEventListener('click', () => {
        chrome.tabs.create({ url: chrome.runtime.getURL('login.html') });
    });

    document.getElementById('signupBtn').addEventListener('click', () => {
        chrome.tabs.create({ url: chrome.runtime.getURL('signup.html') });
    });

    document.getElementById('logoutBtn').addEventListener('click', handleLogout);

    // Form Listener
    document.getElementById('addPromptForm').addEventListener('submit', handleAddPrompt);

    // Guide Close Listener
    const closeGuideBtn = document.getElementById('closeGuideBtn');
    if (closeGuideBtn) {
        closeGuideBtn.addEventListener('click', () => {
            const overlay = document.getElementById('guideOverlay');
            if (overlay) {
                overlay.classList.remove('active');
                setTimeout(() => {
                    overlay.classList.add('hidden');
                }, 300); // Wait for transition
            }
        });
    }
});

// Listen for storage changes (Login/Logout from other tabs)
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes.firebaseUser) {
        const newUser = changes.firebaseUser.newValue;
        // Only update if different to avoid loops with the auth listener
        if (JSON.stringify(newUser) !== JSON.stringify(currentUser)) {
            currentUser = newUser || null;
            updateUI(currentUser);

            if (currentUser) {
                subscribeToPrompts(currentUser.uid);
            } else {
                if (promptsUnsubscribe) {
                    promptsUnsubscribe();
                    promptsUnsubscribe = null;
                }
                renderPrompts([]);
            }
        }
    }
});

function updateUI(user) {
    const authSection = document.getElementById('authSection');
    const userSection = document.getElementById('userSection');
    const addPromptSection = document.getElementById('addPromptSection');
    const promptsListSection = document.getElementById('promptsListSection');
    const userEmail = document.getElementById('userEmail');

    if (user) {
        authSection.classList.add('hidden');
        userSection.classList.remove('hidden');
        addPromptSection.classList.remove('hidden');
        promptsListSection.classList.remove('hidden');
        userEmail.textContent = user.displayName || user.email;
    } else {
        authSection.classList.remove('hidden');
        userSection.classList.add('hidden');
        addPromptSection.classList.add('hidden');
        promptsListSection.classList.add('hidden');
    }
}

async function handleLogout() {
    // 1. Clear Local Storage
    await chrome.storage.local.remove(['firebaseUser', 'customPrompts']);
    // 2. Sign out
    if (window.auth) window.auth.signOut();
}

// ... Firestore logic ...

function subscribeToPrompts(uid) {
    if (!window.db) return;
    if (promptsUnsubscribe) promptsUnsubscribe();

    const promptsRef = db.collection('users').doc(uid).collection('prompts').orderBy('createdAt', 'desc');

    promptsUnsubscribe = promptsRef.onSnapshot((snapshot) => {
        const prompts = [];
        snapshot.forEach(doc => prompts.push({ id: doc.id, ...doc.data() }));
        chrome.storage.local.set({ customPrompts: prompts });
        renderPrompts(prompts);
    }, (error) => {
        console.error(error);
        const list = document.getElementById('customPromptsList');
        if (list) list.innerHTML = `<div style="padding:12px; color:red; font-size:13px; text-align:center;">Error loading prompts.</div>`;
    });
}

// ... Handlers ...

/**
 * Checks if the user is seeing the popup for the first time in this session
 * @param {Object} user - The current user object
 */
function checkAndShowGuide(user) {
    if (!user) return;

    chrome.storage.local.get(['lastSeenForUid'], (result) => {
        // Show if last seen UID is different from current UID (meaning new login session)
        if (result.lastSeenForUid !== user.uid) {
            showGuideModal();
            // Update immediately so it doesn't show again until next different login
            chrome.storage.local.set({ lastSeenForUid: user.uid });
        }
    });
}

function showGuideModal() {
    const overlay = document.getElementById('guideOverlay');
    if (overlay) {
        overlay.classList.remove('hidden');
        // Small timeout to allow CSS transition to trigger after removing hidden
        requestAnimationFrame(() => {
            overlay.classList.add('active');
        });
    }
}

let editingId = null; // State for edit mode

async function handleAddPrompt(e) {
    e.preventDefault();

    if (!currentUser) {
        showMessage('Please sign in to create buttons', 'error');
        return;
    }

    const nameInput = document.getElementById('promptName');
    const templateInput = document.getElementById('promptTemplate');
    const submitBtn = document.querySelector('#addPromptForm button[type="submit"]');

    const name = nameInput.value.trim();
    const template = templateInput.value.trim();

    if (!name || !template) {
        showMessage('Please fill in all fields', 'error');
        return;
    }

    submitBtn.disabled = true;

    try {
        if (editingId) {
            // Update existing
            await db.collection('users').doc(currentUser.uid).collection('prompts').doc(editingId).update({
                name,
                template,
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            showMessage('Button updated successfully!');

            // Reset edit mode
            editingId = null;
            submitBtn.textContent = 'Create Button';
            const title = document.querySelector('#addPromptSection .section-title');
            if (title) {
                title.innerHTML = `
                  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                  </svg>
                  Create Prompt Button`;
            }
        } else {
            // Create new
            await db.collection('users').doc(currentUser.uid).collection('prompts').add({
                name,
                template,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                isPredefined: false
            });
            showMessage('Button created successfully!');
        }

        // Reset form
        nameInput.value = '';
        templateInput.value = '';
    } catch (error) {
        console.error('Error saving prompt:', error);
        showMessage(error.message, 'error');
    } finally {
        submitBtn.disabled = false;
    }
}

function handleEditPrompt(id, name, template) {
    editingId = id;

    // Populate form
    const nameInput = document.getElementById('promptName');
    const templateInput = document.getElementById('promptTemplate');
    const submitBtn = document.querySelector('#addPromptForm button[type="submit"]');

    nameInput.value = name;
    templateInput.value = template;

    // UI Feedback for Edit Mode
    submitBtn.textContent = 'Update Button';
    const title = document.querySelector('#addPromptSection .section-title');
    if (title) {
        title.innerHTML = `
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
          Edit Prompt: ${escapeHtml(name)}`;
    }

    // Scroll to form
    document.getElementById('addPromptSection').scrollIntoView({ behavior: 'smooth' });
    nameInput.focus();

    showMessage('Editing mode enabled', 'success');
}

async function handleDeletePrompt(id) {
    if (!currentUser) return;

    if (confirm('Are you sure you want to delete this button?')) {
        try {
            await db.collection('users').doc(currentUser.uid).collection('prompts').doc(id).delete();
            showMessage('Button deleted');

            // If we were editing this one, cancel edit mode
            if (editingId === id) {
                editingId = null;
                document.getElementById('addPromptForm').reset();
                document.querySelector('#addPromptForm button[type="submit"]').textContent = 'Create Button';
                const title = document.querySelector('#addPromptSection .section-title');
                if (title) {
                    title.innerHTML = `
                      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                      </svg>
                      Create Prompt Button`;
                }
            }
        } catch (error) {
            console.error('Error deleting prompt:', error);
            showMessage('Failed to delete button', 'error');
        }
    }
}

function renderPrompts(prompts) {
    const container = document.getElementById('customPromptsList');
    if (!container) return; // Guard

    if (prompts.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:20px; color:#94A3B8; font-size:13px;">No custom buttons yet.</div>';
        return;
    }

    container.innerHTML = prompts.map(prompt => `
        <div class="prompt-item ${editingId === prompt.id ? 'edit-mode' : ''}" id="prompt-${prompt.id}">
            <div class="prompt-content">
                <div class="prompt-name">${escapeHtml(prompt.name)}</div>
                <div class="prompt-template">${escapeHtml(prompt.template)}</div>
            </div>
            <div class="prompt-actions">
                <button class="action-btn btn-edit" title="Edit">
                    <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                </button>
                <button class="action-btn btn-delete" title="Delete">
                    <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                </button>
            </div>
        </div>
    `).join('');

    // Event Delegation
    container.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = e.target.closest('.prompt-item').id.replace('prompt-', '');
            handleDeletePrompt(id);
        });
    });

    container.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const item = e.target.closest('.prompt-item');
            const id = item.id.replace('prompt-', '');
            const name = item.querySelector('.prompt-name').textContent;
            const template = item.querySelector('.prompt-template').textContent;
            handleEditPrompt(id, name, template);
        });
    });

    // Add click to expand
    container.querySelectorAll('.prompt-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (!e.target.closest('.prompt-actions')) {
                // Toggle expansion - simplistic approach for now (showing full template)
                const template = item.querySelector('.prompt-template');
                if (template.style.webkitLineClamp) {
                    template.style.webkitLineClamp = 'unset';
                } else {
                    template.style.webkitLineClamp = '2';
                }
            }
        });
    });
}

// Helper functions (no longer exposed to window)

function showMessage(msg, type = 'success') {
    const el = document.getElementById('successMessage');
    el.innerHTML = `<div class="success-banner" style="background:${type === 'error' ? '#FEF2F2' : '#DCFCE7'};color:${type === 'error' ? '#B91C1C' : '#166534'};border-color:${type === 'error' ? '#FCA5A5' : '#86EFAC'}">${msg}</div>`;
    setTimeout(() => el.innerHTML = '', 3000);
}

function escapeHtml(text) {
    if (!text) return '';
    return text.toString()
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
