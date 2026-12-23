import { Button } from "@morinoparty/chlorophyll-react";
import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { css } from "styled-system/css";
import heroSky from "@/assets/hero-sky.webp";
import logoMark from "@/assets/logo-mark.svg";
import { getAuth } from "@/lib/auth";

export const Route = createFileRoute("/auth/sign-in/")({
    component: SignInPage,
});

// better-auth 1.7 の genericOAuth は通常のソーシャルプロバイダーと同じ口で扱う
const startSignIn = createServerFn({ method: "POST" }).handler(async () => {
    const auth = await getAuth();
    const { url } = await auth.api.signInSocial({
        body: { provider: "MineAuth", callbackURL: "/" },
    });
    return url;
});

// 別オリジンの認可画面へ移るので、SPA の遷移ではなく location を使う
const signIn = async () => {
    const url = await startSignIn();
    if (url) window.location.href = url;
};

const pageStyle = css({
    position: "relative",
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-end",
    gap: "6",
    minHeight: "100dvh",
    px: { base: "6", md: "72px" },
    py: { base: "12", md: "72px" },
    color: "leaf.600",
    overflow: "hidden",
});

const skyStyle = css({
    position: "absolute",
    inset: "0",
    zIndex: "-1",
    width: "full",
    height: "80%",
    objectFit: "cover",
    maskImage: "linear-gradient(to bottom, #000 40%, transparent)",
});

const logoStyle = css({ width: "16", height: "16" });

const titleStyle = css({
    fontFamily: "en",
    fontSize: { base: "7xl", md: "9xl" },
    fontWeight: "bold",
    lineHeight: "1",
});

const leadStyle = css({ fontSize: "lg", fontWeight: "bold" });

const buttonStyle = css({ alignSelf: "flex-start", px: "10" });

function SignInPage() {
    return (
        <main className={pageStyle}>
            <title>ログイン - Kodama</title>
            <img src={heroSky} alt="" className={skyStyle} />
            <img src={logoMark} alt="" className={logoStyle} />
            <h1 className={titleStyle}>Kodama</h1>
            <p className={leadStyle}>もりのパーティのサーバー管理ツール</p>
            <Button size="xl" className={buttonStyle} onClick={signIn}>
                MineAuth でログイン
            </Button>
        </main>
    );
}
