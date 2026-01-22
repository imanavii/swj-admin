"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/app/lib/supabase"
import { Search, Check, ExternalLink, Loader2 } from "lucide-react"

export default function VerifyPage() {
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
      .eq("is_verified", false) // Only show pending
      .order("created_at", { ascending: false })
    
    if (data) setUsers(data)
    setLoading(false)
  }

  const verifyUser = async (id: string) => {
    await supabase.from("registrations").update({ is_verified: true }).eq("id", id)
    // Remove from list
    setUsers(users.filter(u => u.id !== id))
  }

  const filtered = users.filter(u => 
    u.name?.toLowerCase().includes(search.toLowerCase()) || 
    u.phone?.includes(search)
  )

  if (loading) return <div className="flex h-full items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-2xl font-bold">Pending Verification</h2>
          <p className="text-sm text-white/50">{filtered.length} users waiting</p>
        </div>
        
        <input 
          placeholder="Search..." 
          className="bg-[#1a1a1a] border border-white/20 rounded-lg px-4 py-2 text-sm w-64 outline-none focus:border-[#F4B342]"
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((user) => (
            <div key={user.id} className="bg-[#1a1a1a] border border-white/10 p-5 rounded-xl hover:border-white/20 transition-all">
                <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-bold text-white">{user.name}</h3>
                      <p className="text-xs text-white/50">{user.phone}</p>
                    </div>
                    <span className="text-xs font-mono bg-white/5 px-2 py-1 rounded text-white/40">
                      UTR: {user.transaction_id}
                    </span>
                </div>

                {/* Screenshot Link */}
                <a 
                  href={user.screenshot_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="block w-full bg-black/30 border border-white/5 rounded p-3 mb-4 hover:bg-black/50 transition-colors group"
                >
                  <div className="flex items-center justify-center gap-2 text-xs text-[#F4B342]">
                    <ExternalLink className="w-3 h-3" /> View Payment Screenshot
                  </div>
                </a>

                <button 
                    onClick={() => verifyUser(user.id)}
                    className="w-full py-2.5 bg-green-600/20 border border-green-600/50 text-green-500 hover:bg-green-600 hover:text-white rounded-lg transition-all text-sm font-bold flex items-center justify-center gap-2"
                >
                    <Check className="w-4 h-4" /> VERIFY USER
                </button>
            </div>
        ))}
        
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-20 text-white/30 border-2 border-dashed border-white/5 rounded-xl">
            All caught up! No pending verifications.
          </div>
        )}
      </div>
    </div>
  )
}