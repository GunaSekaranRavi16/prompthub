/**
 * ChatGPT Prompt Buttons - Content Script
 * Injects toolbar UI into ChatGPT interface
 */

let toolbar = null;
let isCollapsed = false;
let prompts = [];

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

    const currentText = inputField.value || '';
    const formattedPrompt = prompt.template.replace('{TEXT}', currentText);

    console.log('📝 Setting text:', formattedPrompt.substring(0, 50) + '...');

    try {
        // Focus first
        inputField.focus();
        inputField.click();

        // Select all existing text
        inputField.select();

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

init();
