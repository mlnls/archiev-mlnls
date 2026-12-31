import { and, desc, eq, gte, isNull, lt, sql } from "drizzle-orm";
import type { Db } from "./client";
import { visits, type VisitRow } from "./schema";

export type VisitInput = Pick<VisitRow, "site" | "path" | "referrer" | "ip" | "userAgent" | "bot" | "me">;

export interface Geo {
  country: string | null;
  region: string | null;
  city: string | null;
}

export async function recordVisit(db: Db, input: VisitInput): Promise<void> {
  await db.insert(visits).values(input);
}

/** 위치가 아직 없는 IP들 (최근 것부터) */
export async function ipsMissingGeo(db: Db, limit = 500): Promise<string[]> {
  const rows = await db
    .selectDistinct({ ip: visits.ip })
    .from(visits)
    .where(isNull(visits.geoAt))
    .orderBy(desc(visits.ip))
    .limit(limit);
  return rows.map((r) => r.ip);
}

/** 같은 IP의 위치 없는 기록을 한 번에 채웁니다 */
export async function setGeoForIp(db: Db, ip: string, geo: Geo): Promise<void> {
  await db
    .update(visits)
    .set({ ...geo, geoAt: new Date() })
    .where(and(eq(visits.ip, ip), isNull(visits.geoAt)));
}

export interface VisitQuery {
  since: Date;
  includeBots: boolean;
  includeMe: boolean;
  limit: number;
}

const filters = (q: VisitQuery) =>
  and(gte(visits.at, q.since), q.includeBots ? undefined : eq(visits.bot, false), q.includeMe ? undefined : eq(visits.me, false));

export async function listVisits(db: Db, q: VisitQuery): Promise<VisitRow[]> {
  return db.select().from(visits).where(filters(q)).orderBy(desc(visits.at)).limit(q.limit);
}

export interface VisitStats {
  total: number;
  uniqueIps: number;
  byDay: { day: string; views: number; visitors: number }[];
  byPlace: { country: string | null; city: string | null; views: number; visitors: number }[];
  byPath: { site: string; path: string; views: number }[];
  byReferrer: { referrer: string; views: number }[];
}

export async function visitStats(db: Db, q: VisitQuery): Promise<VisitStats> {
  const where = filters(q);
  // 한국 시간 기준 날짜
  const day = sql<string>`strftime('%Y-%m-%d', (${visits.at} / 1000) + 9 * 3600, 'unixepoch')`;
  const [totals] = await db
    .select({ total: sql<number>`count(*)`.mapWith(Number), uniqueIps: sql<number>`count(distinct ${visits.ip})`.mapWith(Number) })
    .from(visits)
    .where(where);
  const byDay = await db
    .select({ day, views: sql<number>`count(*)`.mapWith(Number), visitors: sql<number>`count(distinct ${visits.ip})`.mapWith(Number) })
    .from(visits)
    .where(where)
    .groupBy(day)
    .orderBy(day);
  const byPlace = await db
    .select({
      country: visits.country,
      city: visits.city,
      views: sql<number>`count(*)`.mapWith(Number),
      visitors: sql<number>`count(distinct ${visits.ip})`.mapWith(Number),
    })
    .from(visits)
    .where(where)
    .groupBy(visits.country, visits.city)
    .orderBy(sql`count(distinct ${visits.ip}) desc`)
    .limit(20);
  const byPath = await db
    .select({ site: visits.site, path: visits.path, views: sql<number>`count(*)`.mapWith(Number) })
    .from(visits)
    .where(where)
    .groupBy(visits.site, visits.path)
    .orderBy(sql`count(*) desc`)
    .limit(20);
  const byReferrer = await db
    .select({ referrer: sql<string>`coalesce(${visits.referrer}, '')`, views: sql<number>`count(*)`.mapWith(Number) })
    .from(visits)
    .where(and(where, sql`${visits.referrer} is not null and ${visits.referrer} != ''`))
    .groupBy(visits.referrer)
    .orderBy(sql`count(*) desc`)
    .limit(15);
  return { total: totals?.total ?? 0, uniqueIps: totals?.uniqueIps ?? 0, byDay, byPlace, byPath, byReferrer };
}

/** 오래된 기록은 지웁니다 */
export async function pruneVisits(db: Db, before: Date): Promise<void> {
  await db.delete(visits).where(lt(visits.at, before));
}
