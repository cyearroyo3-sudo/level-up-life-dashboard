export type UserRole = "admin" | "agent";
export type AgentStatus = "active" | "inactive";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Agent {
  id: string;
  profile_id: string | null;
  full_name: string;
  email: string | null;
  phone: string | null;
  status: AgentStatus;
  hire_date: string | null;
  monthly_target: number;
  created_at: string;
  updated_at: string;
}

export interface MonthlyProduction {
  id: string;
  agent_id: string;
  period_month: number;
  period_year: number;
  production_amount: number;
  units_sold: number;
  commission_amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
