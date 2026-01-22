"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/app/lib/supabase"
import { ChevronDown, ChevronRight, UserPlus, CheckCircle, Loader2, Plus, Trash2, X } from "lucide-react"
import { RetroDialog } from "@/app/components/RetroDialog" // Ensure you have this or remove if using alert

export default function TeamsPage() {
  const [teams, setTeams] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  
  // Modal State for New Team
  const [isCreating, setIsCreating] = useState(false)
  const [newTeamName, setNewTeamName] = useState("")
  const [newTeamID, setNewTeamID] = useState("")

  useEffect(() => {
    fetchTeams()
  }, [])

  const fetchTeams = async () => {
    const { data } = await supabase
      .from("team")
      .select(`*, teamparticipant ( is_leader, registrations ( * ) )`)
      .order('teamid') // Sort T-01, T-02
    
    if (data) setTeams(data)
    setLoading(false)
  }

  // --- ACTIONS ---

  const handleCreateTeam = async () => {
    if (!newTeamName || !newTeamID) return alert("Please fill all fields")
    
    const { error } = await supabase.from("team").insert({
        name: newTeamName,
        teamid: newTeamID,
        password: "1234", // Default password for new teams
        status: "ACTIVE",
        submissionstatus: "PENDING"
    })
    
    if (error) alert(error.message)
    else {
        setIsCreating(false)
        setNewTeamName("")
        setNewTeamID("")
        fetchTeams()
    }
  }

  const updateField = async (id: string, field: string, value: string) => {
    // Optimistic Update
    setTeams(teams.map(t => t.id === id ? { ...t, [field]: value } : t))
    // DB Update
    await supabase.from("team").update({ [field]: value }).eq("id", id)
  }

  const verifyTeam = async (id: string, room: string) => {
    if (!room || room.trim() === "") {
        alert("⚠️ Cannot verify team without a Room Number.")
        return
    }
    await supabase.from("team").update({ is_verified: true }).eq("id", id)
    fetchTeams()
  }

  const deleteTeam = async (id: string) => {
    if (!confirm("Are you sure? This will delete the team and unlink all members.")) return
    await supabase.from("team").delete().eq("id", id)
    fetchTeams()
  }

  const addMember = async (teamId: string) => {
    const phone = prompt("Enter Participant Phone Number:")
    if (!phone) return

    // 1. Find user
    const { data: user } = await supabase.from("registrations").select("id").eq("phone", phone.trim()).single()
    if (!user) { alert("User not found in registrations!"); return }

    // 2. Add to team
    const { error } = await supabase.from("teamparticipant").insert({
      team_id: teamId,
      registration_id: user.id
    })

    if (error) alert("Error: " + error.message)
    else fetchTeams()
  }

  if (loading) return <div className="flex h-full items-center justify-center"><Loader2 className="w-8 h-8 animate-spin" /></div>

  return (
    <div className="space-y-6">
      
      {/* HEADER + ADD BUTTON */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Manage Teams</h2>
        <button 
            onClick={() => setIsCreating(true)}
            className="bg-[#F4B342] text-black px-4 py-2 rounded font-bold flex items-center gap-2 hover:bg-[#e5a63a] transition-colors"
        >
            <Plus className="w-4 h-4" /> Create Team
        </button>
      </div>

      {/* CREATE TEAM FORM (Inline) */}
      {isCreating && (
        <div className="bg-[#1a1a1a] border border-[#F4B342] p-4 rounded-xl flex flex-col md:flex-row gap-4 items-end mb-6 animate-in fade-in slide-in-from-top-4">
            <div className="flex-1 w-full">
                <label className="text-[10px] uppercase text-white/50 block mb-1">Team Name</label>
                <input 
                    className="w-full bg-black border border-white/20 p-2 rounded text-sm text-white focus:border-[#F4B342] outline-none" 
                    placeholder="e.g. The Innovators" 
                    value={newTeamName}
                    onChange={e => setNewTeamName(e.target.value)} 
                />
            </div>
            <div className="w-full md:w-32">
                <label className="text-[10px] uppercase text-white/50 block mb-1">Team ID</label>
                <input 
                    className="w-full bg-black border border-white/20 p-2 rounded text-sm text-white focus:border-[#F4B342] outline-none" 
                    placeholder="T-01" 
                    value={newTeamID}
                    onChange={e => setNewTeamID(e.target.value)} 
                />
            </div>
            <div className="flex gap-2">
                <button onClick={handleCreateTeam} className="bg-green-600 text-white px-4 py-2 rounded text-sm font-bold hover:bg-green-500">Save</button>
                <button onClick={() => setIsCreating(false)} className="bg-red-600/20 text-red-500 px-4 py-2 rounded text-sm font-bold hover:bg-red-600/30">Cancel</button>
            </div>
        </div>
      )}

      {/* TEAM LIST */}
      <div className="space-y-3">
        {teams.map((team) => (
          <div key={team.id} className="bg-[#1a1a1a] border border-white/10 rounded-xl overflow-hidden shadow-sm hover:border-white/20 transition-all">
            
            {/* COLLAPSED HEADER */}
            <div className="p-4 flex flex-col md:flex-row items-start md:items-center gap-4">
              
              {/* EXPAND BUTTON */}
              <button onClick={() => setExpanded(expanded === team.id ? null : team.id)} className="pt-1 md:pt-0">
                {expanded === team.id ? <ChevronDown className="text-white/50" /> : <ChevronRight className="text-white/50" />}
              </button>

              <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-4 w-full items-center">
                
                {/* NAME & ID */}
                <div className="md:col-span-4">
                    <h3 className="font-bold text-white text-lg">{team.name}</h3>
                    <span className="text-xs font-mono text-[#F4B342] bg-[#F4B342]/10 px-2 py-0.5 rounded">{team.teamid}</span>
                </div>

                {/* ROOM NUMBER (Editable) */}
                <div className="md:col-span-3">
                    <label className="text-[10px] text-white/30 uppercase block mb-1">Room No</label>
                    <input 
                        defaultValue={team.room_number}
                        className="bg-black/30 border border-white/10 rounded px-2 py-1 text-white text-sm w-full focus:border-[#F4B342] outline-none transition-colors placeholder:text-white/20"
                        placeholder="Assign Room"
                        onBlur={(e) => updateField(team.id, 'room_number', e.target.value)}
                    />
                </div>

                {/* TIME SLOT (Editable) */}
                <div className="md:col-span-3">
                    <label className="text-[10px] text-white/30 uppercase block mb-1">Time Slot</label>
                    <input 
                        defaultValue={team.presentation_slot}
                        className="bg-black/30 border border-white/10 rounded px-2 py-1 text-white text-sm w-full focus:border-[#F4B342] outline-none transition-colors placeholder:text-white/20"
                        placeholder="10:00 - 10:15"
                        onBlur={(e) => updateField(team.id, 'presentation_slot', e.target.value)}
                    />
                </div>

                {/* VERIFY BUTTON */}
                <div className="md:col-span-2 text-right">
                    {team.is_verified ? (
                        <div className="flex flex-col items-end gap-1">
                            <span className="text-green-500 flex items-center gap-1 text-xs bg-green-500/10 px-3 py-1 rounded-full border border-green-500/20 font-bold">
                                <CheckCircle className="w-3 h-3"/> Verified
                            </span>
                            <button onClick={() => updateField(team.id, 'is_verified', 'false')} className="text-[10px] text-red-400 hover:text-red-300 underline">Undo</button>
                        </div>
                    ) : (
                        <button 
                            onClick={() => verifyTeam(team.id, team.room_number)}
                            className="bg-[#F4B342] text-black px-4 py-1.5 rounded text-xs font-bold hover:bg-[#e5a63a] transition-colors w-full"
                        >
                            Verify
                        </button>
                    )}
                </div>

              </div>
            </div>

            {/* EXPANDED SECTION (MEMBERS) */}
            {expanded === team.id && (
              <div className="p-4 bg-black/20 border-t border-white/5">
                <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs text-white/30 uppercase tracking-widest font-bold">Team Roster</h4>
                    <div className="flex gap-3">
                        <button onClick={() => addMember(team.id)} className="text-xs flex items-center gap-1 text-[#00E5FF] hover:text-[#00E5FF]/80 transition-colors bg-[#00E5FF]/10 px-2 py-1 rounded border border-[#00E5FF]/20">
                            <UserPlus className="w-3 h-3" /> Add Member
                        </button>
                        <button onClick={() => deleteTeam(team.id)} className="text-xs flex items-center gap-1 text-red-500 hover:text-red-400 transition-colors bg-red-500/10 px-2 py-1 rounded border border-red-500/20">
                            <Trash2 className="w-3 h-3" /> Delete Team
                        </button>
                    </div>
                </div>
                
                {team.teamparticipant.length === 0 ? (
                    <p className="text-xs text-white/20 italic p-2 border border-dashed border-white/10 rounded">No members added yet.</p>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {team.teamparticipant.map((tp: any) => (
                            <div key={tp.registrations.id} className="bg-white/5 p-3 rounded-lg border border-white/5 flex justify-between items-center group hover:border-white/10 transition-colors">
                                <div>
                                    <p className="font-bold text-sm text-white flex items-center gap-2">
                                    {tp.registrations.name} 
                                    {tp.is_leader && <span className="text-[10px] bg-[#F4B342] text-black px-1 rounded font-bold">LEADER</span>}
                                    </p>
                                    <p className="text-xs text-white/40">{tp.registrations.phone}</p>
                                </div>
                                <button 
                                    // Optional: Add logic to remove member here if needed
                                    className="text-white/20 hover:text-red-500 transition-colors"
                                    onClick={() => {
                                        if(confirm("Remove member?")) {
                                            supabase.from("teamparticipant").delete().eq("registration_id", tp.registrations.id).then(() => fetchTeams())
                                        }
                                    }}
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}