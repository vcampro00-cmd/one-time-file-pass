import { createFileRoute } from "@tanstack/react-router";
import { UDID_PROFILE_PATH } from "@/lib/profile-token";

// Keep previously issued links working, but land Safari on a real .mobileconfig URL.
export const Route = createFileRoute("/api/public/udid/profile")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        return new Response(null, {
          status: 307,
          headers: { Location: `${UDID_PROFILE_PATH}${url.search}`, "Cache-Control": "no-store" },
        });
      },
    },
  },
});
