import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext'
import { useSchedule } from './ScheduleContext'
import { loadData, saveData } from '../utils/storage'

// 마감일이 D-1(하루 남음)인 일정에 대한 화면 내 알림을 관리하는 Context
const NotificationContext = createContext(null)
const READ_KEY = 'notification_read_ids'

function diffDays(dateStr) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dateStr)
  target.setHours(0, 0, 0, 0)
  return Math.round((target - today) / (1000 * 60 * 60 * 24))
}

export function NotificationProvider({ children }) {
  const { currentUser } = useAuth()
  const { schedules } = useSchedule()
  const [readIds, setReadIds] = useState(() => loadData(READ_KEY, []))

  useEffect(() => {
    saveData(READ_KEY, readIds)
  }, [readIds])

  // D-1(마감 하루 전)인 일정만 알림 대상으로 계산
  const dueTomorrowItems = useMemo(
    () => schedules.filter((s) => Boolean(s.date) && diffDays(s.date) === 1),
    [schedules],
  )

  const notifications = dueTomorrowItems.map((item) => ({
    id: item.id,
    scheduleId: item.id,
    title: item.title,
    date: item.date,
    category: item.category,
    read: readIds.includes(item.id),
  }))

  const unreadCount = notifications.filter((n) => !n.read).length

  function markAsRead(id) {
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }

  const value = {
    notifications,
    unreadCount,
    markAsRead,
  }

  if (!currentUser) {
    return (
      <NotificationContext.Provider value={{ notifications: [], unreadCount: 0, markAsRead: () => {} }}>
        {children}
      </NotificationContext.Provider>
    )
  }

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

export function useNotifications() {
  const ctx = useContext(NotificationContext)
  if (!ctx) {
    throw new Error('useNotifications는 NotificationProvider 내부에서만 사용할 수 있습니다.')
  }
  return ctx
}
