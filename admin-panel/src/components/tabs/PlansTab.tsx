import React, { useState, useEffect, useMemo } from 'react';
import {
  CreditCard,
  CheckCircle2,
  Users,
  Clock,
  Sparkles,
  Layers,
  Edit3,
  Search,
  RefreshCw,
  X,
  Save,
  Check,
  TrendingUp,
  Package,
  Info,
} from 'lucide-react';
import type { PlanItem } from '../../types';

export interface PlansTabProps {
  initialPlans?: PlanItem[];
  onPlansUpdated?: (updatedPlans: PlanItem[]) => void;
}

export const PlansTab: React.FC<PlansTabProps> = ({
  initialPlans,
  onPlansUpdated,
}) => {
  const [plans, setPlans] = useState<PlanItem[]>(initialPlans || []);

  useEffect(() => {
    if (initialPlans && initialPlans.length > 0) {
      setPlans(initialPlans);
    }
  }, [initialPlans]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTrack, setSelectedTrack] = useState<string>('all');
  const [activeModalPlan, setActiveModalPlan] = useState<PlanItem | null>(null);
  const [modalMode, setModalMode] = useState<'inspect' | 'edit'>('inspect');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState<string | null>(null);

  // Form states for editing
  const [editFormData, setEditFormData] = useState<{
    earlyBirdPrice: number;
    regularPrice: number;
    earlyBirdLimit: number;
    totalCapacity: number;
    durationLabel: string;
    status: string;
    description: string;
  }>({
    earlyBirdPrice: 0,
    regularPrice: 0,
    earlyBirdLimit: 0,
    totalCapacity: 0,
    durationLabel: '',
    status: 'active',
    description: '',
  });

  // Fetch plans from API on mount
  useEffect(() => {
    let isMounted = true;
    const fetchPlans = async () => {
      try {
        setIsLoading(true);
        const res = await fetch('/api/plans', {
          headers: {
            'x-admin-key': 'eventupdate@quantumveda',
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.plans) && data.plans.length > 0) {
            if (isMounted) {
              setPlans(data.plans);
              onPlansUpdated?.(data.plans);
            }
          }
        }
      } catch {
        // Fallback to empty/initial state if server is offline
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchPlans();
    return () => {
      isMounted = false;
    };
  }, [onPlansUpdated]);

  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/plans', {
        headers: { 'x-admin-key': 'eventupdate@quantumveda' },
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.plans?.length) {
          setPlans(data.plans);
          onPlansUpdated?.(data.plans);
        }
      }
    } catch {
      // Keep existing
    } finally {
      setTimeout(() => setIsLoading(false), 300);
    }
  };

  const handleOpenInspect = (plan: PlanItem) => {
    setActiveModalPlan(plan);
    setModalMode('inspect');
  };

  const handleOpenEdit = (plan: PlanItem) => {
    setActiveModalPlan(plan);
    setEditFormData({
      earlyBirdPrice: plan.pricing.earlyBirdPrice,
      regularPrice: plan.pricing.regularPrice,
      earlyBirdLimit: plan.pricing.earlyBirdLimit,
      totalCapacity: plan.pricing.totalCapacity,
      durationLabel: plan.durationLabel,
      status: plan.status || 'active',
      description: plan.description,
    });
    setModalMode('edit');
    setSaveSuccessNotice(null);
  };

  const handleSavePlanEdit = async () => {
    if (!activeModalPlan) return;
    setIsSaving(true);
    setSaveSuccessNotice(null);

    const updatedPlan: PlanItem = {
      ...activeModalPlan,
      durationLabel: editFormData.durationLabel,
      status: editFormData.status,
      description: editFormData.description,
      pricing: {
        ...activeModalPlan.pricing,
        earlyBirdPrice: Number(editFormData.earlyBirdPrice),
        regularPrice: Number(editFormData.regularPrice),
        earlyBirdLimit: Number(editFormData.earlyBirdLimit),
        totalCapacity: Number(editFormData.totalCapacity),
      },
    };

    try {
      await fetch('/api/plans', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': 'eventupdate@quantumveda',
        },
        body: JSON.stringify({
          planId: activeModalPlan.id,
          pricing: updatedPlan.pricing,
          durationLabel: updatedPlan.durationLabel,
          status: updatedPlan.status,
          description: updatedPlan.description,
        }),
      });
    } catch (err) {
      console.warn('API update fallback to optimistic state:', err);
    }

    // Optimistically update state
    const newPlans = plans.map((p) => (p.id === activeModalPlan.id ? updatedPlan : p));
    setPlans(newPlans);
    setActiveModalPlan(updatedPlan);
    onPlansUpdated?.(newPlans);
    setIsSaving(false);
    setSaveSuccessNotice('Pricing & capacity updated successfully!');
    setTimeout(() => {
      setSaveSuccessNotice(null);
    }, 2500);
  };

  // Filtered plans
  const filteredPlans = useMemo(() => {
    return plans.filter((plan) => {
      const matchesTrack =
        selectedTrack === 'all' ||
        (plan.trackId && plan.trackId.toLowerCase() === selectedTrack.toLowerCase()) ||
        (selectedTrack === 'builder' && plan.id.toLowerCase().includes('builder')) ||
        (selectedTrack === 'innovators' && plan.id.toLowerCase().includes('innovator')) ||
        (selectedTrack === 'learners' && plan.id.toLowerCase().includes('learner'));

      const q = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !q ||
        plan.title.toLowerCase().includes(q) ||
        plan.description.toLowerCase().includes(q) ||
        plan.id.toLowerCase().includes(q) ||
        plan.features.some((f) => f.toLowerCase().includes(q));

      return matchesTrack && matchesQuery;
    });
  }, [plans, selectedTrack, searchQuery]);

  // Overall metrics calculation
  const totalEnrolled = useMemo(() => {
    return plans.reduce((acc, p) => acc + (p.pricing?.membersEnrolled || 0), 0);
  }, [plans]);

  const totalCapacity = useMemo(() => {
    return plans.reduce((acc, p) => acc + (p.pricing?.totalCapacity || 0), 0);
  }, [plans]);

  const overallOccupancyPct = totalCapacity > 0 ? Math.round((totalEnrolled / totalCapacity) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Banner & Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Cohorts</span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-100">{plans.length}</div>
          <div className="text-xs text-slate-500 mt-1">{plans.length} Distinct Flight Tracks</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Enrolled</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-100">{totalEnrolled}</div>
          <div className="text-xs text-purple-400/80 mt-1 font-mono">Disciples in Cohorts</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Seat Capacity</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-100">{totalCapacity}</div>
          <div className="text-xs text-slate-500 mt-1">Max intake limit</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Cohort Occupancy</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-400">{overallOccupancyPct}%</div>
          <div className="text-xs text-slate-500 mt-1">{totalEnrolled} of {totalCapacity} seats filled</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Track Filter Buttons */}
        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          {[
            { id: 'all', label: 'All Plans' },
            { id: 'builder', label: 'Builder Track' },
            { id: 'innovators', label: 'Innovators' },
            { id: 'learners', label: 'Learners' },
          ].map((track) => (
            <button
              key={track.id}
              onClick={() => setSelectedTrack(track.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                selectedTrack === track.id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              {track.label}
            </button>
          ))}
        </div>

        {/* Search input + Refresh button */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Enter search query..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/40 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="flex items-center justify-center p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 border border-slate-700 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            title="Refresh Plans"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-cyan-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Skeletons while loading */}
      {isLoading && plans.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="rounded-3xl bg-slate-900/40 border border-slate-800/60 p-6 animate-pulse space-y-4"
            >
              <div className="flex justify-between items-center">
                <div className="h-4 bg-slate-800 rounded w-1/4" />
                <div className="h-4 bg-slate-800 rounded w-1/6" />
              </div>
              <div className="h-6 bg-slate-800 rounded w-3/4" />
              <div className="h-12 bg-slate-800/60 rounded" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-16 bg-slate-800/40 rounded-xl" />
                <div className="h-16 bg-slate-800/40 rounded-xl" />
              </div>
              <div className="h-10 bg-slate-800/30 rounded" />
            </div>
          ))}
        </div>
      ) : plans.length === 0 ? (
        <div className="text-center py-16 rounded-3xl bg-slate-900/40 border border-slate-800 text-slate-400">
          <CreditCard className="w-12 h-12 mx-auto mb-3 text-slate-600" />
          <p className="text-base font-semibold text-slate-300">No Mission Plans Available</p>
          <p className="text-xs text-slate-500 mt-1">
            No cohort plans have been configured or loaded from the database yet.
          </p>
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="mt-4 px-4 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Plans
          </button>
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="text-center py-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-slate-400">
          <CreditCard className="w-10 h-10 mx-auto mb-3 text-slate-600" />
          <p className="text-sm font-medium text-slate-300">No plans matched your search</p>
          <p className="text-xs text-slate-500 mt-1">Try resetting the track filter or search term</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedTrack('all');
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-cyan-400 hover:bg-slate-700"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        /* Plans Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-6">
          {filteredPlans.map((plan) => {
            const enrolled = plan.pricing?.membersEnrolled || 0;
            const capacity = plan.pricing?.totalCapacity || 1;
            const occupancyRate = Math.min(100, Math.round((enrolled / capacity) * 100));
            const earlyBird = plan.pricing?.earlyBirdPrice || 0;
            const regular = plan.pricing?.regularPrice || 0;
            const discountPct =
              regular > earlyBird ? Math.round(((regular - earlyBird) / regular) * 100) : 0;
            const isHardwareKit = plan.kitIncluded || plan.id.includes('with_kit');
            const isBuilder = plan.trackId === 'builder' || plan.id.includes('builder');

            return (
              <div
                key={plan.id}
                className={`relative rounded-3xl bg-slate-900/90 border transition-all duration-300 flex flex-col justify-between overflow-hidden group shadow-lg ${
                  plan.featured
                    ? 'border-cyan-500/40 shadow-cyan-500/10 ring-1 ring-cyan-500/30'
                    : 'border-slate-800/90 hover:border-slate-700 hover:shadow-cyan-950/20'
                }`}
              >
                {/* Top Accent Gradient Bar */}
                <div
                  className={`h-1.5 w-full bg-gradient-to-r ${
                    isBuilder
                      ? 'from-cyan-500 via-blue-500 to-indigo-500'
                      : plan.trackId === 'innovators'
                      ? 'from-amber-400 via-orange-500 to-rose-500'
                      : 'from-emerald-400 via-teal-500 to-cyan-500'
                  }`}
                />

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Badge Header Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        {/* Track ID Badge */}
                        <span
                          className={`text-[10px] font-mono uppercase tracking-wider font-bold px-2.5 py-1 rounded-lg border ${
                            isBuilder
                              ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                              : plan.trackId === 'innovators'
                              ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          }`}
                        >
                          {plan.trackId ? `${plan.trackId.toUpperCase()} TRACK` : 'MISSION VIKRAM'}
                        </span>

                        {/* Duration Badge */}
                        <span className="flex items-center gap-1 text-[11px] font-medium text-slate-300 bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700/60">
                          <Clock className="w-3 h-3 text-cyan-400" />
                          {plan.durationLabel || `${plan.durationMonths} Months`}
                        </span>

                        {/* Hardware Kit Badge */}
                        {isHardwareKit && (
                          <span className="flex items-center gap-1 text-[10px] font-semibold text-purple-300 bg-purple-500/15 px-2 py-1 rounded-lg border border-purple-500/30">
                            <Package className="w-3 h-3 text-purple-400" />
                            Hardware Kit Shipped
                          </span>
                        )}
                      </div>

                      {/* Status Pill */}
                      <div className="flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs px-2.5 py-1 rounded-full font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Active
                      </div>
                    </div>

                    {/* Plan Title & Subtitle */}
                    <div className="mb-4">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-black text-slate-100 tracking-tight">
                          {plan.title}
                        </h3>
                        {plan.featured && (
                          <span className="p-1 rounded-md bg-amber-500/20 text-amber-400" title="Featured Course">
                            <Sparkles className="w-4 h-4" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                        {plan.description}
                      </p>
                    </div>

                    {/* Pricing Cards Comparison */}
                    <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 mb-5">
                      {/* Early Bird Price Card */}
                      <div className="p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-500/20 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                            Early Bird Price
                          </span>
                          {discountPct > 0 && (
                            <span className="text-[9px] font-bold bg-cyan-500/20 text-cyan-300 px-1.5 py-0.5 rounded-md border border-cyan-500/30">
                              -{discountPct}%
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex items-baseline gap-1">
                          <span className="text-xs text-cyan-400/80 font-mono">₹</span>
                          <span className="text-2xl font-black text-cyan-300 font-mono">
                            {earlyBird.toLocaleString('en-IN')}
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal">INR</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                          Limit: First {plan.pricing.earlyBirdLimit} seats
                        </div>
                      </div>

                      {/* Regular Price Card */}
                      <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold">
                          Regular Price
                        </span>
                        <div className="mt-1.5 flex items-baseline gap-1">
                          <span className="text-xs text-slate-400 font-mono">₹</span>
                          <span className="text-2xl font-black text-slate-300 font-mono line-through opacity-80">
                            {regular.toLocaleString('en-IN')}
                          </span>
                          <span className="text-[10px] text-slate-500 font-normal">INR</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">
                          Standard cohort tuition
                        </div>
                      </div>
                    </div>

                    {/* Live Seats & Capacity Progress Bar */}
                    <div className="space-y-1.5 mb-5 p-3 rounded-2xl bg-slate-950/40 border border-slate-800/60">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 text-slate-300 font-medium">
                          <Users className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Live Enrolled</span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-slate-100 font-mono">{enrolled}</span>
                          <span className="text-slate-500 font-mono"> / {capacity} seats</span>
                          <span className="ml-2 text-xs font-semibold text-cyan-400">
                            ({occupancyRate}%)
                          </span>
                        </div>
                      </div>

                      {/* Progress Track */}
                      <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden relative">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            occupancyRate > 85
                              ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                              : occupancyRate > 50
                              ? 'bg-gradient-to-r from-cyan-500 to-blue-500'
                              : 'bg-gradient-to-r from-teal-400 to-cyan-400'
                          }`}
                          style={{ width: `${Math.max(4, occupancyRate)}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                        <span>Early Bird Limit: {plan.pricing.earlyBirdLimit}</span>
                        <span className="text-slate-400">
                          {capacity - enrolled > 0
                            ? `${capacity - enrolled} seats remaining`
                            : 'Cohort Full'}
                        </span>
                      </div>
                    </div>

                    {/* Features Checklist */}
                    <div className="space-y-2 mb-6">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
                        Curriculum & Entitlements
                      </span>
                      <ul className="space-y-2">
                        {plan.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-300">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span className="leading-snug">{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="pt-4 border-t border-slate-800/80 flex items-center gap-3">
                    <button
                      onClick={() => handleOpenInspect(plan)}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 text-xs font-semibold border border-slate-700/60 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Info className="w-3.5 h-3.5 text-cyan-400" />
                      Inspect Details
                    </button>

                    <button
                      onClick={() => handleOpenEdit(plan)}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-cyan-600/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-semibold border border-cyan-500/40 hover:border-cyan-500/60 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-cyan-500/10"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
                      Edit Pricing
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Plan Details / Edit Modal */}
      {activeModalPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400">
                  {modalMode === 'edit' ? <Edit3 className="w-5 h-5" /> : <Info className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-100">
                    {modalMode === 'edit' ? `Edit Pricing: ${activeModalPlan.title}` : activeModalPlan.title}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">Plan ID: {activeModalPlan.id}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {modalMode === 'inspect' ? (
                  <button
                    onClick={() => handleOpenEdit(activeModalPlan)}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 text-xs font-semibold border border-cyan-500/40 flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Mode
                  </button>
                ) : (
                  <button
                    onClick={() => setModalMode('inspect')}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Inspect Mode
                  </button>
                )}
                <button
                  onClick={() => setActiveModalPlan(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Success notification */}
            {saveSuccessNotice && (
              <div className="my-4 p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                {saveSuccessNotice}
              </div>
            )}

            {/* Modal Body: Inspect Mode */}
            {modalMode === 'inspect' && (
              <div className="py-4 space-y-5">
                <div>
                  <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold mb-1">
                    Description
                  </h4>
                  <p className="text-sm text-slate-200">{activeModalPlan.description}</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-mono uppercase">Early Bird</span>
                    <div className="text-base font-bold text-cyan-300 font-mono mt-0.5">
                      ₹{activeModalPlan.pricing.earlyBirdPrice}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-mono uppercase">Regular Price</span>
                    <div className="text-base font-bold text-slate-300 font-mono mt-0.5">
                      ₹{activeModalPlan.pricing.regularPrice}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-mono uppercase">Enrolled</span>
                    <div className="text-base font-bold text-purple-400 font-mono mt-0.5">
                      {activeModalPlan.pricing.membersEnrolled} / {activeModalPlan.pricing.totalCapacity}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-mono uppercase">Early Limit</span>
                    <div className="text-base font-bold text-amber-400 font-mono mt-0.5">
                      {activeModalPlan.pricing.earlyBirdLimit} Seats
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold mb-2">
                    Features & Entitlements
                  </h4>
                  <ul className="space-y-1.5">
                    {activeModalPlan.features.map((f, i) => (
                      <li key={i} className="flex items-center gap-2 text-xs text-slate-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80">
                  <span className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                    Raw Configuration Data
                  </span>
                  <pre className="text-[11px] font-mono text-cyan-400/90 overflow-x-auto max-h-40 p-2 rounded-lg bg-slate-900">
                    {JSON.stringify(activeModalPlan, null, 2)}
                  </pre>
                </div>
              </div>
            )}

            {/* Modal Body: Edit Mode */}
            {modalMode === 'edit' && (
              <div className="py-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Early Bird Price (INR)
                    </label>
                    <input
                      type="number"
                      placeholder="Enter input..."
                      value={editFormData.earlyBirdPrice}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, earlyBirdPrice: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-cyan-300 font-mono focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Regular Price (INR)
                    </label>
                    <input
                      type="number"
                      placeholder="Enter input..."
                      value={editFormData.regularPrice}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, regularPrice: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Early Bird Seat Limit
                    </label>
                    <input
                      type="number"
                      placeholder="Enter input..."
                      value={editFormData.earlyBirdLimit}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, earlyBirdLimit: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Total Cohort Capacity
                    </label>
                    <input
                      type="number"
                      placeholder="Enter input..."
                      value={editFormData.totalCapacity}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, totalCapacity: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Duration Label
                    </label>
                    <input
                      type="text"
                      placeholder="Enter input..."
                      value={editFormData.durationLabel}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, durationLabel: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Status
                    </label>
                    <select
                      value={editFormData.status}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, status: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
                    >
                      <option value="active">Active</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Course Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Enter input..."
                    value={editFormData.description}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, description: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Modal Footer */}
            <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
              <button
                onClick={() => setActiveModalPlan(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition-colors cursor-pointer"
              >
                Close
              </button>

              {modalMode === 'edit' && (
                <button
                  onClick={handleSavePlanEdit}
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-cyan-600/30 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlansTab;
