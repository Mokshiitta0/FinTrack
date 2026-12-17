const express = require('express')
const cors = require('cors')
const morgan = require('morgan')
const authRoutes = require('./routes/auth.routes')
const transactionRoutes = require('./routes/transaction.routes')
const dashboardRoutes = require('./routes/dashboard.routes')
const budgetRoutes = require('./routes/budget.routes')
const notificationRoutes = require('./routes/notification.routes')
const goalRoutes = require('./routes/goal.routes')
const reportRoutes = require('./routes/report.routes')
const profileRoutes = require('./routes/profile.routes')
const { notFound, errorHandler } = require('./middleware/error.middleware')

const app = express()
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true)
      } else {
        callback(new Error('Origin not allowed'))
      }
    },
  }),
)
app.use(express.json({ limit: '1mb' }))
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))

app.get('/', (req, res) => {
  res.json({ status: 'FinTrack API running' })
})
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})
app.use('/api/auth', authRoutes)
app.use('/api/transactions', transactionRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/budgets', budgetRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/goals', goalRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/profile', profileRoutes)
app.use(notFound)
app.use(errorHandler)

module.exports = app
