import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

function ProfilePage() {
  const { currentUser, updateProfile, logOut } = useAuth()
  const [name, setName] = useState(currentUser?.name || '')
  const [department, setDepartment] = useState(currentUser?.department || '')
  const [grade, setGrade] = useState(currentUser?.grade || '')
  const [saved, setSaved] = useState(false)

  function handleSave(event) {
    event.preventDefault()
    updateProfile({ name, department, grade })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <section className="page">
      <h1 className="page__title">내 정보</h1>
      <p className="page__description">
        {currentUser?.email} 계정의 기본 정보를 확인하고 수정할 수 있습니다.
      </p>

      <form className="auth-form" onSubmit={handleSave}>
        <label className="auth-form__field">
          이름
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="auth-form__field">
          학과
          <input
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="예: 컴퓨터공학과"
          />
        </label>
        <label className="auth-form__field">
          학년
          <input
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            placeholder="예: 3학년"
          />
        </label>

        {saved && <p className="auth-form__success">저장되었습니다.</p>}

        <button type="submit" className="auth-form__submit">
          저장
        </button>
      </form>

      <button type="button" className="auth-form__toggle" onClick={logOut}>
        로그아웃
      </button>
    </section>
  )
}

export default ProfilePage
