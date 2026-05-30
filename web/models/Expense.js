const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 }
}, { _id: false });

const expenseSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  store: { type: String, default: 'Unknown Store', trim: true },
  items: [itemSchema],
  total: { type: Number, required: true, min: 0 },
  date: { type: Date, default: Date.now },
  receiptImage: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Expense', expenseSchema);
