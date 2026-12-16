import { useEffect, useState } from 'react'
import { UserRound } from 'lucide-react'
import { apiRequest } from '../services/api'

export default function ProfilePage() {
  const [form, setForm] = useState({ name: '', email: '', bio: '', currency: 'INR' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    apiRequest('/api/profile')
      .then((data) => setForm({
        name: data.profile.name,
        email: data.profile.email,
        bio: data.profile.bio || '',
        currency: data.profile.currency || 'INR',
      }))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [])

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submitProfile(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    try {
      await apiRequest('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(form),
      })
      setSuccess('Profile updated successfully.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  if (loading) return <section className="card profile-state">Loading profile...</section>

  return (
    <section className="card profile-card">
      <div className="profile-heading">
        <span className="heading-icon"><UserRound size={20} /></span>
        <h2>Profile Settings</h2>
      </div>
      <div className="profile-avatar" aria-label={`Profile initials for ${form.name}`}>
        {form.name ? form.name.charAt(0).toUpperCase() : 'U'}
      </div>
      <form className="profile-form" onSubmit={submitProfile}>
        <label>
          <span>Name</span>
          <input name="name" value={form.name} onChange={updateField} required />
        </label>
        <label>
          <span>Email</span>
          <input name="email" type="email" value={form.email} onChange={updateField} required />
        </label>
        <label>
          <span>Bio</span>
          <textarea name="bio" value={form.bio} onChange={updateField} rows="4" />
        </label>
        {error && <p className="form-message error" role="alert">{error}</p>}
        {success && <p className="form-message success" role="status">{success}</p>}
        <button className="primary-button" type="submit">Update Profile</button>
      </form>
    </section>
  )
}
