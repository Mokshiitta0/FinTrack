import { useEffect, useState } from 'react'
import {
  CalendarDays,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { apiRequest } from '../services/api'
import { getCategoryIcon } from '../constants/icons'

const categories = {
  Expense: ['Food', 'Travel', 'Shopping', 'Bills', 'Health', 'Education', 'Entertainment', 'Others'],
  Income: ['Salary', 'Freelance', 'Business', 'Investment', 'Gift', 'Other'],
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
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

export default function TransactionsPage({ initialView = 'add', globalSearch = '' }) {
  const [view, setView] = useState(initialView)
  const [transactions, setTransactions] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [filters, setFilters] = useState({
    search: globalSearch,
    type: '',
    category: '',
    sort: 'date',
  })
  const [form, setForm] = useState({
    title: '',
    amount: '',
    type: 'expense',
    category: 'Food',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
    isRecurring: false,
    recurrenceFrequency: 'monthly',
    nextDueDate: '',
  })

  useEffect(() => {
    setFilters((current) => ({ ...current, search: globalSearch }))
  }, [globalSearch])

  async function loadTransactions(page = 1) {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
        sort: filters.sort,
      })
      if (filters.search) params.set('search', filters.search)
      if (filters.type) params.set('type', filters.type)
      if (filters.category) params.set('category', filters.category)

      const data = await apiRequest(`/api/transactions?${params}`)
      setTransactions(data.transactions)
      setPagination(data.pagination)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (view === 'transactions') loadTransactions(1)
  }, [view, filters.search, filters.type, filters.category, filters.sort])

  function updateForm(event) {
    const { name, value } = event.target
    if (event.target.type === 'checkbox') {
      setForm((current) => ({ ...current, [name]: event.target.checked }))
      return
    }
    setForm((current) => {
      if (name === 'type') {
        const nextType = value
        return {
          ...current,
          type: nextType,
          category: categories[nextType === 'income' ? 'Income' : 'Expense'][0],
        }
      }
      return { ...current, [name]: value }
    })
  }

  async function submitTransaction(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    try {
      const payload = { ...form, amount: Number(form.amount) }
      if (editingId) {
        await apiRequest(`/api/transactions/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
        setSuccess('Transaction updated successfully.')
      } else {
        await apiRequest('/api/transactions', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        setSuccess(editingId ? 'Transaction updated successfully.' : 'Transaction added successfully.')
      }
      setEditingId(null)
      setForm({
        title: '',
        amount: '',
        type: 'expense',
        category: 'Food',
        date: new Date().toISOString().slice(0, 10),
        notes: '',
        isRecurring: false,
        recurrenceFrequency: 'monthly',
        nextDueDate: '',
      })
      window.dispatchEvent(new Event('fintrack-notifications-updated'))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function editTransaction(transaction) {
    setEditingId(transaction._id)
    setForm({
      title: transaction.title,
      amount: String(transaction.amount),
      type: transaction.type,
      category: transaction.category,
      date: new Date(transaction.date).toISOString().slice(0, 10),
      notes: transaction.notes || '',
      isRecurring: Boolean(transaction.isRecurring),
      recurrenceFrequency: transaction.recurrenceFrequency || 'monthly',
      nextDueDate: transaction.nextDueDate ? new Date(transaction.nextDueDate).toISOString().slice(0, 10) : '',
    })
    setView('add')
  }

  async function deleteTransaction(transaction) {
    if (!window.confirm(`Delete "${transaction.title}"?`)) return
    try {
      await apiRequest(`/api/transactions/${transaction._id}`, { method: 'DELETE' })
      setSuccess('Transaction deleted successfully.')
      await loadTransactions(pagination.page)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function generateRecurring() {
    setError('')
    setSuccess('')
    try {
      const data = await apiRequest('/api/transactions/recurring/generate', { method: 'POST' })
      setSuccess(`${data.generated} recurring transaction${data.generated === 1 ? '' : 's'} generated.`)
      await loadTransactions(pagination.page)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  if (view === 'add') {
    const isIncome = form.type === 'income'
    return (
      <div className="content-grid transaction-entry-grid">
        <section className="card transaction-form-card">
          <div className="card-heading">
            <span className="heading-icon"><Plus size={19} /></span>
            <h2>{editingId ? 'Edit Transaction' : 'Add Expense / Add Income'}</h2>
          </div>

          <div className="type-toggle" aria-label="Transaction type">
            <button
              type="button"
              className={!isIncome ? 'active expense' : ''}
              onClick={() => updateForm({ target: { name: 'type', value: 'expense' } })}
            >
              Expense
            </button>
            <button
              type="button"
              className={isIncome ? 'active income' : ''}
              onClick={() => updateForm({ target: { name: 'type', value: 'income' } })}
            >
              Income
            </button>
          </div>

          <form className="transaction-form" onSubmit={submitTransaction}>
            <label>
              <span>Title</span>
              <input name="title" value={form.title} onChange={updateForm} placeholder="Enter title" required />
            </label>
            <label>
              <span>Amount</span>
              <div className="input-prefix">
                <b>₹</b>
                <input name="amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={updateForm} placeholder="0" required />
              </div>
            </label>
            <label>
              <span>{isIncome ? 'Income source/category' : 'Category'}</span>
              <select name="category" value={form.category} onChange={updateForm} required>
                {categories[isIncome ? 'Income' : 'Expense'].map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Date</span>
              <div className="input-icon">
                <CalendarDays size={17} />
                <input name="date" type="date" value={form.date} onChange={updateForm} required />
              </div>
            </label>
            <label className="notes-field">
              <span>Notes <em>(optional)</em></span>
              <textarea name="notes" value={form.notes} onChange={updateForm} placeholder="Add a note" rows="4" />
            </label>
            <label className="recurring-toggle">
              <input
                name="isRecurring"
                type="checkbox"
                checked={form.isRecurring}
                onChange={updateForm}
              />
              <span>Make this transaction recurring</span>
            </label>
            {form.isRecurring && (
              <>
                <label>
                  <span>Frequency</span>
                  <select name="recurrenceFrequency" value={form.recurrenceFrequency} onChange={updateForm}>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </label>
                <label>
                  <span>Next due date</span>
                  <input
                    name="nextDueDate"
                    type="date"
                    value={form.nextDueDate}
                    onChange={updateForm}
                    required
                  />
                </label>
              </>
            )}

            {error && <p className="form-message error" role="alert">{error}</p>}
            {success && <p className="form-message success" role="status">{success}</p>}

            <button className="primary-button" type="submit">
              {editingId ? 'Update Transaction' : isIncome ? 'Add Income' : 'Add Expense'}
            </button>
            {editingId && (
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  setEditingId(null)
                  setForm({
                    title: '',
                    amount: '',
                    type: 'expense',
                    category: 'Food',
                    date: new Date().toISOString().slice(0, 10),
                    notes: '',
                    isRecurring: false,
                    recurrenceFrequency: 'monthly',
                    nextDueDate: '',
                  })
                }}
              >
                Cancel Editing
              </button>
            )}
          </form>
        </section>

        <aside className="transaction-decoration" aria-label="Add transaction inspiration">
          <img src="https://res.cloudinary.com/ds0ojqqiw/image/upload/v1797346068/file_000000003b88821196fa36e55bfbefd8_qgmqmw.png" alt="A calm financial planning illustration" />
        </aside>
      </div>
    )
  }

  return (
    <section className="card transaction-history-card">
      <div className="history-header">
        <div>
          <p className="eyebrow">Money activity</p>
          <h2>Transactions</h2>
        </div>
        <div className="history-actions">
          <button className="secondary-button compact" type="button" onClick={generateRecurring}>
            Generate due
          </button>
          <button className="primary-button compact" type="button" onClick={() => setView('add')}>
            <Plus size={18} /> Add transaction
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <label className="history-search">
          <Search size={17} />
          <input
            value={filters.search}
            onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
            placeholder="Search title or notes"
          />
        </label>
        <select value={filters.type} onChange={(event) => setFilters((current) => ({ ...current, type: event.target.value }))}>
          <option value="">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select value={filters.category} onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}>
          <option value="">All categories</option>
          {[...categories.Expense, ...categories.Income].map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
        <select value={filters.sort} onChange={(event) => setFilters((current) => ({ ...current, sort: event.target.value }))}>
          <option value="date">Sort by date</option>
          <option value="amount">Sort by amount</option>
        </select>
      </div>

      {error && <p className="form-message error" role="alert">{error}</p>}
      {success && <p className="form-message success" role="status">{success}</p>}

      {loading ? (
        <p className="empty-state">Loading transactions...</p>
      ) : transactions.length === 0 ? (
        <p className="empty-state">No transactions match your filters.</p>
      ) : (
        <div className="transaction-list">
          {transactions.map((transaction) => {
            const Icon = getCategoryIcon(transaction.category)
            return (
              <article className="transaction-row" key={transaction._id}>
                <span className={`transaction-icon ${transaction.type}`}>
                  <Icon size={18} />
                </span>
                <div className="transaction-main">
                  <strong>{transaction.title}</strong>
                  <span>{formatDate(transaction.date)} · {transaction.type === 'income' ? 'Income' : 'Expense'} · {transaction.category}</span>
                  {transaction.isRecurring && (
                    <small className="recurring-marker">
                      Recurring · {transaction.recurrenceFrequency} · Next {formatDate(transaction.nextDueDate)}
                    </small>
                  )}
                </div>
                <strong className={`transaction-amount ${transaction.type}`}>
                  {transaction.type === 'income' ? '+' : '-'} {formatCurrency(transaction.amount)}
                </strong>
                <div className="row-actions">
                  <button type="button" aria-label={`Edit ${transaction.title}`} onClick={() => editTransaction(transaction)}>
                    <Edit3 size={16} />
                  </button>
                  <button type="button" aria-label={`Delete ${transaction.title}`} onClick={() => deleteTransaction(transaction)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="pagination">
          <button type="button" disabled={pagination.page <= 1} onClick={() => loadTransactions(pagination.page - 1)}>Previous</button>
          <span>Page {pagination.page} of {pagination.pages}</span>
          <button type="button" disabled={pagination.page >= pagination.pages} onClick={() => loadTransactions(pagination.page + 1)}>Next</button>
        </div>
      )}
    </section>
  )
}
