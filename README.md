# 笑い男フィルター

![coverage](https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fkitta81%2Flaughing-man-filter%2Fmetrics%2Fmetrics%2Fbadge.json)

カメラをONにすると、検出した全ての顔に笑い男風ロゴ（横に長く張り出す鍔の帽子＋笑い目（^^）と大きく開いた笑い口＋周囲を回転するテキスト（白地＋紺色ライン））を重ねて表示する日常ツール。攻殻機動隊S.A.C.の笑い男イメージだが、公式画像は使わずCanvasで自作描画する。アップロードしたGIF（アニメーションGIF含む）を代わりに重ねることもできる。バックエンドはない。

公開先: https://kitta81.github.io/laughing-man-filter/

## プライバシー

- カメラ映像・検出結果・アップロードしたGIFはブラウザ内でのみ処理し、サーバーには送らない
- GIFは保存しない（画面を開いている間だけ使え、リロードで消える）。GIFは容量が大きくなりがちでlocalStorageを圧迫するため
- 顔検出は MediaPipe FaceDetector（BlazeFace short-range）をブラウザ内で実行する。検出用ランタイム（WASM）は jsDelivr CDN、モデルは Google（storage.googleapis.com）から取得するため、その取得リクエスト自体はCDN側に見えるが、映像が送信されることはない

## 開発ルール

開発の進め方・規約は [AGENTS.md](AGENTS.md) にまとめています。作業前に必ず目を通してください。タスク別の手順書は [docs/skills/](docs/skills/) にあります。機能仕様は [docs/spec.md](docs/spec.md)、設計は [docs/design.md](docs/design.md) が正です。

## 開発

最初に依存関係をインストールしてください。

- `npm ci` — 依存関係のインストール（初回のみ）
- `npm run dev` — 開発サーバー
- `npm run typecheck` — 型チェック（tsc）
- `npm test` — テスト（Vitest + React Testing Library）
- `npm run test:coverage` — カバレッジ付きテスト
- `npm run build` — ビルド（`dist/` に出力）
- `npm run test:e2e` — E2Eテスト（Playwright、要ブラウザ）

カメラは HTTPS または localhost でのみ使えます。

## 機能

- カメラ映像から複数人の顔を検出し、全ての顔にロゴを追従表示する（テキストは回転アニメーション）
- GIF（アニメーション含む、10MBまで）をアップロードして顔に重ねられる。解除でロゴに戻る
- カメラ権限の拒否・未対応ブラウザ・カメラ未検出の場合は理由を表示する
- 日本語UI、OS連動ダークモード、PWA（ホーム画面に追加可能）

## リリース

- バージョン管理と変更履歴（CHANGELOG）の生成には release-please を使用する（既定の `GITHUB_TOKEN` 方式）
- コミットメッセージの先頭に `feat:`（新機能）、`fix:`（修正）などの種別を付けると、バージョン番号と変更履歴に反映される

## CI/CD

- PR 作成時：GitHub Actions（CI）が型チェック・Lint・カバレッジ付きテスト・ビルド・E2Eテストを実行し、カバレッジレポートをアーティファクトに保存
- README 上部のバッジで最新のカバレッジ（lines）を表示（metrics ブランチの `metrics/badge.json` から自動更新。色は 90%以上で緑、80%以上で黄、それ以下で赤）
- PR 作成時：プレビュー環境が自動で用意され、確認用URLがPRにコメントされる
- main へのマージ時：GitHub Pages（gh-pages ブランチ）へ自動デプロイ
