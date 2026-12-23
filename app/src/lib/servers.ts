import { z } from "zod";

/** 管理対象の Minecraft サーバー。並びは画面に出す順 */
export const SERVERS = ["main", "res", "lobby"] as const;

export type ServerName = (typeof SERVERS)[number];

export const SERVER_LABELS: Readonly<Record<ServerName, string>> = {
    main: "メイン",
    res: "資源",
    lobby: "ロビー",
};

/** URL の一部になる値なので、サーバー関数の入力は必ずこれで絞る */
export const serverSchema = z.enum(SERVERS);

export const isServerName = (value: string): value is ServerName =>
    SERVERS.some((name) => name === value);
