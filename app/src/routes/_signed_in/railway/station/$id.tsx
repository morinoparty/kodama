import { Badge } from "@morinoparty/chlorophyll-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ConfirmButton } from "@/components/confirm-button";
import { DataTable } from "@/components/data-table";
import { Page, Section } from "@/components/page";
import { LoadedView } from "@/components/panel";
import { formatPoint } from "@/lib/format";
import { settle } from "@/lib/loaded";
import { staffMiddleware } from "@/lib/staff";
import {
    fetchGroups,
    fetchRailwaysOf,
    fetchStation,
    fetchStations,
} from "../-api/fetch";
import { removeItem } from "../-api/write";
import { StationForm } from "../-components/forms";
import { Color, Facts, linkStyle, RailwayTable } from "../-components/parts";

const getStation = createServerFn()
    .middleware([staffMiddleware])
    .validator(z.string())
    .handler(async ({ data: id }) => {
        const [station, railways, stations, groups] = await Promise.all([
            fetchStation(id),
            settle(fetchRailwaysOf("stations", id)),
            settle(fetchStations()),
            settle(fetchGroups()),
        ]);
        return {
            station,
            railways,
            stations: stations.ok ? stations.data : [],
            groups: groups.ok ? groups.data : [],
        };
    });

export const Route = createFileRoute("/_signed_in/railway/station/$id")({
    loader: ({ params }) => getStation({ data: params.id }),
    component: StationPage,
});

function StationPage() {
    const { station, railways, stations, groups } = Route.useLoaderData();
    const navigate = Route.useNavigate();

    return (
        <Page
            label="STATION"
            title={station.name}
            back={{ to: "/railway/station", label: "駅一覧" }}
            actions={
                <>
                    <StationForm station={station} />
                    <ConfirmButton
                        label="削除"
                        title={`${station.name} を削除しますか`}
                        description="メインサーバーから駅を消します。元に戻せません。路線がつながっている駅は削除できません。"
                        success="駅を削除しました"
                        size="md"
                        danger
                        action={async () => {
                            await removeItem({
                                data: { resource: "stations", id: station.id },
                            });
                            await navigate({ to: "/railway/station" });
                        }}
                    />
                </>
            }
        >
            <Facts
                items={[
                    ["slug", station.slug],
                    ["色", <Color key="color" value={station.color} />],
                    ["ワールド", station.world],
                    ["座標", formatPoint(station.point)],
                    ["表示サイズ", station.overrideSize ?? "自動"],
                ]}
            />
            <Section title="グループと駅番号">
                <DataTable
                    rows={station.numberings}
                    rowKey={(row) => row.group}
                    searchable={false}
                    emptyMessage="どのグループにも入っていません"
                    columns={[
                        {
                            header: "グループ",
                            cell: (row) => (
                                <Link
                                    to="/railway/group/$id"
                                    params={{ id: row.group }}
                                    className={linkStyle}
                                >
                                    {row.groupName}
                                </Link>
                            ),
                        },
                        {
                            header: "駅番号",
                            cell: (row) =>
                                row.numbering ? (
                                    <Badge variant="subtle">
                                        {row.numbering}
                                    </Badge>
                                ) : (
                                    "なし"
                                ),
                        },
                    ]}
                />
            </Section>
            <Section title="路線">
                <LoadedView result={railways}>
                    {(rows) => (
                        <RailwayTable
                            railways={rows}
                            stations={stations}
                            groups={groups}
                        />
                    )}
                </LoadedView>
            </Section>
        </Page>
    );
}
