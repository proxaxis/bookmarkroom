# BookmarkRoom

URL を "リスト" に保存して整理するブックマーク管理アプリ. フォルダとタグやメモで管理し, リストは UUID つきの公開 URL で共有可能.

## 構成

| サービス | 技術 | ポート |
| --- | --- | --- |
| client | Vue 3 + Vite + Pinia + vue-router | 5173 |
| server | Node + Hono + mysql2 (生SQL) + jose (JWT) | 3000 |
| database | MySQL 8.4 | 3306 |

## セットアップ

```sh
cp .env.example .env
# GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET を設定
# Google Cloud Console の承認済みリダイレクト URI に http://localhost:5173/auth/callback を登録

docker compose up -d --build
```

テーブルは server 起動時に schema.sql から自動作成される.

## 認証

- `GET /auth/connect` で Google OAuth にリダイレクト
- `/auth/callback` で code を交換し, `sub` クレームでユーザを一意に管理
- 成功で `/auth/authorized`, 失敗で `/auth/unauthorized` へ
- セッションは JWT (HttpOnly Cookie, 7日)

## 画面ルート

| パス | 内容 |
| --- | --- |
| `/` | ランディングページ |
| `/app` | アプリホーム |
| `/l/:id` | リスト表示 (フォルダ階層) |
| `/la/:id` | リスト全件表示 (フォルダ階層を無視) |
| `/share?id={UUID}` | 公開リストの閲覧 (認証不要) |
| `/premium` | プレミアムプラン |

## 主な機能

- ブックマーク: URLやタイトルやメモやフォルダやタグ (個人/全体)
- タグ入力は検索サジェストつきで作成も同時に可能
- リストの公開/非公開を切替. 公開時は UUIDv4 の `/share?id=...` URL を発行
- プレミアム (月額500円): サイト生存チェックやみんなのブックマークランキングや AI ページ概要
- AI 概要は client 側の WebLLM (WebGPU ブラウザ内推論). 本文取得はブラウザ直接 fetch を試み, CORS 失敗時はサーバプロキシにフォールバック
- 決済は未実装 (`POST /api/billing/checkout` は 501). 開発用に `ALLOW_DEV_PREMIUM=1` で `/api/dev/premium` が使える

## API 概要

```
GET    /api/me
GET    /api/lists                    POST /api/lists
GET    /api/lists/:id                PATCH /api/lists/:id        DELETE /api/lists/:id
POST   /api/lists/:id/folders        PATCH|DELETE /api/folders/:id
POST   /api/lists/:id/bookmarks      PATCH|DELETE /api/bookmarks/:id
GET    /api/tags
GET    /api/share/:uuid              (公開, 認証不要)
POST   /api/premium/bookmarks/:id/check
POST   /api/premium/lists/:id/check
GET    /api/premium/bookmarks/:id/summary
GET    /api/premium/bookmarks/:id/content
PUT    /api/premium/bookmarks/:id/summary
GET    /api/premium/ranking
GET    /api/billing/plans            POST /api/billing/checkout (未実装)
POST   /api/dev/premium              (ALLOW_DEV_PREMIUM=1 のみ)
```

## ディレクトリ

```
client/    Vue フロントエンド
server/    Hono API サーバ (schema.sql は起動時マイグレーション)
docker-compose.yml / Dockerfile.client / Dockerfile.server
.env.example
```

## 文書スタイル

AGENTS.md 参照.
