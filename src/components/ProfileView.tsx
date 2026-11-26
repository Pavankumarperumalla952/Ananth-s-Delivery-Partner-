import React from 'react';
import {
  Bike,
  LogOut,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { PartnerProfile } from '../types/delivery';
import { ConcentricCirclesBg } from './SvgMotifs';

interface ProfileViewProps {
  profile: PartnerProfile;
  deliveredToday: number;
  assignedToday: number;
  onToggleDuty: () => void;
  onResetDemo: () => void;
  onSignOut: () => void;
}

export function ProfileView({
  profile,
  deliveredToday,
  assignedToday,
  onToggleDuty,
  onResetDemo,
  onSignOut,
}: ProfileViewProps) {
  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* Curved Profile Banner */}
      <div className="relative overflow-hidden bg-[#4C1D95] px-5 sm:px-7 pt-7 pb-10 rounded-b-[36px] lg:rounded-[28px]">
        <ConcentricCirclesBg cx={360} cy={30} showAccentDot dotCx={370} dotCy={110} />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="w-16 h-16 rounded-full bg-[#FACC15] text-[#2E1065] text-xl font-extrabold flex items-center justify-center shadow-lg shrink-0">
              {profile.initials}
            </span>
            <div>
              <h1 className="text-2xl font-extrabold text-white">
                {profile.name}
              </h1>
              <div className="text-xs font-semibold text-[#DDD6FE] mt-0.5 tabular-nums">
                Partner ID: {profile.id} · {profile.zone}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDuty}
            className={`min-h-[44px] px-4 rounded-full text-xs font-extrabold flex items-center gap-2 transition-colors ${
              profile.onDuty
                ? 'bg-[#FACC15] text-[#2E1065]'
                : 'bg-white/15 text-white border border-white/25'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                profile.onDuty ? 'bg-[#2E1065]' : 'bg-[#DDD6FE]'
              }`}
            />
            <span>{profile.onDuty ? 'On duty' : 'Off duty'}</span>
          </button>
        </div>
      </div>

      {/* Details Grid */}
      <div className="px-5 lg:px-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-[#EDE9FE] rounded-[28px] p-5 shadow-[0_10px_28px_rgba(76,29,149,0.08)] space-y-4">
          <h2 className="text-base font-extrabold text-[#1E1338]">
            Partner Details
          </h2>

          <div className="divide-y divide-[#EDE9FE]">
            <div className="py-3 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </span>
              <div>
                <div className="text-[11px] font-bold text-[#6B6488] uppercase">
                  Assigned Hub
                </div>
                <div className="text-sm font-bold text-[#1E1338]">
                  {profile.hub}
                </div>
              </div>
            </div>

            <div className="py-3 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </span>
              <div>
                <div className="text-[11px] font-bold text-[#6B6488] uppercase">
                  Delivery Zone
                </div>
                <div className="text-sm font-bold text-[#1E1338]">
                  {profile.zone}
                </div>
              </div>
            </div>

            <div className="py-3 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center shrink-0">
                <Bike className="w-5 h-5" />
              </span>
              <div>
                <div className="text-[11px] font-bold text-[#6B6488] uppercase">
                  Vehicle
                </div>
                <div className="text-sm font-bold text-[#1E1338] tabular-nums">
                  {profile.vehicle}
                </div>
              </div>
            </div>

            <div className="py-3 flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#4C1D95] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </span>
              <div>
                <div className="text-[11px] font-bold text-[#6B6488] uppercase">
                  Registered Phone
                </div>
                <div className="text-sm font-bold text-[#1E1338] tabular-nums">
                  {profile.phone}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-[#2E1065] text-white rounded-[28px] p-5 shadow-[0_14px_30px_rgba(46,16,101,0.28)]">
            <div className="flex items-center gap-2 text-xs font-bold text-[#DDD6FE]">
              <ShieldCheck className="w-4 h-4 text-[#FACC15]" />
              <span>Shift Summary · Thursday, 26 Nov</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/10 p-3.5">
                <div className="text-2xl font-extrabold text-[#FACC15] tabular-nums">
                  {deliveredToday}
                </div>
                <div className="text-xs font-semibold text-[#DDD6FE] mt-0.5">
                  Delivered today
                </div>
              </div>
              <div className="rounded-2xl bg-white/10 p-3.5">
                <div className="text-2xl font-extrabold text-white tabular-nums">
                  {assignedToday}
                </div>
                <div className="text-xs font-semibold text-[#DDD6FE] mt-0.5">
                  Assigned today
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#EDE9FE] rounded-[28px] p-5 shadow-[0_10px_28px_rgba(76,29,149,0.08)] flex flex-col gap-3">
            <button
              type="button"
              onClick={onResetDemo}
              className="w-full h-12 rounded-full bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#4C1D95] text-sm font-extrabold flex items-center justify-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Shift Orders</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="w-full h-12 rounded-full bg-[#FACC15] hover:bg-[#f5c200] text-[#2E1065] text-sm font-extrabold flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(250,204,21,0.35)] transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
