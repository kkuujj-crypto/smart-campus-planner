import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import NotificationBell from './NotificationBell'
import SearchBar from './SearchBar'
import './Navbar.css'

function Navbar() {
  const { isAuthenticated, currentUser } = useAuth()

  const navItems = isAuthenticated
    ? [
        { to: '/', label: '홈' },
        { to: '/calendar', label: '캘린더' },
        { to: '/todos', label: '할 일' },
        { to: '/academic', label: '학과' },
        { to: '/club', label: '동아리' },
        { to: '/job', label: '취업' },
        { to: '/profile', label: `내 정보 (${currentUser?.name || ''})` },
      ]
    : [{ to: '/login', label: '로그인' }]

  return (
    <header className="navbar">
      <div className="navbar__brand">Smart Campus Planner</div>
      <nav className="navbar__menu">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              isActive ? 'navbar__link navbar__link--active' : 'navbar__link'
            }
          >
            {item.label}
          </NavLink>
        ))}
        {isAuthenticated && <SearchBar />}
        {isAuthenticated && <NotificationBell />}
      </nav>
    </header>
  )
}

export default Navbar
