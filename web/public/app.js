// Capacitor native plugins (available when running as native app)
let CapCamera = null;
let CapPreferences = null;
let isNative = false;

if (window.Capacitor && window.Capacitor.isNativePlatform()) {
  isNative = true;
  CapCamera = window.Capacitor.Plugins.Camera;
  CapPreferences = window.Capacitor.Plugins.Preferences;
}

// API base — use full URL when running as native app
const API_BASE = isNative
  ? 'https://your-server.com/api' // TODO: Replace with deployed server URL
  : '/api';

// --- Auth State ---
let accessToken = null;
let currentUserEmail = null;

// --- Native Token Storage (Capacitor Preferences) ---
async function getNativeRefreshToken() {
  if (!isNative || !CapPreferences) return null;
  const { value } = await CapPreferences.get({ key: 'refreshToken' });
  return value;
}

async function setNativeRefreshToken(token) {
  if (!isNative || !CapPreferences) return;
  if (token) await CapPreferences.set({ key: 'refreshToken', value: token });
  else await CapPreferences.remove({ key: 'refreshToken' });
}

// --- Auth-aware Fetch ---
async function apiFetch(url, options = {}) {
  if (!options.headers) options.headers = {};
  options.headers['Content-Type'] = 'application/json';
  if (accessToken) options.headers['Authorization'] = `Bearer ${accessToken}`;
  if (!isNative) options.credentials = 'same-origin';

  let res = await fetch(url, options);

  // If token expired, try refresh
  if (res.status === 401) {
    const body = await res.json().catch(() => ({}));
    if (body.error === 'Token expired') {
      const refreshed = await refreshTokens();
      if (refreshed) {
        options.headers['Authorization'] = `Bearer ${accessToken}`;
        res = await fetch(url, options);
      } else {
        showAuth();
        throw new Error('Session expired. Please login again.');
      }
    } else {
      showAuth();
      throw new Error(body.error || 'Unauthorized');
    }
  }

  return res;
}

async function refreshTokens() {
  try {
    const fetchOptions = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    };

    if (isNative) {
      // Native: send refresh token in body
      const rt = await getNativeRefreshToken();
      if (!rt) return false;
      fetchOptions.body = JSON.stringify({ refreshToken: rt });
    } else {
      // Web: cookie sent automatically
      fetchOptions.credentials = 'same-origin';
    }

    const res = await fetch(`${API_BASE}/auth/refresh`, fetchOptions);

    if (!res.ok) {
      accessToken = null;
      if (isNative) await setNativeRefreshToken(null);
      return false;
    }

    const data = await res.json();
    accessToken = data.accessToken;
    // Native: store new refresh token from body
    if (isNative && data.refreshToken) {
      await setNativeRefreshToken(data.refreshToken);
    }
    return true;
  } catch (err) {
    accessToken = null;
    if (isNative) await setNativeRefreshToken(null);
    return false;
  }
}

// --- Auth Actions ---
async function login(email, password) {
  const fetchOptions = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  };
  if (!isNative) fetchOptions.credentials = 'same-origin';

  const res = await fetch(`${API_BASE}/auth/login`, fetchOptions);

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed');

  accessToken = data.accessToken;
  currentUserEmail = email;

  // Native: store refresh token from response body
  if (isNative && data.refreshToken) {
    await setNativeRefreshToken(data.refreshToken);
  }

  return data;
}

async function register(email, password) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Registration failed');
  return data;
}

async function logout() {
  try {
    const fetchOptions = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    };

    if (isNative) {
      const rt = await getNativeRefreshToken();
      fetchOptions.body = JSON.stringify({ refreshToken: rt });
    } else {
      fetchOptions.credentials = 'same-origin';
    }

    await fetch(`${API_BASE}/auth/logout`, fetchOptions);
  } catch (err) {
    // Ignore — logout is best-effort
  }
  accessToken = null;
  currentUserEmail = null;
  if (isNative) await setNativeRefreshToken(null);
  showAuth();
}

// --- UI Toggle ---
function showAuth() {
  document.getElementById('authContainer').style.display = 'flex';
  document.getElementById('mainApp').style.display = 'none';
}

function showApp() {
  document.getElementById('authContainer').style.display = 'none';
  document.getElementById('mainApp').style.display = '';
  document.getElementById('userEmail').textContent = currentUserEmail || '';
  loadExpenses();
}

// --- Auth Form ---
let isLoginMode = true;

const authForm = document.getElementById('authForm');
const authEmail = document.getElementById('authEmail');
const authPassword = document.getElementById('authPassword');
const authError = document.getElementById('authError');
const authSubmitBtn = document.getElementById('authSubmitBtn');
const authSubtitle = document.getElementById('authSubtitle');
const authToggleText = document.getElementById('authToggleText');
const authToggleLink = document.getElementById('authToggleLink');

authToggleLink.addEventListener('click', (e) => {
  e.preventDefault();
  isLoginMode = !isLoginMode;
  if (isLoginMode) {
    authSubtitle.textContent = 'Sign in to continue';
    authSubmitBtn.textContent = 'Sign In';
    authToggleText.textContent = "Don't have an account?";
    authToggleLink.textContent = 'Register';
  } else {
    authSubtitle.textContent = 'Create your account';
    authSubmitBtn.textContent = 'Register';
    authToggleText.textContent = 'Already have an account?';
    authToggleLink.textContent = 'Sign In';
  }
  authError.textContent = '';
});

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authError.textContent = '';
  authSubmitBtn.disabled = true;

  const email = authEmail.value.trim();
  const password = authPassword.value;

  try {
    if (isLoginMode) {
      await login(email, password);
      showApp();
    } else {
      await register(email, password);
      // Auto-login after registration
      await login(email, password);
      showApp();
    }
  } catch (err) {
    authError.textContent = err.message;
  } finally {
    authSubmitBtn.disabled = false;
  }
});

// Logout button
document.getElementById('logoutBtn').addEventListener('click', logout);

// --- Init: Try to restore session ---
(async function init() {
  // Try to refresh using HttpOnly cookie (browser sends it automatically)
  const refreshed = await refreshTokens();
  if (refreshed) {
    try {
      const payload = JSON.parse(atob(accessToken.split('.')[1]));
      currentUserEmail = payload.email;
    } catch (e) {}
    showApp();
    return;
  }
  showAuth();
})();

// ============================================================
// EXPENSE TRACKER LOGIC (unchanged except fetch calls use apiFetch)
// ============================================================

let currentImageData = null;
let items = [];

const captureArea = document.getElementById('captureArea');
const cameraBtn = document.getElementById('cameraBtn');
const fileBtn = document.getElementById('fileBtn');
const fileInput = document.getElementById('fileInput');
const scanBtn = document.getElementById('scanBtn');
const progress = document.getElementById('progress');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const parsedItems = document.getElementById('parsedItems');
const itemsList = document.getElementById('itemsList');
const addItemBtn = document.getElementById('addItemBtn');
const saveBtn = document.getElementById('saveBtn');
const storeName = document.getElementById('storeName');
const expensesList = document.getElementById('expensesList');
const totalAmount = document.getElementById('totalAmount');
const cameraModal = document.getElementById('cameraModal');
const cameraVideo = document.getElementById('cameraVideo');
const cameraCanvas = document.getElementById('cameraCanvas');
const snapBtn = document.getElementById('snapBtn');
const closeCameraBtn = document.getElementById('closeCameraBtn');

let cameraStream = null;

// --- Camera ---
cameraBtn.addEventListener('click', async () => {
  if (isNative) {
    try {
      const photo = await CapCamera.getPhoto({
        quality: 85,
        allowEditing: false,
        resultType: 'base64',
        source: 'camera'
      });
      currentImageData = `data:image/${photo.format};base64,${photo.base64String}`;
      captureArea.innerHTML = `<img src="${currentImageData}" alt="Captured receipt">`;
      scanBtn.disabled = false;
    } catch (err) {
      if (err.message !== 'User cancelled photos app') {
        alert('Camera error: ' + err.message);
      }
    }
  } else {
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
      });
      cameraVideo.srcObject = cameraStream;
      cameraModal.classList.add('active');
    } catch (err) {
      alert('Camera not available: ' + err.message);
    }
  }
});

closeCameraBtn.addEventListener('click', stopCamera);

snapBtn.addEventListener('click', () => {
  const ctx = cameraCanvas.getContext('2d');
  cameraCanvas.width = cameraVideo.videoWidth;
  cameraCanvas.height = cameraVideo.videoHeight;
  ctx.drawImage(cameraVideo, 0, 0);
  currentImageData = cameraCanvas.toDataURL('image/jpeg', 0.85);
  captureArea.innerHTML = `<img src="${currentImageData}" alt="Captured receipt">`;
  scanBtn.disabled = false;
  stopCamera();
});

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(t => t.stop());
    cameraStream = null;
  }
  cameraModal.classList.remove('active');
}

// --- File selection ---
fileBtn.addEventListener('click', async () => {
  if (isNative) {
    try {
      const photo = await CapCamera.getPhoto({
        quality: 85,
        allowEditing: false,
        resultType: 'base64',
        source: 'photos'
      });
      currentImageData = `data:image/${photo.format};base64,${photo.base64String}`;
      captureArea.innerHTML = `<img src="${currentImageData}" alt="Receipt">`;
      scanBtn.disabled = false;
    } catch (err) {
      if (err.message !== 'User cancelled photos app') {
        alert('Gallery error: ' + err.message);
      }
    }
  } else {
    fileInput.click();
  }
});
captureArea.addEventListener('click', () => fileBtn.click());

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    currentImageData = ev.target.result;
    captureArea.innerHTML = `<img src="${currentImageData}" alt="Receipt">`;
    scanBtn.disabled = false;
  };
  reader.readAsDataURL(file);
  fileInput.value = '';
});

// --- OCR Scanning ---
scanBtn.addEventListener('click', async () => {
  if (!currentImageData) return;

  scanBtn.disabled = true;
  progress.style.display = 'block';

  try {
    const result = await Tesseract.recognize(currentImageData, 'eng', {
      logger: (m) => {
        if (m.status === 'recognizing text') {
          progressFill.style.width = `${Math.round(m.progress * 100)}%`;
          progressText.textContent = `Scanning... ${Math.round(m.progress * 100)}%`;
        } else {
          progressText.textContent = m.status;
        }
      }
    });

    const text = result.data.text;
    items = parseReceipt(text);
    renderItems();
    parsedItems.style.display = 'block';

    const lines = text.split('\n').filter(l => l.trim().length > 2);
    if (lines.length > 0) storeName.value = lines[0].trim();
  } catch (err) {
    alert('OCR failed: ' + err.message);
  } finally {
    progress.style.display = 'none';
    scanBtn.disabled = false;
  }
});

// --- Receipt Parsing ---
function parseReceipt(text) {
  const lines = text.split('\n').filter(l => l.trim());
  const parsed = [];
  const pricePattern = /\$?\d+\.\d{2}/;

  for (const line of lines) {
    const match = line.match(pricePattern);
    if (match) {
      const price = parseFloat(match[0].replace('$', ''));
      const name = line.substring(0, match.index).trim();
      const lower = name.toLowerCase();

      if (lower.includes('total') || lower.includes('subtotal') ||
          lower.includes('tax') || lower.includes('change') ||
          lower.includes('cash') || lower.includes('card') ||
          lower.includes('visa') || lower.includes('mastercard') ||
          lower.includes('balance')) continue;

      if (name.length > 1 && price > 0 && price < 1000) {
        parsed.push({ name, price });
      }
    }
  }
  return parsed;
}

// --- Item Management ---
function renderItems() {
  itemsList.innerHTML = '';
  items.forEach((item, i) => {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.innerHTML = `
      <input type="text" value="${escapeHtml(item.name)}" data-index="${i}" data-field="name">
      <input type="number" class="price-input" value="${item.price.toFixed(2)}" step="0.01" data-index="${i}" data-field="price">
      <button data-index="${i}" class="remove-item">✕</button>
    `;
    itemsList.appendChild(row);
  });

  itemsList.querySelectorAll('input').forEach(input => {
    input.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.index);
      if (e.target.dataset.field === 'price') items[idx].price = parseFloat(e.target.value) || 0;
      else items[idx].name = e.target.value;
    });
  });

  itemsList.querySelectorAll('.remove-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      items.splice(parseInt(e.target.dataset.index), 1);
      renderItems();
    });
  });
}

addItemBtn.addEventListener('click', () => {
  items.push({ name: '', price: 0 });
  renderItems();
  const inputs = itemsList.querySelectorAll('input[data-field="name"]');
  if (inputs.length) inputs[inputs.length - 1].focus();
});

// --- Save Expense ---
saveBtn.addEventListener('click', async () => {
  if (items.length === 0) return alert('Add at least one item.');

  const expense = {
    store: storeName.value || 'Unknown Store',
    items: items.map(i => ({ name: i.name, price: i.price })),
    total: items.reduce((sum, i) => sum + i.price, 0),
    date: new Date().toISOString(),
    receiptImage: currentImageData || null
  };

  try {
    const res = await apiFetch(`${API_BASE}/expenses`, {
      method: 'POST',
      body: JSON.stringify(expense)
    });
    if (!res.ok) throw new Error(await res.text());

    items = [];
    currentImageData = null;
    captureArea.innerHTML = '<p>Click to select an image or use camera</p>';
    parsedItems.style.display = 'none';
    storeName.value = '';
    scanBtn.disabled = true;

    loadExpenses();
  } catch (err) {
    alert('Save failed: ' + err.message);
  }
});

// --- Load Expenses ---
async function loadExpenses() {
  try {
    const res = await apiFetch(`${API_BASE}/expenses`);
    const data = await res.json();
    const expenses = data.expenses || data;

    if (!expenses.length) {
      expensesList.innerHTML = '<div class="empty-state"><p>📋</p><p>No expenses yet. Scan a receipt to get started.</p></div>';
      totalAmount.textContent = '$0.00';
      return;
    }

    const total = expenses.reduce((sum, e) => sum + (e.total || 0), 0);
    totalAmount.textContent = `$${total.toFixed(2)}`;

    expensesList.innerHTML = expenses.map(e => `
      <div class="expense-card">
        <div class="header">
          <span class="store">${escapeHtml(e.store)}</span>
          <span>
            <span class="date">${formatDate(e.date)}</span>
            <button class="delete-btn" data-id="${e._id}">🗑</button>
          </span>
        </div>
        <div class="items">${(e.items || []).map(i => `${escapeHtml(i.name)} — $${i.price.toFixed(2)}`).join('<br>')}</div>
        <div class="card-total">Total: $${(e.total || 0).toFixed(2)}</div>
      </div>
    `).join('');

    expensesList.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', async (ev) => {
        await apiFetch(`${API_BASE}/expenses/${ev.target.dataset.id}`, { method: 'DELETE' });
        loadExpenses();
      });
    });
  } catch (err) {
    console.error('Failed to load expenses:', err);
  }
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}
