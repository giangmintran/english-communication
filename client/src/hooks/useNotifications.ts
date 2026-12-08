import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLearningStore } from '@/lib/store';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/context/LanguageContext';
import { getLocalDateStr, isItemDueByDay } from '@/lib/srs';

export type NotificationCategory = 'goal' | 'review' | 'streak' | 'collection' | 'update';

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  description: string;
  timeLabel: string;
  href?: string;
  isRead: boolean;
}

const NOTIF_SYNC_EVENT = 'speakup:notifications-read-updated';

function readStoredIds(storageKey: string): string[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function useNotifications() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const {
    todayGoal,
    todayLearned,
    lastLearnedDate,
    streakDays,
    reviews,
    collectionReviews,
    collectionProgress,
    getTodayReviewProgress,
  } = useLearningStore();

  const storageKey = `speakup_read_notifications_${user?.id || 'guest'}`;
  const [readIds, setReadIds] = useState<string[]>(() => readStoredIds(storageKey));

  useEffect(() => {
    setReadIds(readStoredIds(storageKey));
  }, [storageKey]);

  useEffect(() => {
    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent<{ key: string; ids: string[] }>).detail;
      if (detail?.key === storageKey) {
        setReadIds(detail.ids);
      }
    };
    window.addEventListener(NOTIF_SYNC_EVENT, handleSync);
    return () => window.removeEventListener(NOTIF_SYNC_EVENT, handleSync);
  }, [storageKey]);

  const persistReadIds = useCallback(
    (nextIds: string[]) => {
      setReadIds(nextIds);
      try {
        localStorage.setItem(storageKey, JSON.stringify(nextIds));
        window.dispatchEvent(
          new CustomEvent(NOTIF_SYNC_EVENT, { detail: { key: storageKey, ids: nextIds } })
        );
      } catch {
        // Ignore storage quota/access errors
      }
    },
    [storageKey]
  );

  const todayStr = getLocalDateStr();
  const reviewProgress = getTodayReviewProgress(todayStr);

  const actualLearned = useMemo(() => {
    const goal = todayGoal || 20;
    if (reviewProgress) {
      if (reviewProgress.results && Object.keys(reviewProgress.results).length > 0) {
        const uniqueWords = new Set(
          Object.values(reviewProgress.results)
            .map((r: any) => r.question?.wordId || r.questionId)
            .filter(Boolean)
        );
        return Math.min(goal, uniqueWords.size);
      }
      if (reviewProgress.isCompleted && reviewProgress.wordIds?.length) {
        return Math.min(goal, reviewProgress.wordIds.length);
      }
      if (reviewProgress.answeredCount > 0) {
        return Math.min(goal, Math.ceil(reviewProgress.answeredCount / 3));
      }
      return 0;
    }
    if (lastLearnedDate === todayStr) {
      return Math.min(goal, Math.max(0, todayLearned));
    }
    return 0;
  }, [reviewProgress, lastLearnedDate, todayStr, todayGoal, todayLearned]);

  const dueReviewsCount = useMemo(() => {
    let count = 0;
    Object.values(reviews).forEach((rev) => {
      if (isItemDueByDay(rev, todayStr)) count++;
    });
    Object.values(collectionReviews).forEach((rev) => {
      if (isItemDueByDay(rev, todayStr)) count++;
    });
    if (count === 0 && reviewProgress && !reviewProgress.isCompleted) {
      const remaining = Math.max(0, reviewProgress.totalQuestions - reviewProgress.answeredCount);
      count = Math.ceil(remaining / 3);
    }
    return count;
  }, [reviews, collectionReviews, reviewProgress, todayStr]);

  const notifications = useMemo<AppNotification[]>(() => {
    const readSet = new Set(readIds);
    const items: Omit<AppNotification, 'isRead'>[] = [];
    const goal = todayGoal || 20;
    const remaining = Math.max(0, goal - actualLearned);

    if (remaining > 0) {
      items.push({
        id: `goal-pending-${todayStr}-${actualLearned}`,
        category: 'goal',
        title: t('notificationsDrawer.goalPendingTitle'),
        description: t('notificationsDrawer.goalPendingDesc', {
          remaining,
          goal,
          learned: actualLearned,
        }),
        timeLabel: t('notificationsDrawer.justNow'),
        href: '/daily/review',
      });
    } else {
      items.push({
        id: `goal-done-${todayStr}`,
        category: 'goal',
        title: t('notificationsDrawer.goalDoneTitle'),
        description: t('notificationsDrawer.goalDoneDesc', { goal }),
        timeLabel: t('notificationsDrawer.justNow'),
        href: '/daily',
      });
    }

    if (dueReviewsCount > 0) {
      items.push({
        id: `srs-due-${todayStr}-${dueReviewsCount}`,
        category: 'review',
        title: t('notificationsDrawer.dueReviewTitle', { count: dueReviewsCount }),
        description: t('notificationsDrawer.dueReviewDesc'),
        timeLabel: t('notificationsDrawer.justNow'),
        href: '/daily/review',
      });
    }

    if (streakDays > 0) {
      const studiedToday = lastLearnedDate === todayStr || actualLearned > 0;
      items.push({
        id: `streak-${todayStr}-${streakDays}-${studiedToday ? 'ok' : 'wait'}`,
        category: 'streak',
        title: t('notificationsDrawer.streakKeepTitle', { days: streakDays }),
        description: studiedToday
          ? t('notificationsDrawer.streakKeepDoneDesc')
          : t('notificationsDrawer.streakKeepPendingDesc', { days: streakDays }),
        timeLabel: t('notificationsDrawer.justNow'),
        href: '/daily',
      });
    }

    const activeCollection = Object.values(collectionProgress).find(
      (p) => p.learned_count > 0 && p.total_phrases > 0 && p.progress_percent < 100
    );
    if (activeCollection) {
      items.push({
        id: `col-resume-${activeCollection.collection_id}-${activeCollection.learned_count}`,
        category: 'collection',
        title: t('notificationsDrawer.resumeColTitle'),
        description: t('notificationsDrawer.resumeColDesc', {
          learned: activeCollection.learned_count,
          total: activeCollection.total_phrases,
        }),
        timeLabel: t('notificationsDrawer.justNow'),
        href: `/collections/${activeCollection.collection_id.replace(/^col-/, '')}`,
      });
    }

    items.push({
      id: 'dataset-ipa-bilingual-update',
      category: 'update',
      title: t('notificationsDrawer.updateTipTitle'),
      description: t('notificationsDrawer.updateTipDesc'),
      timeLabel: t('notificationsDrawer.justNow'),
      href: '/collections',
    });

    return items.map((item) => ({
      ...item,
      isRead: readSet.has(item.id),
    }));
  }, [
    readIds,
    todayGoal,
    actualLearned,
    todayStr,
    dueReviewsCount,
    streakDays,
    lastLearnedDate,
    collectionProgress,
    t,
  ]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const markAsRead = useCallback(
    (id: string) => {
      if (!readIds.includes(id)) {
        persistReadIds([...readIds, id]);
      }
    },
    [readIds, persistReadIds]
  );

  const markAllAsRead = useCallback(() => {
    const allIds = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)]));
    persistReadIds(allIds);
  }, [readIds, notifications, persistReadIds]);

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  };
}
