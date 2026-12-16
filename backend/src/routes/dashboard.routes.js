const express = require('express')
const Transaction = require('../models/Transaction')
const authMiddleware = require('../middleware/auth.middleware')

const router = express.Router()
router.use(authMiddleware)

function monthBounds(monthValue) {
  const now = new Date()
  const parts = String(monthValue || '').match(/^(\d{4})-(\d{2})$/)
  const year = parts ? Number(parts[1]) : now.getUTCFullYear()
  const month = parts ? Number(parts[2]) - 1 : now.getUTCMonth()
  const start = new Date(Date.UTC(year, month, 1))
  const end = new Date(Date.UTC(year, month + 1, 1))
  return { start, end, year, month }
}

function monthLabel(date) {
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    timeZone: 'UTC',
  }).format(date)
}

router.get('/summary', async (req, res, next) => {
  try {
    const monthBoundsValue = monthBounds(req.query.month)
    const yearPeriod = req.query.period === 'year'
    let { start, end, year, month } = monthBoundsValue
    if (yearPeriod) {
      start = new Date(Date.UTC(year, 0, 1))
      end = new Date(Date.UTC(year + 1, 0, 1))
    }
    const currentMonthBounds = monthBounds(req.query.month)
    const userId = req.user._id

    const [allTransactions, periodTransactions, currentMonthTransactions, previousMonthTransactions] =
      await Promise.all([
        Transaction.find({ userId }).lean(),
        Transaction.find({
          userId,
          date: { $gte: start, $lt: end },
        }).lean(),
        Transaction.find({
          userId,
          date: { $gte: currentMonthBounds.start, $lt: currentMonthBounds.end },
        }).lean(),
        Transaction.find({
          userId,
          date: {
            $gte: new Date(Date.UTC(currentMonthBounds.year, currentMonthBounds.month - 1, 1)),
            $lt: currentMonthBounds.start,
          },
        }).lean(),
      ])

    const sum = (items, type) =>
      items
        .filter((item) => item.type === type)
        .reduce((total, item) => total + item.amount, 0)

    const totalIncome = sum(periodTransactions, 'income')
    const totalExpenses = sum(periodTransactions, 'expense')
    const allIncome = sum(allTransactions, 'income')
    const allExpenses = sum(allTransactions, 'expense')
    const currentMonthExpenses = sum(currentMonthTransactions, 'expense')
    const previousMonthExpenses = sum(previousMonthTransactions, 'expense')

    const categoryMap = new Map()
    periodTransactions
      .filter((item) => item.type === 'expense')
      .forEach((item) => {
        categoryMap.set(item.category, (categoryMap.get(item.category) || 0) + item.amount)
      })

    const spendingByCategory = Array.from(categoryMap.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        percentage: totalExpenses ? Math.round((amount / totalExpenses) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount)

    const monthChange =
      previousMonthExpenses > 0
        ? Math.round(((currentMonthExpenses - previousMonthExpenses) / previousMonthExpenses) * 100)
        : currentMonthExpenses > 0
          ? 100
          : 0

    res.json({
      currency: req.user.currency || 'INR',
      period: {
        month: `${year}-${String(month + 1).padStart(2, '0')}`,
        start,
        end,
      },
      totals: {
        balance: allIncome - allExpenses,
        income: totalIncome,
        expenses: totalExpenses,
        thisMonth: currentMonthExpenses,
      },
      changes: {
        income: 0,
        expenses: monthChange,
        thisMonth: monthChange,
      },
      spendingByCategory,
    })
  } catch (error) {
    next(error)
  }
})

router.get('/trends', async (req, res, next) => {
  try {
    const periods = Number(req.query.periods) || 6
    const count = Math.min(Math.max(periods, 1), 12)
    const now = new Date()
    const months = []

    for (let offset = count - 1; offset >= 0; offset -= 1) {
      const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1))
      const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1))
      months.push({ start, end, name: monthLabel(start) })
    }

    const transactions = await Transaction.find({
      userId: req.user._id,
      date: { $gte: months[0].start, $lt: months[months.length - 1].end },
    }).lean()

    const trend = months.map((month) => {
      const monthTransactions = transactions.filter(
        (item) => new Date(item.date) >= month.start && new Date(item.date) < month.end,
      )
      return {
        name: month.name,
        income: monthTransactions
          .filter((item) => item.type === 'income')
          .reduce((total, item) => total + item.amount, 0),
        expenses: monthTransactions
          .filter((item) => item.type === 'expense')
          .reduce((total, item) => total + item.amount, 0),
      }
    })

    const recentTransactions = await Transaction.find({ userId: req.user._id })
      .sort({ date: -1 })
      .limit(5)
      .lean()

    res.json({ trend, recentTransactions })
  } catch (error) {
    next(error)
  }
})

module.exports = router
