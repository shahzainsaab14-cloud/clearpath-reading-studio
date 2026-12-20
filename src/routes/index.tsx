import { createFileRoute } from "@tanstack/react-router";
import { ClearReadWorkspace } from "@/components/ClearReadWorkspace";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ClearRead — Local-first reading accessibility" },
      {
        name: "description",
        content:
          "Adapt typography, focus on individual lines, and listen to documents privately in your browser.",
      },
      { property: "og:title", content: "ClearRead — Reading, made clearer" },
      {
        property: "og:description",
        content:
          "A local-first reading workspace with adaptive typography, a focus ruler, and read-aloud support.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ClearReadWorkspace,
});
