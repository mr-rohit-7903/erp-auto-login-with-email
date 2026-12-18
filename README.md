# 🚀 IITKGP ERP Auto Login (with Automated Gmail OTP)

> **Login to IIT Kharagpur ERP with ZERO clicks!**  
> Just open the ERP page, sit back, and watch the extension autofill your Roll Number, Password, Security Answer, request the OTP, fetch the OTP code from your Gmail in the background, and log you in automatically!

---

## ⚡ What Does This Do?

1. **Autofills ERP Credentials**: Fills your Roll Number and Password.
2. **Answers Security Questions**: Automatically detects the random security question asked by ERP and fills the correct answer.
3. **Clicks "Get OTP" for you**: Automatically requests the OTP code.
4. **Catches OTP from Gmail**: Reads the latest OTP email directly from your Gmail inbox using official Google APIs.
5. **Logs you in**: Fills the OTP code and clicks **Log In** instantly!

---

## 📦 How to Install (Takes 30 Seconds)

### Step 1: Download or Clone the Code
If you haven't already, clone or download this repository to your computer:
```bash
git clone https://github.com/mr-rohit-7903/erp-auto-login-with-email.git
```
*(Or click the green **Code** button on GitHub and choose **Download ZIP**, then unzip it into a folder).*

### Step 2: Load into your Browser (Chrome, Brave, Edge)
1. Open your browser and go to your extensions page:
   - **Chrome**: `chrome://extensions/`
   - **Brave**: `brave://extensions/`
   - **Edge**: `edge://extensions/`
2. Look at the top-right corner and turn **ON** the switch that says **Developer mode**.
3. Look at the top-left corner and click the **Load unpacked** button.
4. Select the folder where this project is located.
5. 🎉 **Done!** You will now see the **ERP Auto Login** icon in your browser toolbar! (Click the puzzle piece icon in your toolbar and pin it 📌).

---

## 🔑 How to Setup Your ERP Credentials

1. Click on the extension icon in your browser toolbar to open the popup.
2. Click **Credentials** (or the key icon).
3. Fill in:
   - **Roll Number** (User ID)
   - **ERP Password**
   - **Security Questions & Answers**: Click *Fetch Questions* or enter your 3 security questions and their corresponding answers.
   - *(Optional)* Set a 4-digit PIN if you want your credentials encrypted.
4. Make sure **Autologin** is turned **ON**.
5. Click **Save Credentials**.

---

## ✉️ How to Setup Automatic Gmail OTP Fetching (Optional, but Amazing!)

> [!NOTE]
> By connecting your own Google Cloud project, your credentials are 100% private to you. No third-party server ever touches your data or emails.

Follow this simple recipe once:

### 1. Create a Google Cloud Project
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Log in with your IIT KGP email (or the Gmail where your ERP OTP arrives).
3. In the top bar, click the project dropdown and click **New Project**.
4. Name it `ERP-Auto-Login` and click **Create**.

### 2. Enable the Gmail API
1. In the top search bar of Google Cloud Console, search for **Gmail API**.
2. Click on **Gmail API** from the results and click the blue **Enable** button.

### 3. Configure OAuth Consent Screen
1. In the left menu, click **APIs & Services** > **OAuth consent screen** (or **Audience**).
2. Choose **External** (or **Internal** if using your GSuite account) and click **Create**.
3. Enter an App Name (e.g. `ERP Login`) and your email address in the required fields. Click **Save and Continue**.
4. Under **Test Users**, click **+ ADD USERS**, type your email address, and click **Save and Continue**.

### 4. Create OAuth Client Credentials
1. In the left menu, click **Credentials**.
2. At the top, click **+ CREATE CREDENTIALS** > **OAuth client ID**.
3. Under **Application type**, select **Web application**.
4. Name it `ERP Extension`.
5. Scroll down to **Authorized redirect URIs** and click **+ ADD URI**.
6. Paste the exact **OAuth Redirect URI** shown in your extension popup:
   ```text
   https://hianmedhblomknonbbmalncjjffdligl.chromiumapp.org/
   ```
7. Click **Create**. A popup will appear showing your **Client ID** and **Client Secret**.

### 5. Connect to the Extension
1. Open the extension popup in your browser and click **Preferences** (gear icon).
2. Turn **ON** the switch for **Gmail OTP Auto-fetch**.
3. Paste your **Google OAuth Client ID**.
4. Paste your **Google OAuth Client Secret**.
5. *(Optional)* Turn **ON** **Delete OTP after filling** if you want your inbox kept clean.
6. Click the blue **Authorize** button and choose your Google account to grant permission.

---

## 🎯 How to Use It Daily

1. Open the [IIT KGP ERP Login Page](https://erp.iitkgp.ac.in/IIT_ERP3/).
2. **Do nothing!** The extension will:
   - Fill your User ID
   - Answer the security question
   - Fill your Password
   - Request the OTP
   - Fetch the OTP from Gmail
   - Fill the OTP and log you in!
3. Enjoy your instant login! ⚡

---

## 🛡️ Privacy & Security

- **Browser-local data**: ERP credentials and settings are stored in `chrome.storage.local` inside the browser profile. They are not sent to a project server.
- **Optional credential encryption**: The 4-digit PIN can enable local AES-GCM encryption of saved ERP secrets. It is protection for the local browser profile, not account authentication.
- **No analytics**: No analytics, tracking service, or third-party project database is included.
- **Direct Google API access**: Gmail OTP retrieval communicates with Google's Gmail API using credentials entered and authorized by the user.
- **Sensitive permissions**: Review the source and grant Gmail access only to a trusted browser profile. Revoke Google access or clear extension storage if the feature is no longer needed.

## ⚖️ License

This project is licensed under the MIT License. See [`LICENSE`](LICENSE).
