import { useMemo, useState } from 'react'
import { useSchedule } from '../context/ScheduleContext'
import { CATEGORY_LIST, CATEGORIES } from '../constants/categories'

function formatDateKey(year, month, day) {
  const mm = String(month + 1).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  return `${year}-${mm}-${dd}`
}

function CalendarPage() {
  const { schedules } = useSchedule()
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [activeCategories, setActiveCategories] = useState(
    () => new Set(CATEGORY_LIST.map((c) => c.key)),
  )
  const [selectedDate, setSelectedDate] = useState(null)

  const datedSchedules = useMemo(
    () => schedules.filter((s) => Boolean(s.date)),
    [schedules],
  )

  const visibleSchedules = datedSchedules.filter((s) =>
    activeCategories.has(s.category),
  )

  const schedulesByDate = useMemo(() => {
    const map = {}
    visibleSchedules.forEach((s) => {
      if (!map[s.date]) map[s.date] = []
      map[s.date].push(s)
    })
    return map
  }, [visibleSchedules])

  const { year, month } = cursor
  const firstDay = new Date(year, month, 1)
  const startWeekday = firstDay.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells = []
  for (let i = 0; i < startWeekday; i += 1) cells.push(null)
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d)

  function toggleCategory(key) {
    setActiveCategories((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function changeMonth(delta) {
    setSelectedDate(null)
    setCursor((prev) => {
      const newMonth = prev.month + delta
      const d = new Date(prev.year, newMonth, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
  }

  const selectedItems = selectedDate ? schedulesByDate[selectedDate] || [] : []

  return (
    <section className="page">
      <h1 className="page__title">통합 캘린더</h1>
      <p className="page__description">
        학과/동아리/취업/개인 일정을 한 화면에서 카테고리별 색상으로 확인할 수 있습니다.
      </p>

      <div className="calendar-filter">
        {CATEGORY_LIST.map((c) => (
          <label key={c.key} className="calendar-filter__item">
            <input
              type="checkbox"
              checked={activeCategories.has(c.key)}
              onChange={() => toggleCategory(c.key)}
            />
            <span
              className="calendar-filter__dot"
              style={{ backgroundColor: c.color }}
            />
            {c.label}
          </label>
        ))}
      </div>

      <div className="calendar-nav">
        <button type="button" onClick={() => changeMonth(-1)}>
          이전 달
        </button>
        <span className="calendar-nav__label">
          {year}년 {month + 1}월
        </span>
        <button type="button" onClick={() => changeMonth(1)}>
          다음 달
        </button>
      </div>

      <div className="calendar-grid">
        {['일', '월', '화', '수', '목', '금', '토'].map((w) => (
          <div key={w} className="calendar-grid__weekday">
            {w}
          </div>
        ))}
        {cells.map((d, idx) => {
          if (d === null) {
            return <div key={`empty-${idx}`} className="calendar-cell calendar-cell--empty" />
          }
          const dateKey = formatDateKey(year, month, d)
          const items = schedulesByDate[dateKey] || []
          const isSelected = selectedDate === dateKey
          return (
            <button
              type="button"
              key={dateKey}
              className={
                isSelected ? 'calendar-cell calendar-cell--selected' : 'calendar-cell'
              }
              onClick={() => setSelectedDate(dateKey)}
            >
              <div className="calendar-cell__day">{d}</div>
              <div className="calendar-cell__dots">
                {items.slice(0, 4).map((item) => (
                  <span
                    key={item.id}
                    className="calendar-cell__dot"
                    style={{
                      backgroundColor:
                        CATEGORIES[item.category]?.color || CATEGORIES.personal.color,
                    }}
                  />
                ))}
              </div>
            </button>
          )
        })}
      </div>

      {selectedDate && (
        <div className="calendar-detail">
          <h2 className="section-title">{selectedDate} 일정</h2>
          {selectedItems.length === 0 && (
            <p className="page__description">등록된 일정이 없습니다.</p>
          )}
          <ul className="todo-list">
            {selectedItems.map((item) => {
              const cat = CATEGORIES[item.category] || CATEGORIES.personal
              return (
                <li key={item.id} className="todo-item">
                  <span
                    className="todo-item__category"
                    style={{ backgroundColor: cat.color }}
                  >
                    {cat.label}
                  </span>
                  <span className="todo-item__title">{item.title}</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}

export default CalendarPage
