import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/page";

export const Route = createFileRoute("/_signed_in/railway/")({
    component: () => (
        <Page label="COMING SOON" title="鉄道" description="準備中です。" />
    ),
});
