export type UserRole = "admin" | "agent";

export interface Profile {
  id: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface Agent {
  id: string;
  name: string;
  user_id: string | null;
  created_at: string;
}

export interface MonthlyProduction {
  id: string;
  agent_id: string;
  month: string;
  deals_closed: number;
  premium: number;
  updated_at: string;
}
