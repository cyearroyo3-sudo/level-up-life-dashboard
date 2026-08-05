import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/supabase/current-user";
import { updateAgent, deleteAgent } from "@/lib/actions/agents";
import { upsertProduction, deleteProduction } from "@/lib/actions/production";
import { MONTH_NAMES, currentPeriod, formatCurrency, formatMonth } from "@/lib/format";
import type { Agent, MonthlyProduction } from "@/lib/types/database";

export default async function AgentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { data: agent } = await supabase
    .from("agents")
    .select("*")
    .eq("id", id)
    .maybeSingle<Agent>();

  if (!agent) notFound();

  const isAdmin = profile.role === "admin";
  const isOwner = agent.profile_id === profile.id;
  if (!isAdmin && !isOwner) redirect("/dashboard");

  const { data: history } = await supabase
    .from("monthly_production")
    .select("*")
    .eq("agent_id", id)
    .order("period_year", { ascending: false })
    .order("period_month", { ascending: false });

  const productionHistory = (history ?? []) as MonthlyProduction[];
  const { month, year } = currentPeriod();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">{agent.full_name}</h1>
        <p className="mt-1 text-slate-400">
          {agent.email || "No email on file"} {agent.phone ? `· ${agent.phone}` : ""}
        </p>
      </div>

      {isAdmin && (
        <div className="rounded-xl border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 px-5 py-4">
            <h2 className="font-semibold text-white">Agent details</h2>
          </div>
          <form action={updateAgent} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            <input type="hidden" name="id" value={agent.id} />
            <div>
              <label className="block text-sm text-slate-300">Full name</label>
              <input
                name="full_name"
                defaultValue={agent.full_name}
                required
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300">Email</label>
              <input
                name="email"
                type="email"
                defaultValue={agent.email ?? ""}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300">Phone</label>
              <input
                name="phone"
                defaultValue={agent.phone ?? ""}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300">Hire date</label>
              <input
                name="hire_date"
                type="date"
                defaultValue={agent.hire_date ?? ""}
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
                defaultValue={agent.monthly_target}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300">Status</label>
              <select
                name="status"
                defaultValue={agent.status}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="flex items-end gap-2 lg:col-span-3">
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-500"
              >
                Save changes
              </button>
            </div>
          </form>
          <form action={deleteAgent} className="border-t border-slate-800 px-5 py-4">
            <input type="hidden" name="id" value={agent.id} />
            <button
              type="submit"
              className="text-sm text-red-400 hover:text-red-300"
            >
              Delete agent
            </button>
          </form>
        </div>
      )}

      {isAdmin && (
        <div className="rounded-xl border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 px-5 py-4">
            <h2 className="font-semibold text-white">Log monthly production</h2>
          </div>
          <form action={upsertProduction} className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            <input type="hidden" name="agent_id" value={agent.id} />
            <div>
              <label className="block text-sm text-slate-300">Month</label>
              <select
                name="period_month"
                defaultValue={month}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              >
                {MONTH_NAMES.map((name, i) => (
                  <option key={name} value={i + 1}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-slate-300">Year</label>
              <input
                name="period_year"
                type="number"
                defaultValue={year}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300">Production ($)</label>
              <input
                name="production_amount"
                type="number"
                min="0"
                step="0.01"
                defaultValue={0}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300">Units sold</label>
              <input
                name="units_sold"
                type="number"
                min="0"
                defaultValue={0}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300">Commission ($)</label>
              <input
                name="commission_amount"
                type="number"
                min="0"
                step="0.01"
                defaultValue={0}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300">Notes</label>
              <input
                name="notes"
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex items-end lg:col-span-3">
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-500"
              >
                Save month
              </button>
            </div>
          </form>
          <p className="px-5 pb-4 text-xs text-slate-500">
            Saving a month that already has an entry updates it in place.
          </p>
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900">
        <div className="border-b border-slate-800 px-5 py-4">
          <h2 className="font-semibold text-white">Production history</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="text-slate-400">
            <tr>
              <th className="px-5 py-3 font-medium">Month</th>
              <th className="px-5 py-3 font-medium">Production</th>
              <th className="px-5 py-3 font-medium">Units</th>
              <th className="px-5 py-3 font-medium">Commission</th>
              <th className="px-5 py-3 font-medium">Notes</th>
              {isAdmin && <th className="px-5 py-3 font-medium"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-200">
            {productionHistory.length === 0 && (
              <tr>
                <td colSpan={isAdmin ? 6 : 5} className="px-5 py-4 text-slate-400">
                  No production entries yet.
                </td>
              </tr>
            )}
            {productionHistory.map((p) => (
              <tr key={p.id}>
                <td className="px-5 py-3">{formatMonth(p.period_month, p.period_year)}</td>
                <td className="px-5 py-3">{formatCurrency(Number(p.production_amount))}</td>
                <td className="px-5 py-3">{p.units_sold}</td>
                <td className="px-5 py-3">{formatCurrency(Number(p.commission_amount))}</td>
                <td className="px-5 py-3 text-slate-400">{p.notes || "—"}</td>
                {isAdmin && (
                  <td className="px-5 py-3">
                    <form action={deleteProduction}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="agent_id" value={agent.id} />
                      <button type="submit" className="text-red-400 hover:text-red-300">
                        Delete
                      </button>
                    </form>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
