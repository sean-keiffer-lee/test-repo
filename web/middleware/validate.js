/**
 * Input validation middleware for expense creation.
 */
function validateExpense(req, res, next) {
  const { store, items, total } = req.body;

  // Store name
  if (store && typeof store !== 'string') {
    return res.status(400).json({ error: 'store must be a string' });
  }
  if (store && store.length > 200) {
    return res.status(400).json({ error: 'store name too long (max 200 chars)' });
  }

  // Items array
  if (!items || !Array.isArray(items)) {
    return res.status(400).json({ error: 'items must be an array' });
  }
  if (items.length === 0) {
    return res.status(400).json({ error: 'items cannot be empty' });
  }
  if (items.length > 100) {
    return res.status(400).json({ error: 'too many items (max 100)' });
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item.name || typeof item.name !== 'string') {
      return res.status(400).json({ error: `items[${i}].name must be a non-empty string` });
    }
    if (item.name.length > 200) {
      return res.status(400).json({ error: `items[${i}].name too long (max 200 chars)` });
    }
    if (typeof item.price !== 'number' || item.price < 0 || item.price > 99999) {
      return res.status(400).json({ error: `items[${i}].price must be a number between 0 and 99999` });
    }
  }

  // Total
  if (total !== undefined && (typeof total !== 'number' || total < 0)) {
    return res.status(400).json({ error: 'total must be a non-negative number' });
  }

  // Sanitize receipt image size (max 5MB base64)
  if (req.body.receiptImage && req.body.receiptImage.length > 7 * 1024 * 1024) {
    return res.status(400).json({ error: 'receiptImage too large (max ~5MB)' });
  }

  next();
}

module.exports = { validateExpense };
