import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { AppState, TaskCategory, TaskType } from '@/types/task';
import { haptic, uid } from '@/utils/config';
import {
  createInitialState,
  exportBackup,
  loadState,
  parseBackupFile,
  saveState,
} from '@/utils/storage';
import { applyCompletionAwardIfNeeded, applyRolloverIfNeeded } from '@/utils/rollover';
import { triggerConfetti } from '@/utils/confetti';
import { Header } from '@/components/Header';
import { ProgressCard } from '@/components/ProgressCard';
import { AddTaskCard } from '@/components/AddTaskCard';
import { TaskList } from '@/components/TaskList';
import { DoneDrawer } from '@/components/DoneDrawer';
import { JourneyModal } from '@/components/JourneyModal';
import { SettingsModal } from '@/components/SettingsModal';
import { ConfirmModal } from '@/components/ConfirmModal';
import { DonateModal } from '@/components/DonateModal';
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

export const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => {
    const initial = loadState();
    const rolled = applyRolloverIfNeeded(initial);
    return rolled.nextState;
  });

  const [journeyOpen, setJourneyOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmState>({
    open: false,
    title: 'Confirm',
    body: '',
    onConfirm: null,
  });

  const confettiRef = useRef<HTMLCanvasElement | null>(null);
  const anyOverlayOpen = journeyOpen || settingsOpen || donateOpen || confirmDialog.open;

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
      const scrollContainer = target?.closest('[data-overlay-scroll]');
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
    setState((prev) => {
      const updated: AppState = {
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, done: true } : t)),
      };
      const award = applyCompletionAwardIfNeeded(updated);
      if (award.awarded) {
        if (award.message) notify(award.message, 'success');
        triggerConfetti(confettiRef.current);
      }
      return award.nextState;
    });
  };

  const handleUndoTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, done: false } : t)),
    }));
  };

  const handleEditTask = (id: string, newText: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, text: newText } : t)),
    }));
  };

  const handleDeleteTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  };

  const openConfirm = (title: string, body: string, onConfirm: () => void) => {
    setConfirmDialog({ open: true, title, body, onConfirm });
  };

  const closeConfirm = () => {
    setConfirmDialog((prev) => ({ ...prev, open: false, onConfirm: null }));
  };

  const handleClearAll = () => {
    if (state.tasks.length === 0) return;
    openConfirm('Clear all tasks?', 'This will remove all current tasks from your list.', () => {
      setState((prev) => ({ ...prev, tasks: [] }));
      notify('All tasks cleared.');
    });
  };

  const handleChangeNeetDate = (date: string) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, neetDate: date },
    }));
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
    notify(`New day will start at ${hour}:00.`);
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
        setSettingsOpen(false);
        notify('Backup restored.', 'success');
      },
      () => {
        notify('That file is not a valid backup.');
      }
    );
  };

  const handleRequestReset = () => {
    setSettingsOpen(false);
    openConfirm(
      'Reset all data?',
      'This will erase your tasks, streak, and 100-day history and start fresh.',
      () => {
        setState(createInitialState());
        notify('App reset to Day 1.');
      }
    );
  };

  const handleOpenDonateFromSettings = () => {
    haptic();
    setSettingsOpen(false);
    // Let Settings exit cleanly before rising the Liquid Glass Donate dialog
    window.setTimeout(() => {
      setDonateOpen(true);
    }, 170);
  };

  const todoTasks = state.tasks.filter((t) => !t.done);
  const doneTasks = state.tasks.filter((t) => t.done);
  const activeSection = settingsOpen || donateOpen ? 'settings' : journeyOpen ? 'journey' : 'today';

  return (
    <div className="app-canvas min-h-screen flex flex-col">
      {/* Gentle Confetti Canvas */}
      <canvas ref={confettiRef} id="confetti-canvas" />

      <Header
        activeSection={activeSection}
        theme={state.settings.theme}
        onToggleTheme={handleToggleTheme}
        onSelectToday={() => {
          setJourneyOpen(false);
          setSettingsOpen(false);
          setDonateOpen(false);
        }}
        onOpenJourney={() => {
          haptic();
          setSettingsOpen(false);
          setDonateOpen(false);
          setJourneyOpen(true);
        }}
        onOpenSettings={() => {
          haptic();
          setJourneyOpen(false);
          setDonateOpen(false);
          setSettingsOpen(true);
        }}
      />

      <main
        aria-hidden={anyOverlayOpen || undefined}
        className={`mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-6 items-start transition-opacity duration-200 ${
          anyOverlayOpen ? 'pointer-events-none opacity-25' : ''
        }`}
      >
        <aside className="lg:sticky lg:top-24 min-w-0">
          <ProgressCard
            studyDateKey={state.studyDateKey}
            dayNumber={state.dayNumber}
            neetDate={state.settings.neetDate}
            theme={state.settings.theme}
            streak={state.streak}
            streakSavers={state.streakSavers}
            totalTasks={state.tasks.length}
            doneTasks={doneTasks.length}
            history={state.history}
            overlayOpen={anyOverlayOpen}
            onOpenJourney={() => {
              haptic();
              setJourneyOpen(true);
            }}
            onOpenSettings={() => {
              haptic();
              setSettingsOpen(true);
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

          <DoneDrawer doneTasks={doneTasks} onUndoTask={handleUndoTask} />
        </div>
      </main>

      {/* Modals & Liquid Glass Toaster */}
      <JourneyModal
        open={journeyOpen}
        dayNumber={state.dayNumber}
        streak={state.streak}
        history={state.history}
        onClose={() => setJourneyOpen(false)}
      />

      <SettingsModal
        open={settingsOpen}
        settings={state.settings}
        onClose={() => setSettingsOpen(false)}
        onToggleTheme={handleToggleTheme}
        onOpenDonate={handleOpenDonateFromSettings}
        onChangeNeetDate={handleChangeNeetDate}
        onChangeRolloverHour={handleChangeRolloverHour}
        onExport={handleExport}
        onImport={handleImport}
        onRequestReset={handleRequestReset}
      />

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

      <GlassToaster side="bottom" align="center" title="Updates" />
    </div>
  );
};

export default App;
