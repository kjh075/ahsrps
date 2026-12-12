import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, ImagePlus, X } from 'lucide-react';
import { ChartTheme, GaugeStyle, MemberEntry } from '../types/chart';
import { processAvatarFile } from '../utils/imageHelpers';
import { GaugeBar } from './GaugeBar';

interface MemberRowProps {
  index: number;
  total: number;
  member: MemberEntry;
  theme: ChartTheme;
  gaugeStyle: GaugeStyle;
  showNumbers: boolean;
  showPercentage: boolean;
  showCenterTick: boolean;
  onUpdate: (id: string, patch: Partial<MemberEntry>) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onError: (message: string) => void;
}

const MAX_COMMENT_LENGTH = 100;

export const MemberRow: React.FC<MemberRowProps> = ({
  index,
  total,
  member,
  theme,
  gaugeStyle,
  showNumbers,
  showPercentage,
  showCenterTick,
  onUpdate,
  onMove,
  onError,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFile = async (file: File) => {
    try {
      const dataUrl = await processAvatarFile(file);
      onUpdate(member.id, { photoDataUrl: dataUrl });
    } catch (err) {
      onError(
        err instanceof Error ? err.message : '이미지를 불러올 수 없습니다.'
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const memberLabel = member.name.trim() || `멤버 ${index + 1}`;
  const formattedIndex = `${String(index + 1).padStart(2, '0')} / ${String(
    total
  ).padStart(2, '0')}`;

  return (
    <article
      className="group/row relative rounded-[24px] border p-5 shadow-[0_2px_14px_rgba(0,0,0,0.03)] transition-colors duration-200 sm:p-7"
      style={{
        backgroundColor: theme.cardBg,
        borderColor: theme.cardBorder,
      }}
    >
      {/* Top row: Circular profile photo + Name on left, 01 / 07 + reorder controls on right */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <div className="relative h-16 w-16 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              aria-label={`${memberLabel} 프로필 사진 선택`}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              title="클릭하거나 이미지를 드래그해 프로필 사진 넣기"
              className="relative flex h-16 w-16 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-500"
              style={{
                backgroundColor: theme.photoBg,
                borderColor: isDragOver ? theme.accent : theme.photoBorder,
                borderStyle: member.photoDataUrl ? 'solid' : 'dashed',
              }}
            >
              {member.photoDataUrl ? (
                <>
                  <img
                    src={member.photoDataUrl}
                    alt={memberLabel}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity duration-150 hover:opacity-100">
                    <ImagePlus className="h-4 w-4 text-white" />
                  </span>
                </>
              ) : (
                <div
                  className="flex flex-col items-center justify-center gap-0.5"
                  style={{ color: theme.textMuted }}
                >
                  <ImagePlus className="h-4 w-4 stroke-[1.75]" />
                  <span className="text-[10px] font-medium leading-none">
                    사진
                  </span>
                </div>
              )}
            </button>

            {member.photoDataUrl && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdate(member.id, { photoDataUrl: null });
                }}
                aria-label={`${memberLabel} 사진 삭제`}
                title="사진 삭제"
                className="absolute -top-0.5 -right-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-zinc-900/85 text-white opacity-0 shadow-xs transition-opacity duration-150 hover:bg-zinc-900 group-hover/row:opacity-100 focus-visible:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <input
            type="text"
            value={member.name}
            maxLength={16}
            onChange={(e) => onUpdate(member.id, { name: e.target.value })}
            placeholder={`멤버 ${index + 1}`}
            aria-label={`멤버 ${index + 1} 이름`}
            className="min-w-0 flex-1 rounded-lg bg-transparent px-1.5 py-1 text-lg font-bold tracking-tight outline-none transition-colors placeholder:font-semibold placeholder:text-current placeholder:opacity-30 focus:ring-1 focus:ring-zinc-400/50 sm:text-xl"
            style={{ color: theme.textPrimary }}
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover/row:opacity-100 focus-within:opacity-100 sm:flex">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMove(index, -1)}
              aria-label="위로 이동"
              title="위로 이동"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-black/5 disabled:cursor-default disabled:opacity-20"
              style={{ color: theme.textMuted }}
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={index === total - 1}
              onClick={() => onMove(index, 1)}
              aria-label="아래로 이동"
              title="아래로 이동"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-black/5 disabled:cursor-default disabled:opacity-20"
              style={{ color: theme.textMuted }}
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>

          {showNumbers && (
            <span
              className="tabular-nums text-xs font-medium tracking-wide"
              style={{ color: theme.textMuted }}
            >
              {formattedIndex}
            </span>
          )}
        </div>
      </div>

      {/* Middle row: Gauge bar with left / right percentages */}
      <div className="mt-5">
        <GaugeBar
          value={member.value}
          onChange={(val) => onUpdate(member.id, { value: val })}
          theme={theme}
          gaugeStyle={gaugeStyle}
          showPercentage={showPercentage}
          showCenterTick={showCenterTick}
          memberLabel={memberLabel}
        />
      </div>

      {/* Bottom row: Spacious rounded comment box + 0 / 100 counter */}
      <div className="mt-5">
        <textarea
          rows={3}
          maxLength={MAX_COMMENT_LENGTH}
          value={member.comment}
          onChange={(e) => onUpdate(member.id, { comment: e.target.value })}
          placeholder="선호 포지션이나 짧은 코멘트를 적어보세요."
          aria-label={`${memberLabel} 짧은 코멘트`}
          className="block w-full resize-none min-h-[86px] rounded-2xl border px-4 py-3 text-[14px] leading-relaxed outline-none transition-colors placeholder:text-current placeholder:opacity-38 focus:ring-1 focus:ring-zinc-400/60"
          style={{
            backgroundColor: theme.commentBg,
            borderColor: theme.commentBorder,
            color: theme.textPrimary,
          }}
        />
        <div className="mt-1.5 flex justify-end">
          <span
            className="tabular-nums text-[11px] font-medium"
            style={{ color: theme.textMuted }}
          >
            {member.comment.length} / {MAX_COMMENT_LENGTH}
          </span>
        </div>
      </div>
    </article>
  );
};
