import React, { useMemo } from 'react';
import {
  Bell,
  Check,
  Clock,
  MapPin,
  Navigation,
  Package,
  Phone,
  Search,
  Send,
  XCircle,
} from 'lucide-react';
import {
  DeliveryOrder,
  OrderFilterTab,
  OrderStatus,
  PartnerProfile,
} from '../types/delivery';
import { WEEKLY_HISTORY_DAYS } from '../data/mockPartnerData';
import {
  CircularProgressRing,
  ConcentricCirclesBg,
  RouteMapGraphic,
} from './SvgMotifs';

interface PartnerDashboardProps {
  profile: PartnerProfile;
  orders: DeliveryOrder[];
  unreadNotifications: number;
  activeFilter: OrderFilterTab;
  onFilterChange: (tab: OrderFilterTab) => void;
  onToggleDuty: () => void;
  onOpenNotifications: () => void;
  onSelectOrder: (orderId: string) => void;
  onAdvanceStatus: (orderId: string) => void;
  onCall: (order: DeliveryOrder) => void;
  onNavigate: (order: DeliveryOrder) => void;
  mode: 'dashboard' | 'orders_list';
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

function getStatusPillStyle(status: OrderStatus): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'new':
      return { label: 'NEW', classes: 'bg-[#FACC15] text-[#2E1065]' };
    case 'assigned':
      return { label: 'ASSIGNED', classes: 'bg-[#EDE9FE] text-[#4C1D95]' };
    case 'picked_up':
      return { label: 'PICKED UP', classes: 'bg-[#DDD6FE] text-[#2E1065]' };
    case 'out_for_delivery':
      return {
        label: 'OUT FOR DELIVERY',
        classes: 'bg-[#2E1065] text-[#FACC15]',
      };
    case 'delivered':
      return { label: 'DELIVERED', classes: 'bg-[#FEF9C3] text-[#2E1065]' };
    case 'cancelled':
      return { label: 'CANCELLED', classes: 'bg-red-100 text-red-700' };
  }
}

function getPrimaryActionText(status: OrderStatus): string | null {
  switch (status) {
    case 'new':
      return 'Accept Order';
    case 'assigned':
      return 'Picked Up';
    case 'picked_up':
      return 'Start Delivery';
    case 'out_for_delivery':
      return 'Mark as Delivered';
    default:
      return null;
  }
}

export function PartnerDashboard({
  profile,
  orders,
  unreadNotifications,
  activeFilter,
  onFilterChange,
  onToggleDuty,
  onOpenNotifications,
  onSelectOrder,
  onAdvanceStatus,
  onCall,
  onNavigate,
  mode,
  searchQuery = '',
  onSearchChange,
}: PartnerDashboardProps) {
  const stats = useMemo(() => {
    const delivered = orders.filter((o) => o.status === 'delivered');
    const outForDelivery = orders.filter((o) => o.status === 'out_for_delivery');
    const newOrders = orders.filter((o) => o.status === 'new');
    const assigned = orders.filter(
      (o) => o.status === 'assigned' || o.status === 'picked_up'
    );
    const pending = orders.filter(
      (o) =>
        o.status === 'new' ||
        o.status === 'assigned' ||
        o.status === 'picked_up'
    );
    const cancelled = orders.filter((o) => o.status === 'cancelled');

    const totalAssigned = orders.length;
    const deliveredCount = delivered.length;
    const pct =
      totalAssigned > 0 ? Math.round((deliveredCount / totalAssigned) * 100) : 0;

    const morningCount = delivered.filter((o) => o.slot === 'morning').length;
    const afternoonCount = delivered.filter((o) => o.slot === 'afternoon').length;
    const eveningCount = delivered.filter((o) => o.slot === 'evening').length;

    const leftToComplete = totalAssigned - deliveredCount - cancelled.length;

    return {
      totalAssigned,
      deliveredCount,
      pct,
      morningCount,
      afternoonCount,
      eveningCount,
      outForDeliveryCount: outForDelivery.length,
      pendingCount: pending.length,
      cancelledCount: cancelled.length,
      newCount: newOrders.length,
      assignedCount: assigned.length,
      leftToComplete,
    };
  }, [orders]);

  const activeWidgetOrder = useMemo(() => {
    return (
      orders.find((o) => o.status === 'out_for_delivery') ||
      orders.find((o) => o.status === 'picked_up') ||
      orders.find((o) => o.status === 'assigned') ||
      orders.find((o) => o.status === 'new') ||
      null
    );
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesTab =
        activeFilter === 'all'
          ? true
          : activeFilter === 'assigned'
          ? o.status === 'assigned' || o.status === 'picked_up'
          : o.status === activeFilter;

      const matchesSearch =
        !q ||
        o.customerName.toLowerCase().includes(q) ||
        o.orderNumber.includes(q) ||
        o.dropAddress.toLowerCase().includes(q);

      return matchesTab && matchesSearch;
    });
  }, [orders, activeFilter, searchQuery]);

  const weekDays = useMemo(
    () =>
      WEEKLY_HISTORY_DAYS.map((d) =>
        d.isToday ? { ...d, count: stats.deliveredCount } : d
      ),
    [stats.deliveredCount]
  );
  const weekTotal = useMemo(
    () => weekDays.reduce((sum, d) => sum + d.count, 0),
    [weekDays]
  );
  const maxWeek = Math.max(14, ...weekDays.map((d) => d.count));

  const filterPills: { id: OrderFilterTab; label: string }[] = [
    ...(mode === 'orders_list'
      ? [{ id: 'all' as const, label: `All · ${orders.length}` }]
      : [{ id: 'all' as const, label: 'All' }]),
    {
      id: 'new',
      label: stats.newCount > 0 ? `New · ${stats.newCount}` : 'New',
    },
    { id: 'assigned', label: 'Assigned' },
    { id: 'out_for_delivery', label: 'Out for delivery' },
    { id: 'delivered', label: 'Delivered' },
  ];

  // If mode === 'orders_list', render focused Orders Queue view across mobile & desktop
  if (mode === 'orders_list') {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <div className="relative overflow-hidden bg-[#4C1D95] px-5 sm:px-7 py-6 rounded-b-[32px] lg:rounded-[28px]">
          <ConcentricCirclesBg cx={400} cy={30} showAccentDot dotCx={420} dotCy={110} />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-white">My Orders</h1>
              <p className="text-xs font-semibold text-[#DDD6FE] mt-1 tabular-nums">
                {stats.leftToComplete} active deliveries remaining · {stats.deliveredCount} completed
              </p>
            </div>
            {onSearchChange && (
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#DDD6FE] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search order #, name, address"
                  aria-label="Search assigned orders"
                  className="w-full h-11 pl-10 pr-4 rounded-full bg-white/15 border border-white/20 text-sm font-semibold text-white placeholder:text-[#DDD6FE] focus:outline-none focus:bg-white/20"
                />
              </div>
            )}
          </div>
        </div>

        {/* Filter Pills */}
        <div className="px-5 lg:px-0 flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {filterPills.map((pill) => {
            const active = activeFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => onFilterChange(pill.id)}
                className={`min-h-[42px] px-4 rounded-full text-[13px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#4C1D95] text-white'
                    : 'bg-white text-[#4C1D95] border border-[#DDD6FE] hover:bg-[#EDE9FE]/50'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* Orders List Grid */}
        <div className="px-5 lg:px-0 grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredOrders.length === 0 ? (
            <div className="md:col-span-2 bg-white border border-[#EDE9FE] rounded-[28px] p-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#EDE9FE] text-[#4C1D95] mx-auto flex items-center justify-center mb-3">
                <Package className="w-6 h-6" />
              </div>
              <div className="text-base font-extrabold text-[#1E1338]">
                No orders in this filter
              </div>
              <p className="text-xs font-medium text-[#6B6488] mt-1">
                Try switching tabs or clearing your search query.
              </p>
            </div>
          ) : (
            filteredOrders.map((order) => {
              const badge = getStatusPillStyle(order.status);
              const actionText = getPrimaryActionText(order.status);
              const totalItems = order.items.reduce((s, it) => s + it.quantity, 0);

              return (
                <div
                  key={order.id}
                  className="bg-white border border-[#EDE9FE] rounded-[28px] p-4 sm:p-5 shadow-[0_10px_28px_rgba(76,29,149,0.08)] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="w-10 h-10 rounded-full bg-[#4C1D95] text-[#FACC15] flex items-center justify-center font-extrabold text-sm shrink-0">
                        {order.initials}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-[15px] font-extrabold text-[#1E1338] truncate">
                          {order.customerName}
                        </div>
                        <div className="text-xs font-semibold text-[#6B6488] tabular-nums">
                          #{order.orderNumber} · {order.placedAt}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold whitespace-nowrap ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex gap-3 mt-3">
                      <div className="flex flex-col items-center pt-1">
                        <span className="w-3 h-3 rounded-[4px] bg-[#4C1D95]" />
                        <span className="flex-1 border-l-2 border-dashed border-[#C4B5FD] my-1" />
                        <MapPin className="w-4 h-4 text-[#6D28D9]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-bold text-[#6B6488]">
                          PICKUP
                        </div>
                        <div className="text-[13px] font-bold text-[#1E1338] truncate">
                          {order.pickupLocation}
                        </div>
                        <div className="text-[11px] font-bold text-[#6B6488] mt-2">
                          DROP
                        </div>
                        <div className="text-[13px] font-bold text-[#1E1338]">
                          {order.dropAddress}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      <span className="px-2.5 py-1 rounded-full bg-[#F8F5FF] border border-[#EDE9FE] text-[11px] font-extrabold text-[#4C1D95] tabular-nums">
                        {totalItems} {totalItems === 1 ? 'item' : 'items'}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#F8F5FF] border border-[#EDE9FE] text-[11px] font-extrabold text-[#4C1D95]">
                        {order.paymentStatus}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-[#F8F5FF] border border-[#EDE9FE] text-[11px] font-extrabold text-[#4C1D95] tabular-nums">
                        {order.distanceKm.toFixed(1)} km
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2.5 pt-1">
                    {actionText && (
                      <button
                        type="button"
                        onClick={() => onAdvanceStatus(order.id)}
                        className="flex-[1.3] h-12 rounded-full bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-[0_6px_16px_rgba(250,204,21,0.4)]"
                      >
                        <Check className="w-4 h-4" strokeWidth={2.5} />
                        <span>{actionText}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectOrder(order.id)}
                      className="flex-1 h-12 rounded-full bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#4C1D95] text-sm font-extrabold flex items-center justify-center"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // Dashboard / Partner Home View
  return (
    <div className="flex flex-col pb-6">
      {/* MOBILE HEADER (< lg) */}
      <div className="lg:hidden relative overflow-hidden bg-[#4C1D95] px-5 pt-7 pb-20 rounded-b-[36px]">
        <ConcentricCirclesBg cx={340} cy={20} showAccentDot dotCx={368} dotCy={118} />
        <div className="relative flex items-start justify-between gap-3">
          <div>
            <div className="text-[13px] font-semibold text-[#DDD6FE]">
              Thursday, 26 Nov
            </div>
            <h1 className="text-[26px] font-extrabold text-white mt-0.5 leading-tight">
              Hi, {profile.name}
            </h1>
            <button
              type="button"
              onClick={onToggleDuty}
              className={`inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                profile.onDuty
                  ? 'bg-[rgba(250,204,21,0.16)] text-[#FACC15]'
                  : 'bg-white/15 text-[#DDD6FE]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  profile.onDuty ? 'bg-[#FACC15]' : 'bg-[#DDD6FE]'
                }`}
              />
              <span>{profile.onDuty ? 'On duty' : 'Off duty'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`Notifications, ${unreadNotifications} new`}
            className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center relative shrink-0"
          >
            <Bell className="w-[22px] h-[22px]" />
            {unreadNotifications > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#FACC15] border-2 border-[#4C1D95]" />
            )}
          </button>
        </div>
      </div>

      {/* DESKTOP TOP HEADER (lg:) */}
      <div className="hidden lg:flex items-center justify-between flex-wrap gap-4 mb-6">
        <div>
          <h1 className="text-[30px] font-extrabold text-[#1E1338] leading-tight">
            Welcome back, {profile.name}
          </h1>
          <p className="text-sm font-semibold text-[#6B6488] mt-0.5 tabular-nums">
            Thursday, 26 Nov · {stats.leftToComplete} deliveries left to complete
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleDuty}
            className="bg-white border border-[#EDE9FE] shadow-[0_10px_28px_rgba(76,29,149,0.08)] flex items-center gap-2 px-4 py-2.5 rounded-full text-[13px] font-extrabold text-[#4C1D95] hover:bg-[#EDE9FE]/40 transition-colors"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                profile.onDuty ? 'bg-[#FACC15]' : 'bg-[#6B6488]'
              }`}
            />
            <span>{profile.onDuty ? 'On duty' : 'Off duty'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={`Notifications, ${unreadNotifications} new`}
            className="w-11 h-11 rounded-full bg-white border border-[#EDE9FE] shadow-[0_10px_28px_rgba(76,29,149,0.08)] text-[#4C1D95] flex items-center justify-center relative hover:bg-[#EDE9FE]/40 transition-colors"
          >
            <Bell className="w-[22px] h-[22px]" />
            {unreadNotifications > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-[#FACC15] border-2 border-white" />
            )}
          </button>
        </div>
      </div>

      {/* HERO ROW: Yellow Today's Deliveries Card + KPI Grid */}
      <div className="px-5 lg:px-0 -mt-14 lg:mt-0 flex flex-col lg:flex-row gap-3.5 lg:gap-5 relative z-10">
        {/* Yellow Deliveries Hero Card */}
        <div className="lg:flex-[1.25] bg-[#FACC15] rounded-[30px] lg:rounded-[32px] p-[18px] lg:p-[26px] text-[#2E1065] relative overflow-hidden shadow-[0_14px_30px_rgba(250,204,21,0.4)]">
          <span
            aria-hidden="true"
            className="absolute -right-12 -top-12 w-36 h-36 lg:w-56 lg:h-56 rounded-full bg-[rgba(46,16,101,0.07)]"
          />
          <div className="relative flex items-center justify-between gap-3">
            <div>
              <div className="text-sm lg:text-base font-bold">
                Today&apos;s Deliveries
              </div>
              <div className="flex items-baseline gap-2 lg:gap-2.5">
                <span className="text-[64px] lg:text-[96px] font-extrabold leading-[1.05] tabular-nums">
                  {stats.deliveredCount}
                </span>
                <span className="text-lg lg:text-[22px] font-bold">Orders</span>
              </div>
              <div className="text-xs lg:text-sm font-semibold tabular-nums">
                {stats.deliveredCount} of {stats.totalAssigned} assigned today
              </div>
            </div>

            <div className="hidden lg:block">
              <CircularProgressRing percentage={stats.pct} size={130} />
            </div>
            <div className="lg:hidden">
              <CircularProgressRing percentage={stats.pct} size={88} />
            </div>
          </div>

          <div className="relative flex gap-2 lg:gap-2.5 mt-3.5 lg:mt-4.5">
            {[
              { label: 'Morning', value: stats.morningCount },
              { label: 'Afternoon', value: stats.afternoonCount },
              { label: 'Evening', value: stats.eveningCount },
            ].map((slot) => (
              <div
                key={slot.label}
                className="flex-1 bg-[#2E1065] rounded-2xl lg:rounded-[18px] py-2 lg:py-3 text-center"
              >
                <div className="text-lg lg:text-2xl font-extrabold text-[#FACC15] tabular-nums">
                  {slot.value}
                </div>
                <div className="text-[11px] lg:text-xs font-semibold text-[#DDD6FE]">
                  {slot.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* KPI Cards: 3-col strip on Mobile, 2x2 Grid on Desktop */}
        <div className="lg:flex-1 grid grid-cols-3 lg:grid-cols-2 gap-2.5 lg:gap-4">
          <div className="bg-white border border-[#EDE9FE] rounded-[20px] lg:rounded-[28px] p-3 lg:p-[18px] shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
            <span className="w-8 h-8 lg:w-10 lg:h-10 rounded-[10px] lg:rounded-xl bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center">
              <Package className="w-[18px] h-[18px] lg:w-5 lg:h-5" />
            </span>
            <div className="text-2xl lg:text-[34px] font-extrabold text-[#4C1D95] mt-2 lg:mt-3 leading-none tabular-nums">
              {stats.totalAssigned}
            </div>
            <div className="text-[11px] lg:text-[13px] font-semibold text-[#6B6488] mt-1">
              Assigned today
            </div>
          </div>

          <div className="bg-white border border-[#EDE9FE] rounded-[20px] lg:rounded-[28px] p-3 lg:p-[18px] shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
            <span className="w-8 h-8 lg:w-10 lg:h-10 rounded-[10px] lg:rounded-xl bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center">
              <Send className="w-[18px] h-[18px] lg:w-5 lg:h-5" />
            </span>
            <div className="text-2xl lg:text-[34px] font-extrabold text-[#4C1D95] mt-2 lg:mt-3 leading-none tabular-nums">
              {stats.outForDeliveryCount}
            </div>
            <div className="text-[11px] lg:text-[13px] font-semibold text-[#6B6488] mt-1">
              Out for delivery
            </div>
          </div>

          <div className="bg-white border border-[#EDE9FE] rounded-[20px] lg:rounded-[28px] p-3 lg:p-[18px] shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
            <span className="w-8 h-8 lg:w-10 lg:h-10 rounded-[10px] lg:rounded-xl bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center">
              <Clock className="w-[18px] h-[18px] lg:w-5 lg:h-5" />
            </span>
            <div className="text-2xl lg:text-[34px] font-extrabold text-[#4C1D95] mt-2 lg:mt-3 leading-none tabular-nums">
              {stats.pendingCount}
            </div>
            <div className="text-[11px] lg:text-[13px] font-semibold text-[#6B6488] mt-1">
              Pending
            </div>
          </div>

          <div className="hidden lg:block bg-white border border-[#EDE9FE] rounded-[28px] p-[18px] shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
            <span className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center">
              <XCircle className="w-5 h-5" />
            </span>
            <div className="text-[34px] font-extrabold text-[#4C1D95] mt-3 leading-none tabular-nums">
              {stats.cancelledCount}
            </div>
            <div className="text-[13px] font-semibold text-[#6B6488] mt-1">
              Cancelled
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE FILTER TABS + ORDER CARD LIST (< lg) */}
      <div className="lg:hidden mt-3.5">
        <div className="flex gap-2 px-5 overflow-x-auto no-scrollbar">
          {filterPills
            .filter((p) => p.id !== 'all')
            .map((pill) => {
              const active = activeFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => onFilterChange(pill.id)}
                  className={`min-h-[40px] px-4 rounded-full text-[13px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#4C1D95] text-white'
                      : 'bg-white text-[#4C1D95] border border-[#DDD6FE]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
        </div>

        <div className="px-5 mt-3 space-y-3">
          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#EDE9FE] rounded-[28px] p-6 text-center shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
              <div className="text-sm font-extrabold text-[#1E1338]">
                No orders in this stage
              </div>
              <p className="text-xs font-medium text-[#6B6488] mt-1">
                Switch tabs above to inspect other assigned or completed orders.
              </p>
            </div>
          ) : (
            filteredOrders.slice(0, 4).map((order) => {
              const badge = getStatusPillStyle(order.status);
              const actionText = getPrimaryActionText(order.status);
              const totalItems = order.items.reduce((s, it) => s + it.quantity, 0);

              return (
                <div
                  key={order.id}
                  className="bg-white border border-[#EDE9FE] rounded-[28px] p-4 shadow-[0_10px_28px_rgba(76,29,149,0.10)]"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 h-10 rounded-full bg-[#4C1D95] text-[#FACC15] flex items-center justify-center font-extrabold text-sm shrink-0">
                      {order.initials}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[15px] font-extrabold text-[#1E1338] truncate">
                        {order.customerName}
                      </div>
                      <div className="text-xs font-semibold text-[#6B6488] tabular-nums">
                        #{order.orderNumber} · {order.placedAt}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold whitespace-nowrap ${badge.classes}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex gap-3 mt-3">
                    <div className="flex flex-col items-center pt-1">
                      <span className="w-3 h-3 rounded-[4px] bg-[#4C1D95]" />
                      <span className="flex-1 border-l-2 border-dashed border-[#C4B5FD] my-1" />
                      <MapPin className="w-4 h-4 text-[#6D28D9]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-bold text-[#6B6488]">
                        PICKUP
                      </div>
                      <div className="text-[13px] font-bold text-[#1E1338]">
                        {order.pickupLocation}
                      </div>
                      <div className="text-[11px] font-bold text-[#6B6488] mt-2">
                        DROP
                      </div>
                      <div className="text-[13px] font-bold text-[#1E1338]">
                        {order.dropAddress}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-1.5 mt-3">
                    <span className="px-2.5 py-1 rounded-full bg-[#F8F5FF] text-[11px] font-extrabold text-[#4C1D95] tabular-nums">
                      {totalItems} {totalItems === 1 ? 'item' : 'items'}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#F8F5FF] text-[11px] font-extrabold text-[#4C1D95]">
                      {order.paymentStatus}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#F8F5FF] text-[11px] font-extrabold text-[#4C1D95] tabular-nums">
                      {order.distanceKm.toFixed(1)} km
                    </span>
                  </div>

                  <div className="flex gap-2.5 mt-3">
                    {actionText && (
                      <button
                        type="button"
                        onClick={() => onAdvanceStatus(order.id)}
                        className="flex-[1.3] h-[50px] rounded-full bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] text-sm font-extrabold flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(250,204,21,0.45)]"
                      >
                        <Check className="w-[18px] h-[18px]" strokeWidth={2.4} />
                        <span>{actionText}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectOrder(order.id)}
                      className="flex-1 h-[50px] rounded-full bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#4C1D95] text-sm font-extrabold flex items-center justify-center"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* DESKTOP LOWER GRID (lg:) */}
      <div className="hidden lg:flex gap-5 items-start mt-6">
        {/* Left: Orders Queue Card */}
        <div className="flex-[1.7] min-w-0 bg-white border border-[#EDE9FE] rounded-[28px] p-6 shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
            <h2 className="text-xl font-extrabold text-[#1E1338]">Orders</h2>
            <div className="flex gap-2 flex-wrap">
              {filterPills.map((pill) => {
                const active = activeFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => onFilterChange(pill.id)}
                    className={`min-h-[40px] px-4 rounded-full text-[13px] font-bold transition-colors ${
                      active
                        ? 'bg-[#4C1D95] text-white'
                        : 'bg-white text-[#4C1D95] border border-[#DDD6FE] hover:bg-[#EDE9FE]/50'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-[#EDE9FE]">
            {filteredOrders.slice(0, 6).map((order) => {
              const badge = getStatusPillStyle(order.status);
              const actionText = getPrimaryActionText(order.status);

              return (
                <div
                  key={order.id}
                  className="flex items-center flex-wrap gap-x-4 gap-y-3 py-3.5"
                >
                  <button
                    type="button"
                    onClick={() => onSelectOrder(order.id)}
                    className="flex-[1_1_170px] flex items-center gap-3 text-left group min-w-0"
                  >
                    <span className="w-10 h-10 rounded-full bg-[#4C1D95] text-[#FACC15] flex items-center justify-center font-extrabold text-sm shrink-0">
                      {order.initials}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-[#1E1338] group-hover:text-[#4C1D95] truncate">
                        {order.customerName}
                      </div>
                      <div className="text-xs font-semibold text-[#6B6488] tabular-nums">
                        #{order.orderNumber}
                      </div>
                    </div>
                  </button>

                  <div className="flex-[1.3_1_200px] flex items-center gap-2 text-[13px] font-semibold text-[#6B6488] min-w-0">
                    <MapPin className="w-4 h-4 text-[#6D28D9] shrink-0" />
                    <span className="truncate">{order.dropAddress}</span>
                  </div>

                  <div className="shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold whitespace-nowrap ${badge.classes}`}
                    >
                      {order.status === 'delivered' && order.deliveredAt
                        ? `DELIVERED ${order.deliveredAt}`
                        : badge.label}
                    </span>
                  </div>

                  <div className="shrink-0 flex items-center gap-2 min-w-[120px] justify-end">
                    {order.status === 'new' && (
                      <button
                        type="button"
                        onClick={() => onAdvanceStatus(order.id)}
                        className="h-10 px-4 rounded-full bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] text-[13px] font-extrabold shadow-[0_4px_12px_rgba(250,204,21,0.35)] whitespace-nowrap"
                      >
                        Accept Order
                      </button>
                    )}

                    {(order.status === 'assigned' ||
                      order.status === 'picked_up') &&
                      actionText && (
                        <button
                          type="button"
                          onClick={() => onAdvanceStatus(order.id)}
                          className="h-10 px-4 rounded-full bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#4C1D95] text-[13px] font-extrabold whitespace-nowrap"
                        >
                          {actionText}
                        </button>
                      )}

                    {order.status === 'out_for_delivery' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onCall(order)}
                          aria-label="Call customer"
                          className="w-10 h-10 rounded-full bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#4C1D95] flex items-center justify-center"
                        >
                          <Phone className="w-[18px] h-[18px]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate(order)}
                          aria-label="Navigate"
                          className="w-10 h-10 rounded-full bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] flex items-center justify-center"
                        >
                          <Navigation className="w-[18px] h-[18px]" />
                        </button>
                      </>
                    )}

                    {order.status === 'delivered' && (
                      <button
                        type="button"
                        onClick={() => onSelectOrder(order.id)}
                        className="h-9 px-3.5 rounded-full text-xs font-bold text-[#4C1D95] hover:bg-[#EDE9FE] whitespace-nowrap"
                      >
                        Details
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Active Delivery Widget + This Week Chart */}
        <div className="flex-1 min-w-[320px] flex flex-col gap-5">
          {activeWidgetOrder ? (
            <div className="bg-[#2E1065] text-white rounded-[28px] p-5 shadow-[0_14px_30px_rgba(46,16,101,0.3)]">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectOrder(activeWidgetOrder.id)}
                  className="text-base font-extrabold hover:text-[#FACC15] transition-colors text-left tabular-nums"
                >
                  Active delivery · #{activeWidgetOrder.orderNumber}
                </button>
                <span className="px-2.5 py-1 rounded-full bg-[#FACC15] text-[#2E1065] text-[11px] font-extrabold tabular-nums">
                  {activeWidgetOrder.etaMin} min
                </span>
              </div>

              <div className="mt-3 rounded-[20px] overflow-hidden">
                <RouteMapGraphic
                  targetX={activeWidgetOrder.mapPin.x}
                  targetY={activeWidgetOrder.mapPin.y}
                  heightClass="h-[150px]"
                  compact
                />
              </div>

              <div className="flex items-center gap-3 mt-3.5">
                <span className="w-11 h-11 rounded-full bg-[#FACC15] text-[#2E1065] flex items-center justify-center font-extrabold text-sm shrink-0">
                  {activeWidgetOrder.initials}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-[15px] font-extrabold truncate">
                    {activeWidgetOrder.customerName}
                  </div>
                  <div className="text-[13px] text-[#DDD6FE] tabular-nums truncate">
                    {activeWidgetOrder.phone}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onCall(activeWidgetOrder)}
                  aria-label="Call customer"
                  className="w-11 h-11 rounded-full bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] flex items-center justify-center shrink-0"
                >
                  <Phone className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(activeWidgetOrder)}
                  aria-label="Navigate"
                  className="w-11 h-11 rounded-full bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] flex items-center justify-center shrink-0"
                >
                  <Navigation className="w-5 h-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onAdvanceStatus(activeWidgetOrder.id)}
                className="w-full h-[50px] mt-3.5 rounded-full bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] text-sm font-extrabold flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(250,204,21,0.35)]"
              >
                <Check className="w-[18px] h-[18px]" strokeWidth={2.5} />
                <span>
                  {getPrimaryActionText(activeWidgetOrder.status) ||
                    'Mark as Delivered'}
                </span>
              </button>
            </div>
          ) : (
            <div className="bg-[#2E1065] text-white rounded-[28px] p-6 shadow-[0_14px_30px_rgba(46,16,101,0.3)] text-center">
              <div className="text-base font-extrabold">Queue Complete</div>
              <p className="text-xs font-medium text-[#DDD6FE] mt-1">
                All assigned deliveries for this shift have been completed.
              </p>
            </div>
          )}

          {/* This Week Chart Card */}
          <div className="bg-white border border-[#EDE9FE] rounded-[28px] p-5 shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-base font-extrabold text-[#1E1338]">
                This week
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#EDE9FE] text-[#4C1D95] text-[11px] font-extrabold tabular-nums">
                {weekTotal} delivered
              </span>
            </div>

            <div className="flex items-end h-[140px] mt-3 text-center text-[11px] font-bold text-[#6B6488]">
              {weekDays.map((bar) => {
                const barH =
                  bar.count > 0
                    ? Math.max(20, Math.round((bar.count / maxWeek) * 98))
                    : 6;
                return (
                  <div
                    key={bar.day}
                    className={`flex-1 flex flex-col items-center gap-1 ${
                      bar.isToday ? 'text-[#2E1065]' : ''
                    }`}
                  >
                    {bar.count > 0 && (
                      <span
                        className={`tabular-nums ${
                          bar.isToday
                            ? 'px-2 py-0.5 rounded-lg bg-[#2E1065] text-[#FACC15] font-extrabold'
                            : ''
                        }`}
                      >
                        {bar.count}
                      </span>
                    )}
                    <span
                      className={`w-[26px] transition-all duration-300 ${
                        bar.count === 0
                          ? 'rounded-[3px] bg-[#EDE9FE]'
                          : bar.isToday
                          ? 'rounded-[10px] bg-[#FACC15]'
                          : 'rounded-[10px] bg-[#6D28D9]'
                      }`}
                      style={{ height: `${barH}px` }}
                    />
                    <span>{bar.day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
