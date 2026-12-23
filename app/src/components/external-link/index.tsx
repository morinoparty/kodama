import type { ReactNode } from "react";
import { css } from "styled-system/css";

const linkStyle = css({
    textDecoration: "underline",
    textUnderlineOffset: "4px",
});

/** 別タブで開く外部サイトへのリンク。URL が分からなければ文字だけを出す */
export function ExternalLink({
    href,
    children,
}: {
    readonly href: string | null | undefined;
    readonly children: ReactNode;
}) {
    return href ? (
        <a href={href} target="_blank" rel="noreferrer" className={linkStyle}>
            {children}
        </a>
    ) : (
        children
    );
}
