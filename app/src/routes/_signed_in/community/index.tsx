import { Button, Input } from "@morinoparty/chlorophyll-react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { ImageIcon } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { css } from "styled-system/css";
import { DataTable } from "@/components/data-table";
import { Page, Section } from "@/components/page";
import { LoadedView, Note } from "@/components/panel";
import { callApi } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { settle } from "@/lib/loaded";
import { staffMiddleware } from "@/lib/staff";
import { parseVoteUrl } from "./-functions/vote-url";

interface VoteSite {
    readonly name: string;
    readonly url: string;
    readonly enabled: boolean;
}

interface Stamp {
    readonly shortCode: string;
    /** 画像のスタンプには無い */
    readonly emoji?: string | null;
    readonly nameJa?: string | null;
}

const getSites = async () => {
    const { sites } = await callApi<{ sites: VoteSite[] }>(
        "main",
        "/plugins/voting/sites",
        "投票サイトの取得",
    );
    return sites.map((site) => ({ ...site, url: parseVoteUrl(site.url) }));
};

// スタンプの顔ぶれは全サーバーで同じ。絵文字の名前が入っているのは main だけ
const getStamps = async () => {
    const { stamps } = await callApi<{
        stamps: (Stamp & { sortOrder?: number | null })[];
    }>("main", "/plugins/minestamp/stamps/all", "スタンプの取得");
    return (
        stamps
            .sort((a, b) => (a.sortOrder ?? -1) - (b.sortOrder ?? -1))
            // 英語名は shortCode と同じ綴りなので送らない
            .map(
                ({ shortCode, emoji, nameJa }): Stamp => ({
                    shortCode,
                    emoji,
                    nameJa,
                }),
            )
    );
};

const getCommunity = createServerFn()
    .middleware([staffMiddleware])
    .handler(async () => {
        const [sites, stamps] = await Promise.all([
            settle(getSites()),
            settle(getStamps()),
        ]);
        return { sites, stamps };
    });

export const Route = createFileRoute("/_signed_in/community/")({
    loader: () => getCommunity(),
    component: CommunityPage,
});

const linkStyle = css({
    fontWeight: "bold",
    textDecoration: "underline",
    textUnderlineOffset: "4px",
});

function CommunityPage() {
    const { sites, stamps } = Route.useLoaderData();
    return (
        <Page label="COMMUNITY" title="投票とスタンプ">
            <Section title="投票サイト">
                <LoadedView result={sites}>
                    {(rows) => (
                        <DataTable
                            rows={rows}
                            rowKey={(site) => site.name}
                            searchable={false}
                            emptyMessage="投票サイトはありません"
                            columns={[
                                { header: "名前", value: (site) => site.name },
                                {
                                    header: "URL",
                                    cell: ({ url }) =>
                                        url ? (
                                            <a
                                                href={url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className={linkStyle}
                                            >
                                                {url}
                                            </a>
                                        ) : (
                                            "未設定"
                                        ),
                                },
                                {
                                    header: "状態",
                                    value: (site) =>
                                        site.enabled ? "有効" : "無効",
                                },
                            ]}
                        />
                    )}
                </LoadedView>
            </Section>
            <Section title="スタンプ">
                <LoadedView result={stamps}>
                    {(list) => <StampGrid stamps={list} />}
                </LoadedView>
            </Section>
        </Page>
    );
}

const PAGE_SIZE = 120;

const barStyle = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "3",
});

const searchStyle = css({ maxWidth: "sm", bg: "white" });

const countStyle = css({
    textStyle: "sm",
    fontWeight: "bold",
    color: "fg.muted",
});

const gridStyle = css({
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(144px, 1fr))",
    gap: "3",
});

const stampStyle = css({
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "1",
    minWidth: "0",
    p: "4",
    borderWidth: "1px",
    borderColor: "border",
    borderRadius: "lg",
    bg: "white",
    textAlign: "center",
    overflowWrap: "anywhere",
});

const emojiStyle = css({
    display: "grid",
    placeItems: "center",
    height: "14",
    // 白黒の絵文字を持つフォントに負けないよう、カラーのものを先に選ぶ
    fontFamily:
        "'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif",
    fontSize: "4xl",
    lineHeight: "1",
    color: "leaf.700",
});

const nameStyle = css({ textStyle: "sm", fontWeight: "bold" });

const codeStyle = css({ textStyle: "xs", color: "fg.muted" });

const moreStyle = css({ alignSelf: "center" });

/** 「red heart」でも「:red-heart:」でも見つかるように、区切りの違いを消す */
const normalize = (text: string) => text.toLowerCase().replace(/[\s:_-]/g, "");

function StampGrid({ stamps }: { readonly stamps: readonly Stamp[] }) {
    const [query, setQuery] = useState("");
    const [limit, setLimit] = useState(PAGE_SIZE);
    const words = normalize(useDeferredValue(query));
    const found = stamps.filter(({ shortCode, nameJa }) =>
        normalize(`${shortCode} ${nameJa ?? ""}`).includes(words),
    );
    return (
        <>
            <div className={barStyle}>
                <Input
                    type="search"
                    aria-label="スタンプを検索"
                    placeholder="名前かコードで検索"
                    className={searchStyle}
                    value={query}
                    onChange={(event) => {
                        setQuery(event.target.value);
                        setLimit(PAGE_SIZE);
                    }}
                />
                <span className={countStyle}>
                    {formatNumber(found.length)} 件
                </span>
            </div>
            {found.length > 0 ? (
                <ul className={gridStyle}>
                    {found.slice(0, limit).map((stamp) => (
                        <li key={stamp.shortCode} className={stampStyle}>
                            <span className={emojiStyle} aria-hidden="true">
                                {stamp.emoji ?? <ImageIcon />}
                            </span>
                            {stamp.nameJa ? (
                                <span className={nameStyle}>
                                    {stamp.nameJa}
                                </span>
                            ) : null}
                            <span className={codeStyle}>{stamp.shortCode}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <Note>条件に合うスタンプがありません</Note>
            )}
            {found.length > limit ? (
                <Button
                    intent="secondary"
                    size="md"
                    className={moreStyle}
                    onClick={() => setLimit(limit + PAGE_SIZE)}
                >
                    もっと見る
                </Button>
            ) : null}
        </>
    );
}
