import { MinecraftProvider } from "@morinoparty/chlorophyll-react";
import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { css } from "styled-system/css";
import logoMark from "@/assets/logo-mark.svg";
import { AppToaster } from "@/components/toaster";
import appCss from "@/style/app.css?url";

// 欧文は Satoshi、和文は源柔ゴシック。Storybook の preview-head.html にも同じものを書く
const SATOSHI = "https://api.fontshare.com/v2/css?f[]=satoshi@1&display=swap";
const FONT_BASE = "https://shogo82148.github.io/genjyuugothic-subsets";

const minecraftConfig = {
    avatarUrl: (id: string) =>
        `https://mc-api.morinoparty.workers.dev/v1/players/${id}/avatar?size=128`,
};

// Chlorophyll のレシピは colorPalette を参照する。
// Portal の描画先にも行き渡るよう body に当てる
const bodyStyle = css({
    colorPalette: "mori",
    minHeight: "100dvh",
    bg: "colorPalette.bg",
    color: "fg",
    overflowWrap: "anywhere",
});

export const Route = createRootRoute({
    head: () => ({
        meta: [
            { charSet: "utf-8" },
            {
                name: "viewport",
                content: "width=device-width, initial-scale=1",
            },
            { name: "robots", content: "noindex" },
        ],
        links: [
            { rel: "icon", href: logoMark },
            { rel: "stylesheet", href: appCss },
            { rel: "stylesheet", href: SATOSHI },
            ...["Medium", "Bold"].map((weight) => ({
                rel: "stylesheet",
                href: `${FONT_BASE}/GenJyuuGothicL-P-${weight}/GenJyuuGothicL-P-${weight}.css`,
            })),
        ],
    }),
    shellComponent: RootDocument,
});

function RootDocument({ children }: { readonly children: ReactNode }) {
    return (
        // ライトモードだけを提供する
        <html lang="ja" className="light" style={{ colorScheme: "light" }}>
            <head>
                <HeadContent />
            </head>
            <body className={bodyStyle}>
                <MinecraftProvider config={minecraftConfig}>
                    {children}
                </MinecraftProvider>
                <AppToaster />
                <Scripts />
            </body>
        </html>
    );
}
