import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/supabase/current-user";
import { updateAgent, deleteAgent } from "@/lib/actions/agents";
import { upsertProduction, deleteProduction } from "@/lib/actions/production";
import { currentPeriod, formatCurrency, formatMonth } from "@/lib/format";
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
  const isOwner = agent.user_id === profile.id;
  if (!isAdmin && !isOwner) redirect("/dashboard");

  const { data: history } = await supabase
    .from("monthly_production")
    .select("*")
    .eq("agent_id", id)
    .order("month", { ascending: false });

  const productionHistory = (history ?? []) as MonthlyProduction[];
  const month = currentPeriod();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">{agent.name}</h1>
      </div>

      {isAdmin && (
        <div className="rounded-xl border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 px-5 py-4">
            <h2 className="font-semibold text-white">Agent details</h2>
          </div>
          <form action={updateAgent} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end">
            <input type="hidden" name="id" value={agent.id} />
            <div className="flex-1">
              <label className="block text-sm text-slate-300">Name</label>
              <input
                name="name"
                defaultValue={agent.name}
                required
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-500"
            >
              Save changes
            </button>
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
              <input
                name="month"
                type="date"
                defaultValue={month}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300">Deals closed</label>
              <input
                name="deals_closed"
                type="number"
                min="0"
                defaultValue={0}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-white outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm text-slate-300">Premium ($)</label>
              <input
                name="premium"
                type="number"
                min="0"
                step="0.01"
                defaultValue={0}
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
              <th className="px-5 py-3 font-medium">Deals closed</th>
              <th className="px-5 py-3 font-medium">Premium</th>
              {isAdmin && <th className="px-5 py-3 font-medium"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-200">
            {productionHistory.length === 0 && (
              <tr>
                <td colSpan={isAdmin ? 4 : 3} className="px-5 py-4 text-slate-400">
                  No production entries yet.
                </td>
              </tr>
            )}
            {productionHistory.map((p) => (
              <tr key={p.id}>
                <td className="px-5 py-3">{formatMonth(p.month)}</td>
                <td className="px-5 py-3">{p.deals_closed}</td>
                <td className="px-5 py-3">{formatCurrency(Number(p.premium))}</td>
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
