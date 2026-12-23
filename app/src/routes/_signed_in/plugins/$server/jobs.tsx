import { Badge, type BadgeProps } from "@morinoparty/chlorophyll-react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useEffect } from "react";
import { css } from "styled-system/css";
import { z } from "zod";
import { DataTable } from "@/components/data-table";
import { Section } from "@/components/page";
import { LoadedView, Note, Panel } from "@/components/panel";
import { callApi } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { settle } from "@/lib/loaded";
import { segment } from "@/lib/segment";
import { SERVER_LABELS, type ServerName, serverSchema } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import { orNull } from "../-api/lists";
import { PluginLink } from "../-components/plugin-link";
import { ServerPage } from "../-components/server-page";
import { UpdateAllButton } from "../-components/update-all-button";

interface Job {
    readonly id: string;
    readonly type: string;
    readonly state: string;
    readonly createdAt: string;
    readonly finishedAt?: string | null;
}

interface JobDetail extends Job {
    readonly progress: readonly {
        readonly timestamp: string;
        readonly text: string;
    }[];
    readonly errorMessage?: string | null;
    readonly updateResults?:
        | readonly {
              readonly pluginName: string;
              readonly oldVersion: string;
              readonly newVersion: string;
              readonly success: boolean;
              readonly skipped: boolean;
              readonly errorMessage?: string | null;
          }[]
        | null;
}

const searchSchema = z.object({ id: z.string().min(1).optional() });

const getJobs = createServerFn()
    .middleware([staffMiddleware])
    .validator(searchSchema.extend({ server: serverSchema }))
    .handler(async ({ data: { server, id } }) => {
        const [jobs, job] = await Promise.all([
            settle(
                callApi<Job[]>(server, "/plugins/mpm/jobs", "ジョブ一覧の取得"),
            ),
            id
                ? settle(
                      orNull(
                          callApi<JobDetail>(
                              server,
                              `/plugins/mpm/jobs/${segment(id)}`,
                              "ジョブの取得",
                          ),
                      ),
                  )
                : null,
        ]);
        return { jobs, job };
    });

export const Route = createFileRoute("/_signed_in/plugins/$server/jobs")({
    validateSearch: searchSchema,
    loaderDeps: ({ search }) => search,
    loader: ({ params, deps }) =>
        getJobs({ data: { server: params.server, id: deps.id } }),
    component: JobsPage,
});

const TYPE_LABELS: Readonly<Record<string, string>> = {
    UPDATE_ALL: "すべて更新",
};

const STATES: Readonly<Record<string, BadgeProps>> = {
    RUNNING: { children: "実行中", variant: "solid" },
    SUCCEEDED: { children: "完了", variant: "outline" },
    FAILED: { children: "失敗", status: "error" },
};

const StateBadge = ({ state }: { readonly state: string }) => (
    <Badge size="sm" {...(STATES[state] ?? { children: state })} />
);

const linkStyle = css({
    fontWeight: "bold",
    color: "leaf.600",
    _hover: { textDecoration: "underline", textUnderlineOffset: "4px" },
});

function JobsPage() {
    const { server } = Route.useParams();
    const data = Route.useLoaderData();
    const { jobs, job } = data;
    const router = useRouter();

    // 実行中は、読み終わるたびに 2 秒おいて読み直す
    useEffect(() => {
        // 取得に失敗しただけなら、サーバー側ではまだ動いている
        if (!data.job) return;
        if (data.job.ok && data.job.data?.state !== "RUNNING") return;
        const timer = setTimeout(
            () =>
                router.invalidate({
                    filter: (match) => match.routeId === Route.id,
                }),
            2000,
        );
        return () => clearTimeout(timer);
    }, [data, router]);

    return (
        <ServerPage
            server={server}
            to="/plugins/$server/jobs"
            title={`${SERVER_LABELS[server]}のジョブ`}
            actions={<UpdateAllButton server={server} />}
        >
            {job ? (
                <Section title="ジョブの詳細">
                    <LoadedView result={job}>
                        {(detail) =>
                            detail ? (
                                <JobView server={server} job={detail} />
                            ) : (
                                <Note>
                                    このジョブの記録はありません。サーバーを再起動すると消えます
                                </Note>
                            )
                        }
                    </LoadedView>
                </Section>
            ) : null}
            <Section title="一覧">
                <LoadedView result={jobs}>
                    {(rows) => (
                        <DataTable
                            rows={rows}
                            rowKey={(row) => row.id}
                            searchable={false}
                            emptyMessage="ジョブはありません。サーバーを再起動すると記録は消えます"
                            columns={[
                                {
                                    header: "ジョブ",
                                    value: (row) =>
                                        TYPE_LABELS[row.type] ?? row.type,
                                    cell: (row) => (
                                        <Link
                                            to="/plugins/$server/jobs"
                                            params={{ server }}
                                            search={{ id: row.id }}
                                            className={linkStyle}
                                        >
                                            {TYPE_LABELS[row.type] ?? row.type}
                                        </Link>
                                    ),
                                },
                                {
                                    header: "状態",
                                    value: (row) => row.state,
                                    cell: (row) => (
                                        <StateBadge state={row.state} />
                                    ),
                                },
                                {
                                    header: "開始",
                                    value: (row) => row.createdAt,
                                    cell: (row) =>
                                        formatDateTime(row.createdAt),
                                },
                                {
                                    header: "終了",
                                    value: (row) => row.finishedAt,
                                    cell: (row) =>
                                        formatDateTime(row.finishedAt),
                                },
                            ]}
                        />
                    )}
                </LoadedView>
            </Section>
        </ServerPage>
    );
}

function JobView({
    server,
    job,
}: {
    readonly server: ServerName;
    readonly job: JobDetail;
}) {
    return (
        <>
            <Panel>
                <div role="status">
                    <StateBadge state={job.state} />
                </div>
                <Note>
                    {formatDateTime(job.createdAt)} 〜{" "}
                    {formatDateTime(job.finishedAt)}
                </Note>
                {job.errorMessage ? <p>{job.errorMessage}</p> : null}
                <ol className={css({ textStyle: "sm", lineHeight: "1.8" })}>
                    {job.progress.map((line, index) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: 末尾に足されるだけのログ
                        <li key={index}>{line.text}</li>
                    ))}
                </ol>
            </Panel>
            {job.updateResults ? (
                <DataTable
                    rows={job.updateResults}
                    rowKey={(row) => row.pluginName}
                    emptyMessage="更新したものはありません"
                    columns={[
                        {
                            header: "プラグイン",
                            value: (row) => row.pluginName,
                            cell: (row) => (
                                <PluginLink
                                    server={server}
                                    name={row.pluginName}
                                />
                            ),
                        },
                        {
                            header: "結果",
                            value: (row) =>
                                row.skipped
                                    ? "見送り"
                                    : row.success
                                      ? "成功"
                                      : "失敗",
                        },
                        {
                            header: "バージョン",
                            value: (row) =>
                                row.oldVersion === row.newVersion
                                    ? row.newVersion
                                    : `${row.oldVersion} → ${row.newVersion}`,
                        },
                        { header: "理由", value: (row) => row.errorMessage },
                    ]}
                />
            ) : null}
        </>
    );
}
