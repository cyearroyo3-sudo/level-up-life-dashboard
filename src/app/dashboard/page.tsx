import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/supabase/current-user";
import { currentPeriod, formatCurrency, formatMonth } from "@/lib/format";
import type { Agent, MonthlyProduction } from "@/lib/types/database";

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-white">{value}</p>
    </div>
  );
}

async function AdminOverview() {
  const supabase = await createClient();
  const month = currentPeriod();

  const [{ data: agents }, { data: production }] = await Promise.all([
    supabase.from("agents").select("*").order("name"),
    supabase.from("monthly_production").select("*").eq("month", month),
  ]);

  const agentList = (agents ?? []) as Agent[];
  const productionList = (production ?? []) as MonthlyProduction[];

  const totalPremium = productionList.reduce((sum, p) => sum + Number(p.premium), 0);
  const totalDeals = productionList.reduce((sum, p) => sum + Number(p.deals_closed), 0);

  const productionByAgent = new Map(productionList.map((p) => [p.agent_id, p]));

  const leaderboard = [...agentList]
    .map((agent) => ({
      agent,
      premium: productionByAgent.get(agent.id)?.premium ?? 0,
    }))
    .sort((a, b) => Number(b.premium) - Number(a.premium))
    .slice(0, 5);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Overview &mdash; {formatMonth(month)}
        </h1>
        <p className="mt-1 text-slate-400">
          Roster and production summary across all agents.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Agents" value={String(agentList.length)} />
        <StatCard label="Premium this month" value={formatCurrency(totalPremium)} />
        <StatCard label="Deals closed this month" value={String(totalDeals)} />
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="font-semibold text-white">Top producers this month</h2>
          <Link href="/dashboard/agents" className="text-sm text-indigo-400 hover:text-indigo-300">
            Manage agents &rarr;
          </Link>
        </div>
        <ul className="divide-y divide-slate-800">
          {leaderboard.length === 0 && (
            <li className="px-5 py-4 text-sm text-slate-400">
              No agents yet.{" "}
              <Link href="/dashboard/agents" className="text-indigo-400 hover:text-indigo-300">
                Add your first agent
              </Link>
              .
            </li>
          )}
          {leaderboard.map(({ agent, premium }) => (
            <li key={agent.id} className="flex items-center justify-between px-5 py-3">
              <Link
                href={`/dashboard/agents/${agent.id}`}
                className="text-slate-200 hover:text-white"
              >
                {agent.name}
              </Link>
              <span className="font-medium text-white">
                {formatCurrency(Number(premium))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

async function AgentOverview() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: agent } = await supabase
    .from("agents")
    .select("*")
    .eq("user_id", user!.id)
    .maybeSingle();

  if (!agent) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-300">
        Your account isn&apos;t linked to an agent record yet. Ask your admin
        to link your login to an agent profile.
      </div>
    );
  }

  const { data: history } = await supabase
    .from("monthly_production")
    .select("*")
    .eq("agent_id", agent.id)
    .order("month", { ascending: false });

  const productionHistory = (history ?? []) as MonthlyProduction[];
  const month = currentPeriod();
  const current = productionHistory.find((p) => p.month === month);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Welcome back, {agent.name}</h1>
        <p className="mt-1 text-slate-400">{formatMonth(month)} snapshot</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label="Premium this month"
          value={formatCurrency(Number(current?.premium ?? 0))}
        />
        <StatCard label="Deals closed this month" value={String(current?.deals_closed ?? 0)} />
      </div>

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
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-200">
            {productionHistory.length === 0 && (
              <tr>
                <td colSpan={3} className="px-5 py-4 text-slate-400">
                  No production entries yet.
                </td>
              </tr>
            )}
            {productionHistory.map((p) => (
              <tr key={p.id}>
                <td className="px-5 py-3">{formatMonth(p.month)}</td>
                <td className="px-5 py-3">{p.deals_closed}</td>
                <td className="px-5 py-3">{formatCurrency(Number(p.premium))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const profile = await getCurrentProfile();
  return profile?.role === "admin" ? <AdminOverview /> : <AgentOverview />;
}
