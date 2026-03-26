import { NextResponse } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export async function GET() {
  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("charities")
      .select("id, name, description, image_url, featured")
      .order("featured", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ data });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load charities";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
