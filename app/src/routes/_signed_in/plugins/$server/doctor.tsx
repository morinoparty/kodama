import { Spinner } from "@morinoparty/chlorophyll-react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { css } from "styled-system/css";
import { DataTable } from "@/components/data-table";
import { Section } from "@/components/page";
import { LoadedView, Note, Panel } from "@/components/panel";
import { callApi } from "@/lib/api";
import { settle } from "@/lib/loaded";
import { SERVER_LABELS, type ServerName, serverSchema } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import { PluginLink, PluginLinks } from "../-components/plugin-link";
import { ServerPage } from "../-components/server-page";
import { useSlow } from "../-components/use-slow";

interface Verification {
    readonly name: string;
    readonly status: string;
    readonly expectedSha256?: string | null;
    readonly actualSha256?: string | null;
}

interface Named {
    readonly name: string;
}

interface Report {
    readonly hasProblems: boolean;
    readonly missingDependencies: Readonly<Record<string, readonly string[]>>;
    readonly hashMismatches: readonly string[];
    readonly fileMissing: readonly string[];
    readonly missingFromLock: readonly string[];
    readonly staleLockEntries: readonly string[];
    readonly outdatedPlugins: readonly Named[];
    readonly pinnedBehindUpstream: readonly Named[];
    readonly unmanagedPlugins: readonly string[];
    readonly warnings: readonly string[];
}

const getVerification = createServerFn()
    .middleware([staffMiddleware])
    .validator(serverSchema)
    .handler(({ data }) =>
        settle(
            callApi<Verification[]>(
                data,
                "/plugins/mpm/plugins/verify",
                "jar の照合",
            ),
        ),
    );

const diagnose = createServerFn()
    .middleware([staffMiddleware])
    .validator(serverSchema)
    .handler(({ data }) =>
        callApi<Report>(data, "/plugins/mpm/doctor", "診断"),
    );

export const Route = createFileRoute("/_signed_in/plugins/$server/doctor")({
    loader: ({ params }) => getVerification({ data: params.server }),
    component: DoctorPage,
});

const VERIFY_LABELS: Readonly<Record<string, string>> = {
    MISMATCH: "中身が違う",
    FILE_MISSING: "jar がない",
    NO_HASH: "記録がなく照合できない",
};

function DoctorPage() {
    const { server } = Route.useParams();
    const verification = Route.useLoaderData();

    return (
        <ServerPage
            server={server}
            to="/plugins/$server/doctor"
            title={`${SERVER_LABELS[server]}の診断`}
        >
            <Section title="MPM の診断">
                <Diagnosis key={server} server={server} />
            </Section>
            <Section title="jar の照合">
                <LoadedView result={verification}>
                    {(entries) => {
                        const bad = entries.filter(
                            (entry) => entry.status !== "OK",
                        );
                        return (
                            <>
                                <Note>
                                    {entries.length} 件のうち{" "}
                                    {entries.length - bad.length}{" "}
                                    件が、入れたときの記録と一致しました
                                </Note>
                                {bad.length > 0 ? (
                                    <DataTable
                                        rows={bad}
                                        rowKey={(row) => row.name}
                                        searchable={false}
                                        columns={[
                                            {
                                                header: "プラグイン",
                                                value: (row) => row.name,
                                                cell: (row) => (
                                                    <PluginLink
                                                        server={server}
                                                        name={row.name}
                                                    />
                                                ),
                                            },
                                            {
                                                header: "結果",
                                                value: (row) =>
                                                    VERIFY_LABELS[row.status] ??
                                                    row.status,
                                            },
                                            {
                                                header: "記録の SHA-256",
                                                cell: (row) =>
                                                    row.expectedSha256?.slice(
                                                        0,
                                                        16,
                                                    ) ?? "—",
                                            },
                                            {
                                                header: "いまの SHA-256",
                                                cell: (row) =>
                                                    row.actualSha256?.slice(
                                                        0,
                                                        16,
                                                    ) ?? "—",
                                            },
                                        ]}
                                    />
                                ) : null}
                            </>
                        );
                    }}
                </LoadedView>
            </Section>
        </ServerPage>
    );
}

const pendingStyle = css({
    display: "flex",
    alignItems: "center",
    gap: "3",
    color: "leaf.700",
});

const verdictStyle = css({
    fontSize: "xl",
    fontWeight: "bold",
    color: "leaf.700",
});

const groupTitleStyle = css({ fontWeight: "bold", color: "leaf.700" });

function Diagnosis({ server }: { readonly server: ServerName }) {
    const report = useSlow(() => diagnose({ data: server }), server);

    if (!report) {
        return (
            <div className={pendingStyle} role="status">
                <Spinner />
                診断しています。10 秒ほどかかります…
            </div>
        );
    }

    return (
        <LoadedView result={report}>
            {(data) => {
                const problems = [
                    ["記録と中身が違う jar", data.hashMismatches],
                    ["jar がない", data.fileMissing],
                    ["mpm-lock.yaml に記録がない", data.missingFromLock],
                    ["mpm-lock.yaml にだけ残っている", data.staleLockEntries],
                ] as const;
                const notices = [
                    ["更新がある", data.outdatedPlugins.map((p) => p.name)],
                    [
                        "固定したバージョンより新しいバージョンがある",
                        data.pinnedBehindUpstream.map((p) => p.name),
                    ],
                    ["MPM の管理外", data.unmanagedPlugins],
                ] as const;
                return (
                    <>
                        <p className={verdictStyle}>
                            {data.hasProblems
                                ? "対処が必要な問題があります"
                                : "問題はありません"}
                        </p>
                        {Object.entries(data.missingDependencies).map(
                            ([name, missing]) => (
                                <Panel key={name}>
                                    <h3 className={groupTitleStyle}>
                                        {name} に必要なプラグインがない
                                    </h3>
                                    <PluginLinks
                                        server={server}
                                        names={missing}
                                    />
                                </Panel>
                            ),
                        )}
                        {[...problems, ...notices]
                            .filter(([, names]) => names.length > 0)
                            .map(([title, names]) => (
                                <Panel key={title}>
                                    <h3 className={groupTitleStyle}>
                                        {title}（{names.length}）
                                    </h3>
                                    <PluginLinks
                                        server={server}
                                        names={names}
                                    />
                                </Panel>
                            ))}
                        {data.warnings.map((warning) => (
                            <Note key={warning}>{warning}</Note>
                        ))}
                    </>
                );
            }}
        </LoadedView>
    );
}
