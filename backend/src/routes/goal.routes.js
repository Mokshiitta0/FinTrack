const express = require('express')
const mongoose = require('mongoose')
const SavingsGoal = require('../models/SavingsGoal')
const authMiddleware = require('../middleware/auth.middleware')

const router = express.Router()
router.use(authMiddleware)

function validateGoal(body) {
  const name = String(body.name || '').trim()
  const targetAmount = Number(body.targetAmount)
  const savedAmount = Number(body.savedAmount)

  if (!name) return 'Goal name is required.'
  if (!Number.isFinite(targetAmount) || targetAmount <= 0) return 'Target amount must be greater than zero.'
  if (!Number.isFinite(savedAmount) || savedAmount < 0) return 'Saved amount cannot be negative.'
  return null
}

function goalPayload(body) {
  return {
    name: String(body.name).trim(),
    targetAmount: Number(body.targetAmount),
    savedAmount: Number(body.savedAmount),
    targetDate: body.targetDate ? new Date(body.targetDate) : null,
    notes: String(body.notes || '').trim(),
  }
}

router.get('/', async (req, res, next) => {
  try {
    const goals = await SavingsGoal.find({ userId: req.user._id }).sort({ createdAt: -1 }).lean()
    const result = goals.map((goal) => {
      const savedAmount = Number(goal.savedAmount) || 0
      const targetAmount = Number(goal.targetAmount) || 0
      const percentage = targetAmount > 0 ? Math.round((savedAmount / targetAmount) * 100) : 0
      return {
        ...goal,
        remainingAmount: Math.max(targetAmount - savedAmount, 0),
        percentage: Math.min(percentage, 100),
        completed: savedAmount >= targetAmount,
      }
    })
    res.json({ goals: result })
  } catch (error) {
    next(error)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const validationError = validateGoal(req.body)
    if (validationError) return res.status(400).json({ message: validationError })
    const goal = await SavingsGoal.create({ ...goalPayload(req.body), userId: req.user._id })
    return res.status(201).json({ goal })
  } catch (error) {
    return next(error)
  }
})

router.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Savings goal not found.' })
    }
    const validationError = validateGoal(req.body)
    if (validationError) return res.status(400).json({ message: validationError })
    const goal = await SavingsGoal.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      goalPayload(req.body),
      { new: true, runValidators: true },
    )
    if (!goal) return res.status(404).json({ message: 'Savings goal not found.' })
    return res.json({ goal })
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Savings goal not found.' })
    }
    const goal = await SavingsGoal.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    })
    if (!goal) return res.status(404).json({ message: 'Savings goal not found.' })
    return res.json({ message: 'Savings goal deleted.' })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
