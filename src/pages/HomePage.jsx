import { useMemo } from 'react'
import { useSchedule } from '../context/ScheduleContext'
import { CATEGORIES } from '../constants/categories'

function toDateOnly(date) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

function diffDays(dateStr) {
  const today = toDateOnly(new Date())
  const target = toDateOnly(dateStr)
  return Math.round((target - today) / (1000 * 60 * 60 * 24))
}

function ScheduleRow({ item }) {
  const cat = CATEGORIES[item.category] || CATEGORIES.personal
  const diff = diffDays(item.date)
  return (
    <li className="todo-item">
      <span className="todo-item__category" style={{ backgroundColor: cat.color }}>
        {cat.label}
      </span>
      <span className="todo-item__title">{item.title}</span>
      <span className="todo-item__date">{item.date}</span>
      {diff <= 3 && diff >= 0 && (
        <span className="dday-badge">{diff === 0 ? 'D-day' : `D-${diff}`}</span>
      )}
    </li>
  )
}

function HomePage() {
  const { schedules } = useSchedule()

  const datedSchedules = useMemo(
    () => schedules.filter((s) => Boolean(s.date)),
    [schedules],
  )

  const todayItems = useMemo(
    () => datedSchedules.filter((s) => diffDays(s.date) === 0),
    [datedSchedules],
  )

  const weekItems = useMemo(
    () =>
      datedSchedules
        .filter((s) => {
          const diff = diffDays(s.date)
          return diff >= 0 && diff <= 7
        })
        .sort((a, b) => a.date.localeCompare(b.date)),
    [datedSchedules],
  )

  const urgentItems = useMemo(
    () =>
      datedSchedules
        .filter((s) => {
          const diff = diffDays(s.date)
          return diff >= 0 && diff <= 3
        })
        .sort((a, b) => a.date.localeCompare(b.date)),
    [datedSchedules],
  )

  return (
    <section className="page">
      <h1 className="page__title">홈 대시보드</h1>
      <p className="page__description">
        오늘/이번 주 할 일과 마감이 임박한 일정을 한눈에 확인할 수 있습니다.
      </p>

      <h2 className="section-title">오늘 할 일 ({todayItems.length}건)</h2>
      <ul className="todo-list">
        {todayItems.length === 0 && (
          <li className="todo-list__empty">오늘 등록된 일정이 없습니다.</li>
        )}
        {todayItems.map((item) => (
          <ScheduleRow key={item.id} item={item} />
        ))}
      </ul>

      <h2 className="section-title">이번 주 할 일 ({weekItems.length}건)</h2>
      <ul className="todo-list">
        {weekItems.length === 0 && (
          <li className="todo-list__empty">이번 주 등록된 일정이 없습니다.</li>
        )}
        {weekItems.map((item) => (
          <ScheduleRow key={item.id} item={item} />
        ))}
      </ul>

      <h2 className="section-title dashboard-urgent-title">
        마감 임박 (D-3 이내, {urgentItems.length}건)
      </h2>
      <ul className="todo-list dashboard-urgent">
        {urgentItems.length === 0 && (
          <li className="todo-list__empty">마감이 임박한 일정이 없습니다.</li>
        )}
        {urgentItems.map((item) => (
          <ScheduleRow key={item.id} item={item} />
        ))}
      </ul>
    </section>
  )
}

export default HomePage
