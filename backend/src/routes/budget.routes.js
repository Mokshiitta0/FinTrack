const express = require('express')
const mongoose = require('mongoose')
const Budget = require('../models/Budget')
const Transaction = require('../models/Transaction')
const Notification = require('../models/Notification')
const authMiddleware = require('../middleware/auth.middleware')

const router = express.Router()
router.use(authMiddleware)

function validateBudget(body) {
  const amount = Number(body.amount)
  const month = Number(body.month)
  const year = Number(body.year)
  const warningThreshold = Number(body.warningThreshold ?? 80)
  const name = String(body.name || '').trim()

  if (!name) return 'Budget name is required.'
  if (!Number.isFinite(amount) || amount <= 0) return 'Budget amount must be greater than zero.'
  if (!Number.isInteger(month) || month < 1 || month > 12) return 'Choose a valid month.'
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return 'Choose a valid year.'
  if (!Number.isFinite(warningThreshold) || warningThreshold < 1 || warningThreshold > 100) {
    return 'Warning threshold must be between 1 and 100.'
  }
  return null
}

function payload(body) {
  return {
    name: String(body.name).trim(),
    amount: Number(body.amount),
    period: 'monthly',
    month: Number(body.month),
    year: Number(body.year),
    category: body.category ? String(body.category).trim() : null,
    warningThreshold: Number(body.warningThreshold ?? 80),
  }
}

async function createBudgetAlert(budget, status, spent, user) {
  if (user.notificationPreferences?.inApp === false) return
  const eventType = status === 'exceeded' ? 'exceeded' : 'warning'
  const existing = await Notification.findOne({
    userId: budget.userId,
    relatedBudgetId: budget._id,
    type: eventType,
  })
  if (existing) return

  const label = budget.category ? `${budget.category} budget` : 'Overall budget'
  await Notification.create({
    userId: budget.userId,
    type: eventType,
    title: status === 'exceeded' ? 'Budget exceeded' : 'Budget near limit',
    message: `${label} "${budget.name}" for ${budget.month}/${budget.year} has reached ${Math.round((spent / budget.amount) * 100)}%.`,
    relatedBudgetId: budget._id,
  })
}

router.get('/', async (req, res, next) => {
  try {
    const month = Number(req.query.month) || new Date().getMonth() + 1
    const year = Number(req.query.year) || new Date().getFullYear()
    const start = new Date(Date.UTC(year, month - 1, 1))
    const end = new Date(Date.UTC(year, month, 1))

    const budgets = await Budget.find({ userId: req.user._id, month, year }).lean()
    const result = []

    for (const budget of budgets) {
      const filter = {
        userId: req.user._id,
        type: 'expense',
        date: { $gte: start, $lt: end },
      }
      if (budget.category) filter.category = budget.category

      const transactions = await Transaction.find(filter).lean()
      const spent = transactions.reduce((total, item) => {
        const amount = Number(item.amount)
        return total + (Number.isFinite(amount) ? amount : 0)
      }, 0)
      const remaining = Number(budget.amount) - spent
      const percentage = budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0
      const status =
        spent > budget.amount
          ? 'exceeded'
          : percentage >= budget.warningThreshold
            ? 'warning'
            : 'normal'

      if (status === 'warning') await createBudgetAlert(budget, 'warning', spent, req.user)
      if (status === 'exceeded') await createBudgetAlert(budget, 'exceeded', spent, req.user)

      result.push({ ...budget, spent, remaining, percentage, status })
    }

    res.json({ budgets: result })
  } catch (error) {
    next(error)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const validationError = validateBudget(req.body)
    if (validationError) return res.status(400).json({ message: validationError })

    const budget = await Budget.create({ ...payload(req.body), userId: req.user._id })
    return res.status(201).json({ budget })
  } catch (error) {
    return next(error)
  }
})

router.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Budget not found.' })
    }
    const validationError = validateBudget(req.body)
    if (validationError) return res.status(400).json({ message: validationError })

    const budget = await Budget.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      payload(req.body),
      { new: true, runValidators: true },
    )
    if (!budget) return res.status(404).json({ message: 'Budget not found.' })
    return res.json({ budget })
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Budget not found.' })
    }
    const budget = await Budget.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    })
    if (!budget) return res.status(404).json({ message: 'Budget not found.' })
    await Notification.deleteMany({ relatedBudgetId: budget._id, userId: req.user._id })
    return res.json({ message: 'Budget deleted.' })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
