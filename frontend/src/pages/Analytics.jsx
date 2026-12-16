import { useEffect, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartNoAxesColumnIncreasing, ChartPie } from 'lucide-react'
import { apiRequest } from '../services/api'

const colors = ['#079B63', '#3698E8', '#9361E8', '#F4AE2B', '#E08BA2', '#54B6A7']

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export default function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState('Overview')
  const [period, setPeriod] = useState('6')
  const [trend, setTrend] = useState([])
  const [categories, setCategories] = useState([])
  const [totals, setTotals] = useState({ income: 0, expenses: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function loadAnalytics() {
      setLoading(true)
      setError('')
      try {
        const month = new Date().toISOString().slice(0, 7)
        const [trendData, summaryData] = await Promise.all([
          apiRequest(`/api/dashboard/trends?periods=${period}`),
          apiRequest(`/api/dashboard/summary?month=${month}&period=${activeTab === 'Monthly' ? 'month' : 'month'}`),
        ])
        if (active) {
          setTrend(trendData.trend)
          setCategories(summaryData.spendingByCategory)
          setTotals(summaryData.totals)
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadAnalytics()
    return () => {
      active = false
    }
  }, [period, activeTab])

  if (loading) {
    return <section className="card analytics-state">Loading analytics...</section>
  }

  if (error) {
    return (
      <section className="card analytics-state">
        <p role="alert">{error}</p>
      </section>
    )
  }

  const totalCategoryAmount = categories.reduce((total, item) => total + item.amount, 0)

  return (
    <div className="analytics-page">
      <section className="card analytics-card">
        <div className="analytics-heading">
          <div>
            <p className="eyebrow">Financial patterns</p>
            <h2><ChartNoAxesColumnIncreasing size={20} /> Analytics</h2>
          </div>
          <select value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="Analytics range">
            <option value="6">Monthly · 6 months</option>
            <option value="12">Yearly · 12 months</option>
          </select>
        </div>

        <div className="analytics-tabs" role="tablist" aria-label="Analytics views">
          {['Dashboard', 'Overview', 'By Category', 'Monthly'].map((tab) => (
            <button
              type="button"
              key={tab}
              role="tab"
              aria-selected={activeTab === tab}
              className={activeTab === tab ? 'active' : ''}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        {trend.every((item) => item.income === 0 && item.expenses === 0) ? (
          <p className="empty-state">No income or expense data for this range.</p>
        ) : (
          <div className="analytics-bar-chart" role="img" aria-label="Income and expense bar chart">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={trend} margin={{ top: 18, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#EDF1F4" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#687386', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#687386', fontSize: 11 }} />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Bar dataKey="income" name="Income" fill="#079B63" radius={[5, 5, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#F4AE2B" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <p className="analytics-summary">
          Selected period income: <strong>{formatCurrency(totals.income)}</strong>. Expenses:{' '}
          <strong>{formatCurrency(totals.expenses)}</strong>.
        </p>
      </section>

      <section className="card category-card">
        <div className="analytics-heading">
          <div>
            <p className="eyebrow">Where money goes</p>
            <h2><ChartPie size={20} /> Top Categories</h2>
          </div>
        </div>

        {categories.length === 0 ? (
          <p className="empty-state">No category spending yet.</p>
        ) : (
          <div className="category-breakdown-layout">
            <div className="category-list">
              {categories.slice(0, 6).map((category, index) => (
                <div key={category.name}>
                  <span style={{ background: colors[index % colors.length] }} />
                  <b>{category.name}</b>
                  <strong>{Math.round((category.amount / totalCategoryAmount) * 100)}%</strong>
                </div>
              ))}
            </div>
            <div className="category-doughnut">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={categories.slice(0, 6)}
                    dataKey="amount"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={86}
                    paddingAngle={2}
                  >
                    {categories.slice(0, 6).map((category, index) => (
                      <Cell key={category.name} fill={colors[index % colors.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
