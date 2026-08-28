import { useState } from 'react'
import { useSchedule } from '../context/ScheduleContext'
import { CATEGORIES } from '../constants/categories'

function calcDDay(dateStr) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dateStr)
  target.setHours(0, 0, 0, 0)
  const diff = Math.round((target - today) / (1000 * 60 * 60 * 24))
  if (diff === 0) return 'D-day'
  if (diff > 0) return `D-${diff}`
  return `지남(${Math.abs(diff)}일 전)`
}

function JobPage() {
  const { schedules, addSchedule, updateSchedule, deleteSchedule } = useSchedule()

  const [company, setCompany] = useState('')
  const [eventType, setEventType] = useState('서류 마감')
  const [date, setDate] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDate, setEditDate] = useState('')

  const jobEvents = schedules
    .filter((s) => s.type === 'job')
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))

  function handleAdd(event) {
    event.preventDefault()
    if (!company.trim() || !date) return
    addSchedule({
      type: 'job',
      category: CATEGORIES.job.key,
      title: `[${company.trim()}] ${eventType}`,
      date,
    })
    setCompany('')
    setDate('')
  }

  function startEdit(item) {
    setEditingId(item.id)
    setEditTitle(item.title)
    setEditDate(item.date)
  }

  function saveEdit() {
    updateSchedule(editingId, { title: editTitle.trim(), date: editDate })
    setEditingId(null)
  }

  return (
    <section className="page">
      <h1 className="page__title">취업 준비 관리</h1>
      <p className="page__description">
        회사/기관명, 일정 종류, 날짜를 입력해 채용 지원 일정을 등록하고 관리할 수 있습니다.
      </p>

      <form className="todo-form" onSubmit={handleAdd}>
        <input
          type="text"
          placeholder="회사/기관명"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="todo-form__title"
          required
        />
        <select value={eventType} onChange={(e) => setEventType(e.target.value)}>
          <option value="서류 마감">서류 마감</option>
          <option value="면접">면접</option>
          <option value="인적성검사">인적성검사</option>
          <option value="발표일">발표일</option>
        </select>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
        <button type="submit" className="auth-form__submit">
          등록
        </button>
      </form>

      <ul className="todo-list">
        {jobEvents.length === 0 && (
          <li className="todo-list__empty">등록된 취업 일정이 없습니다.</li>
        )}
        {jobEvents.map((item) => {
          const isEditing = editingId === item.id
          return (
            <li key={item.id} className="todo-item">
              <span
                className="todo-item__category"
                style={{ backgroundColor: CATEGORIES.job.color }}
              >
                취업
              </span>
              {isEditing ? (
                <>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="todo-item__edit-title"
                  />
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                  />
                  <button type="button" onClick={saveEdit}>
                    저장
                  </button>
                  <button type="button" onClick={() => setEditingId(null)}>
                    취소
                  </button>
                </>
              ) : (
                <>
                  <span className="todo-item__title">{item.title}</span>
                  <span className="todo-item__date">{item.date}</span>
                  <span className="dday-badge">{calcDDay(item.date)}</span>
                  <button type="button" onClick={() => startEdit(item)}>
                    수정
                  </button>
                  <button type="button" onClick={() => deleteSchedule(item.id)}>
                    삭제
                  </button>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default JobPage
