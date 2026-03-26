import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireUser() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;
  return { supabase, user };
}

export async function requireAdmin() {
  const ctx = await requireUser();
  if (!ctx) return null;
  const { data: profile } = await ctx.supabase
    .from("profiles")
    .select("role")
    .eq("id", ctx.user.id)
    .maybeSingle();
  if (profile?.role !== "admin") return null;
  return ctx;
}

export async function requireActiveSubscriber() {
  const ctx = await requireUser();
  if (!ctx) return null;

  const nowIso = new Date().toISOString();
  const { data: subscription, error } = await ctx.supabase
    .from("subscriptions")
    .select("*")
    .eq("user_id", ctx.user.id)
    .eq("status", "active")
    .gt("current_period_end", nowIso)
    .order("current_period_end", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !subscription) return null;
  return { ...ctx, subscription };
}
