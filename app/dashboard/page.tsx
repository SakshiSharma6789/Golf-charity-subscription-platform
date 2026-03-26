import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import DashboardClient from "@/components/dashboard/DashboardClient";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const [profileRes, subRes, scoresRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .order("current_period_end", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("scores")
      .select("id, score, score_date")
      .eq("user_id", user.id)
      .order("score_date", { ascending: false })
      .limit(5),
  ]);

  const profile = profileRes.data;
  const subscription = subRes.data;
  const scores = scoresRes.data ?? [];

  const now = Date.now();
  const isActive =
    subscription?.status === "active" &&
    subscription?.current_period_end &&
    new Date(subscription.current_period_end).getTime() > now;

  if (!profile || !profile.charity_id || !isActive) {
    return (
      <div className="py-10">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10">
          <h1 className="text-2xl font-semibold text-slate-900">Your dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">
            Finish setup and activate your subscription to start entering scores and participating in draws.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href="/subscribe"
              className="inline-flex items-center justify-center rounded-full bg-indigo-700 px-6 py-3 text-sm font-medium text-white hover:bg-indigo-600"
            >
              Activate / update subscription
            </a>
            <a href="/charities" className="text-sm font-medium text-indigo-700 hover:underline">
              Choose charity
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-10">
      <DashboardClient profile={profile} subscription={subscription} scores={scores} />
    </div>
  );
}

