import React, { useEffect, useState } from 'react';
import {
  Check,
  MapPin,
  Navigation,
  Phone,
  PhoneOff,
  Store,
  X,
} from 'lucide-react';
import { DeliveryOrder } from '../types/delivery';
import { RouteMapGraphic } from './SvgMotifs';

interface CallModalProps {
  order: DeliveryOrder | null;
  onClose: () => void;
  onLogNote: (orderId: string, note: string) => void;
}

export function CallCustomerModal({ order, onClose, onLogNote }: CallModalProps) {
  const [seconds, setSeconds] = useState(0);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!order) return;
    setSeconds(0);
    setConnected(false);
    const connectTimer = window.setTimeout(() => setConnected(true), 1200);
    const interval = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => {
      window.clearTimeout(connectTimer);
      window.clearInterval(interval);
    };
  }, [order]);

  if (!order) return null;

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1E1338]/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Calling ${order.customerName}`}
    >
      <div className="w-full sm:max-w-md bg-[#2E1065] text-white rounded-t-[32px] sm:rounded-[32px] p-6 shadow-2xl border border-white/10">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#DDD6FE]">
            Order #{order.orderNumber}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close call sheet"
            className="min-w-[44px] min-h-[44px] rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col items-center text-center py-6">
          <div className="w-20 h-20 rounded-full bg-[#FACC15] text-[#2E1065] flex items-center justify-center text-2xl font-extrabold shadow-lg">
            {order.initials}
          </div>
          <h3 className="mt-4 text-xl font-extrabold">{order.customerName}</h3>
          <p className="mt-1 text-sm font-semibold text-[#DDD6FE] tabular-nums">
            {order.phone}
          </p>
          <div className="mt-3 px-3.5 py-1 rounded-full bg-white/10 text-xs font-bold text-[#FACC15] tabular-nums">
            {connected ? `Connected · ${mins}:${secs}` : 'Connecting partner line…'}
          </div>
        </div>

        <div className="bg-white/10 rounded-2xl p-3.5 mb-5">
          <div className="text-[11px] font-bold uppercase tracking-wide text-[#DDD6FE] mb-2">
            Quick delivery call outcome
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              'Customer coming to gate',
              'Left with security guard',
              'Call again on arrival',
            ].map((note) => (
              <button
                key={note}
                type="button"
                onClick={() => {
                  onLogNote(order.id, note);
                  onClose();
                }}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-[#FACC15] hover:text-[#2E1065] text-xs font-bold transition-colors text-left"
              >
                {note}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-[52px] rounded-full bg-red-500 hover:bg-red-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg"
        >
          <PhoneOff className="w-5 h-5" />
          <span>End Call</span>
        </button>
      </div>
    </div>
  );
}

interface NavigateModalProps {
  order: DeliveryOrder | null;
  onClose: () => void;
  onAdvanceStatus?: (orderId: string) => void;
}

export function NavigateRouteModal({
  order,
  onClose,
  onAdvanceStatus,
}: NavigateModalProps) {
  if (!order) return null;

  const steps = [
    {
      label: `Depart ${order.pickupLocation}`,
      detail: 'Head north toward Main Market Junction',
      dist: '0.6 km',
    },
    {
      label: 'Turn right onto Gandhi Cross Road',
      detail: 'Continue straight past Central Pharmacy',
      dist: '1.1 km',
    },
    {
      label: `Arrive at ${order.dropAddress}`,
      detail: order.specialInstructions || 'Customer drop location on the left',
      dist: `${Math.max(0.3, Number((order.distanceKm - 1.7).toFixed(1)))} km`,
    },
  ];

  const canStartOrDeliver =
    order.status === 'assigned' ||
    order.status === 'picked_up' ||
    order.status === 'out_for_delivery';

  const actionLabel =
    order.status === 'assigned'
      ? 'Mark Picked Up'
      : order.status === 'picked_up'
      ? 'Start Delivery'
      : order.status === 'out_for_delivery'
      ? 'Mark as Delivered'
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1E1338]/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Route navigation for Order #${order.orderNumber}`}
    >
      <div className="w-full sm:max-w-lg bg-white text-[#1E1338] rounded-t-[32px] sm:rounded-[32px] overflow-hidden shadow-2xl border border-[#EDE9FE]">
        <div className="bg-[#4C1D95] text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#FACC15] text-[#2E1065] flex items-center justify-center">
              <Navigation className="w-5 h-5" />
            </span>
            <div>
              <div className="text-base font-extrabold tabular-nums">
                Route to Order #{order.orderNumber}
              </div>
              <div className="text-xs font-semibold text-[#DDD6FE] tabular-nums">
                {order.etaMin} min · {order.distanceKm.toFixed(1)} km · {order.customerName}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="min-w-[44px] min-h-[44px] rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <RouteMapGraphic
            targetX={order.mapPin.x}
            targetY={order.mapPin.y}
            heightClass="h-[190px]"
          />
          <span className="absolute left-3.5 bottom-3 px-3 py-1.5 rounded-full bg-white text-[#4C1D95] text-xs font-extrabold shadow tabular-nums">
            {order.etaMin} min · {order.distanceKm.toFixed(1)} km
          </span>
        </div>

        <div className="p-5 space-y-3">
          <div className="flex items-center gap-2.5 text-xs font-bold text-[#6B6488]">
            <Store className="w-4 h-4 text-[#4C1D95]" />
            <span>{order.pickupLocation}</span>
            <span>→</span>
            <MapPin className="w-4 h-4 text-[#6D28D9]" />
            <span className="text-[#1E1338] truncate">{order.dropAddress}</span>
          </div>

          <div className="divide-y divide-[#EDE9FE] rounded-2xl border border-[#EDE9FE] bg-[#F8F5FF]/60">
            {steps.map((step, i) => (
              <div key={step.label} className="px-4 py-3 flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#4C1D95] text-[#FACC15] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-[#1E1338]">{step.label}</div>
                  <div className="text-xs font-medium text-[#6B6488] mt-0.5">
                    {step.detail}
                  </div>
                </div>
                <span className="text-xs font-extrabold text-[#4C1D95] tabular-nums shrink-0">
                  {step.dist}
                </span>
              </div>
            ))}
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-12 rounded-full bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#4C1D95] font-extrabold text-sm"
            >
              Close Map
            </button>
            {canStartOrDeliver && actionLabel && onAdvanceStatus && (
              <button
                type="button"
                onClick={() => {
                  onAdvanceStatus(order.id);
                  onClose();
                }}
                className="flex-[1.4] h-12 rounded-full bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(250,204,21,0.45)]"
              >
                <Check className="w-4 h-4" strokeWidth={2.5} />
                <span>{actionLabel}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
