import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useApiKey } from '../context/ApiKeyContext'
import { AI_PROVIDER_LIST, AI_PROVIDERS } from '../constants/aiProviders'

function ProfilePage() {
  const { currentUser, updateProfile, logOut } = useAuth()
  const { myKeyInfo, hasOwnKey, setMyApiKey, clearMyApiKey } = useApiKey()
  const [name, setName] = useState(currentUser?.name || '')
  const [department, setDepartment] = useState(currentUser?.department || '')
  const [grade, setGrade] = useState(currentUser?.grade || '')
  const [saved, setSaved] = useState(false)
  const [selectedProvider, setSelectedProvider] = useState(myKeyInfo?.provider || 'gemini')
  const [apiKeyInput, setApiKeyInput] = useState(myKeyInfo?.apiKey || '')
  const [apiKeySaved, setApiKeySaved] = useState(false)
  const providerMeta = AI_PROVIDERS[selectedProvider]

  function handleSave(event) {
    event.preventDefault()
    updateProfile({ name, department, grade })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function handleApiKeySave(event) {
    event.preventDefault()
    if (!apiKeyInput.trim()) return
    setMyApiKey(selectedProvider, apiKeyInput)
    setApiKeySaved(true)
    setTimeout(() => setApiKeySaved(false), 2000)
  }

  function handleApiKeyClear() {
    setApiKeyInput('')
    clearMyApiKey()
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

      <hr className="profile-divider" />

      <h2 className="section-title">내 AI API 키 등록 (선택)</h2>
      <p className="page__description">
        기본적으로는 운영자가 제공하는 무료 챗봇을 별도 설정 없이 바로 이용할 수 있습니다.
        더 많이 이용하고 싶다면, 원하는 AI 회사를 선택하고 직접 발급받은 API 키를 등록해서
        운영자의 무료 한도와 무관하게 챗봇을 이용할 수 있습니다. 등록한 키는 서버로 전송되지
        않고 이 브라우저에만 저장됩니다.
      </p>

      <form className="auth-form" onSubmit={handleApiKeySave}>
        <label className="auth-form__field">
          사용할 AI 회사
          <select
            value={selectedProvider}
            onChange={(e) => setSelectedProvider(e.target.value)}
          >
            {AI_PROVIDER_LIST.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <label className="auth-form__field">
          {providerMeta.label} API 키
          <input
            type="password"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder={providerMeta.keyPlaceholder}
            autoComplete="off"
          />
        </label>

        <p className="api-key-hint">
          키가 없다면{' '}
          <a href={providerMeta.keyIssueUrl} target="_blank" rel="noreferrer">
            {providerMeta.label} 키 발급 페이지
          </a>
          에서 무료로 발급받을 수 있습니다. ⚠️ 공용 컴퓨터에서는 이용 후 반드시 키를
          삭제해주세요. 또한 발급받은 키에는 이 사이트 도메인으로 제한을 걸거나 하루/한 달
          사용량 한도를 설정해두면 더 안전합니다.
          {!providerMeta.directBrowserCall && (
            <>
              {' '}
              ℹ️ {providerMeta.label}은(는) 다른 회사와 달리 브라우저에서 직접 연결할 수 없어,
              키를 저장하지 않고 그 순간의 요청에만 전달하는 안전한 중계 방식으로 연결됩니다.
            </>
          )}
        </p>

        {apiKeySaved && <p className="auth-form__success">API 키가 저장되었습니다.</p>}
        {hasOwnKey && !apiKeySaved && (
          <p className="api-key-status">
            현재 내 API 키({AI_PROVIDERS[myKeyInfo.provider]?.label || myKeyInfo.provider})로
            챗봇을 이용 중입니다.
          </p>
        )}

        <div className="api-key-actions">
          <button type="submit" className="auth-form__submit">
            저장
          </button>
          {hasOwnKey && (
            <button type="button" className="auth-form__toggle" onClick={handleApiKeyClear}>
              등록한 키 삭제하고 무료 체험으로 돌아가기
            </button>
          )}
        </div>
      </form>

      <button type="button" className="auth-form__toggle" onClick={logOut}>
        로그아웃
      </button>
    </section>
  )
}

export default ProfilePage
