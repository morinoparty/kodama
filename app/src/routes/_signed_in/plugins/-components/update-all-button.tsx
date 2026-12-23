import { useNavigate } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import type { ReactNode } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { callApi } from "@/lib/api";
import { SERVER_LABELS, type ServerName, serverSchema } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import { assertNoStrayJar } from "../-api/lists";

// 一括更新は数分かかりうるので、応答を待つ /plugins/update ではなくジョブとして受け付けてもらう。
// MPM にあるジョブの種類は、今のところ update_all だけ
const startUpdateAll = createServerFn({ method: "POST" })
    .middleware([staffMiddleware])
    .validator(serverSchema)
    .handler(async ({ data, context }) => {
        await assertNoStrayJar(data);
        return callApi<{ id: string }>(
            data,
            "/plugins/mpm/jobs",
            "一括更新の開始",
            {
                method: "POST",
                body: {
                    type: "update_all",
                    force: false,
                    skipIntegrity: false,
                },
                by: context.viewer,
            },
        );
    });

export function UpdateAllButton({
    server,
    disabled,
    children,
}: {
    readonly server: ServerName;
    readonly disabled?: boolean;
    /** 対象の一覧など、確認に添える説明 */
    readonly children?: ReactNode;
}) {
    const navigate = useNavigate();
    return (
        <ConfirmButton
            label="すべて更新"
            size="md"
            disabled={disabled}
            title={`${SERVER_LABELS[server]}のプラグインをすべて更新しますか？`}
            description={
                <>
                    {children}
                    固定中とロック中のものは変わりません。新しい jar
                    が使われるのは、サーバーの再起動後です。
                </>
            }
            success="一括更新を始めました"
            action={async () => {
                const { id } = await startUpdateAll({ data: server });
                await navigate({
                    to: "/plugins/$server/jobs",
                    params: { server },
                    search: { id },
                });
            }}
        />
    );
}
