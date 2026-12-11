import type { BodyState } from "./types.js";
import { KM_PER_AU } from "./types.js";

const HORIZONS_URL = "https://ssd.jpl.nasa.gov/api/horizons.api";

function horizonsTime(d: Date): string {
  return d.toISOString().slice(0, 19).replace("T", " ");
}

function parseStateVectorBlock(result: string): BodyState | null {
  const m = result.match(/\$\$SOE([\s\S]*?)\$\$EOE/);
  if (!m?.[1]) return null;
  const lines = m[1]
    .trim()
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.startsWith("X =")) {
      const pos = parsePosition(line);
      const velLine = lines[i + 1];
      if (!pos || !velLine?.startsWith("VX=")) return null;
      const vel = parseVelocity(velLine);
      if (!vel) return null;
      return {
        x: pos.x / KM_PER_AU,
        y: pos.y / KM_PER_AU,
        z: pos.z / KM_PER_AU,
        vx: vel.x / KM_PER_AU,
        vy: vel.y / KM_PER_AU,
        vz: vel.z / KM_PER_AU,
      };
    }
  }
  return null;
}

function parsePosition(line: string): { x: number; y: number; z: number } | null {
  const xr = /X\s*=\s*([-+\d.E]+)/.exec(line);
  const yr = /Y\s*=\s*([-+\d.E]+)/.exec(line);
  const zr = /Z\s*=\s*([-+\d.E]+)/.exec(line);
  if (!xr || !yr || !zr) return null;
  return { x: Number(xr[1]), y: Number(yr[1]), z: Number(zr[1]) };
}

function parseVelocity(line: string): { x: number; y: number; z: number } | null {
  const xr = /VX\s*=\s*([-+\d.E]+)/.exec(line);
  const yr = /VY\s*=\s*([-+\d.E]+)/.exec(line);
  const zr = /VZ\s*=\s*([-+\d.E]+)/.exec(line);
  if (!xr || !yr || !zr) return null;
  return { x: Number(xr[1]), y: Number(yr[1]), z: Number(zr[1]) };
}

export async function fetchHorizonsBody(
  command: string,
  at: Date,
): Promise<BodyState | null> {
  const start = horizonsTime(at);
  const stopDate = new Date(at.getTime() + 60_000);
  const stop = horizonsTime(stopDate);
  const qs = new URLSearchParams({
    format: "json",
    COMMAND: `'${command}'`,
    EPHEM_TYPE: "VECTORS",
    CENTER: "'@sun'",
    START_TIME: `'${start}'`,
    STOP_TIME: `'${stop}'`,
    STEP_SIZE: "'1 m'",
    MAKE_EPHEM: "'YES'",
    REF_PLANE: "ECLIPTIC",
    REF_SYSTEM: "ICRF",
    VEC_TABLE: "2",
  });

  const res = await fetch(`${HORIZONS_URL}?${qs}`);
  if (!res.ok) return null;
  const data = (await res.json()) as { result?: string };
  if (!data.result) return null;
  return parseStateVectorBlock(data.result);
}