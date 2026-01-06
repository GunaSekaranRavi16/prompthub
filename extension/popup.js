/**
 * ChatGPT Prompt Buttons - Popup Script
 * REFACTORED: Automatic Background Sync via Firestore REST API
 */

const FIREBASE_PROJECT_ID = 'prompthub-edcaa';
let authToken = null;
let currentUserId = null;
let currentUserEmail = null;

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
    // 1. Check Local Storage for Auth
    const { authToken: token, userId, userEmail, customPrompts } = await chrome.storage.local.get(['authToken', 'userId', 'userEmail', 'customPrompts']);

    authToken = token || null;
    currentUserId = userId || null;
    currentUserEmail = userEmail || null;

    console.log('DEBUG Auth:', { authToken: !!authToken, currentUserId, currentUserEmail });

    // 2. Render UI
    updateUI();

    // 3. Render Prompts (Always work from local storage first)
    renderPrompts(customPrompts || []);

    // --- Event Listeners ---

    // Login (Opens Website)
    document.getElementById('loginBtn').addEventListener('click', () => {
        const WEBSITE_URL = 'https://loginprompthub.netlify.app/extension-login.html';
        const extId = chrome.runtime.id;
        window.open(`${WEBSITE_URL}?ext=${extId}&source=extension`, '_blank');
    });

    // Signup (Opens Website)
    const signupBtn = document.getElementById('signupBtn');
    if (signupBtn) {
        signupBtn.addEventListener('click', () => {
            const WEBSITE_URL = 'https://loginprompthub.netlify.app/extension-signup.html';
            const extId = chrome.runtime.id;
            window.open(`${WEBSITE_URL}?ext=${extId}&source=extension`, '_blank');
        });
    }

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);

    // Add Prompt
    document.getElementById('addPromptForm').addEventListener('submit', handleAddPrompt);

    // Guide
    // Guide - Removed

});


function updateUI() {
    const authSection = document.getElementById('authSection');
    const userSection = document.getElementById('userSection');
    const addPromptSection = document.getElementById('addPromptSection');
    const promptsListSection = document.getElementById('promptsListSection');
    const userEmailEl = document.getElementById('userEmail');

    // Always show prompt creation/list (Offline First)
    addPromptSection.classList.remove('hidden');
    promptsListSection.classList.remove('hidden');

    if (authToken && currentUserId) {
        authSection.classList.add('hidden');
        userSection.classList.remove('hidden');
        userEmailEl.textContent = currentUserEmail || 'Logged In';
    } else {
        authSection.classList.remove('hidden');
        userSection.classList.add('hidden');
    }
}


async function handleLogout() {
    // 1. Remove Auth Data
    await chrome.storage.local.remove(['authToken', 'userId', 'userEmail', 'lastSync']);

    // 2. Remove Cloud Prompts (Keep only local ones)
    const { customPrompts } = await chrome.storage.local.get(['customPrompts']);
    const localOnlyPrompts = (customPrompts || []).filter(p => !p.isCloud);
    await chrome.storage.local.set({ customPrompts: localOnlyPrompts });

    // 3. Update State
    authToken = null;
    currentUserId = null;
    currentUserEmail = null;
    updateUI();
    renderPrompts(localOnlyPrompts);
    showMessage('Logged out. Account buttons removed.');
}

// --- Cloud Sync Logic (Background) ---

async function saveToCloud(prompt) {
    if (!authToken || !currentUserId) return;

    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${currentUserId}/prompts/${prompt.id}`;

    const body = {
        fields: {
            name: { stringValue: prompt.name },
            template: { stringValue: prompt.template },
            updatedAt: { integerValue: prompt.updatedAt.toString() }
        }
    };

    try {
        const response = await fetch(url + `?updateMask.fieldPaths=name&updateMask.fieldPaths=template&updateMask.fieldPaths=updatedAt`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            console.error('Cloud Save Failed:', await response.text());
        } else {
            console.log('Cloud Save Success:', prompt.id);
        }
    } catch (err) {
        console.error('Cloud Save Network Error:', err);
    }
}

async function deleteFromCloud(promptId) {
    if (!authToken || !currentUserId) return;

    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/users/${currentUserId}/prompts/${promptId}`;

    try {
        const response = await fetch(url, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (!response.ok) {
            console.error('Cloud Delete Failed:', await response.text());
        } else {
            console.log('Cloud Delete Success:', promptId);
        }
    } catch (err) {
        console.error('Cloud Delete Network Error:', err);
    }
}

// --- CRUD Operations ---

let editingId = null;

async function handleAddPrompt(e) {
    e.preventDefault();

    const nameInput = document.getElementById('promptName');
    const templateInput = document.getElementById('promptTemplate');
    const name = nameInput.value.trim();
    const template = templateInput.value.trim();

    if (!name || !template) {
        showMessage('Please fill in all fields', 'error');
        return;
    }

    // Get current prompts
    const { customPrompts } = await chrome.storage.local.get(['customPrompts']);
    let prompts = customPrompts || [];
    let savedPrompt = null;

    if (editingId) {
        // Edit
        const index = prompts.findIndex(p => p.id === editingId);
        if (index !== -1) {
            prompts[index] = {
                ...prompts[index],
                name,
                template,
                updatedAt: Date.now(),
                // If editing a local prompt while logged in, mark it as cloud now?
                // For simplicity, let's assume all prompts created/edited while logged in become cloud prompts
                isCloud: authToken ? true : prompts[index].isCloud
            };
            savedPrompt = prompts[index];
            showMessage('Button updated!');
        }
        editingId = null;
        document.querySelector('#addPromptForm button[type="submit"]').textContent = 'Create Button';
    } else {
        // Create
        const newPrompt = {
            id: generateId(),
            name,
            template,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            isPredefined: false,
            isCloud: !!authToken
        };
        prompts.unshift(newPrompt); // Add to top
        savedPrompt = newPrompt;
        showMessage('Button created!');
    }

    // Save Local
    await chrome.storage.local.set({ customPrompts: prompts });
    renderPrompts(prompts);

    // Sync to Cloud (Fire & Forget)
    if (savedPrompt) {
        saveToCloud(savedPrompt);
    }

    // Reset Form
    nameInput.value = '';
    templateInput.value = '';
}

async function handleDeletePrompt(id) {
    if (!confirm('Delete this button?')) return;

    const { customPrompts } = await chrome.storage.local.get(['customPrompts']);
    let prompts = customPrompts || [];

    // Find if it was a cloud prompt before deleting
    const promptToDelete = prompts.find(p => p.id === id);

    prompts = prompts.filter(p => p.id !== id);

    await chrome.storage.local.set({ customPrompts: prompts });
    renderPrompts(prompts);
    showMessage('Button deleted');

    // Sync Delete (Fire & Forget)
    if (promptToDelete && (promptToDelete.isCloud || authToken)) {
        deleteFromCloud(id);
    }
}

function handleEditPrompt(id, name, template) {
    editingId = id;
    document.getElementById('promptName').value = name;
    document.getElementById('promptTemplate').value = template;
    document.querySelector('#addPromptForm button[type="submit"]').textContent = 'Update Button';
    document.getElementById('addPromptSection').scrollIntoView({ behavior: 'smooth' });
    document.getElementById('promptName').focus();
}


// --- Rendering ---

function renderPrompts(prompts) {
    const container = document.getElementById('customPromptsList');
    if (!container) return;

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
                <button class="action-btn btn-edit">✏️</button>
                <button class="action-btn btn-delete">🗑️</button>
            </div>
        </div>
    `).join('');

    // Re-attach listeners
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
}


// --- Utils ---

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function showMessage(msg, type = 'success') {
    const el = document.getElementById('successMessage');
    const color = type === 'error' ? '#EF4444' : '#10B981';
    const bg = type === 'error' ? '#FEF2F2' : '#ECFDF5';
    el.innerHTML = `<div style="background:${bg}; color:${color}; padding:8px; border-radius:6px; font-size:13px; text-align:center; margin-bottom:12px;">${msg}</div>`;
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
