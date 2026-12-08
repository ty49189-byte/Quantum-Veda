import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Users,
  Search,
  Filter,
  Download,
  Eye,
  RefreshCw,
  X,
  CreditCard,
  ShieldCheck,
  Calendar,
  Phone,
  Sparkles,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  Zap,
  Activity,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import type { UserProfile } from '../../types';
import UserDetailModal from '../users/UserDetailModal';

export interface UsersTabProps {
  users?: UserProfile[];
  searchQuery?: string;
  onRefresh?: () => void;
  isLoading?: boolean;
  apiUrl?: string;
}

type FilterChip = 'all' | 'active30' | 'current7' | 'paid' | 'free';

type SortOption =
  | 'lastLogin_desc'
  | 'lastLogin_asc'
  | 'created_desc'
  | 'created_asc'
  | 'name_asc'
  | 'name_desc';


// Human-readable date formatter
function formatReadableDate(dateInput?: string | number | null): string {
  if (!dateInput) return '—';
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return String(dateInput);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return String(dateInput);
  }
}

// Check if a date string is within the last N days
function isWithinDays(dateInput?: string | number | null, days: number = 30): boolean {
  if (!dateInput) return false;
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return false;
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const maxMs = days * 24 * 60 * 60 * 1000;
    return diffMs >= 0 && diffMs <= maxMs;
  } catch {
    return false;
  }
}

// Plan badge resolver
function renderPlanBadge(plans: string[], hasPaidPlan: boolean) {
  if (!hasPaidPlan && (!plans || plans.length === 0)) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium bg-slate-800 text-slate-400 border border-slate-700">
        Free Explorer
      </span>
    );
  }

  const primaryPlan = plans[0]?.toLowerCase() || '';

  if (primaryPlan.includes('innovator')) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-950/90 text-purple-300 border border-purple-500/40 shadow-sm shadow-purple-900/30">
        <Sparkles className="w-3 h-3 text-purple-400" />
        Innovators (6M)
      </span>
    );
  }

  if (primaryPlan.includes('learner')) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-cyan-950/90 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-900/30">
        <Layers className="w-3 h-3 text-cyan-400" />
        Learners (3M)
      </span>
    );
  }

  if (primaryPlan.includes('builder') || primaryPlan.includes('kit')) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-950/90 text-amber-300 border border-amber-500/40 shadow-sm shadow-amber-900/30">
        <CreditCard className="w-3 h-3 text-amber-400" />
        Builder Track
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-950/90 text-blue-300 border border-blue-500/40">
      <ShieldCheck className="w-3 h-3 text-blue-400" />
      {plans[0] || 'Paid Member'}
    </span>
  );
}

export const UsersTab: React.FC<UsersTabProps> = ({
  users: propUsers,
  searchQuery: initialSearchQuery = '',
  onRefresh,
  isLoading: propIsLoading,
  apiUrl = '/api/admin-users',
}) => {
  const [users, setUsers] = useState<UserProfile[]>(propUsers || []);
  const [isLoading, setIsLoading] = useState<boolean>(propIsLoading || false);
  const [searchTerm, setSearchTerm] = useState<string>(initialSearchQuery);
  const [activeFilter, setActiveFilter] = useState<FilterChip>('all');
  const [sortOption, setSortOption] = useState<SortOption>('lastLogin_desc');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Sync external search query prop if changed
  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearchTerm(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  // Sync external users prop
  useEffect(() => {
    if (propUsers && propUsers.length > 0) {
      setUsers(propUsers);
    }
  }, [propUsers]);

  // Fetch users from /api/users
  const fetchUsersFromApi = useCallback(async () => {
    setIsLoading(true);
    try {
      let response = await fetch(apiUrl, {
        headers: { 'x-admin-key': 'eventupdate@quantumveda' }
      }).catch(() => null);

      if (!response || !response.ok) {
        response = await fetch('/api/users', {
          headers: { 'x-admin-key': 'eventupdate@quantumveda' }
        }).catch(() => null);
      }

      if (response && response.ok) {
        const data = await response.json();
        const list = Array.isArray(data) ? data : data.users || [];
        if (list.length > 0) {
          setUsers(list);
          setIsLoading(false);
          return;
        }
      }
      // If endpoint returns empty or fails, fall back to seed data
      setUsers([]);
    } catch (err) {
      console.warn('[UsersTab] Could not connect to /api/users, using domain seed data:', err);
      setUsers([]);
    } finally {
      setIsLoading(false);
    }
  }, [apiUrl]);

  // Initial fetch if propUsers not provided
  useEffect(() => {
    if (!propUsers || propUsers.length === 0) {
      fetchUsersFromApi();
    }
  }, [fetchUsersFromApi, propUsers]);

  const handleRefresh = () => {
    if (onRefresh) {
      onRefresh();
    } else {
      fetchUsersFromApi();
    }
  };

  // 1. Summary Statistics Cards
  const stats = useMemo(() => {
    const total = users.length;
    let active30Count = 0;
    let current7Count = 0;
    let paidCount = 0;
    let freeCount = 0;

    users.forEach((u) => {
      const isActive30 = u.isActive || isWithinDays(u.lastLoginAt, 30);
      const isCurrent7 = u.isCurrent || isWithinDays(u.lastLoginAt, 7);
      const hasPaid = u.hasPaidPlan || (u.purchasedPlans && u.purchasedPlans.length > 0);

      if (isActive30) active30Count++;
      if (isCurrent7) current7Count++;
      if (hasPaid) {
        paidCount++;
      } else {
        freeCount++;
      }
    });

    return {
      total,
      active30: active30Count,
      active30Pct: total > 0 ? Math.round((active30Count / total) * 100) : 0,
      current7: current7Count,
      current7Pct: total > 0 ? Math.round((current7Count / total) * 100) : 0,
      paid: paidCount,
      paidPct: total > 0 ? Math.round((paidCount / total) * 100) : 0,
      free: freeCount,
      freePct: total > 0 ? Math.round((freeCount / total) * 100) : 0,
    };
  }, [users]);

  // 2. Filter & Search Controls
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      // Search match
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !term ||
        u.name?.toLowerCase().includes(term) ||
        u.email?.toLowerCase().includes(term) ||
        u.phone?.toLowerCase().includes(term) ||
        u.uid?.toLowerCase().includes(term) ||
        u.id?.toLowerCase().includes(term);

      if (!matchesSearch) return false;

      // Filter chip match
      if (activeFilter === 'active30') {
        return u.isActive || isWithinDays(u.lastLoginAt, 30);
      }
      if (activeFilter === 'current7') {
        return u.isCurrent || isWithinDays(u.lastLoginAt, 7);
      }
      if (activeFilter === 'paid') {
        return u.hasPaidPlan || (u.purchasedPlans && u.purchasedPlans.length > 0);
      }
      if (activeFilter === 'free') {
        return !u.hasPaidPlan && (!u.purchasedPlans || u.purchasedPlans.length === 0);
      }

      return true;
    });
  }, [users, searchTerm, activeFilter]);

  // 3. Sorting
  const sortedUsers = useMemo(() => {
    const list = [...filteredUsers];

    list.sort((a, b) => {
      if (sortOption === 'lastLogin_desc') {
        const timeA = a.lastLoginAt ? new Date(a.lastLoginAt).getTime() : 0;
        const timeB = b.lastLoginAt ? new Date(b.lastLoginAt).getTime() : 0;
        return timeB - timeA;
      }
      if (sortOption === 'lastLogin_asc') {
        const timeA = a.lastLoginAt ? new Date(a.lastLoginAt).getTime() : 0;
        const timeB = b.lastLoginAt ? new Date(b.lastLoginAt).getTime() : 0;
        return timeA - timeB;
      }
      if (sortOption === 'created_desc') {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeB - timeA;
      }
      if (sortOption === 'created_asc') {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return timeA - timeB;
      }
      if (sortOption === 'name_asc') {
        return (a.name || '').localeCompare(b.name || '');
      }
      if (sortOption === 'name_desc') {
        return (b.name || '').localeCompare(a.name || '');
      }
      return 0;
    });

    return list;
  }, [filteredUsers, sortOption]);

  // Reset page when filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, activeFilter, sortOption]);

  // 4. Pagination
  const totalPages = Math.max(1, Math.ceil(sortedUsers.length / pageSize));
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedUsers.slice(start, start + pageSize);
  }, [sortedUsers, currentPage, pageSize]);

  // 5. CSV Export Handler
  const handleExportCsv = () => {
    if (sortedUsers.length === 0) return;

    try {
      const headers = [
        'UID',
        'Name',
        'Email',
        'Phone',
        'Status',
        'Paid Plan Status',
        'Purchased Plans',
        'Registered Events Count',
        'Registered Events',
        'Last Login Date',
        'Joined Date',
      ];

      const rows = sortedUsers.map((u) => [
        u.uid || u.id,
        u.name || '',
        u.email || '',
        u.phone || '',
        u.isActive ? 'Active' : 'Inactive',
        u.hasPaidPlan ? 'Paid' : 'Free',
        (u.purchasedPlans || []).join('; '),
        (u.registeredEvents || []).length,
        (u.registeredEvents || []).join('; '),
        u.lastLoginAt || '',
        u.createdAt || '',
      ]);

      const csvContent = [
        headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(','),
        ...rows.map((row) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
        ),
      ].join('\r\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      link.setAttribute('href', url);
      link.setAttribute('download', `quantum_veda_users_${dateStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportFeedback(`Exported ${sortedUsers.length} users to CSV`);
      setTimeout(() => setExportFeedback(null), 3500);
    } catch (err) {
      console.error('CSV Export Error:', err);
    }
  };

  const handleOpenUserDetail = (user: UserProfile) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedUser(null);
  };

  return (
    <div className="space-y-6">
      {/* Tab Header & Action Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-bold font-mono text-slate-100 flex items-center gap-2">
              <Users className="w-6 h-6 text-cyan-400" />
              Disciples & User Directory
            </h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-cyan-950/80 text-cyan-400 border border-cyan-800">
              {stats.total} total
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Aerospace researchers, student cohorts, and telemetry explorer accounts
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Refresh Button */}
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            aria-label="Refresh users directory"
            title="Refresh from server"
            className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300 hover:text-white hover:bg-slate-800 active:scale-95 transition-all flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          >
            <RefreshCw
              className={`w-4 h-4 text-cyan-400 ${isLoading ? 'animate-spin' : ''}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={sortedUsers.length === 0}
            aria-label="Export filtered user list to CSV file"
            className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs font-mono transition-all flex items-center gap-2 shadow-lg shadow-cyan-600/20 active:scale-95 disabled:opacity-50 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* CSV Export Success Toast */}
      {exportFeedback && (
        <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-mono flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{exportFeedback}</span>
        </div>
      )}

      {/* 1. Summary Cards Strip: 5 Core User Telemetry Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Total Users */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md relative overflow-hidden group hover:border-cyan-500/40 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Total Users
            </span>
            <div className="p-1.5 rounded-lg bg-cyan-950/70 border border-cyan-800/40 text-cyan-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-mono font-bold text-white tracking-tight">
              {stats.total}
            </span>
            <span className="text-[10px] text-cyan-400 font-mono">100%</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 truncate">
            Registered disciples
          </p>
        </div>

        {/* Active Users (30d) */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md relative overflow-hidden group hover:border-emerald-500/40 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Active (30d)
            </span>
            <div className="p-1.5 rounded-lg bg-emerald-950/70 border border-emerald-800/40 text-emerald-400">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-mono font-bold text-emerald-400 tracking-tight">
              {stats.active30}
            </span>
            <span className="text-[10px] text-emerald-400 font-mono font-semibold">
              {stats.active30Pct}%
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 truncate">
            Logged in past 30 days
          </p>
        </div>

        {/* Current Users (7d) */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md relative overflow-hidden group hover:border-blue-500/40 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Current (7d)
            </span>
            <div className="p-1.5 rounded-lg bg-blue-950/70 border border-blue-800/40 text-blue-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-mono font-bold text-blue-300 tracking-tight">
              {stats.current7}
            </span>
            <span className="text-[10px] text-blue-400 font-mono font-semibold">
              {stats.current7Pct}%
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 truncate">
            Active past week
          </p>
        </div>

        {/* Paid Plan Subscribers */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md relative overflow-hidden group hover:border-purple-500/40 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Paid Plans
            </span>
            <div className="p-1.5 rounded-lg bg-purple-950/70 border border-purple-800/40 text-purple-400">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-mono font-bold text-purple-300 tracking-tight">
              {stats.paid}
            </span>
            <span className="text-[10px] text-purple-400 font-mono font-semibold">
              {stats.paidPct}%
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 truncate">
            Cohort subscribers
          </p>
        </div>

        {/* Free / Unenrolled Users */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-md relative overflow-hidden group hover:border-slate-600 transition-all col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Free Users
            </span>
            <div className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-mono font-bold text-slate-200 tracking-tight">
              {stats.free}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              {stats.freePct}%
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 truncate">
            Unenrolled / Explorers
          </p>
        </div>
      </div>

      {/* 2. Filter & Search Controls Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3.5">
        {/* Search Input & Sort Dropdown Row */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input (searches Name, Email, Phone, UID) */}
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Enter search query..."
              aria-label="Enter search query"
              className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-xl bg-slate-950/90 border border-slate-800 text-slate-200 text-xs font-mono placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search input"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="users-sort-select"
              className="text-xs font-mono text-slate-400 hidden sm:flex items-center gap-1"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
              Sort:
            </label>
            <select
              id="users-sort-select"
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as SortOption)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800 text-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-cyan-500/50 cursor-pointer"
            >
              <option value="lastLogin_desc">Last Login (Recent First)</option>
              <option value="lastLogin_asc">Last Login (Oldest First)</option>
              <option value="created_desc">Joined Date (Newest First)</option>
              <option value="created_asc">Joined Date (Oldest First)</option>
              <option value="name_asc">Name (A → Z)</option>
              <option value="name_desc">Name (Z → A)</option>
            </select>
          </div>
        </div>

        {/* Filter Chips / Tabs Bar */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/60">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5 text-cyan-400" />
            Filter:
          </span>

          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-mono font-medium transition-all flex items-center gap-1.5 ${
              activeFilter === 'all'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/60 shadow-sm shadow-cyan-500/20'
                : 'bg-slate-950/80 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            All Users
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300">
              {stats.total}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('active30')}
            className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-mono font-medium transition-all flex items-center gap-1.5 ${
              activeFilter === 'active30'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/60 shadow-sm shadow-emerald-500/20'
                : 'bg-slate-950/80 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Active (30d)
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300">
              {stats.active30}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('current7')}
            className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-mono font-medium transition-all flex items-center gap-1.5 ${
              activeFilter === 'current7'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/60 shadow-sm shadow-blue-500/20'
                : 'bg-slate-950/80 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
            Current (7d)
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300">
              {stats.current7}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('paid')}
            className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-mono font-medium transition-all flex items-center gap-1.5 ${
              activeFilter === 'paid'
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/60 shadow-sm shadow-purple-500/20'
                : 'bg-slate-950/80 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <Sparkles className="w-3 h-3 text-purple-400" />
            Paid Plans
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300">
              {stats.paid}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('free')}
            className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-mono font-medium transition-all flex items-center gap-1.5 ${
              activeFilter === 'free'
                ? 'bg-slate-700/60 text-slate-200 border border-slate-600 shadow-sm'
                : 'bg-slate-950/80 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Free / Unenrolled
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-800 text-slate-300">
              {stats.free}
            </span>
          </button>

          {/* Results Counter */}
          <div className="ml-auto text-xs font-mono text-slate-400">
            Showing <span className="text-cyan-400 font-bold">{sortedUsers.length}</span> of {stats.total}
          </div>
        </div>
      </div>

      {/* 3. Responsive Data Table (Desktop) & Stacked Cards (Mobile) */}

      {/* Empty State */}
      {sortedUsers.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-dashed border-slate-800 space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-800/80 border border-slate-700 mx-auto flex items-center justify-center text-slate-400">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold font-mono text-slate-200">
            No disciples found matching criteria
          </h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Try adjusting your search query or reset the filter chip to view all registered seekers.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setActiveFilter('all');
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono text-cyan-400 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop & Tablet Table (Modern Web Guidance compliant: role="region", tabindex="0", sticky headers) */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Quantum Veda users table directory"
            className="hidden md:block overflow-x-auto overflow-y-auto max-h-[640px] rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-md shadow-xl focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
          >
            <table className="w-full text-left text-xs font-mono border-collapse">
              {/* Sticky Column Headers */}
              <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-md border-b border-slate-800 text-slate-400 uppercase tracking-wider select-none">
                <tr>
                  <th scope="col" className="py-3.5 px-4 font-semibold">User</th>
                  <th scope="col" className="py-3.5 px-4 font-semibold">Contact</th>
                  <th scope="col" className="py-3.5 px-4 font-semibold">Status</th>
                  <th scope="col" className="py-3.5 px-4 font-semibold">Plan Track</th>
                  <th scope="col" className="py-3.5 px-4 font-semibold text-center">Events</th>
                  <th scope="col" className="py-3.5 px-4 font-semibold">Last Login</th>
                  <th scope="col" className="py-3.5 px-4 font-semibold">Joined Date</th>
                  <th scope="col" className="py-3.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {paginatedUsers.map((u) => {
                  const initial = u.name ? u.name.charAt(0).toUpperCase() : 'U';
                  const activeDotClass = u.isActive
                    ? 'bg-emerald-400 shadow-sm shadow-emerald-500/50'
                    : 'bg-slate-500';

                  return (
                    <tr
                      key={u.uid || u.id}
                      className="hover:bg-slate-850/60 transition-colors group"
                    >
                      {/* Column 1: User (Avatar / Initials, Name, Email) */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {u.photoURL ? (
                            <img
                              src={u.photoURL}
                              alt={u.name}
                              className="w-8 h-8 rounded-full object-cover border border-cyan-500/40 shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-600 to-blue-700 border border-cyan-400/40 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-sm">
                              {initial}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-100 truncate group-hover:text-cyan-300 transition-colors">
                              {u.name || 'Unnamed Disciple'}
                            </div>
                            <div className="text-[11px] text-slate-400 font-sans truncate max-w-[180px]">
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Column 2: Contact (Phone or email) */}
                      <td className="py-3.5 px-4 text-slate-300">
                        {u.phone ? (
                          <a
                            href={`tel:${u.phone}`}
                            className="inline-flex items-center gap-1.5 hover:text-cyan-400 transition-colors"
                            title="Call user"
                          >
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-mono text-[11px]">{u.phone}</span>
                          </a>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">No phone</span>
                        )}
                      </td>

                      {/* Column 3: Status Badge (Active with green dot vs Inactive with gray dot) */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                            u.isActive
                              ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/40'
                              : 'bg-slate-900 text-slate-400 border border-slate-700'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${activeDotClass}`} />
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      {/* Column 4: Plan Badge (e.g. Innovators, Fellowship, Learners, or Free badge) */}
                      <td className="py-3.5 px-4">
                        {renderPlanBadge(u.purchasedPlans, u.hasPaidPlan)}
                      </td>

                      {/* Column 5: Registered Events count */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-300">
                          <Calendar className="w-3 h-3 text-cyan-400" />
                          {(u.registeredEvents || []).length}
                        </span>
                      </td>

                      {/* Column 6: Last Login timestamp */}
                      <td className="py-3.5 px-4 text-slate-300 text-[11px]">
                        <div>{formatReadableDate(u.lastLoginAt)}</div>
                      </td>

                      {/* Column 7: Joined Date */}
                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        <div>{formatReadableDate(u.createdAt)}</div>
                      </td>

                      {/* Column 8: Actions button ("View Details") */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenUserDetail(u)}
                          aria-label={`View details for ${u.name || u.email}`}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-slate-300 font-semibold text-xs font-mono transition-all flex items-center gap-1.5 ml-auto focus:outline-none focus:ring-2 focus:ring-cyan-500 active:scale-95"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Card View (< 768px): Modern Web Guidance compliant cards */}
          <div
            className="md:hidden space-y-3"
            role="region"
            aria-label="Quantum Veda users mobile stacked directory"
          >
            {paginatedUsers.map((u) => {
              const initial = u.name ? u.name.charAt(0).toUpperCase() : 'U';
              return (
                <div
                  key={u.uid || u.id}
                  className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-lg space-y-3 hover:border-slate-700 transition-colors"
                >
                  {/* Card Header: Avatar + Name + Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {u.photoURL ? (
                        <img
                          src={u.photoURL}
                          alt={u.name}
                          className="w-10 h-10 rounded-full object-cover border border-cyan-500/40 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-600 to-blue-700 border border-cyan-400/40 text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-sm">
                          {initial}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-mono text-sm font-bold text-white truncate">
                          {u.name || 'Unnamed Disciple'}
                        </h3>
                        <p className="text-xs text-slate-400 font-sans truncate">
                          {u.email}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        u.isActive
                          ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/40'
                          : 'bg-slate-900 text-slate-400 border border-slate-700'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          u.isActive ? 'bg-emerald-400' : 'bg-slate-500'
                        }`}
                      />
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  {/* Card Details Grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-2 border-t border-slate-800/60">
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 block">Plan:</span>
                      <div className="mt-0.5">
                        {renderPlanBadge(u.purchasedPlans, u.hasPaidPlan)}
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase text-slate-400 block">Contact:</span>
                      <span className="text-slate-300 text-[11px] truncate block mt-0.5">
                        {u.phone || 'N/A'}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase text-slate-400 block">Events:</span>
                      <span className="text-cyan-400 font-semibold text-[11px] mt-0.5 inline-block">
                        {(u.registeredEvents || []).length} registered
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase text-slate-400 block">Last Login:</span>
                      <span className="text-slate-300 text-[11px] mt-0.5 inline-block">
                        {formatReadableDate(u.lastLoginAt)}
                      </span>
                    </div>
                  </div>

                  {/* Quick Tap Action Button (>= 44px height for mobile accessibility) */}
                  <button
                    type="button"
                    onClick={() => handleOpenUserDetail(u)}
                    aria-label={`View full telemetry and details for ${u.name || u.email}`}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-slate-200 font-bold text-xs font-mono transition-all flex items-center justify-center gap-2 active:scale-95 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    <Eye className="w-4 h-4 text-cyan-400" />
                    <span>View Details</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* 4. Pagination & Results Navigation Controls */}
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Page Size & Count Summary */}
            <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
              <span>
                Showing{' '}
                <strong className="text-slate-200">
                  {Math.min(
                    (currentPage - 1) * pageSize + 1,
                    sortedUsers.length
                  )}
                </strong>{' '}
                to{' '}
                <strong className="text-slate-200">
                  {Math.min(currentPage * pageSize, sortedUsers.length)}
                </strong>{' '}
                of <strong className="text-cyan-400">{sortedUsers.length}</strong> disciples
              </span>

              <div className="flex items-center gap-1.5 ml-2">
                <label htmlFor="user-page-size" className="text-[11px] text-slate-400">
                  Per page:
                </label>
                <select
                  id="user-page-size"
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            {/* Pagination Previous / Next Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                aria-label="Previous page"
                className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:pointer-events-none text-xs font-mono transition-all flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Previous</span>
              </button>

              <span className="px-3 py-1.5 text-xs font-mono text-slate-300">
                Page <span className="font-bold text-cyan-400">{currentPage}</span> of{' '}
                <span className="text-slate-400">{totalPages}</span>
              </span>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                aria-label="Next page"
                className="min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:pointer-events-none text-xs font-mono transition-all flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* 5. User Detail Modal */}
      <UserDetailModal
        user={selectedUser}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </div>
  );
};

export default UsersTab;
