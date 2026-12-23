import { createFileRoute, notFound } from "@tanstack/react-router";
import { isServerName } from "@/lib/servers";

export const Route = createFileRoute("/_signed_in/plugins/$server")({
    params: {
        parse: ({ server }) => {
            if (!isServerName(server)) throw notFound();
            return { server };
        },
    },
});
