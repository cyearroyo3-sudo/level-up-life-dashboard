import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/supabase/current-user";
import { createAgent } from "@/lib/actions/agents";
import { formatCurrency } from "@/lib/format";
import type { Agent } from "@/lib/types/database";

export default async function AgentsPage() {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") {
    redirect("/dashboard");
  }

  const supabase = await createClient();
  const { data: agents } = await supabase
    .from("agents")
    .select("*")
    .order("full_name");

  const agentList = (agents ?? []) as Agent[];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Agents</h1>
        <p className="mt-1 text-slate-400">
          Manage your roster. Click an agent to enter monthly production.
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900">
        <div className="border-b border-slate-800 px-5 py-4">
          <h2 className="font-semibold text-white">Add agent</h2>
        </div>
        <form action={createAgent} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-sm text-slate-300">Full name</label>
            <input
              name="full_name"
              required
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300">Email</label>
            <input
              name="email"
              type="email"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300">Phone</label>
            <input
              name="phone"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300">Hire date</label>
            <input
              name="hire_date"
              type="date"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-300">Monthly target ($)</label>
            <input
              name="monthly_target"
              type="number"
              min="0"
              step="0.01"
              defaultValue={0}
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-lg bg-indigo-600 px-3 py-2 font-medium text-white transition hover:bg-indigo-500"
            >
              Add agent
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="text-slate-400">
            <tr>
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Monthly target</th>
              <th className="px-5 py-3 font-medium">Contact</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-200">
            {agentList.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-4 text-slate-400">
                  No agents yet. Add your first one above.
                </td>
              </tr>
            )}
            {agentList.map((agent) => (
              <tr key={agent.id} className="hover:bg-slate-800/50">
                <td className="px-5 py-3">
                  <Link
                    href={`/dashboard/agents/${agent.id}`}
                    className="font-medium text-white hover:text-indigo-400"
                  >
                    {agent.full_name}
                  </Link>
                </td>
                <td className="px-5 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      agent.status === "active"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : "bg-slate-700 text-slate-300"
                    }`}
                  >
                    {agent.status}
                  </span>
                </td>
                <td className="px-5 py-3">{formatCurrency(Number(agent.monthly_target))}</td>
                <td className="px-5 py-3 text-slate-400">{agent.email || agent.phone || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
