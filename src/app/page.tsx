"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/app/lib/supabase"
import { Download, Save, Loader2, Unlock, Lock, PlayCircle, StopCircle, Eye } from "lucide-react"

export default function AdminDashboard() {
  const [teams, setTeams] = useState<any[]>([])
  const [config, setConfig] = useState({ voting_open: false, submissions_open: false })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    // 1. Fetch System Config
    const { data: configData } = await supabase.from("system_config").select("*").single()
    if (configData) setConfig(configData)

    // 2. Fetch Teams + Leaders + PPTs
    const { data } = await supabase
      .from("team")
      .select(`
        *,
        teamparticipant (
          is_leader,
          registrations ( name )
        )
      `)
      .order('teamid') // Sort by T-01, T-02
    
    if (data) {
      const formatted = data.map((t: any) => ({
        ...t,
        // Find the leader's name safely
        leaderName: t.teamparticipant?.find((p: any) => p.is_leader)?.registrations?.name || "Unknown"
      }))
      setTeams(formatted)
    }
    setLoading(false)
  }

  const toggleConfig = async (key: 'voting_open' | 'submissions_open') => {
    const newValue = !config[key]
    setConfig(prev => ({ ...prev, [key]: newValue })) // UI Update
    await supabase.from("system_config").update({ [key]: newValue }).eq("id", 1) // DB Update
  }

  const updateSlot = async (id: string, slot: string) => {
    await supabase.from("team").update({ presentation_slot: slot }).eq("id", id)
    // No alert needed, it saves silently
  }

  if (loading) return <div className="flex h-full items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-[#F4B342]" /></div>

  return (
    <div className="space-y-10">
      
      {/* --- KILL SWITCHES --- */}
      <div>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <PlayCircle className="w-5 h-5 text-[#F4B342]" /> System Controls
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* PPT SUBMISSION TOGGLE */}
          <div className={`p-6 rounded-xl border-2 transition-all ${config.submissions_open ? 'bg-green-900/10 border-green-500/50' : 'bg-red-900/10 border-red-500/50'}`}>
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-lg mb-1">PPT Submissions</h3>
                <p className={`text-xs font-mono ${config.submissions_open ? 'text-green-400' : 'text-red-400'}`}>
                  {config.submissions_open ? "STATUS: ONLINE (OPEN)" : "STATUS: OFFLINE (LOCKED)"}
                </p>
              </div>
              <button 
                onClick={() => toggleConfig('submissions_open')} 
                className={`p-3 rounded-full border transition-all ${config.submissions_open ? 'bg-green-500 text-black border-green-400' : 'bg-transparent text-red-500 border-red-500 hover:bg-red-500/10'}`}
              >
                {config.submissions_open ? <Unlock className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* VOTING TOGGLE */}
          <div className={`p-6 rounded-xl border-2 transition-all ${config.voting_open ? 'bg-green-900/10 border-green-500/50' : 'bg-red-900/10 border-red-500/50'}`}>
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-lg mb-1">Voting System</h3>
                <p className={`text-xs font-mono ${config.voting_open ? 'text-green-400' : 'text-red-400'}`}>
                  {config.voting_open ? "STATUS: ONLINE (OPEN)" : "STATUS: OFFLINE (LOCKED)"}
                </p>
              </div>
              <button 
                onClick={() => toggleConfig('voting_open')} 
                className={`p-3 rounded-full border transition-all ${config.voting_open ? 'bg-green-500 text-black border-green-400' : 'bg-transparent text-red-500 border-red-500 hover:bg-red-500/10'}`}
              >
                {config.voting_open ? <Unlock className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* --- TEAM GRID --- */}
      <div>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Eye className="w-5 h-5 text-[#F4B342]" /> Team Presentations
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teams.map((team) => (
            <div key={team.id} className="bg-[#151515] border border-white/5 p-5 rounded-xl hover:border-[#F4B342]/30 transition-colors">
              
              {/* Header */}
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-bold text-lg text-white leading-tight">{team.name}</h3>
                  <p className="text-xs text-white/40 mt-1">Leader: {team.leaderName}</p>
                </div>
                <span className="font-mono text-xs bg-white/5 px-2 py-1 rounded text-[#F4B342] border border-white/5">
                  {team.teamid}
                </span>
              </div>

              {/* PPT Download */}
              <div className="mb-4">
                {team.presentationlink ? (
                  <a 
                    href={team.presentationlink} 
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2 w-full bg-[#00E5FF]/10 text-[#00E5FF] py-2 rounded text-sm font-medium hover:bg-[#00E5FF]/20 transition-colors border border-[#00E5FF]/20"
                  >
                    <Download className="w-4 h-4" /> Download PPT
                  </a>
                ) : (
                  <div className="flex items-center justify-center gap-2 w-full bg-white/5 text-white/30 py-2 rounded text-sm border border-dashed border-white/10 cursor-not-allowed">
                    No Submission Yet
                  </div>
                )}
              </div>

              {/* Slot Editor */}
              <div className="bg-black/30 p-2 rounded-lg border border-white/5">
                <label className="text-[10px] text-white/30 uppercase tracking-wider block mb-1">Presentation Slot</label>
                <div className="flex gap-2">
                  <input 
                    defaultValue={team.presentation_slot}
                    className="flex-1 bg-transparent text-sm text-white focus:text-[#F4B342] outline-none placeholder:text-white/20"
                    placeholder="Set Time..."
                    id={`slot-${team.id}`}
                    onBlur={(e) => updateSlot(team.id, e.target.value)} // Auto-save on click away
                  />
                  <Save className="w-4 h-4 text-white/20" />
                </div>
              </div>

            </div>
          ))}
        </div>
      </div>

    </div>
  )
}