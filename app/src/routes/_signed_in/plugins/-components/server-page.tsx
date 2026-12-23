import type { LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { css } from "styled-system/css";
import { Page, type PageProps, PillNav } from "@/components/page";
import { SERVER_LABELS, SERVERS, type ServerName } from "@/lib/servers";

const TABS = [
    { label: "一覧", to: "/plugins/$server" },
    { label: "診断", to: "/plugins/$server/doctor" },
    { label: "jar", to: "/plugins/$server/jars" },
    { label: "ジョブ", to: "/plugins/$server/jobs" },
    { label: "追加", to: "/plugins/$server/add" },
] as const;

const navStyle = css({
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: "4",
});

export interface ServerPageProps extends Omit<PageProps, "label"> {
    readonly server: ServerName;
    /** 開いているページ。サーバーを切り替えても同じページを開く */
    readonly to: LinkProps["to"];
    readonly name?: string;
    readonly children: ReactNode;
}

/** サーバーごとのプラグイン管理ページの枠 */
export function ServerPage({
    server,
    to,
    name,
    children,
    ...page
}: ServerPageProps) {
    return (
        <Page label={`PLUGINS / ${server.toUpperCase()}`} {...page}>
            <div className={navStyle}>
                <PillNav
                    label="ページ"
                    items={TABS.map((tab) => ({ ...tab, params: { server } }))}
                />
                <PillNav
                    label="サーバー"
                    items={SERVERS.map((id) => ({
                        label: SERVER_LABELS[id],
                        to,
                        params: { server: id, name },
                    }))}
                />
            </div>
            {children}
        </Page>
    );
}
