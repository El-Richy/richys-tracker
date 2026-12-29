import { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { TabBar, type TabId } from './TabBar';
import { BadgeToast } from './metrics/BadgeToast';
import { Toast } from './Toast';
import { HomePage } from '../pages/HomePage';
import { HabitsPage } from '../pages/HabitsPage';
import { TasksPage } from '../pages/TasksPage';
import { JournalPage } from '../pages/JournalPage';
import { SettingsPage } from '../pages/SettingsPage';
import { useTabSwipe } from '../hooks/useTabSwipe';
import { selectionTick } from '../lib/haptics';
import { swipeDestination, type JournalPane } from '../utils/journalSwipe';
import { consumeOverlayPop } from '../lib/overlayHistory';
import { syncReminders } from '../lib/notifications';
import { useToday } from '../hooks/useToday';
import { QuickActionsHost } from './QuickActionsHost';

interface ShellState {
  tab: TabId;
  sub: 'metrics' | null;
  /** Pantallas que hay debajo de esta: Atrás vuelve a Inicio y luego sale. */
  depth: number;
}

function shellState(): ShellState {
  const state = window.history.state as Partial<ShellState> | null;
  return { tab: state?.tab ?? 'inicio', sub: state?.sub ?? null, depth: state?.depth ?? 0 };
}

/**
 * Layout principal post-login.
 * Contiene la TabBar fija abajo y el contenido activo arriba.
 */
export function AppShell() {
  const [activeTab, setActiveTab] = useState<TabId>(() => shellState().tab);
  const [journalPane, setJournalPane] = useState<JournalPane>('journal');
  const [activeSubPage, setActiveSubPage] = useState<'metrics' | null>(() => shellState().sub);
  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePopState = () => {
      if (consumeOverlayPop()) return;
      const { tab, sub } = shellState();
      setActiveTab(tab);
      setActiveSubPage(sub);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const today = useToday();
  useEffect(() => {
    void syncReminders({ ask: true });
  }, [today]);

  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;

  const journalPaneRef = useRef(journalPane);
  journalPaneRef.current = journalPane;

  const goToTab = useCallback((tab: TabId) => {
    const { sub, depth } = shellState();
    if (tab === activeTabRef.current) {
      if (sub) window.history.back();
      return;
    }
    if (tab === 'inicio' && depth > 0) window.history.go(-depth);
    else if (depth > 0) window.history.replaceState({ tab, sub: null, depth }, '');
    else window.history.pushState({ tab, sub: null, depth: 1 }, '');
    selectionTick();
    setActiveTab(tab);
    setActiveSubPage(null);
  }, []);

  const goToSubPage = useCallback((sub: 'metrics' | null) => {
    if (!sub) {
      window.history.back();
      return;
    }
    const { depth } = shellState();
    window.history.pushState({ tab: activeTabRef.current, sub, depth: depth + 1 }, '');
    setActiveSubPage(sub);
  }, []);

  const handleTabChange = useCallback((tab: TabId) => {
    if (tab === 'journal' && journalPaneRef.current !== 'journal') {
      setJournalPane('journal');
      if (tab === activeTabRef.current) selectionTick();
    }
    goToTab(tab);
  }, [goToTab]);

  const onSwipe = useCallback((direction: -1 | 1) => {
    if (activeSubPage) {
      if (direction === -1) goToSubPage(null);
      return;
    }
    const destination = swipeDestination(activeTab, journalPane, direction);
    if (!destination) return;
    const paneChanged = destination.journalPane !== journalPane;
    const tabChanged = destination.tab !== activeTab;
    if (paneChanged) setJournalPane(destination.journalPane);
    if (tabChanged) goToTab(destination.tab);
    else if (paneChanged) selectionTick();
  }, [activeSubPage, activeTab, goToSubPage, goToTab, journalPane]);

  useTabSwipe(shellRef, onSwipe);

  return (
    <div ref={shellRef} className="min-h-screen bg-bg-primary touch-pan-y">
      {/* Badge toast global */}
      <BadgeToast />

      {/* Toast de sistema global */}
      <Toast />
      <QuickActionsHost />

      {/* Content area — pb-20 para no tapar con TabBar */}
      <AnimatePresence mode="wait">
        <motion.main
          key={activeSubPage || activeTab}
          className="pb-20"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          {activeTab === 'inicio' && (
            <HomePage onNavigate={handleTabChange} />
          )}
          {activeTab === 'tasks' && <TasksPage />}
          {activeTab === 'journal' && (
            <JournalPage filter={journalPane} onFilterChange={setJournalPane} />
          )}
          {activeTab === 'habits' && <HabitsPage />}
          {activeTab === 'settings' && (
            <SettingsPage
              activeSubPage={activeSubPage}
              onNavigateSubPage={goToSubPage}
            />
          )}
        </motion.main>
      </AnimatePresence>

      <TabBar activeTab={activeTab} onTabChange={handleTabChange} />
    </div>
  );
}


