# ERP Auto Login - IITKGP

A clean, modern, and simplified version of the **IITKGP ERP Auto Login** extension. 

Unlike the original extension, this version requires **no build step, webpack compiling, postcss, or typescript**. It is built in "simple terms" using standard ES6 JavaScript, HTML5, and CSS3. You can load it directly into Brave, Chrome, Edge, or any Chromium-based browser.

## 📂 Codebase Directory Structure

The rebuilt codebase is structured flatly to make it easy to understand and inspect:

```text
auto-login-extension/
├── manifest.json      # Extension metadata and permission definitions
├── background.js     # Background service worker (Gmail API connection & polling)
├── content.js        # Injection script (DOM prefilling & alternative PIN popup)
├── crypto.js         # Security logic (AES-GCM encryption & decryption via Web Crypto API)
├── erp.js            # ERP API interface (automatic security question fetching)
├── popup.html        # Main popup interface markup
├── popup.css         # Modern visual styling (variables, animations, glassmorphism)
├── popup.js          # Interactive popup state & storage controller
├── assets/           # Icons and visual assets
│   ├── sprite.svg    # Central SVG sprite sheet for UI icons
│   └── images/       # IITKGP logo and theme background wallpapers
└── README.md         # This installation & feature guide
```

---

## ✨ Features Added & Rebuilt

1. **Vanilla Core (No Build Step Required)**:
   - Replaced Webpack & TS compilation with standard ES6 imports (`type="module"`) in `popup.html` and `manifest.json`.
   - Native DOM APIs replace previous heavy dependencies.
2. **Premium Visual Design**:
   - Integrated **Plus Jakarta Sans** as the default typography.
   - Clean variables-driven dark and light themes.
   - Elegant card design with glassmorphism backgrounds (`backdrop-filter`).
   - Smooth iOS-style toggle switches and slide-in panel animations.
   - Adaptive menu item hover scaling and button click transitions.
3. **Robust PIN Verification Dialog**:
   - Modern styled PIN prompt modal with auto-focus shifting and backspace tracking.
   - Encrypts password and security answers using a key derived from the user's PIN via **PBKDF2** and **AES-GCM 256-bit** encryption.
4. **Reliable Gmail OTP Fetching**:
   - Background service worker polls Gmail inbox via standard Google API.
   - Filters emails matching your custom query and extracts the 6-digit OTP code to submit automatically.

---

## 🚀 How to Install and Load the Extension

To run this rebuilt extension in your browser:

1. Open your Chromium-based browser (Chrome, Brave, Edge, Opera, Vivaldi, etc.).
2. Navigate to the extensions management page:
   - URL: `chrome://extensions/` (or `brave://extensions/` in Brave).
3. Enable **Developer mode** using the toggle switch in the top right corner.
4. Click on the **Load unpacked** button in the top left.
5. Select the extension directory from your file system.
6. The extension is now loaded and will appear in your extensions list!

---

## ⚙️ How to Configure Gmail OTP Auto-Fetch

If you want to automate OTP prefilling via Gmail:

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a project and set up OAuth Consent Screen (External/Internal user type).
3. Under **Credentials**, click **Create Credentials** -> **OAuth Client ID**:
   - Application Type: **Web application**.
   - Under **Authorized redirect URIs**, paste the dynamic **OAuth Redirect URI** shown in the extension's Preference panel (looks like `https://<extension-id>.chromiumapp.org/`).
4. Copy the generated **Client ID** and paste it into the Google OAuth Client ID field in the extension's Preferences.
5. Click **Authorize** to connect your Gmail account securely.
