import { PlayerAvatar } from "@morinoparty/chlorophyll-react";
import { Link } from "@tanstack/react-router";
import { css } from "styled-system/css";

const linkStyle = css({
    display: "inline-flex",
    alignItems: "center",
    gap: "2",
    fontWeight: "bold",
    _hover: { textDecoration: "underline", textUnderlineOffset: "4px" },
});

/** 顔アイコンと名前のリンク。名前が分からなければ UUID の先頭を出す */
export function PlayerLink({
    uuid,
    name,
}: {
    readonly uuid: string;
    readonly name?: string;
}) {
    const label = name ?? uuid.slice(0, 8);
    return (
        <Link
            to="/players/$player"
            params={{ player: uuid }}
            className={linkStyle}
        >
            <PlayerAvatar
                playerId={uuid}
                playerName={label}
                size="sm"
                decorative
            />
            {label}
        </Link>
    );
}
