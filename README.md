# 片付けスケジュール入力フォーム

スマホ前提のシンプルなフォームです。受講生が片付けスケジュールをまとめて入力して、Google Apps Script (GAS) エンドポイントへ JSON をPOSTします。

## 構成
- `index.html` フォーム本体
- `style.css` スマホ向けのスタイル
- `app.js` スロット生成（初期3枠）、行の追加/削除、バリデーション、送信処理

## 使い方（ローカル）
1. 任意のローカルHTTPサーバで起動
   ```bash
   python3 -m http.server 8000
   ```
2. ブラウザでアクセス（`user_id` クエリを付与）
   - http://127.0.0.1:8000/index.html?user_id=DEMO
3. フォームを入力して「送信する」を押すと、`app.js` の `GAS_ENDPOINT` にPOSTされます。

## 送信JSONフォーマット
```json
{
  "user_id": "<LINEユーザーID>",
  "title": "スケジュール名",
  "slots": [
    {"date":"2025-10-14","start":"09:00","end":"13:00"},
    {"date":"2025-10-16","start":"10:00","end":"14:00"}
  ],
  "note": "メモ"
}
```

## GAS設定
- `app.js` 先頭の `GAS_ENDPOINT` を、あなたのGAS WebアプリURLに置き換えてください。
- CORSが必要です。`doPost`/`doOptions` の例はリポジトリのPRかドキュメントを参照してください。

## 注意事項
- 時間は15分刻みのセレクト（`00,15,30,45`）で非ループUI。
- スロットは1つ以上必須。開始 < 終了 の整合チェックあり。

## ライセンス
MIT
