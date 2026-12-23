import { Badge } from "@morinoparty/chlorophyll-react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ConfirmButton } from "@/components/confirm-button";
import { DataTable } from "@/components/data-table";
import { LoadedView } from "@/components/panel";
import { callApi } from "@/lib/api";
import { formatDateTime, formatNumber } from "@/lib/format";
import { settle } from "@/lib/loaded";
import { segment } from "@/lib/segment";
import { SERVER_LABELS, serverSchema } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import { PluginLink } from "../-components/plugin-link";
import { ServerPage } from "../-components/server-page";

interface Jar {
    readonly fileName: string;
    readonly sizeBytes: number;
    readonly lastModified: string;
    readonly pluginName?: string | null;
    readonly pluginVersion?: string | null;
    /** いま動いている MPM 自身の jar */
    readonly running: boolean;
    readonly pendingDeletion: boolean;
}

const searchSchema = z.object({ q: z.coerce.string().optional() });

const getJars = createServerFn()
    .middleware([staffMiddleware])
    .validator(serverSchema)
    .handler(({ data }) =>
        settle(callApi<Jar[]>(data, "/plugins/mpm/jars", "jar の一覧の取得")),
    );

const deleteJar = createServerFn({ method: "POST" })
    .middleware([staffMiddleware])
    .validator(z.object({ server: serverSchema, fileName: z.string().min(1) }))
    .handler(({ data, context }) =>
        callApi<{ deferred: boolean }>(
            data.server,
            `/plugins/mpm/jars/${segment(data.fileName)}`,
            "jar の削除",
            { method: "DELETE", by: context.viewer },
        ),
    );

export const Route = createFileRoute("/_signed_in/plugins/$server/jars")({
    validateSearch: searchSchema,
    loader: ({ params }) => getJars({ data: params.server }),
    component: JarsPage,
});

function JarsPage() {
    const { server } = Route.useParams();
    const { q } = Route.useSearch();
    const jars = Route.useLoaderData();

    return (
        <ServerPage
            server={server}
            to="/plugins/$server/jars"
            title={`${SERVER_LABELS[server]}の jar`}
        >
            <LoadedView result={jars}>
                {(rows) => (
                    <DataTable
                        key={`${server}/${q}`}
                        initialQuery={q}
                        rows={rows}
                        rowKey={(row) => row.fileName}
                        columns={[
                            {
                                header: "ファイル",
                                value: (row) => row.fileName,
                                cell: (row) => (
                                    <>
                                        {row.fileName}{" "}
                                        {row.running ? (
                                            <Badge size="sm">動作中</Badge>
                                        ) : null}
                                        {row.pendingDeletion ? (
                                            <Badge size="sm" status="warning">
                                                停止時に削除
                                            </Badge>
                                        ) : null}
                                    </>
                                ),
                            },
                            {
                                header: "プラグイン",
                                value: (row) => row.pluginName,
                                cell: (row) =>
                                    row.pluginName ? (
                                        <PluginLink
                                            server={server}
                                            name={row.pluginName}
                                        />
                                    ) : (
                                        "—"
                                    ),
                            },
                            {
                                header: "バージョン",
                                value: (row) => row.pluginVersion,
                            },
                            {
                                header: "サイズ",
                                value: (row) => row.sizeBytes,
                                cell: (row) =>
                                    `${formatNumber(Math.ceil(row.sizeBytes / 1024))} KB`,
                            },
                            {
                                header: "更新日時",
                                value: (row) => row.lastModified,
                                cell: (row) => formatDateTime(row.lastModified),
                            },
                            {
                                header: "操作",
                                cell: (row) => (
                                    <ConfirmButton
                                        label="削除"
                                        ariaLabel={`${row.fileName} を削除`}
                                        danger
                                        disabled={row.pendingDeletion}
                                        title={`${row.fileName} を削除しますか？`}
                                        description={`${SERVER_LABELS[server]}の plugins フォルダからこのファイルだけを消します。元に戻せません。MPM の登録は残ります。${
                                            row.running
                                                ? "動作中の MPM なので、消えるのはサーバーの停止時です。"
                                                : ""
                                        }`}
                                        success={`${row.fileName} の削除を受け付けました`}
                                        action={() =>
                                            deleteJar({
                                                data: {
                                                    server,
                                                    fileName: row.fileName,
                                                },
                                            })
                                        }
                                    />
                                ),
                            },
                        ]}
                    />
                )}
            </LoadedView>
        </ServerPage>
    );
}
