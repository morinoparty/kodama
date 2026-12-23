import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { css } from "styled-system/css";
import { DataTable } from "@/components/data-table";
import { PillNav } from "@/components/page";
import { Panel } from "@/components/panel";
import { formatDateTime } from "@/lib/format";
import type { Group, Railway, Station } from "../-api/fetch";

export function RailwayNav() {
    return (
        <PillNav
            label="鉄道"
            items={[
                { label: "経路と概要", to: "/railway" },
                { label: "グループ", to: "/railway/group" },
                { label: "路線", to: "/railway/railway" },
                { label: "駅", to: "/railway/station" },
            ]}
        />
    );
}

export const linkStyle = css({
    fontWeight: "bold",
    _hover: { textDecoration: "underline", textUnderlineOffset: "4px" },
});

const colorStyle = css({
    display: "inline-flex",
    alignItems: "center",
    gap: "2",
    fontFamily: "mono",
    "& span": { width: "4", height: "4", borderRadius: "full" },
});

export function Color({ value }: { readonly value: string }) {
    return (
        <span className={colorStyle}>
            <span style={{ backgroundColor: value }} aria-hidden="true" />
            {value}
        </span>
    );
}

const factsStyle = css({
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
    gap: "6",
    "& dt": { textStyle: "sm", color: "fg.muted" },
    "& dd": { mt: "1", fontWeight: "bold", overflowWrap: "anywhere" },
    "& a": { textDecoration: "underline", textUnderlineOffset: "4px" },
});

/** 詳細ページの項目一覧 */
export function Facts({
    items,
}: {
    readonly items: readonly (readonly [string, ReactNode])[];
}) {
    return (
        <Panel>
            <dl className={factsStyle}>
                {items.map(([term, value]) => (
                    <div key={term}>
                        <dt>{term}</dt>
                        <dd>{value}</dd>
                    </div>
                ))}
            </dl>
        </Panel>
    );
}

export const LINE_TYPES = {
    UP_DOWN_LINE: "両方向",
    UP_LINE: "上り",
    DOWN_LINE: "下り",
} as const satisfies Record<Railway["lineType"], string>;

/** 秒を「1分30秒」にする */
export const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    if (minutes === 0) return `${rest}秒`;
    return rest === 0 ? `${minutes}分` : `${minutes}分${rest}秒`;
};

export const formatCheckedAt = (value: string | null | undefined) =>
    value ? formatDateTime(value) : "未点検";

/** UUID を名前にする。引けなければ slug、それも無ければ UUID を残して気づけるようにする */
export const nameOf = (
    items: readonly { readonly id: string; readonly name: string }[],
    id: string,
    slug: string | null | undefined,
) => items.find((item) => item.id === id)?.name ?? slug ?? id;

export const sectionOf = (railway: Railway, stations: readonly Station[]) =>
    `${nameOf(stations, railway.fromStation, railway.fromStationSlug)} → ${nameOf(stations, railway.toStation, railway.toStationSlug)}`;

export function RailwayTable({
    railways,
    stations,
    groups,
}: {
    readonly railways: readonly Railway[];
    readonly stations: readonly Station[];
    readonly groups: readonly Group[];
}) {
    return (
        <DataTable
            rows={railways}
            rowKey={(row) => row.id}
            emptyMessage="路線がありません"
            columns={[
                {
                    header: "区間",
                    value: (row) => sectionOf(row, stations),
                    cell: (row) => (
                        <Link
                            to="/railway/railway/$id"
                            params={{ id: row.id }}
                            className={linkStyle}
                        >
                            {sectionOf(row, stations)}
                        </Link>
                    ),
                },
                {
                    header: "グループ",
                    value: (row) =>
                        row.group
                            ? nameOf(groups, row.group, row.groupSlug)
                            : "なし",
                },
                { header: "向き", value: (row) => LINE_TYPES[row.lineType] },
                {
                    header: "所要時間",
                    value: (row) => row.timeRequired,
                    cell: (row) => formatDuration(row.timeRequired),
                },
                { header: "slug", value: (row) => row.slug },
                { header: "ワールド", value: (row) => row.world },
                {
                    header: "最終点検",
                    value: (row) => row.lastCheckedAt ?? "",
                    cell: (row) => formatCheckedAt(row.lastCheckedAt),
                },
            ]}
        />
    );
}
