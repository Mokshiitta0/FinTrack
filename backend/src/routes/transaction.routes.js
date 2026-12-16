const express = require('express')
const mongoose = require('mongoose')
const Transaction = require('../models/Transaction')
const authMiddleware = require('../middleware/auth.middleware')

const router = express.Router()
router.use(authMiddleware)

function validateTransaction(body) {
  const title = String(body.title || '').trim()
  const amount = Number(body.amount)
  const type = body.type
  const category = String(body.category || '').trim()
  const date = body.date ? new Date(body.date) : null
  const isRecurring = Boolean(body.isRecurring)
  const recurrenceFrequency = body.recurrenceFrequency || null
  const nextDueDate = body.nextDueDate ? new Date(body.nextDueDate) : null

  if (!title) return 'Title is required.'
  if (!Number.isFinite(amount) || amount <= 0) return 'Amount must be greater than zero.'
  if (!['income', 'expense'].includes(type)) return 'Type must be income or expense.'
  if (!category) return 'Category is required.'
  if (!date || Number.isNaN(date.getTime())) return 'Date is required.'

  if (isRecurring && !['weekly', 'monthly', 'yearly'].includes(recurrenceFrequency)) {
    return 'Choose a valid recurrence frequency.'
  }
  if (isRecurring && (!nextDueDate || Number.isNaN(nextDueDate.getTime()))) {
    return 'Next due date is required for recurring transactions.'
  }

  return null
}

function transactionPayload(body) {
  const isRecurring = Boolean(body.isRecurring)
  return {
    title: String(body.title).trim(),
    amount: Number(body.amount),
    type: body.type,
    category: String(body.category).trim(),
    date: new Date(body.date),
    notes: String(body.notes || '').trim(),
    isRecurring,
    recurrenceFrequency: isRecurring ? body.recurrenceFrequency : null,
    nextDueDate: isRecurring && body.nextDueDate ? new Date(body.nextDueDate) : null,
  }
}

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1)
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100)
    const filter = { userId: req.user._id }

    if (req.query.search) {
      const search = String(req.query.search).trim()
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { notes: { $regex: search, $options: 'i' } },
      ]
    }
    if (['income', 'expense'].includes(req.query.type)) {
      filter.type = req.query.type
    }
    if (req.query.category) {
      filter.category = req.query.category
    }
    if (req.query.from || req.query.to) {
      filter.date = {}
      if (req.query.from) filter.date.$gte = new Date(req.query.from)
      if (req.query.to) {
        const to = new Date(req.query.to)
        to.setHours(23, 59, 59, 999)
        filter.date.$lte = to
      }
    }

    const sort = req.query.sort === 'amount' ? { amount: -1 } : { date: -1 }
    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Transaction.countDocuments(filter),
    ])

    res.json({
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (error) {
    next(error)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const validationError = validateTransaction(req.body)
    if (validationError) return res.status(400).json({ message: validationError })

    const transaction = await Transaction.create({
      ...transactionPayload(req.body),
      userId: req.user._id,
    })
    return res.status(201).json({ transaction })
  } catch (error) {
    return next(error)
  }
})

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Transaction not found.' })
    }
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      userId: req.user._id,
    })
    if (!transaction) return res.status(404).json({ message: 'Transaction not found.' })
    return res.json({ transaction })
  } catch (error) {
    return next(error)
  }
})

router.patch('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Transaction not found.' })
    }
    const validationError = validateTransaction(req.body)
    if (validationError) return res.status(400).json({ message: validationError })

    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      transactionPayload(req.body),
      { new: true, runValidators: true },
    )
    if (!transaction) return res.status(404).json({ message: 'Transaction not found.' })
    return res.json({ transaction })
  } catch (error) {
    return next(error)
  }
})

router.post('/recurring/generate', async (req, res, next) => {
  try {
    const now = new Date()
    const recurring = await Transaction.find({
      userId: req.user._id,
      isRecurring: true,
      nextDueDate: { $lte: now },
    }).lean()

    let generated = 0
    for (const source of recurring) {
      const nextDueDate = new Date(source.nextDueDate)
      if (source.recurrenceFrequency === 'weekly') nextDueDate.setUTCDate(nextDueDate.getUTCDate() + 7)
      if (source.recurrenceFrequency === 'monthly') nextDueDate.setUTCMonth(nextDueDate.getUTCMonth() + 1)
      if (source.recurrenceFrequency === 'yearly') nextDueDate.setUTCFullYear(nextDueDate.getUTCFullYear() + 1)

      const updated = await Transaction.updateOne(
        {
          _id: source._id,
          userId: req.user._id,
          isRecurring: true,
          nextDueDate: source.nextDueDate,
        },
        { nextDueDate },
      )

      if (updated.modifiedCount === 1) {
        await Transaction.create({
          userId: req.user._id,
          title: source.title,
          amount: source.amount,
          type: source.type,
          category: source.category,
          date: now,
          notes: source.notes,
          isRecurring: false,
          recurrenceFrequency: null,
          nextDueDate: null,
        })
        generated += 1
      }
    }

    return res.json({ generated })
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Transaction not found.' })
    }
    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    })
    if (!transaction) return res.status(404).json({ message: 'Transaction not found.' })
    return res.json({ message: 'Transaction deleted.' })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
