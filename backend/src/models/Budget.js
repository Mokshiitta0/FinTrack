const mongoose = require('mongoose')

const budgetSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, required: true, min: 0.01 },
    period: { type: String, enum: ['monthly'], default: 'monthly' },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true },
    category: { type: String, trim: true, maxlength: 60, default: null },
    warningThreshold: { type: Number, min: 1, max: 100, default: 80 },
  },
  { timestamps: true },
)

budgetSchema.index({ userId: 1, month: 1, year: 1 })

module.exports = mongoose.model('Budget', budgetSchema)
