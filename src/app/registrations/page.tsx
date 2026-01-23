"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/app/lib/supabase";
import { Search, UserCheck, RotateCcw, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export default function RegistrationsPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    const { data } = await supabase
      .from("registrations")
      .select("*")
      .order("name", { ascending: true });
    if (data) setUsers(data);
    setLoading(false);
  };

  const toggleAttendance = async (id: string, currentStatus: boolean) => {
    setUsers(
      users.map((u) => (u.id === id ? { ...u, is_present: !currentStatus } : u))
    );
    await supabase
      .from("registrations")
      .update({ is_present: !currentStatus })
      .eq("id", id);
  };

  const filtered = users.filter(
    (u) =>
      u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.registration_number?.toLowerCase().includes(search.toLowerCase()) ||
      u.phone?.includes(search)
  );

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#F4B342]" />
      </div>
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Registrations
          </h2>
          <Badge
            variant="secondary"
            className="text-sm bg-white/10 text-white hover:bg-white/20"
          >
            {users.length} Total
          </Badge>
        </div>

        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
          <Input
            placeholder="Search Name, Reg No, Phone..."
            className="pl-10 bg-[#1a1a1a] border-white/20 text-white placeholder:text-white/30 focus:border-[#F4B342]"
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Card className="bg-[#111] border-white/10">
        <Table>
          <TableHeader>
            <TableRow className="border-white/10 hover:bg-transparent">
              <TableHead className="w-[300px] text-white/60 uppercase text-xs">
                Student
              </TableHead>
              <TableHead className="text-white/60 uppercase text-xs">
                Contact
              </TableHead>
              <TableHead className="text-white/60 uppercase text-xs">
                Details
              </TableHead>
              <TableHead className="text-right text-white/60 uppercase text-xs">
                Attendance
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((u) => (
              <TableRow
                key={u.id}
                className="border-white/10 hover:bg-white/5 transition-colors"
              >
                {/* STUDENT INFO */}
                <TableCell>
                  <div className="flex items-center gap-3">
                    {/* Visual Indicator */}
                    <div
                      className={`w-2.5 h-2.5 rounded-full ${
                        u.is_present
                          ? "bg-green-500 shadow-[0_0_8px_#22c55e]"
                          : "bg-red-500/30"
                      }`}
                    />
                    <div>
                      <div className="font-medium text-white text-base">
                        {u.name}
                      </div>
                      <div className="text-xs text-white/50 font-mono mt-0.5">
                        {u.registration_number}
                      </div>
                    </div>
                  </div>
                </TableCell>

                {/* CONTACT */}
                <TableCell>
                  <div className="text-sm text-white/90 font-mono">
                    {u.phone}
                  </div>
                  <div className="text-xs text-white/40 truncate max-w-[150px]">
                    {u.email}
                  </div>
                </TableCell>

                {/* DETAILS */}
                <TableCell>
                  <div className="space-y-1">
                    <div className="text-xs text-white/60 uppercase font-bold tracking-wide">
                      {u.branch} <span className="text-white/30">|</span>{" "}
                      {u.year_of_study}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`text-[10px] h-5 border ${
                          u.is_verified
                            ? "border-green-500/50 text-green-400 bg-green-500/10"
                            : "border-yellow-500/50 text-yellow-400 bg-yellow-500/10"
                        }`}
                      >
                        {u.is_verified ? "VERIFIED" : "PENDING"}
                      </Badge>
                      {u.referral_code && (
                        <span className="text-[10px] text-white/30 font-mono bg-white/5 px-1.5 rounded">
                          Ref: {u.referral_code}
                        </span>
                      )}
                    </div>
                  </div>
                </TableCell>

                {/* ACTION BUTTON */}
                <TableCell className="text-right">
                  {u.is_present ? (
                    <Button
                      onClick={() => toggleAttendance(u.id, true)}
                      variant="ghost"
                      size="sm"
                      className="text-white/40 hover:text-red-400 hover:bg-red-950/30"
                    >
                      <RotateCcw className="w-3 h-3 mr-2" /> Undo
                    </Button>
                  ) : (
                    <Button
                      onClick={() => toggleAttendance(u.id, false)}
                      className="bg-green-600 hover:bg-green-500 text-white font-bold h-8 shadow-[0_0_15px_rgba(22,163,74,0.3)]"
                      size="sm"
                    >
                      <UserCheck className="w-4 h-4 mr-2" /> MARK PRESENT
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filtered.length === 0 && (
          <div className="p-12 text-center text-white/30 border-t border-white/5">
            No students found matching your search.
          </div>
        )}
      </Card>
    </div>
  );
}
