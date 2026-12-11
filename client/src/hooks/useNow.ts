import { useEffect, useState } from "react";

function delayMsToLocalEvenSecond(timeZone: string): number {
  const n = new Date();
  const sec = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      second: "numeric",
    }).format(n),
  );
  const ms = n.getMilliseconds();
  return sec % 2 === 0 ? Math.max(0, 2000 - ms) : Math.max(0, 1000 - ms);
}

/** Wall clock tick; aligns to even local seconds when `timeZone` is set. */
export function useNow(timeZone?: string): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!timeZone) {
      const id = window.setInterval(() => setNow(new Date()), 1000);
      return () => clearInterval(id);
    }

    let timeout = 0;
    const tick = () => {
      setNow(new Date());
      timeout = window.setTimeout(tick, delayMsToLocalEvenSecond(timeZone));
    };
    tick();
    return () => clearTimeout(timeout);
  }, [timeZone]);

  return now;
}