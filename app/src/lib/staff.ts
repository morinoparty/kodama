import { env } from "cloudflare:workers";
import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { getAuth } from "./auth";

/** 運営メンバーであることを表す MineAuth のロール (LuckPerms のグループ名) */
export const STAFF_ROLE = "staff";

export interface Viewer {
    readonly uuid: string;
    readonly name: string;
    readonly isStaff: boolean;
}

interface UserInfo {
    readonly sub: string;
    readonly preferred_username: string;
    readonly roles?: readonly string[];
}

/** ログイン中のユーザー。ロールはセッションに残った値ではなく、毎回 MineAuth から引き直す */
async function fetchViewer(): Promise<Viewer | null> {
    const auth = await getAuth();
    const { headers } = getRequest();
    if (!(await auth.api.getSession({ headers }))) {
        return null;
    }

    // access token が切れていれば refresh token で自動更新される。
    // セッションの Cookie は refresh token より長く残るので、更新できなければログインし直してもらう
    const token = await auth.api
        .getAccessToken({ body: { useAccountCookie: true }, headers })
        .catch(() => null);
    if (!token) return null;

    const response = await fetch(`${env.MAIN_SERVER_URL}/oauth2/userinfo`, {
        headers: { Authorization: `Bearer ${token.accessToken}` },
    });
    if (response.status === 401) return null;
    if (!response.ok) {
        throw new Error(
            `MineAuth からユーザー情報を取得できませんでした (${response.status})`,
        );
    }

    const user = (await response.json()) as UserInfo;
    return {
        uuid: user.sub,
        name: user.preferred_username,
        isStaff: user.roles?.includes(STAFF_ROLE) ?? false,
    };
}

/** 画面の出し分け用。操作の可否は staffMiddleware が決める */
export const getViewer = createServerFn().handler(() => fetchViewer());

/**
 * サーバー関数を運営メンバーだけに絞る。
 *
 * ルートの `server.middleware` はページのリクエストにしか効かず、サーバー関数の RPC は
 * 素通りする。共有のトークンを使うサーバー関数は、必ずここを通す
 */
export const staffMiddleware = createMiddleware({ type: "function" }).server(
    async ({ next }) => {
        const viewer = await fetchViewer();
        if (!viewer) {
            throw new Error(
                "ログインが切れています。ログインし直してください。",
            );
        }
        if (!viewer.isStaff) {
            throw new Error(
                `この操作には MineAuth の ${STAFF_ROLE} ロールが必要です。`,
            );
        }
        return next({ context: { viewer } });
    },
);
