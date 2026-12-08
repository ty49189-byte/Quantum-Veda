"use client";

import React from "react";
import { useDashboardData } from "./hooks/use-dashboard-data";
import { DashboardHeader } from "./components/dashboard-header";
import { PurchaseConfirmationBanner } from "./components/purchase-confirmation-banner";
import { DashboardTabBar } from "./components/dashboard-tab-bar";
import { AvailableEventsGrid } from "./components/available-events-grid";
import { TierStatusCard } from "./components/tier-status-card";
import { RegisteredEventsGrid } from "./components/registered-events-grid";
import { PaymentHistoryTable } from "./components/payment-history-table";

export default function DashboardPage() {
  const {
    user,
    loading,
    isDataSyncing,
    activeTab,
    setActiveTab,
    purchases,
    userActivePlans,
    hasActivePlan,
    availableEvents,
    paginatedAvailableEvents,
    myEvents,
    paginatedMyEvents,
    purchasedEventIds,
    directRegisteredEventIds,
    gatedData,
    gatedLoading,
    gatedErrors,
    loadGatedContent,
    checkoutLoading,
    checkoutStatus,
    checkoutError,
    activeCheckoutEventId,
    handlePurchase,
    handleSignOut,
    purchaseConfirmation,
    setPurchaseConfirmation,
    visibleAvailableLimit,
    setVisibleAvailableLimit,
    visibleMyEventsLimit,
    setVisibleMyEventsLimit,
  } = useDashboardData();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0b] pt-32 pb-16 px-4 md:px-8 text-orange-500 font-mono text-center uppercase tracking-widest flex flex-col items-center justify-center space-y-4">
        <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent animate-spin" />
        <div>Loading Dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0b] pt-32 pb-16 px-4 md:px-8 text-white font-mono">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Header and User Greeting */}
        <DashboardHeader
          user={user}
          userActivePlans={userActivePlans}
          onSignOut={handleSignOut}
        />

        {/* Purchase Confirmation Banner */}
        {purchaseConfirmation.show && (
          <PurchaseConfirmationBanner
            plan={purchaseConfirmation.plan}
            onDismiss={() => setPurchaseConfirmation({ show: false })}
          />
        )}

        {/* Tab Navigation */}
        <DashboardTabBar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          availableCount={availableEvents.length}
          registeredCount={myEvents.length + userActivePlans.length}
          historyCount={purchases.length}
        />

        {/* Tab 1: Available Events */}
        {activeTab === "available" && (
          <AvailableEventsGrid
            isDataSyncing={isDataSyncing}
            hasActivePlan={hasActivePlan}
            availableEvents={availableEvents}
            paginatedAvailableEvents={paginatedAvailableEvents}
            visibleLimit={visibleAvailableLimit}
            onLoadMore={() => setVisibleAvailableLimit((prev) => prev + 6)}
            onSelectRegisteredTab={() => setActiveTab("registered")}
            onPurchase={handlePurchase}
            checkoutLoading={checkoutLoading}
            checkoutStatus={checkoutStatus}
            checkoutError={checkoutError}
            activeCheckoutEventId={activeCheckoutEventId}
          />
        )}

        {/* Tab 2: My Registrations */}
        {activeTab === "registered" && (
          <div className="space-y-12">
            {/* Section 1: Active Membership / Plan */}
            <TierStatusCard
              isDataSyncing={isDataSyncing}
              userActivePlans={userActivePlans}
            />

            {/* Section 2: Registered Events with Gated Content */}
            <RegisteredEventsGrid
              isDataSyncing={isDataSyncing}
              hasActivePlan={hasActivePlan}
              userActivePlans={userActivePlans}
              myEvents={myEvents}
              paginatedMyEvents={paginatedMyEvents}
              directRegisteredEventIds={directRegisteredEventIds}
              gatedData={gatedData}
              gatedLoading={gatedLoading}
              gatedErrors={gatedErrors}
              loadGatedContent={loadGatedContent}
              visibleLimit={visibleMyEventsLimit}
              onLoadMore={() => setVisibleMyEventsLimit((prev) => prev + 6)}
              onSelectAvailableTab={() => setActiveTab("available")}
            />
          </div>
        )}

        {/* Tab 3: Payment History Ledger */}
        {activeTab === "history" && (
          <PaymentHistoryTable
            purchases={purchases}
            activePlansCount={userActivePlans.length}
            registeredEventsCount={purchasedEventIds.length}
            allEventsList={myEvents}
          />
        )}
      </div>
    </div>
  );
}
