// Supabase Edge Function: verify-assessment
// Grades quiz answers server-side using built-in SUPABASE_SERVICE_ROLE_KEY without exposing answer keys.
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
      return new Response(JSON.stringify({ error: "SESSION_EXPIRED" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);

    const token = authHeader.replace("Bearer ", "");
    const { data: userRes, error: authErr } = await admin.auth.getUser(token);
    if (authErr || !userRes?.user) {
      return new Response(JSON.stringify({ error: "SESSION_EXPIRED" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = userRes.user.id;
    const { quizId, moduleId, courseId, selectedOption } = await req.json();

    if (!quizId || !moduleId || !courseId || typeof selectedOption !== "number") {
      return new Response(JSON.stringify({ error: "INVALID_PAYLOAD" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let correctOption: number | null = null;
    let explanation: string | null = null;
    let academyQuizId: string | null = null;
    let passingScore = 70;

    const { data: legacyQuiz } = await admin
      .from("quizzes")
      .select("id, module_id, correct_option, explanation")
      .eq("id", quizId)
      .maybeSingle();

    if (legacyQuiz && legacyQuiz.module_id === moduleId) {
      correctOption = legacyQuiz.correct_option;
      explanation = legacyQuiz.explanation;
    } else {
      const { data: acQ } = await admin
        .from("academy_quiz_questions")
        .select("id, quiz_id, correct_answer, explanation")
        .eq("id", quizId)
        .maybeSingle();
      if (acQ) {
        const { data: acQuiz } = await admin
          .from("academy_quizzes")
          .select("id, module_id, course_id, passing_score")
          .eq("id", acQ.quiz_id)
          .maybeSingle();
        if (acQuiz && acQuiz.module_id === moduleId && acQuiz.course_id === courseId) {
          correctOption = acQ.correct_answer;
          explanation = acQ.explanation;
          academyQuizId = acQuiz.id;
          passingScore = acQuiz.passing_score ?? 70;
        }
      }
    }

    if (correctOption === null) {
      return new Response(
        JSON.stringify({
          error: "QUIZ_NOT_FOUND",
          is_correct: false,
          score: 0,
          status: "FAILED",
          attempt_number: 0,
          explanation: `Quiz assessment not found for ID '${quizId}'.`,
        }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const isCorrect = selectedOption === correctOption;
    const score = isCorrect ? 100 : 0;
    const passed = isCorrect && score >= passingScore;

    let attemptNumber = 1;
    if (academyQuizId) {
      const { count } = await admin
        .from("academy_quiz_attempts")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("quiz_id", academyQuizId);
      attemptNumber = (count ?? 0) + 1;
      await admin.from("academy_quiz_attempts").insert({
        user_id: userId,
        quiz_id: academyQuizId,
        score,
        passed,
        answers: { question_id: quizId, selected_option: selectedOption, attempt_number: attemptNumber },
      });
    } else {
      const { count } = await admin
        .from("quiz_attempts")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("quiz_id", quizId);
      attemptNumber = (count ?? 0) + 1;
      await admin.from("quiz_attempts").insert({
        user_id: userId,
        quiz_id: quizId,
        selected_option: selectedOption,
        is_correct: isCorrect,
        score,
        attempt_number: attemptNumber,
      });
    }

    return new Response(
      JSON.stringify({
        is_correct: isCorrect,
        score,
        status: passed ? "PASSED" : "FAILED",
        attempt_number: attemptNumber,
        explanation: isCorrect
          ? (explanation ?? "Correct! Excellent work.")
          : explanation
            ? `Incorrect. ${explanation}`
            : "Incorrect. Review the lesson and try again.",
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
