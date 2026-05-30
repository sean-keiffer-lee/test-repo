// Tesseract.js loaded via CDN in a worker
const Tesseract = require('tesseract.js');

let currentImageData = null;
let items = [];

// DOM elements
const captureArea = document.getElementById('captureArea');
const cameraBtn = document.getElementById('cameraBtn');
const fileBtn = document.getElementById('fileBtn');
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

// Camera elements
const cameraModal = document.getElementById('cameraModal');
const cameraVideo = document.getElementById('cameraVideo');
const cameraCanvas = document.getElementById('cameraCanvas');
const snapBtn = document.getElementById('snapBtn');
const closeCameraBtn = document.getElementById('closeCameraBtn');

let cameraStream = null;

// --- Camera ---
cameraBtn.addEventListener('click', async () => {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    cameraVideo.srcObject = cameraStream;
    cameraModal.classList.add('active');
  } catch (err) {
    alert('Camera not available: ' + err.message);
  }
});

closeCameraBtn.addEventListener('click', () => {
  stopCamera();
});

snapBtn.addEventListener('click', () => {
  const ctx = cameraCanvas.getContext('2d');
  cameraCanvas.width = cameraVideo.videoWidth;
  cameraCanvas.height = cameraVideo.videoHeight;
  ctx.drawImage(cameraVideo, 0, 0);
  
  currentImageData = cameraCanvas.toDataURL('image/png');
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
  const result = await window.api.selectImage();
  if (result) {
    currentImageData = `data:image/png;base64,${result.data}`;
    captureArea.innerHTML = `<img src="${currentImageData}" alt="Receipt">`;
    scanBtn.disabled = false;
  }
});

captureArea.addEventListener('click', () => fileBtn.click());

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
    
    // Try to extract store name from first line
    const lines = text.split('\n').filter(l => l.trim());
    if (lines.length > 0) {
      storeName.value = lines[0].trim();
    }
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
  
  // Look for lines with a price pattern (e.g., "Item Name    $3.99" or "Item Name 3.99")
  const pricePattern = /\$?\d+\.\d{2}/;
  
  for (const line of lines) {
    const match = line.match(pricePattern);
    if (match) {
      const price = parseFloat(match[0].replace('$', ''));
      const name = line.substring(0, match.index).trim();
      
      // Skip lines that look like totals, tax, subtotals
      const lowerName = name.toLowerCase();
      if (lowerName.includes('total') || lowerName.includes('subtotal') || 
          lowerName.includes('tax') || lowerName.includes('change') ||
          lowerName.includes('cash') || lowerName.includes('card') ||
          lowerName.includes('visa') || lowerName.includes('mastercard')) {
        continue;
      }
      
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
  
  // Event delegation
  itemsList.querySelectorAll('input').forEach(input => {
    input.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.index);
      const field = e.target.dataset.field;
      if (field === 'price') {
        items[idx].price = parseFloat(e.target.value) || 0;
      } else {
        items[idx].name = e.target.value;
      }
    });
  });
  
  itemsList.querySelectorAll('.remove-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt(e.target.dataset.index);
      items.splice(idx, 1);
      renderItems();
    });
  });
}

addItemBtn.addEventListener('click', () => {
  items.push({ name: '', price: 0 });
  renderItems();
  // Focus the new name input
  const inputs = itemsList.querySelectorAll('input[data-field="name"]');
  if (inputs.length > 0) inputs[inputs.length - 1].focus();
});

// --- Save Expense ---
saveBtn.addEventListener('click', async () => {
  if (items.length === 0) {
    alert('Add at least one item.');
    return;
  }
  
  const expense = {
    store: storeName.value || 'Unknown Store',
    items: items.map(i => ({ name: i.name, price: i.price })),
    total: items.reduce((sum, i) => sum + i.price, 0),
    date: new Date().toISOString()
  };
  
  await window.api.saveExpense(expense);
  
  // Reset scanner
  items = [];
  currentImageData = null;
  captureArea.innerHTML = '<p>Click to select an image or use camera</p>';
  parsedItems.style.display = 'none';
  storeName.value = '';
  scanBtn.disabled = true;
  
  loadExpenses();
});

// --- Expense List ---
async function loadExpenses() {
  const expenses = await window.api.getExpenses();
  
  if (expenses.length === 0) {
    expensesList.innerHTML = '<div class="empty-state"><p>📋</p><p>No expenses yet. Scan a receipt to get started.</p></div>';
    totalAmount.textContent = '$0.00';
    return;
  }
  
  const total = expenses.reduce((sum, e) => sum + (e.total || 0), 0);
  totalAmount.textContent = `$${total.toFixed(2)}`;
  
  // Sort by date descending
  expenses.sort((a, b) => new Date(b.date) - new Date(a.date));
  
  expensesList.innerHTML = expenses.map(e => `
    <div class="expense-card">
      <div class="header">
        <span class="store">${escapeHtml(e.store)}</span>
        <span>
          <span class="date">${formatDate(e.date)}</span>
          <button class="delete-btn" data-id="${e.id}">🗑</button>
        </span>
      </div>
      <div class="items">${(e.items || []).map(i => `${escapeHtml(i.name)} — $${i.price.toFixed(2)}`).join('<br>')}</div>
      <div class="card-total">Total: $${(e.total || 0).toFixed(2)}</div>
    </div>
  `).join('');
  
  // Delete handlers
  expensesList.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', async (ev) => {
      const id = ev.target.dataset.id;
      await window.api.deleteExpense(id);
      loadExpenses();
    });
  });
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}

// Initial load
loadExpenses();
