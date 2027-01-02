"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Flame,
  GraduationCap,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Trophy,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { api } from "@/lib/api";
import { UserAvatar } from "@/components/layout/user-avatar";
import { Input } from "@/components/ui/input";

export default function ProfilePage() {
  const router = useRouter();
  const { user, updateProfile, logoutStudent } = useApp();
  const [name, setName] = useState(user.name);
  const [college, setCollege] = useState(user.college);
  const [city, setCity] = useState(user.city);
  const [rank, setRank] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(user.name);
    setCollege(user.college);
    setCity(user.city);
  }, [user.name, user.college, user.city]);

  useEffect(() => {
    let active = true;
    api
      .getStudentLeaderboard("weekly", { page: 1, page_size: 1 })
      .then((res) => {
        if (active) {
          setRank(res.my_rank?.rank ?? null);
        }
      })
      .catch(() => {
        if (active) setRank(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name, college, city });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logoutStudent();
    router.replace("/login");
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl bg-[#05192D] p-6 text-white sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="lg" />
            <div>
              <h1 className="font-headline text-[22px] font-bold leading-tight text-white">
                {user.name}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-[#CBD5E1]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {user.email}
                </span>
                {user.whatsappNumber && (
                  <span className="inline-flex items-center gap-1.5 text-[#03EF62]">
                    <MessageCircle className="h-3.5 w-3.5" />
                    {user.whatsappNumber}
                    {user.whatsappVerified && (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                  </span>
                )}
                {user.college && (
                  <span className="inline-flex items-center gap-1.5">
                    <GraduationCap className="h-3.5 w-3.5" />
                    {user.college}
                  </span>
                )}
                {user.city && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    {user.city}
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center justify-center gap-2 self-start rounded-[6px] border border-white/25 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-white/10 sm:self-auto cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
            Total XP
          </p>
          <p className="mt-1.5 flex items-center gap-1.5 font-headline text-[22px] font-bold text-[#05192D] tabular-nums dark:text-white">
            <Trophy className="h-4 w-4 text-[#059669] dark:text-[#03EF62]" />
            {user.points.toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
            Streak
          </p>
          <p className="mt-1.5 flex items-center gap-1.5 font-headline text-[22px] font-bold text-[#05192D] tabular-nums dark:text-white">
            <Flame className="h-4 w-4 fill-[#EA580C] text-[#EA580C] dark:fill-amber-400 dark:text-amber-400" />
            {user.streak}d
          </p>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
            Completed
          </p>
          <p className="mt-1.5 flex items-center gap-1.5 font-headline text-[22px] font-bold text-[#05192D] tabular-nums dark:text-white">
            <BookOpen className="h-4 w-4 text-[#05192D] dark:text-slate-300" />
            {user.completedIds.length}
          </p>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-[#111827]">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-slate-400">
            Rank
          </p>
          <p className="mt-1.5 font-headline text-[22px] font-bold text-[#05192D] tabular-nums dark:text-white">
            {rank ? `#${rank}` : "—"}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="max-w-xl space-y-4 rounded-lg border border-[#E2E8F0] bg-white p-6 dark:border-slate-800 dark:bg-[#111827]"
      >
        <div className="border-b border-[#EDF2F7] pb-3 dark:border-slate-800">
          <h2 className="font-headline text-[16px] font-bold text-[#05192D] dark:text-white">
            Account Details
          </h2>
          <p className="text-[12.5px] text-[#64748B] dark:text-slate-400">
            Verified WhatsApp number is locked for security.
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
            Full Name
          </label>
          <Input value={name} onChange={(e) => setName(e.target.value)} required />
        </div>

        <div className="space-y-1.5">
          <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
            Verified WhatsApp Number
          </label>
          <Input value={user.whatsappNumber ?? ""} disabled />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
              College
            </label>
            <Input
              value={college}
              onChange={(e) => setCollege(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-[#05192D] dark:text-slate-200">
              City
            </label>
            <Input value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
        </div>

        <div className="flex items-center justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-[6px] bg-[#03EF62] px-5 py-2 text-[13px] font-bold text-[#05192D] transition hover:bg-[#02D958] disabled:opacity-60 cursor-pointer"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
