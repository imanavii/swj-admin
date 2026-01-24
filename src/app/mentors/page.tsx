"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/app/lib/supabase";
import { Users, Clock, Check, Play, Zap, History, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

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
    const { data: mentorsData } = await supabase
      .from("mentor")
      .select("*")
      .order("name");

    // Fetch EVERYTHING (Open, In_Progress, Closed)
    const { data: queueData } = await supabase
      .from("mentorshipqueue")
      .select(`*, team:teamid ( id, name, room_number )`)
      .order("createdat", { ascending: true });

    if (mentorsData) {
      const mentorsWithLoad = mentorsData.map((m) => {
        const safeQueue = queueData || [];
        const mId = String(m.id);

        const activeSessions = safeQueue.filter(
          (q) => String(q.mentorid) === mId && q.status === "IN_PROGRESS"
        );
        const waitingList = safeQueue.filter(
          (q) => String(q.mentorid) === mId && q.status === "OPEN"
        );

        // Process Completed Sessions (Deduplicated)
        const rawCompleted = safeQueue.filter(
          (q) => String(q.mentorid) === mId && q.status === "CLOSED"
        );

        // Group by Team ID to count occurrences
        const completedMap = new Map();
        rawCompleted.forEach((req) => {
          const tId = req.team?.id || "unknown";
          if (!completedMap.has(tId)) {
            completedMap.set(tId, { ...req, count: 1 });
          } else {
            completedMap.get(tId).count += 1;
          }
        });
        const completedList = Array.from(completedMap.values());

        return { ...m, activeSessions, waitingList, completedList };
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
    if (error) alert(error.message);
    else if (data === "MENTOR_BUSY")
      alert("Mentor has reached 7 active teams.");
    else fetchData();
  };

  const closeSession = async (reqId: string) => {
    if (!confirm("Mark session complete?")) return;
    await supabase
      .from("mentorshipqueue")
      .update({ status: "CLOSED" })
      .eq("id", reqId);
    fetchData();
  };

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#F4B342]" />
      </div>
    );

  return (
    <div className="space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-medium tracking-tight text-white flex items-center gap-3">
          Mentor Command Center
          <span className="text-xs text-white/40 font-normal bg-white/5 px-2 py-1 rounded-full">
            {mentors.length} Agents
          </span>
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {mentors.map((mentor) => {
          const load = mentor.activeSessions.length;
          const limit = 7;
          const isBusy = load >= limit;

          return (
            <Card
              key={mentor.id}
              className={`bg-[#0A0A0A] border shadow-sm flex flex-col h-full hover:border-white/20 transition-all ${
                isBusy ? "border-red-500/20" : "border-white/10"
              }`}
            >
              {/* HEADER */}
              <div className="p-5 flex justify-between items-start bg-gradient-to-b from-white/5 to-transparent">
                <div>
                  <h3 className="font-bold text-white text-lg">
                    {mentor.name}
                  </h3>
                  <p className="text-xs text-white/40 mt-1 uppercase tracking-wide">
                    {mentor.domain}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge
                    variant="outline"
                    className={`font-mono text-[10px] ${
                      isBusy
                        ? "text-red-400 border-red-500/30 bg-red-950/20"
                        : "text-[#F4B342] border-[#F4B342]/30 bg-[#F4B342]/10"
                    }`}
                  >
                    {load} / {limit} ACTIVE
                  </Badge>
                </div>
              </div>

              <Separator className="bg-white/5" />

              <CardContent className="p-0 flex-1 flex flex-col">
                {/* 1. ACTIVE SESSIONS (Brightest) */}
                <div className="p-5 flex-1 bg-white/[0.02]">
                  <h4 className="text-[10px] text-[#F4B342] font-bold uppercase tracking-widest mb-4 flex items-center gap-2">
                    <Zap className="w-3 h-3 fill-current" /> Live Sessions
                  </h4>

                  <div className="space-y-3">
                    {mentor.activeSessions.length === 0 ? (
                      <div className="flex items-center gap-3 py-2 opacity-30">
                        <div className="w-1.5 h-1.5 rounded-full bg-white/20" />
                        <span className="text-sm font-sans">Idle...</span>
                      </div>
                    ) : (
                      mentor.activeSessions.map((session: any) => (
                        <div
                          key={session.id}
                          className="flex justify-between items-center bg-[#151515] p-3 rounded border border-white/10 shadow-sm group hover:border-[#F4B342]/30 transition-colors"
                        >
                          <div>
                            <p className="text-sm text-white font-bold">
                              {session.team?.name}
                            </p>
                            <p className="text-[10px] text-white/50 mt-0.5 font-mono">
                              Room {session.team?.room_number || "?"}
                            </p>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-white/20 hover:text-green-400 hover:bg-green-400/10 rounded-full"
                            onClick={() => closeSession(session.id)}
                            title="Finish Session"
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <Separator className="bg-white/5" />

                {/* 2. WAITING LIST (Standard Visibility) */}
                <div className="p-5">
                  <h4 className="text-[10px] text-white/40 font-bold uppercase tracking-widest mb-4 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Clock className="w-3 h-3" /> Queue
                    </span>
                    <span className="bg-white/10 text-white px-1.5 rounded text-[9px]">
                      {mentor.waitingList.length}
                    </span>
                  </h4>

                  <div className="space-y-2">
                    {mentor.waitingList.length === 0 ? (
                      <p className="text-xs text-white/20 text-center py-2">
                        Queue is empty
                      </p>
                    ) : (
                      mentor.waitingList.map((req: any) => (
                        <div
                          key={req.id}
                          className="flex justify-between items-center p-2 rounded hover:bg-white/5 transition-colors border border-transparent hover:border-white/5"
                        >
                          <div className="flex flex-col">
                            <span className="text-sm text-white/80 font-medium">
                              {req.team?.name}
                            </span>
                            <span className="text-[9px] text-white/30 font-mono">
                              {new Date(req.createdat).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>

                          {isBusy ? (
                            <Badge
                              variant="secondary"
                              className="text-[9px] bg-red-900/20 text-red-500 hover:bg-red-900/20"
                            >
                              FULL
                            </Badge>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              className="h-6 px-3 text-[10px] bg-white/10 hover:bg-green-600 hover:text-white font-medium border border-white/5"
                              onClick={() => startSession(req.id, mentor.id)}
                            >
                              Accept
                            </Button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <Separator className="bg-white/5" />

                {/* 3. HISTORY / COMPLETED (Dimmed) */}
                <div className="p-5 bg-black/40">
                  <h4 className="text-[10px] text-white/20 font-bold uppercase tracking-widest mb-3 flex items-center gap-2">
                    <History className="w-3 h-3" /> Completed History
                  </h4>

                  <div className="flex flex-wrap gap-2">
                    {mentor.completedList.length === 0 && (
                      <span className="text-[10px] text-white/10">
                        No history yet.
                      </span>
                    )}
                    {mentor.completedList.map((item: any) => (
                      <div
                        key={item.team?.id}
                        className="text-[10px] text-white/40 bg-white/5 px-2 py-1 rounded border border-white/5 flex items-center gap-1"
                      >
                        {item.team?.name}
                        {item.count > 1 && (
                          <span className="text-[#F4B342] font-mono font-bold bg-[#F4B342]/10 px-1 rounded ml-1">
                            x{item.count}
                          </span>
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
    </div>
  );
}
