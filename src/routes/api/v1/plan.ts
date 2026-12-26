import { createFileRoute } from "@tanstack/react-router";

import { handlePlanRequest } from "@/lib/planning/http";

export const Route = createFileRoute("/api/v1/plan")({
  server: {
    handlers: {
      POST: ({ request }) => handlePlanRequest(request, process.env["PANJIKA_SERVICE_KEY"]),
    },
  },
});
