"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/app/lib/supabase";
import {
  Plus,
  Trash2,
  UserPlus,
  X,
  CheckCircle,
  Edit2,
  Save,
  Loader2,
  Users,
  Search,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

// ============================================================================
// TYPES
// ============================================================================

interface Registration {
  id: string;
  name: string;
  phone: string;
  registration_number: string;
  branch?: string;
}

interface TeamParticipant {
  id: string; // The teamparticipant record ID - CRUCIAL for deletion
  registration_id: string;
  team_id: string;
  is_leader: boolean;
  registrations: Registration;
}

interface Team {
  id: string;
  name: string;
  teamid: string;
  room_number: string | null;
  presentation_slot: string | null;
  is_verified: boolean;
  status: TeamStatus;
  submissionstatus: SubmissionStatus;
  teamparticipant: TeamParticipant[];
}

type TeamStatus = "ACTIVE" | "INACTIVE";
type SubmissionStatus = "PENDING" | "SUBMITTED" | "APPROVED";

// ============================================================================
// CONSTANTS
// ============================================================================

const TEAM_DEFAULTS = {
  PASSWORD: "1234",
  STATUS: "ACTIVE" as TeamStatus,
  SUBMISSION_STATUS: "PENDING" as SubmissionStatus,
};

const SEARCH_DEBOUNCE_MS = 300;
const SEARCH_MIN_LENGTH = 2;
const SEARCH_RESULTS_LIMIT = 10;

// ============================================================================
// COMPONENT
// ============================================================================

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [isCreating, setIsCreating] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamID, setNewTeamID] = useState("");
  const [creating, setCreating] = useState(false);

  const [addingToTeamId, setAddingToTeamId] = useState<string | null>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [searchResults, setSearchResults] = useState<Registration[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [adding, setAdding] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const editFormRefs = useRef<
    Map<string, { name: string; room: string; slot: string }>
  >(new Map());

  // ============================================================================
  // DATA FETCHING
  // ============================================================================

  const fetchTeams = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("team")
        .select(
          `
          *,
          teamparticipant (
            id,
            registration_id,
            team_id,
            is_leader,
            registrations (
              id,
              name,
              phone,
              registration_number,
              branch
            )
          )
        `
        )
        .order("teamid");

      if (error) throw error;
      if (data) {
        setTeams(data as Team[]);
        // 🔍 DEBUG: Log the first team's participant data
        console.log("📊 First team's participants:", data[0]?.teamparticipant);
        console.log("📊 Full team data structure:", data[0]);
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch teams");
      console.error("Fetch teams error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  // Auto-search with debouncing
  useEffect(() => {
    if (memberSearch.length < SEARCH_MIN_LENGTH) {
      setSearchResults([]);
      return;
    }

    setSearchLoading(true);
    const timer = setTimeout(async () => {
      try {
        const { data, error } = await supabase
          .from("registrations")
          .select("*")
          .or(
            `name.ilike.%${memberSearch}%,registration_number.ilike.%${memberSearch}%`
          )
          .limit(SEARCH_RESULTS_LIMIT);

        if (error) throw error;
        if (data) setSearchResults(data as Registration[]);
      } catch (err) {
        console.error("Search error:", err);
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [memberSearch]);

  // ============================================================================
  // HELPERS
  // ============================================================================

  const resetCreateForm = () => {
    setNewTeamName("");
    setNewTeamID("");
    setIsCreating(false);
    setError(null);
  };

  const resetMemberSearch = () => {
    setMemberSearch("");
    setSearchResults([]);
    setAddingToTeamId(null);
    setError(null);
  };

  // ============================================================================
  // CRUD OPERATIONS
  // ============================================================================

  const handleCreateTeam = async () => {
    if (!newTeamName.trim() || !newTeamID.trim()) {
      setError("Please fill all fields");
      return;
    }

    setCreating(true);
    setError(null);

    try {
      const { error } = await supabase.from("team").insert({
        name: newTeamName.trim(),
        teamid: newTeamID.trim(),
        password: TEAM_DEFAULTS.PASSWORD,
        status: TEAM_DEFAULTS.STATUS,
        submissionstatus: TEAM_DEFAULTS.SUBMISSION_STATUS,
      });

      if (error) throw error;

      resetCreateForm();
      await fetchTeams();
    } catch (err: any) {
      setError(err.message || "Failed to create team");
      console.error("Create team error:", err);
    } finally {
      setCreating(false);
    }
  };

  const handleAddMember = async (userId: string) => {
    if (!addingToTeamId) return;

    // Check if already in team
    const team = teams.find((t) => t.id === addingToTeamId);
    if (team?.teamparticipant.some((tp) => tp.registration_id === userId)) {
      setError("This member is already in the team");
      return;
    }

    setAdding(true);
    setError(null);

    try {
      const { error } = await supabase.from("teamparticipant").insert({
        team_id: addingToTeamId,
        registration_id: userId,
        is_leader: false,
      });

      if (error) {
        // Handle unique constraint violation
        if (error.code === "23505") {
          throw new Error("This member is already in the team");
        }
        throw error;
      }

      resetMemberSearch();
      await fetchTeams();
    } catch (err: any) {
      setError(err.message || "Failed to add member");
      console.error("Add member error:", err);
    } finally {
      setAdding(false);
    }
  };

  const handleSaveTeam = async (id: string) => {
    const formData = editFormRefs.current.get(id);
    if (!formData) {
      console.error("No form data found for team:", id);
      return;
    }

    setSaving(id);
    setError(null);

    try {
      const updates = {
        name: formData.name.trim(),
        room_number: formData.room.trim() || null,
        presentation_slot: formData.slot.trim() || null,
      };

      console.log("Attempting to update team:", id, "with data:", updates);

      const { data, error } = await supabase
        .from("team")
        .update(updates)
        .eq("id", id)
        .select();

      console.log("Supabase response:", { data, error });

      if (error) {
        console.error("Supabase error details:", error);
        throw new Error(
          error.message || error.hint || "Database update failed"
        );
      }

      setTeams((prevTeams) =>
        prevTeams.map((t) => (t.id === id ? { ...t, ...updates } : t))
      );
      setEditingId(null);
      editFormRefs.current.delete(id);
    } catch (err: any) {
      const errorMsg =
        err?.message ||
        err?.error_description ||
        err?.hint ||
        "Failed to update team";
      setError(errorMsg);
      console.error("Save team error:", err);
      console.error("Error type:", typeof err);
      console.error("Error keys:", Object.keys(err || {}));
    } finally {
      setSaving(null);
    }
  };

  const handleDeleteTeam = async (id: string) => {
    setSaving(id);
    setError(null);

    try {
      const { error } = await supabase.from("team").delete().eq("id", id);
      if (error) throw error;

      await fetchTeams();
    } catch (err: any) {
      setError(err.message || "Failed to delete team");
      console.error("Delete team error:", err);
    } finally {
      setSaving(null);
    }
  };

  const handleRemoveMember = async (teamParticipantId: string) => {
    console.log("🗑️ Attempting to remove member with ID:", teamParticipantId);
    setError(null);

    try {
      // Delete by the teamparticipant ID, not registration_id
      const { data, error } = await supabase
        .from("teamparticipant")
        .delete()
        .eq("id", teamParticipantId)
        .select();

      console.log("Supabase delete response:", { data, error });

      if (error) {
        console.error("❌ Supabase delete error:", error);
        throw new Error(error.message || error.hint || "Failed to delete");
      }

      console.log("✅ Successfully deleted, refreshing teams...");
      await fetchTeams();
    } catch (err: any) {
      const errorMsg =
        err?.message || err?.error_description || "Failed to remove member";
      setError(errorMsg);
      console.error("❌ Remove member error:", err);
      console.error("Error details:", {
        type: typeof err,
        keys: Object.keys(err || {}),
        full: err,
      });
    }
  };

  const handleToggleVerification = async (team: Team) => {
    if (!team.is_verified && !team.room_number) {
      setError("Please assign a room number before verifying");
      return;
    }

    setSaving(team.id);
    setError(null);

    try {
      const { error } = await supabase
        .from("team")
        .update({ is_verified: !team.is_verified })
        .eq("id", team.id);

      if (error) throw error;

      setTeams((prevTeams) =>
        prevTeams.map((t) =>
          t.id === team.id ? { ...t, is_verified: !team.is_verified } : t
        )
      );
    } catch (err: any) {
      setError(err.message || "Failed to update verification status");
      console.error("Toggle verification error:", err);
    } finally {
      setSaving(null);
    }
  };

  // ============================================================================
  // EDIT FORM HANDLERS
  // ============================================================================

  const handleEditClick = (team: Team) => {
    editFormRefs.current.set(team.id, {
      name: team.name,
      room: team.room_number || "",
      slot: team.presentation_slot || "",
    });
    setEditingId(team.id);
  };

  const updateEditForm = (
    teamId: string,
    field: "name" | "room" | "slot",
    value: string
  ) => {
    const current = editFormRefs.current.get(teamId);
    if (current) {
      editFormRefs.current.set(teamId, { ...current, [field]: value });
    }
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-8 space-y-6">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Teams Management
          </h1>
          <p className="text-white/50">{teams.length} active teams</p>
        </div>
        <Button
          onClick={() => setIsCreating(true)}
          className="bg-[#F4B342] text-black hover:bg-[#e5a63a]"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Team
        </Button>
      </div>

      {/* ERROR ALERT */}
      {error && (
        <Alert
          variant="destructive"
          className="bg-red-900/20 border-red-500/50"
        >
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* CREATE DIALOG */}
      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent className="bg-[#1a1a1a] border-[#F4B342] text-white">
          <DialogHeader>
            <DialogTitle>Create New Team</DialogTitle>
            <DialogDescription className="text-white/50">
              Add a new team to the system
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Team Name</label>
              <Input
                placeholder="Enter team name"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateTeam()}
                className="bg-black border-white/20 text-white"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Team ID</label>
              <Input
                placeholder="T-XX"
                value={newTeamID}
                onChange={(e) => setNewTeamID(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateTeam()}
                className="bg-black border-white/20 text-white"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={resetCreateForm}
              disabled={creating}
              className="border-white/20 text-white hover:bg-white/10"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateTeam}
              disabled={creating}
              className="bg-[#F4B342] text-black hover:bg-[#e5a63a]"
            >
              {creating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Create Team
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ADD MEMBER DIALOG */}
      <Dialog open={!!addingToTeamId} onOpenChange={() => resetMemberSearch()}>
        <DialogContent className="max-w-md bg-[#1a1a1a] border-[#00E5FF] text-white">
          <DialogHeader>
            <DialogTitle>Add Team Member</DialogTitle>
            <DialogDescription className="text-white/50">
              Search and add a member to the team
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
              <Input
                className="pl-9 bg-black border-white/20 text-white"
                placeholder="Search by name or registration number..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                autoFocus
              />
              {searchLoading && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-[#00E5FF]" />
              )}
            </div>

            <ScrollArea className="h-[300px] rounded-md border border-white/10 bg-black">
              <div className="p-4 space-y-2">
                {memberSearch.length < SEARCH_MIN_LENGTH ? (
                  <p className="text-center text-sm text-white/30 py-8">
                    Type at least {SEARCH_MIN_LENGTH} characters to search
                  </p>
                ) : searchLoading ? (
                  <p className="text-center text-sm text-white/30 py-8">
                    Searching...
                  </p>
                ) : searchResults.length === 0 ? (
                  <p className="text-center text-sm text-white/30 py-8">
                    No students found
                  </p>
                ) : (
                  searchResults.map((user) => {
                    const team = teams.find((t) => t.id === addingToTeamId);
                    const alreadyInTeam = team?.teamparticipant.some(
                      (tp) => tp.registration_id === user.id
                    );

                    return (
                      <button
                        key={user.id}
                        onClick={() =>
                          !alreadyInTeam && handleAddMember(user.id)
                        }
                        disabled={alreadyInTeam || adding}
                        className="w-full text-left p-3 rounded-lg border border-white/10 hover:bg-[#00E5FF]/20 hover:border-[#00E5FF]/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <div className="font-medium text-white">
                          {user.name}
                        </div>
                        <div className="text-xs text-white/50">
                          {user.registration_number}{" "}
                          {user.branch && `• ${user.branch}`}
                        </div>
                        {alreadyInTeam && (
                          <Badge
                            variant="secondary"
                            className="mt-1 bg-yellow-500/20 text-yellow-500"
                          >
                            Already in team
                          </Badge>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>

      {/* TEAMS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {teams.map((team) => {
          const isEditing = editingId === team.id;
          const isSaving = saving === team.id;

          return (
            <Card
              key={team.id}
              className="flex flex-col bg-[#111] border-white/10 text-white"
            >
              <CardHeader>
                <div className="flex justify-between items-start gap-2">
                  <div className="flex-1 space-y-1">
                    {isEditing ? (
                      <Input
                        defaultValue={team.name}
                        onChange={(e) =>
                          updateEditForm(team.id, "name", e.target.value)
                        }
                        className="font-bold bg-black border-white/20 text-white"
                      />
                    ) : (
                      <CardTitle>{team.name}</CardTitle>
                    )}
                    <CardDescription className="font-mono text-[#F4B342]">
                      {team.teamid}
                    </CardDescription>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() =>
                      isEditing
                        ? handleSaveTeam(team.id)
                        : handleEditClick(team)
                    }
                    disabled={isSaving}
                    className="hover:bg-white/10"
                  >
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isEditing ? (
                      <Save className="w-4 h-4 text-green-500" />
                    ) : (
                      <Edit2 className="w-4 h-4" />
                    )}
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-4">
                  <div className="space-y-1">
                    <label className="text-xs text-white/40">Room</label>
                    {isEditing ? (
                      <Input
                        defaultValue={team.room_number || ""}
                        onChange={(e) =>
                          updateEditForm(team.id, "room", e.target.value)
                        }
                        className="h-8 bg-black border-white/20 text-white"
                      />
                    ) : (
                      <div className="font-mono text-sm">
                        {team.room_number || "-"}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-white/40">Slot</label>
                    {isEditing ? (
                      <Input
                        defaultValue={team.presentation_slot || ""}
                        onChange={(e) =>
                          updateEditForm(team.id, "slot", e.target.value)
                        }
                        className="h-8 bg-black border-white/20 text-white"
                      />
                    ) : (
                      <div className="font-mono text-sm">
                        {team.presentation_slot || "-"}
                      </div>
                    )}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="flex-1">
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-2 text-sm text-white/50">
                    <Users className="w-4 h-4" />
                    <span>Members ({team.teamparticipant.length})</span>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setAddingToTeamId(team.id)}
                    className="hover:bg-white/10 text-[#00E5FF]"
                  >
                    <UserPlus className="w-3 h-3 mr-1" />
                    Add
                  </Button>
                </div>

                <Separator className="mb-3 bg-white/10" />

                <ScrollArea className="h-[200px]">
                  <div className="space-y-2 pr-4">
                    {team.teamparticipant.length === 0 ? (
                      <p className="text-sm text-white/20 text-center py-8 border-2 border-dashed border-white/10 rounded-lg">
                        No members yet
                      </p>
                    ) : (
                      team.teamparticipant.map((tp) => (
                        <div
                          key={tp.id}
                          className="flex justify-between items-center p-2 rounded-lg hover:bg-white/5 group"
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-2 h-2 rounded-full ${
                                tp.is_leader ? "bg-[#F4B342]" : "bg-white/20"
                              }`}
                            />
                            <span
                              className={`text-sm ${
                                tp.is_leader
                                  ? "font-semibold text-[#F4B342]"
                                  : ""
                              }`}
                            >
                              {tp.registrations?.name || "Unknown"}
                            </span>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6 opacity-0 group-hover:opacity-100 hover:bg-red-500/20 hover:text-red-500"
                            onClick={() => handleRemoveMember(tp.id)}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>

              <CardFooter className="flex gap-2">
                {team.is_verified ? (
                  <Button
                    variant="outline"
                    className="flex-1 border-green-500/30 bg-green-900/20 text-green-500 hover:bg-green-900/30"
                    onClick={() => handleToggleVerification(team)}
                    disabled={isSaving}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Verified
                  </Button>
                ) : (
                  <Button
                    className="flex-1 bg-[#F4B342] text-black hover:bg-[#e5a63a]"
                    onClick={() => handleToggleVerification(team)}
                    disabled={isSaving}
                  >
                    Verify Team
                  </Button>
                )}

                <Button
                  size="icon"
                  variant="destructive"
                  className="bg-red-600 hover:bg-red-700"
                  onClick={() => {
                    if (confirm("Delete this team? This cannot be undone.")) {
                      handleDeleteTeam(team.id);
                    }
                  }}
                  disabled={isSaving}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {teams.length === 0 && !loading && (
        <Card className="py-12 bg-[#111] border-white/10">
          <CardContent className="text-center space-y-2">
            <Users className="w-12 h-12 mx-auto text-white/30" />
            <h3 className="font-semibold text-white">No teams yet</h3>
            <p className="text-sm text-white/50">
              Create your first team to get started
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
