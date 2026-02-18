'use client';

import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { StatusButton } from '@/components/features/StatusButton';
import type { ResponseStatus } from '@/types';

interface DateOptionItem {
  id: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  title?: string | null;
}

// 回答データ（ステータスと備考）
interface AnswerData {
  status: ResponseStatus;
  notes: string | null;
}

interface ResponseFormProps {
  eventId: string;
  dateOptions: DateOptionItem[];
  onSubmitSuccess: () => void;
  initialName?: string;
  initialAnswers?: Record<string, AnswerData>;
  existingNames?: string[];
}

// ローカルストレージのキー
const STORAGE_KEY_RESPONDER_NAME = 'yoteichan_responder_name';

// 曜日の日本語表記
const dayNames = ['日', '月', '火', '水', '木', '金', '土'];

// 日付を「1/8(水)」形式にフォーマット
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dayOfWeek = dayNames[date.getDay()];
  return `${month}/${day}(${dayOfWeek})`;
}

// 時間フォーマット（HH:MM形式、開始時間のみ）
function formatTime(startTime: string | null): string {
  if (!startTime) {
    return '終日';
  }
  // "19:00:00" → "19:00"
  const [h, m] = startTime.split(':');
  return `${h}:${m}`;
}

export function ResponseForm({
  eventId,
  dateOptions,
  onSubmitSuccess,
  initialName = '',
  initialAnswers,
  existingNames = [],
}: ResponseFormProps) {
  const [name, setName] = useState(initialName);
  const [answers, setAnswers] = useState<Record<string, { status: ResponseStatus | null; notes: string }>>(() =>
    Object.fromEntries(
      dateOptions.map((opt) => [
        opt.id,
        {
          status: initialAnswers?.[opt.id]?.status ?? null,
          notes: initialAnswers?.[opt.id]?.notes ?? '',
        },
      ])
    )
  );
  const [errors, setErrors] = useState<{ name?: string; answers?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ローカルストレージから名前を復元（SSR対応、編集モード以外のみ）
  useEffect(() => {
    // initialNameが指定されている場合は編集モードなので復元しない
    if (initialName) return;

    const savedName = localStorage.getItem(STORAGE_KEY_RESPONDER_NAME);
    if (savedName) {
      setName(savedName);
    }
  }, [initialName]);

  const handleStatusChange = (dateOptionId: string, status: ResponseStatus) => {
    setAnswers((prev) => ({
      ...prev,
      [dateOptionId]: { ...prev[dateOptionId], status },
    }));
    // 回答エラーをクリア
    if (errors.answers) {
      setErrors((prev) => ({ ...prev, answers: undefined }));
    }
  };

  const handleNotesChange = (dateOptionId: string, notes: string) => {
    setAnswers((prev) => ({
      ...prev,
      [dateOptionId]: { ...prev[dateOptionId], notes },
    }));
  };

  const validate = (): boolean => {
    const newErrors: { name?: string; answers?: string } = {};

    if (!name.trim()) {
      newErrors.name = '名前を入力してください';
    } else if (!initialName && existingNames.includes(name.trim())) {
      newErrors.name = 'この名前は既に登録されています';
    }

    const unanswered = dateOptions.filter((opt) => answers[opt.id]?.status === null);
    if (unanswered.length > 0) {
      newErrors.answers = 'すべての日程に回答してください';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // APIが期待する形式: { name, answers: Record<string, { status, notes }> }
      const answersRecord: Record<string, { status: ResponseStatus; notes: string | null }> = {};
      for (const opt of dateOptions) {
        const answer = answers[opt.id];
        answersRecord[opt.id] = {
          status: answer.status as ResponseStatus,
          notes: answer.notes.trim() || null,
        };
      }
      const payload: Record<string, unknown> = {
        name: name.trim(),
        answers: answersRecord,
      };
      if (initialName) {
        payload.editingName = initialName;
      }

      const res = await fetch(`/api/events/${eventId}/responses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        if (res.status === 409) {
          setErrors({ name: 'この名前は既に登録されています' });
          return;
        }
        throw new Error('送信に失敗しました');
      }

      // 送信成功時に名前を保存
      localStorage.setItem(STORAGE_KEY_RESPONDER_NAME, name.trim());

      onSubmitSuccess();
    } catch (error) {
      console.error('Response submit error:', error);
      setErrors({ answers: '送信に失敗しました。もう一度お試しください。' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {/* 名前入力 */}
      <Input
        label="あなたの名前"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (errors.name) {
            setErrors((prev) => ({ ...prev, name: undefined }));
          }
        }}
        placeholder="田中"
        required
        error={errors.name}
      />

      {/* 日程回答 */}
      <div className="flex flex-col gap-4">
        {dateOptions.map((option) => (
          <div
            key={option.id}
            className="flex flex-col gap-2 py-2 px-3 rounded-lg odd:bg-[var(--bg-secondary)]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="text-sm font-medium text-[var(--text)] flex items-center gap-2 flex-wrap">
                <span className="text-base">{formatDate(option.date)}</span>
                <span className="text-[var(--text-secondary)]">
                  {formatTime(option.startTime)}
                </span>
                {option.title && (
                  <span className="text-xs text-[var(--primary)] bg-[var(--primary)]/10 px-1.5 py-0.5 rounded">
                    {option.title}
                  </span>
                )}
              </div>
              <StatusButton
                status={answers[option.id]?.status}
                onSelect={(status) => handleStatusChange(option.id, status)}
              />
            </div>
            <input
              type="text"
              value={answers[option.id]?.notes ?? ''}
              onChange={(e) => handleNotesChange(option.id, e.target.value)}
              placeholder="備考（例：遅れます）"
              maxLength={100}
              className="w-full px-2 py-1 text-sm border border-[var(--border)] rounded bg-[var(--bg)] text-[var(--text)] placeholder:text-[var(--text-secondary)]"
            />
          </div>
        ))}
      </div>

      {/* 回答エラー表示 */}
      {errors.answers && (
        <p className="text-sm text-[var(--ng)]" role="alert">
          {errors.answers}
        </p>
      )}

      {/* 送信ボタン */}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        loading={isSubmitting}
        className="w-full"
      >
        回答する
      </Button>
    </form>
  );
}
