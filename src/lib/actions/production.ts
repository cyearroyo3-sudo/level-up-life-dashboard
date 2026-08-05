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
  const month = String(formData.get("month") ?? "");
  const deals_closed = Number(formData.get("deals_closed") ?? 0) || 0;
  const premium = Number(formData.get("premium") ?? 0) || 0;

  if (!agent_id || !month) {
    throw new Error("Agent and month are required.");
  }

  const { error } = await supabase.from("monthly_production").upsert(
    {
      agent_id,
      month,
      deals_closed,
      premium,
    },
    { onConflict: "agent_id,month" },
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
