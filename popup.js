import { encrypt } from './crypto.js';
import ERP from './erp.js';

// Display Status Messages on Form Banner and Main Status Button
function displayMessageOnPopup(message, type = 'info', actions = false, onClickYes = () => {}, onclickCancel = () => {}) {
  const log = document.getElementById('log');
  const logIcon = document.getElementById('logIcon');
  const logText = document.getElementById('logText');

  const status = document.getElementById('status');
  const statusIcon = document.getElementById('statusIcon');
  const statusText = document.getElementById('statusText');

  let iconId = 'info';
  
  // Reset classes
  log.className = 'warning-banner ' + type;
  status.className = 'status-btn';

  switch (type) {
    case 'warning':
      iconId = 'warning';
      break;
    case 'error':
      iconId = 'cross';
      log.classList.add('error');
      break;
    case 'success':
      iconId = 'check';
      log.classList.add('success');
      status.classList.add('all-set');
      break;
    default:
      iconId = 'info';
      break;
  }

  logText.textContent = message;
  logIcon.setAttribute('href', `assets/sprite.svg#${iconId}`);

  statusText.textContent = message;
  statusIcon.setAttribute('href', `assets/sprite.svg#${iconId}`);

  // Clear existing action buttons
  document.querySelectorAll('.log-action-btn').forEach((el) => el.remove());

  if (actions) {
    const actionBtnYes = document.createElement('button');
    actionBtnYes.type = 'button';
    actionBtnYes.className = 'btn btn-primary btn-sm log-action-btn';
    actionBtnYes.textContent = 'Yes';
    actionBtnYes.style.marginLeft = 'auto';

    const actionBtnCancel = document.createElement('button');
    actionBtnCancel.type = 'button';
    actionBtnCancel.className = 'btn btn-secondary btn-sm log-action-btn';
    actionBtnCancel.textContent = 'Cancel';
    actionBtnCancel.style.marginLeft = '8px';

    log.appendChild(actionBtnYes);
    log.appendChild(actionBtnCancel);

    actionBtnYes.onclick = () => {
      actionBtnYes.remove();
      actionBtnCancel.remove();
      onClickYes();
    };

    actionBtnCancel.onclick = () => {
      actionBtnYes.remove();
      actionBtnCancel.remove();
      onclickCancel();
    };
  }
}

// Load and Initialize Settings
chrome.storage.local.get(
  ['theme', 'bg', 'landingPage', 'useAltPINDialog', 'gmailOtpEnabled', 'googleClientId', 'googleClientSecret', 'gmailSearchQuery', 'deleteOtpAfterAutofill', 'authCredentials'],
  (result) => {
    // 1. Initial Theme Setups
    const html = document.documentElement;
    const themeSelect = document.getElementById('theme_select');
    const themeBg = document.getElementById('theme-bg');

    let isDark = result.theme === 'dark' || (!result.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
    let isBgEnabled = result.bg === 'yes';

    html.classList.toggle('dark', isDark);
    themeSelect.value = isDark ? 'dark' : 'light';
    themeBg.checked = isBgEnabled;

    if (isBgEnabled) {
      document.body.classList.toggle('bg-theme-dark', isDark);
      document.body.classList.toggle('bg-theme', !isDark);
    }

    // Theme Change Handler
    themeSelect.onchange = (ev) => {
      isDark = ev.target.value === 'dark';
      html.classList.toggle('dark', isDark);
      chrome.storage.local.set({ theme: ev.target.value });

      if (isBgEnabled) {
        document.body.classList.remove('bg-theme', 'bg-theme-dark');
        document.body.classList.add(isDark ? 'bg-theme-dark' : 'bg-theme');
      }
    };

    // Background Image Change Handler
    themeBg.onchange = (ev) => {
      isBgEnabled = ev.target.checked;
      chrome.storage.local.set({ bg: isBgEnabled ? 'yes' : 'no' });
      document.body.classList.remove('bg-theme', 'bg-theme-dark');
      if (isBgEnabled) {
        document.body.classList.add(isDark ? 'bg-theme-dark' : 'bg-theme');
      }
    };

    // 2. Initial Preference Fields Setup
    const useAltPINDialogInput = document.getElementById('useAltPINDialog');
    useAltPINDialogInput.checked = result.useAltPINDialog || false;
    useAltPINDialogInput.onchange = (ev) => {
      chrome.storage.local.set({ useAltPINDialog: ev.target.checked });
    };

    const landingPageSelect = document.getElementById('landing_page');
    if (result.landingPage) {
      landingPageSelect.value = result.landingPage;
    }
    landingPageSelect.onchange = (ev) => {
      chrome.storage.local.set({ landingPage: ev.target.value });
    };

    // 3. Gmail OTP settings setup
    const gmailOtpEnabledInput = document.getElementById('gmailOtpEnabled');
    const gmailSettingsDiv = document.getElementById('gmail_settings');
    const googleClientIdInput = document.getElementById('googleClientId');
    const googleClientSecretInput = document.getElementById('googleClientSecret');
    const oauthRedirectUriInput = document.getElementById('oauthRedirectUri');
    const gmailSearchQueryInput = document.getElementById('gmailSearchQuery');
    const deleteOtpAfterAutofillInput = document.getElementById('deleteOtpAfterAutofill');
    const authorizeGmailBtn = document.getElementById('authorizeGmailBtn');
    const clearAuthBtn = document.getElementById('clearAuthBtn');
    const authStatusDiv = document.getElementById('authStatus');

    // Get dynamic OAuth Redirect URI from background worker
    chrome.runtime.sendMessage({ action: 'getRedirectUri' }, (response) => {
      if (response && response.redirectUri) {
        oauthRedirectUriInput.value = response.redirectUri;
      }
    });

    gmailOtpEnabledInput.checked = result.gmailOtpEnabled || false;
    gmailSettingsDiv.style.display = gmailOtpEnabledInput.checked ? 'block' : 'none';
    googleClientIdInput.value = result.googleClientId || '';
    googleClientSecretInput.value = result.googleClientSecret || '';
    gmailSearchQueryInput.value = result.gmailSearchQuery || 'from:erpkgp@adm.iitkgp.ac.in subject:"OTP"';
    deleteOtpAfterAutofillInput.checked = result.deleteOtpAfterAutofill || false;

    gmailOtpEnabledInput.onchange = (ev) => {
      const checked = ev.target.checked;
      gmailSettingsDiv.style.display = checked ? 'block' : 'none';
      chrome.storage.local.set({ gmailOtpEnabled: checked });
    };

    googleClientIdInput.oninput = (ev) => {
      chrome.storage.local.set({ googleClientId: ev.target.value });
    };

    googleClientSecretInput.oninput = (ev) => {
      chrome.storage.local.set({ googleClientSecret: ev.target.value });
    };

    gmailSearchQueryInput.oninput = (ev) => {
      chrome.storage.local.set({ gmailSearchQuery: ev.target.value });
    };

    deleteOtpAfterAutofillInput.onchange = (ev) => {
      chrome.storage.local.set({ deleteOtpAfterAutofill: ev.target.checked });
    };

    authorizeGmailBtn.onclick = () => {
      const clientId = googleClientIdInput.value.trim();
      const clientSecret = googleClientSecretInput.value.trim();
      if (!clientId || !clientSecret) {
        authStatusDiv.innerText = 'Error: Please enter both Client ID and Client Secret';
        authStatusDiv.className = 'status-msg text-red-500';
        return;
      }

      authStatusDiv.innerText = 'Requesting authorization...';
      authStatusDiv.className = 'status-msg text-yellow-600 dark:text-yellow-400';

      chrome.runtime.sendMessage({ action: 'testGmailAuth', clientId, clientSecret }, (response) => {
        if (response && response.success) {
          authStatusDiv.innerText = 'Authorization successful!';
          authStatusDiv.className = 'status-msg text-green-600 dark:text-green-400';
        } else {
          authStatusDiv.innerText = 'Error: ' + (response ? response.error : 'Failed to authorize');
          authStatusDiv.className = 'status-msg text-red-500';
        }
      });
    };

    clearAuthBtn.onclick = () => {
      chrome.storage.local.remove(['gmailToken', 'gmailTokenExpiry', 'gmailRefreshToken'], () => {
        authStatusDiv.innerText = 'Disconnected. Token cleared.';
        authStatusDiv.className = 'status-msg text-gray-500';
      });
    };

    // 4. Autologin Switch Setup
    const autoLoginToggleBtn = document.getElementById('autoLogin');
    autoLoginToggleBtn.checked = result.authCredentials ? result.authCredentials.autoLogin : true;
    autoLoginToggleBtn.onchange = (ev) => {
      chrome.storage.local.get({ authCredentials: { autoLogin: true } }, (res) => {
        const creds = res.authCredentials || {};
        creds.autoLogin = ev.target.checked;
        chrome.storage.local.set({ authCredentials: creds });
      });
    };

    // 5. Setup Form Interaction
    const boxContainer = document.getElementById('boxContainer');
    const backBtn = document.getElementById('backBtn');
    const statusBtn = document.getElementById('status');
    const form = document.getElementById('form_add_user');
    const formResetBtn = document.getElementById('reset_form');
    const formSubmitBtn = document.getElementById('submit_form');
    
    const username = document.getElementById('username');
    const usernameSubmitBtn = document.getElementById('username_submit_button');
    const password = document.getElementById('password');
    const a1 = document.getElementById('question_one');
    const a2 = document.getElementById('question_two');
    const a3 = document.getElementById('question_three');
    const pin = document.getElementById('pin');
    const questions = [a1, a2, a3];

    const loader = document.getElementById('loader');

    // Populate credentials if they exist
    const authCredentials = result.authCredentials || {
      autoLogin: true,
      username: '',
      password: '',
      q1: '',
      q2: '',
      q3: '',
      a1: '',
      a2: '',
      a3: '',
      requirePin: false
    };

    username.value = authCredentials.username || '';
    password.value = authCredentials.password || '';
    a1.value = authCredentials.a1 || '';
    a2.value = authCredentials.a2 || '';
    a3.value = authCredentials.a3 || '';
    a1.placeholder = authCredentials.q1 || 'ERP Question 1';
    a2.placeholder = authCredentials.q2 || 'ERP Question 2';
    a3.placeholder = authCredentials.q3 || 'ERP Question 3';

    // Check if user credentials exist and update status
    if (!authCredentials.username) {
      displayMessageOnPopup('Enter Roll Number', 'warning');
      username.removeAttribute('disabled');
      usernameSubmitBtn.removeAttribute('disabled');
    } else {
      displayMessageOnPopup(`You are all set! ${authCredentials.username}`, 'success');
      
      // Clean up previous PIN text block
      const prevPinBadge = document.getElementById('pin-badge');
      if (prevPinBadge) prevPinBadge.remove();

      // Show PIN info badge
      const pinBadge = document.createElement('div');
      pinBadge.id = 'pin-badge';
      pinBadge.style.cssText = 'font-size: 11px; font-weight: 600; margin-top: 6px; color: var(--text-secondary);';
      pinBadge.innerText = authCredentials.requirePin ? '🔒 PIN encryption is active' : '🔓 Password stored as plain text';
      pin.after(pinBadge);
    }

    // Toggle credentials panel on status click
    statusBtn.onclick = () => {
      boxContainer.classList.add('right-open');
    };

    backBtn.onclick = () => {
      boxContainer.classList.remove('right-open');
    };

    // If credentials are incomplete, open configuration panel automatically on launch
    const emptyFieldExists =
      !authCredentials.username ||
      !authCredentials.password ||
      !authCredentials.a1 ||
      authCredentials.q1 === 'ERP Question 1' ||
      !authCredentials.a2 ||
      authCredentials.q2 === 'ERP Question 2' ||
      !authCredentials.a3 ||
      authCredentials.q3 === 'ERP Question 3';

    if (emptyFieldExists) {
      boxContainer.classList.add('right-open');
    }

    // Handle Username Keyup and Field Resets
    username.addEventListener('keyup', () => {
      if (username.value.length !== 9) {
        questions.forEach((q, i) => {
          q.placeholder = `ERP Question ${i + 1}`;
          q.value = '';
          q.disabled = true;
        });
        password.value = '';
        pin.value = '';
        password.disabled = true;
        pin.disabled = true;
        formSubmitBtn.disabled = true;
      }
    });

    // Handle ERP Question Fetching
    usernameSubmitBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      const roll = username.value.trim();
      if (roll.length !== 9) {
        displayMessageOnPopup('Invalid Roll Number Length! Must be 9 characters.', 'error');
        return;
      }

      displayMessageOnPopup('Fetching ERP security questions...', 'warning');

      const erpUser = new ERP(roll);
      
      let idx = 0;
      erpUser.onGetSecurityQues = (q) => {
        if (idx < questions.length) {
          questions[idx].disabled = false;
          questions[idx].placeholder = q;
          idx++;
        }
      };

      const res = await erpUser.getAllSecurityQues();
      if (res === false) {
        displayMessageOnPopup('Invalid RollNo or server error!', 'error');
      } else {
        displayMessageOnPopup('Questions fetched successfully!', 'success');
        password.disabled = false;
        pin.disabled = false;
        formSubmitBtn.disabled = false;
      }
    });

    // Submit Credentials Form
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (password.disabled) {
        displayMessageOnPopup('Please fetch security questions first!', 'warning');
        return;
      }
      
      loader.style.opacity = '1';
      loader.style.pointerEvents = 'auto';

      setTimeout(() => {
        loader.style.opacity = '0';
        loader.style.pointerEvents = 'none';
      }, 600);

      const pinVal = pin.value.trim();

      if (pinVal) {
        if (pinVal.length !== 4 || isNaN(Number(pinVal))) {
          displayMessageOnPopup('PIN must be a 4-digit number', 'error');
          return;
        }

        const [ans1, ans2, ans3, pass] = await Promise.all([
          encrypt(a1.value, pinVal),
          encrypt(a2.value, pinVal),
          encrypt(a3.value, pinVal),
          encrypt(password.value, pinVal)
        ]);

        const encryptedCred = {
          autoLogin: autoLoginToggleBtn.checked,
          username: username.value,
          q1: a1.placeholder,
          q2: a2.placeholder,
          q3: a3.placeholder,
          requirePin: true,
          password: pass,
          a1: ans1,
          a2: ans2,
          a3: ans3
        };

        chrome.storage.local.set({ authCredentials: encryptedCred }, () => {
          displayMessageOnPopup(`Saved! PIN encryption active.`, 'success');
          
          // Update PIN badge
          const prevPinBadge = document.getElementById('pin-badge');
          if (prevPinBadge) prevPinBadge.remove();
          const pinBadge = document.createElement('div');
          pinBadge.id = 'pin-badge';
          pinBadge.style.cssText = 'font-size: 11px; font-weight: 600; margin-top: 6px; color: var(--text-secondary);';
          pinBadge.innerText = '🔒 PIN encryption is active';
          pin.after(pinBadge);

          setTimeout(() => {
            boxContainer.classList.remove('right-open');
          }, 800);
        });
      } else {
        const plainCred = {
          autoLogin: autoLoginToggleBtn.checked,
          username: username.value,
          q1: a1.placeholder,
          q2: a2.placeholder,
          q3: a3.placeholder,
          requirePin: false,
          password: password.value,
          a1: a1.value,
          a2: a2.value,
          a3: a3.value
        };

        chrome.storage.local.set({ authCredentials: plainCred }, () => {
          displayMessageOnPopup(`Saved successfully!`, 'success');

          // Update PIN badge
          const prevPinBadge = document.getElementById('pin-badge');
          if (prevPinBadge) prevPinBadge.remove();
          const pinBadge = document.createElement('div');
          pinBadge.id = 'pin-badge';
          pinBadge.style.cssText = 'font-size: 11px; font-weight: 600; margin-top: 6px; color: var(--text-secondary);';
          pinBadge.innerText = '🔓 Password stored as plain text';
          pin.after(pinBadge);

          setTimeout(() => {
            boxContainer.classList.remove('right-open');
          }, 800);
        });
      }
    });

    // Reset Credentials Form
    formResetBtn.addEventListener('click', (e) => {
      e.preventDefault();

      displayMessageOnPopup(
        'Clear all credentials? Code will be reset.',
        'warning',
        true,
        () => {
          form.reset();
          questions.forEach((q, i) => {
            q.placeholder = `ERP Question ${i + 1}`;
            q.value = '';
            q.disabled = true;
          });
          password.value = '';
          password.disabled = true;
          pin.value = '';
          pin.disabled = true;
          formSubmitBtn.disabled = true;

          const prevPinBadge = document.getElementById('pin-badge');
          if (prevPinBadge) prevPinBadge.remove();

          chrome.storage.local.remove(['authCredentials'], () => {
            displayMessageOnPopup('Credentials cleared!', 'success');
          });
        },
        () => {
          displayMessageOnPopup('Cancelled.', 'info');
        }
      );
    });

    // 6. Smooth Scrolling for Panel-links inside Main Content (using scrollIntoView to avoid Hash changes)
    document.querySelectorAll('.panel-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href');
        const targetPanel = document.querySelector(targetId);
        if (targetPanel) {
          targetPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
        }
      });
    });

    // Hide Startup Loader
    setTimeout(() => {
      loader.style.opacity = '0';
      loader.style.pointerEvents = 'none';
    }, 400);
  }
);
