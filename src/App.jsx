import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import ChatbotWidget from './components/ChatbotWidget'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import HomePage from './pages/HomePage'
import CalendarPage from './pages/CalendarPage'
import TodosPage from './pages/TodosPage'
import ProfilePage from './pages/ProfilePage'
import AcademicPage from './pages/AcademicPage'
import ClubPage from './pages/ClubPage'
import JobPage from './pages/JobPage'

function App() {
  return (
    <div className="app">
      <Navbar />
      <main className="app__content">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/calendar"
            element={
              <ProtectedRoute>
                <CalendarPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/todos"
            element={
              <ProtectedRoute>
                <TodosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/academic"
            element={
              <ProtectedRoute>
                <AcademicPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/club"
            element={
              <ProtectedRoute>
                <ClubPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/job"
            element={
              <ProtectedRoute>
                <JobPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
      <ChatbotWidget />
    </div>
  )
}

export default App
