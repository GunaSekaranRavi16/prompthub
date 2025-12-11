# How to Use ChatGPT Prompt Buttons Extension

## 📖 Quick Start Guide

### Step 1: Make Sure Extension is Loaded
1. Open `chrome://extensions/`
2. Verify "ChatGPT Prompt Buttons" is enabled
3. Check that there are no errors

### Step 2: Navigate to ChatGPT
1. Go to **https://chat.openai.com/** or **https://chatgpt.com/**
2. You should see a toolbar appear **below the input textbox**
3. The toolbar will have colorful gradient buttons

### Step 3: Using the Extension

#### Method 1: Transform Existing Text
1. **Type or paste text** into ChatGPT's input field
   - Example: "i want to no how to use this extention"
2. **Click a button** (e.g., "✓ Spell Check")
3. Your text will be **automatically wrapped** with the prompt
   - Result: "Fix grammar and spelling without changing tone: i want to no how to use this extention"
4. **Press Enter** to send to ChatGPT

#### Method 2: Start Fresh
1. Click any button **without typing anything first**
2. The prompt template will be inserted with `{TEXT}` placeholder
3. Replace `{TEXT}` with your content
4. Press Enter to send

## 🎯 Using Each Button

### ✓ Spell Check
- **What it does**: Fixes grammar and spelling
- **Example Input**: "i hav a problm with my cod"
- **After clicking**: "Fix grammar and spelling without changing tone: i hav a problm with my cod"

### 📝 Grammar Fix
- **What it does**: Improves grammar
- **Example Input**: "me and him went to store"
- **After clicking**: "Improve grammar while maintaining the original meaning: me and him went to store"

### 📉 Shorten
- **What it does**: Makes text concise
- **Example Input**: "I was wondering if you could possibly help me understand..."
- **After clicking**: "Make this more concise: I was wondering if you could possibly help me understand..."

### 📈 Expand
- **What it does**: Adds more detail
- **Example Input**: "Build a website"
- **After clicking**: "Expand on this with more detail: Build a website"

## ➕ Using Custom Prompts

### Adding Custom Buttons
1. **Click the extension icon** in Chrome toolbar (top-right)
2. Fill in the form:
   - **Button Name**: What shows on the button (e.g., "Make it funny")
   - **Template**: Your prompt with `{TEXT}` placeholder
     - Example: `"Rewrite this to be humorous: {TEXT}"`
3. **Click "Add Prompt Button"**
4. Your new button appears in the toolbar immediately!

### Using Custom Buttons
- Works exactly like predefined buttons
- Type text → Click your custom button → Text gets wrapped with your prompt

## 🎨 Toolbar Features

### Collapse/Expand
- Click the **▼** button on the left to hide the toolbar
- Click **▲** to show it again

### Tooltips
- **Hover** over any button to see the full prompt template
- Helps you remember what each button does

## ❓ Troubleshooting

### Toolbar Not Appearing?
1. **Refresh the ChatGPT page** (press F5)
2. Check extension is enabled at `chrome://extensions/`
3. Make sure you're on `chat.openai.com` or `chatgpt.com`
4. Look for the toolbar **below the input textbox** (where you type messages)

### Buttons Not Working?
1. Make sure there's an input field visible on the page
2. Try typing some text first, then click a button
3. Check browser console (F12) for any errors

### Custom Button Not Saving?
- Ensure your template includes `{TEXT}` placeholder
- Example: ✅ `"Translate to Spanish: {TEXT}"` 
- Example: ❌ `"Translate to Spanish"` (missing {TEXT})

## 🎬 Visual Example

**Before clicking button:**
```
[Input field contains]: "write poem about cats"
```

**After clicking "📈 Expand":**
```
[Input field contains]: "Expand on this with more detail: write poem about cats"
```

**ChatGPT's response:**
```
Sure! I'd be happy to expand on that. Here's a detailed poem about cats...
```

---

## 💡 Pro Tips

1. **Use with partial text**: Type a few words, click a button to transform them
2. **Chain prompts**: Send a response, copy it, paste it back, apply another prompt
3. **Create prompt collections**: Add multiple custom prompts for different tasks
   - Code review prompts
   - Writing style prompts
   - Translation prompts
4. **Keyboard workflow**: 
   - Type text
   - Click button (or use Tab to navigate)
   - Press Enter to send

---

**Need more help?** Check the main README.md or create a custom prompt that works best for your workflow!
