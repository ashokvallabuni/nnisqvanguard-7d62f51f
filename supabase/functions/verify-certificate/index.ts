// Supabase Edge Function: verify-certificate
// Public privacy-preserving certificate lookup via `lookup_certificate_public` RPC.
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
    const url = new URL(req.url);
    const certNumber =
      url.searchParams.get("certificateNumber") ||
      (req.method === "POST" ? (await req.json()).certificateNumber : null);

    if (!certNumber) {
      return new Response(JSON.stringify({ found: false, error: "MISSING_CERTIFICATE_NUMBER" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: rows, error } = await admin.rpc("lookup_certificate_public", {
      lookup_number: certNumber,
    });

    if (error || !rows || rows.length === 0) {
      return new Response(JSON.stringify({ found: false, certificate: null }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ found: true, certificate: rows[0] }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
