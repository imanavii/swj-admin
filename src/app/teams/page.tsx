"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/app/lib/supabase"
import { ChevronDown, ChevronRight, UserPlus, CheckCircle, Loader2 } from "lucide-react"

export default function TeamsPage() {
  const [teams, setTeams] = useState<any[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchTeams()
  }, [])

  const fetchTeams = async () => {
    const { data } = await supabase
      .from("team")
      .select(`*, teamparticipant ( is_leader, registrations ( * ) )`)
      .order('name')
    if (data) setTeams(data)
    setLoading(false)
  }

  const verifyTeam = async (id: string) => {
    await supabase.from("team").update({ is_verified: true }).eq("id", id)
    fetchTeams()
  }

  const addMember = async (teamId: string) => {
    const phone = prompt("Enter Participant Phone Number:")
    if (!phone) return

    const { data: user } = await supabase.from("registrations").select("id").eq("phone", phone.trim()).single()
    if (!user) { alert("User not found!"); return }

    const { error } = await supabase.from("teamparticipant").insert({
      team_id: teamId,
      registration_id: user.id
    })

    if (error) alert("Error: " + error.message)
    else fetchTeams()
  }

  if (loading) return <div className="flex h-full items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Manage Teams</h2>
      <div className="space-y-3">
        {teams.map((team) => (
          <div key={team.id} className="bg-[#1a1a1a] border border-white/10 rounded-xl overflow-hidden">
            <div 
              className="p-4 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors"
              onClick={() => setExpanded(expanded === team.id ? null : team.id)}
            >
              <div className="flex items-center gap-4">
                {expanded === team.id ? <ChevronDown className="text-white/50" /> : <ChevronRight className="text-white/50" />}
                <div>
                  <h3 className="font-bold text-white text-lg">{team.name}</h3>
                  <p className="text-xs text-white/40">Room: {team.room_number || "NA"} • {team.teamparticipant.length} Members</p>
                </div>
              </div>
              <div>
                {team.is_verified ? (
                    <span className="text-green-500 flex items-center gap-1 text-xs bg-green-500/10 px-3 py-1 rounded-full border border-green-500/20">
                      <CheckCircle className="w-3 h-3"/> Verified
                    </span>
                ) : (
                    <button 
                      onClick={(e) => { e.stopPropagation(); verifyTeam(team.id); }}
                      className="bg-[#F4B342] text-black px-4 py-1.5 rounded text-xs font-bold hover:bg-[#e5a63a] transition-colors"
                    >
                      Verify Team
                    </button>
                )}
              </div>
            </div>

            {expanded === team.id && (
              <div className="p-4 bg-black/20 border-t border-white/5">
                <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs text-white/30 uppercase tracking-widest font-bold">Team Roster</h4>
                    <button onClick={() => addMember(team.id)} className="text-xs flex items-center gap-1 text-[#00E5FF] hover:text-[#00E5FF]/80 transition-colors">
                        <UserPlus className="w-3 h-3" /> Add Member
                    </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {team.teamparticipant.map((tp: any) => (
                        <div key={tp.registrations.id} className="bg-white/5 p-3 rounded-lg border border-white/5 flex justify-between items-center">
                            <div>
                                <p className="font-bold text-sm text-white flex items-center gap-2">
                                  {tp.registrations.name} 
                                  {tp.is_leader && <span className="text-[10px] bg-[#F4B342] text-black px-1 rounded font-bold">LEADER</span>}
                                </p>
                                <p className="text-xs text-white/40">{tp.registrations.phone}</p>
                            </div>
                        </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}