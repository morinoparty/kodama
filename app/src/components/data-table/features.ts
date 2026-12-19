import {
    type ColumnDef,
    columnFilteringFeature,
    createColumnHelper,
    createFilteredRowModel,
    createSortedRowModel,
    type RowData,
    rowSortingFeature,
    sortFn_alphanumeric,
    sortFn_datetime,
    sortFn_text,
    tableFeatures,
} from "@tanstack/react-table";

/**
 * `DataTable` が使う TanStack Table の機能。
 * ここに載せていない機能 (ページ送りや行選択など) はバンドルに入らない
 */
export const dataTableFeatures = tableFeatures({
    columnFilteringFeature,
    filteredRowModel: createFilteredRowModel(),
    rowSortingFeature,
    sortedRowModel: createSortedRowModel(),
    // 列の値の型に合わせた既定の並べ替えは、ここに登録した関数から名前で選ばれる。
    // 登録が無いと単純な大小比較に落ちるため、自動で選ばれうる 3 つを揃えておく
    sortFns: {
        alphanumeric: sortFn_alphanumeric,
        datetime: sortFn_datetime,
        text: sortFn_text,
    },
});

export type DataTableFeatures = typeof dataTableFeatures;

/**
 * `DataTable` に渡す列定義の配列。
 * 列ごとに値の型が違うため、値の型はライブラリの列ヘルパーと同じく any にする
 */
export type DataTableColumns<TData extends RowData> = readonly ColumnDef<
    DataTableFeatures,
    TData,
    // biome-ignore lint/suspicious/noExplicitAny: 列ごとに異なる値の型を 1 つの配列で受けるため
    any
>[];

/** `DataTable` 用の列定義を組み立てるヘルパーを作る */
export const createDataTableColumnHelper = <TData extends RowData>() =>
    createColumnHelper<DataTableFeatures, TData>();
