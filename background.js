// Background Service Worker for Gmail OTP Auto-fetch

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getRedirectUri') {
    sendResponse({ redirectUri: chrome.identity.getRedirectURL() });
    return true; // async response
  }

  if (message.action === 'fetchOTP') {
    handleFetchOTP(message.clickedTime)
      .then((otp) => sendResponse({ success: true, otp }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true; // keep channel open for async response
  }

  if (message.action === 'testGmailAuth') {
    handleGmailAuth(message.clientId, message.clientSecret, true)
      .then((token) => sendResponse({ success: true, token }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  return false;
});

async function handleGmailAuth(clientId, clientSecret, interactive) {
  // 1. Check if cached access token is still valid (with 60s buffer)
  const cached = await chrome.storage.local.get(['gmailToken', 'gmailTokenExpiry', 'gmailRefreshToken']);
  if (cached.gmailToken && cached.gmailTokenExpiry && Date.now() < cached.gmailTokenExpiry - 60000) {
    return cached.gmailToken;
  }

  // 2. If we have a refresh token, use it to silently get a new access token
  if (cached.gmailRefreshToken) {
    try {
      const refreshed = await refreshAccessToken(clientId, clientSecret, cached.gmailRefreshToken);
      return refreshed;
    } catch (e) {
      console.warn('Refresh token failed, will re-authorize:', e.message);
      // If refresh fails and we can't be interactive, throw
      if (!interactive) {
        throw new Error('Google authorization expired. Please open the extension popup and click "Authorize Gmail".');
      }
      // Otherwise fall through to interactive auth below
    }
  }

  // 3. No refresh token or refresh failed — do the authorization code flow
  if (!interactive) {
    throw new Error('Google authorization required. Please open the extension popup and click "Authorize Gmail".');
  }

  const redirectUri = chrome.identity.getRedirectURL();
  const scopes = ['https://www.googleapis.com/auth/gmail.modify'];
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', scopes.join(' '));
  authUrl.searchParams.set('access_type', 'offline');
  authUrl.searchParams.set('prompt', 'consent');

  return new Promise((resolve, reject) => {
    chrome.identity.launchWebAuthFlow(
      {
        url: authUrl.toString(),
        interactive: true
      },
      async (responseUrl) => {
        if (chrome.runtime.lastError || !responseUrl) {
          reject(chrome.runtime.lastError || new Error('Authorization flow failed or was cancelled'));
          return;
        }

        try {
          const url = new URL(responseUrl);
          const code = url.searchParams.get('code');
          if (!code) {
            reject(new Error('Authorization code not found in response'));
            return;
          }

          // Exchange the authorization code for access + refresh tokens
          const tokenData = await exchangeCodeForTokens(clientId, clientSecret, code, redirectUri);
          resolve(tokenData.access_token);
        } catch (e) {
          reject(e);
        }
      }
    );
  });
}

async function exchangeCodeForTokens(clientId, clientSecret, code, redirectUri) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code: code,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code'
    })
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Token exchange failed: ${res.status} ${errBody}`);
  }

  const data = await res.json();
  const expiry = Date.now() + (data.expires_in || 3600) * 1000;

  const storageUpdate = {
    gmailToken: data.access_token,
    gmailTokenExpiry: expiry
  };

  // Google only returns refresh_token on the first authorization.
  // Store it if present; never overwrite with undefined.
  if (data.refresh_token) {
    storageUpdate.gmailRefreshToken = data.refresh_token;
  }

  await chrome.storage.local.set(storageUpdate);
  return data;
}

async function refreshAccessToken(clientId, clientSecret, refreshToken) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token'
    })
  });

  if (!res.ok) {
    const errBody = await res.text();
    // If the refresh token has been revoked, clear it so user can re-authorize
    if (res.status === 400 || res.status === 401) {
      await chrome.storage.local.remove(['gmailRefreshToken', 'gmailToken', 'gmailTokenExpiry']);
    }
    throw new Error(`Token refresh failed: ${res.status} ${errBody}`);
  }

  const data = await res.json();
  const expiry = Date.now() + (data.expires_in || 3600) * 1000;

  await chrome.storage.local.set({
    gmailToken: data.access_token,
    gmailTokenExpiry: expiry
  });

  return data.access_token;
}

async function handleFetchOTP(clickedTime) {
  const settings = await chrome.storage.local.get({
    gmailOtpEnabled: false,
    googleClientId: '',
    googleClientSecret: '',
    gmailSearchQuery: 'from:erpkgp@adm.iitkgp.ac.in subject:"OTP"',
    deleteOtpAfterAutofill: false
  });

  if (!settings.gmailOtpEnabled || !settings.googleClientId || !settings.googleClientSecret) {
    throw new Error('Gmail OTP Auto-fetch is not enabled or properly configured in the extension options');
  }

  let token = '';
  try {
    token = await handleGmailAuth(settings.googleClientId, settings.googleClientSecret, false);
  } catch (err) {
    throw new Error('Google authorization expired or required. Please open the extension popup and click "Authorize Gmail".');
  }

  const query = settings.gmailSearchQuery;
  const maxAttempts = 12; // Poll for 36 seconds max
  const intervalMs = 3000; // 3 seconds between checks

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    console.log(`Polling Gmail for OTP, attempt ${attempt}/${maxAttempts}...`);
    try {
      const messages = await listGmailMessages(token, query);
      if (messages.length > 0) {
        // Fetch details of the most recent message
        const msgDetails = await getGmailMessageDetails(token, messages[0].id);
        const internalDate = parseInt(msgDetails.internalDate, 10);

        // Verify the message was received around or after we clicked Send OTP
        // 30 seconds buffer for clock drift
        if (internalDate >= clickedTime - 30000) {
          const otp = parseOTPFromMessage(msgDetails);
          if (otp) {
            console.log(`Successfully retrieved OTP: ${otp}`);
            if (settings.deleteOtpAfterAutofill) {
              trashGmailMessage(token, messages[0].id).catch((e) =>
                console.error('Failed to trash OTP message:', e)
              );
            }
            return otp;
          }
        }
      }
    } catch (e) {
      console.error('Error polling Gmail:', e);
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  throw new Error('OTP email not found. Please try again or type it manually.');
}

async function listGmailMessages(token, query) {
  const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    throw new Error(`Gmail API request failed: ${res.statusText}`);
  }
  const data = await res.json();
  return data.messages || [];
}

async function getGmailMessageDetails(token, messageId) {
  const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}?format=full`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    throw new Error(`Gmail API fetch failed: ${res.statusText}`);
  }
  return res.json();
}

function parseOTPFromMessage(message) {
  // 1. Try to extract from Subject header
  let subject = '';
  if (message.payload && message.payload.headers) {
    const subjectHeader = message.payload.headers.find((h) => h.name.toLowerCase() === 'subject');
    if (subjectHeader) {
      subject = subjectHeader.value;
    }
  }

  if (subject) {
    // Subject pattern: "OTP for Sign In in ERP Portal of IIT Kharagpur is 380943"
    const match = subject.match(/is\s+(\d{6})\b/) || subject.match(/\b(\d{6})\b/);
    if (match && match[1]) {
      return match[1];
    }
  }

  // 2. Try to extract from snippet
  const snippet = message.snippet || '';
  if (snippet) {
    const match = snippet.match(/is\s+(\d{6})\b/) || snippet.match(/\b(\d{6})\b/);
    if (match && match[1]) {
      return match[1];
    }
  }

  // 3. Decode body content as a fallback
  if (message.payload) {
    const body = decodeParts(message.payload);
    const match = body.match(/is\s+(\d{6})\b/) || body.match(/\b(\d{6})\b/);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

function decodeParts(payload) {
  let text = '';
  if (payload.body && payload.body.data) {
    text += base64Decode(payload.body.data);
  }
  if (payload.parts) {
    for (const part of payload.parts) {
      text += decodeParts(part);
    }
  }
  return text;
}

function base64Decode(str) {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  try {
    return decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
  } catch (e) {
    return atob(base64);
  }
}

async function trashGmailMessage(token, messageId) {
  const url = `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}/trash`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    throw new Error(`Failed to trash Gmail message: ${res.statusText}`);
  }
}
