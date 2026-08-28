// 브라우저에 데이터를 저장/조회하기 위한 간단한 유틸리티 (localStorage 기반)
const PREFIX = 'scp_'

export function loadData(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch (error) {
    console.error(`[storage] ${key} 불러오기 실패`, error)
    return fallback
  }
}

export function saveData(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch (error) {
    console.error(`[storage] ${key} 저장 실패`, error)
  }
}

export function removeData(key) {
  localStorage.removeItem(PREFIX + key)
}
