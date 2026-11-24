import React, { useState } from 'react';
import { Activity } from 'lucide-react';
import { useEcosync } from '../../state/ecosyncStore';

export const LiveActivityPanel: React.FC = () => {
  const { activityFeed } = useEcosync();
  const [roomFilter, setRoomFilter] = useState<string>('all');

  const rooms = ['all', 'Living Room', 'Bedroom', 'Kitchen', 'Study Room', 'System'];
  const filtered = activityFeed.filter(
    (e) => roomFilter === 'all' || e.room === roomFilter
  );

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#121417] p-6">
      <div className="flex flex-col gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-bold text-[#F5F7F8]">Live System Activity</h2>
          </div>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Real-time stream of simulated SENSE triggers, CORE relay switches, and system events
          </p>
        </div>

        <select
          aria-label="Filter activity by room"
          value={roomFilter}
          onChange={(e) => setRoomFilter(e.target.value)}
          className="rounded-md border border-white/10 bg-[#0B0D10] px-3 py-1.5 text-xs text-[#F5F7F8] focus:border-emerald-500 focus:outline-none cursor-pointer"
        >
          {rooms.map((r) => (
            <option key={r} value={r}>
              {r === 'all' ? 'All Spaces & System' : r}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 max-h-[340px] overflow-y-auto divide-y divide-white/[0.06] pr-1">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#64748B]">
            No events recorded for this selection yet.
          </p>
        ) : (
          filtered.map((evt) => (
            <div
              key={evt.id}
              className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 font-mono text-xs text-[#64748B] tabular-nums shrink-0">
                  {evt.timestamp}
                </span>
                <div>
                  <p className="text-sm text-[#F5F7F8]">{evt.description}</p>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">
                    {evt.room} · <span className="font-mono text-[#64748B]">{evt.device}</span>
                  </p>
                </div>
              </div>

              <span
                className={`font-mono text-[11px] shrink-0 ${
                  evt.status === 'Automated' || evt.status === 'Threshold'
                    ? 'text-emerald-400'
                    : evt.status === 'Manual'
                      ? 'text-[#CBD5E1]'
                      : 'text-[#94A3B8]'
                }`}
              >
                {evt.status}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
