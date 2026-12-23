import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/page";

export const Route = createFileRoute("/_signed_in/plugins/")({
    component: () => (
        <Page
            label="COMING SOON"
            title="プラグイン"
            description="準備中です。"
        />
    ),
});
