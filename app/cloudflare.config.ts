import { bindings, defineConfig } from "cf/config";

// ローカルで別の値を使いたいときだけ環境変数で上書きする。CI では設定しない
const text = (name: string, fallback: string) =>
    bindings.text(process.env[name] ?? fallback);

// accountId は書かない。CLOUDFLARE_ACCOUNT_ID (.env / GitHub secrets) で渡す。
export default defineConfig({
    worker: {
        name: "kodama",
        compatibilityDate: "2025-09-02",
        compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
        entrypoint: "@tanstack/react-start/server-entry",
        // 独自ドメインは持たず、https://kodama.morinoparty.workers.dev で配信する
        workersDev: true,
        // PR ごとの preview は `cf previews deploy` で行う
        previewUrls: true,
        observability: {
            enabled: true,
        },
        env: {
            // kodama 用の MineAuth OIDC クライアント。
            // リダイレクト URI は `<origin>/api/auth/callback/MineAuth`
            // (本番: https://kodama.morinoparty.workers.dev/api/auth/callback/MineAuth)
            CLIENT_ID: bindings.text("01a15d04-fd17-7507-b062-e4fa627b695f"),
            // MineAuth (OIDC プロバイダー) のベース URL
            MAIN_SERVER_URL: text(
                "MAIN_SERVER_URL",
                "https://api.morino.party/main",
            ),
            // 各 Minecraft サーバーの API ベース URL
            SERVER_URL: text("SERVER_URL", "https://api.morino.party/"),
            // プレイヤーのプロフィール・スキンを配る mc-api のベース URL (末尾に / を付けない)
            MC_API_URL: bindings.text("https://mc-api.morinoparty.workers.dev"),
            // 以下は Worker secret。deploy 時に `cf deploy --secrets-file` で渡し、
            // ローカルの cf dev では app/.env (または .dev.vars) から読む
            // Better Auth の署名鍵
            AUTH_SECRET: bindings.secret(),
            // MineAuth のサービスアカウント トークン。全画面のデータをこれで読み書きする
            MINEAUTH_SERVICE_TOKEN: bindings.secret(),
            // mc-api の書き込み系 (PUT / POST /v1/players/...) の Bearer トークン。
            // mc-api 側の ASSIGN_TOKEN と同じ値。サーバー間専用でクライアントには出さない
            MC_API_ASSIGN_TOKEN: bindings.secret(),
        },
    },
});
