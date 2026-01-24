"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/app/lib/supabase";
import {
  Loader2,
  Users,
  Clock,
  CheckCircle,
  Play,
  AlertCircle,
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
    const { data: mentorsData } = await supabase
      .from("mentor")
      .select("*")
      .order("name");

    // 2. Get Requests
    const { data: queueData } = await supabase
      .from("mentorshipqueue")
      .select(
        `
        *,
        team:teamid ( name, room_number )
      `
      )
      .neq("status", "CLOSED")
      .order("createdat", { ascending: true }); // Oldest requests first

    if (mentorsData) {
      const mentorsWithLoad = mentorsData.map((m) => {
        const safeQueue = queueData || [];

        // Robust Filtering (String conversion for safety)
        const activeSessions = safeQueue.filter(
          (q) =>
            String(q.mentorid) === String(m.id) && q.status === "IN_PROGRESS"
        );
        const waitingList = safeQueue.filter(
          (q) => String(q.mentorid) === String(m.id) && q.status === "OPEN"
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
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-3">
          Mentor Command Center
          <Badge variant="outline" className="border-white/20">
            {mentors.length} Active
          </Badge>
        </h2>
      </div>

      {mentors.length === 0 ? (
        <div className="p-12 border-2 border-dashed border-white/10 rounded-xl text-center">
          <Users className="w-12 h-12 text-white/20 mx-auto mb-4" />
          <p className="text-white/50">No mentors found in the database.</p>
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
                className={`bg-[#151515] border transition-all hover:border-white/20 ${
                  isBusy ? "border-red-500/30" : "border-white/10"
                }`}
              >
                {/* HEADER */}
                <div className="p-5 border-b border-white/5 flex justify-between items-start bg-gradient-to-br from-white/5 to-transparent">
                  <div>
                    <h3 className="font-bold text-white text-lg">
                      {mentor.name}
                    </h3>
                    <p className="text-xs text-white/50 uppercase font-mono tracking-wider">
                      {mentor.domain}
                    </p>
                  </div>
                  <div
                    className={`text-xs font-bold px-2 py-1 rounded border font-mono ${
                      isBusy
                        ? "bg-red-900/20 text-red-500 border-red-500/20"
                        : "bg-green-900/20 text-green-500 border-green-500/20"
                    }`}
                  >
                    {load} / {limit} ACTIVE
                  </div>
                </div>

                <CardContent className="p-0">
                  {/* ACTIVE SESSIONS */}
                  <div className="p-4 bg-black/20 border-b border-white/5">
                    <h4 className="text-[10px] text-white/30 uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                      <Loader2 className="w-3 h-3 text-[#F4B342]" /> In Progress
                    </h4>
                    <div className="space-y-2">
                      {mentor.activeSessions.length === 0 && (
                        <p className="text-xs text-white/20 italic pl-5">
                          No active sessions.
                        </p>
                      )}
                      {mentor.activeSessions.map((session: any) => (
                        <div
                          key={session.id}
                          className="bg-white/5 p-2 rounded flex justify-between items-center border border-white/5 group"
                        >
                          <div>
                            <p className="text-sm font-bold text-white">
                              {session.team?.name || "Unknown Team"}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[10px] text-white/50 bg-white/5 px-1.5 rounded">
                                Room {session.team?.room_number || "?"}
                              </span>
                            </div>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-white/20 hover:text-green-500 hover:bg-green-500/10"
                            onClick={() => closeSession(session.id)}
                            title="Mark Complete"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* WAITING LIST */}
                  <div className="p-4">
                    <h4 className="text-[10px] text-white/30 uppercase tracking-widest font-bold mb-3 flex items-center gap-2">
                      <Clock className="w-3 h-3" /> Waiting Queue
                    </h4>
                    <div className="space-y-2">
                      {mentor.waitingList.length === 0 && (
                        <p className="text-xs text-white/20 italic pl-5">
                          Queue is empty.
                        </p>
                      )}
                      {mentor.waitingList.map((req: any) => (
                        <div
                          key={req.id}
                          className="flex justify-between items-center p-2 rounded hover:bg-white/5 transition-colors"
                        >
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-white/80">
                              {req.team?.name || "Unknown"}
                            </span>
                            <span className="text-[10px] text-[#F4B342] font-mono">
                              {new Date(req.createdat).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>

                          {isBusy ? (
                            <span className="text-[10px] font-bold text-red-500 bg-red-900/20 border border-red-500/20 px-2 py-1 rounded">
                              BUSY
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              className="h-7 px-3 text-[10px] bg-green-600 hover:bg-green-500 text-white font-bold"
                              onClick={() => startSession(req.id, mentor.id)}
                            >
                              <Play className="w-3 h-3 mr-1.5 fill-current" />{" "}
                              START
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
