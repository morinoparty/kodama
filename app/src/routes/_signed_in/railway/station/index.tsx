import { Badge } from "@morinoparty/chlorophyll-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { css } from "styled-system/css";
import { DataTable } from "@/components/data-table";
import { Page } from "@/components/page";
import { formatPoint } from "@/lib/format";
import { staffMiddleware } from "@/lib/staff";
import { fetchStations } from "../-api/fetch";
import { StationForm } from "../-components/forms";
import { Color, linkStyle, RailwayNav } from "../-components/parts";

const getStations = createServerFn()
    .middleware([staffMiddleware])
    .handler(() => fetchStations());

export const Route = createFileRoute("/_signed_in/railway/station/")({
    loader: () => getStations(),
    component: StationsPage,
});

const badgesStyle = css({ display: "flex", gap: "1" });

function StationsPage() {
    return (
        <Page label="STATIONS" title="駅" actions={<StationForm />}>
            <RailwayNav />
            <DataTable
                rows={Route.useLoaderData()}
                rowKey={(row) => row.id}
                emptyMessage="駅がありません"
                columns={[
                    {
                        header: "名前",
                        value: (row) => row.name,
                        cell: (row) => (
                            <Link
                                to="/railway/station/$id"
                                params={{ id: row.id }}
                                className={linkStyle}
                            >
                                {row.name}
                            </Link>
                        ),
                    },
                    { header: "slug", value: (row) => row.slug },
                    {
                        header: "駅番号",
                        value: (row) =>
                            row.numberings
                                .map((entry) => entry.numbering ?? "")
                                .join(" "),
                        cell: (row) => (
                            <span className={badgesStyle}>
                                {row.numberings.map((entry) =>
                                    entry.numbering ? (
                                        <Badge
                                            key={entry.group}
                                            variant="subtle"
                                        >
                                            {entry.numbering}
                                        </Badge>
                                    ) : null,
                                )}
                            </span>
                        ),
                    },
                    {
                        header: "グループ",
                        value: (row) =>
                            row.numberings
                                .map((entry) => entry.groupName)
                                .join("、") || "なし",
                    },
                    {
                        header: "色",
                        cell: (row) => <Color value={row.color} />,
                    },
                    { header: "ワールド", value: (row) => row.world },
                    { header: "座標", cell: (row) => formatPoint(row.point) },
                    {
                        header: "表示サイズ",
                        value: (row) => row.overrideSize ?? "自動",
                    },
                ]}
            />
        </Page>
    );
}
