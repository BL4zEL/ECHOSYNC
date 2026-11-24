export type AppRoute = '/' | '/demo' | '/hardware' | '/dashboard';

export type ZoneId = 'living' | 'bedroom' | 'kitchen' | 'study';

export type DashboardTab = 'overview' | 'spaces' | 'automation' | 'devices';
export type DashboardMode = 'simple' | 'advanced';
export type AnalyticsPeriod = 'hourly' | 'daily' | 'weekly' | 'monthly';

export interface ZoneSensorState {
  id: ZoneId;
  name: string;
  occupied: boolean;
  brightness: number;
  ldrRawAdc: number;
  temperatureC: number;
  humidityPct: number;
  lastMotionSec: number;
  lastMotionAt: string;
  pirState: 'HIGH' | 'LOW';
  dht11Status: 'OK' | 'OFFLINE';
  senseConnected: boolean;
}

export interface ApplianceCircuit {
  id: string;
  name: string;
  zoneId: ZoneId;
  category: 'lighting' | 'fan';
  relayChannel: number;
  isOn: boolean;
  autoMode: boolean;
  nominalWatts: number;
  currentWatts: number;
  voltageV: number;
  powerFactor: number;
}

export type AutomationSystemId = 'smart-lighting' | 'daylight-optimization' | 'temp-control';

export interface AutomationRule {
  id: AutomationSystemId;
  name: string;
  shortDescription: string;
  sensorSource: string;
  triggerDescription: string;
  actionDescription: string;
  enabled: boolean;
  thresholdValue: number;
  thresholdUnit: string;
  thresholdLabel: string;
  currentCondition: string;
  lastTriggered: string;
}

export interface SystemActivityEvent {
  id: string;
  timestamp: string;
  room: string;
  description: string;
  device: string;
  status: 'Automated' | 'Manual' | 'Threshold' | 'System';
}

export interface ExplodedStage {
  index: number;
  range: [number, number];
  componentName: string;
  role: string;
  explanation: string;
  stageLabel: string;
}
