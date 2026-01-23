"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/app/lib/supabase";
import {
  Loader2,
  Users,
  Clock,
  CheckCircle,
  AlertCircle,
  Play,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function AdminMentorsPage() {
  const [mentors, setMentors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    const channel = supabase
      .channel("mentor_dashboard")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "mentorshipqueue" },
        () => fetchData()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchData = async () => {
    // 1. Get Mentors
    const { data: mentorsData, error: mError } = await supabase
      .from("mentor")
      .select("*")
      .order("name");
    if (mError) console.error("Mentors Error:", mError);

    // 2. Get Requests (FIXED JOIN SYNTAX)
    const { data: queueData, error: qError } = await supabase
      .from("mentorshipqueue")
      .select(`*, team:teamid ( name, room_number )`) // <--- FIXED HERE
      .neq("status", "CLOSED")
      .order("created_at");

    if (qError) console.error("Queue Error:", qError);

    if (mentorsData) {
      const mentorsWithLoad = mentorsData.map((m) => {
        const safeQueue = queueData || [];
        const activeSessions = safeQueue.filter(
          (q) => q.mentorid === m.id && q.status === "IN_PROGRESS"
        );
        const waitingList = safeQueue.filter(
          (q) => q.mentorid === m.id && q.status === "OPEN"
        );
        return { ...m, activeSessions, waitingList };
      });
      setMentors(mentorsWithLoad);
    }
    setLoading(false);
  };

  const startSession = async (reqId: string, mentorId: string) => {
    const { data, error } = await supabase.rpc("start_mentor_session", {
      p_request_id: reqId,
      p_mentor_id: mentorId,
    });

    if (error) alert("Error: " + error.message);
    else if (data === "MENTOR_BUSY")
      alert(
        "🚫 MENTOR OVERLOAD! \n\nLimit reached (5 Teams). Close a session first."
      );
    else fetchData();
  };

  const closeSession = async (reqId: string) => {
    if (!confirm("Mark this session as complete?")) return;
    await supabase
      .from("mentorshipqueue")
      .update({ status: "CLOSED" })
      .eq("id", reqId);
    fetchData();
  };

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#F4B342]" />
      </div>
    );

  return (
    <div className="space-y-8 pb-20">
      <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-3">
        Mentor Command Center
        <Badge variant="outline" className="border-white/20">
          {mentors.length} Agents
        </Badge>
      </h2>

      {mentors.length === 0 ? (
        <div className="p-10 border border-dashed border-white/10 rounded-xl text-center text-white/50">
          <p>No mentors found in the database.</p>
          <p className="text-xs mt-2 opacity-50">
            Check if the 'mentor' table is populated.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {mentors.map((mentor) => {
            const load = mentor.activeSessions.length;
            const limit = 5;
            const isBusy = load >= limit;

            return (
              <Card
                key={mentor.id}
                className={`bg-[#151515] border transition-all ${
                  isBusy ? "border-red-500/30" : "border-white/10"
                }`}
              >
                <div className="p-5 border-b border-white/5 flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-white text-lg">
                      {mentor.name}
                    </h3>
                    <p className="text-xs text-white/50 uppercase">
                      {mentor.domain}
                    </p>
                  </div>
                  <div
                    className={`text-xs font-bold px-2 py-1 rounded border ${
                      isBusy
                        ? "bg-red-500/10 text-red-500 border-red-500/20"
                        : "bg-green-500/10 text-green-500 border-green-500/20"
                    }`}
                  >
                    LOAD: {load}/{limit}
                  </div>
                </div>

                <CardContent className="p-0">
                  <div className="p-4 bg-black/20">
                    <h4 className="text-[10px] text-white/30 uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                      <Loader2 className="w-3 h-3 animate-spin text-[#F4B342]" />{" "}
                      Active Missions
                    </h4>
                    <div className="space-y-2">
                      {mentor.activeSessions.length === 0 && (
                        <p className="text-xs text-white/20 italic">
                          No active sessions.
                        </p>
                      )}
                      {mentor.activeSessions.map((session: any) => (
                        <div
                          key={session.id}
                          className="bg-white/5 p-2 rounded flex justify-between items-center border border-white/5"
                        >
                          <div>
                            <p className="text-sm font-bold text-white">
                              {session.team?.name || "Unknown Team"}
                            </p>
                            <p className="text-[10px] text-white/50">
                              Room {session.team?.room_number || "?"}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 hover:bg-green-500/20 hover:text-green-500"
                            onClick={() => closeSession(session.id)}
                          >
                            <CheckCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4">
                    <h4 className="text-[10px] text-white/30 uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                      <Clock className="w-3 h-3" /> Waiting List (
                      {mentor.waitingList.length})
                    </h4>
                    <div className="space-y-2">
                      {mentor.waitingList.length === 0 && (
                        <p className="text-xs text-white/20 italic">
                          Queue is empty.
                        </p>
                      )}
                      {mentor.waitingList.map((req: any) => (
                        <div
                          key={req.id}
                          className="flex justify-between items-center group"
                        >
                          <div className="text-sm text-white/70">
                            <span className="text-[#F4B342] font-mono mr-2">
                              {new Date(req.created_at).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            {req.team?.name || "Unknown"}
                          </div>
                          {isBusy ? (
                            <span className="text-[10px] text-red-500 border border-red-500/20 px-1 rounded">
                              BUSY
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              className="h-6 px-2 text-[10px] bg-white/10 hover:bg-green-600 hover:text-white"
                              onClick={() => startSession(req.id, mentor.id)}
                            >
                              <Play className="w-3 h-3 mr-1" /> START
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
