import { Button, Input } from "@morinoparty/chlorophyll-react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { css } from "styled-system/css";
import { z } from "zod";
import { DataTable } from "@/components/data-table";
import { ExternalLink } from "@/components/external-link";
import { Section } from "@/components/page";
import { LoadedView, Note } from "@/components/panel";
import { callApi } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { settle } from "@/lib/loaded";
import { SERVER_LABELS, serverSchema } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import { AddForm } from "../-components/add-form";
import { PluginLink } from "../-components/plugin-link";
import { ServerPage } from "../-components/server-page";

interface Repository {
    readonly type: string;
    readonly identifier: string;
}

interface Hit {
    readonly source: string;
    readonly slug: string;
    readonly name: string;
    readonly description?: string | null;
    readonly downloads?: number | null;
    readonly url?: string | null;
}

const searchSchema = z.object({
    q: z.coerce.string().trim().min(1).optional(),
});

const search = createServerFn()
    .middleware([staffMiddleware])
    .validator(searchSchema.extend({ server: serverSchema }))
    .handler(async ({ data: { server, q } }) => {
        const [repositories, hits] = await Promise.all([
            settle(
                callApi<Repository[]>(
                    server,
                    "/plugins/mpm/repositories",
                    "リポジトリの取得",
                ),
            ),
            q
                ? settle(
                      callApi<Hit[]>(
                          server,
                          `/plugins/mpm/search?${new URLSearchParams({ q, limit: "40" })}`,
                          "検索",
                      ),
                  )
                : null,
        ]);
        return { repositories, hits };
    });

export const Route = createFileRoute("/_signed_in/plugins/$server/add")({
    validateSearch: searchSchema,
    loaderDeps: ({ search }) => search,
    loader: ({ params, deps }) =>
        search({ data: { server: params.server, q: deps.q } }),
    component: AddPage,
});

const formStyle = css({
    display: "flex",
    gap: "3",
    width: "full",
    maxWidth: "2xl",
});

const descriptionStyle = css({
    display: "block",
    minWidth: "72",
    maxWidth: "lg",
    whiteSpace: "normal",
    textStyle: "sm",
    color: "fg.muted",
});

function AddPage() {
    const { server } = Route.useParams();
    const { q } = Route.useSearch();
    const { repositories, hits } = Route.useLoaderData();
    const navigate = Route.useNavigate();

    return (
        <ServerPage
            server={server}
            to="/plugins/$server/add"
            title={`${SERVER_LABELS[server]}に追加`}
        >
            <Section title="名前で追加">
                <AddForm key={server} server={server} />
                <Note>
                    追加できるのは、下の MPM
                    のリポジトリに登録されている名前だけです。
                </Note>
            </Section>

            <Section title="配布サイトを検索">
                <form
                    className={formStyle}
                    onSubmit={(event) => {
                        event.preventDefault();
                        const value = new FormData(event.currentTarget).get(
                            "q",
                        );
                        navigate({
                            search: { q: String(value).trim() || undefined },
                        });
                    }}
                >
                    <Input
                        key={q}
                        name="q"
                        type="search"
                        aria-label="プラグインを検索"
                        placeholder="LuckPerms"
                        defaultValue={q}
                        className={css({ bg: "white" })}
                    />
                    <Button type="submit" className={css({ flexShrink: "0" })}>
                        検索
                    </Button>
                </form>
                {hits ? (
                    <LoadedView result={hits}>
                        {(rows) => (
                            <DataTable
                                rows={rows}
                                rowKey={(row) => `${row.source}/${row.slug}`}
                                searchable={false}
                                emptyMessage="見つかりませんでした"
                                columns={[
                                    {
                                        header: "プラグイン",
                                        value: (row) => row.name,
                                        // GitHub の "owner/repo" は MPM の名前にならず、詳細を引けない
                                        cell: (row) =>
                                            row.name.includes("/") ? (
                                                row.name
                                            ) : (
                                                <PluginLink
                                                    server={server}
                                                    name={row.name}
                                                />
                                            ),
                                    },
                                    {
                                        header: "配布元",
                                        value: (row) => row.source,
                                        cell: (row) => (
                                            <ExternalLink href={row.url}>
                                                {row.source}
                                            </ExternalLink>
                                        ),
                                    },
                                    {
                                        header: "ダウンロード数",
                                        value: (row) => row.downloads,
                                        cell: (row) =>
                                            row.downloads == null
                                                ? "—"
                                                : formatNumber(row.downloads),
                                    },
                                    {
                                        header: "説明",
                                        cell: (row) => (
                                            <span className={descriptionStyle}>
                                                {row.description}
                                            </span>
                                        ),
                                    },
                                ]}
                            />
                        )}
                    </LoadedView>
                ) : null}
            </Section>

            <Section title="MPM のリポジトリ">
                <LoadedView result={repositories}>
                    {(rows) => (
                        <DataTable
                            rows={rows}
                            rowKey={(row) => row.identifier}
                            searchable={false}
                            columns={[
                                {
                                    header: "種類",
                                    value: (row) =>
                                        row.type === "local"
                                            ? "サーバー内"
                                            : "リモート",
                                },
                                {
                                    header: "場所",
                                    value: (row) => row.identifier,
                                    cell: (row) => (
                                        <ExternalLink
                                            href={
                                                row.type === "remote"
                                                    ? row.identifier
                                                    : null
                                            }
                                        >
                                            {row.identifier}
                                        </ExternalLink>
                                    ),
                                },
                            ]}
                        />
                    )}
                </LoadedView>
            </Section>
        </ServerPage>
    );
}
