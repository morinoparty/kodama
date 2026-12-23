import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { css } from "styled-system/css";
import heroSky from "@/assets/hero-sky.webp";
import { Section } from "@/components/page";
import { LoadedView, Note, Panel } from "@/components/panel";
import { PlayerLink } from "@/components/player-link";
import { Tile, tileGridStyle } from "@/components/tile";
import { callApi } from "@/lib/api";
import { settle } from "@/lib/loaded";
import { SERVER_LABELS, SERVERS } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";

interface OnlinePlayer {
    readonly id: string;
    readonly username: string;
}

const getOnlinePlayers = createServerFn()
    .middleware([staffMiddleware])
    .handler(() =>
        Promise.all(
            SERVERS.map(async (server) => ({
                server,
                players: await settle(
                    callApi<OnlinePlayer[]>(
                        server,
                        "/commons/server/players",
                        "オンラインのプレイヤーの取得",
                    ),
                ),
            })),
        ),
    );

export const Route = createFileRoute("/_signed_in/")({
    loader: () => getOnlinePlayers(),
    component: HomePage,
});

const heroStyle = css({
    position: "relative",
    display: "flex",
    alignItems: "flex-end",
    minHeight: { base: "260px", md: "400px" },
    mx: { base: "3", md: "6" },
    p: { base: "6", md: "12" },
    borderRadius: { base: "48px", md: "80px" },
    cornerShape: "superellipse(1.34)",
    overflow: "hidden",
    bg: "leaf.600",
    color: "leaf.50",
    "& img": {
        position: "absolute",
        inset: "0",
        width: "full",
        height: "full",
        objectFit: "cover",
        opacity: "0.5",
    },
    "& h1": {
        position: "relative",
        fontSize: { base: "4xl", md: "7xl" },
        fontWeight: "bold",
        lineHeight: "1.15",
    },
});

const bodyStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: "20",
    px: { base: "5", md: "10", xl: "72px" },
    pt: { base: "12", md: "72px" },
    pb: "24",
});

const serverTitleStyle = css({
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    fontSize: "2xl",
    fontWeight: "bold",
    color: "leaf.600",
});

const countStyle = css({ fontFamily: "en", fontSize: "5xl", lineHeight: "1" });

function HomePage() {
    const servers = Route.useLoaderData();
    return (
        <>
            <div className={heroStyle}>
                <img src={heroSky} alt="" />
                <title>Kodama - もりのパーティ サーバー管理</title>
                <h1>みんなの住む森を、支える。</h1>
            </div>
            <div className={bodyStyle}>
                <Section title="いまあそんでいる人">
                    <div className={tileGridStyle}>
                        {servers.map(({ server, players }) => (
                            <Panel key={server}>
                                <h3 className={serverTitleStyle}>
                                    {SERVER_LABELS[server]}
                                    {players.ok ? (
                                        <span className={countStyle}>
                                            {players.data.length}
                                        </span>
                                    ) : null}
                                </h3>
                                <LoadedView result={players}>
                                    {(online) =>
                                        online.length > 0 ? (
                                            online.map((player) => (
                                                <PlayerLink
                                                    key={player.id}
                                                    uuid={player.id}
                                                    name={player.username}
                                                />
                                            ))
                                        ) : (
                                            <Note>いまは誰もいません</Note>
                                        )
                                    }
                                </LoadedView>
                            </Panel>
                        ))}
                    </div>
                </Section>
                <Section title="できること">
                    <div className={tileGridStyle}>
                        <Tile title="プラグイン" to="/plugins">
                            更新、固定、診断、追加
                        </Tile>
                        <Tile title="プレイヤー" to="/players" index={1}>
                            活動、所持金、土地、投票
                        </Tile>
                        <Tile title="チケット" to="/tickets" index={2}>
                            問い合わせの確認と返信
                        </Tile>
                        <Tile title="鉄道" to="/railway" index={3}>
                            グループ、路線、駅、経路
                        </Tile>
                        <Tile title="ショップ" to="/shops" index={4}>
                            全ショップの在庫と価格
                        </Tile>
                        <Tile title="投票とスタンプ" to="/community" index={5}>
                            投票サイトとスタンプの一覧
                        </Tile>
                    </div>
                </Section>
            </div>
        </>
    );
}
