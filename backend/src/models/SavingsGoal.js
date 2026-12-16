const mongoose = require('mongoose')

const savingsGoalSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    targetAmount: { type: Number, required: true, min: 0.01 },
    savedAmount: { type: Number, required: true, min: 0, default: 0 },
    targetDate: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
)

module.exports = mongoose.model('SavingsGoal', savingsGoalSchema)
