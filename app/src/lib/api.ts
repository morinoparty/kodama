import { env } from "cloudflare:workers";
import type { ServerName } from "./servers";
import type { Viewer } from "./staff";

/** MineAuth の API が失敗を返したことを表す。呼び出し側は status で分岐できる */
export class ApiError extends Error {
    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

interface WriteRequest {
    readonly method: "POST" | "PUT" | "PATCH" | "DELETE";
    readonly body?: unknown;
    /** 操作した運営メンバー。上流にはサービスアカウントとしか残らないので、こちらのログに残す */
    readonly by: Viewer;
}

/** 失敗の応答から、人が読む部分だけを取り出す。HTML のエラーページは捨てる */
const detailOf = (text: string): string => {
    try {
        const body = JSON.parse(text) as { message?: unknown; error?: unknown };
        const detail = body.message ?? body.error;
        if (typeof detail === "string") return detail;
    } catch {
        // JSON でなければ本文をそのまま使う
    }
    return text.trimStart().startsWith("<") ? "" : text.slice(0, 300);
};

/**
 * MineAuth の API (`/api/v1` 以下) をサービスアカウントで叩く。
 *
 * サービスアカウントは全プレイヤーの情報を読めて、プラグインの更新もできる。
 * 呼び出すサーバー関数には必ず `staffMiddleware` を付けること
 * (付け忘れは `staff.test.ts` が検出する)。
 *
 * @param path `/api/v1` に続くパス。外から来た値は `segment()` を通して埋め込む
 * @param label 失敗時のメッセージに使う名前 (例: `チケット一覧の取得`)
 */
export async function callApi<T>(
    server: ServerName,
    path: string,
    label: string,
    write?: WriteRequest,
): Promise<T> {
    if (write) {
        console.info(
            JSON.stringify({
                event: "staff-write",
                by: write.by.name,
                uuid: write.by.uuid,
                server,
                method: write.method,
                path,
            }),
        );
    }

    const response = await fetch(`${env.SERVER_URL}${server}/api/v1${path}`, {
        method: write?.method ?? "GET",
        headers: {
            Authorization: `Bearer ${env.MINEAUTH_SERVICE_TOKEN}`,
            ...(write?.body === undefined
                ? {}
                : { "Content-Type": "application/json" }),
        },
        body:
            write?.body === undefined ? undefined : JSON.stringify(write.body),
    });

    if (!response.ok) {
        const detail = detailOf(await response.text().catch(() => ""));
        throw new ApiError(
            `${label}に失敗しました (${response.status}${detail ? `: ${detail}` : ""})`,
            response.status,
        );
    }

    // 応答の型は OpenAPI の定義を信じる。検証しないキャストはこの 1 か所だけ
    return (await response.json()) as T;
}
