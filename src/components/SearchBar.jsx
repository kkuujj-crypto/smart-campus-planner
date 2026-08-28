import { useState } from 'react'
import { useSchedule } from '../context/ScheduleContext'
import { CATEGORIES } from '../constants/categories'
import './SearchBar.css'

// 화면 어디서든 사용할 수 있는 통합 검색: 제목 기준으로 모든 카테고리의
// 일정/할 일을 검색해서 보여준다.
function SearchBar() {
  const { schedules } = useSchedule()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)

  const results =
    query.trim().length > 0
      ? schedules.filter((s) =>
          (s.title || '').toLowerCase().includes(query.trim().toLowerCase()),
        )
      : []

  return (
    <div className="search-bar">
      <input
        type="text"
        placeholder="일정/할 일 검색"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        className="search-bar__input"
      />
      {open && query.trim().length > 0 && (
        <div className="search-bar__dropdown">
          {results.length === 0 && (
            <p className="search-bar__empty">검색 결과가 없습니다.</p>
          )}
          {results.map((item) => {
            const cat = CATEGORIES[item.category] || CATEGORIES.personal
            return (
              <div key={item.id} className="search-bar__item">
                <span
                  className="search-bar__dot"
                  style={{ backgroundColor: cat.color }}
                />
                <span className="search-bar__text">{item.title}</span>
                {item.date && (
                  <span className="search-bar__date">{item.date}</span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default SearchBar
