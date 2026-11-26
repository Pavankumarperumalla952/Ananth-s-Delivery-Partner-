/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Clock,
  Home,
  LogOut,
  Map,
  Package,
  User,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  AppSection,
  DeliveryOrder,
  OrderFilterTab,
  OrderStatus,
  PartnerNotification,
  PartnerProfile,
} from './types/delivery';
import {
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PARTNER_PROFILE,
} from './data/mockPartnerData';
import { ConcentricCirclesBg } from './components/SvgMotifs';
import { PartnerLogin } from './components/PartnerLogin';
import { PartnerDashboard } from './components/PartnerDashboard';
import { OrderDetailsView } from './components/OrderDetailsView';
import { HistoryStatsView } from './components/HistoryStatsView';
import { RouteMapView } from './components/RouteMapView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileView } from './components/ProfileView';
import { CallCustomerModal, NavigateRouteModal } from './components/ActionModals';

const STORAGE_KEY = 'ananth_mart_partner_state_v1';

interface StoredState {
  isSignedIn: boolean;
  profile: PartnerProfile;
  orders: DeliveryOrder[];
  notifications: PartnerNotification[];
}

function loadInitialState(): StoredState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (
        Array.isArray(parsed.orders) &&
        parsed.orders.length > 0 &&
        parsed.profile
      ) {
        return {
          isSignedIn: parsed.isSignedIn ?? true,
          profile: parsed.profile,
          orders: parsed.orders,
          notifications: Array.isArray(parsed.notifications)
            ? parsed.notifications
            : INITIAL_NOTIFICATIONS,
        };
      }
    }
  } catch {
    // Fallback cleanly to initial dataset
  }
  return {
    isSignedIn: true,
    profile: INITIAL_PARTNER_PROFILE,
    orders: INITIAL_ORDERS,
    notifications: INITIAL_NOTIFICATIONS,
  };
}

function getNextStatus(status: OrderStatus): OrderStatus | null {
  switch (status) {
    case 'new':
      return 'assigned';
    case 'assigned':
      return 'picked_up';
    case 'picked_up':
      return 'out_for_delivery';
    case 'out_for_delivery':
      return 'delivered';
    default:
      return null;
  }
}

function getStatusTransitionMessage(orderNumber: string, next: OrderStatus): string {
  switch (next) {
    case 'assigned':
      return `Order #${orderNumber} accepted and added to your pickup queue.`;
    case 'picked_up':
      return `Order #${orderNumber} marked as picked up from store.`;
    case 'out_for_delivery':
      return `Order #${orderNumber} is now out for delivery.`;
    case 'delivered':
      return `Order #${orderNumber} marked as delivered.`;
    default:
      return `Order #${orderNumber} updated.`;
  }
}

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [isSignedIn, setIsSignedIn] = useState<boolean>(initial.isSignedIn);
  const [profile, setProfile] = useState<PartnerProfile>(initial.profile);
  const [orders, setOrders] = useState<DeliveryOrder[]>(initial.orders);
  const [notifications, setNotifications] = useState<PartnerNotification[]>(
    initial.notifications
  );

  const [section, setSection] = useState<AppSection>('dashboard');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [dashboardFilter, setDashboardFilter] = useState<OrderFilterTab>('all');
  const [mobileHomeFilter, setMobileHomeFilter] = useState<OrderFilterTab>('new');
  const [ordersFilter, setOrdersFilter] = useState<OrderFilterTab>('all');
  const [ordersSearch, setOrdersSearch] = useState<string>('');

  const [callOrder, setCallOrder] = useState<DeliveryOrder | null>(null);
  const [navigateOrder, setNavigateOrder] = useState<DeliveryOrder | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    undoOrderId?: string;
    previousStatus?: OrderStatus;
  } | null>(null);

  useEffect(() => {
    try {
      const payload: StoredState = {
        isSignedIn,
        profile,
        orders,
        notifications,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [isSignedIn, profile, orders, notifications]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const deliveredTodayCount = useMemo(
    () => orders.filter((o) => o.status === 'delivered').length,
    [orders]
  );

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const handleSignIn = (partnerId: string) => {
    setProfile((prev) => ({
      ...prev,
      id: partnerId,
    }));
    setIsSignedIn(true);
    setSection('dashboard');
    setSelectedOrderId(null);
    setToast({ message: `Signed in as ${profile.name} (${partnerId}).` });
  };

  const handleSignOut = () => {
    setIsSignedIn(false);
    setSelectedOrderId(null);
  };

  const handleToggleDuty = () => {
    setProfile((prev) => {
      const nextDuty = !prev.onDuty;
      setToast({
        message: nextDuty
          ? 'You are now On duty and visible for assignments.'
          : 'You are now Off duty.',
      });
      return { ...prev, onDuty: nextDuty };
    });
  };

  const handleAdvanceStatus = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    const next = getNextStatus(target.status);
    if (!next) return;

    const prevStatus = target.status;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: next,
              deliveredAt: next === 'delivered' ? formatCurrentTime() : o.deliveredAt,
            }
          : o
      )
    );

    setToast({
      message: getStatusTransitionMessage(target.orderNumber, next),
      undoOrderId: orderId,
      previousStatus: prevStatus,
    });
  };

  const handleUndoStatus = () => {
    if (!toast?.undoOrderId || !toast.previousStatus) return;
    const { undoOrderId, previousStatus } = toast;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === undoOrderId
          ? {
              ...o,
              status: previousStatus,
              deliveredAt:
                previousStatus === 'delivered' ? o.deliveredAt : undefined,
            }
          : o
      )
    );
    setToast(null);
  };

  const handleLogCallNote = (orderId: string, note: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    setToast({
      message: `Note saved for #${target.orderNumber}: "${note}"`,
    });
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setToast({ message: 'All notifications marked as read.' });
  };

  const handleOpenNotification = (notif: PartnerNotification) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    if (notif.orderId) {
      setSelectedOrderId(notif.orderId);
      setSection('orders');
    }
  };

  const handleResetDemo = () => {
    setOrders(INITIAL_ORDERS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setProfile(INITIAL_PARTNER_PROFILE);
    setSelectedOrderId(null);
    setSection('dashboard');
    setToast({ message: 'Shift orders restored to initial queue.' });
  };

  const handleSelectSection = (nextSection: AppSection) => {
    setSelectedOrderId(null);
    setSection(nextSection);
  };

  if (!isSignedIn) {
    return (
      <PartnerLogin
        todayDeliveredCount={deliveredTodayCount}
        onSignIn={handleSignIn}
      />
    );
  }

  const sidebarLinks: {
    id: AppSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'orders', label: 'My Orders', icon: Package },
    { id: 'route_map', label: 'Route Map', icon: Map },
    { id: 'history', label: 'History', icon: Clock },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadNotifications,
    },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const mobileTabs: {
    id: AppSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'dashboard', label: 'Home', icon: Home },
    { id: 'orders', label: 'Orders', icon: Package },
    { id: 'history', label: 'History', icon: Clock },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen flex bg-[#F8F5FF] text-[#1E1338]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-[248px] shrink-0 bg-[#2E1065] px-[18px] py-7 flex-col relative overflow-hidden sticky top-0 h-screen">
        <ConcentricCirclesBg cx={40} cy={760} />

        <div className="relative flex flex-col gap-1.5 flex-1">
          {/* Logo Lockup */}
          <div className="mb-7 ml-1.5 flex items-center gap-3">
            <span className="w-11 h-11 rounded-[14px] bg-[#FACC15] text-[#2E1065] flex items-center justify-center shrink-0">
              <Package className="w-6 h-6" strokeWidth={2.2} />
            </span>
            <div>
              <div className="text-base font-extrabold text-white leading-tight">
                Ananth Mart
              </div>
              <div className="text-xs font-semibold text-[#DDD6FE]">
                Delivery Partner
              </div>
            </div>
          </div>

          {/* Nav Links */}
          {sidebarLinks.map((item) => {
            const Icon = item.icon;
            const active =
              section === item.id ||
              (selectedOrder && item.id === 'orders' && section === 'orders');

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSection(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-[18px] text-sm font-bold transition-colors text-left ${
                  active
                    ? 'bg-[#FACC15] text-[#2E1065]'
                    : 'text-[#DDD6FE] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${
                      active
                        ? 'bg-[#2E1065] text-[#FACC15]'
                        : 'bg-[#FACC15] text-[#2E1065]'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}

          <div className="flex-1" />

          {/* Bottom Partner Card */}
          <div className="bg-white/10 rounded-[20px] p-3 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectSection('profile')}
              className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
            >
              <span className="w-10 h-10 rounded-full bg-[#4C1D95] text-[#FACC15] flex items-center justify-center font-extrabold text-sm shrink-0">
                {profile.initials}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-white truncate">
                  {profile.name}
                </div>
                <div className="text-xs font-semibold text-[#FACC15]">
                  {profile.onDuty ? 'On duty' : 'Off duty'}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Log out"
              title="Log out"
              className="w-9 h-9 rounded-xl text-[#DDD6FE] hover:text-white hover:bg-white/10 flex items-center justify-center shrink-0"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 lg:px-10 lg:py-8 pb-24 lg:pb-10">
        <div className="max-w-[1200px] mx-auto">
          {selectedOrder ? (
            <OrderDetailsView
              order={selectedOrder}
              onBack={() => setSelectedOrderId(null)}
              onCall={setCallOrder}
              onNavigate={setNavigateOrder}
              onAdvanceStatus={handleAdvanceStatus}
            />
          ) : section === 'dashboard' ? (
            <>
              {/* Mobile Partner Home vs Desktop Web Dashboard share PartnerDashboard, preserving exact responsive filters */}
              <div className="lg:hidden">
                <PartnerDashboard
                  profile={profile}
                  orders={orders}
                  unreadNotifications={unreadNotifications}
                  activeFilter={mobileHomeFilter}
                  onFilterChange={setMobileHomeFilter}
                  onToggleDuty={handleToggleDuty}
                  onOpenNotifications={() => handleSelectSection('notifications')}
                  onSelectOrder={(id) => setSelectedOrderId(id)}
                  onAdvanceStatus={handleAdvanceStatus}
                  onCall={setCallOrder}
                  onNavigate={setNavigateOrder}
                  mode="dashboard"
                />
              </div>
              <div className="hidden lg:block">
                <PartnerDashboard
                  profile={profile}
                  orders={orders}
                  unreadNotifications={unreadNotifications}
                  activeFilter={dashboardFilter}
                  onFilterChange={setDashboardFilter}
                  onToggleDuty={handleToggleDuty}
                  onOpenNotifications={() => handleSelectSection('notifications')}
                  onSelectOrder={(id) => setSelectedOrderId(id)}
                  onAdvanceStatus={handleAdvanceStatus}
                  onCall={setCallOrder}
                  onNavigate={setNavigateOrder}
                  mode="dashboard"
                />
              </div>
            </>
          ) : section === 'orders' ? (
            <PartnerDashboard
              profile={profile}
              orders={orders}
              unreadNotifications={unreadNotifications}
              activeFilter={ordersFilter}
              onFilterChange={setOrdersFilter}
              onToggleDuty={handleToggleDuty}
              onOpenNotifications={() => handleSelectSection('notifications')}
              onSelectOrder={(id) => setSelectedOrderId(id)}
              onAdvanceStatus={handleAdvanceStatus}
              onCall={setCallOrder}
              onNavigate={setNavigateOrder}
              mode="orders_list"
              searchQuery={ordersSearch}
              onSearchChange={setOrdersSearch}
            />
          ) : section === 'route_map' ? (
            <RouteMapView
              orders={orders}
              onCall={setCallOrder}
              onNavigate={setNavigateOrder}
              onSelectOrder={(id) => setSelectedOrderId(id)}
            />
          ) : section === 'history' ? (
            <HistoryStatsView
              orders={orders}
              onSelectOrder={(id) => setSelectedOrderId(id)}
            />
          ) : section === 'notifications' ? (
            <NotificationsView
              notifications={notifications}
              onMarkAllRead={handleMarkAllNotificationsRead}
              onOpenNotification={handleOpenNotification}
            />
          ) : (
            <ProfileView
              profile={profile}
              deliveredToday={deliveredTodayCount}
              assignedToday={orders.length}
              onToggleDuty={handleToggleDuty}
              onResetDemo={handleResetDemo}
              onSignOut={handleSignOut}
            />
          )}
        </div>
      </main>

      {/* Mobile Floating Pill Bottom Navigation (Hidden when viewing Order Details) */}
      {!selectedOrder && (
        <nav
          aria-label="Mobile partner navigation"
          className="lg:hidden fixed bottom-4 left-4 right-4 z-40 px-2 py-2 rounded-[32px] bg-[#2E1065] flex items-center justify-between shadow-[0_12px_28px_rgba(46,16,101,0.35)]"
        >
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active =
              section === tab.id ||
              (tab.id === 'dashboard' && section === 'notifications') ||
              (tab.id === 'orders' && section === 'route_map');

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectSection(tab.id)}
                aria-label={tab.label}
                aria-current={active ? 'page' : undefined}
                className={
                  active
                    ? 'flex items-center gap-1.5 px-4.5 min-h-[48px] rounded-[24px] bg-[#FACC15] text-[#2E1065] text-[13px] font-extrabold transition-all'
                    : 'flex items-center justify-center min-w-[56px] min-h-[48px] text-[#DDD6FE] hover:text-white transition-colors'
                }
              >
                <Icon className="w-[21px] h-[21px] shrink-0" />
                {active && <span>{tab.label}</span>}
              </button>
            );
          })}
        </nav>
      )}

      {/* In-App Call & Route Modals */}
      <CallCustomerModal
        order={callOrder}
        onClose={() => setCallOrder(null)}
        onLogNote={handleLogCallNote}
      />
      <NavigateRouteModal
        order={navigateOrder}
        onClose={() => setNavigateOrder(null)}
        onAdvanceStatus={handleAdvanceStatus}
      />

      {/* Non-blocking Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 right-4 left-4 sm:left-auto sm:max-w-md z-50 bg-[#2E1065] text-white rounded-2xl px-4 py-3 shadow-2xl border border-white/15 flex items-center gap-3"
        >
          <CheckCircle2 className="w-5 h-5 text-[#FACC15] shrink-0" />
          <span className="text-xs sm:text-sm font-bold flex-1 leading-snug">
            {toast.message}
          </span>
          {toast.undoOrderId && toast.previousStatus && (
            <button
              type="button"
              onClick={handleUndoStatus}
              className="px-2.5 py-1 rounded-lg bg-[#FACC15] text-[#2E1065] text-xs font-extrabold shrink-0"
            >
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
