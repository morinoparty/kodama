import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ConfirmButton } from "@/components/confirm-button";
import { Page } from "@/components/page";
import { formatPoint } from "@/lib/format";
import { staffMiddleware } from "@/lib/staff";
import { fetchGroups, fetchRailway, fetchStations } from "../-api/fetch";
import { removeItem } from "../-api/write";
import { RailwayForm } from "../-components/forms";
import {
    Facts,
    formatCheckedAt,
    formatDuration,
    LINE_TYPES,
    linkStyle,
    nameOf,
    sectionOf,
} from "../-components/parts";

// 編集フォームに駅とグループの一覧が要るので、どれかが欠けたらページごと失敗させる
const getRailway = createServerFn()
    .middleware([staffMiddleware])
    .validator(z.string())
    .handler(async ({ data: id }) => {
        const [railway, stations, groups] = await Promise.all([
            fetchRailway(id),
            fetchStations(),
            fetchGroups(),
        ]);
        return { railway, stations, groups };
    });

export const Route = createFileRoute("/_signed_in/railway/railway/$id")({
    loader: ({ params }) => getRailway({ data: params.id }),
    component: RailwayPage,
});

function RailwayPage() {
    const { railway, stations, groups } = Route.useLoaderData();
    const navigate = Route.useNavigate();
    const section = sectionOf(railway, stations);
    const stationLink = (id: string, slug: string | null | undefined) => (
        <Link
            key={id}
            to="/railway/station/$id"
            params={{ id }}
            className={linkStyle}
        >
            {nameOf(stations, id, slug)}
        </Link>
    );

    return (
        <Page
            label="RAILWAY"
            title={section}
            back={{ to: "/railway/railway", label: "路線一覧" }}
            actions={
                <>
                    <RailwayForm
                        railway={railway}
                        stations={stations}
                        groups={groups}
                    />
                    <ConfirmButton
                        label="削除"
                        title={`${section} を削除しますか`}
                        description={`メインサーバーから路線 ${railway.slug} を消します。元に戻せません。`}
                        success="路線を削除しました"
                        size="md"
                        danger
                        action={async () => {
                            await removeItem({
                                data: { resource: "railways", id: railway.id },
                            });
                            await navigate({ to: "/railway/railway" });
                        }}
                    />
                </>
            }
        >
            <Facts
                items={[
                    [
                        "出発駅",
                        stationLink(
                            railway.fromStation,
                            railway.fromStationSlug,
                        ),
                    ],
                    [
                        "到着駅",
                        stationLink(railway.toStation, railway.toStationSlug),
                    ],
                    [
                        "グループ",
                        railway.group ? (
                            <Link
                                key="group"
                                to="/railway/group/$id"
                                params={{ id: railway.group }}
                                className={linkStyle}
                            >
                                {nameOf(
                                    groups,
                                    railway.group,
                                    railway.groupSlug,
                                )}
                            </Link>
                        ) : (
                            "なし"
                        ),
                    ],
                    ["向き", LINE_TYPES[railway.lineType]],
                    ["所要時間", formatDuration(railway.timeRequired)],
                    ["最終点検", formatCheckedAt(railway.lastCheckedAt)],
                    ["slug", railway.slug],
                    ["ワールド", railway.world],
                    ["始点", formatPoint(railway.startPoint)],
                    ["終点", formatPoint(railway.endPoint)],
                    ["方角", railway.flags],
                ]}
            />
        </Page>
    );
}
