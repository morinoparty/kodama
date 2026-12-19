import { Badge } from "@morinoparty/chlorophyll-react";
import { useRouter } from "@tanstack/react-router";
import { useMemo } from "react";
import { css } from "styled-system/css";
import { DataTable, type DataTableFilter } from "@/components/data-table";
import { createDataTableColumnHelper } from "@/components/data-table/features";
import { CodeChip } from "../../../-components/code-chip";
import { ColorSwatch } from "../../../-components/color-swatch";
import { EditableCell } from "../../../-components/editable-cell";
import { formatPoint } from "../../../-functions/format-point";
import type { RailwayGroup, StationItem } from "../../../-types";
import {
    updateStationGroups,
    updateStationName,
    updateStationSlug,
} from "../../-api/get-stations";
import { StationGroupsCell } from "../station-groups-cell";

// 駅名は一覧の主役なので少し強く見せる。Editable の preview / input は
// 書体を継承するので、外側に指定すれば表示と編集で見え方が揃う
const nameStyle = css({ fontWeight: "medium", color: "fg" });

const mutedTextStyle = css({ textStyle: "xs", color: "fg.subtle" });

const worldStyle = css({ textStyle: "xs", color: "fg.muted" });

const numberingListStyle = css({
    display: "inline-flex",
    flexWrap: "wrap",
    gap: "1",
});

// 上に並べる絞り込み。選択肢は表示中のデータから自動で作られる
const FILTERS: readonly DataTableFilter[] = [
    { columnId: "world", label: "ワールド" },
];

const columnHelper = createDataTableColumnHelper<StationItem>();

export interface StationsTableProps {
    readonly data: StationItem[];
    /** 所属グループを選び直すための選択肢 */
    readonly groups: RailwayGroup[];
}

/**
 * AdvanceRailway の駅一覧テーブル。
 * 駅名・slug と所属グループは表の中でそのまま書き換えられる。
 */
export function StationsTable({ data, groups }: StationsTableProps) {
    const router = useRouter();

    const columns = useMemo(
        () => [
            columnHelper.accessor("name", {
                header: "駅名",
                cell: (info) => (
                    <span className={nameStyle}>
                        <EditableCell
                            value={info.getValue()}
                            label="駅名"
                            onSave={async (name) => {
                                await updateStationName({
                                    data: { id: info.row.original.id, name },
                                });
                                await router.invalidate();
                            }}
                        />
                    </span>
                ),
            }),
            columnHelper.accessor("slug", {
                header: "slug",
                cell: (info) => (
                    <EditableCell
                        value={info.getValue()}
                        label="駅の slug"
                        mono
                        onSave={async (slug) => {
                            // 更新は必ず UUID 宛てに送る。slug 自体が変わるため
                            await updateStationSlug({
                                data: { id: info.row.original.id, slug },
                            });
                            await router.invalidate();
                        }}
                    />
                ),
            }),
            // 所属グループを選び直す列。ナンバリングはこの並びから決まるので、
            // 番号そのものは次の列に読み取り専用で出している
            columnHelper.display({
                id: "groups",
                header: "グループ",
                cell: (info) => (
                    <StationGroupsCell
                        value={info.row.original.numberings.map(
                            (numbering) => numbering.group,
                        )}
                        groups={groups}
                        onSave={async (groupIds) => {
                            await updateStationGroups({
                                data: {
                                    stationId: info.row.original.id,
                                    groupIds,
                                },
                            });
                            // グループごとに 1 回ずつ書くので、途中で失敗すると
                            // 一部だけ反映された状態になる。成否によらず読み直す
                            await router.invalidate();
                        }}
                    />
                ),
            }),
            // 1 つの駅が複数グループに属しうるので、採番はグループごとに並べる。
            // 並べ替えの基準には採番済みの件数を使う
            columnHelper.accessor(
                (row) =>
                    row.numberings.filter((entry) => entry.numbering).length,
                {
                    id: "numberings",
                    header: "ナンバリング",
                    cell: (info) => {
                        const numberings = info.row.original.numberings.filter(
                            (entry) => entry.numbering,
                        );
                        if (numberings.length === 0) {
                            return <span className={mutedTextStyle}>なし</span>;
                        }
                        return (
                            <span className={numberingListStyle}>
                                {numberings.map((entry) => (
                                    <Badge
                                        key={entry.group}
                                        variant="subtle"
                                        size="sm"
                                        title={entry.groupName}
                                    >
                                        {entry.numbering}
                                    </Badge>
                                ))}
                            </span>
                        );
                    },
                },
            ),
            columnHelper.accessor("color", {
                header: "カラー",
                cell: (info) => <ColorSwatch color={info.getValue()} />,
            }),
            columnHelper.accessor("world", {
                header: "ワールド",
                cell: (info) => (
                    <span className={worldStyle}>{info.getValue()}</span>
                ),
            }),
            // 座標は大小を比べても意味がないので並べ替えの対象から外す
            columnHelper.accessor("point", {
                header: "座標",
                enableSorting: false,
                cell: (info) => (
                    <CodeChip>{formatPoint(info.getValue())}</CodeChip>
                ),
            }),
            columnHelper.accessor("overrideSize", {
                header: "表示サイズ",
                cell: (info) => {
                    const size = info.getValue();
                    return size == null ? (
                        <span className={mutedTextStyle}>自動</span>
                    ) : (
                        size
                    );
                },
            }),
        ],
        [groups, router],
    );

    return (
        <DataTable
            data={data}
            columns={columns}
            filters={FILTERS}
            emptyMessage="駅が登録されていません"
        />
    );
}
