## このアプリケーションの概要

「Kodama（木霊）」は、もりのパーティの運営用サーバー管理 Web アプリケーションです。
運営メンバーが MineAuth アカウントでログインし、ブラウザからサーバーの状態を確認・操作できます。

pnpm workspace の 2 パッケージ構成です。

- `app` (`@kodama/app`) — アプリケーション本体
- `storybook` (`@kodama/storybook`) — UI コンポーネントのカタログ

## 主な機能

- MineAuth (OIDC) によるログインと、ロールに基づいた運営機能へのアクセス制御
- 各サーバー (main / res / lobby) のプラグインの一覧、更新、追加、診断 (MPM)
- プレイヤーの活動、所持金、土地、ショップ、投票の参照と、mc-api への登録
- 問い合わせチケットの確認と返信
- 鉄道（グループ・路線・駅）の参照と編集、経路検索
- ショップ、投票サイト、スタンプの一覧
- そのほか、もりのパーティのサーバー運営に必要な管理機能

## 主な技術スタック

- **Framework**: TanStack Start (React 19 + TanStack Router のフルスタックフレームワーク)
- **Runtime**: Cloudflare Workers (`@cloudflare/vite-plugin` + `cf` CLI)
- **Language**: TypeScript
- **Package Manager**: pnpm (workspace)
- **CSS**: Panda CSS + Chlorophyll (`@morinoparty/chlorophyll-react`)
- **UI**: Chlorophyll のコンポーネント / アイコンは `lucide-react`
- **UI カタログ**: Storybook (`@storybook/react-vite`)
- **Authentication**: Better Auth + MineAuth の OIDC (genericOAuth プラグイン)
- **Linter & Formatter**: Biome
- **CI/CD**: GitHub Actions (Check / Deploy / Preview)

Chlorophyll は npmjs で公開されているため、インストールにトークンなどの追加設定は不要です。

## 公開先

- 本番: <https://kodama.morinoparty.workers.dev> (Worker 名 `kodama`)
- Storybook: <https://kodama.morinoparty.workers.dev/storybook/> (Worker `kodama` の静的アセットとして配信)
- プレビュー: PR ごとに `cf previews deploy` で発行される preview URL
