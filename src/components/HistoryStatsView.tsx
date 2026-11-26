import React, { useMemo, useState } from 'react';
import { Check, ChevronRight, Search } from 'lucide-react';
import { DeliveryOrder } from '../types/delivery';
import { WEEKLY_HISTORY_DAYS, YESTERDAY_ORDERS } from '../data/mockPartnerData';
import { ConcentricCirclesBg } from './SvgMotifs';

type HistoryTimeframe = 'today' | 'yesterday' | 'week' | 'month';

interface HistoryStatsViewProps {
  orders: DeliveryOrder[];
  onSelectOrder: (orderId: string) => void;
}

export function HistoryStatsView({
  orders,
  onSelectOrder,
}: HistoryStatsViewProps) {
  const [timeframe, setTimeframe] = useState<HistoryTimeframe>('today');
  const [searchQuery, setSearchQuery] = useState('');

  const deliveredToday = useMemo(
    () => orders.filter((o) => o.status === 'delivered'),
    [orders]
  );

  const todayCount = deliveredToday.length;
  const yesterdayCount = 14;
  const monthCount = 176 + todayCount;
  const allTimeCount = 1228 + todayCount;

  const weekDays = useMemo(
    () =>
      WEEKLY_HISTORY_DAYS.map((d) =>
        d.isToday ? { ...d, count: todayCount } : d
      ),
    [todayCount]
  );

  const weekTotal = useMemo(
    () => weekDays.reduce((acc, d) => acc + d.count, 0),
    [weekDays]
  );

  const maxWeekVal = Math.max(14, ...weekDays.map((d) => d.count));

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (timeframe === 'yesterday') {
      return YESTERDAY_ORDERS.filter(
        (item) =>
          !q ||
          item.customerName.toLowerCase().includes(q) ||
          item.orderNumber.includes(q) ||
          item.address.toLowerCase().includes(q)
      ).map((item) => ({
        id: item.id,
        orderNumber: item.orderNumber,
        customerName: item.customerName,
        time: item.deliveredAt,
        address: item.address,
        clickable: false,
      }));
    }

    return deliveredToday
      .filter(
        (o) =>
          !q ||
          o.customerName.toLowerCase().includes(q) ||
          o.orderNumber.includes(q) ||
          o.dropAddress.toLowerCase().includes(q)
      )
      .map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        time: o.deliveredAt || o.placedAt,
        address: o.dropAddress,
        clickable: true,
      }));
  }, [deliveredToday, searchQuery, timeframe]);

  return (
    <div className="flex flex-col gap-3.5 pb-6">
      {/* Mobile Curved Header / Desktop Section Banner */}
      <div className="relative overflow-hidden bg-[#4C1D95] px-5 pt-7 pb-14 rounded-b-[36px] lg:rounded-[28px] lg:pb-8">
        <ConcentricCirclesBg cx={340} cy={20} showAccentDot dotCx={368} dotCy={118} />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[26px] font-extrabold text-white leading-tight">
              My Deliveries
            </h1>
            <p className="text-[13px] font-semibold text-[#DDD6FE] mt-1">
              Your own history and stats
            </p>
          </div>
        </div>
      </div>

      {/* Overlapping Segmented Timeframe Pill */}
      <div className="-mt-9 lg:mt-0 mx-5 lg:mx-0 bg-white border border-[#EDE9FE] rounded-[22px] p-1.5 flex gap-1 shadow-[0_10px_28px_rgba(76,29,149,0.10)] relative z-10">
        {(
          [
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'week', label: 'Week' },
            { id: 'month', label: 'Month' },
          ] as const
        ).map((tab) => {
          const active = timeframe === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTimeframe(tab.id)}
              className={`flex-1 min-h-[44px] rounded-2xl text-[13px] transition-colors ${
                active
                  ? 'bg-[#FACC15] text-[#2E1065] font-extrabold'
                  : 'text-[#6B6488] font-bold hover:bg-[#F8F5FF]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Grid: Chart + KPI Grid */}
      <div className="px-5 lg:px-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* This Week Bar Chart */}
        <div className="lg:col-span-7 bg-white border border-[#EDE9FE] rounded-[28px] p-4 sm:p-5 shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[15px] font-extrabold text-[#1E1338]">
              This week
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#EDE9FE] text-[#4C1D95] text-[11px] font-extrabold tabular-nums">
              {weekTotal} delivered
            </span>
          </div>

          <div className="flex items-end h-[155px] mt-4 text-center text-[11px] font-bold text-[#6B6488]">
            {weekDays.map((bar) => {
              const barHeight =
                bar.count > 0
                  ? Math.max(24, Math.round((bar.count / maxWeekVal) * 98))
                  : 6;
              return (
                <div
                  key={bar.day}
                  className={`flex-1 flex flex-col items-center gap-1.5 ${
                    bar.isToday ? 'text-[#2E1065]' : ''
                  }`}
                >
                  {bar.count > 0 && (
                    <span
                      className={`tabular-nums ${
                        bar.isToday
                          ? 'px-2 py-0.5 rounded-lg bg-[#2E1065] text-[#FACC15] font-extrabold'
                          : 'font-bold'
                      }`}
                    >
                      {bar.count}
                    </span>
                  )}
                  <span
                    className={`w-[26px] sm:w-[32px] transition-all duration-300 ${
                      bar.count === 0
                        ? 'rounded-[3px] bg-[#EDE9FE]'
                        : bar.isToday
                        ? 'rounded-[10px] bg-[#FACC15]'
                        : 'rounded-[10px] bg-[#6D28D9]'
                    }`}
                    style={{ height: `${barHeight}px` }}
                  />
                  <span>{bar.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2x2 Stat Grid */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="rounded-[20px] p-3.5 sm:p-4 bg-[#FACC15] text-[#2E1065] flex flex-col justify-between">
            <div className="text-[28px] font-extrabold leading-tight tabular-nums">
              {todayCount}
            </div>
            <div className="text-xs font-bold opacity-85 mt-1">Today</div>
          </div>

          <div className="rounded-[20px] p-3.5 sm:p-4 bg-white border border-[#EDE9FE] shadow-[0_8px_20px_rgba(76,29,149,0.08)] text-[#4C1D95] flex flex-col justify-between">
            <div className="text-[28px] font-extrabold leading-tight tabular-nums">
              {yesterdayCount}
            </div>
            <div className="text-xs font-bold opacity-85 mt-1">Yesterday</div>
          </div>

          <div className="rounded-[20px] p-3.5 sm:p-4 bg-white border border-[#EDE9FE] shadow-[0_8px_20px_rgba(76,29,149,0.08)] text-[#4C1D95] flex flex-col justify-between">
            <div className="text-[28px] font-extrabold leading-tight tabular-nums">
              {monthCount}
            </div>
            <div className="text-xs font-bold opacity-85 mt-1">This month</div>
          </div>

          <div className="rounded-[20px] p-3.5 sm:p-4 bg-[#2E1065] text-[#FACC15] flex flex-col justify-between">
            <div className="text-[28px] font-extrabold leading-tight tabular-nums">
              {allTimeCount.toLocaleString()}
            </div>
            <div className="text-xs font-bold opacity-85 mt-1">All time</div>
          </div>
        </div>
      </div>

      {/* Delivered List */}
      <div className="mx-5 lg:mx-0 bg-white border border-[#EDE9FE] rounded-[28px] p-4 sm:p-5 shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="text-[15px] font-extrabold text-[#1E1338]">
            {timeframe === 'yesterday'
              ? 'Delivered yesterday'
              : timeframe === 'week'
              ? 'Completed this week'
              : timeframe === 'month'
              ? 'Recent monthly deliveries'
              : 'Delivered today'}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#6B6488] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search order or customer..."
              aria-label="Search delivered orders"
              className="w-full h-10 pl-9 pr-3 rounded-full border border-[#DDD6FE] bg-[#F8F5FF] text-xs font-semibold text-[#1E1338] focus:outline-none focus:border-[#4C1D95]"
            />
          </div>
        </div>

        {filteredList.length === 0 ? (
          <div className="py-8 text-center text-sm font-semibold text-[#6B6488]">
            No completed deliveries match &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="divide-y divide-[#EDE9FE]">
            {filteredList.map((entry) => {
              const RowTag = entry.clickable ? 'button' : 'div';
              return (
                <RowTag
                  key={entry.id}
                  {...(entry.clickable
                    ? {
                        type: 'button' as const,
                        onClick: () => onSelectOrder(entry.id),
                      }
                    : {})}
                  className={`w-full flex items-center gap-3 py-2.5 text-left ${
                    entry.clickable
                      ? 'hover:bg-[#F8F5FF] -mx-2 px-2 rounded-xl transition-colors min-h-[52px]'
                      : 'min-h-[48px]'
                  }`}
                >
                  <span className="w-8 h-8 rounded-full bg-[#FDE047] text-[#2E1065] flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" strokeWidth={2.5} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-[#1E1338] truncate tabular-nums">
                      #{entry.orderNumber} · {entry.customerName}
                    </div>
                    <div className="text-xs font-medium text-[#6B6488] truncate">
                      {entry.address}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#6B6488] tabular-nums shrink-0">
                    {entry.time}
                  </span>
                  {entry.clickable && (
                    <ChevronRight className="w-4 h-4 text-[#6B6488] shrink-0" />
                  )}
                </RowTag>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
