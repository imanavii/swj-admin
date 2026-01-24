"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/app/lib/supabase";
import {
  Download,
  Loader2,
  PlayCircle,
  Lock,
  Unlock,
  Eye,
  Save,
  Archive,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import JSZip from "jszip";

export default function AdminDashboard() {
  const [teams, setTeams] = useState<any[]>([]);
  const [config, setConfig] = useState({
    voting_open: false,
    submissions_open: false,
    mentors_open: false,
  }); // NEW
  const [loading, setLoading] = useState(true);
  const [zipping, setZipping] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const { data: configData } = await supabase
      .from("system_config")
      .select("*")
      .single();
    if (configData) setConfig(configData);

    const { data } = await supabase
      .from("team")
      .select(`*, teamparticipant ( is_leader, registrations ( name ) )`)
      .order("teamid");

    if (data) {
      const formatted = data.map((t: any) => ({
        ...t,
        leaderName:
          t.teamparticipant?.find((p: any) => p.is_leader)?.registrations
            ?.name || "Unknown",
      }));
      setTeams(formatted);
    }
    setLoading(false);
  };

  const toggleConfig = async (
    key: "voting_open" | "submissions_open" | "mentors_open"
  ) => {
    const newValue = !config[key];
    setConfig((prev) => ({ ...prev, [key]: newValue }));
    await supabase
      .from("system_config")
      .update({ [key]: newValue })
      .eq("id", 1);
  };

  const updateSlot = async (id: string, slot: string) => {
    await supabase
      .from("team")
      .update({ presentation_slot: slot })
      .eq("id", id);
  };

  const handleDownloadZip = async () => {
    const teamsWithPPT = teams.filter((t) => t.presentationlink);
    if (teamsWithPPT.length === 0)
      return alert("No presentations to download.");

    setZipping(true);
    const zip = new JSZip();
    const folder = zip.folder("SWJ_Presentations");

    try {
      const promises = teamsWithPPT.map(async (team) => {
        try {
          const response = await fetch(team.presentationlink);
          const blob = await response.blob();
          const ext =
            team.presentationlink.split(".").pop().split("?")[0] || "pptx";
          folder?.file(`${team.teamid}_${team.name}.${ext}`, blob);
        } catch (err) {
          console.error(`Failed to download ${team.name}`, err);
        }
      });

      await Promise.all(promises);

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = "SWJ_All_Presentations.zip";
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      alert("Failed to zip files.");
    } finally {
      setZipping(false);
    }
  };

  const filteredTeams = teams.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.teamid.toLowerCase().includes(search.toLowerCase()) ||
      t.leaderName.toLowerCase().includes(search.toLowerCase())
  );

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#F4B342]" />
      </div>
    );

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Mission Control
          </h1>
          <p className="text-white/50">Manage live event state and files.</p>
        </div>

        <Button
          onClick={handleDownloadZip}
          disabled={zipping}
          className="bg-blue-600 hover:bg-blue-500 text-white font-bold"
        >
          {zipping ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Archive className="mr-2 h-4 w-4" />
          )}
          {zipping ? "Zipping Files..." : "Download All PPTs (ZIP)"}
        </Button>
      </div>

      {/* SYSTEM CONTROLS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* SUBMISSIONS */}
        <Card
          className={`border-2 ${
            config.submissions_open
              ? "border-green-500/50 bg-green-950/20"
              : "border-red-500/50 bg-red-950/20"
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg font-medium text-white">
              PPT Submissions
            </CardTitle>
            {config.submissions_open ? (
              <Unlock className="h-5 w-5 text-green-400" />
            ) : (
              <Lock className="h-5 w-5 text-red-400" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-sm font-mono mb-4 flex items-center gap-2">
              <span className="text-white/50">STATUS:</span>
              <span
                className={`font-bold ${
                  config.submissions_open ? "text-green-400" : "text-red-400"
                }`}
              >
                {config.submissions_open ? "ONLINE" : "OFFLINE"}
              </span>
            </div>
            <Button
              onClick={() => toggleConfig("submissions_open")}
              variant={config.submissions_open ? "default" : "destructive"}
              className="w-full"
            >
              {config.submissions_open
                ? "Lock Submissions"
                : "Unlock Submissions"}
            </Button>
          </CardContent>
        </Card>

        {/* MENTORS (NEW) */}
        <Card
          className={`border-2 ${
            config.mentors_open
              ? "border-green-500/50 bg-green-950/20"
              : "border-red-500/50 bg-red-950/20"
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg font-medium text-white">
              Mentor Portal
            </CardTitle>
            {config.mentors_open ? (
              <Unlock className="h-5 w-5 text-green-400" />
            ) : (
              <Lock className="h-5 w-5 text-red-400" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-sm font-mono mb-4 flex items-center gap-2">
              <span className="text-white/50">STATUS:</span>
              <span
                className={`font-bold ${
                  config.mentors_open ? "text-green-400" : "text-red-400"
                }`}
              >
                {config.mentors_open ? "ONLINE" : "OFFLINE"}
              </span>
            </div>
            <Button
              onClick={() => toggleConfig("mentors_open")}
              variant={config.mentors_open ? "default" : "destructive"}
              className="w-full"
            >
              {config.mentors_open ? "Lock Mentors" : "Unlock Mentors"}
            </Button>
          </CardContent>
        </Card>

        {/* VOTING */}
        <Card
          className={`border-2 ${
            config.voting_open
              ? "border-green-500/50 bg-green-950/20"
              : "border-red-500/50 bg-red-950/20"
          }`}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg font-medium text-white">
              Voting System
            </CardTitle>
            {config.voting_open ? (
              <Unlock className="h-5 w-5 text-green-400" />
            ) : (
              <Lock className="h-5 w-5 text-red-400" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-sm font-mono mb-4 flex items-center gap-2">
              <span className="text-white/50">STATUS:</span>
              <span
                className={`font-bold ${
                  config.voting_open ? "text-green-400" : "text-red-400"
                }`}
              >
                {config.voting_open ? "ONLINE" : "OFFLINE"}
              </span>
            </div>
            <Button
              onClick={() => toggleConfig("voting_open")}
              variant={config.voting_open ? "default" : "destructive"}
              className="w-full"
            >
              {config.voting_open ? "Lock Voting" : "Unlock Voting"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Separator className="bg-white/10" />

      {/* TEAM LIST */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2 text-white">
          <Eye className="w-6 h-6 text-[#F4B342]" /> Presentations
        </h2>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
          <Input
            placeholder="Search..."
            className="pl-9 bg-[#151515] border-white/20 text-white placeholder:text-white/30 focus:border-[#F4B342]"
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTeams.map((team) => (
          <Card
            key={team.id}
            className="bg-[#151515] border-white/10 flex flex-col hover:border-white/20 transition-all"
          >
            <CardHeader className="pb-3 border-b border-white/5">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <CardTitle className="text-lg text-white">
                    {team.name}
                  </CardTitle>
                  <CardDescription className="text-white/50">
                    Leader:{" "}
                    <span className="text-white">{team.leaderName}</span>
                  </CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className="font-mono text-[#F4B342] border-[#F4B342]/30 bg-[#F4B342]/10"
                >
                  {team.teamid}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 flex-1 pt-4">
              <div>
                {team.presentationlink ? (
                  <Button
                    asChild
                    className="w-full bg-[#F4B342] text-black hover:bg-[#e5a63a] font-bold shadow-[0_0_15px_rgba(244,179,66,0.2)]"
                  >
                    <a
                      href={team.presentationlink}
                      target="_blank"
                      rel="noreferrer"
                      download
                    >
                      <Download className="mr-2 h-4 w-4" /> Download PPT
                    </a>
                  </Button>
                ) : (
                  <div className="flex items-center justify-center h-10 w-full rounded-md border border-dashed border-white/10 bg-white/5 text-sm text-white/30 cursor-not-allowed">
                    No Submission
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label
                  htmlFor={`slot-${team.id}`}
                  className="text-[10px] uppercase text-white/40 tracking-wider"
                >
                  PRESENTATION SLOT
                </Label>
                <div className="flex gap-2">
                  <Input
                    id={`slot-${team.id}`}
                    defaultValue={team.presentation_slot}
                    placeholder="10:00 - 10:15"
                    className="h-9 font-mono text-sm bg-black border-white/20 text-white focus:border-[#F4B342]"
                    onBlur={(e) => updateSlot(team.id, e.target.value)}
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-9 w-9 text-white/50 hover:text-green-500 hover:bg-white/10"
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {filteredTeams.length === 0 && (
          <div className="col-span-full text-center py-12 text-white/30 border border-dashed border-white/10 rounded-xl">
            No teams found matching "{search}"
          </div>
        )}
      </div>
    </div>
  );
}
