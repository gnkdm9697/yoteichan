# 回答削除機能 - 設計

## API設計

### DELETE /api/events/[publicId]/responses

回答を削除するエンドポイント。

**リクエストボディ:**
```json
{
  "name": "田中"
}
```

**レスポンス:**
- 200: `{ "success": true }`
- 400: バリデーションエラー
- 404: イベントが見つからない / 回答が見つからない
- 500: サーバーエラー

**処理フロー:**
1. publicIdでイベントを取得
2. nameでresponseを検索し、存在確認
3. event_idとnameが一致するresponsesをすべて削除
4. 成功レスポンスを返却

## UI設計

### 変更箇所

1. **EventResponseSection** - 編集モード時に「回答を削除」ボタンを追加
2. **ConfirmDialog** - 既存のコンポーネントを再利用

### 操作フロー

1. 回答テーブルで名前をクリック → 編集モード開始
2. 編集フォームの下に「回答を削除」ボタンが表示される
3. ボタンクリック → ConfirmDialogで確認
4. 確認 → DELETE APIを呼び出し
5. 成功 → router.refresh()で画面更新、編集モード終了

## 影響範囲

- `src/app/api/events/[publicId]/responses/route.ts` - DELETE handler追加
- `src/app/e/[publicId]/EventResponseSection.tsx` - 削除ボタンとConfirmDialog追加
- `docs/functional-design.md` - APIエンドポイント一覧更新
