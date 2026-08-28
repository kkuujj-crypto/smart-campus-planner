import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function LoginPage() {
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const { logIn, signUp } = useAuth()
  const navigate = useNavigate()

  function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const result =
      mode === 'login'
        ? logIn({ email, password })
        : signUp({ email, password, name })

    if (!result.ok) {
      setError(result.message)
      return
    }

    navigate('/')
  }

  return (
    <section className="page">
      <h1 className="page__title">{mode === 'login' ? '로그인' : '회원가입'}</h1>
      <p className="page__description">
        {mode === 'login'
          ? '이메일과 비밀번호로 로그인하세요.'
          : '이메일, 비밀번호, 이름을 입력해서 회원가입하세요.'}
      </p>

      <form className="auth-form" onSubmit={handleSubmit}>
        {mode === 'signup' && (
          <label className="auth-form__field">
            이름
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="홍길동"
            />
          </label>
        )}
        <label className="auth-form__field">
          이메일
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="example@school.ac.kr"
            required
          />
        </label>
        <label className="auth-form__field">
          비밀번호
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호"
            required
          />
        </label>

        {error && <p className="auth-form__error">{error}</p>}

        <button type="submit" className="auth-form__submit">
          {mode === 'login' ? '로그인' : '회원가입'}
        </button>
      </form>

      <button
        type="button"
        className="auth-form__toggle"
        onClick={() => {
          setMode(mode === 'login' ? 'signup' : 'login')
          setError('')
        }}
      >
        {mode === 'login' ? '계정이 없나요? 회원가입' : '이미 계정이 있나요? 로그인'}
      </button>
    </section>
  )
}

export default LoginPage
