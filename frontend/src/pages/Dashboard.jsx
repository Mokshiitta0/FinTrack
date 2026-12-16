import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ChartPie,
  ChartNoAxesColumn,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  Area,
  AreaChart,
} from 'recharts'
import { apiRequest } from '../services/api'
import { FINTRACK_IMAGES } from '../constants/assets'
import { getCategoryIcon } from '../constants/icons'

const categoryColors = ['#079B63', '#3698E8', '#9361E8', '#F4AE2B', '#E08BA2', '#54B6A7']

function formatCurrency(amount, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatDate(date) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

export default function DashboardPage({ onViewTransactions, onAddTransaction, userName }) {
  const [summary, setSummary] = useState(null)
  const [trends, setTrends] = useState(null)
  const [period, setPeriod] = useState('month')
  const [trendPeriod, setTrendPeriod] = useState('6')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      setLoading(true)
      setError('')
      try {
        const month = new Date().toISOString().slice(0, 7)
        const [summaryData, trendsData] = await Promise.all([
          apiRequest(`/api/dashboard/summary?month=${month}&period=${period}`),
          apiRequest(`/api/dashboard/trends?periods=${trendPeriod}`),
        ])
        if (active) {
          setSummary(summaryData)
          setTrends(trendsData)
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadDashboard()
    return () => {
      active = false
    }
  }, [period, trendPeriod])

  if (loading) {
    return <section className="card dashboard-state">Loading dashboard...</section>
  }

  if (error) {
    return (
      <section className="card dashboard-state">
        <p role="alert">{error}</p>
      </section>
    )
  }

  const currency = summary.currency
  const doughnutData =
    summary.spendingByCategory.length > 0
      ? summary.spendingByCategory
      : [{ name: 'No expenses', amount: 0, percentage: 0 }]

  const trendData = trends.trend

  return (
    <div className="dashboard-page">
      <section
        className="welcome-banner"
        style={{ backgroundImage: `url("${FINTRACK_IMAGES.dashboardBanner}")` }}
      >
        <div>
          <h1>Good Morning, {userName || 'FinTrack User'}!</h1>
          <p>Keep tracking your expenses!</p>
        </div>
        <button type="button" onClick={onAddTransaction}>
          Small steps <span>towards big dreams</span> <span aria-hidden="true">♥</span>
        </button>
      </section>

      <div className="summary-grid">
        <article className="summary-card balance">
          <div className="summary-card-head">
            <span>Total Balance</span>
            <Wallet size={22} />
          </div>
          <strong>{formatCurrency(summary.totals.balance, currency)}</strong>
          <small>{summary.changes.expenses >= 0 ? '↑' : '↓'} {Math.abs(summary.changes.expenses)}% this month</small>
        </article>
        <article className="summary-card income">
          <div className="summary-card-head">
            <span>Total Income</span>
            <ArrowDown size={22} />
          </div>
          <strong>{formatCurrency(summary.totals.income, currency)}</strong>
          <small>Selected period</small>
        </article>
        <article className="summary-card expenses">
          <div className="summary-card-head">
            <span>Total Expenses</span>
            <ArrowUp size={22} />
          </div>
          <strong>{formatCurrency(summary.totals.expenses, currency)}</strong>
          <small>{summary.changes.expenses >= 0 ? '↑' : '↓'} {Math.abs(summary.changes.expenses)}% this month</small>
        </article>
        <article className="summary-card month">
          <div className="summary-card-head">
            <span>This Month</span>
            <ChartNoAxesColumn size={22} />
          </div>
          <strong>{formatCurrency(summary.totals.thisMonth, currency)}</strong>
          <small>{summary.changes.thisMonth >= 0 ? '↑' : '↓'} {Math.abs(summary.changes.thisMonth)}% spending change</small>
        </article>
      </div>

      <div className="dashboard-chart-grid">
        <section className="card chart-card">
          <div className="chart-heading">
            <h2><ChartPie size={19} /> Spending Overview</h2>
            <select value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="Spending period">
              <option value="month">This Month</option>
              <option value="year">This Year</option>
            </select>
          </div>

          {summary.spendingByCategory.length === 0 ? (
            <p className="empty-state">No expense data for this period.</p>
          ) : (
            <div className="doughnut-layout">
              <div className="doughnut-chart">
                <ResponsiveContainer width="100%" height={210}>
                  <PieChart>
                    <Pie
                      data={doughnutData}
                      dataKey="amount"
                      nameKey="name"
                      innerRadius={62}
                      outerRadius={92}
                      paddingAngle={2}
                    >
                      {doughnutData.map((entry, index) => (
                        <Cell key={entry.name} fill={categoryColors[index % categoryColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(value, currency)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="doughnut-center">
                  <strong>{formatCurrency(summary.totals.expenses, currency)}</strong>
                  <span>Total Spent</span>
                </div>
              </div>
              <div className="category-legend">
                {summary.spendingByCategory.map((category, index) => (
                  <div key={category.name}>
                    <span style={{ background: categoryColors[index % categoryColors.length] }} />
                    <b>{category.name}</b>
                    <strong>{category.percentage}%</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="card chart-card">
          <div className="chart-heading">
            <h2><TrendingUp size={19} /> Expense Trend</h2>
            <select
              value={trendPeriod}
              onChange={(event) => setTrendPeriod(event.target.value)}
              aria-label="Trend period"
            >
              <option value="6">6 Months</option>
              <option value="12">12 Months</option>
            </select>
          </div>
          <div className="trend-chart">
            {trendData.every((item) => item.expenses === 0) ? (
              <p className="empty-state">No expense trend data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={210}>
                <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="expenseArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#079B63" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#079B63" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#EDF1F4" vertical />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#687386', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#687386', fontSize: 11 }} />
                  <Tooltip formatter={(value) => formatCurrency(value, currency)} />
                  <Area type="monotone" dataKey="expenses" stroke="#079B63" strokeWidth={2.5} fill="url(#expenseArea)" activeDot={{ r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>

      <div className="dashboard-bottom-grid">
        <section className="card recent-card">
          <div className="chart-heading">
            <h2>Recent Transactions</h2>
            <button type="button" onClick={onViewTransactions}>View All</button>
          </div>
          {trends.recentTransactions.length === 0 ? (
            <p className="empty-state">No transactions yet.</p>
          ) : (
            <div className="recent-list">
              {trends.recentTransactions.map((transaction) => {
                const Icon = getCategoryIcon(transaction.category)
                return (
                  <article key={transaction._id}>
                    <span className={`transaction-icon ${transaction.type}`}>
                      <Icon size={18} />
                    </span>
                    <div>
                      <strong>{transaction.title}</strong>
                      <span>{formatDate(transaction.date)} · {transaction.type === 'income' ? 'Income' : 'Expense'}</span>
                    </div>
                    <strong className={`transaction-amount ${transaction.type}`}>
                      {transaction.type === 'income' ? '+' : '-'} {formatCurrency(transaction.amount, currency)}
                    </strong>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <aside className="motivation-card">
          <img
            src={FINTRACK_IMAGES.transactionsSideImage}
            alt="A mountain landscape supporting the spending goals panel"
          />
          <p>Plan well...<br />Spend wisely...</p>
        </aside>
      </div>
    </div>
  )
}
