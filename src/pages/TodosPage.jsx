import { useState } from 'react'
import { useSchedule } from '../context/ScheduleContext'
import { CATEGORY_LIST, CATEGORIES } from '../constants/categories'

function TodosPage() {
  const { schedules, addSchedule, updateSchedule, deleteSchedule, toggleDone } =
    useSchedule()
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [category, setCategory] = useState(CATEGORIES.personal.key)
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDate, setEditDate] = useState('')

  // 할 일(To-Do) 유형만 표시 (type: 'todo')
  const todos = schedules
    .filter((s) => s.type === 'todo')
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''))

  // 완료 개수와 완료율 계산 (localStorage에 저장된 done 값 기준이므로
  // 새로고침 후에도 그대로 유지됨)
  const totalCount = todos.length
  const doneCount = todos.filter((t) => t.done).length
  const completionRate =
    totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100)

  function handleAdd(event) {
    event.preventDefault()
    if (!title.trim() || !date) return
    addSchedule({ type: 'todo', title: title.trim(), date, category })
    setTitle('')
    setDate('')
  }

  function startEdit(todo) {
    setEditingId(todo.id)
    setEditTitle(todo.title)
    setEditDate(todo.date)
  }

  function saveEdit() {
    updateSchedule(editingId, { title: editTitle.trim(), date: editDate })
    setEditingId(null)
  }

  return (
    <section className="page">
      <h1 className="page__title">할 일 (To-Do)</h1>
      <p className="page__description">
        학과/동아리/취업/개인 카테고리를 지정해 할 일을 등록하고 관리할 수 있습니다.
        입력한 내용은 자동으로 저장되어 새로고침하거나 다시 접속해도 그대로 유지됩니다.
      </p>

      <div className="todo-summary">
        <span className="todo-summary__text">
          완료 {doneCount} / 전체 {totalCount}
        </span>
        <div className="todo-summary__bar">
          <div
            className="todo-summary__bar-fill"
            style={{ width: `${completionRate}%` }}
          />
        </div>
        <span className="todo-summary__rate">{completionRate}%</span>
      </div>

      <form className="todo-form" onSubmit={handleAdd}>
        <input
          type="text"
          placeholder="할 일 제목"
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
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORY_LIST.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
        <button type="submit" className="auth-form__submit">
          추가
        </button>
      </form>

      <ul className="todo-list">
        {todos.length === 0 && <li className="todo-list__empty">등록된 할 일이 없습니다.</li>}
        {todos.map((todo) => {
          const cat = CATEGORIES[todo.category] || CATEGORIES.personal
          const isEditing = editingId === todo.id
          return (
            <li key={todo.id} className="todo-item">
              <input
                type="checkbox"
                checked={todo.done}
                onChange={() => toggleDone(todo.id)}
              />
              <span
                className="todo-item__category"
                style={{ backgroundColor: cat.color }}
              >
                {cat.label}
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
                  <span
                    className={
                      todo.done ? 'todo-item__title todo-item__title--done' : 'todo-item__title'
                    }
                  >
                    {todo.title}
                  </span>
                  <span className="todo-item__date">{todo.date}</span>
                  <button type="button" onClick={() => startEdit(todo)}>
                    수정
                  </button>
                  <button type="button" onClick={() => deleteSchedule(todo.id)}>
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

export default TodosPage
