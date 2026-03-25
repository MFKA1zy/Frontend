import { useState } from 'react'

const INITIAL_FORM = {
  username: '',
  password: '',
  passwordConfirm: '',
}

function AuthScreen({ onLogin, onRegister, busy, serverError }) {
  const [mode, setMode] = useState('register')
  const [form, setForm] = useState(INITIAL_FORM)
  const [localError, setLocalError] = useState('')

  const isRegister = mode === 'register'

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    setLocalError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!form.username.trim() || !form.password) {
      setLocalError('Заполните логин и пароль.')
      return
    }

    if (isRegister && form.password !== form.passwordConfirm) {
      setLocalError('Пароли не совпадают.')
      return
    }

    const payload = {
      username: form.username.trim(),
      password: form.password,
      passwordConfirm: form.passwordConfirm,
    }

    if (isRegister) {
      await onRegister(payload)
    } else {
      await onLogin(payload)
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-backdrop" />
      <section className="auth-card">
        <div className="auth-copy">
          <p className="eyebrow">Django + React</p>
          <h1>Вход в систему анализа данных</h1>
          <p className="hero-copy">
            Пользователь попадает в рабочее пространство только после регистрации или входа.
            После авторизации можно загрузить свой файл или выбрать тестовый набор,
            добавленный администратором в Django admin.
          </p>
          <div className="auth-benefits">
            <div className="metric-card">
              <span>Защищённый доступ</span>
              <strong>Сессии Django</strong>
              <small>API и демо-данные доступны только авторизованным пользователям.</small>
            </div>
            <div className="metric-card">
              <span>Тестовые примеры</span>
              <strong>Через админку</strong>
              <small>Администратор может заранее загрузить демонстрационные наборы.</small>
            </div>
          </div>
        </div>

        <div className="panel auth-form-panel">
          <div className="auth-mode-switch">
            <button
              className={mode === 'register' ? 'primary-button' : 'ghost-button'}
              type="button"
              onClick={() => setMode('register')}
            >
              Регистрация
            </button>
            <button
              className={mode === 'login' ? 'primary-button' : 'ghost-button'}
              type="button"
              onClick={() => setMode('login')}
            >
              Вход
            </button>
          </div>

          <div className="panel-heading">
            <p className="panel-kicker">{isRegister ? 'Новый аккаунт' : 'Вход в систему'}</p>
            <h3>{isRegister ? 'Создание учётной записи' : 'Авторизация'}</h3>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <label htmlFor="username">Логин</label>
            <input
              id="username"
              type="text"
              value={form.username}
              onChange={(event) => updateField('username', event.target.value)}
              autoComplete="username"
            />

            <label htmlFor="password">Пароль</label>
            <input
              id="password"
              type="password"
              value={form.password}
              onChange={(event) => updateField('password', event.target.value)}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />

            {isRegister ? (
              <>
                <label htmlFor="password-confirm">Повторите пароль</label>
                <input
                  id="password-confirm"
                  type="password"
                  value={form.passwordConfirm}
                  onChange={(event) => updateField('passwordConfirm', event.target.value)}
                  autoComplete="new-password"
                />
              </>
            ) : null}

            <button className="primary-button auth-submit" type="submit" disabled={busy}>
              {busy ? 'Подождите...' : isRegister ? 'Создать аккаунт' : 'Войти'}
            </button>
          </form>

          {localError || serverError ? (
            <p className="error-text">{localError || serverError}</p>
          ) : (
            <p className="hint">
              {isRegister
                ? 'После успешной регистрации пользователь сразу попадёт в приложение.'
                : 'Используйте уже созданную учётную запись.'}
            </p>
          )}
        </div>
      </section>
    </div>
  )
}

export default AuthScreen
