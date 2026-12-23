import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/page";

export const Route = createFileRoute("/_signed_in/players/$player")({
    component: () => (
        <Page
            label="COMING SOON"
            title="プレイヤー"
            description="準備中です。"
        />
    ),
});
