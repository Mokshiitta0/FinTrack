import { useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import AuthPage from './pages/Auth'
import TransactionsPage from './pages/Transactions'
import DashboardPage from './pages/Dashboard'
import BudgetsPage from './pages/Budgets'
import SavingsGoalsPage from './pages/SavingsGoals'
import AnalyticsPage from './pages/Analytics'
import ReportsPage from './pages/Reports'
import ProfilePage from './pages/Profile'
import SettingsPage from './pages/Settings'
import { FileDown } from 'lucide-react'
import {
  Bell,
  ChevronDown,
  House,
  Plus,
  List,
  ChartNoAxesColumnIncreasing,
  UserRound,
  Settings,
  LogOut,
  Search,
  Leaf,
  Menu,
  X,
  Wallet,
  PiggyBank,
} from 'lucide-react'
import { FINTRACK_IMAGES } from './constants/assets'
import { apiRequest } from './services/api'

function ProtectedHome() {
  const { user, logout } = useAuth()
  const [page, setPage] = useState('dashboard')
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  useEffect(() => {
    function refreshNotifications() {
      apiRequest('/api/notifications')
        .then((data) => setNotifications(data.notifications))
        .catch(() => setNotifications([]))
    }

    refreshNotifications()
    window.addEventListener('fintrack-notifications-updated', refreshNotifications)
    return () => window.removeEventListener('fintrack-notifications-updated', refreshNotifications)
  }, [])

  async function markNotificationRead(notification) {
    if (notification.isRead) return
    try {
      await apiRequest(`/api/notifications/${notification._id}/read`, { method: 'PATCH' })
      setNotifications((current) =>
        current.map((item) =>
          item._id === notification._id ? { ...item, isRead: true } : item,
        ),
      )
    } catch {
      // Keep the notification visible if the read update fails.
    }
  }

  const unreadCount = notifications.filter((item) => !item.isRead).length

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: House },
    { id: 'add', label: 'Add Expense / Income', icon: Plus },
    { id: 'transactions', label: 'Transactions', icon: List },
    { id: 'budgets', label: 'Budgets', icon: Wallet },
    { id: 'goals', label: 'Savings Goals', icon: PiggyBank },
    { id: 'analytics', label: 'Analytics', icon: ChartNoAxesColumnIncreasing },
    { id: 'reports', label: 'Reports', icon: FileDown },
    { id: 'profile', label: 'Profile', icon: UserRound },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]

  function selectPage(id) {
    setPage(id)
    setDrawerOpen(false)
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${drawerOpen ? 'open' : ''}`}>
        <div className="sidebar-head">
          <div className="app-brand"><Leaf size={22} /><span>FinTrack</span></div>
          <button className="drawer-close" type="button" aria-label="Close navigation" onClick={() => setDrawerOpen(false)}>
            <X size={20} />
          </button>
        </div>

        <nav className="primary-nav" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                type="button"
                key={item.id}
                className={page === item.id ? 'active' : ''}
                onClick={() => selectPage(item.id)}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <button className="logout-button" type="button" onClick={logout}>
          <LogOut size={20} />
          <span>Logout</span>
        </button>

        <img
          className="sidebar-decoration"
          src={FINTRACK_IMAGES.sidebarDecoration}
          alt=""
        />
      </aside>

      {drawerOpen && <button className="drawer-backdrop" type="button" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} />}

      <section className="workspace">
        <header className="topbar">
          <button className="menu-button" type="button" aria-label="Open navigation" onClick={() => setDrawerOpen(true)}>
            <Menu size={22} />
          </button>
          <label className="top-search">
            <Search size={18} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onFocus={() => setPage('transactions')}
              placeholder="Search transactions..."
            />
          </label>
          <div className="top-actions">
            <div className="notification-menu">
              <button
                className="notification-button"
                type="button"
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen((open) => !open)}
              >
                <Bell size={20} />
                {unreadCount > 0 && <span />}
              </button>
              {notificationsOpen && (
                <div className="notification-dropdown">
                  <div className="notification-heading">
                    <strong>Notifications</strong>
                    <span>{unreadCount} unread</span>
                  </div>
                  {notifications.length === 0 ? (
                    <p>No budget alerts yet.</p>
                  ) : (
                    notifications.map((notification) => (
                      <button
                        type="button"
                        key={notification._id}
                        className={notification.isRead ? 'read' : 'unread'}
                        onClick={() => markNotificationRead(notification)}
                      >
                        <b>{notification.title}</b>
                        <span>{notification.message}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
            <button className="avatar-button" type="button" aria-label="Account menu">
              <span>{user.name.charAt(0).toUpperCase()}</span>
              <ChevronDown size={16} />
            </button>
          </div>
        </header>

        <div className="page-content">
          {(page === 'add' || page === 'transactions') && (
            <TransactionsPage
              key={`${page}-${search}`}
              initialView={page === 'add' ? 'add' : 'transactions'}
              globalSearch={search}
            />
          )}
          {page === 'dashboard' && (
            <DashboardPage
              onViewTransactions={() => setPage('transactions')}
              onAddTransaction={() => setPage('add')}
              userName={user.name}
            />
          )}
          {page === 'budgets' && <BudgetsPage />}
          {page === 'goals' && <SavingsGoalsPage />}
          {page === 'analytics' && <AnalyticsPage />}
          {page === 'reports' && <ReportsPage />}
          {page === 'profile' && <ProfilePage />}
          {page === 'settings' && <SettingsPage />}
        </div>
      </section>
    </main>
  )
}

function AppContent() {
  const { user, loading } = useAuth()
  const [mode, setMode] = useState(
    window.location.pathname === '/register' ? 'register' : 'login',
  )

  if (loading) {
    return <main className="loading-state">Loading FinTrack...</main>
  }

  if (!user) {
    return <AuthPage mode={mode} onModeChange={setMode} />
  }

  return <ProtectedHome />
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
