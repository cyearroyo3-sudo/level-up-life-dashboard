"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/supabase/current-user";

async function requireAdmin() {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "admin") {
    throw new Error("Only admins can manage agents.");
  }
  return profile;
}

export async function createAgent(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const full_name = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const hire_date = String(formData.get("hire_date") ?? "").trim() || null;
  const monthly_target = Number(formData.get("monthly_target") ?? 0) || 0;

  if (!full_name) {
    throw new Error("Full name is required.");
  }

  const { error } = await supabase.from("agents").insert({
    full_name,
    email,
    phone,
    hire_date,
    monthly_target,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/agents");
}

export async function updateAgent(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "");
  const full_name = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const hire_date = String(formData.get("hire_date") ?? "").trim() || null;
  const monthly_target = Number(formData.get("monthly_target") ?? 0) || 0;
  const status = String(formData.get("status") ?? "active");

  if (!id || !full_name) {
    throw new Error("Agent id and full name are required.");
  }

  const { error } = await supabase
    .from("agents")
    .update({ full_name, email, phone, hire_date, monthly_target, status })
    .eq("id", id);

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/agents");
  revalidatePath(`/dashboard/agents/${id}`);
}

export async function deleteAgent(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");

  const { error } = await supabase.from("agents").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/agents");
  redirect("/dashboard/agents");
}
