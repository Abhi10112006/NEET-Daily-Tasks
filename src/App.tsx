import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { AppState, CelebrationPayload, TaskCategory, TaskType } from '@/types/task';
import { formatFullDate, haptic, uid } from '@/utils/config';
import {
  createInitialState,
  exportBackup,
  loadState,
  parseBackupFile,
  saveState,
} from '@/utils/storage';
import {
  applyRolloverIfNeeded,
  completeTaskWithGamification,
  undoCompletedTaskWithGamification,
} from '@/utils/rollover';
import { triggerConfetti } from '@/utils/confetti';
import { Header, type NavSection } from '@/components/Header';
import { ProgressCard } from '@/components/ProgressCard';
import { AddTaskCard } from '@/components/AddTaskCard';
import { TaskList } from '@/components/TaskList';
import { DoneDrawer } from '@/components/DoneDrawer';
import { JourneyModal } from '@/components/JourneyModal';
import { SettingsModal } from '@/components/SettingsModal';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DonateModal } from '@/components/DonateModal';
import { CelebrationOverlay } from '@/components/CelebrationOverlay';
import { UndoDeleteBanner, type UndoBannerPayload } from '@/components/UndoDeleteBanner';
import { GlassToaster, toast } from '@/components/liquid-glass';

interface ConfirmState {
  open: boolean;
  title: string;
  body: string;
  onConfirm: (() => void) | null;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

function formatRolloverHourLabel(hour: number): string {
  if (hour === 0) return '12:00 AM';
  if (hour < 12) return `${hour}:00 AM`;
  if (hour === 12) return '12:00 PM';
  return `${hour - 12}:00 PM`;
}

export const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => {
    const initial = loadState();
    const rolled = applyRolloverIfNeeded(initial);
    return rolled.nextState;
  });

  const [activeSection, setActiveSection] = useState<NavSection>('today');
  const [donateOpen, setDonateOpen] = useState(false);
  const [celebration, setCelebration] = useState<CelebrationPayload | null>(null);
  const [undoBanner, setUndoBanner] = useState<UndoBannerPayload | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmState>({
    open: false,
    title: 'Confirm',
    body: '',
    onConfirm: null,
  });

  const confettiRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const anyOverlayOpen = donateOpen || confirmDialog.open;

  const switchSection = useCallback((next: NavSection) => {
    setDonateOpen(false);
    setActiveSection(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const notify = useCallback((message: string, kind: 'info' | 'success' = 'info') => {
    if (kind === 'success') {
      toast.success(message);
    } else {
      toast(message);
    }
  }, []);

  // Sync theme class & data-theme attribute on <html> for Tailwind v4 and Liquid Glass WebGL2 shaders
  useEffect(() => {
    const isDark = state.settings.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#090A0D' : '#F5F6F8');
    }
  }, [state.settings.theme]);

  // Block background screen touch & scroll bleed-through while any overlay modal is open
  useEffect(() => {
    const html = document.documentElement;
    if (!anyOverlayOpen) {
      html.removeAttribute('data-overlay-open');
      return;
    }

    html.setAttribute('data-overlay-open', 'true');

    const blockBackgroundTouch = (event: TouchEvent) => {
      const target = event.target as HTMLElement | null;
      const scrollContainer = target?.closest('[data-overlay-scroll], [data-glass-popup]');
      if (!scrollContainer) {
        event.preventDefault();
      }
    };

    document.addEventListener('touchmove', blockBackgroundTouch, { passive: false });
    return () => {
      html.removeAttribute('data-overlay-open');
      document.removeEventListener('touchmove', blockBackgroundTouch);
    };
  }, [anyOverlayOpen]);

  // Disable accidental double-click text selection and copy callouts outside editable inputs
  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      if (event.detail > 1 && !isEditableTarget(event.target)) {
        event.preventDefault();
      }
    };
    const onSelectStart = (event: Event) => {
      if (!isEditableTarget(event.target)) {
        event.preventDefault();
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('selectstart', onSelectStart);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('selectstart', onSelectStart);
    };
  }, []);

  // Persist to localStorage on every state update
  useEffect(() => {
    const ok = saveState(state);
    if (!ok) {
      notify('Could not save data locally. Try exporting a backup.');
    }
  }, [state, notify]);

  // Re-check automatic day rollover whenever the tab regains focus
  useEffect(() => {
    const checkRollover = () => {
      setState((prev) => {
        const result = applyRolloverIfNeeded(prev);
        if (result.message) notify(result.message);
        return result.changed ? result.nextState : prev;
      });
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') checkRollover();
    };
    window.addEventListener('focus', checkRollover);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('focus', checkRollover);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [notify]);

  // Listen for Service Worker offline-ready / backend-update events
  useEffect(() => {
    const onOfflineReady = () => notify('Saved offline — works without internet.');
    const onAppUpdated = () => notify('New update installed automatically.');
    window.addEventListener('pwa:offline-ready', onOfflineReady);
    window.addEventListener('pwa:updated', onAppUpdated);
    return () => {
      window.removeEventListener('pwa:offline-ready', onOfflineReady);
      window.removeEventListener('pwa:updated', onAppUpdated);
    };
  }, [notify]);

  const handleToggleTheme = () => {
    haptic();
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const handleAddTask = (text: string, type: TaskType, category: TaskCategory) => {
    setState((prev) => ({
      ...prev,
      tasks: [
        ...prev.tasks,
        {
          id: uid(),
          text,
          type,
          category,
          done: false,
          pendingDays: 0,
        },
      ],
    }));
  };

  const handleCompleteTask = (id: string) => {
    const result = completeTaskWithGamification(stateRef.current, id);
    if (result.xpGained === 0 && !result.fullDayAwarded) return;

    setState(result.nextState);

    if (result.celebration) {
      setCelebration(result.celebration);
      triggerConfetti(confettiRef.current);
    } else if (result.xpGained > 0) {
      toast.success(`+${result.xpGained} XP earned`, { duration: 2400 });
    }
  };

  const handleUndoTask = (id: string) => {
    setState((prev) => undoCompletedTaskWithGamification(prev, id));
    toast('Moved back to To do', { duration: 2600 });
  };

  const handleEditTask = (id: string, newText: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, text: newText } : t)),
    }));
  };

  const handleDeleteTask = (id: string) => {
    const currentTasks = stateRef.current.tasks;
    const removedIndex = currentTasks.findIndex((t) => t.id === id);
    if (removedIndex === -1) return;
    const removedTask = currentTasks[removedIndex];

    haptic();
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));

    setUndoBanner({
      id: uid(),
      title: 'Task deleted',
      description: removedTask.text,
      onUndo: () => {
        setState((prev) => {
          if (prev.tasks.some((t) => t.id === removedTask.id)) return prev;
          const restored = [...prev.tasks];
          const targetIdx = Math.min(removedIndex, restored.length);
          restored.splice(targetIdx, 0, removedTask);
          return { ...prev, tasks: restored };
        });
        toast.success('Task restored', { duration: 2200 });
      },
    });
  };

  const openConfirm = (title: string, body: string, onConfirm: () => void) => {
    setConfirmDialog({ open: true, title, body, onConfirm });
  };

  const closeConfirm = () => {
    setConfirmDialog((prev) => ({ ...prev, open: false, onConfirm: null }));
  };

  const handleClearAll = () => {
    if (stateRef.current.tasks.length === 0) return;
    openConfirm('Clear all tasks?', 'This will remove all current tasks from your list.', () => {
      const snapshot = [...stateRef.current.tasks];
      setState((prev) => ({ ...prev, tasks: [] }));
      setUndoBanner({
        id: uid(),
        title: 'All tasks cleared',
        description: `${snapshot.length} task${snapshot.length === 1 ? '' : 's'} removed`,
        onUndo: () => {
          setState((prev) => ({
            ...prev,
            tasks: prev.tasks.length === 0 ? snapshot : [...snapshot, ...prev.tasks],
          }));
          toast.success('Tasks restored', { duration: 2200 });
        },
      });
    });
  };

  const handleChangeNeetDate = (date: string) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, neetDate: date },
    }));
    toast.success(`Target exam set to ${formatFullDate(date)}`, { duration: 2800 });
  };

  const handleChangeRolloverHour = (hour: number) => {
    setState((prev) => {
      const withHour: AppState = {
        ...prev,
        settings: { ...prev.settings, rolloverHour: hour },
      };
      const rolled = applyRolloverIfNeeded(withHour);
      return rolled.nextState;
    });
    notify(`New day will start at ${formatRolloverHourLabel(hour)}.`);
  };

  const handleExport = () => {
    exportBackup(state);
    notify('Backup file downloaded.', 'success');
  };

  const handleImport = (file: File) => {
    parseBackupFile(
      file,
      (restored) => {
        setState(restored);
        switchSection('today');
        notify('Backup restored.', 'success');
      },
      () => {
        notify('That file is not a valid backup.');
      }
    );
  };

  const handleRequestReset = () => {
    openConfirm(
      'Reset all data?',
      'This will erase your tasks, streak, XP, badges, and sprint history and start fresh.',
      () => {
        setState(createInitialState());
        setCelebration(null);
        switchSection('today');
        notify('App reset to Day 1.');
      }
    );
  };

  const handleOpenDonateFromSettings = () => {
    haptic();
    setDonateOpen(true);
  };

  const todoTasks = state.tasks.filter((t) => !t.done);
  const doneTasks = state.tasks.filter((t) => t.done);

  return (
    <div className="app-canvas min-h-screen flex flex-col">
      {/* Gentle Confetti Canvas */}
      <canvas ref={confettiRef} id="confetti-canvas" />

      {/* Celebration Banner for Full Day Clears, Level Ups & Badges */}
      <CelebrationOverlay
        celebration={celebration}
        onDismiss={() => setCelebration(null)}
      />

      <Header
        activeSection={activeSection}
        theme={state.settings.theme}
        onToggleTheme={handleToggleTheme}
        onSelectToday={() => switchSection('today')}
        onOpenJourney={() => {
          haptic();
          switchSection('journey');
        }}
        onOpenSettings={() => {
          haptic();
          switchSection('settings');
        }}
      />

      <main
        aria-hidden={anyOverlayOpen || undefined}
        className={`mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 py-6 sm:py-8 transition-opacity duration-200 ${
          anyOverlayOpen ? 'pointer-events-none opacity-25' : ''
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          {activeSection === 'today' && (
            <motion.div
              key="section-today"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6 items-start"
            >
              <aside className="lg:sticky lg:top-24 min-w-0">
                <ProgressCard
                  studyDateKey={state.studyDateKey}
                  dayNumber={state.dayNumber}
                  neetDate={state.settings.neetDate}
                  theme={state.settings.theme}
                  streak={state.streak}
                  bestStreak={state.bestStreak}
                  xp={state.xp}
                  unlockedBadgesCount={state.unlockedBadgeIds.length}
                  streakSavers={state.streakSavers}
                  totalTasks={state.tasks.length}
                  doneTasks={doneTasks.length}
                  history={state.history}
                  overlayOpen={anyOverlayOpen}
                  onOpenJourney={() => {
                    haptic();
                    switchSection('journey');
                  }}
                  onOpenSettings={() => {
                    haptic();
                    switchSection('settings');
                  }}
                />
              </aside>

              <div className="space-y-6 min-w-0">
                <AddTaskCard onAddTask={handleAddTask} />

                <TaskList
                  allTasksCount={state.tasks.length}
                  todoTasks={todoTasks}
                  onCompleteTask={handleCompleteTask}
                  onEditTask={handleEditTask}
                  onDeleteTask={handleDeleteTask}
                  onClearAll={handleClearAll}
                />

                <DoneDrawer
                  doneTasks={doneTasks}
                  streak={state.streak}
                  onUndoTask={handleUndoTask}
                />
              </div>
            </motion.div>
          )}

          {activeSection === 'journey' && (
            <motion.div
              key="section-journey"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <JourneyModal
                studyDateKey={state.studyDateKey}
                neetDate={state.settings.neetDate}
                dayNumber={state.dayNumber}
                streak={state.streak}
                bestStreak={state.bestStreak}
                xp={state.xp}
                fullDaysCount={state.fullDaysCount}
                tasksCompletedTotal={state.tasksCompletedTotal}
                studyTasksCompleted={state.studyTasksCompleted}
                unlockedBadgeIds={state.unlockedBadgeIds}
                history={state.history}
              />
            </motion.div>
          )}

          {activeSection === 'settings' && (
            <motion.div
              key="section-settings"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <SettingsModal
                studyDateKey={state.studyDateKey}
                settings={state.settings}
                onToggleTheme={handleToggleTheme}
                onOpenDonate={handleOpenDonateFromSettings}
                onChangeNeetDate={handleChangeNeetDate}
                onChangeRolloverHour={handleChangeRolloverHour}
                onExport={handleExport}
                onImport={handleImport}
                onRequestReset={handleRequestReset}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Focused Utility Modals (Donate QR & Destructive Confirm) */}
      <DonateModal open={donateOpen} onClose={() => setDonateOpen(false)} />

      <ConfirmModal
        open={confirmDialog.open}
        title={confirmDialog.title}
        body={confirmDialog.body}
        onCancel={closeConfirm}
        onConfirm={() => {
          const fn = confirmDialog.onConfirm;
          closeConfirm();
          fn?.();
        }}
      />

      <UndoDeleteBanner
        payload={undoBanner}
        onDismiss={() => setUndoBanner(null)}
      />

      <GlassToaster side="bottom" align="center" title="Updates" />
    </div>
  );
};

export default App;
