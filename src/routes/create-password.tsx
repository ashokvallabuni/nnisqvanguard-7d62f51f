import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { CreatePasswordView } from "@/frontend/features/authentication/components/CreatePasswordView";

export const Route = createFileRoute("/create-password")({
  validateSearch: z.object({ email: z.string().optional() }),
  head: () => ({ meta: [{ title: "Create Password — NISQ Vanguard" }] }),
  component: CreatePasswordRoute,
});

function CreatePasswordRoute() {
  const { email } = Route.useSearch();
  return <CreatePasswordView defaultEmail={email || ""} />;
}
