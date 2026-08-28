import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// 로그인하지 않은 사용자는 로그인 화면으로 이동시키는 보호 라우트
function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return children
}

export default ProtectedRoute
