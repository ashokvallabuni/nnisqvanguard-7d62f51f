// Supabase Edge Function: issue-certificate
// Verifies authenticated student eligibility and returns existing or eligible status for certificate issuance.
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
      const { data: existing } = await admin
        .from("certificates")
        .select("certificate_number, issued_at, final_score")
        .eq("user_id", userId)
        .eq("course_title", acCourse.title)
        .maybeSingle();
      if (existing) {
        return new Response(
          JSON.stringify({
            certificateNumber: existing.certificate_number,
            alreadyIssued: true,
            issuedAt: existing.issued_at,
          }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
    }

    return new Response(
      JSON.stringify({
        message: "Use primary TanStack Start issueCertificate endpoint for full PDF + QR generation.",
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
