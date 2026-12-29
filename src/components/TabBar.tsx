import { useRef, type MouseEvent, type PointerEvent } from 'react';
import { tabIndexFromClientX } from '../utils/swipeAxis';
import { Icon, type IconName } from './ui/Icon';

export type TabId = 'inicio' | 'tasks' | 'journal' | 'habits' | 'settings';

interface Tab {
  id: TabId;
  label: string;
  icon: IconName;
}

const TABS: Tab[] = [
  { id: 'inicio', label: 'Hoy', icon: 'sol' },
  { id: 'tasks', label: 'Tareas', icon: 'lista' },
  { id: 'journal', label: 'Diario', icon: 'libro' },
  { id: 'habits', label: 'Hábitos', icon: 'lazo' },
  { id: 'settings', label: 'Ajustes', icon: 'ajustes' },
];

export const TAB_ORDER: TabId[] = TABS.map((tab) => tab.id);

const DRAG_THRESHOLD_PX = 8;

interface TabBarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

export function TabBar({ activeTab, onTabChange }: TabBarProps) {
  const pillRef = useRef<HTMLDivElement>(null);
  const scrubRef = useRef({
    pointerId: null as number | null,
    startX: 0,
    dragging: false,
    suppressClick: false,
  });

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    scrubRef.current.pointerId = event.pointerId;
    scrubRef.current.startX = event.clientX;
    scrubRef.current.dragging = false;
    scrubRef.current.suppressClick = false;
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const scrub = scrubRef.current;
    if (scrub.pointerId !== event.pointerId) return;
    const pill = pillRef.current;
    if (!pill) return;
    if (!scrub.dragging && Math.abs(event.clientX - scrub.startX) > DRAG_THRESHOLD_PX) {
      scrub.dragging = true;
      // Solo al arrastrar: capturar desde el toque desvía el clic del ratón a la barra.
      try {
        pill.setPointerCapture(event.pointerId);
      } catch {
        // Capture is best-effort; scrub still works while the pointer stays on the pill.
      }
    }
    if (!scrub.dragging) return;
    if (event.cancelable) event.preventDefault();
    const idx = tabIndexFromClientX(event.clientX, pill.getBoundingClientRect(), TAB_ORDER.length);
    const next = TAB_ORDER[idx];
    if (next !== activeTab) onTabChange(next);
  }

  function endScrub(event: PointerEvent<HTMLDivElement>) {
    const scrub = scrubRef.current;
    if (scrub.pointerId !== event.pointerId) return;
    if (scrub.dragging) scrub.suppressClick = true;
    scrub.pointerId = null;
    scrub.dragging = false;
  }

  function handleClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (!scrubRef.current.suppressClick) return;
    scrubRef.current.suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pointer-events-none"
      style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
    >
      <div
        ref={pillRef}
        role="tablist"
        aria-label="Navegación"
        data-no-swipe
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endScrub}
        onPointerCancel={endScrub}
        onClickCapture={handleClickCapture}
        className="glass relative isolate grid w-full max-w-[400px] grid-cols-5 rounded-full p-1.5 pointer-events-auto touch-none"
      >
        <span
          aria-hidden="true"
          className="slider inset-y-1.5 left-1.5 -z-10 w-[calc((100%-12px)/5)]"
          style={{ translate: `${TAB_ORDER.indexOf(activeTab) * 100}% 0` }}
        />
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={tab.label}
              onClick={() => onTabChange(tab.id)}
              className={`grid min-h-[52px] content-center justify-items-center gap-px rounded-full text-[13px] font-medium leading-tight transition-colors max-[359px]:text-[11px] ${
                isActive ? 'text-text-primary' : 'text-text-secondary'
              }`}
            >
              <span className={isActive ? 'text-accent-soft' : ''}><Icon name={tab.icon} /></span>
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
