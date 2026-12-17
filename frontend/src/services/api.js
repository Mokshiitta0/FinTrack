<<<<<<< HEAD
export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'https://fintrack-7-znvi.onrender.com'
).replace(/\/+$/, '')
=======
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://fintrack-2-bzq6.onrender.com'
>>>>>>> 0b346e9727fadc0258ce7f53b2d1d604328584f8

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('fintrack_token')
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || 'Something went wrong.')
  }

  return data
}
