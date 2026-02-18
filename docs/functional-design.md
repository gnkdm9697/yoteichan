# 予定ちゃん - 機能設計書

## データモデル

### ER図

```
┌─────────────────┐      ┌─────────────────┐
│     events      │      │   date_options  │
├─────────────────┤      ├─────────────────┤
│ id (PK)         │──┐   │ id (PK)         │
│ public_id       │  │   │ event_id (FK)   │──┐
│ passphrase      │  └──▶│ date            │  │
│ title           │      │ start_time      │  │
│ location        │      │ end_time        │  │
│ description     │      │ created_at      │  │
│ created_at      │      └─────────────────┘  │
│ updated_at      │                           │
└─────────────────┘      ┌─────────────────┐  │
                         │    responses    │  │
                         ├─────────────────┤  │
                         │ id (PK)         │  │
                         │ event_id (FK)   │◀─┘
                         │ date_option_id  │
                         │ name            │
                         │ status          │
                         │ created_at      │
                         │ updated_at      │
                         └─────────────────┘
```

### テーブル定義

#### events（イベント）

| カラム | 型 | NULL | デフォルト | 説明 |
|--------|-----|------|-----------|------|
| id | uuid | NO | gen_random_uuid() | 主キー |
| public_id | varchar(10) | NO | - | 公開用ID（短い） |
| passphrase | varchar(50) | NO | - | 合言葉（平文） |
| title | varchar(100) | NO | - | イベント名 |
| location | varchar(200) | YES | NULL | 場所 |
| description | text | YES | NULL | 説明 |
| created_at | timestamptz | NO | now() | 作成日時 |
| updated_at | timestamptz | NO | now() | 更新日時 |

#### date_options（候補日）

| カラム | 型 | NULL | デフォルト | 説明 |
|--------|-----|------|-----------|------|
| id | uuid | NO | gen_random_uuid() | 主キー |
| event_id | uuid | NO | - | イベントID (FK) |
| date | date | NO | - | 日付 |
| start_time | time | YES | NULL | 開始時間（NULLは終日） |
| end_time | time | YES | NULL | 終了時間 |
| created_at | timestamptz | NO | now() | 作成日時 |

#### responses（回答）

| カラム | 型 | NULL | デフォルト | 説明 |
|--------|-----|------|-----------|------|
| id | uuid | NO | gen_random_uuid() | 主キー |
| event_id | uuid | NO | - | イベントID (FK) |
| date_option_id | uuid | NO | - | 候補日ID (FK) |
| name | varchar(50) | NO | - | 回答者名 |
| status | varchar(10) | NO | - | ok / maybe / ng |
| created_at | timestamptz | NO | now() | 作成日時 |
| updated_at | timestamptz | NO | now() | 更新日時 |

---

## API設計

### エンドポイント一覧

| メソッド | パス | 説明 |
|---------|------|------|
| POST | `/api/events` | イベント作成 |
| GET | `/api/events/[publicId]` | イベント取得 |
| POST | `/api/events/[publicId]/verify` | 合言葉検証 |
| PUT | `/api/events/[publicId]` | イベント更新（要合言葉） |
| DELETE | `/api/events/[publicId]` | イベント削除（要合言葉） |
| POST | `/api/events/[publicId]/responses` | 回答登録・更新 |
| DELETE | `/api/events/[publicId]/responses` | 回答削除 |

### POST /api/events
イベント作成

```json
// Request
{
  "title": "飲み会",
  "passphrase": "ひみつ123",
  "location": "渋谷駅周辺",
  "description": "新年会です！",
  "dateOptions": [
    { "date": "2025-01-08", "startTime": null, "endTime": null },
    { "date": "2025-01-09", "startTime": "19:00", "endTime": "21:00" }
  ]
}

// Response (201)
{
  "publicId": "abc123",
  "shareUrl": "https://yoteichan.vercel.app/e/abc123"
}
```

### GET /api/events/[publicId]
イベント取得

```json
// Response (200)
{
  "id": "abc123",
  "title": "飲み会",
  "location": "渋谷駅周辺",
  "description": "新年会です！",
  "dateOptions": [...],
  "responses": [...],
  "summary": { "uuid-1": { "ok": 2, "maybe": 0, "ng": 1 } }
}
```

### POST /api/events/[publicId]/verify
合言葉検証

```json
// Request
{ "passphrase": "ひみつ123" }

// Response (200)
{ "valid": true }

// Error (401)
{ "valid": false, "error": "合言葉が違います" }
```

### POST /api/events/[publicId]/responses
回答登録

```json
// Request
{
  "name": "田中",
  "answers": { "uuid-1": "ok", "uuid-2": "maybe" }
}

// Response (200)
{ "success": true }
```

### DELETE /api/events/[publicId]/responses
回答削除

```json
// Request
{
  "name": "田中"
}

// Response (200)
{ "success": true }

// Error (404)
{ "error": "回答が見つかりません" }
```

---

## 画面設計

### デザインコンセプト
- **ミニマル**: 白基調、余計な装飾なし
- **スマホファースト**: タップしやすい大きめのボタン

### カラーパレット

```css
--primary: #6366f1;    /* インディゴ */
--ok: #22c55e;         /* ○ 緑 */
--maybe: #f59e0b;      /* △ オレンジ */
--ng: #ef4444;         /* × 赤 */
--bg: #ffffff;
--text: #1e293b;
```

### 1. トップページ (/)

```
┌─────────────────────────┐
│     📅 予定ちゃん       │
│  みんなの予定を         │
│  かんたん調整           │
│  ┌───────────────────┐  │
│  │   予定を作成する   │  │
│  └───────────────────┘  │
└─────────────────────────┘
```

### 2. イベント作成ページ (/new)

```
┌─────────────────────────┐
│ ← 戻る                  │
├─────────────────────────┤
│ イベント名 *            │
│ ┌───────────────────┐   │
│ │ 飲み会            │   │
│ └───────────────────┘   │
│ 合言葉 *                │
│ ┌───────────────────┐   │
│ │ ひみつ123         │   │
│ └───────────────────┘   │
│ ※編集時に必要です      │
│ 候補日を選択 *          │
│ [カレンダー]            │
│ 場所（任意）            │
│ 説明（任意）            │
│ ┌───────────────────┐   │
│ │   イベントを作成   │   │
│ └───────────────────┘   │
└─────────────────────────┘
```

### 3. 回答ページ (/e/[id])

```
┌─────────────────────────┐
│ 📅 飲み会      [編集する]│
│ 渋谷駅周辺              │
├─────────────────────────┤
│ あなたの名前            │
│ ┌───────────────────┐   │
│ │ 田中              │   │
│ └───────────────────┘   │
│ ┌─────┬───┬───┬───┐     │
│ │     │ ○ │ △ │ × │     │
│ │1/8  │[●]│   │   │     │
│ │1/9  │   │[●]│   │     │
│ └─────┴───┴───┴───┘     │
│ ┌───────────────────┐   │
│ │     回答する       │   │
│ └───────────────────┘   │
├─────────────────────────┤
│ みんなの回答 (3人)      │
│ [回答一覧テーブル]      │
└─────────────────────────┘
```

### 4. 合言葉入力モーダル

```
┌─────────────────────────┐
│    🔑 合言葉を入力  [×] │
│  ┌───────────────────┐  │
│  │                   │  │
│  └───────────────────┘  │
│  ┌───────────────────┐  │
│  │      確認する      │  │
│  └───────────────────┘  │
└─────────────────────────┘
```

### 5. 編集モード

```
┌─────────────────────────┐
│ 🔓 編集モード  [終了]   │
├─────────────────────────┤
│ [編集可能なフォーム]    │
│ ┌───────────────────┐   │
│ │     変更を保存     │   │
│ └───────────────────┘   │
│ ┌───────────────────┐   │
│ │  イベントを削除 🗑  │   │
│ └───────────────────┘   │
└─────────────────────────┘
```

---

## インタラクション設計

### カレンダー操作
1. 日付タップ → 選択状態をトグル
2. 選択した日付は下部リストに表示
3. 各日付の時間帯を設定可能

### 回答操作
1. ○/△/× ボタンをタップで切り替え
2. 選択中のボタンは色付きで表示

### 編集操作（合言葉認証）
1. 「編集する」→ 合言葉入力モーダル
2. 認証成功 → 編集モードに切り替え
3. 「変更を保存」→ 通常モードに戻る
