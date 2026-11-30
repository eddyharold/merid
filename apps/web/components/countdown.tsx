"use client";

import { useEffect, useState } from "react";

type Props = {
  target: string;
  label: string;
  units: { days: string; hours: string; minutes: string };
};

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

function remaining(target: string, now: number) {
  const minutes = Math.max(0, Math.floor((new Date(target).getTime() - now) / MS_PER_MINUTE));

  return {
    days: Math.floor(minutes / (MINUTES_PER_HOUR * HOURS_PER_DAY)),
    hours: Math.floor(minutes / MINUTES_PER_HOUR) % HOURS_PER_DAY,
    minutes: minutes % MINUTES_PER_HOUR,
  };
}

export function Countdown({ target, label, units }: Props) {
  const [now, setNow] = useState<number | undefined>();

  useEffect(() => {
    // Merid: the clock only exists on the client, so the server markup never goes stale.
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), MS_PER_MINUTE);

    return () => clearInterval(timer);
  }, []);

  const left = now === undefined ? undefined : remaining(target, now);
  const cells = [
    { key: "days", value: left?.days, unit: units.days },
    { key: "hours", value: left?.hours, unit: units.hours },
    { key: "minutes", value: left?.minutes, unit: units.minutes },
  ];

  return (
    <div>
      <div className="text-xs font-semibold text-foreground-3">{label}</div>

      <div className="mt-0.5 flex gap-3">
        {cells.map((cell) => (
          <div key={cell.key} className="text-center">
            <b className="block font-mono text-2xl leading-7 font-semibold text-accent">
              {cell.value === undefined ? "--" : String(cell.value).padStart(2, "0")}
            </b>

            <span className="text-micro font-semibold tracking-wider text-foreground-3 uppercase">
              {cell.unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
