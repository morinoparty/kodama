import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { css } from "styled-system/css";
import { type Column, DataTable } from "@/components/data-table";
import { ExternalLink } from "@/components/external-link";
import { PillFilter } from "@/components/page";
import { LoadedView, Note } from "@/components/panel";
import { settle } from "@/lib/loaded";
import { SERVER_LABELS, type ServerName, serverSchema } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import { checkUpdates } from "../-api/actions";
import { fetchLists } from "../-api/lists";
import { PluginLink } from "../-components/plugin-link";
import { ServerPage } from "../-components/server-page";
import { StatusBadge } from "../-components/status-badge";
import { UpdateAllButton } from "../-components/update-all-button";
import { useSlow } from "../-components/use-slow";
import { VersionButton } from "../-components/version-button";
import { mergePlugins, type PluginRow, type Status } from "../-functions/merge";
import { managementOf } from "../-functions/versions";

const getPlugins = createServerFn()
    .middleware([staffMiddleware])
    .validator(serverSchema)
    .handler(({ data }) => settle(fetchLists(data)));

export const Route = createFileRoute("/_signed_in/plugins/$server/")({
    loader: ({ params }) => getPlugins({ data: params.server }),
    component: PluginListPage,
});

const FILTERS = [
    { value: "all", label: "すべて" },
    { value: "update", label: "更新あり" },
    { value: "pinned", label: "固定中" },
    { value: "attention", label: "要確認" },
    { value: "unmanaged", label: "管理外" },
    { value: "connectable", label: "つなげる" },
] as const;

type Filter = (typeof FILTERS)[number]["value"];

const inStatus =
    (...statuses: readonly Status[]) =>
    (row: PluginRow) =>
        statuses.includes(row.status);

const FILTER_ROWS: Record<Filter, (row: PluginRow) => boolean> = {
    all: () => true,
    update: inStatus("更新あり"),
    pinned: inStatus("固定中", "ロック中"),
    attention: inStatus("記録と違う", "再起動待ち", "未導入", "確認失敗"),
    unmanaged: (row) => !row.managed,
    connectable: (row) => Boolean(row.available),
};

const descriptionStyle = css({
    display: "block",
    minWidth: "72",
    maxWidth: "lg",
    whiteSpace: "normal",
    textStyle: "sm",
    color: "fg.muted",
});

const columnsFor = (server: ServerName): Column<PluginRow>[] => [
    {
        header: "プラグイン",
        value: (row) => row.name,
        cell: (row) => <PluginLink server={server} name={row.name} />,
    },
    {
        header: "状態",
        value: (row) => row.status,
        cell: (row) => <StatusBadge status={row.status} />,
    },
    {
        header: "管理",
        value: managementOf,
    },
    {
        header: "いまのバージョン",
        value: (row) => row.current,
        cell: (row) =>
            row.target ? `${row.current} → ${row.target}` : row.current || "—",
    },
    {
        header: "最新のバージョン",
        value: (row) => row.latest,
        cell: (row) =>
            row.latest && (row.status === "未確認" || row.status === "確認失敗")
                ? `${row.latest}（前回の記録）`
                : (row.latest ?? "—"),
    },
    {
        header: "リポジトリ",
        value: (row) => (row.origin ?? row.available?.origin)?.label,
        cell: (row) => {
            const origin = row.origin ?? row.available?.origin;
            return origin ? (
                <>
                    <ExternalLink href={origin.url}>
                        {origin.label}
                    </ExternalLink>
                    {row.origin ? null : "（未接続）"}
                </>
            ) : (
                "—"
            );
        },
    },
    {
        header: "操作",
        cell: (row) =>
            row.available || row.status === "更新あり" ? (
                <VersionButton server={server} row={row} />
            ) : null,
    },
    {
        header: "説明",
        value: (row) => row.description,
        cell: (row) => (
            <span className={descriptionStyle}>{row.description}</span>
        ),
    },
];

function PluginListPage() {
    const { server } = Route.useParams();
    // サーバーを切り替えたとき、前のサーバーの更新チェックを引き継がない
    return <PluginList key={server} server={server} />;
}

function PluginList({ server }: { readonly server: ServerName }) {
    const lists = Route.useLoaderData();
    const check = useSlow(() => checkUpdates({ data: server }), lists);
    const [filter, setFilter] = useState<Filter>("all");

    const checked = check?.ok ? check.data : undefined;
    const rows = lists.ok
        ? mergePlugins(lists.data.installed, lists.data.managed, checked)
        : [];
    const updates = rows.filter((row) => row.status === "更新あり");
    const failures = rows.filter((row) => row.error);

    return (
        <ServerPage
            server={server}
            to="/plugins/$server"
            title={`${SERVER_LABELS[server]}のプラグイン`}
            back={{ to: "/plugins", label: "サーバーの一覧" }}
            actions={
                <UpdateAllButton
                    server={server}
                    disabled={!checked || updates.length === 0}
                >
                    {updates.map((row) => row.name).join("、")} の{" "}
                    {updates.length} 件を更新します。
                </UpdateAllButton>
            }
        >
            <LoadedView result={lists}>
                {() => (
                    <div className={css({ display: "grid", gap: "4" })}>
                        <div role="status">
                            {!check ? (
                                <Note>更新があるか確認しています…</Note>
                            ) : !check.ok ? (
                                <Note>{check.error}</Note>
                            ) : (
                                failures.map((row) => (
                                    <Note key={row.name}>
                                        {row.name} の更新を確認できませんでした:{" "}
                                        {row.error}
                                    </Note>
                                ))
                            )}
                        </div>
                        <DataTable
                            rows={rows.filter(FILTER_ROWS[filter])}
                            columns={columnsFor(server)}
                            rowKey={(row) => row.name}
                            emptyMessage="該当するプラグインはありません"
                            filters={
                                <PillFilter
                                    label="状態で絞り込む"
                                    options={FILTERS}
                                    value={filter}
                                    onChange={setFilter}
                                />
                            }
                        />
                    </div>
                )}
            </LoadedView>
        </ServerPage>
    );
}
