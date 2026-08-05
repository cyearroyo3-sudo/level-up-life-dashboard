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
  const { month, year } = currentPeriod();

  const [{ data: agents }, { data: production }] = await Promise.all([
    supabase.from("agents").select("*").order("full_name"),
    supabase
      .from("monthly_production")
      .select("*")
      .eq("period_month", month)
      .eq("period_year", year),
  ]);

  const agentList = (agents ?? []) as Agent[];
  const productionList = (production ?? []) as MonthlyProduction[];

  const totalProduction = productionList.reduce(
    (sum, p) => sum + Number(p.production_amount),
    0,
  );
  const totalTarget = agentList
    .filter((a) => a.status === "active")
    .reduce((sum, a) => sum + Number(a.monthly_target), 0);
  const attainment = totalTarget > 0 ? (totalProduction / totalTarget) * 100 : 0;

  const productionByAgent = new Map(
    productionList.map((p) => [p.agent_id, p]),
  );

  const leaderboard = [...agentList]
    .map((agent) => ({
      agent,
      production: productionByAgent.get(agent.id)?.production_amount ?? 0,
    }))
    .sort((a, b) => Number(b.production) - Number(a.production))
    .slice(0, 5);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Overview &mdash; {formatMonth(month, year)}
        </h1>
        <p className="mt-1 text-slate-400">
          Roster and production summary across all agents.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Active agents" value={String(agentList.filter((a) => a.status === "active").length)} />
        <StatCard label="Production this month" value={formatCurrency(totalProduction)} />
        <StatCard label="Target attainment" value={`${attainment.toFixed(0)}%`} />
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
          {leaderboard.map(({ agent, production }) => (
            <li key={agent.id} className="flex items-center justify-between px-5 py-3">
              <Link
                href={`/dashboard/agents/${agent.id}`}
                className="text-slate-200 hover:text-white"
              >
                {agent.full_name}
              </Link>
              <span className="font-medium text-white">
                {formatCurrency(Number(production))}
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
    .eq("profile_id", user!.id)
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
    .order("period_year", { ascending: false })
    .order("period_month", { ascending: false });

  const productionHistory = (history ?? []) as MonthlyProduction[];
  const { month, year } = currentPeriod();
  const current = productionHistory.find(
    (p) => p.period_month === month && p.period_year === year,
  );
  const attainment = agent.monthly_target
    ? ((Number(current?.production_amount ?? 0)) / Number(agent.monthly_target)) * 100
    : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Welcome back, {agent.full_name}
        </h1>
        <p className="mt-1 text-slate-400">{formatMonth(month, year)} snapshot</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Production this month"
          value={formatCurrency(Number(current?.production_amount ?? 0))}
        />
        <StatCard label="Monthly target" value={formatCurrency(Number(agent.monthly_target))} />
        <StatCard label="Target attainment" value={`${attainment.toFixed(0)}%`} />
      </div>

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
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-200">
            {productionHistory.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-4 text-slate-400">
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
