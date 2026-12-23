import { Badge, Button, Input } from "@morinoparty/chlorophyll-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { css } from "styled-system/css";
import { type Column, DataTable } from "@/components/data-table";
import { selectRows } from "@/components/data-table/select-rows";
import { Page, PillFilter } from "@/components/page";
import { PlayerLink } from "@/components/player-link";
import { callApi } from "@/lib/api";
import { formatNumber, formatPoint } from "@/lib/format";
import { lookupNames } from "@/lib/players";
import { staffMiddleware } from "@/lib/staff";
import {
    type ApiShop,
    formatRemaining,
    isSoldOut,
    MODE_LABELS,
    type Shop,
    toShop,
} from "./-shop";

interface ShopPage {
    readonly shops: readonly ApiShop[];
    readonly nextCursor?: string | null;
}

const getShops = createServerFn()
    .middleware([staffMiddleware])
    .handler(async () => {
        const shops: Shop[] = [];
        let cursor: string | null | undefined;
        do {
            // 1000 が上限。それより大きくしても 1000 件しか返らない
            const query = new URLSearchParams({ limit: "1000" });
            if (cursor) query.set("cursor", cursor);
            const page = await callApi<ShopPage>(
                "main",
                `/plugins/quickshop/shops?${query}`,
                "ショップ一覧の取得",
            );
            shops.push(...page.shops.map(toShop));
            cursor = page.nextCursor;
        } while (cursor);
        return {
            shops,
            names: await lookupNames(shops.map((shop) => shop.owner)),
        };
    });

const STALE_TIME = 5 * 60_000;

export const Route = createFileRoute("/_signed_in/shops/")({
    // 全件の取得に数秒かかる。HTML を待たせず、読み込み中の表示を先に出す
    ssr: false,
    staleTime: STALE_TIME,
    preloadStaleTime: STALE_TIME,
    loader: () => getShops(),
    component: ShopsPage,
});

const FILTERS = [
    { value: "all", label: "すべて" },
    { value: "SELL", label: MODE_LABELS.SELL },
    { value: "BUY", label: MODE_LABELS.BUY },
    { value: "soldOut", label: "在庫切れ" },
] as const;

const SORTS = [
    { value: "new", label: "新しい順" },
    { value: "cheap", label: "安い順" },
    { value: "expensive", label: "高い順" },
] as const;

const PAGE_SIZE = 100;

const barStyle = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: "8",
    rowGap: "4",
});

const searchStyle = css({ maxWidth: "sm", bg: "white" });

const countStyle = css({
    ml: "auto",
    textStyle: "sm",
    fontWeight: "bold",
    color: "fg.muted",
});

const listStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: "6",
    minWidth: "0",
});

// 長い名前やエンチャントで、表がむやみに横へ伸びないようにする
const itemCellStyle = css({
    width: "max-content",
    maxWidth: { base: "200px", md: "md" },
    whiteSpace: "normal",
});

const itemStyle = css({
    fontWeight: "bold",
    _hover: { textDecoration: "underline", textUnderlineOffset: "4px" },
});

const subStyle = css({ textStyle: "sm", color: "fg.muted" });

const moreStyle = css({ alignSelf: "center" });

function ShopsPage() {
    const { shops, names } = Route.useLoaderData();
    const [filter, setFilter] =
        useState<(typeof FILTERS)[number]["value"]>("all");
    const [sort, setSort] = useState<(typeof SORTS)[number]["value"]>("new");
    const [query, setQuery] = useState("");
    const [limit, setLimit] = useState(PAGE_SIZE);

    const found = selectRows(
        shops.filter(
            (shop) =>
                filter === "all" ||
                (filter === "soldOut" ? isSoldOut(shop) : shop.mode === filter),
        ),
        [
            { value: (shop) => shop.id },
            { value: (shop) => shop.price },
            {
                value: (shop) =>
                    [
                        shop.name,
                        shop.material,
                        shop.enchantments,
                        shop.owner ? names[shop.owner] : "サーバー",
                        shop.world,
                    ].join("\n"),
            },
        ],
        query,
        { index: sort === "new" ? 0 : 1, desc: sort !== "cheap" },
    );

    // 描画するのは先頭だけなので、表の側では並べ替えさせない (value を渡さない)
    const columns: readonly Column<Shop>[] = [
        {
            header: "アイテム",
            cell: (shop) => (
                <div className={itemCellStyle}>
                    <Link
                        to="/shops/$id"
                        params={{ id: String(shop.id) }}
                        className={itemStyle}
                    >
                        {shop.name || shop.material}
                    </Link>
                    {shop.name ? (
                        <div className={subStyle}>{shop.material}</div>
                    ) : null}
                    {shop.enchantments ? (
                        <div className={subStyle}>{shop.enchantments}</div>
                    ) : null}
                </div>
            ),
        },
        {
            header: "種類",
            cell: (shop) => (
                <Badge status={shop.mode === "SELL" ? "success" : "info"}>
                    {MODE_LABELS[shop.mode]}
                </Badge>
            ),
        },
        { header: "価格", cell: (shop) => formatNumber(shop.price) },
        { header: "個数", cell: (shop) => shop.amount },
        { header: "残り", cell: formatRemaining },
        {
            header: "店主",
            cell: (shop) =>
                shop.owner ? (
                    <PlayerLink uuid={shop.owner} name={names[shop.owner]} />
                ) : (
                    "サーバー"
                ),
        },
        {
            header: "場所",
            cell: (shop) => `${shop.world} ${formatPoint(shop)}`,
        },
    ];

    return (
        <Page
            label="SHOPS"
            title="ショップ"
            description="残りが「不明」のショップは、詳細を開くと分かります。"
        >
            <div className={listStyle}>
                <div className={barStyle}>
                    <PillFilter
                        label="種類"
                        options={FILTERS}
                        value={filter}
                        onChange={setFilter}
                    />
                    <PillFilter
                        label="並び順"
                        options={SORTS}
                        value={sort}
                        onChange={setSort}
                    />
                    <Input
                        type="search"
                        aria-label="ショップを検索"
                        placeholder="アイテム、店主、ワールド"
                        className={searchStyle}
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                    <span className={countStyle} role="status">
                        {formatNumber(found.length)} 件
                    </span>
                </div>
                <DataTable
                    rows={found.slice(0, limit)}
                    columns={columns}
                    rowKey={(shop) => shop.id}
                    searchable={false}
                    emptyMessage="条件に合うショップがありません"
                />
                {found.length > limit ? (
                    <Button
                        intent="secondary"
                        size="md"
                        className={moreStyle}
                        onClick={() => setLimit(limit + PAGE_SIZE)}
                    >
                        もっと見る (残り {formatNumber(found.length - limit)}{" "}
                        件)
                    </Button>
                ) : null}
            </div>
        </Page>
    );
}
