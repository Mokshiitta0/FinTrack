import { useEffect, useState } from 'react'
import { FileDown, CalendarDays } from 'lucide-react'
import { API_BASE_URL, apiRequest } from '../services/api'

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export default function ReportsPage() {
  const now = new Date()
  const [rangeType, setRangeType] = useState('monthly')
  const [month, setMonth] = useState(now.toISOString().slice(0, 7))
  const [year, setYear] = useState(now.getFullYear())
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadReport() {
    setLoading(true)
    setError('')
    try {
      const params = rangeType === 'monthly'
        ? `month=${month}`
        : `year=${year}`
      const data = await apiRequest(`/api/reports?${params}`)
      setReport(data.report)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReport()
  }, [rangeType, month, year])

  function download(format) {
    const token = localStorage.getItem('fintrack_token')
    const params = rangeType === 'monthly' ? `month=${month}` : `year=${year}`
    const url = `${API_BASE_URL}/api/reports/export/${format}?${params}`
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => {
        if (!response.ok) throw new Error('Report download failed.')
        return response.blob()
      })
      .then((blob) => {
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = blob.type.includes('pdf')
          ? `FinTrack-${rangeType === 'monthly' ? 'Monthly' : 'Yearly'}-Report.${format}`
          : `FinTrack-${rangeType === 'monthly' ? 'Monthly' : 'Yearly'}-Report.${format}`
        document.body.appendChild(link)
        link.click()
        link.remove()
        URL.revokeObjectURL(link.href)
      })
      .catch((requestError) => setError(requestError.message))
  }

  return (
    <div className="reports-page">
      <section className="card report-card">
        <div className="report-heading">
          <div>
            <p className="eyebrow">Period summary</p>
            <h2><CalendarDays size={20} /> Financial Reports</h2>
          </div>
          <div className="report-controls">
            <select value={rangeType} onChange={(event) => setRangeType(event.target.value)}>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
            {rangeType === 'monthly' ? (
              <input type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
            ) : (
              <input type="number" min="2000" max="2100" value={year} onChange={(event) => setYear(Number(event.target.value))} />
            )}
          </div>
        </div>

        {loading ? (
          <p className="empty-state">Loading report...</p>
        ) : error ? (
          <p className="form-message error" role="alert">{error}</p>
        ) : report && (
          <>
            <div className="report-summary">
              <article>
                <span>Total Income</span>
                <strong>{formatCurrency(report.totals.income)}</strong>
              </article>
              <article>
                <span>Total Expenses</span>
                <strong>{formatCurrency(report.totals.expenses)}</strong>
              </article>
              <article>
                <span>Net Change</span>
                <strong>{formatCurrency(report.totals.net)}</strong>
              </article>
            </div>

            <div className="report-columns">
              <section>
                <h3>Category Breakdown</h3>
                {report.categoryBreakdown.length === 0 ? (
                  <p className="empty-state">No expense categories for this period.</p>
                ) : (
                  <div className="report-category-list">
                    {report.categoryBreakdown.map((category) => (
                      <div key={category.name}>
                        <b>{category.name}</b>
                        <span>{formatCurrency(category.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
              <section>
                <h3>Transaction Summary</h3>
                {report.transactions.length === 0 ? (
                  <p className="empty-state">No transactions for this period.</p>
                ) : (
                  <div className="report-category-list">
                    {report.transactions.slice(0, 8).map((transaction) => (
                      <div key={transaction._id}>
                        <b>{transaction.title}</b>
                        <span className={transaction.type}>{formatCurrency(transaction.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <div className="report-downloads">
              <button className="primary-button compact" type="button" onClick={() => download('csv')}>
                <FileDown size={18} /> Download CSV
              </button>
              <button className="secondary-button compact" type="button" onClick={() => download('pdf')}>
                <FileDown size={18} /> Download PDF
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
