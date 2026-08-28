import { useState } from 'react'
import { useNotifications } from '../context/NotificationContext'
import { CATEGORIES } from '../constants/categories'
import './NotificationBell.css'

function NotificationBell() {
  const { notifications, unreadCount, markAsRead } = useNotifications()
  const [open, setOpen] = useState(false)

  return (
    <div className="notification-bell">
      <button
        type="button"
        className="notification-bell__button"
        onClick={() => setOpen((prev) => !prev)}
      >
        🔔
        {unreadCount > 0 && (
          <span className="notification-bell__badge">{unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notification-bell__dropdown">
          {notifications.length === 0 && (
            <p className="notification-bell__empty">마감이 임박한 일정이 없습니다.</p>
          )}
          {notifications.map((n) => {
            const cat = CATEGORIES[n.category] || CATEGORIES.personal
            return (
              <button
                type="button"
                key={n.id}
                className={
                  n.read
                    ? 'notification-bell__item'
                    : 'notification-bell__item notification-bell__item--unread'
                }
                onClick={() => markAsRead(n.id)}
              >
                <span
                  className="notification-bell__dot"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="notification-bell__text">
                  [{cat.label}] {n.title} - 내일({n.date}) 마감
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default NotificationBell
