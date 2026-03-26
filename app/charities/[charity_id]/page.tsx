import Image from "next/image";
import { notFound } from "next/navigation";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

export default async function CharityProfilePage({
  params,
}: {
  params: { charity_id: string };
}) {
  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("charities")
    .select("id, name, description, image_url, featured")
    .eq("id", params.charity_id)
    .maybeSingle();

  if (error || !data) notFound();

  return (
    <div className="py-10">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold text-slate-900">{data.name}</h1>
              {data.featured ? (
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                  Featured
                </span>
              ) : null}
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              {data.description ?? "No description yet."}
            </p>

            <div className="mt-6">
              <div className="text-sm font-semibold text-slate-900">Upcoming events</div>
              <div className="mt-2 space-y-2 text-sm text-slate-600">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  Golf Day planning in your area (demo content).
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                  Donation update and progress milestone (demo content).
                </div>
              </div>
            </div>
          </div>

          <div className="w-full md:max-w-[260px]">
            <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-slate-50">
              {data.image_url ? (
                <Image src={data.image_url} alt={data.name} fill className="object-cover" />
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <a
            href="/signup"
            className="inline-flex items-center justify-center rounded-full bg-indigo-700 px-6 py-3 text-sm font-medium text-white hover:bg-indigo-600"
          >
            Choose this charity
          </a>
          <a href="/charities" className="text-sm font-medium text-indigo-700 hover:underline">
            Back to directory
          </a>
        </div>
      </div>
    </div>
  );
}

