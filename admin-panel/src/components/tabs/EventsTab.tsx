import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Search,
  Users,
  MapPin,
  Mic,
  LayoutGrid,
  Table as TableIcon,
  RefreshCw,
  Edit3,
  X,
  Sparkles,
  Check,
  Save,
  Tag,
  Lock,
} from 'lucide-react';
import type { EventItem } from '../../types';

export interface EventsTabProps {
  initialEvents?: EventItem[];
  onEventsUpdated?: (events: EventItem[]) => void;
}

export const EventsTab: React.FC<EventsTabProps> = ({
  initialEvents,
  onEventsUpdated,
}) => {
  const [events, setEvents] = useState<EventItem[]>(initialEvents || []);

  useEffect(() => {
    if (initialEvents && initialEvents.length > 0) {
      setEvents(initialEvents);
    }
  }, [initialEvents]);
  const [isLoading, setIsLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [modalMode, setModalMode] = useState<'inspect' | 'edit'>('inspect');
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Edit form state
  const [editFormData, setEditFormData] = useState<{
    cost: number;
    capacity: number;
    seatsSold: number;
    isFree: boolean;
    status: string;
    speaker: string;
    location: string;
  }>({
    cost: 39,
    capacity: 100,
    seatsSold: 0,
    isFree: false,
    status: 'Published',
    speaker: '',
    location: '',
  });

  // Fetch events from API on mount
  useEffect(() => {
    let isMounted = true;
    const fetchEvents = async () => {
      try {
        setIsLoading(true);
        const res = await fetch('/api/events', {
          headers: {
            'x-admin-key': 'eventupdate@quantumveda',
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.events) && data.events.length > 0) {
            // Normalize backend events to EventItem shape
            const normalized: EventItem[] = data.events.map((e: any) => ({
              id: e.id,
              title: e.publicMetadata?.title || e.title || 'Untitled Event',
              date: e.publicMetadata?.date || e.date || '',
              format: e.publicMetadata?.format || e.format || 'Live webinar',
              speaker: e.publicMetadata?.speaker || e.speaker || 'Instructor',
              location: e.publicMetadata?.location || e.location || 'Online',
              summary: e.publicMetadata?.summary || e.summary || '',
              pricing: {
                cost: typeof e.pricing?.cost === 'number' ? e.pricing.cost : 39,
                currency: e.pricing?.currency || 'INR',
                isFree: Boolean(e.pricing?.isFree),
                capacity: typeof e.pricing?.capacity === 'number' ? e.pricing.capacity : 100,
                seatsSold: typeof e.pricing?.seatsSold === 'number' ? e.pricing.seatsSold : 0,
              },
              cmsState: e.cmsState || { status: 'Published' },
            }));

            if (isMounted) {
              setEvents(normalized);
              onEventsUpdated?.(normalized);
            }
          }
        }
      } catch {
        // Keep seed fallback if offline
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchEvents();
    return () => {
      isMounted = false;
    };
  }, [onEventsUpdated]);

  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/events', {
        headers: { 'x-admin-key': 'eventupdate@quantumveda' },
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.events?.length) {
          const normalized: EventItem[] = data.events.map((e: any) => ({
            id: e.id,
            title: e.publicMetadata?.title || e.title || 'Untitled Event',
            date: e.publicMetadata?.date || e.date || '',
            format: e.publicMetadata?.format || e.format || 'Live webinar',
            speaker: e.publicMetadata?.speaker || e.speaker || 'Instructor',
            location: e.publicMetadata?.location || e.location || 'Online',
            summary: e.publicMetadata?.summary || e.summary || '',
            pricing: {
              cost: typeof e.pricing?.cost === 'number' ? e.pricing.cost : 39,
              currency: e.pricing?.currency || 'INR',
              isFree: Boolean(e.pricing?.isFree),
              capacity: typeof e.pricing?.capacity === 'number' ? e.pricing.capacity : 100,
              seatsSold: typeof e.pricing?.seatsSold === 'number' ? e.pricing.seatsSold : 0,
            },
            cmsState: e.cmsState || { status: 'Published' },
          }));
          setEvents(normalized);
          onEventsUpdated?.(normalized);
        }
      }
    } catch {
      // keep fallback
    } finally {
      setTimeout(() => setIsLoading(false), 300);
    }
  };

  const handleOpenInspect = (event: EventItem) => {
    setSelectedEvent(event);
    setModalMode('inspect');
  };

  const handleOpenEdit = (event: EventItem) => {
    setSelectedEvent(event);
    setEditFormData({
      cost: event.pricing.cost,
      capacity: event.pricing.capacity,
      seatsSold: event.pricing.seatsSold,
      isFree: event.pricing.isFree,
      status: event.cmsState?.status || 'Published',
      speaker: event.speaker,
      location: event.location,
    });
    setModalMode('edit');
    setSaveNotice(null);
  };

  const handleSaveEvent = async () => {
    if (!selectedEvent) return;
    setIsSaving(true);
    setSaveNotice(null);

    const updatedEvent: EventItem = {
      ...selectedEvent,
      speaker: editFormData.speaker,
      location: editFormData.location,
      pricing: {
        ...selectedEvent.pricing,
        cost: Number(editFormData.cost),
        capacity: Number(editFormData.capacity),
        seatsSold: Number(editFormData.seatsSold),
        isFree: editFormData.isFree || Number(editFormData.cost) === 0,
      },
      cmsState: {
        ...selectedEvent.cmsState,
        status: editFormData.status,
      },
    };

    try {
      await fetch('/api/events', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': 'eventupdate@quantumveda',
        },
        body: JSON.stringify({
          eventId: selectedEvent.id,
          pricing: updatedEvent.pricing,
          cmsState: updatedEvent.cmsState,
          publicMetadata: {
            speaker: updatedEvent.speaker,
            location: updatedEvent.location,
          },
        }),
      });
    } catch (err) {
      console.warn('API update fallback to optimistic UI:', err);
    }

    const updatedList = events.map((e) => (e.id === selectedEvent.id ? updatedEvent : e));
    setEvents(updatedList);
    setSelectedEvent(updatedEvent);
    onEventsUpdated?.(updatedList);
    setIsSaving(false);
    setSaveNotice('Event updated successfully in local state!');
    setTimeout(() => setSaveNotice(null), 2500);
  };

  // Filtered Events
  const filteredEvents = useMemo(() => {
    return events.filter((evt) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        evt.title.toLowerCase().includes(q) ||
        evt.speaker.toLowerCase().includes(q) ||
        evt.summary.toLowerCase().includes(q) ||
        evt.location.toLowerCase().includes(q) ||
        evt.format.toLowerCase().includes(q);

      const matchesFormat =
        formatFilter === 'all' ||
        evt.format.toLowerCase().includes(formatFilter.toLowerCase());

      const isUpcoming =
        evt.cmsState?.isUpcoming ||
        evt.id.includes('gaia') ||
        new Date(evt.date).getFullYear() >= 2026;

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'upcoming' && isUpcoming) ||
        (statusFilter === 'past' && !isUpcoming);

      return matchesSearch && matchesFormat && matchesStatus;
    });
  }, [events, searchQuery, formatFilter, statusFilter]);

  // Telemetry Aggregates
  const upcomingCount = useMemo(() => {
    return events.filter(
      (evt) => evt.cmsState?.isUpcoming || (evt.date && new Date(evt.date).getTime() > Date.now())
    ).length;
  }, [events]);

  const totalSeatsSold = useMemo(() => {
    return events.reduce((acc, e) => acc + (e.pricing?.seatsSold || 0), 0);
  }, [events]);

  const totalEventCapacity = useMemo(() => {
    return events.reduce((acc, e) => acc + (e.pricing?.capacity || 100), 0);
  }, [events]);

  return (
    <div className="space-y-6">
      {/* Top Banner Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Events</span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-100">{events.length}</div>
          <div className="text-xs text-slate-500 mt-1">{events.length} Database Events Loaded</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Upcoming Lectures</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-400">{upcomingCount}</div>
          <div className="text-xs text-emerald-400/80 mt-1 font-mono">
            {upcomingCount === 1 ? '1 Scheduled Event' : `${upcomingCount} Scheduled Events`}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Seats Sold</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-400">{totalSeatsSold}</div>
          <div className="text-xs text-slate-500 mt-1">Across all lectures</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Overall Capacity</span>
            <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
              <Tag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-100">{totalEventCapacity}</div>
          <div className="text-xs text-slate-500 mt-1">Max auditorium slots</div>
        </div>
      </div>

      {/* Filter & View Switcher Bar */}
      <div className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-3 sm:p-4 flex flex-col lg:flex-row items-center justify-between gap-3">
        {/* Left Filters */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          {/* Format Filter */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {[
              { id: 'all', label: 'All Formats' },
              { id: 'webinar', label: 'Live Webinar' },
              { id: 'course', label: 'Foundational Course' },
            ].map((fmt) => (
              <button
                key={fmt.id}
                onClick={() => setFormatFilter(fmt.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  formatFilter === fmt.id
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {fmt.label}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            {[
              { id: 'all', label: 'All' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'past', label: 'Archive/Past' },
            ].map((st) => (
              <button
                key={st.id}
                onClick={() => setStatusFilter(st.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  statusFilter === st.id
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right Search & View Mode */}
        <div className="flex items-center gap-2 w-full lg:w-auto justify-end">
          <div className="relative flex-1 lg:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Enter search query..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/60"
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

          {/* View Mode Toggle: Cards vs Table */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 shrink-0">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Cards View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Table View"
            >
              <TableIcon className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 border border-slate-700 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            title="Refresh Events"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-cyan-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Skeletons while loading */}
      {isLoading && events.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="rounded-3xl bg-slate-900/40 border border-slate-800/60 p-5 animate-pulse space-y-4"
            >
              <div className="flex justify-between items-center">
                <div className="h-4 bg-slate-800 rounded w-1/4" />
                <div className="h-4 bg-slate-800 rounded w-1/5" />
              </div>
              <div className="h-6 bg-slate-800 rounded w-3/4" />
              <div className="space-y-2 pt-2">
                <div className="h-3 bg-slate-800/60 rounded w-1/2" />
                <div className="h-3 bg-slate-800/60 rounded w-2/3" />
              </div>
              <div className="h-10 bg-slate-800/40 rounded-xl" />
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-16 rounded-3xl bg-slate-900/40 border border-slate-800 text-slate-400">
          <Calendar className="w-12 h-12 mx-auto mb-3 text-slate-600" />
          <p className="text-base font-semibold text-slate-300">No Events Scheduled</p>
          <p className="text-xs text-slate-500 mt-1">
            No webinars or lectures are currently registered in the database.
          </p>
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="mt-4 px-4 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh Events
          </button>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div className="text-center py-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-slate-400">
          <Calendar className="w-10 h-10 mx-auto mb-3 text-slate-600" />
          <p className="text-sm font-medium text-slate-300">No events matched your search</p>
          <p className="text-xs text-slate-500 mt-1">Try resetting the format filter or search term</p>
          <button
            onClick={() => {
              setSearchQuery('');
              setFormatFilter('all');
              setStatusFilter('all');
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-cyan-400 hover:bg-slate-700 cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        /* CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredEvents.map((evt) => {
            const seatsSold = evt.pricing?.seatsSold || 0;
            const capacity = evt.pricing?.capacity || 100;
            const soldPct = Math.min(100, Math.round((seatsSold / capacity) * 100));
            const isUpcoming =
              evt.cmsState?.isUpcoming ||
              evt.id.includes('gaia') ||
              new Date(evt.date).getFullYear() >= 2026;

            return (
              <div
                key={evt.id}
                className="rounded-3xl bg-slate-900/90 border border-slate-800/90 hover:border-slate-700 p-5 flex flex-col justify-between transition-all duration-300 group shadow-md hover:shadow-cyan-950/20"
              >
                <div>
                  {/* Card Header Badges */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                      {evt.format}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {isUpcoming ? (
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Upcoming
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
                          Published
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-bold text-slate-100 group-hover:text-cyan-300 transition-colors line-clamp-2 leading-snug">
                    {evt.title}
                  </h3>

                  {/* Metadata: Date, Speaker, Location */}
                  <div className="space-y-1.5 mt-3 pt-3 border-t border-slate-800/60 text-xs text-slate-300">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span className="font-mono text-slate-300">{evt.date}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Mic className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                      <span className="truncate">{evt.speaker}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">{evt.location}</span>
                    </div>
                  </div>

                  {/* Summary Snippet */}
                  <p className="text-xs text-slate-400 mt-3 line-clamp-2 leading-relaxed">
                    {evt.summary}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-800/80">
                  {/* Pricing & Capacity Row */}
                  <div className="flex items-center justify-between text-xs mb-2">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-mono uppercase text-slate-400">Price:</span>
                      {evt.pricing.isFree || evt.pricing.cost === 0 ? (
                        <span className="font-bold text-emerald-400 font-mono">Free</span>
                      ) : (
                        <span className="font-bold text-cyan-300 font-mono">
                          ₹{evt.pricing.cost} INR
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-400 font-mono">
                      <span className="text-slate-200 font-bold">{seatsSold}</span> / {capacity} seats ({soldPct}%)
                    </div>
                  </div>

                  {/* Capacity Progress Bar */}
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mb-4">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        soldPct > 80
                          ? 'bg-rose-500'
                          : soldPct > 50
                          ? 'bg-amber-400'
                          : 'bg-gradient-to-r from-cyan-400 to-blue-500'
                      }`}
                      style={{ width: `${Math.max(3, soldPct)}%` }}
                    />
                  </div>

                  {/* Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpenInspect(evt)}
                      className="flex-1 py-1.5 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer text-center"
                    >
                      Inspect
                    </button>
                    <button
                      onClick={() => handleOpenEdit(evt)}
                      className="flex-1 py-1.5 px-2.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-semibold border border-cyan-500/40 transition-colors cursor-pointer text-center"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Event Title</th>
                  <th className="py-3 px-4">Format</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Speaker & Location</th>
                  <th className="py-3 px-4">Pricing</th>
                  <th className="py-3 px-4">Capacity & Seats</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredEvents.map((evt) => {
                  const seatsSold = evt.pricing?.seatsSold || 0;
                  const capacity = evt.pricing?.capacity || 100;
                  const soldPct = Math.min(100, Math.round((seatsSold / capacity) * 100));
                  const isUpcoming =
                    evt.cmsState?.isUpcoming ||
                    evt.id.includes('gaia') ||
                    new Date(evt.date).getFullYear() >= 2026;

                  return (
                    <tr
                      key={evt.id}
                      className="hover:bg-slate-800/40 transition-colors group"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isUpcoming ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Upcoming
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
                            Published
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-bold text-slate-100 group-hover:text-cyan-300 transition-colors truncate">
                          {evt.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-sm mt-0.5">
                          {evt.summary}
                        </div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="text-[11px] font-medium text-cyan-300 bg-cyan-950/40 px-2 py-0.5 rounded-md border border-cyan-800/40">
                          {evt.format}
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap font-mono text-slate-300">
                        {evt.date}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-slate-200">{evt.speaker}</div>
                        <div className="text-[11px] text-slate-400">{evt.location}</div>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap font-mono">
                        {evt.pricing.isFree || evt.pricing.cost === 0 ? (
                          <span className="font-bold text-emerald-400">Free</span>
                        ) : (
                          <span className="font-bold text-cyan-300">₹{evt.pricing.cost}</span>
                        )}
                      </td>

                      <td className="py-3 px-4 min-w-[140px]">
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
                          <span>{seatsSold} / {capacity}</span>
                          <span className="text-cyan-400 font-semibold">{soldPct}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                            style={{ width: `${Math.max(3, soldPct)}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenInspect(evt)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 cursor-pointer"
                            title="Inspect Details"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(evt)}
                            className="p-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 cursor-pointer"
                            title="Quick Edit"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EVENT MODAL (Inspect & Edit) */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-100 line-clamp-1">
                    {modalMode === 'edit' ? `Edit Event: ${selectedEvent.title}` : selectedEvent.title}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">ID: {selectedEvent.id}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {modalMode === 'inspect' ? (
                  <button
                    onClick={() => handleOpenEdit(selectedEvent)}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 text-xs font-semibold border border-cyan-500/40 flex items-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                ) : (
                  <button
                    onClick={() => setModalMode('inspect')}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Inspect
                  </button>
                )}
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Save Notice */}
            {saveNotice && (
              <div className="my-4 p-3 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                {saveNotice}
              </div>
            )}

            {/* Inspect View */}
            {modalMode === 'inspect' && (
              <div className="py-4 space-y-5">
                <div>
                  <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400 font-semibold mb-1">
                    Summary & Overview
                  </h4>
                  <p className="text-sm text-slate-200 leading-relaxed">{selectedEvent.summary}</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-mono uppercase">Ticket Price</span>
                    <div className="text-base font-bold text-cyan-300 font-mono mt-0.5">
                      {selectedEvent.pricing.isFree ? 'FREE' : `₹${selectedEvent.pricing.cost} INR`}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-mono uppercase">Seats Sold</span>
                    <div className="text-base font-bold text-purple-400 font-mono mt-0.5">
                      {selectedEvent.pricing.seatsSold}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-mono uppercase">Max Capacity</span>
                    <div className="text-base font-bold text-slate-300 font-mono mt-0.5">
                      {selectedEvent.pricing.capacity}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-[10px] text-slate-400 font-mono uppercase">Date</span>
                    <div className="text-xs font-bold text-slate-200 font-mono mt-1">
                      {selectedEvent.date}
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-2">
                  <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Gated Access & Meeting Entitlements</span>
                  </div>
                  <div className="text-xs text-slate-300 space-y-1">
                    <div>
                      <strong className="text-slate-400">Meeting Room:</strong>{' '}
                      <span className="font-mono text-cyan-300">
                        {selectedEvent.location === 'Google Meet' || selectedEvent.id.includes('gaia')
                          ? 'https://meet.google.com/abc-defg-hij'
                          : 'Online Gateway Active'}
                      </span>
                    </div>
                    <div>
                      <strong className="text-slate-400">Community Channel:</strong>{' '}
                      <span className="font-mono text-cyan-300">https://discord.gg/quantumveda</span>
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80">
                  <span className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                    Raw Event Document
                  </span>
                  <pre className="text-[11px] font-mono text-cyan-400/90 overflow-x-auto max-h-40 p-2 rounded-lg bg-slate-900">
                    {JSON.stringify(selectedEvent, null, 2)}
                  </pre>
                </div>
              </div>
            )}

            {/* Edit View */}
            {modalMode === 'edit' && (
              <div className="py-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Ticket Price (INR)
                    </label>
                    <input
                      type="number"
                      placeholder="Enter input..."
                      value={editFormData.cost}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, cost: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-cyan-300 font-mono focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Auditorium Capacity
                    </label>
                    <input
                      type="number"
                      placeholder="Enter input..."
                      value={editFormData.capacity}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, capacity: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Seats Sold
                    </label>
                    <input
                      type="number"
                      placeholder="Enter input..."
                      value={editFormData.seatsSold}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, seatsSold: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Speaker
                    </label>
                    <input
                      type="text"
                      placeholder="Enter input..."
                      value={editFormData.speaker}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, speaker: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-200 focus:border-cyan-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Location / Platform
                    </label>
                    <input
                      type="text"
                      placeholder="Enter input..."
                      value={editFormData.location}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, location: e.target.value })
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
                      <option value="Published">Published</option>
                      <option value="Upcoming">Upcoming</option>
                      <option value="Draft">Draft</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Modal Footer */}
            <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
              <button
                onClick={() => setSelectedEvent(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition-colors cursor-pointer"
              >
                Close
              </button>

              {modalMode === 'edit' && (
                <button
                  onClick={handleSaveEvent}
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

export default EventsTab;
