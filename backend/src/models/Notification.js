const mongoose = require('mongoose')

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['warning', 'exceeded'], required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
    relatedBudgetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Budget' },
  },
  { timestamps: true },
)

module.exports = mongoose.model('Notification', notificationSchema)
