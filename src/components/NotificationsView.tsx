import React from 'react';
import { Bell, CheckCheck, ChevronRight, Navigation, Package } from 'lucide-react';
import { PartnerNotification } from '../types/delivery';
import { ConcentricCirclesBg } from './SvgMotifs';

interface NotificationsViewProps {
  notifications: PartnerNotification[];
  onMarkAllRead: () => void;
  onOpenNotification: (notification: PartnerNotification) => void;
}

export function NotificationsView({
  notifications,
  onMarkAllRead,
  onOpenNotification,
}: NotificationsViewProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="flex flex-col gap-5 pb-6">
      <div className="relative overflow-hidden bg-[#4C1D95] px-5 sm:px-7 py-6 rounded-b-[32px] lg:rounded-[28px]">
        <ConcentricCirclesBg cx={420} cy={30} showAccentDot dotCx={440} dotCy={110} />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-white">Notifications</h1>
            <p className="text-xs font-semibold text-[#DDD6FE] mt-1 tabular-nums">
              {unreadCount > 0
                ? `${unreadCount} unread dispatch alerts`
                : 'All alerts reviewed'}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="h-10 px-4 rounded-full bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] text-xs font-extrabold flex items-center gap-1.5"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark all read</span>
            </button>
          )}
        </div>
      </div>

      <div className="px-5 lg:px-0 space-y-3">
        {notifications.map((notif) => (
          <button
            key={notif.id}
            type="button"
            onClick={() => onOpenNotification(notif)}
            className={`w-full text-left rounded-[24px] border p-4 sm:p-5 transition-all flex items-start gap-3.5 shadow-[0_8px_22px_rgba(76,29,149,0.06)] ${
              notif.read
                ? 'bg-white border-[#EDE9FE] hover:border-[#DDD6FE]'
                : 'bg-[#FEF9C3]/65 border-[#FACC15] hover:bg-[#FEF9C3]'
            }`}
          >
            <span
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                notif.read
                  ? 'bg-[#EDE9FE] text-[#4C1D95]'
                  : 'bg-[#4C1D95] text-[#FACC15]'
              }`}
            >
              {notif.kind === 'assignment' ? (
                <Package className="w-5 h-5" />
              ) : notif.kind === 'route' ? (
                <Navigation className="w-5 h-5" />
              ) : (
                <Bell className="w-5 h-5" />
              )}
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-[#1E1338]">
                  {notif.title}
                </span>
                <span className="text-[11px] font-semibold text-[#6B6488] shrink-0 tabular-nums">
                  {notif.timestamp}
                </span>
              </div>
              <p className="text-xs sm:text-[13px] font-medium text-[#6B6488] mt-1 leading-relaxed">
                {notif.message}
              </p>
            </div>
            {notif.orderId && (
              <ChevronRight className="w-4 h-4 text-[#4C1D95] shrink-0 self-center" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
