import { Link, type LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { css } from "styled-system/css";

export const tileGridStyle = css({
    display: "grid",
    gridTemplateColumns: {
        base: "1fr",
        sm: "repeat(2, 1fr)",
        lg: "repeat(3, 1fr)",
    },
    gap: "4",
});

const tileStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: "1",
    p: "5",
    borderWidth: "1px",
    borderColor: "border",
    borderRadius: "xl",
    bg: "white",
    _hover: { borderColor: "leaf.400", bg: "leaf.50" },
    _focusVisible: {
        outlineStyle: "solid",
        outlineWidth: "2px",
        outlineColor: "colorPalette.focus.ring",
        outlineOffset: "2px",
    },
});

const titleStyle = css({
    fontSize: "lg",
    fontWeight: "bold",
    color: "leaf.700",
});

const detailStyle = css({ textStyle: "sm", color: "fg.muted" });

export interface TileProps extends Pick<LinkProps, "to" | "params" | "search"> {
    readonly title: string;
    readonly children?: ReactNode;
}

/** 面全体が押せるリンク */
export function Tile({ title, children, ...link }: TileProps) {
    return (
        <Link {...link} className={tileStyle}>
            <span className={titleStyle}>{title}</span>
            {children ? <span className={detailStyle}>{children}</span> : null}
        </Link>
    );
}
