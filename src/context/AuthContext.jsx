import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { loadData, saveData } from '../utils/storage'

const AuthContext = createContext(null)

const USERS_KEY = 'users'
const SESSION_KEY = 'session'

function getUsers() {
  return loadData(USERS_KEY, [])
}

function setUsers(users) {
  saveData(USERS_KEY, users)
}

export function AuthProvider({ children }) {
  const [currentUserId, setCurrentUserId] = useState(() => loadData(SESSION_KEY, null))
  const [users, setUsersState] = useState(() => getUsers())

  useEffect(() => {
    saveData(SESSION_KEY, currentUserId)
  }, [currentUserId])

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) || null,
    [users, currentUserId],
  )

  function signUp({ email, password, name }) {
    const emailNormalized = email.trim().toLowerCase()
    if (!emailNormalized || !password) {
      return { ok: false, message: '이메일과 비밀번호를 입력해주세요.' }
    }
    const exists = users.some((u) => u.email === emailNormalized)
    if (exists) {
      return { ok: false, message: '이미 가입된 이메일입니다.' }
    }
    const newUser = {
      id: `user_${Date.now()}`,
      email: emailNormalized,
      password,
      name: name?.trim() || emailNormalized.split('@')[0],
      department: '',
      grade: '',
    }
    const nextUsers = [...users, newUser]
    setUsersState(nextUsers)
    setUsers(nextUsers)
    setCurrentUserId(newUser.id)
    return { ok: true }
  }

  function logIn({ email, password }) {
    const emailNormalized = email.trim().toLowerCase()
    const found = users.find(
      (u) => u.email === emailNormalized && u.password === password,
    )
    if (!found) {
      return { ok: false, message: '이메일 또는 비밀번호가 올바르지 않습니다.' }
    }
    setCurrentUserId(found.id)
    return { ok: true }
  }

  function logOut() {
    setCurrentUserId(null)
  }

  function updateProfile(partial) {
    if (!currentUserId) return
    const nextUsers = users.map((u) =>
      u.id === currentUserId ? { ...u, ...partial } : u,
    )
    setUsersState(nextUsers)
    setUsers(nextUsers)
  }

  const value = {
    currentUser,
    isAuthenticated: Boolean(currentUser),
    signUp,
    logIn,
    logOut,
    updateProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth는 AuthProvider 내부에서만 사용할 수 있습니다.')
  }
  return ctx
}
