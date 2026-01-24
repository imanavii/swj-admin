"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/app/lib/supabase";
import {
  Users,
  Clock,
  Check,
  Play,
  Zap,
  MoreHorizontal,
  Loader2,
} from "lucide-react";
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

    const { data: queueData } = await supabase
      .from("mentorshipqueue")
      .select(`*, team:teamid ( name, room_number )`)
      .neq("status", "CLOSED")
      .order("createdat", { ascending: true });

    if (mentorsData) {
      const mentorsWithLoad = mentorsData.map((m) => {
        const safeQueue = queueData || [];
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
    if (error) alert(error.message);
    else fetchData();
  };

  const closeSession = async (reqId: string) => {
    if (!confirm("Mark complete?")) return;
    await supabase
      .from("mentorshipqueue")
      .update({ status: "CLOSED" })
      .eq("id", reqId);
    fetchData();
  };

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-white/50" />
      </div>
    );

  return (
    <div className="space-y-8 pb-20">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-medium tracking-tight text-white flex items-center gap-3">
          Mentor Overview
          <span className="text-xs text-white/40 font-normal bg-white/5 px-2 py-1 rounded-full">
            {mentors.length} Active
          </span>
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {mentors.map((mentor) => {
          const load = mentor.activeSessions.length;
          const limit = 5;
          const isBusy = load >= limit;

          return (
            <Card
              key={mentor.id}
              className="bg-[#0A0A0A] border-white/10 shadow-sm flex flex-col h-full hover:border-white/20 transition-colors"
            >
              {/* HEADER */}
              <div className="p-5 flex justify-between items-start">
                <div>
                  <h3 className="font-medium text-white text-base">
                    {mentor.name}
                  </h3>
                  <p className="text-xs text-white/40 mt-1 uppercase tracking-wide">
                    {mentor.domain}
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={`font-mono text-[10px] ${
                    isBusy
                      ? "text-red-400 border-red-500/20 bg-red-950/10"
                      : "text-white/60 border-white/10"
                  }`}
                >
                  {load}/{limit}
                </Badge>
              </div>

              <Separator className="bg-white/5" />

              <CardContent className="p-0 flex-1 flex flex-col">
                {/* ACTIVE SESSIONS */}
                <div className="p-5 flex-1">
                  <h4 className="text-[11px] text-white/40 font-medium uppercase tracking-wider mb-4 flex items-center gap-2">
                    In Progress
                  </h4>

                  <div className="space-y-3">
                    {mentor.activeSessions.length === 0 ? (
                      <div className="flex items-center gap-3 py-2 opacity-30">
                        <div className="w-2 h-2 rounded-full bg-white/20" />
                        <span className="text-sm">Idle</span>
                      </div>
                    ) : (
                      mentor.activeSessions.map((session: any) => (
                        <div
                          key={session.id}
                          className="flex justify-between items-center group"
                        >
                          <div>
                            <p className="text-sm text-white font-medium">
                              {session.team?.name}
                            </p>
                            <p className="text-[11px] text-white/40 mt-0.5">
                              Room {session.team?.room_number}
                            </p>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-white/20 hover:text-green-400 hover:bg-green-400/10 rounded-full opacity-0 group-hover:opacity-100 transition-all"
                            onClick={() => closeSession(session.id)}
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <Separator className="bg-white/5" />

                {/* WAITING LIST */}
                <div className="p-5 bg-white/[0.02]">
                  <h4 className="text-[11px] text-white/40 font-medium uppercase tracking-wider mb-4 flex items-center justify-between">
                    Queue <span>{mentor.waitingList.length}</span>
                  </h4>

                  <div className="space-y-3">
                    {mentor.waitingList.length === 0 ? (
                      <p className="text-xs text-white/20 text-center py-2">
                        Empty queue
                      </p>
                    ) : (
                      mentor.waitingList.map((req: any) => (
                        <div
                          key={req.id}
                          className="flex justify-between items-center group"
                        >
                          <div className="flex flex-col">
                            <span className="text-sm text-white/80">
                              {req.team?.name}
                            </span>
                            <span className="text-[10px] text-white/30 font-mono">
                              {new Date(req.createdat).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>

                          {isBusy ? (
                            <Badge
                              variant="secondary"
                              className="text-[10px] bg-white/5 text-white/30 hover:bg-white/5"
                            >
                              Full
                            </Badge>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              className="h-7 px-3 text-[10px] bg-white/10 hover:bg-white/20 text-white font-medium"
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
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
