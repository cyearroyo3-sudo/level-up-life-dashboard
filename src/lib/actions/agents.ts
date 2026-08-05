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

  const name = String(formData.get("name") ?? "").trim();

  if (!name) {
    throw new Error("Name is required.");
  }

  const { error } = await supabase.from("agents").insert({ name });

  if (error) throw new Error(error.message);

  revalidatePath("/dashboard/agents");
}

export async function updateAgent(formData: FormData) {
  await requireAdmin();
  const supabase = await createClient();

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();

  if (!id || !name) {
    throw new Error("Agent id and name are required.");
  }

  const { error } = await supabase.from("agents").update({ name }).eq("id", id);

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
