const express = require('express');
const multer = require('multer');
const Expense = require('../models/Expense');

const router = express.Router();

// Multer config for receipt uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files allowed'), false);
  }
});

// GET /api/expenses — paginated, scoped to user
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = { userId: req.user.id };

    const [expenses, total] = await Promise.all([
      Expense.find(filter)
        .sort({ date: -1 })
        .skip(skip)
        .limit(limit)
        .select('-receiptImage')
        .lean(),
      Expense.countDocuments(filter)
    ]);

    res.json({ expenses, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch expenses' });
  }
});

// GET /api/expenses/summary — totals, scoped to user
router.get('/summary', async (req, res) => {
  try {
    const mongoose = require('mongoose');
    const result = await Expense.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(req.user.id) } },
      { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } }
    ]);
    res.json(result[0] || { total: 0, count: 0 });
  } catch (err) {
    res.status(500).json({ error: 'Failed to get summary' });
  }
});

// GET /api/expenses/:id — single expense, scoped to user
router.get('/:id', async (req, res) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'Invalid ID format' });
    }
    const expense = await Expense.findOne({
      _id: req.params.id,
      userId: req.user.id
    }).lean();
    if (!expense) return res.status(404).json({ error: 'Not found' });
    res.json(expense);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch expense' });
  }
});

// POST /api/expenses — create expense, assign to user
router.post('/', async (req, res) => {
  try {
    const { store, items, total, date, receiptImage } = req.body;
    const expense = await Expense.create({
      userId: req.user.id,
      store,
      items,
      total,
      date,
      receiptImage
    });
    res.status(201).json({
      _id: expense._id,
      store: expense.store,
      items: expense.items,
      total: expense.total,
      date: expense.date
    });
  } catch (err) {
    res.status(400).json({ error: 'Failed to create expense' });
  }
});

// POST /api/expenses/upload — upload receipt image
router.post('/upload', upload.single('receipt'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const base64 = req.file.buffer.toString('base64');
  const dataUri = `data:${req.file.mimetype};base64,${base64}`;
  res.json({ image: dataUri });
});

// DELETE /api/expenses/:id — scoped to user
router.delete('/:id', async (req, res) => {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: 'Invalid ID format' });
    }
    const result = await Expense.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });
    if (!result) return res.status(404).json({ error: 'Not found' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete expense' });
  }
});

module.exports = router;
