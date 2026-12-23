import { Input, Table } from "@morinoparty/chlorophyll-react";
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { css } from "styled-system/css";
import { selectRows } from "./select-rows";

export interface Column<T> {
    readonly header: string;
    /** 並べ替えと検索に使う値。無い列は並べ替えできない */
    readonly value?: (row: T) => string | number | null | undefined;
    /** 表示。省略すると value をそのまま出す */
    readonly cell?: (row: T) => ReactNode;
}

const wrapStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: "4",
    minWidth: "0",
});

const barStyle = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "3",
});

const searchStyle = css({ maxWidth: "sm", bg: "white" });

const countStyle = css({
    ml: "auto",
    textStyle: "sm",
    fontWeight: "bold",
    color: "fg.muted",
});

const cellStyle = css({
    whiteSpace: "nowrap",
    // 狭い画面では先頭の列を折り返し、横に続きがあることを次の列で見せる
    _first: {
        whiteSpace: { base: "normal", md: "nowrap" },
        wordBreak: "keep-all",
        overflowWrap: "break-word",
        maxWidth: { base: "55vw", md: "none" },
    },
});

const sortStyle = css({
    display: "inline-flex",
    alignItems: "center",
    gap: "1.5",
    cursor: "pointer",
    font: "inherit",
    "& svg": { width: "3.5", height: "3.5" },
    _focusVisible: {
        outlineStyle: "solid",
        outlineWidth: "2px",
        outlineColor: "colorPalette.focus.ring",
        outlineOffset: "2px",
    },
});

export interface DataTableProps<T> {
    readonly rows: readonly T[];
    readonly columns: readonly Column<T>[];
    readonly rowKey: (row: T) => string | number;
    readonly emptyMessage?: string;
    /** 検索欄の左に置く絞り込み */
    readonly filters?: ReactNode;
    /** 行が少ない表では検索欄を消す */
    readonly searchable?: boolean;
    /** 開いたときに検索欄へ入れておく語 */
    readonly initialQuery?: string;
}

/** 検索と並べ替えのできる表 */
export function DataTable<T>({
    rows,
    columns,
    rowKey,
    emptyMessage = "データがありません",
    filters,
    searchable = true,
    initialQuery = "",
}: DataTableProps<T>) {
    const [query, setQuery] = useState(initialQuery);
    const [sort, setSort] = useState<{ index: number; desc: boolean }>();
    const visible = selectRows(rows, columns, query, sort);

    return (
        <div className={wrapStyle}>
            {searchable || filters ? (
                <div className={barStyle}>
                    {filters}
                    {searchable ? (
                        <Input
                            type="search"
                            aria-label="表の中を検索"
                            placeholder="検索"
                            className={searchStyle}
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    ) : null}
                    <span className={countStyle}>{visible.length} 件</span>
                </div>
            ) : null}
            <Table>
                <Table.Header>
                    <Table.Row>
                        {columns.map((column, index) => {
                            const active = sort?.index === index;
                            const Icon = !active
                                ? ChevronsUpDownIcon
                                : sort.desc
                                  ? ArrowDownIcon
                                  : ArrowUpIcon;
                            return (
                                <Table.Head
                                    key={column.header}
                                    aria-sort={
                                        !active
                                            ? undefined
                                            : sort.desc
                                              ? "descending"
                                              : "ascending"
                                    }
                                >
                                    {column.value ? (
                                        <button
                                            type="button"
                                            className={sortStyle}
                                            onClick={() =>
                                                setSort({
                                                    index,
                                                    desc: active && !sort.desc,
                                                })
                                            }
                                        >
                                            {column.header}
                                            <Icon aria-hidden="true" />
                                        </button>
                                    ) : (
                                        column.header
                                    )}
                                </Table.Head>
                            );
                        })}
                    </Table.Row>
                </Table.Header>
                <Table.Body>
                    {visible.length > 0 ? (
                        visible.map((row) => (
                            <Table.Row key={rowKey(row)}>
                                {columns.map((column) => (
                                    <Table.Cell
                                        key={column.header}
                                        className={cellStyle}
                                    >
                                        {column.cell
                                            ? column.cell(row)
                                            : (column.value?.(row) ?? "—")}
                                    </Table.Cell>
                                ))}
                            </Table.Row>
                        ))
                    ) : (
                        <Table.Empty colSpan={columns.length}>
                            {rows.length > 0
                                ? "条件に合う行がありません"
                                : emptyMessage}
                        </Table.Empty>
                    )}
                </Table.Body>
            </Table>
        </div>
    );
}
