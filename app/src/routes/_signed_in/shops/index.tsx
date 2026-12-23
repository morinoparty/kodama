import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/page";

export const Route = createFileRoute("/_signed_in/shops/")({
    component: () => (
        <Page label="COMING SOON" title="ショップ" description="準備中です。" />
    ),
});
