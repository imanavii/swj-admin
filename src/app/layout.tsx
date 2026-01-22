"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Users, UserCheck, ShieldCheck, LogOut, CheckCircle2 } from "lucide-react"
import "./globals.css" // Ensure CSS is imported

const ADMIN_PASS = "SWJ-ADMIN-2026" 

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const [isAuth, setIsAuth] = useState(false)
  const [pass, setPass] = useState("")
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    setMounted(true)
    if (localStorage.getItem("swj_admin_session") === "true") {
      setIsAuth(true)
    }
  }, [])

  if (!mounted) return (
    <html lang="en"><body></body></html>
  )

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    if (pass === ADMIN_PASS) {
      localStorage.setItem("swj_admin_session", "true")
      setIsAuth(true)
    } else {
      alert("ACCESS DENIED")
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("swj_admin_session")
    setIsAuth(false)
  }

  // --- LOGIN SCREEN ---
  if (!isAuth) {
    return (
      <html lang="en">
        <body className="bg-black text-white">
          <div className="min-h-screen flex items-center justify-center p-4">
            <form onSubmit={handleLogin} className="w-full max-w-md bg-[#111] border border-green-900 p-8 rounded-xl text-center">
              <h1 className="text-2xl text-green-500 mb-6 font-bold tracking-widest">MISSION CONTROL</h1>
              <input 
                type="password" 
                className="w-full bg-black border border-green-800 p-3 text-center text-green-500 rounded mb-4 outline-none"
                placeholder="ENTER PASSPHRASE"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
              />
              <button className="w-full bg-green-900/30 border border-green-600 text-green-500 py-3 rounded font-bold">
                AUTHENTICATE
              </button>
            </form>
          </div>
        </body>
      </html>
    )
  }

  // --- AUTHENTICATED LAYOUT ---
  const navLinks = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/registrations", label: "Registrations", icon: Users },
    { href: "/teams", label: "Manage Teams", icon: ShieldCheck },
    { href: "/verify", label: "Verification", icon: UserCheck },
  ]

  return (
    <html lang="en">
      <body className="bg-[#0a0a0a] text-white">
        <div className="min-h-screen flex flex-col md:flex-row">
          
          {/* SIDEBAR */}
          <aside className="w-full md:w-64 bg-[#111] border-r border-white/10 p-6 flex flex-col shrink-0">
            <div className="flex items-center gap-3 mb-10">
              <div className="w-8 h-8 bg-[#F4B342] rounded flex items-center justify-center font-bold text-black">A</div>
              <h1 className="font-bold tracking-widest text-lg">ADMIN</h1>
            </div>
            <nav className="flex-1 space-y-1">
              {navLinks.map((link) => {
                const isActive = pathname === link.href
                return (
                  <Link 
                    key={link.href} 
                    href={link.href}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                      isActive ? "bg-white/10 text-white" : "text-white/50 hover:text-white"
                    }`}
                  >
                    <link.icon className="w-5 h-5" />
                    <span className="text-sm font-medium">{link.label}</span>
                  </Link>
                )
              })}
            </nav>
            <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-500/10 rounded-lg mt-auto">
              <LogOut className="w-5 h-5" />
              <span className="text-sm">Logout</span>
            </button>
          </aside>

          {/* MAIN CONTENT */}
          <main className="flex-1 overflow-y-auto h-screen p-6 md:p-10">
            {children}
          </main>

        </div>
      </body>
    </html>
  )
}