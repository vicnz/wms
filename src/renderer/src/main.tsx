import './assets/main.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AppRouterManager from './routes'
import { AuthProvider } from './context/AuthContext'
import { ToastContainer } from 'react-toastify'
import { TooltipProvider } from './components/ui/tooltip'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastContainer position="top-center" />
    <AuthProvider>
      <TooltipProvider>
        <AppRouterManager />
      </TooltipProvider>
    </AuthProvider>
  </StrictMode>
)
