# ChatGPT Prompt Buttons Chrome Extension

A powerful Chrome extension that adds customizable prompt buttons to ChatGPT's interface, allowing you to quickly transform text with predefined and custom prompts.

![Extension Icons](icons/icon-128.png)

## ✨ Features

- **Predefined Prompts**: 4 ready-to-use prompts:
  - ✓ Spell Check
  - 📝 Grammar Fix
  - 📉 Shorten
  - 📈 Expand

- **Custom Prompts**: Create unlimited custom prompt buttons
- **Collapsible Toolbar**: Toggle the toolbar to save space
- **Dark/Light Theme**: Automatically adapts to ChatGPT's theme
- **Cloud Sync**: Your custom prompts sync across all your Chrome instances
- **Modern UI**: Beautiful gradient buttons with smooth animations

## 🚀 Installation

### Method 1: Load Unpacked (Development Mode)

1. **Open Chrome Extensions Page**
   - Navigate to `chrome://extensions/`
   - Or click the puzzle icon → "Manage Extensions"

2. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top-right corner

3. **Load the Extension**
   - Click "Load unpacked"
   - Select the `chatgpt-extension` folder

4. **Verify Installation**
   - The extension icon should appear in your toolbar
   - Navigate to [ChatGPT](https://chat.openai.com/) or [https://chatgpt.com/](https://chatgpt.com/)
   - You should see the prompt buttons toolbar below the input field

## 📖 How to Use

### Using Predefined Prompts

1. Type or paste text into ChatGPT's input field
2. Click any predefined button (e.g., "✓ Spell Check")
3. The text will be wrapped with the prompt template
4. Press Enter to send to ChatGPT

### Adding Custom Prompts

1. Click the extension icon in Chrome's toolbar
2. In the popup, fill out the form:
   - **Button Name**: What will appear on the button (e.g., "Make it funny")
   - **Prompt Template**: Your prompt with `{TEXT}` placeholder
     - Example: `"Make this funnier: {TEXT}"`
3. Click "Add Prompt Button"
4. Your new button will immediately appear in the toolbar

### Managing Custom Prompts

- **View**: All custom prompts are listed in the popup
- **Delete**: Click the "Delete" button next to any custom prompt

### Collapsing the Toolbar

- Click the **▼** button on the left side of the toolbar to collapse it
- Click **▲** to expand it again

## 🎨 Features in Detail

### Theme Adaptation
The extension automatically detects ChatGPT's current theme (light/dark) and adjusts its colors accordingly for a seamless experience.

### Tooltip Hints
Hover over any button to see the full prompt template in a tooltip.

### Button Animations
- Hover effect with smooth transitions
- Active state animation when clicked
- Gradient shimmer effect

### Storage & Sync
All custom prompts are stored using Chrome's sync storage, meaning they'll be available on all your Chrome browsers where you're signed in.

## 🛠️ Technical Details

- **Manifest Version**: V3
- **Permissions**: `storage` (for saving custom prompts)
- **Host Permissions**: `chat.openai.com`, `chatgpt.com`
- **Key Technologies**:
  - MutationObserver for dynamic DOM detection
  - Chrome Storage Sync API
  - CSS Variables for theming
  - Modern ES6+ JavaScript

## 📁 File Structure

```
chatgpt-extension/
├── manifest.json          # Extension configuration
├── background.js          # Service worker
├── content.js            # Content script (UI injection)
├── ui.css               # Toolbar styles
├── popup.html           # Settings popup HTML
├── popup.js             # Settings popup logic
├── icons/
│   ├── icon-48.png      # 48x48 extension icon
│   └── icon-128.png     # 128x128 extension icon
└── README.md            # This file
```

## 🔮 Future Enhancements

Potential features for future versions:
- Button categories (Writing, Coding, Editing)
- Drag-and-drop button reordering
- Export/import custom prompts
- Auto-submit toggle
- Keyboard shortcuts
- Button customization (colors, emojis)

## 🐛 Troubleshooting

**Toolbar doesn't appear:**
- Make sure you're on chat.openai.com or chatgpt.com
- Refresh the page
- Check that the extension is enabled in `chrome://extensions/`

**Custom prompts not saving:**
- Ensure the template includes `{TEXT}` placeholder
- Check Chrome sync is enabled in your browser settings

**Theme not matching:**
- Try refreshing the ChatGPT page
- The extension detects theme from ChatGPT's DOM classes

## 📄 License

This project is open source and available for personal use and modification.

## 🙏 Credits

Built with modern web technologies and designed for the ChatGPT community.

---

**Enjoy your enhanced ChatGPT experience! 🎉**
