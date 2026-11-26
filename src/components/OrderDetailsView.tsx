import React from 'react';
import {
  Check,
  ChevronLeft,
  MapPin,
  Navigation,
  Phone,
} from 'lucide-react';
import { DeliveryOrder, OrderStatus } from '../types/delivery';
import { ConcentricCirclesBg, RouteMapGraphic } from './SvgMotifs';

interface OrderDetailsViewProps {
  order: DeliveryOrder;
  onBack: () => void;
  onCall: (order: DeliveryOrder) => void;
  onNavigate: (order: DeliveryOrder) => void;
  onAdvanceStatus: (orderId: string) => void;
}

const STATUS_BADGE_MAP: Record<
  OrderStatus,
  { label: string; bg: string; text: string }
> = {
  new: { label: 'New', bg: 'bg-[#FACC15]', text: 'text-[#2E1065]' },
  assigned: { label: 'Assigned', bg: 'bg-[#EDE9FE]', text: 'text-[#4C1D95]' },
  picked_up: { label: 'Picked Up', bg: 'bg-[#DDD6FE]', text: 'text-[#2E1065]' },
  out_for_delivery: {
    label: 'Out for Delivery',
    bg: 'bg-[#FACC15]',
    text: 'text-[#2E1065]',
  },
  delivered: { label: 'Delivered', bg: 'bg-[#FEF9C3]', text: 'text-[#2E1065]' },
  cancelled: { label: 'Cancelled', bg: 'bg-red-100', text: 'text-red-700' },
};

function getStepperIndex(status: OrderStatus): number {
  switch (status) {
    case 'new':
      return -1;
    case 'assigned':
      return 0;
    case 'picked_up':
      return 1;
    case 'out_for_delivery':
      return 2;
    case 'delivered':
      return 4;
    default:
      return -1;
  }
}

function getNextCtaLabel(status: OrderStatus): string | null {
  switch (status) {
    case 'new':
      return 'Accept Order';
    case 'assigned':
      return 'Mark Picked Up';
    case 'picked_up':
      return 'Start Delivery';
    case 'out_for_delivery':
      return 'Mark as Delivered';
    default:
      return null;
  }
}

export function OrderDetailsView({
  order,
  onBack,
  onCall,
  onNavigate,
  onAdvanceStatus,
}: OrderDetailsViewProps) {
  const badge = STATUS_BADGE_MAP[order.status];
  const currentStep = getStepperIndex(order.status);
  const ctaLabel = getNextCtaLabel(order.status);

  const steps = ['Accepted', 'Picked Up', 'Out for Delivery', 'Delivered'];
  const progressPercent =
    currentStep < 0
      ? 0
      : currentStep === 0
      ? 18
      : currentStep === 1
      ? 50
      : currentStep === 2
      ? 72
      : 100;

  return (
    <div className="flex flex-col min-h-full bg-[#F8F5FF] text-[#1E1338]">
      {/* Curved Violet Top Header */}
      <div className="relative overflow-hidden bg-[#4C1D95] px-5 pt-6 pb-8 rounded-b-[32px] lg:rounded-[28px] lg:mx-0">
        <ConcentricCirclesBg cx={340} cy={20} showAccentDot dotCx={368} dotCy={118} />
        <div className="relative flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="flex-1 min-w-0">
            <div className="text-xl font-extrabold text-white tabular-nums">
              Order #{order.orderNumber}
            </div>
            <div className="text-xs font-semibold text-[#DDD6FE] tabular-nums">
              {order.status === 'delivered' && order.deliveredAt
                ? `Delivered ${order.deliveredAt}`
                : `Placed ${order.placedAt}`}
            </div>
          </div>
          <span
            className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold shrink-0 ${badge.bg} ${badge.text}`}
          >
            {badge.label}
          </span>
        </div>
      </div>

      {/* Content Body */}
      <div className="flex-1 px-5 lg:px-0 pt-4 pb-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column on Desktop / Top Cards on Mobile */}
        <div className="lg:col-span-7 flex flex-col gap-3.5">
          {/* Interactive Map Card */}
          <div className="relative h-[190px] lg:h-[240px] rounded-[28px] bg-[#E7DFFB] overflow-hidden shadow-[0_10px_28px_rgba(76,29,149,0.12)] border border-[#EDE9FE]">
            <RouteMapGraphic
              targetX={order.mapPin.x}
              targetY={order.mapPin.y}
              heightClass="h-full"
            />
            <span className="absolute left-3 bottom-3 px-3 py-2 rounded-full bg-white text-[#4C1D95] text-xs font-extrabold shadow-sm tabular-nums">
              {order.etaMin} min · {order.distanceKm.toFixed(1)} km
            </span>
            <button
              type="button"
              onClick={() => onNavigate(order)}
              className="absolute right-3 bottom-3 h-11 px-4 rounded-full bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] text-sm font-extrabold flex items-center gap-2 shadow-[0_6px_16px_rgba(250,204,21,0.45)] active:scale-[0.98] transition-transform"
            >
              <Navigation className="w-4 h-4" />
              <span>Navigate</span>
            </button>
          </div>

          {/* Customer & Address Card */}
          <div className="bg-white border border-[#EDE9FE] rounded-[28px] p-4 sm:p-5 shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
            <div className="flex items-center gap-3">
              <span className="w-[46px] h-[46px] rounded-full bg-[#4C1D95] text-[#FACC15] flex items-center justify-center font-extrabold text-sm shrink-0">
                {order.initials}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[15px] font-extrabold text-[#1E1338]">
                  {order.customerName}
                </div>
                <div className="text-[13px] font-medium text-[#6B6488] tabular-nums">
                  {order.phone}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onCall(order)}
                aria-label="Call customer"
                className="w-12 h-12 rounded-full bg-[#4C1D95] hover:bg-[#3b1578] text-white flex items-center justify-center shadow-[0_6px_14px_rgba(76,29,149,0.35)] shrink-0 active:scale-[0.96] transition-transform"
              >
                <Phone className="w-5 h-5" />
              </button>
            </div>

            <div className="border-t border-[#EDE9FE] mt-3.5 pt-3.5 flex gap-2.5 text-[#6D28D9]">
              <MapPin className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <div className="text-[11px] font-bold text-[#6B6488] tracking-wide uppercase">
                  Delivery Address
                </div>
                <div className="text-sm font-semibold text-[#1E1338] mt-0.5">
                  {order.dropAddress}
                </div>
              </div>
            </div>
          </div>

          {/* Special Instructions Callout */}
          {order.specialInstructions && (
            <div className="px-4 py-3 rounded-[18px] bg-[#FEF9C3] border border-[#FACC15] text-[#2E1065]">
              <div className="text-xs font-extrabold">Special instructions</div>
              <div className="text-[13px] font-medium mt-0.5">
                {order.specialInstructions}
              </div>
            </div>
          )}
        </div>

        {/* Right Column on Desktop / Bottom Cards on Mobile */}
        <div className="lg:col-span-5 flex flex-col gap-3.5">
          {/* Items Breakdown Card */}
          <div className="bg-white border border-[#EDE9FE] rounded-[28px] p-4 sm:p-5 shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-extrabold text-[#1E1338]">Items</span>
              <span className="px-2.5 py-1 rounded-full bg-[#EDE9FE] text-[#4C1D95] text-[11px] font-extrabold whitespace-nowrap">
                Payment: {order.paymentStatus}
                {order.paymentStatus === 'Cash on Delivery' && order.codAmount
                  ? ` (₹${order.codAmount})`
                  : ''}
              </span>
            </div>

            <div className="mt-2.5 space-y-2">
              {order.items.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between text-sm font-semibold text-[#1E1338]"
                >
                  <span>{item.name}</span>
                  <span className="min-w-[34px] text-center px-2 py-0.5 rounded-[10px] bg-[#EDE9FE] font-extrabold text-[#4C1D95] tabular-nums">
                    × {item.quantity}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 4-Step Delivery Stepper */}
          <div className="bg-white border border-[#EDE9FE] rounded-[28px] px-2.5 pt-4 pb-3.5 shadow-[0_10px_28px_rgba(76,29,149,0.08)] relative">
            <div className="relative">
              {/* Background Line */}
              <div className="absolute top-3 left-[12.5%] right-[12.5%] h-[3px] bg-[#DDD6FE]" />
              {/* Active Progress Line */}
              <div
                className="absolute top-3 left-[12.5%] h-[3px] bg-[#6D28D9] transition-all duration-300"
                style={{ width: `${Math.min(75, (progressPercent / 100) * 75)}%` }}
              />

              <div className="relative flex text-center text-[11px] font-bold">
                {steps.map((label, idx) => {
                  const isDone = idx < currentStep || order.status === 'delivered';
                  const isCurrent = idx === currentStep && order.status !== 'delivered';

                  return (
                    <div
                      key={label}
                      className={`flex-1 flex flex-col items-center gap-1.5 ${
                        isCurrent
                          ? 'text-[#2E1065]'
                          : isDone
                          ? 'text-[#4C1D95]'
                          : 'text-[#6B6488]'
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                          isDone
                            ? 'bg-[#6D28D9] text-white'
                            : isCurrent
                            ? 'bg-[#FACC15] border-[3px] border-[#4C1D95]'
                            : 'bg-white border-2 border-[#DDD6FE]'
                        }`}
                      >
                        {isDone && <Check className="w-3.5 h-3.5" strokeWidth={2.5} />}
                      </span>
                      <span className="leading-tight px-0.5">{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Primary Action CTA */}
          {ctaLabel ? (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onAdvanceStatus(order.id)}
                className="w-full h-[60px] rounded-[30px] bg-[#FACC15] hover:bg-[#f5c200] active:scale-[0.99] transition-all text-[#2E1065] text-base font-extrabold flex items-center justify-between pl-6 pr-2 shadow-[0_6px_16px_rgba(250,204,21,0.45)]"
              >
                <span>{ctaLabel}</span>
                <span className="w-11 h-11 rounded-full bg-[#2E1065] text-[#FACC15] flex items-center justify-center shrink-0">
                  <Check className="w-5 h-5" strokeWidth={2.5} />
                </span>
              </button>
            </div>
          ) : (
            <div className="rounded-[24px] bg-[#EDE9FE] text-[#4C1D95] px-5 py-4 flex items-center justify-between font-extrabold text-sm">
              <span>Delivery Completed</span>
              <span className="tabular-nums">{order.deliveredAt || 'Today'}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
