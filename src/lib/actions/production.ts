"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/supabase/current-user";

async function requireAdmin() {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") {
    throw new Error("Only admins can enter production numbers.");
  }
}

export async function upsertProduction(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const agent_id = String(formData.get("agent_id") ?? "");
  const period_month = Number(formData.get("period_month") ?? 0);
  const period_year = Number(formData.get("period_year") ?? 0);
  const production_amount = Number(formData.get("production_amount") ?? 0) || 0;
  const units_sold = Number(formData.get("units_sold") ?? 0) || 0;
  const commission_amount = Number(formData.get("commission_amount") ?? 0) || 0;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  if (!agent_id || !period_month || !period_year) {
    throw new Error("Agent and period are required.");
  }

  const { error } = await supabase.from("monthly_production").upsert(
    {
      agent_id,
      period_month,
      period_year,
      production_amount,
      units_sold,
      commission_amount,
      notes,
    },
    { onConflict: "agent_id,period_year,period_month" },
  );

  if (error) throw new Error(error.message);

  revalidatePath(`/dashboard/agents/${agent_id}`);
  revalidatePath("/dashboard");
}

export async function deleteProduction(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "");
  const agent_id = String(formData.get("agent_id") ?? "");

  const { error } = await supabase.from("monthly_production").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath(`/dashboard/agents/${agent_id}`);
  revalidatePath("/dashboard");
}
