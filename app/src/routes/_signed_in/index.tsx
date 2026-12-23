import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { css } from "styled-system/css";
import { Page, Section } from "@/components/page";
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

const serverTitleStyle = css({
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    fontSize: "lg",
    fontWeight: "bold",
});

const countStyle = css({ fontFamily: "en", fontSize: "3xl", lineHeight: "1" });

function HomePage() {
    const servers = Route.useLoaderData();
    return (
        <Page label="HOME" title="ホーム">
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
                    <Tile title="プレイヤー" to="/players">
                        活動、所持金、土地、投票
                    </Tile>
                    <Tile title="チケット" to="/tickets">
                        問い合わせの確認と返信
                    </Tile>
                    <Tile title="鉄道" to="/railway">
                        グループ、路線、駅、経路
                    </Tile>
                    <Tile title="ショップ" to="/shops">
                        全ショップの在庫と価格
                    </Tile>
                    <Tile title="投票とスタンプ" to="/community">
                        投票サイトとスタンプの一覧
                    </Tile>
                </div>
            </Section>
        </Page>
    );
}
