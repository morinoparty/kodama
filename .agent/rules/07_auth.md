# 認証 (MineAuth + Better Auth)

## 全体像

- 認証は Better Auth の `genericOAuth` プラグインで MineAuth の OIDC を扱います。
- MineAuth のクライアントは public client (`token_endpoint_auth_method: "none"`) なので、
  `tokenEndpointAuth: { method: "none" }` と PKCE を使います。
- **DB を持たない構成**です。セッションと MineAuth のトークン一式は暗号化クッキーに保存されます
  (`session.cookieCache` と `account.storeAccountCookie`)。Workers の isolate が入れ替わっても
  ログイン状態が維持されます。
- `getAuth()` はリクエストの origin を `baseURL` としてインスタンスをメモ化します。
  固定のリダイレクト URL を持たないため、本番・preview・ローカルのどの origin でも動きます。

## 実装上のルール

- Better Auth のインスタンスは必ず `app/src/lib/auth.ts` の `getAuth()` から取得し、`await` してください。
  リクエストコンテキストの外（モジュールトップレベルなど）では呼べません。
- ログインが必要なページは `app/src/routes/_signed_in/` 配下に作ってください。
  `_signed_in.tsx` の `server.middleware` が未ログインを弾きます。
- MineAuth の API は `app/src/lib/api.ts` の `callApi()` で叩きます。ログイン中のユーザーのトークンではなく、
  サービスアカウントのトークン (`MINEAUTH_SERVICE_TOKEN`) を使います。全プレイヤーの情報を読め、
  プラグインの更新もできるトークンなので、クライアントへは絶対に渡さないでください。
- 上流にはサービスアカウントの操作としか残りません。`callApi()` の書き込みには `by: context.viewer` を渡し、
  誰が操作したかを Worker のログ (`event: "staff-write"`) に残します。
- ユーザー情報は `/oauth2/userinfo` から取得します。ロール (`roles`) で運営権限を判定します。
- サーバー関数には、`app/src/lib/staff.ts` の `staffMiddleware` を必ず付けてください
  (付け忘れは `pnpm test` が検出します)。`_signed_in` のルートミドルウェアはページのリクエストにしか効かず、
  サーバー関数の RPC は素通りします。`staffMiddleware` はセッションと、userinfo の `roles` に
  `staff` があるかをサーバー側で確認します。

## 環境変数・シークレット

- `CLIENT_ID` / `MAIN_SERVER_URL` / `SERVER_URL` / `MC_API_URL` は `app/cloudflare.config.ts` の `env` に `bindings.text()` で定義します。
- `AUTH_SECRET` / `MINEAUTH_SERVICE_TOKEN` / `MC_API_ASSIGN_TOKEN` は Worker secret (`bindings.secret()`) で、文字列として読み出せます。
  本番へは GitHub secrets から `deploy.yml` が `cf deploy --secrets-file` で渡し、ローカルでは `app/.env` から読みます。
  PR preview には本番の secret が引き継がれないため、Worker `kodama` の Previews Base secret に人が一度だけ登録します (README のデプロイ節を参照)。
- リダイレクト URI は `<origin>/api/auth/callback/MineAuth` です。
  新しい origin を使う場合は MineAuth 側にも登録が必要です。
