# 笑い男フィルター 設計書

この文書は、笑い男フィルターの設計・構成の「正」である。機能の振る舞いについては [spec.md](spec.md)、開発のルールと手順については [AGENTS.md](../AGENTS.md) を参照。

## 1. 全体構成

- シングルページアプリケーション（SPA）。ビルド成果物は静的ファイルのみで、GitHub Pages（`/laughing-man-filter/`）から配信される。バックエンドはない
- React + TypeScript + Mantine。独自CSSは持たない
- PWA 対応（vite-plugin-pwa、自動更新）
- バージョン管理と CHANGELOG 生成は release-please（既定の `GITHUB_TOKEN` 方式、PEM・シークレットなし）、デプロイは GitHub Actions から gh-pages ブランチへ自動

## 2. ファイル配置

- `src/main.tsx` / `src/App.tsx`: エントリポイントと画面全体（操作カードと映像ステージ）
- `src/domain/types.ts`: 型定義（顔矩形 `FaceBox`、配置 `OverlayPlacement`、カメラ状態、ロゴ文言・GIF上限）
- `src/domain/logic.ts`: 純粋関数（検出結果の正規化、配置計算、鏡像％変換、回転角度、円周テキスト配置、GIF検証、エラー文言、対応判定）。カメラ実機なしでテストできる範囲をここに寄せる
- `src/lib/faceDetector.ts`: 顔検出器の差し替え可能なインターフェース（`FaceDetectorAdapter`）と MediaPipe 実装。ライブラリ固有の型はこのファイルの外に出さない
- `src/hooks/useLaughingManFilter.ts`: カメラ開始／停止、検出ループ（requestAnimationFrame）、ロゴ描画とGIF img 要素の同期。検出器と getUserMedia は差し替え可能にしてテストする
- `src/components/laughingManLogo.ts`: 笑い男風ロゴの Canvas 自作描画（帽子のドームと、顔と回転テキストの円より外へ厚みを持って横に張り出す全周楕円の鍔＋笑い目（^^）と大きく開いた笑い口＋回転テキスト。白地＋紺色ライン。ヘッドホンは描かない）
- テストは対象モジュールの隣に同居させる

## 3. 顔検出ライブラリの選定

- MediaPipe Tasks Vision（`@mediapipe/tasks-vision`）の FaceDetector ＋ BlazeFace short-range モデル（約230KB、複数顔対応）
- 乗り換えやすい・捨てやすいことを重視: 検出器は `src/lib/faceDetector.ts` のインターフェース behind に隔離し、座標変換・配置は純粋関数に切り出すため、差し替えは1ファイルで済む。カメラ開始時に動的importするので初期表示のバンドルを圧迫せず、外すのも容易
- WASMランタイムは jsDelivr CDN（バージョン固定、`MEDIAPIPE_VERSION` は package.json の依存と揃える）、モデルは Google の storage.googleapis.com から取得する。映像・検出結果は送信しない

## 4. GIFの扱い

- アニメーションを保つため img 要素で重ねる（Canvas の drawImage では再生されない）
- 保存しない（セッション内のみ、Object URL）。localStorage の容量圧迫と保存失敗リスクを避けるため

## 5. テンプレートとしての利用

- このリポジトリは todo-app テンプレート由来の系譜（world-clock を土台）で生成したアプリであり、テンプレート自体ではない。新しいアプリは todo-app から生成すること
- テンプレート利用ガイドは [template.md](template.md) を参照

## 6. TypeScript のサイドバイサイド構成

- パッケージ名 `typescript` の実体は互換パッケージ `@typescript/typescript6`（typescript-eslint が使う）、TS 7 本体は `@typescript/native` alias で `tsc` を提供する（dependabot.yml のコメント参照）
