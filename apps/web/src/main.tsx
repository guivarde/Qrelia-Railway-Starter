import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider, Link } from 'react-router-dom'
import './index.css'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import SOS from './pages/SOS'
import PublicTag from './pages/PublicTag'
import Claim from './pages/Claim'

const Layout: React.FC<{children?: React.ReactNode}> = ({ children }) => {
  const [dark, setDark] = React.useState<boolean>(() => localStorage.getItem('theme') === 'dark')
  React.useEffect(()=>{ document.documentElement.classList.toggle('dark', dark); localStorage.setItem('theme', dark?'dark':'light') },[dark])
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 backdrop-blur bg-white/70 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800">
        <div className="container flex items-center justify-between h-16">
          <Link to="/" className="font-semibold">Qrelia</Link>
          <nav className="flex items-center gap-3">
            <Link to="/dashboard" className="btn-outline">Dashboard</Link>
            <button onClick={()=>setDark(d=>!d)} className="btn-outline">{dark?'Light':'Dark'}</button>
          </nav>
        </div>
      </header>
      <main className="container py-8">{children}</main>
    </div>
  )
}

const router = createBrowserRouter([
  { path: '/', element: <Layout><Login/></Layout> },
  { path: '/login', element: <Layout><Login/></Layout> },
  { path: '/dashboard', element: <Layout><Dashboard/></Layout> },
  { path: '/sos', element: <Layout><SOS/></Layout> },
  { path: '/tag/:id', element: <PublicTag/> },
  { path: '/claim', element: <Layout><Claim/></Layout> },
])

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><RouterProvider router={router} /></React.StrictMode>
)
