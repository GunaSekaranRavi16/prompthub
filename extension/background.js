/**
 * ChatGPT Prompt Buttons - Service Worker
 * Handles extension initialization and message passing
 */

// Predefined prompts that come with the extension
const PREDEFINED_PROMPTS = [
  {
    id: 'spell-check',
    name: '✓ Spell Check',
    template: 'Fix grammar and spelling without changing tone: {TEXT}',
    isPredefined: true
  },
  // {
  //   id: 'grammar-fix',
  //   name: 'Grammar Fix',
  //   template: 'Improve grammar while maintaining the original meaning: {TEXT}',
  //   isPredefined: true
  // },
  {
    id: 'shorten',
    name: 'Shorten',
    template: 'Make this more concise: {TEXT}',
    isPredefined: true
  },
  // {
  //   id: 'expand',
  //   name: 'Expand',
  //   template: 'Expand on this with more detail: {TEXT}',
  //   isPredefined: true
  // }
];

/**
 * Initialize storage with predefined prompts on installation
 */
chrome.runtime.onInstalled.addListener(async () => {
  // Check if storage is already initialized
  const result = await chrome.storage.local.get(['customPrompts', 'isInitialized']);

  if (!result.isInitialized) {
    // First time installation - set up predefined prompts
    await chrome.storage.local.set({
      customPrompts: [],
      isInitialized: true
    });
  }
});

/**
 * Handle messages from content script or popup
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getPredefinedPrompts') {
    sendResponse({ prompts: PREDEFINED_PROMPTS });
  }
  return true; // Keep message channel open for async response
});

/**
 * Handle External Auth Messages (from Website)
 */
chrome.runtime.onMessageExternal.addListener(async (request, sender, sendResponse) => {
  console.log('Received external message:', request.type);

  if (request.type === 'AUTH_SUCCESS') {
    const { token, uid, email, prompts } = request;

    if (token && uid) {
      // 1. Store Auth Data
      await chrome.storage.local.set({
        authToken: token,
        userId: uid,
        userEmail: email || '',
        lastSync: Date.now()
      });

      // 2. Store Prompts (if sent)
      if (prompts && Array.isArray(prompts)) {
        await chrome.storage.local.set({ customPrompts: prompts });
      }

      console.log('✅ Auth success handled in background. Storage updated.');
      sendResponse({ success: true });
    } else {
      sendResponse({ success: false, error: 'Missing token or uid' });
    }
  }
});

/**
 * Get all prompts (predefined + custom)
 */
async function getAllPrompts() {
  const result = await chrome.storage.local.get(['customPrompts']);
  const customPrompts = result.customPrompts || [];
  return [...PREDEFINED_PROMPTS, ...customPrompts];
}
