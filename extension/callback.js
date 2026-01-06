/**
 * PromptHub Authentication Callback
 * Handles redirect from website with Token AND Prompts (in hash).
 */

document.addEventListener('DOMContentLoaded', async () => {
    try {
        // 1. Get Token & Email from Query Params
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');
        const email = urlParams.get('email');
        const uid = urlParams.get('uid');

        if (!token) {
            throw new Error('No token received');
        }

        // 2. Get Prompts from Hash
        let cloudPrompts = [];
        if (window.location.hash) {
            const hash = window.location.hash.substring(1); // Remove #
            const params = new URLSearchParams(hash);
            const promptsStr = params.get('prompts');
            if (promptsStr) {
                cloudPrompts = JSON.parse(decodeURIComponent(promptsStr));
            }
        }

        // 3. Merge with Local Prompts
        const { customPrompts } = await chrome.storage.local.get(['customPrompts']);
        const localPrompts = (customPrompts || []).filter(p => !p.isCloud); // Keep only local ones to avoid dupes
        const mergedPrompts = [...cloudPrompts, ...localPrompts];

        // 4. Save Everything
        await chrome.storage.local.set({
            authToken: token,
            userEmail: email || 'User',
            userId: uid || null, // Store UID
            customPrompts: mergedPrompts,
            lastSync: Date.now()
        });

        // 5. Success UI
        document.querySelector('h2').textContent = 'Success!';
        document.querySelector('p').textContent = `Synced ${cloudPrompts.length} cloud buttons. Closing...`;

        setTimeout(() => {
            window.close();
        }, 1500);

    } catch (err) {
        console.error('Auth Error:', err);
        document.querySelector('h2').textContent = 'Authentication Failed';
        document.querySelector('p').textContent = err.message;
        document.querySelector('.loader').style.display = 'none';
    }
});
