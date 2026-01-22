"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import "./globals.css";

// --- CHANGE THIS PASSWORD ---
const ADMIN_PASS = "SWJ-ADMIN-2026";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isAuth, setIsAuth] = useState(false);
  const [pass, setPass] = useState("");
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMounted(true);
    if (localStorage.getItem("swj_admin_session") === "true") {
      setIsAuth(true);
    }
  }, []);

  if (!mounted)
    return (
      <html lang="en">
        <body></body>
      </html>
    );

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pass === ADMIN_PASS) {
      localStorage.setItem("swj_admin_session", "true");
      setIsAuth(true);
    } else {
      alert("ACCESS DENIED: Invalid Passphrase");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("swj_admin_session");
    setIsAuth(false);
  };

  // --- LOGIN SCREEN ---
  if (!isAuth) {
    return (
      <html lang="en">
        <body className="bg-black text-white font-mono">
          <div className="min-h-screen flex items-center justify-center p-4">
            <form
              onSubmit={handleLogin}
              className="w-full max-w-md bg-[#111] border border-green-900 p-8 rounded-xl text-center shadow-2xl"
              suppressHydrationWarning
            >
              <h1 className="text-2xl text-green-500 mb-2 font-bold tracking-widest">
                MISSION CONTROL
              </h1>
              <p className="text-green-800 text-xs mb-6">
                RESTRICTED AREA. AUTHORIZED PERSONNEL ONLY.
              </p>

              <input
                type="password"
                className="w-full bg-black border border-green-800 p-3 text-center text-green-500 rounded mb-4 focus:border-green-500 outline-none placeholder:text-green-900"
                placeholder="ENTER PASSPHRASE"
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                suppressHydrationWarning
              />
              <button className="w-full bg-green-900/30 border border-green-600 text-green-500 py-3 rounded hover:bg-green-500 hover:text-black transition-all font-bold tracking-widest">
                AUTHENTICATE
              </button>
            </form>
          </div>
        </body>
      </html>
    );
  }

  // --- AUTHENTICATED DASHBOARD LAYOUT ---
  const navLinks = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/registrations", label: "Registrations", icon: Users },
    { href: "/teams", label: "Manage Teams", icon: ShieldCheck },
    { href: "/verify", label: "Verification", icon: UserCheck },
  ];

  return (
    <html lang="en">
      <body className="bg-[#0a0a0a] text-white font-sans">
        <div className="min-h-screen flex flex-col md:flex-row">
          {/* SIDEBAR */}
          <aside className="w-full md:w-64 bg-[#111] border-r border-white/10 p-6 flex flex-col shrink-0">
            <div className="flex items-center gap-3 mb-10">
              <div className="w-8 h-8 bg-[#F4B342] rounded flex items-center justify-center font-bold text-black font-mono">
                A
              </div>
              <h1 className="font-bold tracking-widest text-lg font-mono text-[#F4B342]">
                ADMIN
              </h1>
            </div>

            <nav className="flex-1 space-y-1">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                      isActive
                        ? "bg-white/10 text-white shadow-md border border-white/5"
                        : "text-white/50 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <link.icon className="w-5 h-5" />
                    <span className="text-sm font-medium">{link.label}</span>
                  </Link>
                );
              })}
            </nav>

            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-500/10 rounded-lg mt-auto transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-sm font-medium">Logout</span>
            </button>
          </aside>

          {/* MAIN CONTENT */}
          <main className="flex-1 overflow-y-auto h-screen bg-[#0a0a0a]">
            <div className="p-6 md:p-10 max-w-7xl mx-auto">{children}</div>
          </main>
        </div>
      </body>
    </html>
  );
}
