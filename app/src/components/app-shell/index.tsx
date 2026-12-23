import {
    Button,
    Drawer,
    Menu,
    PlayerAvatar,
    Portal,
} from "@morinoparty/chlorophyll-react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { MenuIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { css } from "styled-system/css";
import logoMark from "@/assets/logo-mark.svg";
import type { Viewer } from "@/lib/staff";

const NAV = [
    { label: "プラグイン", to: "/plugins" },
    { label: "プレイヤー", to: "/players" },
    { label: "チケット", to: "/tickets" },
    { label: "鉄道", to: "/railway" },
    { label: "ショップ", to: "/shops" },
    { label: "投票とスタンプ", to: "/community" },
] as const satisfies readonly { label: string; to: LinkProps["to"] }[];

const headerStyle = css({
    position: "sticky",
    top: "0",
    zIndex: "10",
    display: "grid",
    gridTemplateColumns: "1fr auto 1fr",
    alignItems: "center",
    gap: "4",
    px: { base: "5", md: "6" },
    py: "3",
    bg: "color-mix(in oklab, {colors.leaf.50} 88%, transparent)",
    backdropFilter: "blur(12px)",
    color: "leaf.600",
});

const logoStyle = css({
    display: "inline-flex",
    alignItems: "center",
    gap: "2",
    justifySelf: "start",
    fontSize: "xl",
    fontWeight: "bold",
    letterSpacing: "-0.05em",
    "& img": {
        width: "10",
        height: "10",
        transition: "scale 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
    },
    "&:hover img": { scale: "1.1" },
});

const navStyle = css({ display: { base: "none", lg: "flex" }, gap: "1" });

const navLinkStyle = css({
    minWidth: "28",
    px: "2",
    py: "2",
    borderRadius: "full",
    textAlign: "center",
    textStyle: "sm",
    fontWeight: "bold",
    whiteSpace: "nowrap",
    color: "leaf.700",
    transition: "background-color 0.3s",
    _hover: { bg: "leaf.100" },
    "&[data-status=active]": { bg: "leaf.100" },
});

const endStyle = css({
    gridColumn: "3",
    justifySelf: "end",
    display: "flex",
    alignItems: "center",
    gap: "2",
});

const avatarButtonStyle = css({
    borderRadius: "full",
    cursor: "pointer",
    transition: "scale 0.5s cubic-bezier(0.16, 1, 0.3, 1)",
    _hover: { scale: "1.1" },
});

const menuButtonStyle = css({
    display: { base: "inline-flex", lg: "none" },
    borderRadius: "full",
});

const drawerStyle = css({ bg: "leaf.600", color: "leaf.50" });

const drawerNavStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: "5",
    px: "6",
    py: "8",
    fontSize: "3xl",
    fontWeight: "bold",
    letterSpacing: "-0.05em",
});

const signOut = async () => {
    await fetch("/api/auth/sign-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
    });
    window.location.href = "/auth/sign-in";
};

/** ログイン後の全ページを包む枠。上部のナビと、モバイルでは全面メニューを持つ */
export function AppShell({
    viewer,
    children,
}: {
    readonly viewer: Viewer;
    readonly children: ReactNode;
}) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <header className={headerStyle}>
                <Link to="/" className={logoStyle}>
                    <img src={logoMark} alt="" />
                    Kodama
                </Link>
                <nav aria-label="メイン" className={navStyle}>
                    {NAV.map((item) => (
                        <Link
                            key={item.to}
                            to={item.to}
                            className={navLinkStyle}
                        >
                            {item.label}
                        </Link>
                    ))}
                </nav>
                <div className={endStyle}>
                    <Menu.Root>
                        <Menu.Trigger
                            className={avatarButtonStyle}
                            aria-label={`${viewer.name} のメニュー`}
                        >
                            <PlayerAvatar
                                playerId={viewer.uuid}
                                playerName={viewer.name}
                                decorative
                            />
                        </Menu.Trigger>
                        <Portal>
                            <Menu.Positioner>
                                <Menu.Content>
                                    <Menu.Item value="me" asChild>
                                        <Link
                                            to="/players/$player"
                                            params={{ player: viewer.uuid }}
                                        >
                                            {viewer.name}
                                        </Link>
                                    </Menu.Item>
                                    <Menu.Item value="storybook" asChild>
                                        <a href="/storybook/">Storybook</a>
                                    </Menu.Item>
                                    <Menu.Item
                                        value="sign-out"
                                        onSelect={signOut}
                                    >
                                        ログアウト
                                    </Menu.Item>
                                </Menu.Content>
                            </Menu.Positioner>
                        </Portal>
                    </Menu.Root>

                    <Drawer.Root
                        open={open}
                        onOpenChange={(details) => setOpen(details.open)}
                    >
                        <Drawer.Trigger asChild>
                            <Button
                                intent="secondary"
                                size="md"
                                className={menuButtonStyle}
                                aria-label="メニューを開く"
                            >
                                <MenuIcon />
                            </Button>
                        </Drawer.Trigger>
                        <Portal>
                            <Drawer.Backdrop />
                            <Drawer.Positioner>
                                <Drawer.Content
                                    className={drawerStyle}
                                    aria-label="メニュー"
                                >
                                    <Drawer.CloseTrigger aria-label="メニューを閉じる" />
                                    <nav
                                        aria-label="メイン"
                                        className={drawerNavStyle}
                                    >
                                        {NAV.map((item) => (
                                            <Link
                                                key={item.to}
                                                to={item.to}
                                                onClick={() => setOpen(false)}
                                            >
                                                {item.label}
                                            </Link>
                                        ))}
                                    </nav>
                                </Drawer.Content>
                            </Drawer.Positioner>
                        </Portal>
                    </Drawer.Root>
                </div>
            </header>
            <main>{children}</main>
        </>
    );
}
