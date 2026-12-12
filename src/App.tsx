import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Download, Undo2 } from 'lucide-react';
import { ControlSidebar } from './components/ControlSidebar';
import { MemberRow } from './components/MemberRow';
import {
  CHART_THEMES,
  ChartState,
  createDefaultChartState,
  FIXED_CHART_TITLE,
  MemberEntry,
  TOTAL_MEMBERS,
} from './types/chart';
import { renderChartToBlob } from './utils/exportChartPng';

const STORAGE_KEY = 'cp_lr_preference_chart_v4';

interface ToastState {
  id: number;
  message: string;
  tone: 'neutral' | 'error';
  canUndo?: boolean;
}

function loadInitialState(): ChartState {
  const fallback = createDefaultChartState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ChartState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const members = Array.isArray(parsed.members)
      ? fallback.members.map((emptyMember, idx) => {
          const saved = parsed.members?.[idx];
          if (!saved || typeof saved !== 'object') return emptyMember;
          return {
            id: emptyMember.id,
            name:
              typeof saved.name === 'string' && saved.name.trim() !== ''
                ? saved.name.slice(0, 16)
                : emptyMember.name,
            photoDataUrl:
              typeof saved.photoDataUrl === 'string' ? saved.photoDataUrl : null,
            value:
              typeof saved.value === 'number' && !Number.isNaN(saved.value)
                ? Math.max(0, Math.min(100, saved.value))
                : 50,
            comment:
              typeof saved.comment === 'string'
                ? saved.comment.slice(0, 100)
                : '',
          };
        })
      : fallback.members;

    return {
      title: FIXED_CHART_TITLE,
      subtitle: '',
      otp: typeof parsed.otp === 'string' ? parsed.otp.slice(0, 60) : fallback.otp,
      themeId: 'dustyRose',
      gaugeStyle: 'dot',
      showNumbers:
        parsed.showNumbers === undefined ? true : Boolean(parsed.showNumbers),
      showPercentage: true,
      showCenterTick: Boolean(parsed.showCenterTick),
      members: members.slice(0, TOTAL_MEMBERS),
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [state, setState] = useState<ChartState>(() => loadInitialState());
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const previousSnapshotRef = useRef<ChartState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const editorRef = useRef<HTMLElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback(
    (message: string, tone: 'neutral' | 'error' = 'neutral', canUndo = false) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), message, tone, canUndo });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, canUndo ? 4500 : 2800);
    },
    []
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [state]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const theme = CHART_THEMES[state.themeId];

  const handleUpdateState = useCallback((patch: Partial<ChartState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateMember = useCallback(
    (id: string, patch: Partial<MemberEntry>) => {
      setState((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      }));
    },
    []
  );

  const handleMoveMember = useCallback((index: number, direction: -1 | 1) => {
    setState((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.members.length) {
        return prev;
      }
      const nextMembers = [...prev.members];
      const temp = nextMembers[index];
      nextMembers[index] = nextMembers[targetIndex];
      nextMembers[targetIndex] = temp;
      return { ...prev, members: nextMembers };
    });
  }, []);

  const handleCenterAll = useCallback(() => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => ({ ...m, value: 50 })),
    }));
    showToast('모든 게이지를 중앙(50%)으로 맞췄습니다.');
  }, [showToast]);

  const handleResetAll = useCallback(() => {
    setState((prev) => {
      previousSnapshotRef.current = prev;
      return createDefaultChartState();
    });
    showToast('취향표를 초기화했습니다.', 'neutral', true);
  }, [showToast]);

  const handleUndo = useCallback(() => {
    if (!previousSnapshotRef.current) return;
    const restored = previousSnapshotRef.current;
    previousSnapshotRef.current = null;
    setState(restored);
    setToast(null);
  }, []);

  const handleDownloadPng = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const blob = await renderChartToBlob(state);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeTitle =
        state.title.trim().replace(/[\\/:*?"<>|]/g, '_') || 'cp_preference';
      link.href = url;
      link.download = `${safeTitle}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('PNG 이미지가 저장되었습니다.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : '이미지 저장 중 오류가 발생했습니다.',
        'error'
      );
    } finally {
      setIsExporting(false);
    }
  }, [isExporting, showToast, state]);

  const handleCopyPng = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
        throw new Error('이 브라우저에서는 클립보드 이미지 복사를 지원하지 않습니다.');
      }
      const blob = await renderChartToBlob(state);
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ]);
      showToast('이미지를 클립보드에 복사했습니다.');
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : '클립보드 복사에 실패했습니다. PNG 저장을 이용해주세요.',
        'error'
      );
    } finally {
      setIsExporting(false);
    }
  }, [isExporting, showToast, state]);

  const scrollToSection = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      className="min-h-screen transition-colors duration-200"
      style={{
        backgroundColor: theme.canvasBg,
        color: theme.textPrimary,
      }}
    >
      {/* 3-Zone Top Bar */}
      <header className="border-b border-[#ECE3E4] bg-white/90 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
          <a
            href="#editor"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection(editorRef);
            }}
            className="text-base font-bold tracking-tight text-[#2C2123] whitespace-nowrap shrink-0"
          >
            왼른 취향표 스튜디오
          </a>

          <nav
            aria-label="작업 도구"
            className="hidden items-center gap-6 text-xs font-medium text-[#725F62] md:flex"
          >
            <button
              type="button"
              onClick={() => scrollToSection(editorRef)}
              className="cursor-pointer transition-colors hover:text-[#2C2123] whitespace-nowrap shrink-0"
            >
              7인 편집표
            </button>
            <button
              type="button"
              onClick={() => scrollToSection(sidebarRef)}
              className="cursor-pointer transition-colors hover:text-[#2C2123] whitespace-nowrap shrink-0"
            >
              옵션 및 저장
            </button>
            <button
              type="button"
              onClick={handleCenterAll}
              className="cursor-pointer transition-colors hover:text-[#2C2123] whitespace-nowrap shrink-0"
            >
              중앙 정렬
            </button>
            <button
              type="button"
              onClick={handleResetAll}
              className="cursor-pointer transition-colors hover:text-[#2C2123] whitespace-nowrap shrink-0"
            >
              초기화
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              disabled={isExporting}
              onClick={handleDownloadPng}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#8E575E] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#7A4950] disabled:cursor-wait disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isExporting ? '저장 중...' : '이미지 저장'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_310px]">
          {/* Focal Anchor: Centered Title/Subtitle + 7 Rounded Member Cards */}
          <section
            ref={editorRef}
            id="editor"
            aria-label="7인 씨피 왼른 취향표 편집기"
            className="flex flex-col items-center"
          >
            <div className="font-chart w-full max-w-[740px]">
              {/* Fixed Title Header */}
              <div className="mb-6 text-center">
                <h1
                  className="text-2xl font-bold tracking-tight"
                  style={{ color: theme.textPrimary }}
                >
                  {FIXED_CHART_TITLE}
                </h1>
              </div>

              {/* 7 Stacked Rounded Member Cards */}
              <div className="space-y-5">
                {state.members.map((member, index) => (
                  <MemberRow
                    key={member.id}
                    index={index}
                    total={state.members.length}
                    member={member}
                    theme={theme}
                    gaugeStyle={state.gaugeStyle}
                    showNumbers={state.showNumbers}
                    showPercentage={state.showPercentage}
                    showCenterTick={state.showCenterTick}
                    onUpdate={handleUpdateMember}
                    onMove={handleMoveMember}
                    onError={(msg) => showToast(msg, 'error')}
                  />
                ))}
              </div>

              {/* Compact OTP Box */}
              <div
                className="mt-5 rounded-[20px] border px-5 py-3.5 shadow-[0_2px_14px_rgba(44,33,35,0.03)] sm:px-7"
                style={{
                  backgroundColor: theme.cardBg,
                  borderColor: theme.cardBorder,
                }}
              >
                <div className="flex items-center gap-4">
                  <label
                    htmlFor="otp-input"
                    className="shrink-0 text-sm font-bold tracking-wide"
                    style={{ color: theme.textPrimary }}
                  >
                    OTP
                  </label>
                  <input
                    id="otp-input"
                    type="text"
                    value={state.otp}
                    maxLength={60}
                    onChange={(e) => handleUpdateState({ otp: e.target.value })}
                    placeholder="최애 조합을 적어보세요."
                    className="min-w-0 flex-1 rounded-xl border px-3.5 py-2 text-sm outline-none transition-colors placeholder:text-current placeholder:opacity-38 focus:ring-1 focus:ring-[#AE6D75]/50"
                    style={{
                      backgroundColor: theme.commentBg,
                      borderColor: theme.commentBorder,
                      color: theme.textPrimary,
                    }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Right Studio Control Panel */}
          <div ref={sidebarRef}>
            <ControlSidebar
              state={state}
              isExporting={isExporting}
              onUpdateState={handleUpdateState}
              onCenterAll={handleCenterAll}
              onResetAll={handleResetAll}
              onDownloadPng={handleDownloadPng}
              onCopyPng={handleCopyPng}
            />
          </div>
        </div>
      </main>

      {/* Non-intrusive Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed right-5 bottom-5 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 text-xs font-medium shadow-md transition-all ${
            toast.tone === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-zinc-800 bg-zinc-900 text-white'
          }`}
        >
          {toast.tone === 'neutral' && (
            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          )}
          <span>{toast.message}</span>
          {toast.canUndo && previousSnapshotRef.current && (
            <button
              type="button"
              onClick={handleUndo}
              className="ml-1 flex cursor-pointer items-center gap-1 rounded-md bg-white/15 px-2 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-white/25 whitespace-nowrap"
            >
              <Undo2 className="h-3 w-3" />
              <span>되돌리기</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
