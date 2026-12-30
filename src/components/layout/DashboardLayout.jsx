import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import LogoutConfirmModal from '../common/LogoutConfirmModal'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function DashboardLayout({ onLogout }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)

  return (
    <div className="flex h-screen w-full overflow-hidden bg-gradient-to-br from-[#040d28] via-[#06153d] to-[#020818] text-white">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onLogout={() => setLogoutModalOpen(true)}
        />
        <main className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <Outlet />
        </main>
      </div>

      <LogoutConfirmModal
        isOpen={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={() => {
          setLogoutModalOpen(false)
          onLogout()
        }}
      />
    </div>
  )
}
