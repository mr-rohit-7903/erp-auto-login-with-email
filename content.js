// IITKGP ERP Auto Login Content Script

const MESSAGE_ELEMENT_ID = 'erp_auto_login_message';

function displayMessageOnErpLoginPage(message, color = '#3b82f6') {
  let msg = document.getElementById(MESSAGE_ELEMENT_ID);
  if (msg) {
    msg.remove();
  }

  msg = document.createElement('div');
  msg.setAttribute('id', MESSAGE_ELEMENT_ID);
  msg.style.cssText = `
    background: ${color};
    color: #ffffff;
    font-weight: 600;
    width: 100%;
    padding: 10px 16px;
    text-align: center;
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 14px;
    box-sizing: border-box;
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 9999999;
    position: sticky;
    top: 0;
    left: 0;
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    transition: all 0.2s ease;
  `;
  msg.textContent = message;
  document.body.prepend(msg);
}

// Crypto Decryption Helper (PBKDF2 + AES-GCM)
const base64ToBuff = (b64) => Uint8Array.from(window.atob(b64), (c) => c.charCodeAt(0));
const dec = new TextDecoder();
const enc = new TextEncoder();
const byteLen = { salt: 16, iv: 12 };

const getKeyFromPassword = (password) => {
  return window.crypto.subtle.importKey('raw', enc.encode(password), { name: 'PBKDF2' }, false, [
    'deriveBits',
    'deriveKey'
  ]);
};

const getKey = (keyFromPassword, salt) => {
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyFromPassword,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
};

const decrypt = async (encrypted, password) => {
  const encryptedBuffer = base64ToBuff(encrypted);
  const salt = encryptedBuffer.slice(0, byteLen.salt);
  const iv = encryptedBuffer.slice(byteLen.salt, byteLen.salt + byteLen.iv);
  const cipherText = encryptedBuffer.slice(byteLen.salt + byteLen.iv);

  const keyFromPassword = await getKeyFromPassword(password);
  const key = await getKey(keyFromPassword, salt);

  try {
    const decryptedEncoded = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv
      },
      key,
      cipherText
    );
    return dec.decode(decryptedEncoded);
  } catch (e) {
    throw new Error(e);
  }
};

// Alternative PIN Dialog Helper
async function getPinFromDialog() {
  const pinDialog = document.createElement('dialog');
  pinDialog.id = 'pinDialog';
  pinDialog.style.cssText = `
    z-index: 2147483646 !important;
    position: fixed;
    top: 25%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 320px;
    border: none;
    border-radius: 12px;
    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
    padding: 24px;
    margin: 0;
    background-color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    font-family: system-ui, sans-serif;
  `;

  const style = document.createElement('style');
  style.innerHTML = `
    #pinDialog .prompt {
      margin-bottom: 20px;
      font-size: 16px;
      font-weight: 600;
      color: #1f2937;
    }
    #pinDialog .digit-group {
      display: flex;
      gap: 12px;
      margin-bottom: 24px;
    }
    #pinDialog .digit-group input {
      width: 44px;
      height: 56px;
      border: 2px solid #e5e7eb;
      border-radius: 8px;
      text-align: center;
      font-size: 24px;
      font-weight: bold;
      color: #1f2937;
      transition: border-color 0.15s ease;
    }
    #pinDialog .digit-group input:focus {
      border-color: #3b82f6;
      outline: none;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    }
    #pinDialogCloseBtn {
      border-radius: 8px;
      border: 1px solid #d1d5db;
      background: #ffffff;
      color: #374151;
      padding: 8px 20px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      transition: background-color 0.15s ease;
    }
    #pinDialogCloseBtn:hover {
      background: #f9fafb;
    }
  `;

  pinDialog.innerHTML = `
    <div class="prompt">Enter your 4 digit PIN</div>
    <form class="digit-group" autocomplete="off">
      <input type="password" id="digit-1" maxlength="1" />
      <input type="password" id="digit-2" maxlength="1" />
      <input type="password" id="digit-3" maxlength="1" />
      <input type="password" id="digit-4" maxlength="1" />
    </form>
    <button id="pinDialogCloseBtn">Close</button>
  `;

  document.head.appendChild(style);
  document.body.appendChild(pinDialog);

  pinDialog.showModal();

  const inputs = pinDialog.querySelectorAll('.digit-group input');
  const closeBtn = pinDialog.querySelector('#pinDialogCloseBtn');

  setTimeout(() => inputs[0].focus(), 100);

  return new Promise((resolve) => {
    let pinSubmitted = false;

    closeBtn.addEventListener('click', () => {
      pinDialog.close();
    });

    inputs.forEach((input, index) => {
      input.addEventListener('input', () => {
        if (input.value && index < inputs.length - 1) {
          inputs[index + 1].focus();
        }

        const pinVal = Array.from(inputs).map(i => i.value).join('');
        if (pinVal.length === 4 && !pinSubmitted) {
          pinSubmitted = true;
          resolve(pinVal);
          pinDialog.close();
        }
      });

      input.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !input.value && index > 0) {
          inputs[index - 1].focus();
        }
      });
    });

    pinDialog.addEventListener('close', () => {
      pinDialog.remove();
      style.remove();
      if (!pinSubmitted) {
        resolve('');
      }
    });
  });
}

function validateCredentials(cred) {
  return (
    cred &&
    cred.username &&
    cred.password &&
    cred.q1 && cred.q1 !== 'Your erp question 1' &&
    cred.q2 && cred.q2 !== 'Your erp question 2' &&
    cred.q3 && cred.q3 !== 'Your erp question 3' &&
    cred.a1 &&
    cred.a2 &&
    cred.a3
  );
}

// Robust HTML entity decoder and text normalizer
function decodeHtmlEntities(str) {
  if (!str) return '';
  const txt = document.createElement('textarea');
  txt.innerHTML = str;
  return txt.value;
}

function cleanQuestion(str) {
  if (!str) return '';
  return decodeHtmlEntities(str)
    .replace(/[\u2018\u2019]/g, "'") // replace curly single quotes with straight quote
    .replace(/[\u201C\u201D]/g, '"') // replace curly double quotes with straight quote
    .replace(/[^a-zA-Z0-9]/g, '')   // strip all spaces, symbols, and punctuation
    .toLowerCase();
}

function matchSecurityQuestion(questionText, credentials) {
  const norm = cleanQuestion(questionText);
  if (!norm) return null;

  const q1 = cleanQuestion(credentials.q1);
  const q2 = cleanQuestion(credentials.q2);
  const q3 = cleanQuestion(credentials.q3);

  console.log('[ERP Auto-Login] Matching security question:', {
    displayedQuestion: questionText,
    cleanedDisplayed: norm,
    cleanedQ1: q1,
    cleanedQ2: q2,
    cleanedQ3: q3
  });

  // 1. Exact alphanumeric match (ignores punctuation, case, quotes, spaces)
  if (q1 && norm === q1) return credentials.a1;
  if (q2 && norm === q2) return credentials.a2;
  if (q3 && norm === q3) return credentials.a3;

  // 2. Substring match (if at least 8 chars)
  if (q1 && q1.length >= 8 && (norm.includes(q1) || q1.includes(norm))) return credentials.a1;
  if (q2 && q2.length >= 8 && (norm.includes(q2) || q2.includes(norm))) return credentials.a2;
  if (q3 && q3.length >= 8 && (norm.includes(q3) || q3.includes(norm))) return credentials.a3;

  // 3. Significant keyword overlap
  const stopwords = new Set([
    'what', 'which', 'who', 'where', 'when', 'why', 'how',
    'your', 'the', 'name', 'first', 'was', 'is', 'are', 'were',
    'in', 'on', 'at', 'of', 'to', 'for', 'with', 'a', 'an'
  ]);
  const getWords = (str) =>
    decodeHtmlEntities(str)
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stopwords.has(w));

  const targetWords = getWords(questionText);
  const storedQs = [credentials.q1, credentials.q2, credentials.q3];
  const scores = storedQs.map((storedQ) => {
    if (!storedQ) return 0;
    const storedWords = getWords(storedQ);
    let common = 0;
    for (const w of targetWords) {
      if (storedWords.includes(w)) common++;
    }
    return common;
  });

  const maxScore = Math.max(...scores);
  if (maxScore > 0) {
    const bestIndex = scores.indexOf(maxScore);
    const answers = [credentials.a1, credentials.a2, credentials.a3];
    console.log(`[ERP Auto-Login] Matched via keyword overlap to Q${bestIndex + 1}: ${storedQs[bestIndex]}`);
    return answers[bestIndex];
  }

  return null;
}

function getQuestionFromDOM() {
  const qEl = document.getElementById('question');
  if (qEl) {
    const text = (qEl.textContent || qEl.innerText || '').trim();
    if (text && text.toLowerCase() !== 'security question') {
      return text;
    }
  }

  const answerDiv = document.getElementById('answer_div');
  if (answerDiv) {
    const label = answerDiv.querySelector('label');
    if (label) {
      const text = (label.textContent || label.innerText || '').trim();
      if (text && text.toLowerCase() !== 'security question') {
        return text;
      }
    }
  }

  return '';
}

function attachOtpListener(btn) {
  if (!btn || btn.__otpListenerAttached) return;
  btn.__otpListenerAttached = true;

  btn.addEventListener('click', () => {
    chrome.storage.local.get({ gmailOtpEnabled: false }, (settingsResult) => {
      // Monitor SweetAlert modal responses
      const swalInterval = setInterval(() => {
        const swalTitle = document.querySelector('.swal2-title');
        const swalText = document.querySelector('.swal2-html-container');
        const swalConfirm = document.querySelector('.swal2-confirm, button.swal2-styled');

        if (swalTitle) {
          const text = (swalTitle.textContent || '').toLowerCase();
          if (text.includes('unable') || text.includes('error') || text.includes('failed')) {
            const detail = swalText ? swalText.textContent : swalTitle.textContent;
            displayMessageOnErpLoginPage('ERP Notice: ' + detail, '#dc2626');
            clearInterval(swalInterval);
            return;
          }
        }
        if (swalConfirm) {
          swalConfirm.click();
          clearInterval(swalInterval);
        }
      }, 150);
      setTimeout(() => clearInterval(swalInterval), 8000);

      if (!settingsResult.gmailOtpEnabled) {
        displayMessageOnErpLoginPage('OTP requested! Please enter the OTP code.', '#2563eb');
        return;
      }

      const clickedTime = Date.now();
      displayMessageOnErpLoginPage('OTP requested! Checking Gmail for OTP...', '#2563eb');

      setTimeout(() => {
        chrome.runtime.sendMessage(
          {
            action: 'fetchOTP',
            clickedTime: clickedTime
          },
          (response) => {
            if (chrome.runtime.lastError) {
              displayMessageOnErpLoginPage('Error: ' + chrome.runtime.lastError.message, '#dc2626');
              return;
            }

            if (response && response.success) {
              const otp = response.otp;
              const otpInput = document.getElementById('email_otp1') ||
                document.getElementById('email_otp') ||
                document.querySelector('input[name="email_otp"]') ||
                document.querySelector('input[placeholder*="OTP" i]');

              if (otpInput) {
                // Ensure field is editable
                otpInput.readOnly = false;
                otpInput.removeAttribute('readonly');
                otpInput.value = otp;
                otpInput.dispatchEvent(new Event('input', { bubbles: true }));
                otpInput.dispatchEvent(new Event('change', { bubbles: true }));

                // Dismiss SweetAlert2 modal if still open
                const swalConfirm = document.querySelector('.swal2-confirm, button.swal2-styled');
                if (swalConfirm) {
                  swalConfirm.click();
                }

                displayMessageOnErpLoginPage('OTP filled! Logging in automatically...', '#16a34a');

                const loginBtn = document.getElementById('loginFormSubmitButton') ||
                  document.getElementById('submit') ||
                  document.getElementById('submit_button') ||
                  document.querySelector('button[type="submit"]') ||
                  document.querySelector('input[type="submit"]');

                if (loginBtn) {
                  setTimeout(() => {
                    loginBtn.click();
                  }, 800);
                } else {
                  const form = document.getElementById('loginForm');
                  if (form) form.submit();
                }
              } else {
                displayMessageOnErpLoginPage(`OTP fetched: ${otp}. Please enter it manually.`, '#d97706');
              }
            } else {
              const errMsg = (response && response.error) || 'Failed to fetch OTP from Gmail';
              displayMessageOnErpLoginPage(errMsg, '#dc2626');
            }
          }
        );
      }, 2500);
    });
  });
}

const login = async (res) => {
  // Check if we are on an ERP login page
  const usernameInput = document.getElementById('user_id');
  if (!usernameInput) {
    return;
  }

  if (!res.authCredentials) {
    displayMessageOnErpLoginPage('You have extension for automatic login. Please configure it in settings.', '#d97706');
    return;
  }

  const credentials = res.authCredentials;

  if (!credentials.autoLogin) {
    displayMessageOnErpLoginPage('Automatic login is turned off!', '#4b5563');
    return;
  }

  if (!validateCredentials(credentials)) {
    displayMessageOnErpLoginPage('Please fill all fields in extension options', '#4b5563');
    return;
  }

  displayMessageOnErpLoginPage('Preparing login credentials...', '#2563eb');

  const { requirePin, username } = credentials;

  let pin = '';
  if (requirePin) {
    pin = res.useAltPINDialog ? await getPinFromDialog() : (prompt('Enter your 4 digit PIN') ?? '');
    if (!pin) {
      displayMessageOnErpLoginPage('PIN required to prefill credentials!', '#dc2626');
      return;
    }
  }

  // Check URL sessionToken parameter as safety
  const urlParams = new URLSearchParams(window.location.search);
  const tokenFromUrl = urlParams.get('sessionToken');
  const sessionTokenInput = document.getElementById('sessionToken');
  if (tokenFromUrl && sessionTokenInput && !sessionTokenInput.value) {
    sessionTokenInput.value = tokenFromUrl;
  }

  // Pre-attach OTP listener to Get OTP button
  const getOtpBtn = document.getElementById('getotp') ||
    Array.from(document.querySelectorAll('button, input[type="button"]')).find((b) => {
      const text = (b.textContent || b.value || '').toLowerCase();
      return text.includes('otp') && (text.includes('get') || text.includes('send'));
    });
  if (getOtpBtn) {
    attachOtpListener(getOtpBtn);
  }

  let filled = false;

  const tryFillWithQuestion = async (qText) => {
    if (filled || !qText) return;

    const matchedAnswer = matchSecurityQuestion(qText, credentials);
    if (!matchedAnswer) {
      displayMessageOnErpLoginPage(
        `Security question "${qText}" does not match saved questions in settings!`,
        '#dc2626'
      );
      return;
    }

    filled = true;
    if (observer) {
      observer.disconnect();
    }

    let finalPassword = credentials.password;
    let finalAnswer = matchedAnswer;

    if (requirePin) {
      try {
        finalPassword = await decrypt(credentials.password, pin);
        finalAnswer = await decrypt(matchedAnswer, pin);
      } catch (_) {
        displayMessageOnErpLoginPage('Incorrect PIN! Refresh page to retry.', '#dc2626');
        return;
      }
    }

    const shortQ = qText.length > 36 ? qText.substring(0, 33) + '...' : qText;
    displayMessageOnErpLoginPage(`Question verified: "${shortQ}". Filling in 0.5s...`, '#2563eb');

    // Smooth delay before filling answer
    setTimeout(() => {
      const passwordInput = document.getElementById('password');
      const answerInput = document.getElementById('answer');

      if (passwordInput) {
        passwordInput.value = finalPassword || '';
        passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
        passwordInput.dispatchEvent(new Event('change', { bubbles: true }));
      }

      if (answerInput) {
        answerInput.readOnly = false;
        answerInput.removeAttribute('readonly');
        answerInput.value = (finalAnswer || '').trim();
        answerInput.dispatchEvent(new Event('input', { bubbles: true }));
        answerInput.dispatchEvent(new Event('change', { bubbles: true }));
      }

      // Enable Get OTP button
      const otpButton = document.getElementById('getotp') ||
        Array.from(document.querySelectorAll('button, input[type="button"]')).find((b) => {
          const text = (b.textContent || b.value || '').toLowerCase();
          return text.includes('otp') && (text.includes('get') || text.includes('send'));
        });

      if (otpButton) {
        otpButton.disabled = false;
        otpButton.removeAttribute('disabled');
        attachOtpListener(otpButton);
      }

      // Helpful 1.5s delay before clicking Get OTP so the server session & form state settle
      displayMessageOnErpLoginPage(`Answer filled! Requesting OTP in 1.5s...`, '#10b981');

      setTimeout(() => {
        const btnToClick = document.getElementById('getotp') || otpButton;
        if (btnToClick) {
          btnToClick.click();
        }
      }, 1500);
    }, 500);
  };

  // Observe DOM mutations on answer_div / question
  const targetToObserve = document.getElementById('answer_div') || document.body;
  const observer = new MutationObserver(() => {
    const q = getQuestionFromDOM();
    if (q) {
      tryFillWithQuestion(q);
    }
  });

  observer.observe(targetToObserve, {
    childList: true,
    subtree: true,
    characterData: true
  });

  // Safe initial delay before setting username and triggering blur
  // Allows the page's $(document).ready to finish registering all event listeners
  setTimeout(() => {
    usernameInput.focus();
    usernameInput.value = username;
    usernameInput.dispatchEvent(new Event('input', { bubbles: true }));
    usernameInput.dispatchEvent(new Event('change', { bubbles: true }));

    // Trigger page's jQuery blur handler in page context
    const triggerScript = document.createElement('script');
    triggerScript.textContent = `
      if (window.$ && $('#user_id').length) {
        $('#user_id').val('${username}').trigger('input').trigger('change').trigger('blur');
      }
    `;
    (document.head || document.documentElement).appendChild(triggerScript);
    triggerScript.remove();

    usernameInput.blur();
    usernameInput.dispatchEvent(new Event('blur', { bubbles: true }));
    usernameInput.dispatchEvent(new Event('focusout', { bubbles: true }));

    // Check if question is already available
    const immediateQ = getQuestionFromDOM();
    if (immediateQ) {
      tryFillWithQuestion(immediateQ);
    }
  }, 600);

  // Fallback: ONLY if after 4 seconds the question is STILL not updated by the page
  setTimeout(async () => {
    if (filled) return;
    const currentQ = getQuestionFromDOM();
    if (currentQ) {
      tryFillWithQuestion(currentQ);
      return;
    }

    try {
      const res = await fetch('getSecurityQues.htm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `user_id=${encodeURIComponent(username)}`
      });
      if (res.ok) {
        const respText = (await res.text()).trim();
        if (respText && respText !== 'FALSE') {
          const qEl = document.getElementById('question');
          if (qEl) qEl.innerHTML = respText;
          tryFillWithQuestion(respText);
        }
      }
    } catch (err) {
      console.warn('Fallback security question fetch failed:', err);
    }
  }, 4000);
};

// Initialize once DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    chrome.storage.local.get(
      {
        authCredentials: null,
        landingPage: null,
        useAltPINDialog: false
      },
      login
    );
  });
} else {
  chrome.storage.local.get(
    {
      authCredentials: null,
      landingPage: null,
      useAltPINDialog: false
    },
    login
  );
}
