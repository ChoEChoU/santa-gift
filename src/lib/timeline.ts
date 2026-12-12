import { ACTIVITIES, ZERO, type Counts, type Report } from "./kids";

const HOUR = 3_600_000;
// 한국 시간 기준으로 1970년부터 몇 번째 '시'인지 (정시마다 1씩 늘어난다)
const kstHour = (t: number) => Math.floor((t + 9 * HOUR) / HOUR);
const hourLabel = (h: number) => `${h % 24}시`;

// 그래프의 한 점: 그 시각까지 쌓인 합계(total)와 바로 앞 점 이후 더해진 만큼(added)
export type TimePoint = { label: string; range: string; total: Counts; added: Counts };

// 첫 기록이 올라온 정시(0에서 출발)부터 매 정시, 마지막은 '지금'까지의 누적.
// 예) 첫 기록 9:20, 지금 11:05 → 9시(0) · 10시 · 11시 · 지금
export function hourlyTimeline(reports: Report[], now = Date.now()): TimePoint[] {
  if (reports.length === 0) return [];
  const hours = reports.map((r) => kstHour(new Date(r.created_at).getTime()));
  const first = Math.min(...hours);
  const last = Math.min(Math.max(kstHour(now), ...hours), first + 47);

  const points: TimePoint[] = [{ label: hourLabel(first), range: "", total: ZERO, added: ZERO }];
  let total = ZERO;
  for (let h = first; h <= last; h++) {
    const added = { ...ZERO };
    reports.forEach((r, i) => {
      if (hours[i] === h) for (const a of ACTIVITIES) added[a.key] += r[a.key];
    });
    total = Object.fromEntries(ACTIVITIES.map((a) => [a.key, total[a.key] + added[a.key]])) as Counts;
    const label = h === last ? "지금" : hourLabel(h + 1);
    points.push({ label, range: `${hourLabel(h)}~${label}`, total, added });
  }
  return points;
}
