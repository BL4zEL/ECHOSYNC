import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Cpu,
  Eye,
  Power,
  Radio,
  Search,
  Sliders,
  Sun,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { useEcosync } from '../state/ecosyncStore';
import type {
  AppRoute,
  AutomationSystemId,
  DashboardMode,
  DashboardTab,
  ZoneId,
} from '../types/ecosync';
import { EnergyAnalyticsPanel } from '../components/dashboard/EnergyAnalyticsPanel';
import { RoomManagementPanel } from '../components/dashboard/RoomManagementPanel';
import { RoomDetailPanel } from '../components/dashboard/RoomDetailPanel';
import { LiveActivityPanel } from '../components/dashboard/LiveActivityPanel';

interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

const DASHBOARD_TABS: { id: DashboardTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'spaces', label: 'My Spaces' },
  { id: 'automation', label: 'Automation' },
  { id: 'devices', label: 'Devices' },
];

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const {
    zones,
    circuits,
    rules,
    ambientDaylightPct,
    totalWatts,
    averageVoltage,
    powerFactor,
    cumulativeKwh,
    estimatedCostInr,
    estimatedSavingsPct,
    coreConnected,
    wifiRssiDbm,
    lastUpdatedAt,
    setAmbientDaylightPct,
    toggleZoneOccupancy,
    simulateInactivityTimeout,
    toggleCircuitManual,
    toggleCircuitAutoMode,
    toggleRuleEnabled,
    updateRuleThreshold,
    setZoneTemperature,
    toggleCoreConnection,
    toggleSenseConnection,
  } = useEcosync();

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mode, setMode] = useState<DashboardMode>('simple');
  const [selectedRoomId, setSelectedRoomId] = useState<ZoneId | null>(null);

  // Devices relay table filters
  const [zoneFilter, setZoneFilter] = useState<'all' | ZoneId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const occupiedCount = zones.filter((z) => z.occupied).length;
  const connectedSenseCount = zones.filter((z) => z.senseConnected).length;
  const senseOverallStatus =
    connectedSenseCount === zones.length
      ? 'Connected'
      : connectedSenseCount === 0
        ? 'Disconnected'
        : `Partial (${connectedSenseCount}/${zones.length})`;

  const sensorCommStatus =
    !coreConnected || connectedSenseCount === 0
      ? 'Disconnected'
      : connectedSenseCount < zones.length
        ? 'Degraded'
        : 'Nominal';

  const totalCurrentAmps =
    averageVoltage > 0 ? (totalWatts / (averageVoltage * powerFactor)).toFixed(2) : '0.00';

  const filteredCircuits = useMemo(() => {
    return circuits.filter((c) => {
      const matchesZone = zoneFilter === 'all' || c.zoneId === zoneFilter;
      const matchesQuery =
        searchQuery.trim() === '' ||
        c.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesZone && matchesQuery;
    });
  }, [circuits, zoneFilter, searchQuery]);

  const getRuleThresholdBounds = (id: AutomationSystemId) => {
    if (id === 'smart-lighting') return { min: 30, max: 300, step: 15 };
    if (id === 'daylight-optimization') return { min: 100, max: 250, step: 10 };
    return { min: 20, max: 32, step: 0.5 };
  };

  return (
    <div className="min-h-screen bg-[#090A0B] text-[#F5F7F8]">
      <div className="mx-auto max-w-[1440px] px-6 py-8 lg:px-10">
        {/* Dashboard Heading + Demo Banner + Mode Switch */}
        <header className="border-b border-white/[0.08] pb-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-xs uppercase tracking-[0.18em] text-emerald-400">
                  Centralized ECOSYNC Software
                </span>
                <span className="text-[#475569]" aria-hidden="true">
                  /
                </span>
                <span className="font-mono text-xs font-medium tracking-wider text-amber-300">
                  DEMO ENVIRONMENT — SIMULATED TELEMETRY
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#F5F7F8] sm:text-3xl">
                Management Dashboard
              </h1>
            </div>

            {/* Mode Switch + 3D Shortcut */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                className="flex items-center rounded-md border border-white/10 bg-[#121417] p-1"
                role="group"
                aria-label="Dashboard detail mode"
              >
                <button
                  type="button"
                  onClick={() => setMode('simple')}
                  className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    mode === 'simple'
                      ? 'bg-emerald-500 text-[#05100B]'
                      : 'text-[#94A3B8] hover:text-[#F5F7F8]'
                  }`}
                >
                  Simple Mode
                </button>
                <button
                  type="button"
                  onClick={() => setMode('advanced')}
                  className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    mode === 'advanced'
                      ? 'bg-emerald-500 text-[#05100B]'
                      : 'text-[#94A3B8] hover:text-[#F5F7F8]'
                  }`}
                >
                  Advanced Mode
                </button>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('/demo')}
                className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#121417] px-3.5 py-2 text-xs font-semibold text-[#F5F7F8] transition-colors hover:border-white/30 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>3D Space Demo</span>
                <ArrowRight className="h-3.5 w-3.5 text-emerald-400" />
              </button>
            </div>
          </div>

          {/* Compact System Status Strip */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-white/[0.08] bg-[#121417] px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    coreConnected ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                <span className="text-[#94A3B8]">ECOSYNC CORE:</span>
                <span
                  className={`font-medium ${
                    coreConnected ? 'text-[#F5F7F8]' : 'text-rose-400'
                  }`}
                >
                  {coreConnected ? 'Connected' : 'Disconnected'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    connectedSenseCount === zones.length
                      ? 'bg-emerald-500'
                      : connectedSenseCount > 0
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                  }`}
                />
                <span className="text-[#94A3B8]">ECOSYNC SENSE:</span>
                <span className="font-medium text-[#F5F7F8]">{senseOverallStatus}</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[#94A3B8]">Sensor communication:</span>
                <span
                  className={`font-medium ${
                    sensorCommStatus === 'Nominal'
                      ? 'text-emerald-400'
                      : sensorCommStatus === 'Degraded'
                        ? 'text-amber-300'
                        : 'text-rose-400'
                  }`}
                >
                  {sensorCommStatus}
                </span>
              </div>
            </div>

            <div className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
              Last data update: <span className="text-[#F5F7F8]">{lastUpdatedAt}</span>
            </div>
          </div>

          {/* Sub-Navigation Tabs: Overview / My Spaces / Automation / Devices */}
          <nav
            className="mt-5 flex flex-wrap items-center gap-2"
            aria-label="Dashboard sections"
          >
            {DASHBOARD_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/[0.08] bg-[#121417] text-[#94A3B8] hover:text-[#F5F7F8]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* ============================================================ */}
        {/* TAB 1: OVERVIEW                                              */}
        {/* ============================================================ */}
        {activeTab === 'overview' && (
          <div className="mt-8 space-y-8">
            {/* Priority Metrics: Simple Mode (4 Key Questions) vs Advanced Mode (Engineering Telemetry) */}
            {mode === 'simple' ? (
              <section aria-label="Primary energy summary">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-5">
                    <span className="text-xs font-medium text-[#94A3B8]">Energy Consumed</span>
                    <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F7F8] tabular-nums">
                      {cumulativeKwh.toFixed(2)}{' '}
                      <span className="text-sm font-normal text-[#94A3B8]">kWh</span>
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">Simulated cycle usage</p>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-5">
                    <span className="text-xs font-medium text-[#94A3B8]">
                      Estimated Electricity Cost
                    </span>
                    <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F7F8] tabular-nums">
                      ₹{estimatedCostInr.toFixed(2)}
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">At ₹7.20 / kWh baseline</p>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-5">
                    <span className="text-xs font-medium text-[#94A3B8]">Estimated Savings</span>
                    <p className="mt-2 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
                      {estimatedSavingsPct}%
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      {rules.filter((r) => r.enabled).length} of 3 automations active
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-5">
                    <span className="text-xs font-medium text-[#94A3B8]">Occupied Rooms</span>
                    <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F7F8] tabular-nums">
                      {occupiedCount}{' '}
                      <span className="text-sm font-normal text-[#94A3B8]">/ {zones.length}</span>
                    </p>
                    <p className="mt-1 text-xs text-[#64748B] truncate">
                      {zones
                        .filter((z) => z.occupied)
                        .map((z) => z.name)
                        .join(', ') || 'All rooms vacant'}
                    </p>
                  </div>
                </div>
              </section>
            ) : (
              <section aria-label="Advanced engineering telemetry">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
                  <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-4">
                    <span className="text-xs text-[#94A3B8]">Voltage</span>
                    <p className="mt-1.5 font-mono text-xl font-semibold text-[#F5F7F8] tabular-nums">
                      {averageVoltage.toFixed(1)} V
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#64748B]">PZEM-004T AC</p>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-4">
                    <span className="text-xs text-[#94A3B8]">Current</span>
                    <p className="mt-1.5 font-mono text-xl font-semibold text-[#F5F7F8] tabular-nums">
                      {totalCurrentAmps} A
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#64748B]">RMS line draw</p>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-4">
                    <span className="text-xs text-[#94A3B8]">Active Power</span>
                    <p className="mt-1.5 font-mono text-xl font-semibold text-emerald-400 tabular-nums">
                      {totalWatts} W
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#64748B]">
                      {circuits.filter((c) => c.isOn).length}/8 relays closed
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-4">
                    <span className="text-xs text-[#94A3B8]">Energy (kWh)</span>
                    <p className="mt-1.5 font-mono text-xl font-semibold text-[#F5F7F8] tabular-nums">
                      {cumulativeKwh.toFixed(3)}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#64748B]">
                      Cost ₹{estimatedCostInr.toFixed(2)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-4">
                    <span className="text-xs text-[#94A3B8]">Power Factor</span>
                    <p className="mt-1.5 font-mono text-xl font-semibold text-[#F5F7F8] tabular-nums">
                      {powerFactor.toFixed(2)} PF
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#64748B]">
                      Savings {estimatedSavingsPct}%
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-4">
                    <span className="text-xs text-[#94A3B8]">ESP32 Wi-Fi RSSI</span>
                    <p className="mt-1.5 font-mono text-xl font-semibold text-[#F5F7F8] tabular-nums">
                      {coreConnected ? `${wifiRssiDbm} dBm` : 'Offline'}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#64748B]">
                      SENSE {connectedSenseCount}/4 online
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* Room Monitoring & Control + Right-Side Room Detail Panel */}
            <div className="grid grid-cols-1 gap-6 items-start lg:grid-cols-12">
              <div className={selectedRoomId ? 'lg:col-span-6 xl:col-span-7' : 'lg:col-span-12'}>
                <RoomManagementPanel
                  mode={mode}
                  selectedRoomId={selectedRoomId}
                  onSelectRoom={setSelectedRoomId}
                />
              </div>

              {selectedRoomId && (
                <div className="lg:col-span-6 xl:col-span-5">
                  <RoomDetailPanel
                    roomId={selectedRoomId}
                    mode={mode}
                    onSelectRoom={setSelectedRoomId}
                    onClose={() => setSelectedRoomId(null)}
                  />
                </div>
              )}
            </div>

            {/* Automation Status Section (First-Class Feature) */}
            <section className="rounded-xl border border-white/[0.08] bg-[#121417] p-6">
              <div className="flex flex-col gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#F5F7F8]">Automation Status</h2>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    Control rules evaluated locally by ECOSYNC CORE using SENSE readings
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('automation')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#0B0D10] px-3.5 py-2 text-xs font-semibold text-emerald-400 transition-colors hover:border-emerald-500/40 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Open Automation Engine</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
                {rules.map((rule) => (
                  <div
                    key={rule.id}
                    className="flex flex-col justify-between rounded-lg border border-white/[0.08] bg-[#0B0D10] p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-bold text-[#F5F7F8]">{rule.name}</h3>
                          <p className="mt-1 text-xs text-[#94A3B8]">{rule.shortDescription}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleRuleEnabled(rule.id)}
                          className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                            rule.enabled
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                              : 'border-white/10 bg-[#121417] text-[#64748B] hover:text-[#CBD5E1]'
                          }`}
                        >
                          {rule.enabled ? 'Active' : 'Disabled'}
                        </button>
                      </div>

                      <dl className="mt-4 space-y-2 border-t border-white/[0.06] pt-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[#64748B]">Threshold</dt>
                          <dd className="font-mono text-[#F5F7F8] tabular-nums">
                            {rule.thresholdLabel}: {rule.thresholdValue} {rule.thresholdUnit}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <dt className="text-[#64748B]">Condition</dt>
                          <dd className="text-right text-[#CBD5E1]">{rule.currentCondition}</dd>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-4 border-t border-white/[0.06] pt-3">
                      <p className="text-[11px] text-[#64748B]">
                        Last triggered: <span className="text-[#94A3B8]">{rule.lastTriggered}</span>
                      </p>
                      {mode === 'advanced' && (
                        <p className="mt-1 font-mono text-[11px] text-emerald-400">
                          {rule.triggerDescription}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Energy Analytics + Live System Activity Feed */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="xl:col-span-7">
                <EnergyAnalyticsPanel
                  mode={mode}
                  totalWatts={totalWatts}
                  cumulativeKwh={cumulativeKwh}
                  baselineKwh={Number((cumulativeKwh / Math.max(0.2, 1 - estimatedSavingsPct / 100)).toFixed(2))}
                />
              </div>
              <div className="xl:col-span-5">
                <LiveActivityPanel />
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 2: MY SPACES                                             */}
        {/* ============================================================ */}
        {activeTab === 'spaces' && (
          <div className="mt-8 space-y-6">
            <div className="flex flex-col gap-4 rounded-xl border border-white/[0.08] bg-[#121417] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-[#F5F7F8]">
                  Ambient Daylight Simulation (LDR Input)
                </h2>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  Adjust outdoor daylight to test LDR brightness readings and Daylight Optimization
                  across all four rooms
                </p>
              </div>
              <label className="flex items-center gap-3 text-xs text-[#CBD5E1]">
                <Sun className="h-4 w-4 text-emerald-400" />
                <span>Daylight</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={ambientDaylightPct}
                  onChange={(e) => setAmbientDaylightPct(Number(e.target.value))}
                  className="w-40 accent-emerald-500 cursor-pointer"
                />
                <span className="w-10 font-mono text-sm font-semibold text-[#F5F7F8] tabular-nums">
                  {ambientDaylightPct}%
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-6 items-start lg:grid-cols-12">
              <div className={selectedRoomId ? 'lg:col-span-6 xl:col-span-7' : 'lg:col-span-12'}>
                <RoomManagementPanel
                  mode={mode}
                  selectedRoomId={selectedRoomId}
                  onSelectRoom={setSelectedRoomId}
                />
              </div>

              {selectedRoomId && (
                <div className="lg:col-span-6 xl:col-span-5">
                  <RoomDetailPanel
                    roomId={selectedRoomId}
                    mode={mode}
                    onSelectRoom={setSelectedRoomId}
                    onClose={() => setSelectedRoomId(null)}
                  />
                </div>
              )}
            </div>

            <LiveActivityPanel />
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: AUTOMATION                                            */}
        {/* ============================================================ */}
        {activeTab === 'automation' && (
          <div className="mt-8 space-y-6">
            {/* Interactive Scenario Triggers */}
            <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-6">
              <div className="border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-emerald-400" />
                  <h2 className="text-base font-bold text-[#F5F7F8]">
                    Automation Engine & Threshold Controls
                  </h2>
                </div>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  Configure rule thresholds or trigger simulated sensor events below to observe how
                  enabled and disabled automations behave
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleZoneOccupancy('study')}
                  className="rounded-md border border-white/15 bg-[#0B0D10] px-3 py-1.5 text-xs font-medium text-[#F5F7F8] hover:border-emerald-500/40 cursor-pointer"
                >
                  Toggle Study Room Motion
                </button>
                <button
                  type="button"
                  onClick={() => setZoneTemperature('living', 28.0)}
                  className="rounded-md border border-white/15 bg-[#0B0D10] px-3 py-1.5 text-xs font-medium text-[#F5F7F8] hover:border-emerald-500/40 cursor-pointer"
                >
                  Raise Living Room Temp to 28°C
                </button>
                <button
                  type="button"
                  onClick={() => setAmbientDaylightPct(85)}
                  className="rounded-md border border-white/15 bg-[#0B0D10] px-3 py-1.5 text-xs font-medium text-[#F5F7F8] hover:border-emerald-500/40 cursor-pointer"
                >
                  Simulate Bright Daylight (85%)
                </button>
                <button
                  type="button"
                  onClick={() => simulateInactivityTimeout('living')}
                  className="rounded-md border border-white/15 bg-[#0B0D10] px-3 py-1.5 text-xs font-medium text-[#F5F7F8] hover:border-emerald-500/40 cursor-pointer"
                >
                  Trigger Living Room Inactivity Timeout
                </button>
              </div>
            </div>

            {/* 3 Full Automation System Config Cards */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              {rules.map((rule) => {
                const bounds = getRuleThresholdBounds(rule.id);
                return (
                  <div
                    key={rule.id}
                    className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#121417] p-6"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="font-mono text-[11px] uppercase tracking-wider text-[#64748B]">
                            {rule.sensorSource}
                          </span>
                          <h3 className="mt-1 text-lg font-bold text-[#F5F7F8]">{rule.name}</h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleRuleEnabled(rule.id)}
                          className={`rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer shrink-0 ${
                            rule.enabled
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                              : 'border-white/10 bg-[#0B0D10] text-[#64748B] hover:text-white'
                          }`}
                        >
                          {rule.enabled ? 'Active' : 'Disabled'}
                        </button>
                      </div>

                      <p className="mt-2.5 text-sm text-[#94A3B8]">{rule.shortDescription}</p>

                      <div className="mt-5 rounded-lg border border-white/[0.06] bg-[#0B0D10] p-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#94A3B8]">{rule.thresholdLabel}</span>
                          <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                            {rule.thresholdValue} {rule.thresholdUnit}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={bounds.min}
                          max={bounds.max}
                          step={bounds.step}
                          value={rule.thresholdValue}
                          onChange={(e) =>
                            updateRuleThreshold(rule.id, Number(e.target.value))
                          }
                          className="mt-3 w-full accent-emerald-500 cursor-pointer"
                        />
                      </div>

                      <div className="mt-4 space-y-1.5 text-xs">
                        <p className="text-[#94A3B8]">
                          Condition: <span className="text-[#F5F7F8]">{rule.currentCondition}</span>
                        </p>
                        <p className="text-[#94A3B8]">
                          Last triggered:{' '}
                          <span className="text-[#CBD5E1]">{rule.lastTriggered}</span>
                        </p>
                        {mode === 'advanced' && (
                          <p className="pt-1 font-mono text-[11px] text-emerald-400">
                            {rule.triggerDescription}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <LiveActivityPanel />
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 4: DEVICES                                               */}
        {/* ============================================================ */}
        {activeTab === 'devices' && (
          <div className="mt-8 space-y-6">
            {/* ECOSYNC CORE + SENSE Hardware Node Overview */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* ECOSYNC CORE Card */}
              <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-6 lg:col-span-5">
                <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#0B0D10] text-emerald-400">
                      <Cpu className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#F5F7F8]">ECOSYNC CORE</h2>
                      <p className="text-xs text-[#94A3B8]">
                        ESP32 Controller · PZEM-004T Metering · 8-Channel Relays
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={toggleCoreConnection}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold cursor-pointer shrink-0 ${
                      coreConnected
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {coreConnected ? (
                      <>
                        <Wifi className="h-3.5 w-3.5" />
                        <span>Connected</span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="h-3.5 w-3.5" />
                        <span>Disconnected</span>
                      </>
                    )}
                  </button>
                </div>

                <dl className="mt-4 divide-y divide-white/[0.06] text-xs font-mono tabular-nums">
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#94A3B8]">Controller State</dt>
                    <dd className="text-[#F5F7F8]">
                      {coreConnected ? 'ESP32 Online' : 'ESP32 Offline'}
                    </dd>
                  </div>
                  <div className="flex justify-between py-2.5">
                    <dt className="text-[#94A3B8]">Active Power (PZEM-004T)</dt>
                    <dd className="text-[#F5F7F8]">{totalWatts} W</dd>
                  </div>
                  {mode === 'advanced' && (
                    <>
                      <div className="flex justify-between py-2.5">
                        <dt className="text-[#94A3B8]">Line Voltage / Current</dt>
                        <dd className="text-[#F5F7F8]">
                          {averageVoltage.toFixed(1)} V · {totalCurrentAmps} A
                        </dd>
                      </div>
                      <div className="flex justify-between py-2.5">
                        <dt className="text-[#94A3B8]">Power Factor</dt>
                        <dd className="text-[#F5F7F8]">{powerFactor.toFixed(2)} PF</dd>
                      </div>
                      <div className="flex justify-between py-2.5">
                        <dt className="text-[#94A3B8]">Wi-Fi RSSI</dt>
                        <dd className="text-[#F5F7F8]">
                          {coreConnected ? `${wifiRssiDbm} dBm` : 'N/A'}
                        </dd>
                      </div>
                    </>
                  )}
                </dl>

                <p className="mt-4 text-[11px] text-[#64748B]">
                  Click the status button above to simulate a CORE disconnect and connection
                  restoration event.
                </p>
              </div>

              {/* 4 ECOSYNC SENSE Nodes */}
              <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-6 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                  <div className="flex items-center gap-2.5">
                    <Eye className="h-4 w-4 text-emerald-400" />
                    <h2 className="text-base font-bold text-[#F5F7F8]">ECOSYNC SENSE Nodes</h2>
                  </div>
                  <span className="font-mono text-xs text-[#94A3B8]">
                    {connectedSenseCount} / {zones.length} Online
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {zones.map((z) => (
                    <div
                      key={z.id}
                      className="rounded-lg border border-white/[0.08] bg-[#0B0D10] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#F5F7F8]">{z.name}</span>
                        <button
                          type="button"
                          onClick={() => toggleSenseConnection(z.id)}
                          className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                            z.senseConnected
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                          }`}
                        >
                          <Radio className="h-3 w-3" />
                          <span>{z.senseConnected ? 'Connected' : 'Disconnected'}</span>
                        </button>
                      </div>

                      <div className="mt-3 space-y-1 font-mono text-xs text-[#94A3B8] tabular-nums">
                        <div className="flex justify-between">
                          <span>Occupancy</span>
                          <span className="text-[#F5F7F8]">
                            {z.occupied ? 'Occupied' : 'Vacant'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Temp / Humidity</span>
                          <span className="text-[#F5F7F8]">
                            {z.temperatureC.toFixed(1)} °C · {z.humidityPct}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Brightness (Rel)</span>
                          <span className="text-[#F5F7F8]">{z.brightness} rel</span>
                        </div>
                        {mode === 'advanced' && (
                          <>
                            <div className="flex justify-between text-[11px]">
                              <span>Raw PIR / LDR ADC</span>
                              <span className="text-emerald-400">
                                {z.pirState} · {z.ldrRawAdc}
                              </span>
                            </div>
                            <div className="flex justify-between text-[11px]">
                              <span>DHT11 Comm</span>
                              <span className="text-[#F5F7F8]">{z.dht11Status}</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 8-Channel Appliance Relay Table */}
            <div className="rounded-xl border border-white/[0.08] bg-[#121417] p-6">
              <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-2.5">
                  <Zap className="h-4 w-4 text-emerald-400" />
                  <div>
                    <h2 className="text-base font-bold text-[#F5F7F8]">
                      ECOSYNC CORE · Appliance Relay Channels
                    </h2>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">
                      Manual relay overrides or automatic SENSE-driven switching across all 8
                      channels
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter appliances..."
                      className="rounded-md border border-white/10 bg-[#0B0D10] py-1.5 pl-8 pr-3 text-xs text-[#F5F7F8] placeholder:text-[#64748B] focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1 rounded-md border border-white/10 bg-[#0B0D10] p-1">
                    {(['all', 'living', 'bedroom', 'kitchen', 'study'] as const).map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setZoneFilter(z)}
                        className={`rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                          zoneFilter === z
                            ? 'bg-emerald-500 text-[#05100B]'
                            : 'text-[#94A3B8] hover:text-[#F5F7F8]'
                        }`}
                      >
                        {z}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-xs font-medium text-[#64748B]">
                      <th className="py-3 pr-4">Channel</th>
                      <th className="py-3 pr-4">Appliance</th>
                      <th className="py-3 pr-4">Control Mode</th>
                      {mode === 'advanced' && <th className="py-3 pr-4 text-right">Est. Draw</th>}
                      <th className="py-3 text-right">Relay State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredCircuits.length === 0 ? (
                      <tr>
                        <td
                          colSpan={mode === 'advanced' ? 5 : 4}
                          className="py-8 text-center text-xs text-[#94A3B8]"
                        >
                          No relay channels match your current filter.
                        </td>
                      </tr>
                    ) : (
                      filteredCircuits.map((circuit) => (
                        <tr key={circuit.id} className="hover:bg-white/[0.02]">
                          <td className="py-3.5 pr-4 font-mono text-xs text-[#64748B] tabular-nums">
                            CH-0{circuit.relayChannel}
                          </td>
                          <td className="py-3.5 pr-4 font-medium text-[#F5F7F8]">
                            {circuit.name}
                          </td>
                          <td className="py-3.5 pr-4">
                            <button
                              type="button"
                              onClick={() => toggleCircuitAutoMode(circuit.id)}
                              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                circuit.autoMode
                                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                                  : 'border-white/10 bg-[#0B0D10] text-[#94A3B8] hover:text-[#F5F7F8]'
                              }`}
                            >
                              {circuit.autoMode ? 'Auto via SENSE' : 'Manual Override'}
                            </button>
                          </td>
                          {mode === 'advanced' && (
                            <td className="py-3.5 pr-4 text-right font-mono text-xs text-[#CBD5E1] tabular-nums">
                              {circuit.currentWatts} W · {circuit.powerFactor.toFixed(2)} PF
                            </td>
                          )}
                          <td className="py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => toggleCircuitManual(circuit.id)}
                              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                                circuit.isOn
                                  ? 'bg-emerald-500 text-[#05100B] hover:bg-emerald-400'
                                  : 'border border-white/15 bg-[#0B0D10] text-[#94A3B8] hover:text-[#F5F7F8]'
                              }`}
                            >
                              <Power className="h-3.5 w-3.5" />
                              <span>{circuit.isOn ? 'ON' : 'OFF'}</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
