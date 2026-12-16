import { useEffect, useState } from 'react'
import { Settings as SettingsIcon } from 'lucide-react'
import { apiRequest } from '../services/api'

export default function SettingsPage() {
  const [currency, setCurrency] = useState('INR')
  const [inApp, setInApp] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    apiRequest('/api/profile')
      .then((data) => {
        setCurrency(data.profile.currency || 'INR')
        setInApp(data.profile.notificationPreferences?.inApp !== false)
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  async function saveSettings(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    try {
      await apiRequest('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          currency,
          notificationPreferences: { inApp },
        }),
      })
      window.dispatchEvent(new Event('fintrack-notifications-updated'))
      setSuccess('Settings saved successfully.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  if (loading) return <section className="card profile-state">Loading settings...</section>

  return (
    <section className="card settings-card">
      <div className="profile-heading">
        <span className="heading-icon"><SettingsIcon size={20} /></span>
        <h2>Settings</h2>
      </div>
      <form className="settings-form" onSubmit={saveSettings}>
        <label>
          <span>Currency</span>
          <select value={currency} onChange={(event) => setCurrency(event.target.value)}>
            <option value="INR">INR — ₹</option>
            <option value="USD">USD — $</option>
            <option value="EUR">EUR — €</option>
            <option value="GBP">GBP — £</option>
          </select>
        </label>
        <label className="notification-setting">
          <span>
            <b>In-app notifications</b>
            <small>Budget warnings and exceeded-budget alerts</small>
          </span>
          <input type="checkbox" checked={inApp} onChange={(event) => setInApp(event.target.checked)} />
        </label>
        {error && <p className="form-message error" role="alert">{error}</p>}
        {success && <p className="form-message success" role="status">{success}</p>}
        <button className="primary-button" type="submit">Save Settings</button>
      </form>
    </section>
  )
}
