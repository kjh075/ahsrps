import React from 'react';
import { Copy, Download, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { ChartState } from '../types/chart';

interface ControlSidebarProps {
  state: ChartState;
  isExporting: boolean;
  onUpdateState: (patch: Partial<ChartState>) => void;
  onCenterAll: () => void;
  onResetAll: () => void;
  onDownloadPng: () => void;
  onCopyPng: () => void;
}

export const ControlSidebar: React.FC<ControlSidebarProps> = ({
  state,
  isExporting,
  onUpdateState,
  onCenterAll,
  onResetAll,
  onDownloadPng,
  onCopyPng,
}) => {
  return (
    <aside className="w-full space-y-5 lg:sticky lg:top-8 lg:w-[310px] shrink-0">
      {/* Export Actions */}
      <section className="rounded-2xl border border-[#ECE3E4] bg-white p-5 shadow-[0_2px_10px_rgba(44,33,35,0.03)]">
        <h2 className="text-sm font-semibold text-[#2C2123]">이미지 내보내기</h2>
        <p className="mt-1 text-xs leading-relaxed text-[#725F62]">
          완성된 7인 취향표를 고해상도 PNG 이미지로 저장하거나 바로 복사해 공유하세요.
        </p>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={onDownloadPng}
            className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#8E575E] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#7A4950] disabled:cursor-wait disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>{isExporting ? '이미지 생성 중...' : 'PNG 이미지 저장'}</span>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={onCopyPng}
            className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E6D9DB] bg-white px-4 text-xs font-medium text-[#4E3E41] transition-colors hover:bg-[#FAF7F7] disabled:cursor-wait disabled:opacity-60 whitespace-nowrap"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>클립보드에 복사</span>
          </button>
        </div>
      </section>

      {/* Display Options */}
      <section className="rounded-2xl border border-[#ECE3E4] bg-white p-5 shadow-[0_2px_10px_rgba(44,33,35,0.03)]">
        <div className="space-y-2.5">
          <h2 className="text-sm font-semibold text-[#2C2123]">표시 옵션</h2>

          <label className="flex cursor-pointer items-center justify-between py-1 text-xs text-[#4E3E41]">
            <span>번호 표시 (01 / 07)</span>
            <input
              type="checkbox"
              checked={state.showNumbers}
              onChange={(e) => onUpdateState({ showNumbers: e.target.checked })}
              className="h-4 w-4 accent-[#8E575E] rounded cursor-pointer"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between py-1 text-xs text-[#4E3E41]">
            <span>중앙 기준선 표시</span>
            <input
              type="checkbox"
              checked={state.showCenterTick}
              onChange={(e) =>
                onUpdateState({ showCenterTick: e.target.checked })
              }
              className="h-4 w-4 accent-[#8E575E] rounded cursor-pointer"
            />
          </label>
        </div>
      </section>

      {/* Quick Tools */}
      <section className="rounded-2xl border border-[#ECE3E4] bg-white p-5 shadow-[0_2px_10px_rgba(44,33,35,0.03)]">
        <h2 className="text-sm font-semibold text-[#2C2123]">빠른 편집</h2>
        <div className="mt-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={onCenterAll}
            className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-xl border border-[#E6D9DB] bg-white px-3 text-xs font-medium text-[#4E3E41] transition-colors hover:bg-[#FAF7F7] whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#8C767A]" />
            <span>게이지 모두 중앙(50%)으로</span>
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-xl border border-[#E6D9DB] bg-white px-3 text-xs font-medium text-[#4E3E41] transition-colors hover:bg-[#FAF7F7] whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#8C767A]" />
            <span>전체 초기화</span>
          </button>
        </div>
      </section>
    </aside>
  );
};
