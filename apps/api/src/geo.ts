import { createWriteStream } from "node:fs";
import { mkdir, readFile, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";
import { Reader, type CityResponse } from "mmdb-lib";
import type { Geo } from "@archiev/db";

/**
 * IP → 위치. DB-IP 무료 도시 DB(CC BY 4.0)를 서버에 받아 두고 직접 찾습니다.
 * 방문자 IP를 외부 서비스로 보내지 않기 위해서입니다.
 * 파일이 130MB 정도라 관리자 화면을 열 때만 읽어 두고, 한동안 안 쓰면 메모리에서 내립니다.
 */
const FILE = "dbip-city-lite.mmdb";
const REFRESH_MS = 35 * 24 * 3_600_000;
const IDLE_MS = 10 * 60_000;

export const GEO_ATTRIBUTION = { text: "IP Geolocation by DB-IP", url: "https://db-ip.com" };

const monthUrl = (d: Date) => {
  const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  return `https://download.db-ip.com/free/dbip-city-lite-${ym}.mmdb.gz`;
};

async function download(dir: string): Promise<void> {
  await mkdir(dir, { recursive: true });
  const now = new Date();
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  let lastError: unknown;
  // 이번 달 파일이 아직 안 올라왔으면 지난달 것을 받습니다
  for (const url of [monthUrl(now), monthUrl(prev)]) {
    const tmp = path.join(dir, `${FILE}.download`);
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5 * 60_000) });
      if (!res.ok || !res.body) throw new Error(`${res.status} ${url}`);
      await pipeline(Readable.fromWeb(res.body as never), createGunzip(), createWriteStream(tmp));
      await rename(tmp, path.join(dir, FILE));
      return;
    } catch (e) {
      lastError = e;
      await rm(tmp, { force: true });
    }
  }
  throw lastError;
}

export class GeoLookup {
  private reader: Reader<CityResponse> | null = null;
  private fetching: Promise<void> | null = null;
  private idle: NodeJS.Timeout | null = null;

  constructor(private dir: string) {}

  private file = () => path.join(this.dir, FILE);
  private age = () => stat(this.file()).then((s) => Date.now() - s.mtimeMs, () => Infinity);

  /** 파일이 없거나 한 달이 지났으면 새로 받습니다. 서버가 뜰 때 뒤에서 한 번 부릅니다 */
  async ensureFile(): Promise<void> {
    if ((await this.age()) <= REFRESH_MS) return;
    await this.startDownload();
  }

  /** 이미 받는 중이면 그 작업을 돌려줍니다. 부르는 즉시 downloading 이 true 가 됩니다 */
  private startDownload(): Promise<void> {
    this.fetching ??= download(this.dir)
      .then(() => {
        this.reader = null; // 새 파일로 다시 읽게
      })
      .catch((e) => console.warn("geo db download failed:", (e as Error).message))
      .finally(() => (this.fetching = null));
    return this.fetching;
  }

  /** 받는 중이면 true. 화면에 "위치 DB를 받는 중"을 띄우는 데 씁니다 */
  get downloading() {
    return this.fetching !== null;
  }

  private async get(): Promise<Reader<CityResponse> | null> {
    if (!this.reader) {
      const age = await this.age();
      if (age > REFRESH_MS) void this.startDownload(); // 받는 동안 화면을 붙잡지 않습니다
      if (age === Infinity) return null;
      this.reader = new Reader<CityResponse>(await readFile(this.file()));
    }
    if (this.idle) clearTimeout(this.idle);
    this.idle = setTimeout(() => (this.reader = null), IDLE_MS);
    this.idle.unref();
    return this.reader;
  }

  /** 찾지 못한 IP(사설 IP 등)도 빈 위치로 돌려줘서 다시 찾지 않게 합니다. DB가 아직 없으면 null */
  async lookup(ips: string[]): Promise<Map<string, Geo> | null> {
    const reader = await this.get();
    if (!reader) return null;
    const out = new Map<string, Geo>();
    for (const ip of ips) out.set(ip, describe(safeGet(reader, ip)));
    return out;
  }
}

function safeGet(reader: Reader<CityResponse>, ip: string): CityResponse | null {
  try {
    return reader.get(ip);
  } catch {
    return null;
  }
}

const name = (n: { names?: object } | undefined) => {
  const names = n?.names as Partial<Record<string, string>> | undefined;
  return names?.ko ?? names?.en ?? null;
};

/** "Seongnam-si (Daewangpangyo-ro)" 처럼 동네가 괄호로 붙은 도시 이름은 도시만 남깁니다 */
const cityName = (n: string | null) => n?.replace(/\s*\(.*\)\s*$/, "") || null;

export function describe(r: CityResponse | null): Geo {
  return { country: name(r?.country), region: name(r?.subdivisions?.[0]), city: cityName(name(r?.city)) };
}

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|curl|wget|python|httpclient|go-http|node-fetch|axios|scrapy|monitor|uptime/i;

/** 사람 대신 페이지를 여는 프로그램인지 */
export const isBot = (ua: string | undefined) => !ua || BOT.test(ua);
