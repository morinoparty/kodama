import { Link, type LinkProps } from "@tanstack/react-router";
import { ArrowUpRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { css, cx } from "styled-system/css";

export const tileGridStyle = css({
    display: "grid",
    gridTemplateColumns: {
        base: "1fr",
        sm: "repeat(2, 1fr)",
        lg: "repeat(3, 1fr)",
    },
    gap: "6",
});

const tileStyle = css({
    position: "relative",
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-end",
    gap: "2",
    minHeight: { base: "160px", md: "220px" },
    p: { base: "6", md: "8" },
    borderRadius: "56px",
    cornerShape: "superellipse(1.34)",
    bg: "leaf.100",
    color: "leaf.600",
    transition: "background-color 0.4s",
    _hover: { bg: "leaf.200" },
    _focusVisible: {
        outlineStyle: "solid",
        outlineWidth: "2px",
        outlineColor: "colorPalette.focus.ring",
        outlineOffset: "3px",
    },
});

const circleStyle = css({
    position: "absolute",
    top: { base: "5", md: "6" },
    right: { base: "5", md: "6" },
    display: "grid",
    placeItems: "center",
    width: "14",
    height: "14",
    borderRadius: "full",
    overflow: "hidden",
    bg: "leaf.50",
    "& svg": {
        gridArea: "1 / 1",
        width: "6",
        height: "6",
        transition: "translate 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
    },
    // ホバーで 1 本目の矢印が右上へ抜け、2 本目が左下から入る
    "& svg:last-child": { translate: "-200% 200%" },
    _groupHover: {
        "& svg:first-child": { translate: "200% -200%" },
        "& svg:last-child": { translate: "0 0" },
    },
});

const titleStyle = css({
    fontSize: { base: "2xl", md: "3xl" },
    fontWeight: "bold",
    lineHeight: "1.2",
});

const detailStyle = css({ textStyle: "sm", color: "leaf.700" });

export interface TileProps extends Pick<LinkProps, "to" | "params" | "search"> {
    readonly title: string;
    readonly children?: ReactNode;
    /** 並びの何番目か。登場のタイミングをずらす */
    readonly index?: number;
}

/** 大きな角丸のリンク。丸の中の矢印つき */
export function Tile({ title, children, index = 0, ...link }: TileProps) {
    return (
        <Link
            {...link}
            className={cx("group", "reveal", tileStyle)}
            style={{ "--i": index } as React.CSSProperties}
        >
            <span className={circleStyle} aria-hidden="true">
                <ArrowUpRightIcon />
                <ArrowUpRightIcon />
            </span>
            <span className={titleStyle}>{title}</span>
            {children ? <span className={detailStyle}>{children}</span> : null}
        </Link>
    );
}
