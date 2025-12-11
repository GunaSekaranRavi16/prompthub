# Quick Troubleshooting Steps

## Problem: Buttons not appearing on ChatGPT

### Step 1: Check Extension is Loaded
1. Open a **new tab** and go to: `chrome://extensions/`
2. Look for **"ChatGPT Prompt Buttons"**
3. Make sure the toggle switch is **BLUE (ON)**
4. If you see any errors, click "Errors" to view them

### Step 2: Reload the Extension
1. On `chrome://extensions/` page
2. Find "ChatGPT Prompt Buttons"
3. Click the **refresh/reload icon** (circular arrow)
4. Go back to ChatGPT and **refresh that page** (F5)

### Step 3: Check Console for Messages
1. On ChatGPT page, press **F12** to open Developer Tools
2. Click **Console** tab
3. Look for messages starting with "ChatGPT Prompt Buttons:"
4. **Take a screenshot** of any messages you see

### Step 4: Manual Check
1. On ChatGPT console (F12), type this and press Enter:
   ```javascript
   document.querySelectorAll('textarea')
   ```
2. If it shows `NodeList(0)`, the page might not be fully loaded
3. If it shows `NodeList(1)` or more, textareas exist

### Step 5: Try These Steps
1. **Close all ChatGPT tabs**
2. **Reload extension** at `chrome://extensions/`
3. **Open a NEW ChatGPT tab**
4. **Wait 10 seconds** for the page to fully load
5. **Check if buttons appear**

---

## If Still Not Working

Please share a screenshot of:
1. ✅ `chrome://extensions/` showing the extension is enabled
2. ✅ ChatGPT page with F12 console open showing any "ChatGPT Prompt Buttons" messages
