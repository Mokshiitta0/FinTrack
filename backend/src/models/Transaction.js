const mongoose = require('mongoose')

const transactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, required: true, min: 0.01 },
    type: { type: String, enum: ['income', 'expense'], required: true },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    date: { type: Date, required: true },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    isRecurring: { type: Boolean, default: false },
    recurrenceFrequency: {
      type: String,
      enum: ['weekly', 'monthly', 'yearly', null],
      default: null,
    },
    nextDueDate: { type: Date, default: null },
  },
  { timestamps: true },
)

transactionSchema.index({ userId: 1, date: -1 })

module.exports = mongoose.model('Transaction', transactionSchema)
