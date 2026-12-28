import { createFileRoute } from "@tanstack/react-router";
import { ClearReadWorkspace } from "@/components/ClearReadWorkspace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ClearStudent — Read, Money Plan and Student Help" },
      {
        name: "description",
        content:
          "GradBuddy money plan for US colleges, adaptive reading for neurodivergent students, form help, local free help and grade planning.",
      },
      { property: "og:title", content: "ClearStudent — Student life, made clearer" },
      {
        property: "og:description",
        content:
          "One connected student plan: GradBuddy money planning, adaptive reading, form help, local free help and grade planning.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ClearReadWorkspace,
});
