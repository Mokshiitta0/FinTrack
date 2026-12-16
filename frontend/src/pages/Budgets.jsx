import { useEffect, useState } from 'react'
import { Wallet, Trash2, Edit3 } from 'lucide-react'
import { apiRequest } from '../services/api'

const categories = ['Food', 'Travel', 'Shopping', 'Bills', 'Health', 'Education', 'Entertainment', 'Others']

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export default function BudgetsPage() {
  const now = new Date()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const [budgets, setBudgets] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({
    name: '',
    amount: '',
    month: now.getMonth() + 1,
    year: now.getFullYear(),
    category: '',
    warningThreshold: 80,
  })

  async function loadBudgets(targetMonth = month, targetYear = year) {
    setLoading(true)
    setError('')
    try {
      const data = await apiRequest(`/api/budgets?month=${targetMonth}&year=${targetYear}`)
      setBudgets(Array.isArray(data.budgets) ? data.budgets : [])
      window.dispatchEvent(new Event('fintrack-notifications-updated'))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBudgets()
  }, [month, year])

  function updateForm(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.name === 'amount' || event.target.name === 'warningThreshold'
        ? event.target.value
        : event.target.value,
    }))
  }

  async function submitBudget(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
        month: Number(form.month),
        year: Number(form.year),
        warningThreshold: Number(form.warningThreshold),
        category: form.category || null,
      }

      if (editingId) {
        await apiRequest(`/api/budgets/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
        setSuccess('Budget updated successfully.')
      } else {
        await apiRequest('/api/budgets', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setSuccess('Budget created successfully.')
      }

      setEditingId(null)
      setForm({
        name: '',
        amount: '',
        month: payload.month,
        year: payload.year,
        category: '',
        warningThreshold: 80,
      })
      setMonth(payload.month)
      setYear(payload.year)
      await loadBudgets(payload.month, payload.year)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function editBudget(budget) {
    setEditingId(budget._id)
    setForm({
      name: budget.name,
      amount: String(budget.amount),
      month: budget.month,
      year: budget.year,
      category: budget.category || '',
      warningThreshold: budget.warningThreshold,
    })
  }

  async function deleteBudget(budget) {
    if (!window.confirm(`Delete "${budget.name}"?`)) return
    try {
      await apiRequest(`/api/budgets/${budget._id}`, { method: 'DELETE' })
      setSuccess('Budget deleted successfully.')
      await loadBudgets()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="budget-layout">
      <section className="card budget-form-card">
        <div className="card-heading">
          <span className="heading-icon"><Wallet size={19} /></span>
          <h2>{editingId ? 'Edit Budget' : 'Create Budget'}</h2>
        </div>

        <form className="budget-form" onSubmit={submitBudget}>
          <label>
            <span>Budget name</span>
            <input name="name" value={form.name} onChange={updateForm} placeholder="Monthly essentials" required />
          </label>
          <label>
            <span>Amount</span>
            <input name="amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={updateForm} placeholder="0" required />
          </label>
          <label>
            <span>Month</span>
            <select name="month" value={form.month} onChange={updateForm}>
              {Array.from({ length: 12 }, (_, index) => index + 1).map((item) => (
                <option key={item} value={item}>{new Intl.DateTimeFormat('en-IN', { month: 'long' }).format(new Date(2026, item - 1, 1))}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Year</span>
            <input name="year" type="number" min="2000" max="2100" value={form.year} onChange={updateForm} required />
          </label>
          <label>
            <span>Category <em>(optional)</em></span>
            <select name="category" value={form.category} onChange={updateForm}>
              <option value="">Overall budget</option>
              {categories.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Warning threshold</span>
            <select name="warningThreshold" value={form.warningThreshold} onChange={updateForm}>
              <option value={80}>80% (default)</option>
              <option value={70}>70%</option>
              <option value={90}>90%</option>
            </select>
          </label>

          {error && <p className="form-message error" role="alert">{error}</p>}
          {success && <p className="form-message success" role="status">{success}</p>}

          <button className="primary-button" type="submit">
            {editingId ? 'Update Budget' : 'Create Budget'}
          </button>
          {editingId && (
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                setEditingId(null)
                setForm({ name: '', amount: '', month, year, category: '', warningThreshold: 80 })
              }}
            >
              Cancel
            </button>
          )}
        </form>
      </section>

      <section className="card budget-list-card">
        <div className="budget-list-heading">
          <div>
            <p className="eyebrow">Monthly limits</p>
            <h2>Budgets</h2>
          </div>
          <div className="budget-period">
            <select value={month} onChange={(event) => setMonth(Number(event.target.value))}>
              {Array.from({ length: 12 }, (_, index) => index + 1).map((item) => (
                <option key={item} value={item}>{new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(new Date(2026, item - 1, 1))}</option>
              ))}
            </select>
            <input type="number" min="2000" max="2100" value={year} onChange={(event) => setYear(Number(event.target.value))} />
          </div>
        </div>

        {loading ? (
          <p className="empty-state">Loading budgets...</p>
        ) : budgets.length === 0 ? (
          <p className="empty-state">No budgets for this month.</p>
        ) : (
          <div className="budget-list">
            {budgets.map((budget) => (
              <article className={`budget-item ${budget.status}`} key={budget._id}>
                <div className="budget-item-head">
                  <div>
                    <span className="budget-category">{budget.category || 'Overall'}</span>
                    <h3>{budget.name}</h3>
                  </div>
                  <div className="row-actions">
                    <button type="button" aria-label={`Edit ${budget.name}`} onClick={() => editBudget(budget)}>
                      <Edit3 size={16} />
                    </button>
                    <button type="button" aria-label={`Delete ${budget.name}`} onClick={() => deleteBudget(budget)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="budget-amounts">
                  <strong>{formatCurrency(Number(budget.spent) || 0)} spent</strong>
                  <span>{formatCurrency(Math.max(Number(budget.remaining) || 0, 0))} remaining</span>
                </div>
                <div className="progress-track" aria-label={`${Number(budget.percentage) || 0}% used`}>
                  <span style={{ width: `${Math.min(Number(budget.percentage) || 0, 100)}%` }} />
                </div>
                <div className="budget-status-row">
                  <span>{Number(budget.percentage) || 0}% used</span>
                  <b>{budget.status === 'exceeded' ? 'Exceeded' : budget.status === 'warning' ? 'Near limit' : 'Normal'}</b>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
