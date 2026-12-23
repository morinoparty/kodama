import type { ComponentProps } from "react";
import { css } from "styled-system/css";

const linkStyle = css({
    textDecoration: "underline",
    textUnderlineOffset: "4px",
});

/** 別タブで開く外部サイトへのリンク。URL が分からなければ文字だけを出す */
export function ExternalLink({
    href,
    children,
    ...props
}: Omit<ComponentProps<"a">, "href" | "className"> & {
    readonly href: string | null | undefined;
}) {
    return href ? (
        <a
            {...props}
            href={href}
            target="_blank"
            rel="noreferrer"
            className={linkStyle}
        >
            {children}
        </a>
    ) : (
        children
    );
}
