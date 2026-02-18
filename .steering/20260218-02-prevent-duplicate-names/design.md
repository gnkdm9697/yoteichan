# 設計: 同名回答者の重複登録防止

## 実装方針

### バックエンド（API）
- `POST /api/events/[publicId]/responses` のリクエストボディに `editingName` フィールドを追加（省略可）
- `editingName` が指定されていない場合（新規登録）:
  - 同名の回答が既に存在するか確認
  - 存在する場合、409 Conflict を返す
- `editingName` が指定されている場合（編集モード）:
  - 既存の `editingName` の回答を削除して新しい回答を挿入（現行動作）

### フロントエンド
- `ResponseForm` に `existingNames` プロップを追加
- 新規登録時（`initialName` なし）、入力された名前が `existingNames` に含まれる場合、クライアント側でエラー表示
- 編集時（`initialName` あり）、`editingName` をAPIリクエストに含める
- APIからの409エラーもハンドリングして表示（楽観的バリデーションの補完）

## 変更対象ファイル
1. `src/app/api/events/[publicId]/responses/route.ts` - APIハンドラー
2. `src/components/features/ResponseForm.tsx` - 回答フォームコンポーネント
3. `src/app/e/[publicId]/EventResponseSection.tsx` - レスポンスセクション（propsリレー）
4. `src/app/e/[publicId]/EventEditSection.tsx` - 編集セクション（existingNames算出）
