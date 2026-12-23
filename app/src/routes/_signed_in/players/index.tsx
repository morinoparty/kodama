import { Button, Field } from "@morinoparty/chlorophyll-react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { css } from "styled-system/css";
import { Page, Section } from "@/components/page";
import { LoadedView, Note } from "@/components/panel";
import { PlayerLink } from "@/components/player-link";
import { callApi } from "@/lib/api";
import { settle } from "@/lib/loaded";
import { SERVER_LABELS, SERVERS } from "@/lib/servers";
import { staffMiddleware } from "@/lib/staff";
import { PlayersNav } from "./-components/players-nav";

const getOnlinePlayers = createServerFn()
    .middleware([staffMiddleware])
    .handler(() =>
        Promise.all(
            SERVERS.map(async (server) => ({
                server,
                players: await settle(
                    callApi<{ id: string; username: string }[]>(
                        server,
                        "/commons/server/players",
                        "オンラインのプレイヤーの取得",
                    ),
                ),
            })),
        ),
    );

export const Route = createFileRoute("/_signed_in/players/")({
    loader: () => getOnlinePlayers(),
    component: PlayersPage,
});

const searchStyle = css({
    display: "flex",
    alignItems: "flex-end",
    gap: "3",
    maxWidth: "2xl",
    "& input": { bg: "white" },
});

const onlineStyle = css({
    display: "flex",
    flexWrap: "wrap",
    columnGap: "8",
    rowGap: "4",
});

function PlayersPage() {
    const servers = Route.useLoaderData();
    const navigate = useNavigate();
    return (
        <Page label="PLAYERS" title="プレイヤー" actions={<PlayersNav />}>
            <search>
                <form
                    className={searchStyle}
                    onSubmit={(event) => {
                        event.preventDefault();
                        const player = String(
                            new FormData(event.currentTarget).get("player"),
                        ).trim();
                        if (player) {
                            navigate({
                                to: "/players/$player",
                                params: { player },
                            });
                        }
                    }}
                >
                    <Field required>
                        <Field.Label>名前か UUID</Field.Label>
                        <Field.Input
                            name="player"
                            autoComplete="off"
                            autoCapitalize="none"
                            spellCheck={false}
                        />
                    </Field>
                    <Button type="submit" size="md">
                        開く
                    </Button>
                </form>
            </search>
            {servers.map(({ server, players }) => (
                <Section
                    key={server}
                    title={`${SERVER_LABELS[server]}${players.ok ? ` ${players.data.length}人` : ""}`}
                >
                    <LoadedView result={players}>
                        {(online) =>
                            online.length > 0 ? (
                                <div className={onlineStyle}>
                                    {online.map((player) => (
                                        <PlayerLink
                                            key={player.id}
                                            uuid={player.id}
                                            name={player.username}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <Note>いまは誰もいません</Note>
                            )
                        }
                    </LoadedView>
                </Section>
            ))}
        </Page>
    );
}
