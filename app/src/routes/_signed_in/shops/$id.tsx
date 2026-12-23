import { Badge, Stat } from "@morinoparty/chlorophyll-react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import type { ReactNode } from "react";
import { css } from "styled-system/css";
import { z } from "zod";
import { Page } from "@/components/page";
import { Panel } from "@/components/panel";
import { PlayerLink } from "@/components/player-link";
import { ApiError, callApi } from "@/lib/api";
import { formatNumber, formatPoint } from "@/lib/format";
import { lookupNames } from "@/lib/players";
import { segment } from "@/lib/segment";
import { staffMiddleware } from "@/lib/staff";
import {
    type ApiShop,
    formatRemaining,
    MODE_LABELS,
    toLore,
    toShop,
} from "./-shop";

const getShop = createServerFn()
    .middleware([staffMiddleware])
    .validator(z.string())
    .handler(async ({ data: id }) => {
        const shop = await callApi<ApiShop>(
            "main",
            `/plugins/quickshop/shops/${segment(id)}`,
            "ショップの取得",
        ).catch((error) => {
            throw error instanceof ApiError && error.status === 404
                ? notFound()
                : error;
        });
        const names = await lookupNames([shop.owner]);
        return {
            shop: toShop(shop),
            lore: toLore(shop),
            ownerName: shop.owner ? names[shop.owner] : undefined,
        };
    });

export const Route = createFileRoute("/_signed_in/shops/$id")({
    loader: ({ params }) => getShop({ data: params.id }),
    component: ShopPage,
});

const detailsStyle = css({
    display: "grid",
    gridTemplateColumns: { base: "1fr", sm: "max-content 1fr" },
    columnGap: "10",
    rowGap: { base: "1", sm: "4" },
    "& dt": { fontWeight: "bold", color: "leaf.700" },
    "& dd": { mb: { base: "4", sm: "0" }, whiteSpace: "pre-line" },
});

function Detail({
    label,
    children,
}: {
    readonly label: string;
    readonly children: ReactNode;
}) {
    return children ? (
        <>
            <dt>{label}</dt>
            <dd>{children}</dd>
        </>
    ) : null;
}

function ShopPage() {
    const { shop, lore, ownerName } = Route.useLoaderData();

    return (
        <Page
            label={`SHOP ${shop.id}`}
            title={shop.name || shop.material}
            back={{ to: "/shops", label: "ショップ" }}
            actions={
                <Badge status={shop.mode === "SELL" ? "success" : "info"}>
                    {MODE_LABELS[shop.mode]}
                </Badge>
            }
        >
            <Stat.Group>
                <Stat>
                    <Stat.Label>価格</Stat.Label>
                    <Stat.Value>{formatNumber(shop.price)}</Stat.Value>
                </Stat>
                <Stat>
                    <Stat.Label>1 回の個数</Stat.Label>
                    <Stat.Value>{shop.amount}</Stat.Value>
                </Stat>
                <Stat>
                    <Stat.Label>残り</Stat.Label>
                    <Stat.Value>{formatRemaining(shop)}</Stat.Value>
                </Stat>
            </Stat.Group>
            <Panel>
                <dl className={detailsStyle}>
                    <Detail label="アイテム">{shop.material}</Detail>
                    <Detail label="エンチャント">{shop.enchantments}</Detail>
                    <Detail label="説明文">{lore}</Detail>
                    <Detail label="店主">
                        {shop.owner ? (
                            <PlayerLink uuid={shop.owner} name={ownerName} />
                        ) : (
                            "サーバー"
                        )}
                    </Detail>
                    <Detail label="場所">
                        {shop.world} {formatPoint(shop)}
                    </Detail>
                </dl>
            </Panel>
        </Page>
    );
}
