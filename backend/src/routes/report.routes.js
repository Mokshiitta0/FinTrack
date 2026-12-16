const express = require('express')
const PDFDocument = require('pdfkit')
const Transaction = require('../models/Transaction')
const authMiddleware = require('../middleware/auth.middleware')

const router = express.Router()
router.use(authMiddleware)

function periodBounds(req) {
  const monthMatch = String(req.query.month || '').match(/^(\d{4})-(\d{2})$/)
  const yearMatch = String(req.query.year || '').match(/^(\d{4})$/)

  if (monthMatch) {
    const year = Number(monthMatch[1])
    const month = Number(monthMatch[2])
    if (month >= 1 && month <= 12) {
      return {
        start: new Date(Date.UTC(year, month - 1, 1)),
        end: new Date(Date.UTC(year, month, 1)),
        label: `${year}-${String(month).padStart(2, '0')}`,
        type: 'monthly',
      }
    }
  }

  if (yearMatch) {
    const year = Number(yearMatch[1])
    return {
      start: new Date(Date.UTC(year, 0, 1)),
      end: new Date(Date.UTC(year + 1, 0, 1)),
      label: String(year),
      type: 'yearly',
    }
  }

  const now = new Date()
  const year = now.getUTCFullYear()
  const month = now.getUTCMonth()
  return {
    start: new Date(Date.UTC(year, month, 1)),
    end: new Date(Date.UTC(year, month + 1, 1)),
    label: `${year}-${String(month + 1).padStart(2, '0')}`,
    type: 'monthly',
  }
}

async function reportData(req) {
  const period = periodBounds(req)
  const transactions = await Transaction.find({
    userId: req.user._id,
    date: { $gte: period.start, $lt: period.end },
  }).sort({ date: -1 }).lean()

  const income = transactions
    .filter((item) => item.type === 'income')
    .reduce((total, item) => total + item.amount, 0)
  const expenses = transactions
    .filter((item) => item.type === 'expense')
    .reduce((total, item) => total + item.amount, 0)

  const categories = new Map()
  transactions
    .filter((item) => item.type === 'expense')
    .forEach((item) => {
      categories.set(item.category, (categories.get(item.category) || 0) + item.amount)
    })

  return {
    period,
    currency: req.user.currency || 'INR',
    totals: {
      income,
      expenses,
      net: income - expenses,
    },
    categoryBreakdown: Array.from(categories.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount),
    transactions,
  }
}

router.get('/', async (req, res, next) => {
  try {
    const report = await reportData(req)
    res.json({ report })
  } catch (error) {
    next(error)
  }
})

router.get('/export/csv', async (req, res, next) => {
  try {
    const report = await reportData(req)
    const rows = [
      ['Title', 'Amount', 'Type', 'Category', 'Date', 'Notes'],
      ...report.transactions.map((item) => [
        item.title,
        item.amount,
        item.type,
        item.category,
        new Date(item.date).toISOString().slice(0, 10),
        item.notes || '',
      ]),
    ]
    const csv = rows
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\r\n')
    const prefix = report.period.type === 'monthly' ? 'Monthly' : 'Yearly'
    const filename = `FinTrack-${prefix}-Report-${report.period.label}.csv`
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    res.send(`\ufeff${csv}`)
  } catch (error) {
    next(error)
  }
})

router.get('/export/pdf', async (req, res, next) => {
  try {
    const report = await reportData(req)
    const prefix = report.period.type === 'monthly' ? 'Monthly' : 'Yearly'
    const filename = `FinTrack-${prefix}-Report-${report.period.label}.pdf`

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)

    const document = new PDFDocument({ margin: 48 })
    document.pipe(res)
    document.fontSize(20).fillColor('#079B63').text('FinTrack Financial Report')
    document.moveDown()
    document.fontSize(12).fillColor('#18212F').text(`${prefix} Report · ${report.period.label}`)
    document.text(`Currency: ${report.currency}`)
    document.moveDown()
    document.fontSize(14).text('Summary')
    document.fontSize(12).text(`Total Income: ${report.currency} ${report.totals.income.toFixed(2)}`)
    document.text(`Total Expenses: ${report.currency} ${report.totals.expenses.toFixed(2)}`)
    document.text(`Net Balance/Change: ${report.currency} ${report.totals.net.toFixed(2)}`)

    document.moveDown()
    document.fontSize(14).text('Category Breakdown')
    if (report.categoryBreakdown.length === 0) {
      document.fontSize(11).text('No expense categories for this period.')
    } else {
      report.categoryBreakdown.forEach((category) => {
        document.fontSize(11).text(`${category.name}: ${report.currency} ${category.amount.toFixed(2)}`)
      })
    }

    document.moveDown()
    document.fontSize(14).text('Transaction Summary')
    if (report.transactions.length === 0) {
      document.fontSize(11).text('No transactions for this period.')
    } else {
      report.transactions.forEach((item) => {
        const sign = item.type === 'income' ? '+' : '-'
        document.fontSize(10).text(
          `${new Date(item.date).toISOString().slice(0, 10)} · ${item.title} · ${item.category} · ${sign}${report.currency} ${item.amount.toFixed(2)}`,
        )
      })
    }

    document.end()
  } catch (error) {
    next(error)
  }
})

module.exports = router
