import { useEffect, useRef } from "react";
import { createOrbitalDial } from "./createOrbitalDial";

type Props = {
  now: Date;
  timeZone: string;
  earthOrbitAngle: number;
  earthDistanceAu: number;
};

export function OrbitalDial({
  now,
  timeZone,
  earthOrbitAngle,
  earthDistanceAu,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<ReturnType<typeof createOrbitalDial> | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const handle = createOrbitalDial(host);
    handleRef.current = handle;
    return () => {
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

  return <div ref={hostRef} className="dial-host" />;
}