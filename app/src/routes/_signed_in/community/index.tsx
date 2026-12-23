import { createFileRoute } from "@tanstack/react-router";
import { Page } from "@/components/page";

export const Route = createFileRoute("/_signed_in/community/")({
    component: () => (
        <Page
            label="COMING SOON"
            title="投票とスタンプ"
            description="準備中です。"
        />
    ),
});
