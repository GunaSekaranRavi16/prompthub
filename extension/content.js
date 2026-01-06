/**
 * ChatGPT Prompt Buttons - Content Script
 * Injects toolbar UI into ChatGPT interface
 */

let toolbar = null;
let isCollapsed = false;
let prompts = [];
// State for smart replacement
let originalText = '';
let lastAppliedOutcome = null;

async function init() {
    await loadPrompts();
    waitForChatGPTInput();

    chrome.storage.onChanged.addListener((changes, namespace) => {
        if (namespace !== 'local') return;

        // If user logs out (firebaseUser removed or changed to null), clear prompts immediately
        if (changes.firebaseUser && !changes.firebaseUser.newValue) {
            prompts = [...prompts.filter(p => p.isPredefined)]; // Keep only predefined
            if (toolbar) refreshToolbar();
            return;
        }

        if (changes.customPrompts) {
            loadPrompts().then(() => {
                if (toolbar) refreshToolbar();
            });
        }
    });
}

async function loadPrompts() {
    return new Promise((resolve) => {
        chrome.runtime.sendMessage({ action: 'getPredefinedPrompts' }, async (response) => {
            const predefinedPrompts = response.prompts;
            const result = await chrome.storage.local.get(['customPrompts']);
            const customPrompts = result.customPrompts || [];
            prompts = [...predefinedPrompts, ...customPrompts];
            resolve();
        });
    });
}

function waitForChatGPTInput() {
    const checkAndInject = () => {
        const inputField = findChatGPTInput();
        const toolbarInDom = document.getElementById('chatgpt-prompt-toolbar');

        if (inputField) {
            if (toolbar && !toolbarInDom) {
                toolbar = null;
            }

            if (!toolbar && !toolbarInDom) {
                injectToolbar(inputField);
                watchToolbarRemoval();
                return true;
            } else if (toolbarInDom && !toolbar) {
                toolbar = toolbarInDom;
                return true;
            }
        }
        return false;
    };

    checkAndInject();
    const observer = new MutationObserver(() => checkAndInject());
    observer.observe(document.body, { childList: true, subtree: true });

    let attempts = 0;
    const retryInterval = setInterval(() => {
        attempts++;
        if (checkAndInject() || attempts >= 15) {
            clearInterval(retryInterval);
        }
    }, 2000);
}

function watchToolbarRemoval() {
    if (window.toolbarWatcher) clearInterval(window.toolbarWatcher);

    window.toolbarWatcher = setInterval(() => {
        const toolbarInDom = document.getElementById('chatgpt-prompt-toolbar');
        if (toolbar && !toolbarInDom) {
            toolbar = null;
            const inputField = findChatGPTInput();
            if (inputField) injectToolbar(inputField);
        }
    }, 1000);
}

function findChatGPTInput() {
    const selectors = [
        'textarea[data-id]',
        'textarea[placeholder*="Message"]',
        'textarea#prompt-textarea',
        'form textarea',
        'textarea'
    ];

    for (const selector of selectors) {
        const input = document.querySelector(selector);
        if (input) return input;
    }

    const allTextareas = document.querySelectorAll('textarea');
    return allTextareas.length > 0 ? allTextareas[0] : null;
}

function injectToolbar(inputField) {
    if (document.getElementById('chatgpt-prompt-toolbar')) return;

    toolbar = document.createElement('div');
    toolbar.id = 'chatgpt-prompt-toolbar';
    toolbar.className = 'chatgpt-prompt-toolbar';

    const toolbarContent = document.createElement('div');
    toolbarContent.className = 'toolbar-content';

    const collapseBtn = document.createElement('button');
    collapseBtn.className = 'toolbar-collapse-btn';
    collapseBtn.innerHTML = '▼';
    collapseBtn.title = 'Collapse toolbar';
    collapseBtn.type = 'button';
    collapseBtn.addEventListener('click', toggleToolbar);

    const buttonsContainer = document.createElement('div');
    buttonsContainer.className = 'toolbar-buttons';

    prompts.forEach(prompt => {
        buttonsContainer.appendChild(createPromptButton(prompt));
    });

    toolbarContent.appendChild(collapseBtn);
    toolbarContent.appendChild(buttonsContainer);
    toolbar.appendChild(toolbarContent);

    let targetContainer = inputField.closest('form') || inputField.parentElement;
    if (targetContainer && targetContainer.parentElement) {
        targetContainer.parentElement.insertBefore(toolbar, targetContainer.nextSibling);
    }
}

function createPromptButton(prompt) {
    const btn = document.createElement('button');
    btn.className = 'prompt-btn';
    btn.textContent = prompt.name;
    btn.title = prompt.template;
    btn.dataset.promptId = prompt.id;
    btn.type = 'button';

    // Use inline onclick handler - more reliable than addEventListener
    btn.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        applyPrompt(prompt);
        return false;
    };

    return btn;
}

function applyPrompt(prompt) {
    const inputField = findChatGPTInput();

    if (!inputField) {
        console.error('❌ Input field not found');
        return;
    }

    console.log('✅ Input field found:', inputField);

    console.log('✅ Input field found:', inputField);

    const currentText = inputField.value || '';

    // Smart Replacement: Use original text if users haven't edited the result
    let baseText = currentText;
    if (lastAppliedOutcome !== null && currentText === lastAppliedOutcome) {
        baseText = originalText;
        console.log('🔄 Reverting to original text:', baseText);
    } else {
        originalText = currentText;
        console.log('📝 Capturing new original text:', originalText);
    }

    const formattedPrompt = prompt.template.replace('{TEXT}', baseText);
    lastAppliedOutcome = formattedPrompt; // Update state

    console.log('📝 Setting text:', formattedPrompt.substring(0, 50) + '...');

    try {
        // Focus first
        inputField.focus();
        inputField.click();

        // Select all existing text using range to ensure full selection
        inputField.setSelectionRange(0, inputField.value.length);

        // Use execCommand to insert text (this works with React)
        const success = document.execCommand('insertText', false, formattedPrompt);

        console.log('✅ execCommand result:', success);

        // Fallback: Direct value manipulation if execCommand doesn't work
        if (!success || inputField.value !== formattedPrompt) {
            console.log('⚠️ Using fallback method');

            const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
                window.HTMLTextAreaElement.prototype,
                'value'
            ).set;
            nativeInputValueSetter.call(inputField, formattedPrompt);

            // Trigger React events
            inputField.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
            inputField.dispatchEvent(new Event('change', { bubbles: true }));
        }

        // Position cursor at the end
        setTimeout(() => {
            inputField.focus();
            inputField.setSelectionRange(formattedPrompt.length, formattedPrompt.length);
            inputField.scrollTop = inputField.scrollHeight;
        }, 100);

        console.log('✅ Prompt applied successfully - Final value length:', inputField.value.length);

        // Visual feedback
        if (toolbar) {
            const btn = toolbar.querySelector(`[data-prompt-id="${prompt.id}"]`);
            if (btn) {
                btn.classList.add('active');
                setTimeout(() => btn.classList.remove('active'), 300);
            }
        }
    } catch (error) {
        console.error('❌ Error applying prompt:', error);
    }
}

function toggleToolbar() {
    isCollapsed = !isCollapsed;
    toolbar.classList.toggle('collapsed', isCollapsed);
    const collapseBtn = toolbar.querySelector('.toolbar-collapse-btn');
    collapseBtn.innerHTML = isCollapsed ? '▲' : '▼';
}

function refreshToolbar() {
    const buttonsContainer = toolbar.querySelector('.toolbar-buttons');
    if (!buttonsContainer) return;

    buttonsContainer.innerHTML = '';
    prompts.forEach(prompt => {
        buttonsContainer.appendChild(createPromptButton(prompt));
    });
}

initUserGuide();

function initUserGuide() {
    chrome.storage.local.get(['showUserGuide'], (result) => {
        // Default to true if undefined
        if (result.showUserGuide !== false) {
            injectUserGuide();
        }
    });
}

function injectUserGuide() {
    if (document.getElementById('ph-guide-overlay')) return;

    // Inject CSS
    const style = document.createElement('style');
    style.textContent = `
        .ph-guide-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.7);
            backdrop-filter: blur(4px);
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'Inter', sans-serif;
            opacity: 0;
            animation: ph-fadeIn 0.3s forwards;
        }

        .ph-guide-modal {
            background: #1e1e1e;
            border: 1px solid #333;
            border-radius: 16px;
            padding: 30px;
            width: 90%;
            max-width: 500px;
            color: white;
            box-shadow: 0 20px 50px rgba(0,0,0,0.5);
            position: relative;
            transform: translateY(20px);
            animation: ph-slideUp 0.3s forwards 0.1s;
        }

        .ph-guide-title {
            font-size: 24px;
            font-weight: 700;
            margin-bottom: 20px;
            background: linear-gradient(90deg, #3b82f6, #8b5cf6);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }

        .ph-guide-content {
            font-size: 15px;
            line-height: 1.6;
            color: #d1d5db;
            margin-bottom: 25px;
        }

        .ph-guide-step {
            display: flex;
            gap: 12px;
            margin-bottom: 12px;
        }

        .ph-guide-icon {
            color: #3b82f6;
            font-size: 18px;
        }

        .ph-guide-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 10px;
            padding-top: 20px;
            border-top: 1px solid #333;
        }

        .ph-checkbox-wrapper {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 13px;
            color: #9ca3af;
            cursor: pointer;
        }

        .ph-btn-primary {
            background: #2563EB;
            color: white;
            border: none;
            padding: 10px 24px;
            border-radius: 8px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.2s;
        }

        .ph-btn-primary:hover {
            background: #1d4ed8;
        }

        @keyframes ph-fadeIn { to { opacity: 1; } }
        @keyframes ph-slideUp { to { transform: translateY(0); } }
    `;
    document.head.appendChild(style);

    // Create Modal
    const overlay = document.createElement('div');
    overlay.id = 'ph-guide-overlay';
    overlay.className = 'ph-guide-overlay';

    overlay.innerHTML = `
        <div class="ph-guide-modal">
            <div class="ph-guide-title">Welcome to PromptHub! 🚀</div>
            <div class="ph-guide-content">
                <div class="ph-guide-step">
                    <span class="ph-guide-icon">1️⃣</span>
                    <span><strong>Select text</strong> in your chat to use generic generic prompts.</span>
                </div>
                <div class="ph-guide-step">
                    <span class="ph-guide-icon">2️⃣</span>
                    <span>Click any <strong>Prompt Button</strong> below the input box to instantly insert text.</span>
                </div>
                <div class="ph-guide-step">
                    <span class="ph-guide-icon">3️⃣</span>
                    <span>Create your own custom buttons in the <strong>Extension Popup</strong>.</span>
                </div>
            </div>
            <div class="ph-guide-footer">
                <label class="ph-checkbox-wrapper">
                    <input type="checkbox" id="ph-dont-show"> Don't show again
                </label>
                <button id="ph-close-guide" class="ph-btn-primary">Got it!</button>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    // Event Listeners
    const closeBtn = overlay.querySelector('#ph-close-guide');
    const dontShowCheckbox = overlay.querySelector('#ph-dont-show');

    closeBtn.addEventListener('click', () => {
        if (dontShowCheckbox.checked) {
            chrome.storage.local.set({ showUserGuide: false });
        }
        overlay.remove();
    });
}

init();
