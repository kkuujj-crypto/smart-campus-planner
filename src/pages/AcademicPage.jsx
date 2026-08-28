import { useState } from 'react'
import { useSchedule } from '../context/ScheduleContext'
import { CATEGORIES } from '../constants/categories'

const DAYS = ['월', '화', '수', '목', '금', '토', '일']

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

function AcademicPage() {
  const { schedules, addSchedule, deleteSchedule } = useSchedule()

  const [courseName, setCourseName] = useState('')
  const [day, setDay] = useState(DAYS[0])
  const [startTime, setStartTime] = useState('09:00')
  const [room, setRoom] = useState('')
  const [professor, setProfessor] = useState('')

  const [assignmentSubject, setAssignmentSubject] = useState('')
  const [assignmentTitle, setAssignmentTitle] = useState('')
  const [assignmentDate, setAssignmentDate] = useState('')

  const courses = schedules.filter((s) => s.type === 'course')
  const assignments = schedules
    .filter((s) => s.type === 'assignment')
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))

  function handleAddCourse(event) {
    event.preventDefault()
    if (!courseName.trim()) return
    addSchedule({
      type: 'course',
      category: CATEGORIES.academic.key,
      title: courseName.trim(),
      day,
      startTime,
      room: room.trim(),
      professor: professor.trim(),
    })
    setCourseName('')
    setRoom('')
    setProfessor('')
  }

  function handleAddAssignment(event) {
    event.preventDefault()
    if (!assignmentTitle.trim() || !assignmentDate) return
    addSchedule({
      type: 'assignment',
      category: CATEGORIES.academic.key,
      title: `[${assignmentSubject.trim() || '과목'}] ${assignmentTitle.trim()}`,
      date: assignmentDate,
    })
    setAssignmentSubject('')
    setAssignmentTitle('')
    setAssignmentDate('')
  }

  return (
    <section className="page">
      <h1 className="page__title">학과(학업) 관리</h1>
      <p className="page__description">
        시간표를 등록하고, 과제/시험 마감일을 D-day로 확인할 수 있습니다.
      </p>

      <h2 className="section-title">시간표 등록</h2>
      <form className="todo-form" onSubmit={handleAddCourse}>
        <input
          type="text"
          placeholder="과목명"
          value={courseName}
          onChange={(e) => setCourseName(e.target.value)}
          className="todo-form__title"
          required
        />
        <select value={day} onChange={(e) => setDay(e.target.value)}>
          {DAYS.map((d) => (
            <option key={d} value={d}>
              {d}요일
            </option>
          ))}
        </select>
        <input
          type="time"
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
        />
        <input
          type="text"
          placeholder="강의실(선택)"
          value={room}
          onChange={(e) => setRoom(e.target.value)}
        />
        <input
          type="text"
          placeholder="담당교수(선택)"
          value={professor}
          onChange={(e) => setProfessor(e.target.value)}
        />
        <button type="submit" className="auth-form__submit">
          등록
        </button>
      </form>

      <div className="timetable">
        {DAYS.map((d) => {
          const dayCourses = courses
            .filter((c) => c.day === d)
            .sort((a, b) => a.startTime.localeCompare(b.startTime))
          return (
            <div key={d} className="timetable__day">
              <div className="timetable__day-label">{d}</div>
              {dayCourses.length === 0 && (
                <div className="timetable__empty">-</div>
              )}
              {dayCourses.map((c) => (
                <div key={c.id} className="timetable__course">
                  <div className="timetable__course-time">{c.startTime}</div>
                  <div className="timetable__course-title">{c.title}</div>
                  {c.room && <div className="timetable__course-meta">{c.room}</div>}
                  {c.professor && (
                    <div className="timetable__course-meta">{c.professor}</div>
                  )}
                  <button type="button" onClick={() => deleteSchedule(c.id)}>
                    삭제
                  </button>
                </div>
              ))}
            </div>
          )
        })}
      </div>

      <h2 className="section-title">과제/시험 일정</h2>
      <form className="todo-form" onSubmit={handleAddAssignment}>
        <input
          type="text"
          placeholder="과목명"
          value={assignmentSubject}
          onChange={(e) => setAssignmentSubject(e.target.value)}
        />
        <input
          type="text"
          placeholder="제목 (예: 중간고사)"
          value={assignmentTitle}
          onChange={(e) => setAssignmentTitle(e.target.value)}
          className="todo-form__title"
          required
        />
        <input
          type="date"
          value={assignmentDate}
          onChange={(e) => setAssignmentDate(e.target.value)}
          required
        />
        <button type="submit" className="auth-form__submit">
          등록
        </button>
      </form>

      <ul className="todo-list">
        {assignments.length === 0 && (
          <li className="todo-list__empty">등록된 과제/시험 일정이 없습니다.</li>
        )}
        {assignments.map((a) => (
          <li key={a.id} className="todo-item">
            <span
              className="todo-item__category"
              style={{ backgroundColor: CATEGORIES.academic.color }}
            >
              학과
            </span>
            <span className="todo-item__title">{a.title}</span>
            <span className="todo-item__date">{a.date}</span>
            <span className="dday-badge">{calcDDay(a.date)}</span>
            <button type="button" onClick={() => deleteSchedule(a.id)}>
              삭제
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default AcademicPage
