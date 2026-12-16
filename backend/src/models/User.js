const mongoose = require('mongoose')

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    profilePhoto: { type: String, default: '' },
    bio: { type: String, trim: true, maxlength: 500, default: '' },
    currency: { type: String, default: 'INR' },
    notificationPreferences: {
      inApp: { type: Boolean, default: true },
    },
  },
  { timestamps: true },
)

module.exports = mongoose.model('User', userSchema)
