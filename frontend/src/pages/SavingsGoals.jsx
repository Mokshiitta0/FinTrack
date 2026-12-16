import { useEffect, useState } from 'react'
import { PiggyBank, Edit3, Trash2, CalendarDays } from 'lucide-react'
import { apiRequest } from '../services/api'

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatDate(date) {
  if (!date) return ''
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

export default function SavingsGoalsPage() {
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({
    name: '',
    targetAmount: '',
    savedAmount: '',
    targetDate: '',
    notes: '',
  })

  async function loadGoals() {
    setLoading(true)
    setError('')
    try {
      const data = await apiRequest('/api/goals')
      setGoals(data.goals)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadGoals()
  }, [])

  function updateForm(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submitGoal(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    try {
      const payload = {
        name: form.name,
        targetAmount: Number(form.targetAmount),
        savedAmount: Number(form.savedAmount || 0),
        targetDate: form.targetDate || null,
        notes: form.notes,
      }

      if (editingId) {
        await apiRequest(`/api/goals/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
        setSuccess('Savings goal updated successfully.')
      } else {
        await apiRequest('/api/goals', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setSuccess('Savings goal created successfully.')
      }

      setEditingId(null)
      setForm({ name: '', targetAmount: '', savedAmount: '', targetDate: '', notes: '' })
      await loadGoals()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function editGoal(goal) {
    setEditingId(goal._id)
    setForm({
      name: goal.name,
      targetAmount: String(goal.targetAmount),
      savedAmount: String(goal.savedAmount),
      targetDate: goal.targetDate ? new Date(goal.targetDate).toISOString().slice(0, 10) : '',
      notes: goal.notes || '',
    })
  }

  async function deleteGoal(goal) {
    if (!window.confirm(`Delete "${goal.name}"?`)) return
    try {
      await apiRequest(`/api/goals/${goal._id}`, { method: 'DELETE' })
      setSuccess('Savings goal deleted successfully.')
      await loadGoals()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="goal-layout">
      <section className="card goal-form-card">
        <div className="card-heading">
          <span className="heading-icon"><PiggyBank size={19} /></span>
          <h2>{editingId ? 'Edit Savings Goal' : 'Create Savings Goal'}</h2>
        </div>

        <form className="goal-form" onSubmit={submitGoal}>
          <label>
            <span>Goal name</span>
            <input name="name" value={form.name} onChange={updateForm} placeholder="Emergency fund" required />
          </label>
          <label>
            <span>Target amount</span>
            <input name="targetAmount" type="number" min="0.01" step="0.01" value={form.targetAmount} onChange={updateForm} placeholder="0" required />
          </label>
          <label>
            <span>Current saved amount</span>
            <input name="savedAmount" type="number" min="0" step="0.01" value={form.savedAmount} onChange={updateForm} placeholder="0" />
          </label>
          <label>
            <span>Target date <em>(optional)</em></span>
            <div className="input-icon">
              <CalendarDays size={17} />
              <input name="targetDate" type="date" value={form.targetDate} onChange={updateForm} />
            </div>
          </label>
          <label className="goal-notes">
            <span>Notes <em>(optional)</em></span>
            <textarea name="notes" value={form.notes} onChange={updateForm} rows="3" placeholder="Why this goal matters" />
          </label>

          {error && <p className="form-message error" role="alert">{error}</p>}
          {success && <p className="form-message success" role="status">{success}</p>}

          <button className="primary-button" type="submit">
            {editingId ? 'Update Goal' : 'Create Goal'}
          </button>
          {editingId && (
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                setEditingId(null)
                setForm({ name: '', targetAmount: '', savedAmount: '', targetDate: '', notes: '' })
              }}
            >
              Cancel
            </button>
          )}
        </form>
      </section>

      <section className="card goal-list-card">
        <div className="budget-list-heading">
          <div>
            <p className="eyebrow">Your targets</p>
            <h2>Savings Goals</h2>
          </div>
        </div>

        {loading ? (
          <p className="empty-state">Loading savings goals...</p>
        ) : goals.length === 0 ? (
          <p className="empty-state">No savings goals yet.</p>
        ) : (
          <div className="goal-list">
            {goals.map((goal) => (
              <article className={`goal-item ${goal.completed ? 'completed' : ''}`} key={goal._id}>
                <div className="goal-item-head">
                  <div>
                    <span className="budget-category">{goal.completed ? 'Completed' : 'In progress'}</span>
                    <h3>{goal.name}</h3>
                  </div>
                  <div className="row-actions">
                    <button type="button" aria-label={`Edit ${goal.name}`} onClick={() => editGoal(goal)}>
                      <Edit3 size={16} />
                    </button>
                    <button type="button" aria-label={`Delete ${goal.name}`} onClick={() => deleteGoal(goal)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="goal-amounts">
                  <strong>{formatCurrency(goal.savedAmount)} saved</strong>
                  <span>{formatCurrency(goal.remainingAmount)} remaining</span>
                </div>
                <div className="progress-track" aria-label={`${goal.percentage}% saved`}>
                  <span style={{ width: `${goal.percentage}%` }} />
                </div>
                <div className="budget-status-row">
                  <span>{goal.percentage}% complete</span>
                  {goal.targetDate && <b><CalendarDays size={13} /> {formatDate(goal.targetDate)}</b>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
