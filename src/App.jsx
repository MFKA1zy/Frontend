import { useEffect, useState } from 'react'
import AuthScreen from './components/AuthScreen'
import Dashboard from './components/Dashboard'
import {
  getDemoDataset,
  getDemoDatasets,
  getPublicDemoDataset,
  getPublicDemoDatasets,
  getSession,
  loginUser,
  logoutUser,
  registerUser,
} from './utils/api'

function App() {
  const [user, setUser] = useState(null)
  const [datasets, setDatasets] = useState([])
  const [checkingSession, setCheckingSession] = useState(true)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')

  const loadDatasets = async () => {
    const [backendDatasets, publicDatasets] = await Promise.all([
      getDemoDatasets().catch(() => []),
      getPublicDemoDatasets().catch(() => []),
    ])

    setDatasets([...publicDatasets, ...backendDatasets])
  }

  const loadDataset = async (dataset) => {
    if (dataset.source === 'public') {
      return getPublicDemoDataset(dataset)
    }

    return getDemoDataset(dataset.id)
  }

  useEffect(() => {
    const initialize = async () => {
      try {
        const session = await getSession()

        if (session.authenticated) {
          setUser(session.user)
          await loadDatasets()
        }
      } catch (error) {
        setAuthError(error.message)
      } finally {
        setCheckingSession(false)
      }
    }

    initialize()
  }, [])

  const handleLogin = async (payload) => {
    setAuthBusy(true)
    setAuthError('')

    try {
      const response = await loginUser(payload)
      setUser(response.user)
      await loadDatasets()
    } catch (error) {
      setAuthError(error.message)
      throw error
    } finally {
      setAuthBusy(false)
    }
  }

  const handleRegister = async (payload) => {
    setAuthBusy(true)
    setAuthError('')

    try {
      const response = await registerUser(payload)
      setUser(response.user)
      await loadDatasets()
    } catch (error) {
      setAuthError(error.message)
      throw error
    } finally {
      setAuthBusy(false)
    }
  }

  const handleLogout = async () => {
    await logoutUser()
    setUser(null)
    setDatasets([])
    setAuthError('')
  }

  if (checkingSession) {
    return (
      <div className="auth-shell">
        <div className="auth-backdrop" />
        <section className="panel auth-loading-panel">
          <p className="panel-kicker">Проверка доступа</p>
          <h3>Подключаемся к Django...</h3>
        </section>
      </div>
    )
  }

  if (!user) {
    return (
      <AuthScreen
        busy={authBusy}
        onLogin={handleLogin}
        onRegister={handleRegister}
        serverError={authError}
      />
    )
  }

  return (
    <Dashboard
      datasets={datasets}
      loadDemoDataset={loadDataset}
      onLogout={handleLogout}
      user={user}
    />
  )
}

export default App
