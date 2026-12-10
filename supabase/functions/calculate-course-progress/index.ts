// Supabase Edge Function: calculate-course-progress
// Evaluates authoritative course progress & certificate eligibility across AI and Cybersecurity divisions.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: userRes, error: authErr } = await admin.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );
    if (authErr || !userRes?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = userRes.user.id;
    const { courseSlug } = await req.json();

    const { data: acCourse } = await admin
      .from("academy_courses")
      .select("id, slug, title")
      .eq("slug", courseSlug)
      .eq("is_published", true)
      .eq("is_available", true)
      .maybeSingle();

    if (acCourse) {
      const { data: mods } = await admin
        .from("academy_modules")
        .select("id")
        .eq("course_id", acCourse.id);
      const modIds = (mods ?? []).map((m) => m.id);
      const { data: lessons } = await admin
        .from("academy_lessons")
        .select("id")
        .in("module_id", modIds)
        .eq("is_published", true);
      const lessonIds = (lessons ?? []).map((l) => l.id);
      const { count: completedLessons } = await admin
        .from("academy_learning_progress")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("completion_status", "completed")
        .in("lesson_id", lessonIds);

      return new Response(
        JSON.stringify({
          division: "ai",
          courseSlug,
          completedUnits: completedLessons ?? 0,
          totalUnits: lessonIds.length,
          percentage: lessonIds.length
            ? Math.round(((completedLessons ?? 0) / lessonIds.length) * 100)
            : 0,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { data: course } = await admin
      .from("courses")
      .select("id, slug, title")
      .eq("slug", courseSlug)
      .maybeSingle();

    if (!course) {
      return new Response(JSON.stringify({ error: "COURSE_NOT_FOUND" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: mods } = await admin.from("modules").select("id").eq("course_id", course.id);
    const modIds = (mods ?? []).map((m) => m.id);
    const { count: completedMods } = await admin
      .from("module_progress")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("completed", true)
      .in("module_id", modIds);

    return new Response(
      JSON.stringify({
        division: "cybersecurity",
        courseSlug,
        completedUnits: completedMods ?? 0,
        totalUnits: modIds.length,
        percentage: modIds.length ? Math.round(((completedMods ?? 0) / modIds.length) * 100) : 0,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
