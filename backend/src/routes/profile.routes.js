const express = require('express')
const authMiddleware = require('../middleware/auth.middleware')

const router = express.Router()
router.use(authMiddleware)

function publicProfile(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    profilePhoto: user.profilePhoto,
    bio: user.bio,
    currency: user.currency,
    notificationPreferences: user.notificationPreferences,
  }
}

router.get('/', (req, res) => {
  res.json({ profile: publicProfile(req.user) })
})

router.patch('/', async (req, res, next) => {
  try {
    const name = req.body.name === undefined ? req.user.name : String(req.body.name).trim()
    const email = req.body.email === undefined ? req.user.email : String(req.body.email).trim().toLowerCase()
    const bio = req.body.bio === undefined ? req.user.bio : String(req.body.bio).trim()
    const currency = req.body.currency === undefined ? req.user.currency : String(req.body.currency).trim().toUpperCase()

    if (name.length < 2) {
      return res.status(400).json({ message: 'Name must be at least 2 characters.' })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Enter a valid email address.' })
    }
    if (bio.length > 500) {
      return res.status(400).json({ message: 'Bio must be 500 characters or fewer.' })
    }
    if (!['INR', 'USD', 'EUR', 'GBP'].includes(currency)) {
      return res.status(400).json({ message: 'Choose a supported currency.' })
    }

    const existing = await req.user.constructor.findOne({ email, _id: { $ne: req.user._id } })
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' })
    }

    req.user.name = name
    req.user.email = email
    req.user.bio = bio
    req.user.currency = currency

    if (req.body.notificationPreferences) {
      req.user.notificationPreferences = {
        ...req.user.notificationPreferences.toObject?.(),
        ...req.body.notificationPreferences,
      }
    }

    await req.user.save()
    return res.json({ profile: publicProfile(req.user) })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
