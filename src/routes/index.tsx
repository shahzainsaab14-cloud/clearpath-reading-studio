import { createFileRoute } from "@tanstack/react-router";
import { ClearReadWorkspace } from "@/components/ClearReadWorkspace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ClearStudent — Read, Money Plan and Student Help" },
      {
        name: "description",
        content:
          "Read school documents clearly, plan education costs and free help, understand forms, translate Italian school text, plan grades and find local help.",
      },
      { property: "og:title", content: "ClearStudent — Student life, made clearer" },
      {
        property: "og:description",
        content:
          "A local-first student workspace: readable documents, money planning, form help, language help, grade planning and local help.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ClearReadWorkspace,
});
