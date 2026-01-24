"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/app/lib/supabase";
import {
  ChevronDown,
  ChevronRight,
  UserPlus,
  CheckCircle,
  Loader2,
  Plus,
  Trash2,
  X,
  Save,
  Users,
  Edit2,
  Search,
} from "lucide-react";
import { RetroDialog } from "@/app/components/RetroDialog";

export default function TeamsPage() {
  const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // New Team Modal
  const [isCreating, setIsCreating] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamID, setNewTeamID] = useState("");

  // Add Member Search Modal State
  const [addingToTeamId, setAddingToTeamId] = useState<string | null>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);

  const [dialog, setDialog] = useState({
    isOpen: false,
    title: "",
    message: "",
    type: "info" as any,
  });

  useEffect(() => {
    fetchTeams();
  }, []);

  // Auto-search effect
  useEffect(() => {
    if (memberSearch.length > 1) {
      const timer = setTimeout(async () => {
        const { data } = await supabase
          .from("registrations")
          .select("*")
          .or(
            `name.ilike.%${memberSearch}%,registration_number.ilike.%${memberSearch}%`
          )
          .limit(5);
        if (data) setSearchResults(data);
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setSearchResults([]);
    }
  }, [memberSearch]);

  const fetchTeams = async () => {
    const { data } = await supabase
      .from("team")
      .select(
        `
        *,
        teamparticipant (
          id,
          is_leader,
          registration_id,
          registrations ( id, name, phone, registration_number, branch )
        )
      `
      )
      .order("teamid");
    if (data) setTeams(data);
    setLoading(false);
  };

  // --- ACTIONS ---

  const handleCreateTeam = async () => {
    if (!newTeamName || !newTeamID) return alert("Please fill all fields");
    const { error } = await supabase.from("team").insert({
      name: newTeamName,
      teamid: newTeamID,
      password: "1234",
      status: "ACTIVE",
      submissionstatus: "PENDING",
    });
    if (error) alert(error.message);
    else {
      setIsCreating(false);
      setNewTeamName("");
      setNewTeamID("");
      fetchTeams();
    }
  };

  const saveTeam = async (id: string, updates: any) => {
    setTeams(teams.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    await supabase.from("team").update(updates).eq("id", id);
    setEditingId(null);
  };

  const deleteTeam = async (id: string) => {
    if (!confirm("Delete team?")) return;
    await supabase.from("team").delete().eq("id", id);
    fetchTeams();
  };

  const confirmAddMember = async (userId: string) => {
    if (!addingToTeamId) return;
    const { error } = await supabase.from("teamparticipant").insert({
      team_id: addingToTeamId,
      registration_id: userId,
    });
    if (error) alert("Error: " + error.message);
    else {
      setAddingToTeamId(null); // Close modal
      setMemberSearch("");
      fetchTeams();
    }
  };

  const removeMember = async (recordId: string) => {
    if (!confirm("Remove member?")) return;
    await supabase.from("teamparticipant").delete().eq("id", recordId);
    fetchTeams();
  };

  const makeLeader = async (teamId: string, recordId: string) => {
    await supabase
      .from("teamparticipant")
      .update({ is_leader: false })
      .eq("team_id", teamId);
    await supabase
      .from("teamparticipant")
      .update({ is_leader: true })
      .eq("id", recordId);
    fetchTeams();
  };

  if (loading)
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#F4B342]" />
      </div>
    );

  return (
    <div className="space-y-8 pb-20 relative">
      <RetroDialog
        {...dialog}
        onClose={() => setDialog((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* HEADER */}
      <div className="flex justify-between items-center bg-[#1a1a1a] p-4 rounded-xl border border-white/10">
        <div>
          <h2 className="text-xl font-bold text-white">Teams Management</h2>
          <p className="text-xs text-white/50">
            {teams.length} Teams Registered
          </p>
        </div>
        <button
          onClick={() => setIsCreating(true)}
          className="bg-[#F4B342] text-black px-4 py-2 rounded text-sm font-bold hover:bg-[#e5a63a] flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Team
        </button>
      </div>

      {/* CREATE MODAL */}
      {isCreating && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[50] p-4 backdrop-blur-sm">
          <div className="bg-[#1a1a1a] border border-[#F4B342] p-6 rounded-xl w-full max-w-md shadow-2xl">
            <h3 className="text-[#F4B342] font-bold mb-4">
              INITIALIZE NEW TEAM
            </h3>
            <div className="space-y-4">
              <input
                className="w-full bg-black border border-white/20 p-3 rounded text-white focus:border-[#F4B342] outline-none"
                placeholder="Team Name"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
              />
              <input
                className="w-full bg-black border border-white/20 p-3 rounded text-white focus:border-[#F4B342] outline-none"
                placeholder="Team ID (T-XX)"
                value={newTeamID}
                onChange={(e) => setNewTeamID(e.target.value)}
              />
              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleCreateTeam}
                  className="flex-1 bg-green-600 text-white py-3 rounded font-bold hover:bg-green-500"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setIsCreating(false)}
                  className="flex-1 bg-white/10 text-white py-3 rounded font-bold hover:bg-white/20"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD MEMBER SEARCH MODAL */}
      {addingToTeamId && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4 backdrop-blur-sm">
          <div className="bg-[#1a1a1a] border border-[#00E5FF] p-6 rounded-xl w-full max-w-md shadow-2xl h-[400px] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-[#00E5FF] font-bold">ADD TEAM MEMBER</h3>
              <button onClick={() => setAddingToTeamId(null)}>
                <X className="text-white/50 hover:text-white" />
              </button>
            </div>

            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
              <input
                className="w-full bg-black border border-white/20 p-3 pl-10 rounded text-white focus:border-[#00E5FF] outline-none placeholder:text-white/30"
                placeholder="Search Name or Reg No..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                autoFocus
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-2">
              {memberSearch.length < 2 ? (
                <p className="text-center text-white/30 text-xs mt-10">
                  Type to search students...
                </p>
              ) : searchResults.length === 0 ? (
                <p className="text-center text-white/30 text-xs mt-10">
                  No students found.
                </p>
              ) : (
                searchResults.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => confirmAddMember(user.id)}
                    className="w-full text-left bg-white/5 p-3 rounded hover:bg-[#00E5FF]/20 border border-transparent hover:border-[#00E5FF]/50 transition-all group"
                  >
                    <div className="font-bold text-white group-hover:text-[#00E5FF]">
                      {user.name}
                    </div>
                    <div className="text-xs text-white/50">
                      {user.registration_number} • {user.branch}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* BENTO GRID */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {teams.map((team) => {
          const isEditing = editingId === team.id;
          return (
            <div
              key={team.id}
              className="bg-[#1a1a1a] border border-white/10 rounded-xl overflow-hidden shadow-sm hover:border-white/20 transition-all flex flex-col"
            >
              {/* HEADER */}
              <div className="p-4 flex flex-col gap-4 border-b border-white/5">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-[#F4B342] bg-[#F4B342]/10 px-2 py-1 rounded">
                      {team.teamid}
                    </span>
                    {isEditing ? (
                      <input
                        id={`name-${team.id}`}
                        defaultValue={team.name}
                        className="bg-black border border-white/20 rounded px-2 py-1 text-lg font-bold w-48 text-white"
                      />
                    ) : (
                      <h3 className="font-bold text-white text-lg">
                        {team.name}
                      </h3>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      if (isEditing) {
                        const name = (
                          document.getElementById(
                            `name-${team.id}`
                          ) as HTMLInputElement
                        ).value;
                        const room = (
                          document.getElementById(
                            `room-${team.id}`
                          ) as HTMLInputElement
                        ).value;
                        const slot = (
                          document.getElementById(
                            `slot-${team.id}`
                          ) as HTMLInputElement
                        ).value;
                        saveTeam(team.id, {
                          name,
                          room_number: room,
                          presentation_slot: slot,
                        });
                      } else setEditingId(team.id);
                    }}
                    className="text-white/30 hover:text-white p-1"
                  >
                    {isEditing ? (
                      <Save className="w-4 h-4 text-green-500" />
                    ) : (
                      <Edit2 className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-black/20 p-2 rounded border border-white/5">
                    <label className="text-[10px] text-white/30 uppercase block">
                      ROOM
                    </label>
                    {isEditing ? (
                      <input
                        id={`room-${team.id}`}
                        defaultValue={team.room_number}
                        className="bg-transparent text-sm w-full text-white outline-none border-b border-white/20"
                      />
                    ) : (
                      <span className="text-sm text-white">
                        {team.room_number || "-"}
                      </span>
                    )}
                  </div>
                  <div className="bg-black/20 p-2 rounded border border-white/5">
                    <label className="text-[10px] text-white/30 uppercase block">
                      SLOT
                    </label>
                    {isEditing ? (
                      <input
                        id={`slot-${team.id}`}
                        defaultValue={team.presentation_slot}
                        className="bg-transparent text-sm w-full text-white outline-none border-b border-white/20"
                      />
                    ) : (
                      <span className="text-sm text-white">
                        {team.presentation_slot || "-"}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* MEMBERS */}
              <div className="p-4 flex-1 bg-[#0f0f0f]">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-xs text-white/30 uppercase tracking-widest font-bold flex items-center gap-2">
                    <Users className="w-3 h-3" /> Roster
                  </h4>
                  <button
                    onClick={() => setAddingToTeamId(team.id)}
                    className="text-xs text-[#00E5FF] hover:underline flex items-center gap-1"
                  >
                    <UserPlus className="w-3 h-3" /> Add
                  </button>
                </div>

                <div className="space-y-2">
                  {team.teamparticipant.length === 0 && (
                    <p className="text-xs text-white/20 italic">No members.</p>
                  )}
                  {team.teamparticipant.map((tp: any) => (
                    <div
                      key={tp.id}
                      className="flex justify-between items-center bg-white/5 p-2 rounded group"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-sm text-white">
                            {tp.registrations?.name}
                          </p>
                          {tp.is_leader ? (
                            <span className="text-[9px] bg-[#F4B342] text-black px-1.5 rounded font-bold">
                              LEADER
                            </span>
                          ) : (
                            <button
                              onClick={() => makeLeader(team.id, tp.id)}
                              className="text-[9px] text-white/20 border border-white/10 px-1.5 rounded hover:bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              Make Leader
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-white/40">
                          {tp.registrations?.phone}
                        </p>
                      </div>
                      <button
                        onClick={() => removeMember(tp.id)}
                        className="text-white/10 hover:text-red-500"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* ACTIONS */}
              <div className="p-3 bg-[#151515] border-t border-white/5 flex gap-2">
                {team.is_verified ? (
                  <button
                    onClick={() => saveTeam(team.id, { is_verified: false })}
                    className="flex-1 bg-green-900/20 text-green-500 py-1.5 rounded text-xs font-bold border border-green-500/20 flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-3 h-3" /> Verified
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      if (!team.room_number) return alert("Assign Room");
                      saveTeam(team.id, { is_verified: true });
                    }}
                    className="flex-1 bg-[#F4B342] text-black py-1.5 rounded text-xs font-bold hover:bg-[#e5a63a]"
                  >
                    Verify Team
                  </button>
                )}
                <button
                  onClick={() => deleteTeam(team.id)}
                  className="px-3 bg-white/5 hover:bg-red-900/20 hover:text-red-500 rounded text-white/30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
