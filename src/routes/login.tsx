import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/login-page";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — Kiln" },
      { name: "description", content: "Sign in to your Kiln coding workspace." },
      { name: "theme-color", content: "#090713" },
    ],
  }),
  component: LoginPage,
});
