import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CreatePasswordView } from "@/frontend/features/authentication/components/CreatePasswordView";

export const Route = createFileRoute("/reset-password")({
  validateSearch: z.object({ email: z.string().optional() }),
  head: () => ({ meta: [{ title: "Set / Reset Password — NISQ Vanguard" }] }),
  component: ResetPasswordRoute,
});

function ResetPasswordRoute() {
  const { email } = Route.useSearch();
  return <CreatePasswordView defaultEmail={email || ""} />;
}
