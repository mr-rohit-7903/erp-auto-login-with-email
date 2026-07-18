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
    font-weight: 500;
    width: 100%;
    padding: 8px 16px;
    text-align: center;
    font-family: system-ui, sans-serif;
    font-size: 13px;
    box-sizing: border-box;
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 999999;
    position: relative;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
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
    top: 20%;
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

  // Focus first input automatically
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

const login = async (res) => {
  if (!res.authCredentials) {
    displayMessageOnErpLoginPage('You have extension for automatic login. Please fill it', '#d97706');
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

  displayMessageOnErpLoginPage('Prefilling credentials! Please wait...');

  const { requirePin, username } = credentials;

  let pin = '';
  if (requirePin) {
    pin = res.useAltPINDialog ? await getPinFromDialog() : (prompt('Enter your 4 digit PIN') ?? '');
    if (!pin) {
      displayMessageOnErpLoginPage('PIN required to prefill credentials!', '#dc2626');
      return;
    }
  }

  let password = '';
  let question = '';
  let answer = '';

  const usernameInput = document.getElementById('user_id');

  const observer = new MutationObserver(async (mutationList, observer) => {
    let [mutation] = mutationList;
    if (!mutation.addedNodes.length) return;
    let [node] = mutation.addedNodes;

    question = (node.nodeValue || '').trim();
    observer.disconnect();

    switch (question) {
      case credentials.q1:
        answer = credentials.a1;
        break;
      case credentials.q2:
        answer = credentials.a2;
        break;
      case credentials.q3:
        answer = credentials.a3;
        break;
      default:
        displayMessageOnErpLoginPage('Invalid security question matched! Please update credentials in settings', '#dc2626');
        return;
    }

    if (requirePin) {
      try {
        password = await decrypt(credentials.password, pin);
        answer = await decrypt(answer, pin);
      } catch (_) {
        displayMessageOnErpLoginPage('Incorrect PIN! Refresh page to retry.', '#dc2626');
        return;
      }
    } else {
      password = credentials.password;
    }

    displayMessageOnErpLoginPage('Prefilling credentials! Please wait...');

    const passwordInput = document.getElementById('password');
    const answerInput = document.getElementById('answer');

    if (!passwordInput || !answerInput) {
      displayMessageOnErpLoginPage('Login elements not found! Refresh page to retry.', '#dc2626');
      return;
    }

    passwordInput.value = password;
    answerInput.value = answer;

    displayMessageOnErpLoginPage("Data filled! Click 'Send OTP' to continue", '#4b5563');

    // Gmail OTP auto-fetch hook
    const buttons = Array.from(document.querySelectorAll('button, input[type="button"], input[type="submit"]'));
    const sendOtpBtn = buttons.find((b) => {
      const text = (b.textContent || b.value || '').toLowerCase();
      return text.includes('otp') && (text.includes('send') || text.includes('get'));
    });

    if (sendOtpBtn) {
      if (!sendOtpBtn.__otpListenerAttached) {
        sendOtpBtn.__otpListenerAttached = true;

        sendOtpBtn.addEventListener('click', () => {
          chrome.storage.local.get({ gmailOtpEnabled: false }, (settingsResult) => {
            if (!settingsResult.gmailOtpEnabled) {
              return;
            }

            const clickedTime = Date.now();
            displayMessageOnErpLoginPage('OTP requested. Waiting 3 seconds before checking Gmail...', '#2563eb');

            setTimeout(() => {
              displayMessageOnErpLoginPage('Checking Gmail for OTP...', '#2563eb');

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
                    const otpInput = (document.getElementById('email_otp') ||
                      document.querySelector('input[placeholder*="OTP" i]') ||
                      document.querySelector('input[name="email_otp"]'));

                    if (otpInput) {
                      otpInput.value = otp;
                      otpInput.dispatchEvent(new Event('input', { bubbles: true }));
                      otpInput.dispatchEvent(new Event('change', { bubbles: true }));
                      displayMessageOnErpLoginPage('OTP filled successfully! Logging in...', '#16a34a');

                      const loginBtn = (document.getElementById('submit') ||
                        document.getElementById('submit_button') ||
                        document.querySelector('input[type="submit"]') ||
                        document.querySelector('button[type="submit"]'));

                      if (loginBtn) {
                        setTimeout(() => {
                          loginBtn.click();
                        }, 1000);
                      }
                    } else {
                      displayMessageOnErpLoginPage(`OTP fetched: ${otp}. Please type it manually.`, '#d97706');
                    }
                  } else {
                    const errMsg = (response && response.error) || 'Failed to fetch OTP';
                    displayMessageOnErpLoginPage(errMsg, '#dc2626');
                  }
                }
              );
            }, 3000);
          });
        });
      }
    }
  });

  const answerDiv = document.getElementById('answer_div');
  if (usernameInput && answerDiv) {
    observer.observe(answerDiv, {
      attributes: false,
      childList: true,
      subtree: true
    });

    usernameInput.value = username;
    usernameInput.blur();
  }
};

chrome.storage.local.get(
  {
    authCredentials: null,
    landingPage: null,
    useAltPINDialog: false
  },
  login
);
