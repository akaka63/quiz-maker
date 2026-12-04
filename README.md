# 小テスト作成・受験アプリ

[![CI](https://github.com/akaka63/quiz-maker/actions/workflows/ci.yml/badge.svg)](https://github.com/akaka63/quiz-maker/actions/workflows/ci.yml)

**デモ：** https://akaka63.github.io/quiz-maker/

作成した選択式の問題を、その場で解いて復習するためのアプリです。
インストール・ログイン不要で、PC・スマートフォンのブラウザで動きます。

## 主な機能

- 問題の追加・編集・削除・並べ替え
- 受験画面（未回答の確認付き）
- 自動採点と問題ごとの正誤表示
- 誤答した問題と正解の一覧
- 全問または誤答だけの再受験

## 技術構成

- **TypeScript**（`strict` モード）／ フレームワークは使わず DOM API を直接操作
- **Vite**：開発サーバーと静的サイトのビルド
- **Vitest**：単体テスト
- **GitHub Actions**：push ごとに型チェック・テスト・ビルドを自動実行

## 構成

```
├── index.html          画面の構造
├── public/             アイコン
└── src/
    ├── main.ts         画面の操作（DOM の読み書き・イベント処理）
    ├── logic.ts        計算・判定（DOM に依存しない純粋な関数）
    ├── logic.test.ts   logic.ts の単体テスト
    ├── dom.ts          DOM の小さな補助関数
    ├── base.css        共通のスタイル（ライト／ダークモード対応）
    └── style.css       このアプリ固有のスタイル
```

計算・判定の部分は `logic.ts` に分け、ブラウザ無しでテストできるようにしています。テストしている主な処理：

- 入力の検証（空欄・重複・正解の範囲）
- 採点（未回答は不正解として扱う）
- 選択肢を削除したときの正解インデックスの調整

## データの扱い

データベース・LocalStorage・Cookie・外部APIは使用しません。入力内容はページを開いている間のメモリにだけ保持され、再読み込みやタブを閉じると消えます。

## 動かし方

Node.js 20 以上が必要です。

```bash
npm install
npm run dev        # 開発サーバー（http://localhost:5173）
npm test           # 単体テスト
npm run typecheck  # 型チェック
npm run build      # dist/ に静的サイトを出力
```
