import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('fintrack_token')
    if (!token) {
      setLoading(false)
      return
    }

    apiRequest('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem('fintrack_token')
        setUser(null)
      })
      .finally(() => setLoading(false))
  }, [])

  async function login(credentials) {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    })
    localStorage.setItem('fintrack_token', data.token)
    setUser(data.user)
    return data.user
  }

  async function register(details) {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(details),
    })
    localStorage.setItem('fintrack_token', data.token)
    setUser(data.user)
    return data.user
  }

  async function logout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' })
    } catch {
      // Clear local auth state even if the server is unavailable.
    }
    localStorage.removeItem('fintrack_token')
    setUser(null)
  }

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
