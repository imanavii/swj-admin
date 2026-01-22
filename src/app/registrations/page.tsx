"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/app/lib/supabase"
import { Search, UserCheck, UserX, Loader2 } from "lucide-react"

export default function RegistrationsPage() {
  const [users, setUsers] = useState<any[]>([])
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    const { data } = await supabase
      .from("registrations")
      .select("*")
      .order('name', { ascending: true })
    
    if (data) setUsers(data)
    setLoading(false)
  }

  const toggleAttendance = async (id: string, currentStatus: boolean) => {
    // Optimistic Update
    setUsers(users.map(u => u.id === id ? { ...u, is_present: !currentStatus } : u))
    // DB Update
    await supabase.from("registrations").update({ is_present: !currentStatus }).eq("id", id)
  }

  const filtered = users.filter(u => 
    u.name?.toLowerCase().includes(search.toLowerCase()) || 
    u.registration_number?.toLowerCase().includes(search.toLowerCase()) ||
    u.phone?.includes(search)
  )

  if (loading) return <div className="flex h-full items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold">Registrations</h2>
          <span className="bg-white/10 px-2 py-1 rounded text-xs text-white/60">{users.length} Total</span>
        </div>
        
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
          <input 
            placeholder="Search Name, Reg No, Phone..." 
            className="w-full bg-[#1a1a1a] border border-white/20 rounded-lg pl-10 pr-4 py-2 text-sm outline-none focus:border-[#F4B342] transition-colors"
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-[#1a1a1a] rounded-xl border border-white/10 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-black/40 text-white/40 uppercase text-xs font-medium border-b border-white/5">
              <tr>
                <th className="p-4">Student</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-white/5 transition-colors group">
                  <td className="p-4">
                    <div className="font-bold text-white mb-0.5">{u.name}</div>
                    <div className="text-xs text-white/50">{u.registration_number}</div>
                    <div className="text-xs text-white/40">{u.branch} ({u.year_of_study})</div>
                  </td>
                  <td className="p-4">
                    <div className="text-white/80">{u.phone}</div>
                    <div className="text-xs text-white/40">{u.email}</div>
                  </td>
                  <td className="p-4">
                    <div className="flex flex-col gap-1">
                      <span className={`text-[10px] px-2 py-0.5 rounded w-fit ${u.is_verified ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'}`}>
                        {u.is_verified ? "Verified" : "Pending"}
                      </span>
                      {u.referral_code && <span className="text-[10px] text-white/30">Ref: {u.referral_code}</span>}
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <button
                      onClick={() => toggleAttendance(u.id, u.is_present)}
                      className={`
                        inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border
                        ${u.is_present 
                          ? 'bg-blue-600/20 border-blue-500 text-blue-400 hover:bg-blue-600/30' 
                          : 'bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white'
                        }
                      `}
                    >
                      {u.is_present ? <><UserCheck className="w-3 h-3" /> Present</> : <><UserX className="w-3 h-3" /> Absent</>}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}