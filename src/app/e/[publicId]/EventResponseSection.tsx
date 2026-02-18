'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ResponseForm } from '@/components/features/ResponseForm';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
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

interface EditingResponse {
  name: string;
  answers: Record<string, AnswerData>;
}

interface EventResponseSectionProps {
  eventId: string;
  dateOptions: DateOptionItem[];
  editingResponse?: EditingResponse | null;
  onEditComplete?: () => void;
  existingNames?: string[];
}

/**
 * ResponseFormをラップするClient Component
 * 回答送信後にrouter.refresh()でServer Componentを再フェッチ
 */
export function EventResponseSection({
  eventId,
  dateOptions,
  editingResponse,
  onEditComplete,
  existingNames = [],
}: EventResponseSectionProps) {
  const router = useRouter();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // 編集対象が変わったらフォームを開く
  useEffect(() => {
    if (editingResponse) {
      setIsCollapsed(false);
    }
  }, [editingResponse]);

  const handleSubmitSuccess = () => {
    router.refresh();
    setIsCollapsed(true);
    onEditComplete?.();
  };

  const handleDeleteResponse = async () => {
    if (!editingResponse) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/events/${eventId}/responses`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editingResponse.name }),
      });
      if (!res.ok) {
        throw new Error('削除に失敗しました');
      }
      router.refresh();
      onEditComplete?.();
    } catch (error) {
      console.error('Response delete error:', error);
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const isEditing = !!editingResponse;

  return (
    <div className="bg-[var(--bg-elevated)] rounded-2xl shadow-[var(--shadow-md)] border border-[var(--border)] p-6 sm:p-8">
      <h2 className="text-xl font-semibold text-[var(--text)] mb-5">
        {isEditing ? `${editingResponse.name}さんの回答を編集` : 'あなたの回答'}
      </h2>
      {isCollapsed && !isEditing ? (
        <Button
          variant="secondary"
          onClick={() => setIsCollapsed(false)}
          className="w-full"
        >
          回答を編集する
        </Button>
      ) : (
        <>
          <ResponseForm
            key={editingResponse?.name ?? 'new'}
            eventId={eventId}
            dateOptions={dateOptions}
            onSubmitSuccess={handleSubmitSuccess}
            initialName={editingResponse?.name}
            initialAnswers={editingResponse?.answers}
            existingNames={existingNames}
          />
          {isEditing && (
            <div className="mt-4 pt-4 border-t border-[var(--border)]">
              <Button
                variant="danger"
                size="sm"
                onClick={() => setShowDeleteConfirm(true)}
                loading={isDeleting}
                className="w-full"
              >
                回答を削除
              </Button>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="回答の削除"
        message={`${editingResponse?.name ?? ''}さんの回答をすべて削除します。この操作は取り消せません。`}
        confirmLabel="削除する"
        onConfirm={handleDeleteResponse}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}
