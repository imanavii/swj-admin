"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/app/lib/supabase";
import {
  Search,
  Check,
  ExternalLink,
  Loader2,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function VerifyPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "PENDING">("ALL");

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    // Fetch ALL users (don't filter in query so we can toggle view)
    const { data } = await supabase
      .from("registrations")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setUsers(data);
    setLoading(false);
  };

  const toggleVerify = async (id: string, status: boolean) => {
    // Optimistic
    setUsers(
      users.map((u) => (u.id === id ? { ...u, is_verified: status } : u))
    );
    await supabase
      .from("registrations")
      .update({ is_verified: status })
      .eq("id", id);
  };

  const filtered = users.filter((u) => {
    const matchesSearch =
      u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.phone?.includes(search);
    const matchesFilter = filter === "ALL" ? true : !u.is_verified;
    return matchesSearch && matchesFilter;
  });

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#F4B342]" />
      </div>
    );

  return (
    <div className="space-y-8 pb-20">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white">
            Payment Verification
          </h2>
          <p className="text-white/50">{filtered.length} visible</p>
        </div>

        <div className="flex gap-4 w-full md:w-auto">
          {/* FILTER TOGGLE */}
          <div className="flex bg-[#1a1a1a] p-1 rounded-lg border border-white/10">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFilter("ALL")}
              className={`text-xs font-bold ${
                filter === "ALL"
                  ? "bg-white text-black hover:bg-white/90"
                  : "text-white/50 hover:text-white hover:bg-white/5"
              }`}
            >
              All
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFilter("PENDING")}
              className={`text-xs font-bold ${
                filter === "PENDING"
                  ? "bg-[#F4B342] text-black hover:bg-[#F4B342]/90"
                  : "text-white/50 hover:text-white hover:bg-white/5"
              }`}
            >
              Pending
            </Button>
          </div>

          {/* SEARCH */}
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
            <Input
              placeholder="Search..."
              className="pl-9 bg-[#1a1a1a] border-white/20 text-white placeholder:text-white/30 focus:border-[#F4B342]"
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((user) => (
          <Card
            key={user.id}
            className={`border transition-all ${
              user.is_verified
                ? "border-green-500/30 bg-green-950/10"
                : "bg-[#1a1a1a] border-white/10 hover:border-white/20"
            }`}
          >
            <CardHeader className="pb-3 border-b border-white/5">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <h3 className="font-bold text-lg leading-tight text-white">
                    {user.name}
                  </h3>
                  <p className="text-xs text-white/50 font-mono">
                    {user.phone}
                  </p>
                </div>
                {user.is_verified ? (
                  <Badge
                    variant="outline"
                    className="border-green-500 text-green-500 bg-green-500/10 gap-1 pl-1"
                  >
                    <CheckCircle2 className="w-3 h-3" /> VERIFIED
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-yellow-500 text-yellow-500 bg-yellow-500/10"
                  >
                    PENDING
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              <div className="text-xs font-mono bg-black/40 p-3 rounded border border-white/5 flex justify-between items-center">
                <span className="text-white/40 uppercase">TxID</span>
                <span className="text-white select-all">
                  {user.transaction_id}
                </span>
              </div>

              <Button
                asChild
                variant="outline"
                className="w-full border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
              >
                <a
                  href={user.screenshot_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="mr-2 w-4 h-4" /> View Payment Proof
                </a>
              </Button>
            </CardContent>

            <CardFooter className="pt-0">
              {user.is_verified ? (
                <Button
                  onClick={() => toggleVerify(user.id, false)}
                  variant="ghost"
                  className="w-full text-white/30 hover:text-red-400 hover:bg-red-950/20"
                >
                  <RotateCcw className="mr-2 w-4 h-4" /> Undo Verification
                </Button>
              ) : (
                <Button
                  onClick={() => toggleVerify(user.id, true)}
                  className="w-full bg-green-600 hover:bg-green-500 text-white font-bold shadow-[0_0_15px_rgba(22,163,74,0.3)]"
                >
                  <Check className="mr-2 w-4 h-4" /> VERIFY USER
                </Button>
              )}
            </CardFooter>
          </Card>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-full py-20 text-center text-white/30 border-2 border-dashed border-white/10 rounded-xl">
            No participants found matching your criteria.
          </div>
        )}
      </div>
    </div>
  );
}
