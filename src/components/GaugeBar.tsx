import React, { useCallback, useRef, useState } from 'react';
import { ChartTheme, GaugeStyle } from '../types/chart';

interface GaugeBarProps {
  value: number;
  onChange: (nextValue: number) => void;
  theme: ChartTheme;
  gaugeStyle: GaugeStyle;
  showPercentage: boolean;
  showCenterTick: boolean;
  memberLabel: string;
}

export const GaugeBar: React.FC<GaugeBarProps> = ({
  value,
  onChange,
  theme,
  gaugeStyle,
  showPercentage,
  showCenterTick,
  memberLabel,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [leftDraft, setLeftDraft] = useState<string | null>(null);
  const [rightDraft, setRightDraft] = useState<string | null>(null);

  const clampedValue = Math.max(0, Math.min(100, value));
  const leftRatio = Math.round(100 - clampedValue);
  const rightRatio = Math.round(clampedValue);

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = ((clientX - rect.left) / rect.width) * 100;
      const next = Math.max(0, Math.min(100, Math.round(ratio)));
      onChange(next);
    },
    [onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(Math.max(0, clampedValue - step));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(Math.min(100, clampedValue + step));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(100);
    } else if (e.key === '0' || e.key === 'Enter') {
      e.preventDefault();
      onChange(50);
    }
  };

  const handleRatioInputChange = (side: 'left' | 'right', raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 3);
    if (side === 'left') {
      setLeftDraft(digitsOnly);
    } else {
      setRightDraft(digitsOnly);
    }

    if (digitsOnly === '') return;
    const parsed = Math.min(100, Math.max(0, parseInt(digitsOnly, 10)));
    if (side === 'left') {
      onChange(100 - parsed);
      if (parseInt(digitsOnly, 10) > 100) {
        setLeftDraft('100');
      }
    } else {
      onChange(parsed);
      if (parseInt(digitsOnly, 10) > 100) {
        setRightDraft('100');
      }
    }
  };

  const commitRatioDraft = (side: 'left' | 'right') => {
    if (side === 'left') {
      if (leftDraft !== null && leftDraft !== '') {
        const parsed = Math.min(100, Math.max(0, parseInt(leftDraft, 10)));
        onChange(100 - parsed);
      }
      setLeftDraft(null);
    } else {
      if (rightDraft !== null && rightDraft !== '') {
        const parsed = Math.min(100, Math.max(0, parseInt(rightDraft, 10)));
        onChange(parsed);
      }
      setRightDraft(null);
    }
  };

  const handleRatioKeyDown = (
    side: 'left' | 'right',
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitRatioDraft(side);
      e.currentTarget.blur();
      return;
    }
    if (e.key === 'Escape') {
      if (side === 'left') setLeftDraft(null);
      else setRightDraft(null);
      e.currentTarget.blur();
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const delta = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 5 : 1);
      if (side === 'left') {
        const nextLeft = Math.min(100, Math.max(0, leftRatio + delta));
        onChange(100 - nextLeft);
        setLeftDraft(String(nextLeft));
      } else {
        const nextRight = Math.min(100, Math.max(0, rightRatio + delta));
        onChange(nextRight);
        setRightDraft(String(nextRight));
      }
    }
  };

  const centerFillLeft = Math.min(50, clampedValue);
  const centerFillWidth = Math.abs(clampedValue - 50);

  return (
    <div className="flex w-full items-center gap-3 select-none sm:gap-5">
      {/* Left end label + editable percentage */}
      <div className="flex w-14 shrink-0 flex-col items-center text-center">
        <span
          className="text-[11px] font-medium leading-tight lowercase"
          style={{ color: theme.leftRightLabel, opacity: 0.72 }}
        >
          left
        </span>
        {showPercentage && (
          <div className="mt-0.5 inline-flex items-baseline justify-center">
            <input
              type="text"
              inputMode="numeric"
              value={leftDraft !== null ? leftDraft : String(leftRatio)}
              onFocus={(e) => {
                setLeftDraft(String(leftRatio));
                e.currentTarget.select();
              }}
              onChange={(e) => handleRatioInputChange('left', e.target.value)}
              onBlur={() => commitRatioDraft('left')}
              onKeyDown={(e) => handleRatioKeyDown('left', e)}
              aria-label={`${memberLabel} left 비율 입력`}
              title="클릭해 left 비율(%) 직접 입력"
              className="tabular-nums w-[34px] rounded bg-transparent px-0.5 py-0 text-right text-[16px] font-bold leading-tight outline-none transition-colors hover:bg-black/5 focus:bg-black/5 focus:ring-1 focus:ring-zinc-400/60 sm:w-[38px] sm:text-[18px]"
              style={{ color: theme.textPrimary }}
            />
            <span
              className="text-[14px] font-bold leading-tight sm:text-[16px]"
              style={{ color: theme.textPrimary }}
            >
              %
            </span>
          </div>
        )}
      </div>

      {/* Interactive slider track */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={`${memberLabel} 왼른 게이지`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clampedValue}
        aria-valuetext={`left ${leftRatio}%, right ${rightRatio}%`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => onChange(50)}
        onKeyDown={handleKeyDown}
        title="드래그하거나 클릭해서 조절 · 더블클릭하면 50%"
        className="group relative flex h-8 flex-1 cursor-pointer touch-none items-center rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-500"
      >
        {/* Base track */}
        <div
          className="relative h-[7px] w-full overflow-hidden rounded-full transition-colors"
          style={{ backgroundColor: theme.trackBg }}
        >
          {gaugeStyle === 'center' && centerFillWidth > 0 && (
            <div
              className="absolute top-0 bottom-0 rounded-full"
              style={{
                left: `${centerFillLeft}%`,
                width: `${centerFillWidth}%`,
                backgroundColor:
                  clampedValue <= 50 ? theme.leftFill : theme.rightFill,
              }}
            />
          )}

          {gaugeStyle === 'fill' && clampedValue > 0 && (
            <div
              className="absolute top-0 bottom-0 left-0 rounded-full"
              style={{
                width: `${clampedValue}%`,
                backgroundColor: theme.accent,
              }}
            />
          )}
        </div>

        {/* Optional center 50% tick */}
        {showCenterTick && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-3.5 w-[1.5px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ backgroundColor: theme.trackCenterTick }}
          />
        )}

        {/* Original rounded-square single-dot thumb */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 flex h-[26px] w-[26px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[9px] border-2 shadow-[0_2px_6px_rgba(0,0,0,0.10)] transition-transform duration-150 group-hover:scale-110"
          style={{
            left: `${clampedValue}%`,
            backgroundColor: theme.thumbBg,
            borderColor: theme.thumbBorder,
            transform: isDragging ? 'scale(1.15)' : undefined,
          }}
        >
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: theme.thumbIcon }}
          />
        </div>
      </div>

      {/* Right end label + editable percentage */}
      <div className="flex w-14 shrink-0 flex-col items-center text-center">
        <span
          className="text-[11px] font-medium leading-tight lowercase"
          style={{ color: theme.leftRightLabel, opacity: 0.72 }}
        >
          right
        </span>
        {showPercentage && (
          <div className="mt-0.5 inline-flex items-baseline justify-center">
            <input
              type="text"
              inputMode="numeric"
              value={rightDraft !== null ? rightDraft : String(rightRatio)}
              onFocus={(e) => {
                setRightDraft(String(rightRatio));
                e.currentTarget.select();
              }}
              onChange={(e) => handleRatioInputChange('right', e.target.value)}
              onBlur={() => commitRatioDraft('right')}
              onKeyDown={(e) => handleRatioKeyDown('right', e)}
              aria-label={`${memberLabel} right 비율 입력`}
              title="클릭해 right 비율(%) 직접 입력"
              className="tabular-nums w-[34px] rounded bg-transparent px-0.5 py-0 text-right text-[16px] font-bold leading-tight outline-none transition-colors hover:bg-black/5 focus:bg-black/5 focus:ring-1 focus:ring-zinc-400/60 sm:w-[38px] sm:text-[18px]"
              style={{ color: theme.textPrimary }}
            />
            <span
              className="text-[14px] font-bold leading-tight sm:text-[16px]"
              style={{ color: theme.textPrimary }}
            >
              %
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
