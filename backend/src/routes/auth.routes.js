const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const authMiddleware = require('../middleware/auth.middleware')

const router = express.Router()
const attempts = new Map()

function authLimiter(req, res, next) {
  const key = req.ip
  const now = Date.now()
  const record = attempts.get(key)

  if (!record || record.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 })
    return next()
  }

  if (record.count >= 20) {
    return res.status(429).json({ message: 'Too many attempts. Please try again later.' })
  }

  record.count += 1
  return next()
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    profilePhoto: user.profilePhoto,
    bio: user.bio,
    currency: user.currency,
  }
}

function createToken(user) {
  return jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: '7d' })
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim()
    const email = String(req.body.email || '').trim().toLowerCase()
    const password = String(req.body.password || '')
    const confirmPassword = String(req.body.confirmPassword || '')

    if (name.length < 2) {
      return res.status(400).json({ message: 'Name must be at least 2 characters.' })
    }
    if (!validateEmail(email)) {
      return res.status(400).json({ message: 'Enter a valid email address.' })
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' })
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' })
    }

    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists.' })
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const user = await User.create({ name, email, passwordHash })
    const token = createToken(user)

    return res.status(201).json({ token, user: publicUser(user) })
  } catch (error) {
    return next(error)
  }
})

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase()
    const password = String(req.body.password || '')

    if (!validateEmail(email) || !password) {
      return res.status(400).json({ message: 'Enter a valid email and password.' })
    }

    const user = await User.findOne({ email }).select('+passwordHash')
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' })
    }

    const matches = await bcrypt.compare(password, user.passwordHash)
    if (!matches) {
      return res.status(401).json({ message: 'Invalid email or password.' })
    }

    const token = createToken(user)
    return res.json({ token, user: publicUser(user) })
  } catch (error) {
    return next(error)
  }
})

router.get('/me', authMiddleware, (req, res) => {
  res.json({ user: publicUser(req.user) })
})

router.post('/logout', authMiddleware, (req, res) => {
  res.json({ message: 'Signed out successfully.' })
})

module.exports = router
