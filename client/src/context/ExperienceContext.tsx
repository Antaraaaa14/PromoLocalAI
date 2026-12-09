import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from './AuthContext';
import {
  SoundEventType,
  bindUserInteractionForAudio,
  getHapticsEnabled,
  getSoundEnabled,
  playFeedbackSound,
  setHapticsEnabledPref,
  setSoundEnabledPref,
  triggerHapticFeedback,
} from '../utils/feedback';

export type NotificationTone = 'success' | 'warning' | 'error' | 'info';

export interface WorkspaceNotification {
  id: string;
  dedupeKey: string;
  title: string;
  message: string;
  tone: NotificationTone;
  linkTo?: string;
  timestamp: string;
}

export interface WorkflowCelebration {
  id: string;
  event: SoundEventType;
  tone: NotificationTone;
  title: string;
  subtitle: string;
}

interface ExperienceContextValue {
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  hapticsEnabled: boolean;
  setHapticsEnabled: (enabled: boolean) => void;
  notifications: WorkspaceNotification[];
  toasts: WorkspaceNotification[];
  celebration: WorkflowCelebration | null;
  dismissNotification: (id: string) => void;
  dismissToast: (id: string) => void;
  clearCelebration: () => void;
  triggerWorkflowEvent: (params: {
    event: SoundEventType;
    tone: NotificationTone;
    title: string;
    message: string;
    dedupeKey?: string;
    linkTo?: string;
    showCelebration?: boolean;
  }) => void;
}

const ExperienceContext = createContext<ExperienceContextValue | undefined>(undefined);

export function ExperienceProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [soundEnabled, setSoundState] = useState<boolean>(() => getSoundEnabled());
  const [hapticsEnabled, setHapticsState] = useState<boolean>(() => getHapticsEnabled());
  const [notifications, setNotifications] = useState<WorkspaceNotification[]>([]);
  const [toasts, setToasts] = useState<WorkspaceNotification[]>([]);
  const [celebration, setCelebration] = useState<WorkflowCelebration | null>(null);

  useEffect(() => {
    bindUserInteractionForAudio();
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setSoundState(enabled);
    setSoundEnabledPref(enabled);
    if (enabled) {
      playFeedbackSound('notification', true);
    }
  }, []);

  const setHapticsEnabled = useCallback((enabled: boolean) => {
    setHapticsState(enabled);
    setHapticsEnabledPref(enabled);
    if (enabled) {
      triggerHapticFeedback('notification');
    }
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearCelebration = useCallback(() => {
    setCelebration(null);
  }, []);

  const pushNotification = useCallback(
    (item: Omit<WorkspaceNotification, 'id' | 'timestamp'>, showToast = true) => {
      const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const entry: WorkspaceNotification = {
        ...item,
        id,
        timestamp: new Date().toISOString(),
      };

      setNotifications((prev) => {
        const filtered = prev.filter((n) => n.dedupeKey !== item.dedupeKey);
        return [entry, ...filtered].slice(0, 12);
      });

      if (showToast) {
        setToasts((prev) => {
          const filtered = prev.filter((t) => t.dedupeKey !== item.dedupeKey);
          return [entry, ...filtered].slice(0, 3);
        });
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 4600);
      }
    },
    []
  );

  // Sync genuine workspace alerts from live backend metrics on authenticated session start
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setToasts([]);
      setCelebration(null);
      return;
    }

    let cancelled = false;
    apiRequest<{
      metrics: {
        pendingApprovals: number;
        offersExpiringSoon: number;
      };
    }>('/dashboard/summary')
      .then((res) => {
        if (cancelled || !res?.metrics) return;
        if (res.metrics.pendingApprovals > 0) {
          pushNotification(
            {
              dedupeKey: `pending-approvals-${res.metrics.pendingApprovals}`,
              title: 'Pending Approval Queue',
              message: `${res.metrics.pendingApprovals} localized campaign(s) awaiting branch review.`,
              tone: 'warning',
              linkTo: '/approvals',
            },
            false
          );
        }
        if (res.metrics.offersExpiringSoon > 0) {
          pushNotification(
            {
              dedupeKey: `expiring-offers-${res.metrics.offersExpiringSoon}`,
              title: 'Expiring Offers Alert',
              message: `${res.metrics.offersExpiringSoon} approved offer(s) expire within 7 days.`,
              tone: 'info',
              linkTo: '/offers',
            },
            false
          );
        }
      })
      .catch(() => {
        // Silent fallback if dashboard summary is unavailable
      });

    return () => {
      cancelled = true;
    };
  }, [user, pushNotification]);

  const triggerWorkflowEvent = useCallback(
    ({
      event,
      tone,
      title,
      message,
      dedupeKey,
      linkTo,
      showCelebration = true,
    }: {
      event: SoundEventType;
      tone: NotificationTone;
      title: string;
      message: string;
      dedupeKey?: string;
      linkTo?: string;
      showCelebration?: boolean;
    }) => {
      if (soundEnabled) {
        playFeedbackSound(event);
      }
      if (hapticsEnabled) {
        triggerHapticFeedback(event);
      }

      pushNotification(
        {
          dedupeKey: dedupeKey || `${event}-${title}`,
          title,
          message,
          tone,
          linkTo,
        },
        true
      );

      if (showCelebration) {
        const celebId = `celeb-${Date.now()}`;
        setCelebration({
          id: celebId,
          event,
          tone,
          title,
          subtitle: message,
        });
        setTimeout(() => {
          setCelebration((curr) => (curr?.id === celebId ? null : curr));
        }, 3200);
      }
    },
    [soundEnabled, hapticsEnabled, pushNotification]
  );

  return (
    <ExperienceContext.Provider
      value={{
        soundEnabled,
        setSoundEnabled,
        hapticsEnabled,
        setHapticsEnabled,
        notifications,
        toasts,
        celebration,
        dismissNotification,
        dismissToast,
        clearCelebration,
        triggerWorkflowEvent,
      }}
    >
      {children}
    </ExperienceContext.Provider>
  );
}

export function useExperience() {
  const ctx = useContext(ExperienceContext);
  if (!ctx) {
    throw new Error('useExperience must be used inside ExperienceProvider');
  }
  return ctx;
}
