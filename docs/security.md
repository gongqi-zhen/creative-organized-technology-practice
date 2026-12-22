# セキュリティ

このアプリは、**ローカルで一人が使う**ための小さな道具です。
認証・権限管理・マルチユーザー・TLS を備えたサーバーではありません。
その前提で、扱うデータと入力に対して次の対策を入れています。

## 守っていること

| 領域 | 対策 |
| --- | --- |
| 実行環境 | 外部スクリプトを読みません。CSP は `default-src 'self'`。解析・広告・外部送信はありません。 |
| XSS | JSON取り込み時に ID を安全な文字種に正規化し、テンプレート内の属性をエスケープします。 |
| 入力の大きさ | JSONは5MB・200テーマまで。読み込み前に件数とタイトルを確認します。 |
| ローカルサーバー | `127.0.0.1` にだけバインド。Host ヘッダーを検証。`.sakana`、`.env`、`.gitignore` などのドットファイルは403。 |
| パス | `..` によるディレクトリ脱出を拒否。配信するMIMEタイプを固定。 |
| レスポンスヘッダー | `X-Frame-Options: DENY`、`X-Content-Type-Options: nosniff`、`Referrer-Policy: no-referrer`、CSP。 |
| データ | `localStorage` のみ。保存前に1世代バックアップ。削除はゴミ箱へ。壊れたデータを読んだときは保存を停止。 |
| 破壊的操作 | 組み合わせの再生成・削除・テーマ削除に確認。直後は「元に戻す」。 |
| リポジトリ | `.sakana/`、`.env*`、`node_modules/`、一時ファイルを `.gitignore` で除外。 |

## テスト方法

### 1. モデルと入力のテスト

```bash
npm test
```

- 組み合わせの直積、再生成、参照整理
- 6軸の網羅と順位
- 使命・失敗研究・決定の関門
- JSONの読み込みと**危険なIDの正規化**
- 全テーマ書き出し、Markdown、足跡
- 33件

### 2. サーバーのセキュリティテスト

```bash
npm run test:security
```

`serve.mjs` をランダムなループバックポートで起動し、14項目を確認します。

- `index.html` がループバックで配信される
- CSP、`X-Frame-Options: DENY`、`nosniff`、`no-referrer`
- ワイルドカードCORSがない
- `/.sakana/history.jsonl`、`/.gitignore`、`/.env` が403
- `/../etc/passwd` が403/404
- `Host: evil.example` が403
- JSモジュールが正しいContent-Typeで配信される
- HTMLにもCSPメタタグがある

### 3. 手元で確認する

サーバーを起動した状態で:

```bash
# セキュリティヘッダー
curl -s -D - -o /dev/null http://localhost:5173/ | grep -iE 'content-security|x-frame|x-content|referrer'

# ドットファイルは403
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:5173/.sakana/history.jsonl

# 偽のHostは403
curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: evil.example' http://127.0.0.1:5173/

# パストラバーサルは403/404
curl -s -o /dev/null -w '%{http_code}\n' 'http://localhost:5173/../etc/passwd'
```

### 4. ブラウザで確認する

- 開発者ツールの Network で、外部ドメインへのリクエストがないこと。
- 奇妙なIDや `<script>` を含むJSONを読み込んでも、画面にスクリプトが実行されないこと。
- 保存データを壊した状態で起動すると、上書きせず「保存停止中」になること。
- 削除直後に「元に戻す」、ホームの「バックアップから復元」が動くこと。

## 守っていないこと（重要）

- **認証・ユーザー分離はありません。** 端末を共有する場合は、ブラウザのプロファイルを分けてください。
- **TLSはありません。** `127.0.0.1` の外に公開しないでください。
- **マルチユーザー同期はありません。** チームで使う場合は、JSONを書き出して手動で共有してください。
- **ブラウザ拡張機能・共有PC・DevTools** から `localStorage` は読めます。機密情報を入れないでください。
- 公開サーバーに置く場合は、認証、TLS、CSRF対策、バックアップ、レート制限を別途設計してください。

## 問題を見つけたら

個人用のリポジトリですが、問題を見つけた場合は、公開issueに機密情報を書かず、
再現手順・影響・環境をまとめて作者に連絡してください。
