import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  X,
  CheckCheck,
  Target,
  RotateCcw,
  Flame,
  BookOpen,
  Sparkles,
  ChevronRight,
  CalendarCheck,
  ArrowRight,
} from 'lucide-react';
import { useTranslation } from '@/context/LanguageContext';
import { useNotifications, AppNotification, NotificationCategory } from '@/hooks/useNotifications';
import { cn } from '@/lib/utils';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenDailyPlan?: () => void;
}

const CATEGORY_STYLE: Record<
  NotificationCategory,
  { icon: React.ElementType; bg: string; text: string }
> = {
  goal: {
    icon: Target,
    bg: 'bg-blue-50 dark:bg-blue-950/60',
    text: 'text-blue-600 dark:text-blue-400',
  },
  review: {
    icon: RotateCcw,
    bg: 'bg-purple-50 dark:bg-purple-950/60',
    text: 'text-purple-600 dark:text-purple-400',
  },
  streak: {
    icon: Flame,
    bg: 'bg-amber-50 dark:bg-amber-950/60',
    text: 'text-amber-600 dark:text-amber-400',
  },
  collection: {
    icon: BookOpen,
    bg: 'bg-emerald-50 dark:bg-emerald-950/60',
    text: 'text-emerald-600 dark:text-emerald-400',
  },
  update: {
    icon: Sparkles,
    bg: 'bg-indigo-50 dark:bg-indigo-950/60',
    text: 'text-indigo-600 dark:text-indigo-400',
  },
};

export function NotificationDrawer({
  isOpen,
  onClose,
  onOpenDailyPlan,
}: NotificationDrawerProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const displayedNotifications =
    activeTab === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  const handleNotificationClick = (item: AppNotification) => {
    markAsRead(item.id);
    if (item.href) {
      onClose();
      navigate(item.href);
    }
  };

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-in Drawer from Right */}
      <aside
        className="fixed inset-y-0 right-0 w-[90vw] max-w-sm sm:max-w-md bg-white dark:bg-[#111827] shadow-2xl z-50 flex flex-col justify-between overflow-hidden border-l border-slate-100 dark:border-slate-800 animate-in slide-in-from-right duration-250"
        aria-label={t('notificationsDrawer.title')}
      >
        {/* Drawer Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                    {t('notificationsDrawer.title')}
                  </h3>
                  <span
                    className={cn(
                      'text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0',
                      unreadCount > 0
                        ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-800/50'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    )}
                  >
                    {unreadCount > 0
                      ? t('notificationsDrawer.unreadBadge', { count: unreadCount })
                      : t('notificationsDrawer.allReadBadge')}
                  </span>
                </div>
                <p className="text-xs text-slate-400 truncate">
                  {t('notificationsDrawer.subtitle')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              aria-label="Close notifications"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Filter Tabs + Mark all read */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={cn(
                  'px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer',
                  activeTab === 'all'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                )}
              >
                {t('notificationsDrawer.tabAll')} ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('unread')}
                className={cn(
                  'px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer',
                  activeTab === 'unread'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                )}
              >
                {t('notificationsDrawer.tabUnread')} ({unreadCount})
              </button>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{t('notificationsDrawer.markAllRead')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {displayedNotifications.length === 0 ? (
            <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-6 py-10 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center">
                <Bell className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                {activeTab === 'unread'
                  ? t('notificationsDrawer.emptyUnread')
                  : t('notificationsDrawer.emptyAll')}
              </p>
            </div>
          ) : (
            displayedNotifications.map((item) => {
              const style = CATEGORY_STYLE[item.category];
              const Icon = style.icon;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNotificationClick(item)}
                  className={cn(
                    'w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer group',
                    item.isRead
                      ? 'bg-white dark:bg-slate-900/50 border-slate-100 dark:border-slate-800 hover:border-slate-200 dark:hover:border-slate-700'
                      : 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-200/80 dark:border-blue-800/50 hover:border-blue-300 dark:hover:border-blue-700 shadow-2xs'
                  )}
                >
                  <div
                    className={cn(
                      'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
                      style.bg,
                      style.text
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={cn(
                          'text-xs sm:text-sm leading-snug',
                          item.isRead
                            ? 'font-semibold text-slate-700 dark:text-slate-200'
                            : 'font-bold text-slate-900 dark:text-white'
                        )}
                      >
                        {item.title}
                      </p>
                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0 mt-1.5" />
                      )}
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                        {item.timeLabel}
                      </span>
                      {item.href && (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 flex items-center gap-2.5">
          {onOpenDailyPlan && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDailyPlan();
              }}
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <CalendarCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>{t('notificationsDrawer.viewDailyPlan')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate('/daily/review');
            }}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-blue-500/20 transition-all cursor-pointer"
          >
            <span>{t('notificationsDrawer.startReview')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>
    </div>
  );
}
