import { useEffect, useRef } from "react";
import type { DialHud } from "./drawDial";
import type { DialEvent } from "./types";
import { createOrbitalDial } from "./createOrbitalDial";

type Props = {
  now: Date;
  timeZone: string;
  earthOrbitAngle: number;
  earthDistanceAu: number;
  hud: DialHud;
  dialEventsByDate: Record<string, DialEvent[]>;
  leadingNews: DialEvent[];
  onToggleHour12?: () => void;
};

export function OrbitalDial({
  now,
  timeZone,
  earthOrbitAngle,
  earthDistanceAu,
  hud,
  dialEventsByDate,
  leadingNews,
  onToggleHour12,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<ReturnType<typeof createOrbitalDial> | null>(null);
  const toggleRef = useRef(onToggleHour12);
  toggleRef.current = onToggleHour12;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const handle = createOrbitalDial(host);
    handleRef.current = handle;
    const onDbl = () => toggleRef.current?.();
    host.addEventListener("dblclick", onDbl);
    return () => {
      host.removeEventListener("dblclick", onDbl);
      handle.dispose();
      handleRef.current = null;
    };
  }, []);

  useEffect(() => {
    handleRef.current?.setNow(now);
  }, [now]);

  useEffect(() => {
    handleRef.current?.setTimeZone(timeZone);
  }, [timeZone]);

  useEffect(() => {
    handleRef.current?.setEarthOrbit(earthOrbitAngle, earthDistanceAu);
  }, [earthOrbitAngle, earthDistanceAu]);

  useEffect(() => {
    handleRef.current?.setHud(hud);
  }, [hud]);

  useEffect(() => {
    handleRef.current?.setDialEvents(dialEventsByDate, leadingNews);
  }, [dialEventsByDate, leadingNews]);

  return <div ref={hostRef} className="dial-host" title="Double-click to toggle 12/24h" />;
}