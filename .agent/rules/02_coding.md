# コーディングプラクティス

## 実装手順

1. **型設計**
   - まず型 (interface / type) を定義する

2. **純粋関数から実装**
   - 外部依存のない関数を先に実装する

## 実装時の注意点

- 常に既存コードの設計や記法を参考にしてください。
- 書籍「リーダブルコード」のようなベストプラクティスを常に適用してください。
- コードの意図・背景などのコメントを日本語で積極的に入れてください。
- 関数が長くなる場合、適切な粒度でメソッドを分割してください。
- ファイル・ディレクトリの命名規則は kebab-case を使用してください。
- 過度な抽象化を避け、小さく始めて段階的に拡張してください。

## TanStack Start

- ルートは `app/src/routes/` のファイルベースルーティングで定義します。ルートファイルを追加・削除したら
  `pnpm run generate-routes` で `app/src/routeTree.gen.ts` を再生成してください
  （`pnpm run dev` 中は自動生成されます）。
- `app/tsr.config.json` の `routeTreeFileFooter` は、`routeTree.gen.ts` の末尾に付く
  `declare module '@tanstack/react-start'`（`Register` の型登録）です。
  ビルド時は TanStack Start の vite プラグインがこのブロックを生成しますが、
  standalone の `tsr generate` は Start を知らないため、ここに書いておかないと
  再生成のたびにブロックが消えてしまいます。
  なお vite プラグイン側はこの設定値を無視するので、両方から生成しても重複しません。
  TanStack Start を上げたときは、`pnpm run build` と `pnpm run generate-routes` の
  出力が一致するか確認してください。
- サーバー側でしか動かせない処理は `createServerFn()` で書き、クライアントからはただの関数として呼びます。
- サーバー関数のコンテキストには `request` が含まれません。リクエストのヘッダーなどが必要な場合は
  `@tanstack/react-start/server` の `getRequest()` を使ってください。
- HTTP エンドポイントが必要な場合は、ルートの `server.handlers` に `GET` / `POST` などを定義します。
  （例: `app/src/routes/api/auth/$.tsx`）
- Cloudflare のバインディングや環境変数は `cloudflare:workers` の `env` から参照します。
  `app/cloudflare.config.ts` を変更したら `pnpm run cf-typegen` で `app/.cloudflare/types/index.d.ts` を
  更新してください (`pnpm run typecheck` でも自動で再生成されます)。

## Panda CSS

- `styled-system/` は Panda の生成物です。手で編集せず、gitignore されたままにしてください。
- 生成は `pnpm install` 時の `prepare` スクリプト (`panda codegen`) で自動実行されます。
- `panda.config.ts` (app / storybook) を変更したら `pnpm run panda:codegen` を実行して
  両パッケージの `styled-system/` を作り直してください。

## ビルド・確認コマンド

すべてリポジトリルートで実行します（`pnpm --filter` で各パッケージに委譲されます）。

- 依存関係のインストール: `pnpm install`
- 開発サーバーの起動: `pnpm run dev` (app / 3000 番ポート)
- Storybook の起動: `pnpm run dev:storybook` (6006 番ポート)
- Biome によるチェックと自動修正: `pnpm run check`
- テスト: `pnpm test` (`*.test.ts`。`node --test` で動かすので、相対パスで `.ts` を付けて import する)
- 型チェック (全パッケージ): `pnpm run typecheck`
- ビルド: `pnpm run build` (storybook をビルドして app に同梱) / `pnpm run build:storybook` (storybook のみ)
- ルート定義の再生成: `pnpm run generate-routes`
- Workers の型定義の再生成: `pnpm run cf-typegen`
- Panda の再生成: `pnpm run panda:codegen`

コードを書いた後は必ず `pnpm run check`、`pnpm test`、 `pnpm run typecheck` を実行してください。
なお、記述後に `pnpm run dev` の実行やデプロイは行わないでください。
