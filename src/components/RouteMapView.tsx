import React, { useMemo, useState } from 'react';
import { ChevronRight, MapPin, Navigation, Phone } from 'lucide-react';
import { DeliveryOrder } from '../types/delivery';
import { ConcentricCirclesBg } from './SvgMotifs';
import { LeafletRouteCanvas } from './LeafletRouteCanvas';

interface RouteMapViewProps {
  orders: DeliveryOrder[];
  onCall: (order: DeliveryOrder) => void;
  onNavigate: (order: DeliveryOrder) => void;
  onSelectOrder: (orderId: string) => void;
}

export function RouteMapView({
  orders,
  onCall,
  onSelectOrder,
}: RouteMapViewProps) {
  const activeStops = useMemo(
    () =>
      orders.filter(
        (o) => o.status !== 'delivered' && o.status !== 'cancelled'
      ),
    [orders]
  );

  const [routedStopId, setRoutedStopId] = useState<string | null>(null);

  const routedStop = useMemo(
    () => activeStops.find((s) => s.id === routedStopId) || null,
    [activeStops, routedStopId]
  );

  return (
    <div className="flex flex-col gap-5 pb-6">
      <div className="relative overflow-hidden bg-[#4C1D95] px-5 sm:px-7 py-6 rounded-b-[32px] lg:rounded-[28px]">
        <ConcentricCirclesBg cx={420} cy={30} showAccentDot dotCx={440} dotCy={110} />
        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-white">Route Map</h1>
            <p className="text-xs font-semibold text-[#DDD6FE] mt-1 tabular-nums">
              Parvathipuram, AP · 15 km radius · Free OpenStreetMap &amp; OSRM routing ·{' '}
              {activeStops.length} active delivery{' '}
              {activeStops.length === 1 ? 'stop' : 'stops'}
            </p>
          </div>
        </div>
      </div>

      {/* Free Interactive OpenStreetMap + Leaflet Section */}
      <div className="px-5 lg:px-0">
        <LeafletRouteCanvas
          externalDestinationAddress={routedStop ? routedStop.dropAddress : null}
          externalDestinationLabel={
            routedStop
              ? `Order #${routedStop.orderNumber} · ${routedStop.customerName}`
              : null
          }
          onClearExternalDestination={() => setRoutedStopId(null)}
        />
      </div>

      {/* Active Delivery Stops Quick Dispatch Bar */}
      {activeStops.length > 0 && (
        <div className="px-5 lg:px-0">
          <div className="bg-white border border-[#EDE9FE] rounded-[28px] p-5 shadow-[0_10px_28px_rgba(76,29,149,0.08)]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-extrabold text-[#1E1338]">
                Active Delivery Queue
              </h2>
              <span className="text-xs font-semibold text-[#6B6488]">
                Tap Route to calculate free OSRM directions from the active map center
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeStops.map((stop, idx) => {
                const isRouting = routedStopId === stop.id;
                return (
                  <div
                    key={stop.id}
                    className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                      isRouting
                        ? 'bg-[#2E1065] text-white border-[#2E1065] shadow-md'
                        : 'bg-[#F8F5FF] text-[#1E1338] border-[#EDE9FE]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 tabular-nums ${
                          isRouting
                            ? 'bg-[#FACC15] text-[#2E1065]'
                            : 'bg-[#4C1D95] text-[#FACC15]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-extrabold truncate tabular-nums">
                          #{stop.orderNumber} · {stop.customerName}
                        </div>
                        <div
                          className={`text-xs font-medium mt-0.5 flex items-start gap-1 ${
                            isRouting ? 'text-[#DDD6FE]' : 'text-[#6B6488]'
                          }`}
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{stop.dropAddress}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRoutedStopId(stop.id)}
                        className="flex-1 h-9 rounded-full bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] text-xs font-extrabold flex items-center justify-center gap-1.5"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Route</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onCall(stop)}
                        aria-label={`Call ${stop.customerName}`}
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          isRouting
                            ? 'bg-white/15 hover:bg-white/25 text-white'
                            : 'bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#4C1D95]'
                        }`}
                      >
                        <Phone className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectOrder(stop.id)}
                        aria-label={`Open Order #${stop.orderNumber}`}
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          isRouting
                            ? 'bg-white/15 hover:bg-white/25 text-white'
                            : 'bg-white border border-[#DDD6FE] hover:bg-[#EDE9FE] text-[#4C1D95]'
                        }`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
