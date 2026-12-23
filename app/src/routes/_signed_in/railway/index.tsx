import { Button, Stat, Timeline } from "@morinoparty/chlorophyll-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { FootprintsIcon, TrainFrontIcon } from "lucide-react";
import { css } from "styled-system/css";
import { z } from "zod";
import { Page, Section } from "@/components/page";
import { LoadedView, Note, Panel } from "@/components/panel";
import { Tile, tileGridStyle } from "@/components/tile";
import { callApi } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { settle } from "@/lib/loaded";
import { staffMiddleware } from "@/lib/staff";
import { BASE, fetchStations } from "./-api/fetch";
import { readText, StationField } from "./-components/fields";
import { formatDuration, linkStyle } from "./-components/parts";

interface RouteResult {
    readonly fromName: string;
    readonly toName: string;
    readonly totalTime: number;
    readonly legs: readonly {
        readonly mode: string;
        readonly from?: string | null;
        readonly fromName?: string | null;
        readonly to: string;
        readonly toName: string;
        readonly railway?: string | null;
        readonly line?: string | null;
        readonly timeRequired: number;
    }[];
}

const searchSchema = z.object({
    from: z.string().optional().catch(undefined),
    to: z.string().optional().catch(undefined),
});

const getOverview = createServerFn()
    .middleware([staffMiddleware])
    .validator(searchSchema)
    .handler(async ({ data: { from, to } }) => {
        const [stats, stations, route] = await Promise.all([
            settle(
                callApi<{ groups: number; railways: number; stations: number }>(
                    "main",
                    `${BASE}/stats`,
                    "鉄道の件数の取得",
                ),
            ),
            settle(fetchStations()),
            from && to && from !== to
                ? settle(
                      callApi<RouteResult>(
                          "main",
                          `${BASE}/route?${new URLSearchParams({ from, to })}`,
                          "経路の検索",
                      ),
                  )
                : null,
        ]);
        return { stats, stations, route };
    });

export const Route = createFileRoute("/_signed_in/railway/")({
    validateSearch: searchSchema,
    loaderDeps: ({ search }) => search,
    loader: ({ deps }) => getOverview({ data: deps }),
    component: RailwayPage,
});

const formStyle = css({
    display: "grid",
    gridTemplateColumns: { base: "1fr", md: "1fr 1fr auto" },
    alignItems: "end",
    gap: "4",
});

function RailwayPage() {
    const { stats, stations, route } = Route.useLoaderData();
    const { from, to } = Route.useSearch();
    const navigate = Route.useNavigate();

    return (
        <Page label="RAILWAY" title="鉄道">
            <LoadedView result={stats}>
                {(counts) => (
                    <Stat.Group size="lg">
                        {(
                            [
                                ["グループ", counts.groups],
                                ["路線", counts.railways],
                                ["駅", counts.stations],
                            ] as const
                        ).map(([label, value]) => (
                            <Stat.Root key={label}>
                                <Stat.Label>{label}</Stat.Label>
                                <Stat.Value>{formatNumber(value)}</Stat.Value>
                            </Stat.Root>
                        ))}
                    </Stat.Group>
                )}
            </LoadedView>
            <div className={tileGridStyle}>
                <Tile title="グループ" to="/railway/group">
                    駅の並びと駅番号
                </Tile>
                <Tile title="路線" to="/railway/railway" index={1}>
                    区間、所要時間、点検
                </Tile>
                <Tile title="駅" to="/railway/station" index={2}>
                    名前、座標、色
                </Tile>
            </div>
            <Section title="経路を調べる">
                <LoadedView result={stations}>
                    {(options) => (
                        <Panel>
                            <form
                                className={formStyle}
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    const form = new FormData(
                                        event.currentTarget,
                                    );
                                    navigate({
                                        search: {
                                            from:
                                                readText(form, "from") ??
                                                undefined,
                                            to:
                                                readText(form, "to") ??
                                                undefined,
                                        },
                                        resetScroll: false,
                                    });
                                }}
                            >
                                <StationField
                                    key={`from-${from}`}
                                    label="出発駅"
                                    name="from"
                                    stations={options}
                                    defaultValue={from}
                                    required
                                />
                                <StationField
                                    key={`to-${to}`}
                                    label="到着駅"
                                    name="to"
                                    stations={options}
                                    defaultValue={to}
                                    required
                                />
                                <Button type="submit" size="md">
                                    調べる
                                </Button>
                            </form>
                        </Panel>
                    )}
                </LoadedView>
                {from && from === to ? (
                    <Note>出発駅と到着駅には別の駅を選んでください</Note>
                ) : null}
                {route ? (
                    <LoadedView result={route}>
                        {(result) => <RouteView route={result} />}
                    </LoadedView>
                ) : null}
            </Section>
        </Page>
    );
}

const totalStyle = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: "3",
    fontSize: { base: "xl", md: "2xl" },
    fontWeight: "bold",
    color: "leaf.600",
});

function RouteView({ route }: { readonly route: RouteResult }) {
    return (
        <Panel>
            <h3 className={totalStyle}>
                <span>
                    {route.fromName} → {route.toName}
                </span>
                <span>{formatDuration(route.totalTime)}</span>
            </h3>
            <Timeline>
                {route.legs.map((leg) => (
                    <Timeline.Item key={`${leg.from}-${leg.to}`}>
                        <Timeline.Indicator>
                            {leg.mode === "RAIL" ? (
                                <TrainFrontIcon />
                            ) : (
                                <FootprintsIcon />
                            )}
                        </Timeline.Indicator>
                        <Timeline.Connector />
                        <Timeline.Content>
                            <Timeline.Title>
                                {leg.fromName ?? route.fromName} → {leg.toName}
                            </Timeline.Title>
                            <Timeline.Description>
                                {leg.railway ? (
                                    <Link
                                        to="/railway/railway/$id"
                                        params={{ id: leg.railway }}
                                        className={linkStyle}
                                    >
                                        {leg.line ?? "グループなし"}
                                    </Link>
                                ) : (
                                    "徒歩"
                                )}
                            </Timeline.Description>
                            <Timeline.Meta>
                                {formatDuration(leg.timeRequired)}
                            </Timeline.Meta>
                        </Timeline.Content>
                    </Timeline.Item>
                ))}
            </Timeline>
        </Panel>
    );
}
