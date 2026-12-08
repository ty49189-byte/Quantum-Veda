"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Refine } from "@refinedev/core";
import { createAdminDataProvider, fetchAllAdminData, fetchChunkAdminData } from "./admin-data-provider";
import { AuthGate } from "./components/auth-gate";
import { AdminInitLoader } from "./components/admin-init-loader";
import { AdminHeader } from "./components/admin-header";
import { DiagnosticsPanel } from "./components/diagnostics-panel";
import { AdminFooter } from "./components/admin-footer";
import { InspectRecordModal } from "./components/inspect-record-modal";
import { OverviewAnalytics } from "./components/overview-analytics";
import { UsersTable } from "./components/users-table";
import { PurchasesTable } from "./components/purchases-table";
import { PlansPanel } from "./components/plans-panel";
import { EventsPanel } from "./components/events-panel";
import { ChunkPaginationBar } from "./components/shared/chunk-pagination-bar";
import type { AdminTab, LiveMetrics, LiveUser, LivePurchase, LivePlan, LiveEvent, ChunkPaginationMeta } from "./types";

export type { AdminTab, LiveMetrics, LiveUser, LivePurchase, LivePlan, LiveEvent };

const API_BASE = "https://api.quzar.in";
const REFINE_RESOURCES = ["overview", "users", "plans", "purchases", "events"].map((name) => ({
  name,
  list: "/qv-adm-S1Lb75OQRtC4FH8nlg5AUfS",
}));

const initMeta: ChunkPaginationMeta = { hasMore: false, nextCursor: null, totalCount: 0, isLoadingMore: false };

export default function QuantumVedaAdminPortal() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminKey, setAdminKey] = useState("");
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [metrics, setMetrics] = useState<LiveMetrics | null>(null);
  const [users, setUsers] = useState<LiveUser[]>([]);
  const [purchases, setPurchases] = useState<LivePurchase[]>([]);
  const [plans, setPlans] = useState<LivePlan[]>([]);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [usersMeta, setUsersMeta] = useState<ChunkPaginationMeta>(initMeta);
  const [purchasesMeta, setPurchasesMeta] = useState<ChunkPaginationMeta>(initMeta);
  const [plansMeta, setPlansMeta] = useState<ChunkPaginationMeta>(initMeta);
  const [eventsMeta, setEventsMeta] = useState<ChunkPaginationMeta>(initMeta);
  const [isLoading, setIsLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [inspectModal, setInspectModal] = useState<{ title: string; data: Record<string, unknown> } | null>(null);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [isPinging, setIsPinging] = useState(false);

  const dataProvider = useMemo(() => createAdminDataProvider(adminKey, API_BASE), [adminKey]);

  const fetchLiveData = useCallback(async (keyToUse?: string) => {
    const key = keyToUse || adminKey;
    if (!key) return;
    setIsLoading(true);
    setDataError(null);
    try {
      const startTime = performance.now();
      const res = await fetchAllAdminData(key, API_BASE, 25);
      if (res.metrics) setMetrics(res.metrics);
      setUsers(res.users);
      setPurchases(res.purchases);
      if (res.plans.length) setPlans(res.plans);
      if (res.events.length) setEvents(res.events);
      setUsersMeta(res.usersMeta);
      setPurchasesMeta(res.purchasesMeta);
      setPlansMeta(res.plansMeta);
      setEventsMeta(res.eventsMeta);
      setPingMs(Math.round(performance.now() - startTime));
    } catch (err: unknown) {
      setDataError(err instanceof Error ? err.message : "Failed to load database records");
    } finally {
      setIsLoading(false);
    }
  }, [adminKey]);

  const handleLoadMore = useCallback(
    async (resource: "users" | "purchases" | "events" | "plans") => {
      if (!adminKey) return;
      const metaConfig = {
        users: { meta: usersMeta, setMeta: setUsersMeta, setter: setUsers },
        purchases: { meta: purchasesMeta, setMeta: setPurchasesMeta, setter: setPurchases },
        plans: { meta: plansMeta, setMeta: setPlansMeta, setter: setPlans },
        events: { meta: eventsMeta, setMeta: setEventsMeta, setter: setEvents },
      }[resource];
      if (!metaConfig || !metaConfig.meta.hasMore || metaConfig.meta.isLoadingMore) return;
      metaConfig.setMeta((prev) => ({ ...prev, isLoadingMore: true }));
      try {
        const chunk = await fetchChunkAdminData(resource, adminKey, {
          limit: 25,
          cursor: metaConfig.meta.nextCursor,
          apiBase: API_BASE,
        });
        metaConfig.setter((prevList: any[]) => {
          const ids = new Set(prevList.map((i) => i.id));
          return [...prevList, ...chunk.items.filter((i: any) => !ids.has(i.id))];
        });
        metaConfig.setMeta({
          hasMore: chunk.hasMore,
          nextCursor: chunk.nextCursor,
          totalCount: chunk.totalCount,
          isLoadingMore: false,
        });
      } catch (err) {
        console.warn(`[admin] Load more error for ${resource}:`, err);
        metaConfig.setMeta((prev) => ({ ...prev, isLoadingMore: false }));
      }
    },
    [adminKey, usersMeta, purchasesMeta, plansMeta, eventsMeta]
  );

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem("qv_admin_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.adminKey && parsed?.exp > Date.now()) {
          setAdminKey(parsed.adminKey);
          setIsAuthenticated(true);
          return;
        }
      }
    } catch {}
    sessionStorage.removeItem("qv_admin_session");
  }, []);

  useEffect(() => {
    if (isAuthenticated && adminKey) fetchLiveData(adminKey);
  }, [isAuthenticated, adminKey, fetchLiveData]);

  const handleSignOut = () => {
    sessionStorage.removeItem("qv_admin_session");
    setIsAuthenticated(false);
    setAdminKey("");
    setMetrics(null);
    setUsers([]); setPurchases([]); setPlans([]); setEvents([]);
  };

  const handlePing = async () => {
    setIsPinging(true);
    const start = performance.now();
    try {
      const res = await fetch(`${API_BASE}/api/health`, { cache: "no-store" });
      setPingMs(res.ok ? Math.round(performance.now() - start) : -1);
    } catch { setPingMs(-1); } finally { setIsPinging(false); }
  };

  if (!isAuthenticated) {
    return <AuthGate apiBase={API_BASE} onAuthenticated={(k) => { setAdminKey(k); setIsAuthenticated(true); fetchLiveData(k); }} />;
  }
  if (isAuthenticated && !metrics && !dataError) {
    return <AdminInitLoader statusText="Loading administration portal and database records..." />;
  }

  const counts = {
    users: metrics?.totalUsers ?? usersMeta.totalCount ?? users.length,
    plans: metrics?.totalPlans ?? plansMeta.totalCount ?? plans.length,
    purchases: metrics?.totalPurchases ?? purchasesMeta.totalCount ?? purchases.length,
    events: metrics?.totalEvents ?? eventsMeta.totalCount ?? events.length,
  };

  return (
    <Refine dataProvider={dataProvider} resources={REFINE_RESOURCES}>
      <div className="min-h-screen bg-black text-white font-mono flex flex-col">
        <AdminHeader
          apiBase={API_BASE} activeTab={activeTab} onSelectTab={setActiveTab}
          pingMs={pingMs} isPinging={isPinging} onPing={handlePing}
          isLoading={isLoading} onRefreshData={() => fetchLiveData(adminKey)}
          onSignOut={handleSignOut} counts={counts}
        />
        <main className="flex-1 w-full px-4 sm:px-6 py-6 space-y-6">
          {dataError && (
            <div className="p-4 bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center justify-between">
              <span>DATABASE CONNECTION ERROR: {dataError}</span>
              <button type="button" onClick={() => fetchLiveData(adminKey)} className="px-3 py-1 bg-rose-900 text-white font-bold uppercase text-[10px] cursor-pointer">
                RETRY
              </button>
            </div>
          )}
          {activeTab === "overview" && (
            <OverviewAnalytics
              metrics={metrics} users={users} purchases={purchases} plans={plans} events={events}
              onNavigateTab={setActiveTab} pingMs={pingMs} isPinging={isPinging}
              onRefreshPing={handlePing} isLoading={isLoading} onRefreshData={() => fetchLiveData(adminKey)}
            />
          )}
          {activeTab === "users" && (
            <div className="space-y-4">
              <UsersTable
                users={users} isLoading={isLoading} onRefresh={() => fetchLiveData(adminKey)}
                onInspectUser={(u) => setInspectModal({ title: `User Details: ${u.name}`, data: u.raw || (u as unknown as Record<string, unknown>) })}
              />
              <ChunkPaginationBar resourceLabel="USERS" loadedCount={users.length} totalCount={usersMeta.totalCount} hasMore={usersMeta.hasMore} isLoading={usersMeta.isLoadingMore} onLoadMore={() => handleLoadMore("users")} />
            </div>
          )}
          {activeTab === "plans" && (
            <div className="space-y-4">
              <PlansPanel
                plans={plans} purchases={purchases} users={users} isLoading={isLoading}
                onInspectRecord={(title, data) => setInspectModal({ title, data })} onRefresh={() => fetchLiveData(adminKey)}
              />
              <ChunkPaginationBar resourceLabel="PLANS" loadedCount={plans.length} totalCount={plansMeta.totalCount} hasMore={plansMeta.hasMore} isLoading={plansMeta.isLoadingMore} onLoadMore={() => handleLoadMore("plans")} />
            </div>
          )}
          {activeTab === "purchases" && (
            <div className="space-y-4">
              <PurchasesTable
                purchases={purchases} isLoading={isLoading} onRefresh={() => fetchLiveData(adminKey)}
                onInspectPurchase={(p) => setInspectModal({ title: `Order Details: ${p.orderId || p.id}`, data: (p.raw as Record<string, unknown>) || (p as unknown as Record<string, unknown>) })}
              />
              <ChunkPaginationBar resourceLabel="PURCHASES" loadedCount={purchases.length} totalCount={purchasesMeta.totalCount} hasMore={purchasesMeta.hasMore} isLoading={purchasesMeta.isLoadingMore} onLoadMore={() => handleLoadMore("purchases")} />
            </div>
          )}
          {activeTab === "events" && (
            <div className="space-y-4">
              <EventsPanel
                events={events} purchases={purchases} users={users} isLoading={isLoading}
                onInspectRecord={(title, data) => setInspectModal({ title, data })} onRefresh={() => fetchLiveData(adminKey)}
              />
              <ChunkPaginationBar resourceLabel="EVENTS" loadedCount={events.length} totalCount={eventsMeta.totalCount} hasMore={eventsMeta.hasMore} isLoading={eventsMeta.isLoadingMore} onLoadMore={() => handleLoadMore("events")} />
            </div>
          )}
          {activeTab === "diagnostics" && <DiagnosticsPanel apiBase={API_BASE} isPinging={isPinging} onPing={handlePing} />}
        </main>
        <AdminFooter apiBase={API_BASE} pingMs={pingMs} metrics={metrics} isLoading={isLoading} />
        <InspectRecordModal title={inspectModal?.title || ""} data={inspectModal?.data || null} onClose={() => setInspectModal(null)} />
      </div>
    </Refine>
  );
}
