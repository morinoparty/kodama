import {
    createListCollection,
    Portal,
    Select,
    Timeline,
} from "@morinoparty/chlorophyll-react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { type ReactNode, useState } from "react";
import { css } from "styled-system/css";
import { z } from "zod";
import { ConfirmButton } from "@/components/confirm-button";
import { Section } from "@/components/page";
import { LoadedView, Note, Panel } from "@/components/panel";
import { callApi } from "@/lib/api";
import { formatDateTime, formatNumber } from "@/lib/format";
import { settle } from "@/lib/loaded";
import { segment } from "@/lib/segment";
import { SERVER_LABELS, type ServerName, serverSchema } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import { checkUpdates, runPluginAction } from "../../-api/actions";
import { fetchLists, orNull } from "../../-api/lists";
import { AddForm } from "../../-components/add-form";
import { PluginLinks } from "../../-components/plugin-link";
import { ServerPage } from "../../-components/server-page";
import { StatusBadge } from "../../-components/status-badge";
import { useSlow } from "../../-components/use-slow";
import { mergePlugins, type PluginRow } from "../../-functions/merge";

/** 配布元に載っている情報 */
interface Detail {
    readonly description?: string | null;
    readonly homepage?: string | null;
    readonly license?: string | null;
    readonly downloads?: number | null;
    readonly latestVersion?: string | null;
    readonly source: string;
    readonly slug: string;
}

/** MPM がサーバーに残している記録。アンインストールしても残る */
interface Metadata {
    readonly lastChecked?: string | null;
    readonly download: { readonly fileName?: string | null };
    readonly history: readonly {
        readonly version: string;
        readonly installedAt: string;
        readonly action: string;
    }[];
}

interface Version {
    readonly raw: string;
}

interface Dependencies {
    readonly info: {
        readonly depend: readonly string[];
        readonly softDepend: readonly string[];
    };
    readonly tree?: { readonly missingRequired: readonly string[] } | null;
    readonly reverseDependencies: readonly string[];
}

const getPlugin = createServerFn()
    .middleware([staffMiddleware])
    .validator(z.object({ server: serverSchema, name: z.string().min(1) }))
    .handler(async ({ data: { server, name } }) => {
        const get = <T,>(path: string, label: string) =>
            settle(
                orNull(
                    callApi<T>(
                        server,
                        `/plugins/mpm/plugins/${segment(name)}${path}`,
                        label,
                    ),
                ),
            );
        const isThis = (plugin: { readonly name: string }) =>
            plugin.name.toLowerCase() === name.toLowerCase();

        const [lists, detail, metadata, versions, dependencies] =
            await Promise.all([
                settle(
                    fetchLists(server).then(({ installed, managed }) => ({
                        installed: installed.filter(isThis),
                        managed: managed.filter(isThis),
                    })),
                ),
                get<Detail>("", "配布元の情報の取得"),
                get<Metadata>("/metadata", "MPM の記録の取得"),
                get<Version[]>("/versions", "バージョン一覧の取得"),
                get<Dependencies>("/deps", "依存関係の取得"),
            ]);
        return { lists, detail, metadata, versions, dependencies };
    });

export const Route = createFileRoute(
    "/_signed_in/plugins/$server/plugin/$name",
)({
    loader: ({ params }) => getPlugin({ data: params }),
    component: PluginPage,
});

const factsStyle = css({
    display: "grid",
    gridTemplateColumns: { base: "1fr 1fr", lg: "repeat(4, 1fr)" },
    columnGap: "6",
    rowGap: "5",
    "& dt": { textStyle: "sm", color: "fg.muted" },
    "& dd": { mt: "1", fontWeight: "bold" },
    "& a": { textDecoration: "underline", textUnderlineOffset: "4px" },
});

const ACTION_LABELS: Readonly<Record<string, string>> = {
    add: "追加",
    install: "インストール",
    update: "更新",
    switch: "バージョンの切り替え",
    rollback: "ロールバック",
};

function PluginPage() {
    const { server, name } = Route.useParams();
    return <Plugin key={`${server}/${name}`} server={server} name={name} />;
}

function Plugin({
    server,
    name,
}: {
    readonly server: ServerName;
    readonly name: string;
}) {
    const data = Route.useLoaderData();
    const { lists, detail, metadata, versions, dependencies } = data;
    const check = useSlow(() => checkUpdates({ data: server }), data);

    const jar = lists.ok ? lists.data.installed[0] : undefined;
    const row = lists.ok
        ? mergePlugins(
              lists.data.installed,
              lists.data.managed,
              check?.ok ? check.data : undefined,
          )[0]
        : undefined;
    const managed = row && row.status !== "管理外" ? row : undefined;
    const project = detail.ok ? detail.data : null;
    const record = metadata.ok ? metadata.data : null;
    const website = project?.homepage ?? jar?.website;
    const dependents = dependencies.ok
        ? dependencies.data?.reverseDependencies
        : undefined;

    const facts: readonly (readonly [string, ReactNode])[] = [
        ["いまのバージョン", row?.current],
        ["更新後のバージョン", row?.target],
        ["最新のバージョン", project?.latestVersion ?? row?.latest],
        ["ファイル", jar?.file?.name ?? record?.download.fileName],
        ["作者", jar?.authors?.join("、")],
        ["リポジトリ", row?.origin],
        ["配布元", project ? `${project.source} ${project.slug}` : null],
        ["ライセンス", project?.license],
        [
            "ダウンロード数",
            project?.downloads ? formatNumber(project.downloads) : null,
        ],
        [
            "最後に確認した日時",
            managed && record?.lastChecked
                ? formatDateTime(record.lastChecked)
                : null,
        ],
        [
            "Web サイト",
            website ? (
                <a
                    key="website"
                    href={website}
                    target="_blank"
                    rel="noreferrer"
                >
                    開く
                </a>
            ) : null,
        ],
    ];

    return (
        <ServerPage
            server={server}
            to="/plugins/$server/plugin/$name"
            name={name}
            title={row?.name ?? name}
            description={project?.description ?? row?.description}
            back={{
                to: "/plugins/$server",
                params: { server },
                label: `${SERVER_LABELS[server]}のプラグイン`,
            }}
            actions={
                managed ? (
                    <Actions
                        server={server}
                        plugin={managed}
                        dependents={dependents}
                    />
                ) : null
            }
        >
            <Panel>
                <LoadedView result={lists}>
                    {() => (
                        <div>
                            {row ? (
                                <StatusBadge status={row.status} />
                            ) : (
                                <Note>
                                    このサーバーでは読み込まれていません
                                </Note>
                            )}
                        </div>
                    )}
                </LoadedView>
                <dl className={factsStyle}>
                    {facts.map(([label, value]) =>
                        value ? (
                            <div key={label}>
                                <dt>{label}</dt>
                                <dd>{value}</dd>
                            </div>
                        ) : null,
                    )}
                </dl>
                {row?.strayJar ? (
                    <Note>
                        MPM の記録と違う jar（{row.strayJar}
                        ）が置かれています。このまま入れ直すと jar が 2
                        つになるので、更新・再インストール・切り替えはできません。MPM
                        で入れ直すときは、先に「jar」からこの jar
                        を削除してください。
                    </Note>
                ) : null}
                {managed && !check ? (
                    <Note>更新があるか確認しています…</Note>
                ) : null}
                {managed && check && !check.ok ? (
                    <Note>{check.error}</Note>
                ) : null}
                {row?.error ? <Note>{row.error}</Note> : null}
                {detail.ok ? null : <Note>{detail.error}</Note>}
            </Panel>

            {lists.ok && !managed ? (
                <Section title="MPM で管理する">
                    {detail.ok && !detail.data ? (
                        <Note>
                            MPM のリポジトリに登録がないので、追加できません
                        </Note>
                    ) : (
                        <AddForm server={server} name={row?.name ?? name} />
                    )}
                </Section>
            ) : null}

            {managed ? (
                <Section title="バージョンを切り替える">
                    <LoadedView result={versions}>
                        {(list) =>
                            list && list.length > 0 ? (
                                <VersionSwitch
                                    server={server}
                                    plugin={managed}
                                    // 同じバージョン名が何度も返る配布元がある
                                    versions={[
                                        ...new Set(list.map(({ raw }) => raw)),
                                    ]}
                                />
                            ) : (
                                <Note>選べるバージョンがありません</Note>
                            )
                        }
                    </LoadedView>
                </Section>
            ) : null}

            <Section title="依存関係">
                <LoadedView result={dependencies}>
                    {(deps) =>
                        deps ? (
                            <DependencyList server={server} deps={deps} />
                        ) : (
                            <Note>jar が入っていないので分かりません</Note>
                        )
                    }
                </LoadedView>
            </Section>

            <Section title="履歴">
                <LoadedView result={metadata}>
                    {(data) =>
                        data && data.history.length > 0 ? (
                            <Timeline.Root>
                                {[...data.history].reverse().map((entry) => (
                                    <Timeline.Item key={entry.installedAt}>
                                        <Timeline.Indicator />
                                        <Timeline.Connector />
                                        <Timeline.Content>
                                            <Timeline.Time
                                                dateTime={entry.installedAt}
                                            >
                                                {formatDateTime(
                                                    entry.installedAt,
                                                )}
                                            </Timeline.Time>
                                            <Timeline.Title>
                                                {ACTION_LABELS[entry.action] ??
                                                    entry.action}{" "}
                                                {entry.version}
                                            </Timeline.Title>
                                        </Timeline.Content>
                                    </Timeline.Item>
                                ))}
                            </Timeline.Root>
                        ) : (
                            <Note>記録がありません</Note>
                        )
                    }
                </LoadedView>
            </Section>
        </ServerPage>
    );
}

const RESTART = "反映されるのは、サーバーの再起動後です。";

function Actions({
    server,
    plugin: { name, status, target, isLocked, strayJar },
    dependents,
}: {
    readonly server: ServerName;
    readonly plugin: PluginRow;
    /** undefined は調べられなかったことを表す */
    readonly dependents: readonly string[] | undefined;
}) {
    const router = useRouter();
    const run =
        (action: "update" | "lock" | "unlock" | "install" | "uninstall") =>
        () =>
            // 連動する更新は一部だけ失敗することがあるので、失敗しても読み直す
            runPluginAction({ data: { server, name, action } }).finally(() =>
                router.invalidate(),
            );
    const where = `${SERVER_LABELS[server]}の ${name}`;
    const install = status === "未導入" ? "インストール" : "再インストール";

    return (
        <>
            <ConfirmButton
                label="更新"
                size="md"
                disabled={!target || status !== "更新あり"}
                title={`${name} を更新しますか？`}
                description={`${where} を ${target} にします。このプラグインにバージョンを合わせているものも一緒に更新されます。${RESTART}`}
                success={`${name} を更新しました`}
                action={run("update")}
            />
            {isLocked ? (
                <ConfirmButton
                    label="ロックを外す"
                    size="md"
                    title={`${name} のロックを外しますか？`}
                    description={`${where} が、更新の対象に戻ります。`}
                    success={`${name} のロックを外しました`}
                    action={run("unlock")}
                />
            ) : (
                <ConfirmButton
                    label="ロック"
                    size="md"
                    title={`${name} をロックしますか？`}
                    description={`${where} を、ロックを外すまで更新しません。`}
                    success={`${name} をロックしました`}
                    action={run("lock")}
                />
            )}
            <ConfirmButton
                label={install}
                size="md"
                disabled={Boolean(strayJar)}
                title={`${name} を${install}しますか？`}
                description={`${where} の jar をダウンロードして置きます。前の jar は置き換わります。${RESTART}`}
                success={`${name} を${install}しました`}
                action={run("install")}
            />
            <ConfirmButton
                label="アンインストール"
                size="md"
                danger
                title={`${name} をアンインストールしますか？`}
                description={`${where} の jar を消し、MPM の管理からも外します。${
                    !dependents
                        ? "このプラグインを使っているプラグインがあるかは確認できませんでした。"
                        : dependents.length > 0
                          ? `${dependents.join("、")} がこのプラグインを使っています。`
                          : ""
                }${RESTART}`}
                success={`${name} をアンインストールしました`}
                action={run("uninstall")}
            />
        </>
    );
}

function VersionSwitch({
    server,
    plugin: { name, current, strayJar },
    versions,
}: {
    readonly server: ServerName;
    readonly plugin: PluginRow;
    readonly versions: readonly string[];
}) {
    const router = useRouter();
    const [version, setVersion] = useState<string>();
    const collection = createListCollection({
        items: versions.map((value) => ({
            value,
            label: value === current ? `${value}（いまのバージョン）` : value,
        })),
    });

    return (
        <div
            className={css({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "flex-end",
                gap: "4",
            })}
        >
            <Select.Root
                collection={collection}
                value={version ? [version] : []}
                onValueChange={(details) => setVersion(details.value[0])}
                className={css({ width: "full", maxWidth: "sm" })}
            >
                <Select.Label>切り替え先</Select.Label>
                <Select.Control>
                    <Select.Trigger>
                        <Select.ValueText placeholder="バージョンを選ぶ" />
                        <Select.Indicator />
                    </Select.Trigger>
                </Select.Control>
                <Portal>
                    <Select.Positioner>
                        <Select.Content>
                            {collection.items.map((item) => (
                                <Select.Item key={item.value} item={item}>
                                    <Select.ItemText>
                                        {item.label}
                                    </Select.ItemText>
                                    <Select.ItemIndicator />
                                </Select.Item>
                            ))}
                        </Select.Content>
                    </Select.Positioner>
                </Portal>
                <Select.HiddenSelect />
            </Select.Root>
            <ConfirmButton
                label="切り替える"
                size="md"
                disabled={!version || version === current || Boolean(strayJar)}
                title={`${name} を ${version} にしますか？`}
                description={`${SERVER_LABELS[server]}の ${name} を ${current ?? "未導入"} から ${version} に入れ替え、このバージョンに固定します。以後は「更新」では変わりません。${RESTART}`}
                success={`${name} を ${version} に切り替えました`}
                action={() =>
                    runPluginAction({
                        data: {
                            server,
                            name,
                            action: "version",
                            version: version ?? "",
                        },
                    }).finally(() => router.invalidate())
                }
            />
        </div>
    );
}

function DependencyList({
    server,
    deps,
}: {
    readonly server: ServerName;
    readonly deps: Dependencies;
}) {
    const groups = (
        [
            ["足りない必須のプラグイン", deps.tree?.missingRequired ?? []],
            ["必須", deps.info.depend],
            ["あれば使う", deps.info.softDepend],
            ["このプラグインを使っているもの", deps.reverseDependencies],
        ] as const
    ).filter(([, names]) => names.length > 0);

    return groups.length > 0 ? (
        <Panel>
            {groups.map(([title, names]) => (
                <div key={title}>
                    <h3
                        className={css({
                            mb: "2",
                            textStyle: "sm",
                            color: "fg.muted",
                        })}
                    >
                        {title}
                    </h3>
                    <PluginLinks server={server} names={names} />
                </div>
            ))}
        </Panel>
    ) : (
        <Note>依存関係はありません</Note>
    );
}
