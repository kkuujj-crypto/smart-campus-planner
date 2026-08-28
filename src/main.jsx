import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ScheduleProvider } from './context/ScheduleContext.jsx'
import { NotificationProvider } from './context/NotificationContext.jsx'
import { ApiKeyProvider } from './context/ApiKeyContext.jsx'
import { ChatbotProvider } from './context/ChatbotContext.jsx'
import './styles/global.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ScheduleProvider>
          <NotificationProvider>
            <ApiKeyProvider>
              <ChatbotProvider>
                <App />
              </ChatbotProvider>
            </ApiKeyProvider>
          </NotificationProvider>
        </ScheduleProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
