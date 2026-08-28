import { useState } from 'react'
import { useSchedule } from '../context/ScheduleContext'
import { CATEGORIES } from '../constants/categories'

function ClubPage() {
  const { schedules, addSchedule, updateSchedule, deleteSchedule } = useSchedule()

  const [clubName, setClubName] = useState('')
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [place, setPlace] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDate, setEditDate] = useState('')

  const clubEvents = schedules
    .filter((s) => s.type === 'club')
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))

  function handleAdd(event) {
    event.preventDefault()
    if (!title.trim() || !date) return
    addSchedule({
      type: 'club',
      category: CATEGORIES.club.key,
      title: `[${clubName.trim() || '동아리'}] ${title.trim()}`,
      date,
      place: place.trim(),
    })
    setClubName('')
    setTitle('')
    setDate('')
    setPlace('')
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
      <h1 className="page__title">동아리 활동 관리</h1>
      <p className="page__description">
        동아리 이름, 일정 제목, 날짜와 장소를 입력해 모임/행사 일정을 등록하고 관리할 수 있습니다.
      </p>

      <form className="todo-form" onSubmit={handleAdd}>
        <input
          type="text"
          placeholder="동아리 이름"
          value={clubName}
          onChange={(e) => setClubName(e.target.value)}
        />
        <input
          type="text"
          placeholder="일정 제목 (예: 정기모임)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="todo-form__title"
          required
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="장소(선택)"
          value={place}
          onChange={(e) => setPlace(e.target.value)}
        />
        <button type="submit" className="auth-form__submit">
          등록
        </button>
      </form>

      <ul className="todo-list">
        {clubEvents.length === 0 && (
          <li className="todo-list__empty">등록된 동아리 일정이 없습니다.</li>
        )}
        {clubEvents.map((item) => {
          const isEditing = editingId === item.id
          return (
            <li key={item.id} className="todo-item">
              <span
                className="todo-item__category"
                style={{ backgroundColor: CATEGORIES.club.color }}
              >
                동아리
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
                  {item.place && (
                    <span className="todo-item__date">@ {item.place}</span>
                  )}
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

export default ClubPage
