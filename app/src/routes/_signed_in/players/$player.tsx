import { Badge, Spinner, Stat, Tabs } from "@morinoparty/chlorophyll-react";
import { Await, createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { css } from "styled-system/css";
import { z } from "zod";
import { DataTable } from "@/components/data-table";
import { Page, Section } from "@/components/page";
import { LoadedView, Note, Panel } from "@/components/panel";
import { tileGridStyle } from "@/components/tile";
import { ApiError, callApi } from "@/lib/api";
import {
    formatDateTime,
    formatMinutes,
    formatNumber,
    formatPoint,
} from "@/lib/format";
import { settle } from "@/lib/loaded";
import { segment } from "@/lib/segment";
import { SERVER_LABELS, SERVERS, type ServerName } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import { PlaytimeChart } from "./-components/playtime-chart";
import type { DailyPlaytime } from "./-playtime";
import { uuidSchema } from "./-uuid";

interface Profile {
    readonly uuid: string;
    readonly name?: string | null;
    readonly online: boolean;
    readonly firstPlayed?: string | null;
    readonly lastLogin?: string | null;
    readonly lastPlayed?: string | null;
    readonly playtimeSeconds: number;
}

interface Corner {
    readonly x: number;
    readonly z: number;
}

interface Claims {
    readonly accruedClaimBlocks: number;
    readonly bonusClaimBlocks: number;
    readonly remainingClaimBlocks: number;
    readonly claims: readonly {
        readonly claimId: number;
        readonly world: string;
        readonly area: number;
        readonly lesserCorner: Corner;
        readonly greaterCorner: Corner;
    }[];
}

interface Shop {
    readonly shopId: number;
    /** 店から見た向き。SELL は販売、BUY は買取 */
    readonly mode: "BUY" | "SELL";
    readonly price: number;
    readonly stackingAmount: number;
    /** 在庫か、買い取れる残り。数えられなければ無い */
    readonly remaining?: number | null;
    readonly unlimited: boolean;
    readonly location: {
        readonly world: string;
        readonly x: number;
        readonly y: number;
        readonly z: number;
    };
    readonly item: {
        readonly type: { readonly name: string };
        readonly meta: { readonly displayName: { readonly text: string } };
    };
}

interface VoteStats {
    readonly allTimeTotal: number;
    readonly monthlyTotal: number;
    readonly points: number;
    readonly dayVoteStreak: number;
    readonly bestDayVoteStreak: number;
}

interface VoteSites {
    readonly sites: readonly {
        readonly siteName: string;
        readonly canVote: boolean;
        readonly lastVoteTime: number;
    }[];
}

interface Quests {
    readonly objectives: Readonly<Record<string, string>>;
    readonly points: Readonly<Record<string, number>>;
    readonly journal: readonly {
        readonly pointer: string;
        readonly timestamp: number;
    }[];
    readonly tags: readonly string[];
}

const getProfile = (server: ServerName, player: string) =>
    settle(
        callApi<Profile>(
            server,
            `/plugins/mineauth/players/${segment(player)}`,
            "プロフィールの取得",
        ).catch((error) => {
            if (error instanceof ApiError && error.status === 404) return null;
            throw error;
        }),
    );

async function getShops(uuid: string): Promise<readonly Shop[]> {
    const ids = await callApi<number[]>(
        "main",
        `/plugins/quickshop/users/${uuid}/shops`,
        "ショップの取得",
    );
    const missing = new Set(ids);
    const shops: Shop[] = [];
    // 1 件ずつ引くと 100 回近くになる。一覧は ID 順でカーソルも ID なので、
    // まだ見つかっていない最小の ID まで飛ばしながら読む
    while (missing.size > 0) {
        const first = Math.min(...missing);
        const page = await callApi<{ shops: Shop[]; hasMore: boolean }>(
            "main",
            `/plugins/quickshop/shops?${new URLSearchParams({ cursor: String(first - 1), limit: "1000" })}`,
            "ショップの取得",
        );
        shops.push(...page.shops.filter((shop) => missing.delete(shop.shopId)));
        if (!page.hasMore) break;
        // 読んでいる間に消えた店を探し続けない
        missing.delete(first);
    }
    return shops;
}

const getPlayer = createServerFn()
    .middleware([staffMiddleware])
    .validator(z.object({ player: z.string().trim().min(1).max(64) }))
    .handler(async ({ data }) => {
        const player = uuidSchema.safeParse(data.player).data ?? data.player;
        // 名前になりえない文字は、上流が HTML の 400 を返すので先に弾く
        if (!/^[\w.*-]+$/.test(player)) return null;
        const profiles = await Promise.all(
            SERVERS.map((server) => getProfile(server, player)),
        );
        const found = profiles.find((p) => p.ok && p.data !== null);
        if (!found?.ok || !found.data) {
            const failed = profiles.find((p) => !p.ok);
            if (failed && !failed.ok) throw new Error(failed.error);
            return null;
        }
        const { uuid, name } = found.data;

        const balance = (server: ServerName) =>
            settle(
                callApi<{ balance: number }>(
                    server,
                    `/plugins/vault/balance/${uuid}`,
                    "どんぐりの取得",
                ),
            );
        // ショップは数秒かかることがあるので、待たずにあとから流す
        const shops = settle(getShops(uuid));
        const [main, res, playtime, claims, votes, sites, quests] =
            await Promise.all([
                balance("main"),
                balance("res"),
                settle(
                    callApi<{ to: string; entries: DailyPlaytime[] }>(
                        "main",
                        `/plugins/moripautils/players/${uuid}/playtime?granularity=day`,
                        "プレイ時間の取得",
                    ),
                ),
                settle(
                    callApi<Claims>(
                        "main",
                        `/plugins/griefprevention/claims/${uuid}`,
                        "土地の取得",
                    ),
                ),
                settle(
                    callApi<VoteStats>(
                        "main",
                        `/plugins/voting/stats/${uuid}`,
                        "投票の記録の取得",
                    ),
                ),
                settle(
                    callApi<VoteSites>(
                        "main",
                        `/plugins/voting/sites/${uuid}`,
                        "投票サイトの取得",
                    ),
                ),
                settle(
                    callApi<Quests>(
                        "res",
                        `/plugins/betonquest/quests/${uuid}`,
                        "クエストの取得",
                    ),
                ),
            ]);
        return {
            uuid,
            name: name ?? uuid,
            servers: [
                { server: "main", profile: profiles[0], balance: main },
                { server: "res", profile: profiles[1], balance: res },
                { server: "lobby", profile: profiles[2], balance: null },
            ] as const,
            playtime,
            claims,
            votes,
            sites,
            quests,
            shops,
        };
    });

export const Route = createFileRoute("/_signed_in/players/$player")({
    loader: ({ params }) => getPlayer({ data: params }),
    component: PlayerPage,
});

const BACK = { to: "/players", label: "プレイヤー" } as const;

const headStyle = css({
    width: { base: "20", md: "28" },
    height: { base: "20", md: "28" },
    imageRendering: "pixelated",
});

const uuidStyle = css({ fontFamily: "mono", overflowWrap: "anywhere" });

const serverHeadStyle = css({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    fontSize: "2xl",
    fontWeight: "bold",
    color: "leaf.600",
});

const factsStyle = css({
    display: "grid",
    gridTemplateColumns: "auto 1fr",
    columnGap: "5",
    rowGap: "2",
    textStyle: "sm",
    "& dt": { color: "fg.muted" },
    "& dd": { fontWeight: "bold", textAlign: "right" },
});

const statsStyle = css({
    display: "flex",
    flexWrap: "wrap",
    columnGap: "12",
    rowGap: "5",
});

// ページ内の他の切り替え (PillFilter) と同じピル型に揃える
const tabListStyle = css({
    flexWrap: "wrap",
    gap: "2",
    borderBottomWidth: "0",
    "& button": {
        px: "5",
        py: "2",
        height: "auto",
        borderRadius: "full",
        bg: "leaf.100",
        color: "leaf.700",
        fontWeight: "bold",
        "&[data-selected]": { bg: "leaf.600", color: "leaf.50" },
    },
});

const tabBodyStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: "8",
    pt: "6",
    // 上流のエラー文は切れ目の無い長い英字のことがある
    overflowWrap: "anywhere",
});

function Stats({
    items,
}: {
    readonly items: readonly (readonly [label: string, value: number])[];
}) {
    return (
        <div className={statsStyle}>
            {items.map(([label, value]) => (
                <Stat key={label}>
                    <Stat.Label>{label}</Stat.Label>
                    <Stat.Value>{formatNumber(value)}</Stat.Value>
                </Stat>
            ))}
        </div>
    );
}

function PlayerPage() {
    const player = Route.useLoaderData();
    const params = Route.useParams();
    if (!player) {
        return (
            <Page
                label="PLAYER"
                title="見つかりません"
                description={`${params.player} は、どのサーバーにも入ったことがありません。`}
                back={BACK}
            />
        );
    }
    return (
        <Page
            label="PLAYER"
            title={player.name}
            description={<span className={uuidStyle}>{player.uuid}</span>}
            back={BACK}
            actions={
                <img
                    src={`https://mc-api.morinoparty.workers.dev/v1/players/${player.uuid}/head?size=128`}
                    alt=""
                    className={headStyle}
                />
            }
        >
            <div className={tileGridStyle}>
                {player.servers.map((entry) => (
                    <ServerPanel key={entry.server} {...entry} />
                ))}
            </div>
            <Section title="プレイ時間">
                <LoadedView result={player.playtime}>
                    {({ entries, to }) => (
                        <PlaytimeChart entries={entries} to={to} />
                    )}
                </LoadedView>
            </Section>
            <Tabs.Root defaultValue="claims" lazyMount>
                <Tabs.List className={tabListStyle}>
                    <Tabs.Trigger value="claims">土地</Tabs.Trigger>
                    <Tabs.Trigger value="shops">ショップ</Tabs.Trigger>
                    <Tabs.Trigger value="votes">投票</Tabs.Trigger>
                    <Tabs.Trigger value="quests">クエスト</Tabs.Trigger>
                </Tabs.List>
                <Tabs.Content value="claims" className={tabBodyStyle}>
                    <LoadedView result={player.claims}>
                        {(claims) => <ClaimsView {...claims} />}
                    </LoadedView>
                </Tabs.Content>
                <Tabs.Content value="shops" className={tabBodyStyle}>
                    <Await promise={player.shops} fallback={<Spinner />}>
                        {(shops) => (
                            <LoadedView result={shops}>
                                {(rows) => <ShopsTable rows={rows} />}
                            </LoadedView>
                        )}
                    </Await>
                </Tabs.Content>
                <Tabs.Content value="votes" className={tabBodyStyle}>
                    <LoadedView result={player.votes}>
                        {(votes) => (
                            <Stats
                                items={[
                                    ["累計", votes.allTimeTotal],
                                    ["今月", votes.monthlyTotal],
                                    ["ポイント", votes.points],
                                    ["連続日数", votes.dayVoteStreak],
                                    ["最長の連続日数", votes.bestDayVoteStreak],
                                ]}
                            />
                        )}
                    </LoadedView>
                    <LoadedView result={player.sites}>
                        {({ sites }) => (
                            <DataTable
                                rows={sites}
                                rowKey={(site) => site.siteName}
                                searchable={false}
                                columns={[
                                    {
                                        header: "サイト",
                                        value: (site) => site.siteName,
                                    },
                                    {
                                        header: "いま投票できるか",
                                        value: (site) =>
                                            site.canVote
                                                ? "できる"
                                                : "投票済み",
                                    },
                                    {
                                        header: "最後の投票",
                                        value: (site) => site.lastVoteTime,
                                        cell: (site) =>
                                            formatDateTime(site.lastVoteTime),
                                    },
                                ]}
                            />
                        )}
                    </LoadedView>
                </Tabs.Content>
                <Tabs.Content value="quests" className={tabBodyStyle}>
                    <LoadedView result={player.quests}>
                        {(quests) => <QuestsTable {...quests} />}
                    </LoadedView>
                </Tabs.Content>
            </Tabs.Root>
        </Page>
    );
}

type PlayerData = NonNullable<Awaited<ReturnType<typeof getPlayer>>>;

function ServerPanel({
    server,
    profile,
    balance,
}: PlayerData["servers"][number]) {
    return (
        <Panel>
            <h2 className={serverHeadStyle}>
                {SERVER_LABELS[server]}
                {profile.ok && profile.data?.online ? (
                    <Badge variant="solid" status="success">
                        オンライン
                    </Badge>
                ) : null}
            </h2>
            <LoadedView result={profile}>
                {(data) =>
                    data ? (
                        <dl className={factsStyle}>
                            <dt>プレイ時間</dt>
                            <dd>{formatMinutes(data.playtimeSeconds / 60)}</dd>
                            <dt>初回</dt>
                            <dd>{formatDateTime(data.firstPlayed)}</dd>
                            <dt>最後のログイン</dt>
                            <dd>{formatDateTime(data.lastLogin)}</dd>
                            <dt>最後にいた時刻</dt>
                            <dd>{formatDateTime(data.lastPlayed)}</dd>
                            {balance?.ok ? (
                                <>
                                    <dt>どんぐり</dt>
                                    <dd>
                                        {formatNumber(balance.data.balance)}
                                    </dd>
                                </>
                            ) : null}
                        </dl>
                    ) : (
                        <Note>入ったことがありません</Note>
                    )
                }
            </LoadedView>
            {balance && !balance.ok ? <Note>{balance.error}</Note> : null}
        </Panel>
    );
}

function ClaimsView({ claims, ...blocks }: Claims) {
    return (
        <>
            <Stats
                items={[
                    ["残りブロック", blocks.remainingClaimBlocks],
                    ["プレイで獲得", blocks.accruedClaimBlocks],
                    ["ボーナス", blocks.bonusClaimBlocks],
                    ["土地の数", claims.length],
                ]}
            />
            <DataTable
                rows={claims}
                rowKey={(claim) => claim.claimId}
                emptyMessage="土地を持っていません"
                columns={[
                    { header: "ID", value: (claim) => claim.claimId },
                    { header: "ワールド", value: (claim) => claim.world },
                    {
                        header: "範囲 (x, z)",
                        cell: ({ lesserCorner: a, greaterCorner: b }) =>
                            `${a.x}, ${a.z} 〜 ${b.x}, ${b.z}`,
                    },
                    {
                        header: "面積",
                        value: (claim) => claim.area,
                        cell: (claim) => formatNumber(claim.area),
                    },
                ]}
            />
        </>
    );
}

function ShopsTable({ rows }: { readonly rows: readonly Shop[] }) {
    return (
        <DataTable
            rows={rows}
            rowKey={(shop) => shop.shopId}
            emptyMessage="ショップを持っていません"
            columns={[
                {
                    header: "アイテム",
                    value: ({ item }) =>
                        [item.meta.displayName.text, item.type.name]
                            .filter(Boolean)
                            .join(" / "),
                },
                {
                    header: "種類",
                    value: (shop) => (shop.mode === "SELL" ? "販売" : "買取"),
                },
                {
                    header: "価格",
                    value: (shop) => shop.price,
                    cell: (shop) => formatNumber(shop.price),
                },
                { header: "1 回の個数", value: (shop) => shop.stackingAmount },
                {
                    header: "在庫・買取の残り",
                    value: (shop) =>
                        shop.unlimited
                            ? Number.POSITIVE_INFINITY
                            : shop.remaining,
                    cell: (shop) =>
                        shop.unlimited
                            ? "無制限"
                            : (shop.remaining?.toLocaleString("ja-JP") ??
                              "不明"),
                },
                {
                    header: "場所",
                    value: ({ location }) =>
                        `${location.world} ${formatPoint(location)}`,
                },
            ]}
        />
    );
}

function QuestsTable({ objectives, points, journal, tags }: Quests) {
    const rows = [
        ...Object.entries(objectives).map(([name, value]) => ({
            kind: "目標",
            name,
            value,
        })),
        ...Object.entries(points).map(([name, value]) => ({
            kind: "ポイント",
            name,
            value: formatNumber(value),
        })),
        ...journal.map(({ pointer, timestamp }) => ({
            kind: "日誌",
            name: pointer,
            value: formatDateTime(timestamp),
        })),
        ...tags.map((name) => ({ kind: "タグ", name, value: "" })),
    ];
    return (
        <DataTable
            rows={rows}
            rowKey={(row) => `${row.kind} ${row.name} ${row.value}`}
            emptyMessage="クエストの記録がありません"
            columns={[
                { header: "種類", value: (row) => row.kind },
                { header: "名前", value: (row) => row.name },
                { header: "内容", value: (row) => row.value },
            ]}
        />
    );
}
