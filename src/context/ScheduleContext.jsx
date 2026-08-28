import { createContext, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'
import { loadData, saveData } from '../utils/storage'

// 학과/동아리/취업/개인 모든 일정과 할 일을 공통 구조로 관리하는 Context
// 공통 항목 형태: { id, userId, category, title, date, done, ...세부항목 }
const ScheduleContext = createContext(null)

const SCHEDULES_KEY = 'schedules'

export function ScheduleProvider({ children }) {
  const { currentUser } = useAuth()
  const [schedules, setSchedules] = useState(() => loadData(SCHEDULES_KEY, []))

  useEffect(() => {
    saveData(SCHEDULES_KEY, schedules)
  }, [schedules])

  // 현재 로그인한 사용자의 일정만 필터링
  const mySchedules = currentUser
    ? schedules.filter((s) => s.userId === currentUser.id)
    : []

  function addSchedule(item) {
    if (!currentUser) return
    const newItem = {
      id: `sch_${Date.now()}_${Math.random().toString(16).slice(2)}`,
      userId: currentUser.id,
      done: false,
      createdAt: new Date().toISOString(),
      ...item,
    }
    setSchedules((prev) => [...prev, newItem])
    return newItem
  }

  function updateSchedule(id, partial) {
    setSchedules((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...partial } : s)),
    )
  }

  function deleteSchedule(id) {
    setSchedules((prev) => prev.filter((s) => s.id !== id))
  }

  function toggleDone(id) {
    setSchedules((prev) =>
      prev.map((s) => (s.id === id ? { ...s, done: !s.done } : s)),
    )
  }

  function getByCategory(category) {
    return mySchedules.filter((s) => s.category === category)
  }

  const value = {
    schedules: mySchedules,
    addSchedule,
    updateSchedule,
    deleteSchedule,
    toggleDone,
    getByCategory,
  }

  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>
}

export function useSchedule() {
  const ctx = useContext(ScheduleContext)
  if (!ctx) {
    throw new Error('useSchedule은 ScheduleProvider 내부에서만 사용할 수 있습니다.')
  }
  return ctx
}
