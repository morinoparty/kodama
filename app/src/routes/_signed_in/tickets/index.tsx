import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/page";

export const Route = createFileRoute("/_signed_in/tickets/")({
    component: () => (
        <Page label="COMING SOON" title="チケット" description="準備中です。" />
    ),
});
