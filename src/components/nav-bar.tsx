import Link from "next/link";
import { logout } from "@/lib/actions/auth";
import type { Profile } from "@/lib/types/database";

export function NavBar({ profile }: { profile: Profile }) {
  return (
    <header className="border-b border-slate-800 bg-slate-900">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="text-lg font-bold text-white">
            Level Up Life
          </Link>
          <nav className="flex gap-4 text-sm text-slate-300">
            <Link href="/dashboard" className="hover:text-white">
              Overview
            </Link>
            {profile.role === "admin" && (
              <Link href="/dashboard/agents" className="hover:text-white">
                Agents
              </Link>
            )}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right text-sm">
            <p className="text-white">{profile.full_name || profile.email}</p>
            <p className="text-xs uppercase tracking-wide text-indigo-400">
              {profile.role}
            </p>
          </div>
          <form action={logout}>
            <button
              type="submit"
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
