import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import type {
  ZoneId,
  ZoneSensorState,
  ApplianceCircuit,
  AutomationRule,
  AutomationSystemId,
  SystemActivityEvent,
} from '../types/ecosync';

export const TARIFF_INR_PER_KWH = 7.2;

interface EcosyncContextValue {
  zones: ZoneSensorState[];
  circuits: ApplianceCircuit[];
  rules: AutomationRule[];
  activityFeed: SystemActivityEvent[];
  ambientDaylightPct: number;
  totalWatts: number;
  averageVoltage: number;
  powerFactor: number;
  cumulativeKwh: number;
  baselineKwh: number;
  estimatedCostInr: number;
  estimatedSavingsPct: number;
  coreConnected: boolean;
  wifiRssiDbm: number;
  lastUpdatedAt: string;
  setAmbientDaylightPct: (val: number) => void;
  toggleZoneOccupancy: (zoneId: ZoneId) => void;
  simulateInactivityTimeout: (zoneId: ZoneId) => void;
  toggleCircuitManual: (circuitId: string) => void;
  toggleZoneAppliance: (zoneId: ZoneId, category: 'lighting' | 'fan') => void;
  toggleCircuitAutoMode: (circuitId: string) => void;
  toggleRuleEnabled: (ruleId: AutomationSystemId) => void;
  updateRuleThreshold: (ruleId: AutomationSystemId, value: number) => void;
  setZoneTemperature: (zoneId: ZoneId, tempC: number) => void;
  toggleCoreConnection: () => void;
  toggleSenseConnection: (zoneId: ZoneId) => void;
}

function formatNowTime(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function brightnessToAdc(brightness: number): number {
  return Math.max(40, Math.min(1023, Math.round(80 + brightness * 3.4)));
}

const INITIAL_ZONES: ZoneSensorState[] = [
  {
    id: 'living',
    name: 'Living Room',
    occupied: true,
    brightness: 120,
    ldrRawAdc: brightnessToAdc(120),
    temperatureC: 26,
    humidityPct: 58,
    lastMotionSec: 6,
    lastMotionAt: '09:14:22',
    pirState: 'HIGH',
    dht11Status: 'OK',
    senseConnected: true,
  },
  {
    id: 'bedroom',
    name: 'Bedroom',
    occupied: false,
    brightness: 65,
    ldrRawAdc: brightnessToAdc(65),
    temperatureC: 24,
    humidityPct: 52,
    lastMotionSec: 420,
    lastMotionAt: '09:07:12',
    pirState: 'LOW',
    dht11Status: 'OK',
    senseConnected: true,
  },
  {
    id: 'kitchen',
    name: 'Kitchen',
    occupied: true,
    brightness: 180,
    ldrRawAdc: brightnessToAdc(180),
    temperatureC: 29,
    humidityPct: 63,
    lastMotionSec: 19,
    lastMotionAt: '09:16:04',
    pirState: 'HIGH',
    dht11Status: 'OK',
    senseConnected: true,
  },
  {
    id: 'study',
    name: 'Study Room',
    occupied: false,
    brightness: 90,
    ldrRawAdc: brightnessToAdc(90),
    temperatureC: 25,
    humidityPct: 48,
    lastMotionSec: 310,
    lastMotionAt: '09:09:45',
    pirState: 'LOW',
    dht11Status: 'OK',
    senseConnected: true,
  },
];

const INITIAL_CIRCUITS: ApplianceCircuit[] = [
  {
    id: 'living-lights',
    name: 'Living Room Light',
    zoneId: 'living',
    category: 'lighting',
    relayChannel: 1,
    isOn: true,
    autoMode: true,
    nominalWatts: 36,
    currentWatts: 36,
    voltageV: 230.4,
    powerFactor: 0.96,
  },
  {
    id: 'living-fan',
    name: 'Living Room Ceiling Fan',
    zoneId: 'living',
    category: 'fan',
    relayChannel: 2,
    isOn: false,
    autoMode: true,
    nominalWatts: 65,
    currentWatts: 0,
    voltageV: 230.4,
    powerFactor: 0.91,
  },
  {
    id: 'bedroom-lights',
    name: 'Bedroom Light',
    zoneId: 'bedroom',
    category: 'lighting',
    relayChannel: 3,
    isOn: false,
    autoMode: true,
    nominalWatts: 24,
    currentWatts: 0,
    voltageV: 230.3,
    powerFactor: 0.95,
  },
  {
    id: 'bedroom-fan',
    name: 'Bedroom Ceiling Fan',
    zoneId: 'bedroom',
    category: 'fan',
    relayChannel: 4,
    isOn: false,
    autoMode: true,
    nominalWatts: 60,
    currentWatts: 0,
    voltageV: 230.3,
    powerFactor: 0.9,
  },
  {
    id: 'kitchen-lights',
    name: 'Kitchen Light',
    zoneId: 'kitchen',
    category: 'lighting',
    relayChannel: 5,
    isOn: true,
    autoMode: true,
    nominalWatts: 32,
    currentWatts: 32,
    voltageV: 230.1,
    powerFactor: 0.96,
  },
  {
    id: 'kitchen-fan',
    name: 'Kitchen Exhaust & Fan',
    zoneId: 'kitchen',
    category: 'fan',
    relayChannel: 6,
    isOn: true,
    autoMode: true,
    nominalWatts: 70,
    currentWatts: 70,
    voltageV: 230.1,
    powerFactor: 0.89,
  },
  {
    id: 'study-lights',
    name: 'Study Room Task Light',
    zoneId: 'study',
    category: 'lighting',
    relayChannel: 7,
    isOn: false,
    autoMode: true,
    nominalWatts: 28,
    currentWatts: 0,
    voltageV: 230.2,
    powerFactor: 0.97,
  },
  {
    id: 'study-fan',
    name: 'Study Room Ceiling Fan',
    zoneId: 'study',
    category: 'fan',
    relayChannel: 8,
    isOn: false,
    autoMode: true,
    nominalWatts: 58,
    currentWatts: 0,
    voltageV: 230.2,
    powerFactor: 0.91,
  },
];

const INITIAL_RULES: AutomationRule[] = [
  {
    id: 'smart-lighting',
    name: 'Smart Lighting',
    shortDescription: 'PIR-based occupancy detection and automatic lighting.',
    sensorSource: 'PIR Motion Sensor',
    triggerDescription: 'PIR == HIGH (Occupied) -> Energize Light Relay; Vacant -> Cutoff',
    actionDescription: 'Switches room lighting relay automatically with occupancy',
    enabled: true,
    thresholdValue: 120,
    thresholdUnit: 's',
    thresholdLabel: 'Vacancy Timeout',
    currentCondition: '2 of 4 rooms occupied',
    lastTriggered: 'Kitchen Light switched ON',
  },
  {
    id: 'daylight-optimization',
    name: 'Daylight Optimization',
    shortDescription: 'LDR-based relative ambient brightness monitoring and lighting adjustment.',
    sensorSource: 'LDR Ambient Light Sensor',
    triggerDescription: 'LDR >= Threshold (rel) -> Reduce artificial lighting',
    actionDescription: 'Holds light relay OFF when natural daylight is sufficient',
    enabled: true,
    thresholdValue: 200,
    thresholdUnit: 'rel',
    thresholdLabel: 'Daylight Cutoff',
    currentCondition: 'All rooms below 200 rel',
    lastTriggered: 'Ambient light below cutoff; room lighting enabled',
  },
  {
    id: 'temp-control',
    name: 'Automatic Temperature Control',
    shortDescription: 'DHT11 temperature monitoring and relay-controlled fan activation.',
    sensorSource: 'DHT11 Temperature Sensor',
    triggerDescription: 'Occupied AND DHT11 >= Threshold °C -> Energize Fan Relay',
    actionDescription: 'Activates ceiling fan relay when room temperature exceeds limit',
    enabled: true,
    thresholdValue: 27.0,
    thresholdUnit: '°C',
    thresholdLabel: 'Fan Activation Temp',
    currentCondition: 'Kitchen 29.0 °C >= 27.0 °C',
    lastTriggered: 'Kitchen fan activated at 29°C',
  },
];

const INITIAL_ACTIVITY: SystemActivityEvent[] = [
  {
    id: 'evt-1',
    timestamp: '09:14:22',
    room: 'Living Room',
    description: 'Motion detected in Living Room.',
    device: 'ECOSYNC SENSE · PIR',
    status: 'Automated',
  },
  {
    id: 'evt-2',
    timestamp: '09:14:23',
    room: 'Living Room',
    description: 'Living Room Light switched ON.',
    device: 'ECOSYNC CORE · Relay CH-01',
    status: 'Automated',
  },
  {
    id: 'evt-3',
    timestamp: '09:16:04',
    room: 'Kitchen',
    description: 'Motion detected in Kitchen; Kitchen Light switched ON.',
    device: 'ECOSYNC CORE · Relay CH-05',
    status: 'Automated',
  },
  {
    id: 'evt-4',
    timestamp: '09:16:06',
    room: 'Kitchen',
    description: 'Kitchen Exhaust & Fan activated at 29°C (exceeded 27°C threshold).',
    device: 'ECOSYNC CORE · Relay CH-06',
    status: 'Threshold',
  },
  {
    id: 'evt-5',
    timestamp: '09:21:12',
    room: 'Bedroom',
    description: 'Bedroom marked vacant after inactivity timeout.',
    device: 'ECOSYNC SENSE · PIR',
    status: 'Automated',
  },
  {
    id: 'evt-6',
    timestamp: '09:22:05',
    room: 'Study Room',
    description: 'Study Room marked vacant; task light and fan standby.',
    device: 'ECOSYNC SENSE · PIR',
    status: 'Automated',
  },
];

const EcosyncContext = createContext<EcosyncContextValue | null>(null);

export const EcosyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [zones, setZones] = useState<ZoneSensorState[]>(INITIAL_ZONES);
  const [circuits, setCircuits] = useState<ApplianceCircuit[]>(INITIAL_CIRCUITS);
  const [rules, setRules] = useState<AutomationRule[]>(INITIAL_RULES);
  const [activityFeed, setActivityFeed] = useState<SystemActivityEvent[]>(INITIAL_ACTIVITY);
  const [ambientDaylightPct, setAmbientDaylightPctState] = useState<number>(30);
  const [cumulativeKwh, setCumulativeKwh] = useState<number>(12.46);
  const [baselineKwh, setBaselineKwh] = useState<number>(17.92);
  const [coreConnected, setCoreConnected] = useState<boolean>(true);
  const [wifiRssiDbm, setWifiRssiDbm] = useState<number>(-56);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string>(() => formatNowTime());

  const pushActivity = useCallback(
    (
      room: string,
      description: string,
      device: string,
      status: SystemActivityEvent['status']
    ) => {
      const event: SystemActivityEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: formatNowTime(),
        room,
        description,
        device,
        status,
      };
      setActivityFeed((prev) => [event, ...prev].slice(0, 24));
      setLastUpdatedAt(event.timestamp);
    },
    []
  );

  const evaluateControlLogic = useCallback(
    (
      nextZones: ZoneSensorState[],
      nextRules: AutomationRule[],
      prevCircuits: ApplianceCircuit[],
      isCoreOnline: boolean
    ): { updatedCircuits: ApplianceCircuit[]; changes: SystemActivityEvent[] } => {
      if (!isCoreOnline) {
        return { updatedCircuits: prevCircuits, changes: [] };
      }

      const lightingRule = nextRules.find((r) => r.id === 'smart-lighting');
      const daylightRule = nextRules.find((r) => r.id === 'daylight-optimization');
      const tempRule = nextRules.find((r) => r.id === 'temp-control');

      const lightingEnabled = lightingRule?.enabled ?? false;
      const daylightEnabled = daylightRule?.enabled ?? false;
      const daylightCutoff = daylightRule?.thresholdValue ?? 200;
      const tempEnabled = tempRule?.enabled ?? false;
      const tempThresholdC = tempRule?.thresholdValue ?? 27.0;

      const changes: SystemActivityEvent[] = [];
      const ts = formatNowTime();

      const updatedCircuits = prevCircuits.map((circuit) => {
        if (!circuit.autoMode) {
          return {
            ...circuit,
            currentWatts: circuit.isOn ? circuit.nominalWatts : 0,
          };
        }

        const zone = nextZones.find((z) => z.id === circuit.zoneId);
        if (!zone || !zone.senseConnected) return circuit;

        let nextOn = circuit.isOn;
        if (circuit.category === 'lighting') {
          if (lightingEnabled && daylightEnabled) {
            nextOn = zone.occupied && zone.brightness < daylightCutoff;
          } else if (lightingEnabled) {
            nextOn = zone.occupied;
          } else if (daylightEnabled) {
            nextOn = circuit.isOn && zone.brightness < daylightCutoff;
          }
        } else if (circuit.category === 'fan') {
          if (tempEnabled) {
            nextOn = zone.occupied && zone.temperatureC >= tempThresholdC;
          }
        }

        if (nextOn !== circuit.isOn) {
          if (circuit.category === 'lighting') {
            if (!nextOn && zone.occupied && daylightEnabled && zone.brightness >= daylightCutoff) {
              changes.push({
                id: `evt-${Date.now()}-${circuit.id}`,
                timestamp: ts,
                room: zone.name,
                description: 'Daylight level sufficient; artificial lighting reduced.',
                device: `ECOSYNC CORE · Relay CH-0${circuit.relayChannel}`,
                status: 'Threshold',
              });
            } else {
              changes.push({
                id: `evt-${Date.now()}-${circuit.id}`,
                timestamp: ts,
                room: zone.name,
                description: `${circuit.name} switched ${nextOn ? 'ON' : 'OFF'}.`,
                device: `ECOSYNC CORE · Relay CH-0${circuit.relayChannel}`,
                status: 'Automated',
              });
            }
          } else if (circuit.category === 'fan') {
            changes.push({
              id: `evt-${Date.now()}-${circuit.id}`,
              timestamp: ts,
              room: zone.name,
              description: nextOn
                ? 'Fan activated because temperature exceeded threshold.'
                : `${circuit.name} switched OFF.`,
              device: `ECOSYNC CORE · Relay CH-0${circuit.relayChannel}`,
              status: nextOn ? 'Threshold' : 'Automated',
            });
          }
        }

        return {
          ...circuit,
          isOn: nextOn,
          currentWatts: nextOn ? circuit.nominalWatts : 0,
        };
      });

      return { updatedCircuits, changes };
    },
    []
  );

  // Keep automation rule condition summaries synchronized
  const syncRuleConditions = useCallback(
    (
      nextZones: ZoneSensorState[],
      currentRules: AutomationRule[],
      lastEventText?: { id: AutomationSystemId; text: string }
    ) => {
      const occupiedCount = nextZones.filter((z) => z.occupied).length;
      return currentRules.map((r) => {
        let condition = r.currentCondition;
        if (r.id === 'smart-lighting') {
          condition = `${occupiedCount} of ${nextZones.length} rooms occupied`;
        } else if (r.id === 'daylight-optimization') {
          const brightRooms = nextZones.filter((z) => z.brightness >= r.thresholdValue).length;
          condition =
            brightRooms > 0
              ? `${brightRooms} room(s) >= ${r.thresholdValue} rel`
              : `All rooms below ${r.thresholdValue} rel`;
        } else if (r.id === 'temp-control') {
          const hotRooms = nextZones.filter(
            (z) => z.occupied && z.temperatureC >= r.thresholdValue
          );
          condition =
            hotRooms.length > 0
              ? `${hotRooms.map((h) => h.name).join(', ')} >= ${r.thresholdValue.toFixed(1)} °C`
              : `All occupied rooms below ${r.thresholdValue.toFixed(1)} °C`;
        }
        return {
          ...r,
          currentCondition: condition,
          lastTriggered:
            lastEventText && lastEventText.id === r.id ? lastEventText.text : r.lastTriggered,
        };
      });
    },
    []
  );

  const setAmbientDaylightPct = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(100, val));
      setAmbientDaylightPctState(clamped);

      const baselines: Record<ZoneId, number> = {
        living: 120,
        bedroom: 65,
        kitchen: 180,
        study: 90,
      };
      const delta = Math.round((clamped - 30) * 2.5);

      const nextZones = zones.map((z) => {
        const nextBrightness = Math.max(10, Math.min(255, baselines[z.id] + delta));
        return {
          ...z,
          brightness: nextBrightness,
          ldrRawAdc: brightnessToAdc(nextBrightness),
        };
      });

      const { updatedCircuits, changes } = evaluateControlLogic(
        nextZones,
        rules,
        circuits,
        coreConnected
      );

      setZones(nextZones);
      setCircuits(updatedCircuits);
      setRules((prev) =>
        syncRuleConditions(
          nextZones,
          prev,
          changes.length > 0
            ? { id: 'daylight-optimization', text: changes[0].description }
            : undefined
        )
      );
      if (changes.length > 0) {
        setActivityFeed((prev) => [...changes, ...prev].slice(0, 24));
      }
      setLastUpdatedAt(formatNowTime());
    },
    [zones, rules, circuits, coreConnected, evaluateControlLogic, syncRuleConditions]
  );

  const toggleZoneOccupancy = useCallback(
    (zoneId: ZoneId) => {
      const target = zones.find((z) => z.id === zoneId);
      if (!target) return;
      const nextOccupied = !target.occupied;
      const ts = formatNowTime();

      const nextZones = zones.map((z) =>
        z.id === zoneId
          ? {
              ...z,
              occupied: nextOccupied,
              pirState: (nextOccupied ? 'HIGH' : 'LOW') as 'HIGH' | 'LOW',
              lastMotionSec: nextOccupied ? 0 : 180,
              lastMotionAt: nextOccupied ? ts : z.lastMotionAt,
            }
          : z
      );

      const motionEvent: SystemActivityEvent = {
        id: `evt-${Date.now()}-pir`,
        timestamp: ts,
        room: target.name,
        description: nextOccupied
          ? `Motion detected in ${target.name}.`
          : `${target.name} marked vacant.`,
        device: `ECOSYNC SENSE · ${target.name}`,
        status: 'Automated',
      };

      const { updatedCircuits, changes } = evaluateControlLogic(
        nextZones,
        rules,
        circuits,
        coreConnected
      );

      setZones(nextZones);
      setCircuits(updatedCircuits);
      setRules((prev) =>
        syncRuleConditions(nextZones, prev, {
          id: 'smart-lighting',
          text: motionEvent.description,
        })
      );
      setActivityFeed((prev) => [...changes, motionEvent, ...prev].slice(0, 24));
      setLastUpdatedAt(motionEvent.timestamp);
    },
    [zones, rules, circuits, coreConnected, evaluateControlLogic, syncRuleConditions]
  );

  const simulateInactivityTimeout = useCallback(
    (zoneId: ZoneId) => {
      const target = zones.find((z) => z.id === zoneId);
      if (!target) return;

      const nextZones = zones.map((z) =>
        z.id === zoneId
          ? {
              ...z,
              occupied: false,
              pirState: 'LOW' as const,
              lastMotionSec:
                rules.find((r) => r.id === 'smart-lighting')?.thresholdValue ?? 120,
            }
          : z
      );

      const timeoutEvent: SystemActivityEvent = {
        id: `evt-${Date.now()}-timeout`,
        timestamp: formatNowTime(),
        room: target.name,
        description: `${target.name} marked vacant after inactivity timeout.`,
        device: `ECOSYNC SENSE · ${target.name}`,
        status: 'Threshold',
      };

      const { updatedCircuits, changes } = evaluateControlLogic(
        nextZones,
        rules,
        circuits,
        coreConnected
      );

      setZones(nextZones);
      setCircuits(updatedCircuits);
      setRules((prev) =>
        syncRuleConditions(nextZones, prev, {
          id: 'smart-lighting',
          text: timeoutEvent.description,
        })
      );
      setActivityFeed((prev) => [...changes, timeoutEvent, ...prev].slice(0, 24));
      setLastUpdatedAt(timeoutEvent.timestamp);
    },
    [zones, rules, circuits, coreConnected, evaluateControlLogic, syncRuleConditions]
  );

  const setZoneTemperature = useCallback(
    (zoneId: ZoneId, tempC: number) => {
      const clampedTemp = Number(Math.max(16, Math.min(34, tempC)).toFixed(1));
      const target = zones.find((z) => z.id === zoneId);
      if (!target) return;

      const nextZones = zones.map((z) =>
        z.id === zoneId ? { ...z, temperatureC: clampedTemp } : z
      );

      const { updatedCircuits, changes } = evaluateControlLogic(
        nextZones,
        rules,
        circuits,
        coreConnected
      );

      setZones(nextZones);
      setCircuits(updatedCircuits);
      setRules((prev) =>
        syncRuleConditions(
          nextZones,
          prev,
          changes.length > 0 ? { id: 'temp-control', text: changes[0].description } : undefined
        )
      );
      if (changes.length > 0) {
        setActivityFeed((prev) => [...changes, ...prev].slice(0, 24));
      }
      setLastUpdatedAt(formatNowTime());
    },
    [zones, rules, circuits, coreConnected, evaluateControlLogic, syncRuleConditions]
  );

  const toggleCircuitManual = useCallback(
    (circuitId: string) => {
      if (!coreConnected) {
        pushActivity(
          'System',
          'Relay command ignored: ECOSYNC CORE is disconnected.',
          'ECOSYNC CORE',
          'System'
        );
        return;
      }

      const target = circuits.find((c) => c.id === circuitId);
      if (!target) return;
      const nextOn = !target.isOn;
      const roomName = zones.find((z) => z.id === target.zoneId)?.name ?? 'Room';

      setCircuits((prev) =>
        prev.map((c) => {
          if (c.id !== circuitId) return c;
          return {
            ...c,
            autoMode: false,
            isOn: nextOn,
            currentWatts: nextOn ? c.nominalWatts : 0,
          };
        })
      );

      pushActivity(
        roomName,
        `${target.name} switched ${nextOn ? 'ON' : 'OFF'} manually.`,
        `ECOSYNC CORE · Relay CH-0${target.relayChannel}`,
        'Manual'
      );
    },
    [coreConnected, circuits, zones, pushActivity]
  );

  const toggleZoneAppliance = useCallback(
    (zoneId: ZoneId, category: 'lighting' | 'fan') => {
      const target = circuits.find((c) => c.zoneId === zoneId && c.category === category);
      if (target) {
        toggleCircuitManual(target.id);
      }
    },
    [circuits, toggleCircuitManual]
  );

  const toggleCircuitAutoMode = useCallback(
    (circuitId: string) => {
      const target = circuits.find((c) => c.id === circuitId);
      if (!target) return;
      const nextAuto = !target.autoMode;
      const nextList = circuits.map((c) =>
        c.id === circuitId ? { ...c, autoMode: nextAuto } : c
      );
      const { updatedCircuits, changes } = evaluateControlLogic(
        zones,
        rules,
        nextList,
        coreConnected
      );
      setCircuits(updatedCircuits);
      const roomName = zones.find((z) => z.id === target.zoneId)?.name ?? 'System';
      pushActivity(
        roomName,
        `${target.name} set to ${nextAuto ? 'Automatic' : 'Manual'} mode.`,
        `ECOSYNC CORE · Relay CH-0${target.relayChannel}`,
        'System'
      );
      if (changes.length > 0) {
        setActivityFeed((prev) => [...changes, ...prev].slice(0, 24));
      }
    },
    [circuits, zones, rules, coreConnected, evaluateControlLogic, pushActivity]
  );

  const toggleRuleEnabled = useCallback(
    (ruleId: AutomationSystemId) => {
      const target = rules.find((r) => r.id === ruleId);
      if (!target) return;
      const nextEnabled = !target.enabled;
      const nextRules = rules.map((r) =>
        r.id === ruleId ? { ...r, enabled: nextEnabled } : r
      );
      const { updatedCircuits, changes } = evaluateControlLogic(
        zones,
        nextRules,
        circuits,
        coreConnected
      );
      setRules(syncRuleConditions(zones, nextRules));
      setCircuits(updatedCircuits);
      pushActivity(
        'System',
        `${target.name} automation ${nextEnabled ? 'enabled' : 'disabled'}.`,
        target.sensorSource,
        'System'
      );
      if (changes.length > 0) {
        setActivityFeed((prev) => [...changes, ...prev].slice(0, 24));
      }
    },
    [rules, zones, circuits, coreConnected, evaluateControlLogic, syncRuleConditions, pushActivity]
  );

  const updateRuleThreshold = useCallback(
    (ruleId: AutomationSystemId, value: number) => {
      const nextRules = rules.map((r) =>
        r.id === ruleId ? { ...r, thresholdValue: value } : r
      );
      const { updatedCircuits, changes } = evaluateControlLogic(
        zones,
        nextRules,
        circuits,
        coreConnected
      );
      setRules(syncRuleConditions(zones, nextRules));
      setCircuits(updatedCircuits);
      if (changes.length > 0) {
        setActivityFeed((prev) => [...changes, ...prev].slice(0, 24));
      }
      setLastUpdatedAt(formatNowTime());
    },
    [rules, zones, circuits, coreConnected, evaluateControlLogic, syncRuleConditions]
  );

  const toggleCoreConnection = useCallback(() => {
    const nextOnline = !coreConnected;
    setCoreConnected(nextOnline);
    pushActivity(
      'System',
      nextOnline ? 'Device connection restored.' : 'ECOSYNC CORE connection interrupted.',
      'ECOSYNC CORE · ESP32',
      'System'
    );
  }, [coreConnected, pushActivity]);

  const toggleSenseConnection = useCallback(
    (zoneId: ZoneId) => {
      const target = zones.find((z) => z.id === zoneId);
      if (!target) return;
      const nextOnline = !target.senseConnected;
      const nextZones = zones.map((z) =>
        z.id === zoneId
          ? {
              ...z,
              senseConnected: nextOnline,
              dht11Status: (nextOnline ? 'OK' : 'OFFLINE') as 'OK' | 'OFFLINE',
            }
          : z
      );
      setZones(nextZones);
      pushActivity(
        target.name,
        nextOnline
          ? `Device connection restored in ${target.name}.`
          : `ECOSYNC SENSE disconnected in ${target.name}.`,
        `ECOSYNC SENSE · ${target.name}`,
        'System'
      );
    },
    [zones, pushActivity]
  );

  // Subtle simulated PZEM-004T telemetry tick when CORE is connected
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!coreConnected) return;
      setCircuits((prev) =>
        prev.map((c) => {
          const jitter = (Math.random() - 0.5) * 0.4;
          const loadJitter = c.isOn ? Math.round((Math.random() - 0.5) * 2) : 0;
          return {
            ...c,
            voltageV: Number((230.2 + jitter).toFixed(1)),
            currentWatts: c.isOn ? Math.max(4, c.nominalWatts + loadJitter) : 0,
          };
        })
      );
      setZones((prev) =>
        prev.map((z) =>
          z.occupied ? z : { ...z, lastMotionSec: z.lastMotionSec + 3 }
        )
      );
      setWifiRssiDbm(-55 - Math.round(Math.random() * 4));
      setCumulativeKwh((prev) => Number((prev + 0.001).toFixed(3)));
      setBaselineKwh((prev) => Number((prev + 0.002).toFixed(3)));
      setLastUpdatedAt(formatNowTime());
    }, 3000);
    return () => window.clearInterval(timer);
  }, [coreConnected]);

  const totalWatts = useMemo(
    () => (coreConnected ? circuits.reduce((sum, c) => sum + c.currentWatts, 0) : 0),
    [circuits, coreConnected]
  );

  const averageVoltage = useMemo(() => {
    if (!coreConnected || !circuits.length) return 0;
    const sum = circuits.reduce((acc, c) => acc + c.voltageV, 0);
    return Number((sum / circuits.length).toFixed(1));
  }, [circuits, coreConnected]);

  const powerFactor = useMemo(() => {
    const active = circuits.filter((c) => c.isOn);
    if (!coreConnected || active.length === 0) return 1.0;
    const avg = active.reduce((acc, c) => acc + c.powerFactor, 0) / active.length;
    return Number(avg.toFixed(2));
  }, [circuits, coreConnected]);

  const estimatedCostInr = useMemo(
    () => Number((cumulativeKwh * TARIFF_INR_PER_KWH).toFixed(2)),
    [cumulativeKwh]
  );

  const estimatedSavingsPct = useMemo(() => {
    if (baselineKwh <= 0) return 0;
    return Math.max(0, Math.round(((baselineKwh - cumulativeKwh) / baselineKwh) * 100));
  }, [baselineKwh, cumulativeKwh]);

  const value: EcosyncContextValue = {
    zones,
    circuits,
    rules,
    activityFeed,
    ambientDaylightPct,
    totalWatts,
    averageVoltage,
    powerFactor,
    cumulativeKwh,
    baselineKwh,
    estimatedCostInr,
    estimatedSavingsPct,
    coreConnected,
    wifiRssiDbm,
    lastUpdatedAt,
    setAmbientDaylightPct,
    toggleZoneOccupancy,
    simulateInactivityTimeout,
    toggleCircuitManual,
    toggleZoneAppliance,
    toggleCircuitAutoMode,
    toggleRuleEnabled,
    updateRuleThreshold,
    setZoneTemperature,
    toggleCoreConnection,
    toggleSenseConnection,
  };

  return <EcosyncContext.Provider value={value}>{children}</EcosyncContext.Provider>;
};

export function useEcosync(): EcosyncContextValue {
  const ctx = useContext(EcosyncContext);
  if (!ctx) {
    throw new Error('useEcosync must be used inside EcosyncProvider');
  }
  return ctx;
}
