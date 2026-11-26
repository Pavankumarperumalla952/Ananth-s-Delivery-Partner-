import React, { useState } from 'react';
import { Check, Eye, EyeOff, Lock, Package, HelpCircle, X } from 'lucide-react';
import { ConcentricCirclesBg } from './SvgMotifs';

interface PartnerLoginProps {
  todayDeliveredCount: number;
  onSignIn: (partnerId: string, keepSignedIn: boolean) => void;
}

export function PartnerLogin({
  todayDeliveredCount,
  onSignIn,
}: PartnerLoginProps) {
  const [partnerId, setPartnerId] = useState('DP-0001');
  const [password, setPassword] = useState('ananth-partner');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = partnerId.trim().toUpperCase();
    if (!cleaned) {
      setError('Enter your assigned Partner ID (e.g. DP-0001).');
      return;
    }
    if (password.trim().length < 4) {
      setError('Enter your password (minimum 4 characters).');
      return;
    }
    setError(null);
    onSignIn(cleaned, keepSignedIn);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8F5FF] text-[#1E1338]">
      {/* Left Brand Panel */}
      <section className="relative overflow-hidden bg-[#4C1D95] text-white px-7 py-10 lg:p-14 lg:flex-[1.1] flex flex-col justify-between gap-10">
        <ConcentricCirclesBg cx={520} cy={120} />

        {/* Brand Lockup */}
        <div className="relative flex items-center gap-3">
          <span className="w-11 h-11 rounded-[14px] bg-[#FACC15] text-[#2E1065] flex items-center justify-center shrink-0 shadow-sm">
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

        {/* Hero Copy */}
        <div className="relative max-w-[520px]">
          <h1 className="text-3xl sm:text-4xl lg:text-[52px] font-extrabold leading-[1.1] tracking-tight">
            Every delivery, one tap away.
          </h1>
          <p className="text-[15px] sm:text-[17px] font-medium text-[#DDD6FE] mt-4 mb-7 leading-relaxed">
            Your assigned orders, customer details and navigation in one simple place.
          </p>

          <div className="flex flex-col gap-3.5">
            {[
              'Only your own orders, nothing more',
              'Live updates when orders are assigned',
              'Call and navigate in one tap',
            ].map((point) => (
              <div
                key={point}
                className="flex items-center gap-3 text-[15px] sm:text-base font-semibold text-white"
              >
                <span className="w-8 h-8 rounded-full bg-[#FACC15] text-[#2E1065] flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4" strokeWidth={2.6} />
                </span>
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Today's Deliveries Pill Card */}
        <div className="relative self-start bg-[#FACC15] text-[#2E1065] rounded-[28px] px-7 py-4.5 shadow-[0_16px_34px_rgba(0,0,0,0.22)]">
          <div className="text-[13px] font-bold">Today&apos;s Deliveries</div>
          <div className="text-[40px] sm:text-[44px] font-extrabold leading-[1.1] tabular-nums">
            {todayDeliveredCount}{' '}
            <span className="text-lg font-extrabold">Orders</span>
          </div>
        </div>
      </section>

      {/* Right Sign-in Card Panel */}
      <section className="flex-1 min-w-0 flex items-center justify-center p-6 sm:p-8 lg:p-12 bg-[#F8F5FF]">
        <div className="w-full max-w-[440px] bg-white border border-[#EDE9FE] rounded-[28px] p-7 sm:p-9 shadow-[0_10px_28px_rgba(76,29,149,0.10)]">
          <h2 className="text-[28px] sm:text-[30px] font-extrabold text-[#1E1338] leading-tight">
            Partner sign in
          </h2>
          <p className="text-sm font-medium text-[#6B6488] mt-1.5">
            Use the ID and password given by your order manager.
          </p>

          <form onSubmit={handleSubmit} className="mt-5" noValidate>
            <label
              htmlFor="pid"
              className="block text-[13px] font-bold text-[#1E1338] mb-1.5"
            >
              Partner ID
            </label>
            <input
              id="pid"
              type="text"
              value={partnerId}
              onChange={(e) => setPartnerId(e.target.value)}
              placeholder="e.g. DP-0001"
              autoComplete="username"
              className="w-full h-[52px] rounded-2xl border border-[#DDD6FE] px-4 text-[15px] font-semibold text-[#1E1338] bg-white focus:outline-none focus:border-[#4C1D95] focus:ring-2 focus:ring-[#4C1D95]/15 tabular-nums"
            />

            <label
              htmlFor="pw"
              className="block text-[13px] font-bold text-[#1E1338] mt-4 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="pw"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="w-full h-[52px] rounded-2xl border border-[#DDD6FE] pl-4 pr-12 text-[15px] font-semibold text-[#1E1338] bg-white focus:outline-none focus:border-[#4C1D95] focus:ring-2 focus:ring-[#4C1D95]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#6B6488] hover:text-[#4C1D95]"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-3 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-700"
              >
                {error}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 my-4 text-[13px] font-semibold">
              <label className="flex items-center gap-2 cursor-pointer select-none min-h-[44px]">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="w-[18px] h-[18px] accent-[#4C1D95] rounded"
                />
                <span>Keep me signed in</span>
              </label>
              <button
                type="button"
                onClick={() => setShowForgotHelp((prev) => !prev)}
                className="text-[#6D28D9] font-bold hover:underline min-h-[44px] px-1"
              >
                Forgot password?
              </button>
            </div>

            {showForgotHelp && (
              <div className="mb-4 rounded-2xl bg-[#FEF9C3] border border-[#FACC15] p-3.5 text-xs text-[#2E1065] relative">
                <button
                  type="button"
                  onClick={() => setShowForgotHelp(false)}
                  aria-label="Close help"
                  className="absolute right-2 top-2 w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#FACC15]/40"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1.5 font-extrabold">
                  <HelpCircle className="w-4 h-4" />
                  <span>Password reset assistance</span>
                </div>
                <p className="mt-1 font-medium leading-relaxed pr-6">
                  Contact your Ananth Mart Store order manager to reset credentials for{' '}
                  <span className="font-bold tabular-nums">{partnerId || 'DP-0001'}</span>, or sign in with the pre-filled demo partner credentials.
                </p>
              </div>
            )}

            <button
              type="submit"
              className="w-full h-[56px] rounded-[28px] bg-[#FACC15] hover:bg-[#f6c404] active:scale-[0.99] transition-all text-[#2E1065] text-base font-extrabold shadow-[0_6px_16px_rgba(250,204,21,0.45)] flex items-center justify-center"
            >
              Sign in
            </button>
          </form>

          <div className="flex items-center gap-2 mt-5 text-xs font-semibold text-[#6B6488]">
            <Lock className="w-4 h-4 shrink-0" />
            <span>You will only see orders assigned to you.</span>
          </div>
        </div>
      </section>
    </div>
  );
}
