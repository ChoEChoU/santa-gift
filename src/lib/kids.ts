"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";

export const ACTIVITIES = [
  { key: "talks", label: "말", full: "말걸기" },
  { key: "stops", label: "스", full: "스탑" },
  { key: "sinchat", label: "신", full: "신찾" },
  { key: "tachat", label: "타", full: "타찾" },
] as const;

export type Activity = (typeof ACTIVITIES)[number]["key"];
export type Counts = Record<Activity, number>;
// 어린이 한 명과 지금까지 올린 기록의 합계
export type Kid = { id: string; name: string; gym: number | null } & Counts;
// 한 번 올린 기록
export type Report = { id: string; kid_id: string; name: string; created_at: string } & Counts;

export type Board = { kids: Kid[]; reports: Report[] };

export const ZERO: Counts = { talks: 0, stops: 0, sinchat: 0, tachat: 0 };
export const GYMS = [1, 2, 3, 4]; // 5구역은 없어졌다

// 각자 명단에서 이름을 골라(없으면 등록해서) 말·스·신·타를 올릴 때마다 더해 쌓는다. 비밀번호는 없다.
// 명단 정리와 잘못 올린 기록 지우기는 관리자만 한다.
// .env.local에 Supabase 주소와 키가 없으면 이 브라우저에만 저장되는 체험용 DB로 돈다.
export interface Backend {
  demo: boolean;
  // 명단 합계와 올린 기록 전부 (최신순). 대시보드의 소식과 시간대별 그래프가 쓴다.
  load(): Promise<Board>;
  register(name: string, gym: number): Promise<{ id: string } | { error: string }>;
  report(kidId: string, counts: Counts): Promise<string | null>;
  reportsOf(kidId: string): Promise<Report[]>;
  isAdmin(): Promise<boolean>;
  signIn(email: string, password: string): Promise<string | null>;
  signOut(): Promise<void>;
  updateKid(id: string, patch: { name?: string; gym?: number | null }): Promise<string | null>;
  removeKid(id: string): Promise<string | null>;
  removeReport(id: string): Promise<string | null>;
}

let backend: Backend | undefined;

export function getBackend(): Backend {
  if (backend) return backend;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  backend = url && key ? supabaseBackend(createClient(url, key)) : demoBackend();
  return backend;
}

export const cleanName = (name: string) => name.trim().replace(/\s+/g, " ");

const REPORT_COLUMNS = "id, kid_id, talks, stops, sinchat, tachat, created_at, kids(name)";
type RawReport = Omit<Report, "name"> & { kids: { name: string } | null };
const toReport = ({ kids, ...r }: RawReport): Report => ({ ...r, name: kids?.name ?? "" });

function supabaseBackend(db: SupabaseClient): Backend {
  const isAdmin = async () => {
    const { data: auth } = await db.auth.getSession();
    if (!auth.session) return false;
    const { data } = await db.rpc("is_admin");
    return data === true;
  };
  // 관리자가 아니면 오류 없이 0줄이 바뀌니까 바뀐 줄을 돌려받아 확인한다
  const changed = (result: { data: unknown[] | null; error: unknown }, failed: string) =>
    result.error || !result.data?.length ? failed : null;

  return {
    demo: false,
    async load() {
      // 하루짜리 이벤트라 기록이 많아야 수백 줄. Supabase가 한 번에 주는 최대치(1000줄)까지 받는다.
      const [kids, reports] = await Promise.all([
        db.from("kid_totals").select("*").order("name"),
        db.from("reports").select(REPORT_COLUMNS).order("created_at", { ascending: false }).limit(1000),
      ]);
      if (kids.error || reports.error) throw kids.error ?? reports.error;
      return { kids: kids.data as Kid[], reports: (reports.data as unknown as RawReport[]).map(toReport) };
    },
    async register(name, gym) {
      const { data, error } = await db.from("kids").insert({ name: cleanName(name), gym }).select("id").single();
      if (!error) return { id: data.id as string };
      return { error: error.code === "23505" ? "이미 있는 이름이야. 명단에서 골라줘." : "등록하지 못했어. 다시 해줘." };
    },
    async report(kidId, counts) {
      const { error } = await db.from("reports").insert({ kid_id: kidId, ...counts });
      return error ? "올리지 못했어. 다시 해줘." : null;
    },
    async reportsOf(kidId) {
      const { data, error } = await db
        .from("reports")
        .select(REPORT_COLUMNS)
        .eq("kid_id", kidId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as unknown as RawReport[]).map(toReport);
    },
    isAdmin,
    async signIn(email, password) {
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error) return "이메일이나 비밀번호가 맞지 않아.";
      if (await isAdmin()) return null;
      await db.auth.signOut();
      return "관리자로 등록된 계정이 아니야.";
    },
    async signOut() {
      await db.auth.signOut();
    },
    async updateKid(id, patch) {
      const body = patch.name === undefined ? patch : { ...patch, name: cleanName(patch.name) };
      const result = await db.from("kids").update(body).eq("id", id).select("id");
      if (result.error?.code === "23505") return "이미 있는 이름이야.";
      return changed(result, "저장하지 못했어.");
    },
    async removeKid(id) {
      return changed(await db.from("kids").delete().eq("id", id).select("id"), "지우지 못했어.");
    },
    async removeReport(id) {
      return changed(await db.from("reports").delete().eq("id", id).select("id"), "지우지 못했어.");
    },
  };
}

// 체험용 DB: 처음엔 보기용 예시 명단과 기록이 들어 있다.
const DEMO_KEY = "santa-gift:demo-v2";
type DemoData = { kids: { id: string; name: string; gym: number | null }[]; reports: Omit<Report, "name">[] };

function sampleData(): DemoData {
  const names: [string, number][] = [
    ["김선물", 1], ["이트리", 1], ["박눈송", 2], ["최별빛", 2], ["정캔디", 3],
    ["윤리본", 3], ["한방울", 4], ["오양말", 4], ["서장갑", 2], ["문썰매", 3],
  ];
  const kids = names.map(([name, gym], i) => ({ id: `kid-${i}`, name, gym }));
  const start = Date.now() - 3 * 60 * 60 * 1000;
  const reports = Array.from({ length: 24 }, (_, i) => ({
    id: `report-${i}`,
    kid_id: kids[(i * 7) % kids.length].id,
    talks: 2 + (i % 4),
    stops: i % 3,
    sinchat: i % 5 === 0 ? 1 : 0,
    tachat: i % 8 === 3 ? 1 : 0,
    created_at: new Date(start + i * 7 * 60 * 1000).toISOString(),
  }));
  return { kids, reports };
}

function demoBackend(): Backend {
  const read = (): DemoData => {
    try {
      const saved = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "null");
      if (saved?.kids && saved?.reports) return saved;
    } catch {}
    return sampleData();
  };
  const write = (data: DemoData) => localStorage.setItem(DEMO_KEY, JSON.stringify(data));
  const withName = (data: DemoData) => (r: Omit<Report, "name">): Report => ({
    ...r,
    name: data.kids.find((k) => k.id === r.kid_id)?.name ?? "",
  });
  const newest = (a: { created_at: string }, b: { created_at: string }) => b.created_at.localeCompare(a.created_at);

  return {
    demo: true,
    async load() {
      const data = read();
      const kids = data.kids.map((k) => {
        const mine = data.reports.filter((r) => r.kid_id === k.id);
        const sum = (key: Activity) => mine.reduce((s, r) => s + r[key], 0);
        return { ...k, talks: sum("talks"), stops: sum("stops"), sinchat: sum("sinchat"), tachat: sum("tachat") };
      });
      kids.sort((a, b) => a.name.localeCompare(b.name, "ko"));
      return { kids, reports: [...data.reports].sort(newest).map(withName(data)) };
    },
    async register(name, gym) {
      const data = read();
      const clean = cleanName(name);
      if (data.kids.some((k) => k.name === clean)) return { error: "이미 있는 이름이야. 명단에서 골라줘." };
      const id = `kid-${Date.now()}`;
      write({ ...data, kids: [...data.kids, { id, name: clean, gym }] });
      return { id };
    },
    async report(kidId, counts) {
      const data = read();
      const report = { id: `report-${Date.now()}`, kid_id: kidId, ...counts, created_at: new Date().toISOString() };
      write({ ...data, reports: [...data.reports, report] });
      return null;
    },
    async reportsOf(kidId) {
      const data = read();
      return data.reports.filter((r) => r.kid_id === kidId).sort(newest).map(withName(data));
    },
    async isAdmin() {
      return true;
    },
    async signIn() {
      return null;
    },
    async signOut() {},
    async updateKid(id, patch) {
      const data = read();
      const name = patch.name === undefined ? undefined : cleanName(patch.name);
      if (name && data.kids.some((k) => k.name === name && k.id !== id)) return "이미 있는 이름이야.";
      write({ ...data, kids: data.kids.map((k) => (k.id === id ? { ...k, ...patch, ...(name ? { name } : {}) } : k)) });
      return null;
    },
    async removeKid(id) {
      const data = read();
      write({ kids: data.kids.filter((k) => k.id !== id), reports: data.reports.filter((r) => r.kid_id !== id) });
      return null;
    },
    async removeReport(id) {
      const data = read();
      write({ ...data, reports: data.reports.filter((r) => r.id !== id) });
      return null;
    },
  };
}

// 대시보드용: 20초마다, 그리고 화면으로 돌아올 때마다 새로 불러온다.
export function useBoard(everyMs = 20_000) {
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    try {
      setBoard(await getBackend().load());
      setLoadedAt(new Date());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, everyMs);
    const onShow = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [refresh, everyMs]);

  return { board, failed, loadedAt, refresh };
}

// 이 브라우저에서 고른 '나' (명단의 id)
const ME_KEY = "santa-gift:me";
export function loadMe() {
  try {
    return localStorage.getItem(ME_KEY);
  } catch {
    return null;
  }
}
export function saveMe(id: string | null) {
  try {
    if (id) localStorage.setItem(ME_KEY, id);
    else localStorage.removeItem(ME_KEY);
  } catch {}
}

// 지금 이 브라우저의 '나'. 처음 그릴 때는 아직 모르니 undefined, 로그인 전이면 null.
export function useMe() {
  const [meId, setMeId] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const t = setTimeout(() => setMeId(loadMe()), 0);
    return () => clearTimeout(t);
  }, []);
  const setMe = useCallback((id: string | null) => {
    saveMe(id);
    setMeId(id);
  }, []);
  return [meId, setMe] as const;
}

export const totalOf = (kids: Kid[], key: Activity) => kids.reduce((sum, k) => sum + k[key], 0);

// 타찾 순위. 같은 숫자는 같은 등수 (1, 2, 2, 4 …). 타찾이 0인 사람은 빠진다.
export function tachatRanking(kids: Kid[]) {
  const sorted = kids.filter((k) => k.tachat > 0).sort((a, b) => b.tachat - a.tachat || a.name.localeCompare(b.name, "ko"));
  return sorted.map((kid) => ({ kid, rank: sorted.findIndex((k) => k.tachat === kid.tachat) + 1 }));
}

// "말 3 · 타 1"처럼 0이 아닌 것만
export const countsText = (c: Counts) =>
  ACTIVITIES.filter((a) => c[a.key] > 0)
    .map((a) => `${a.label} ${c[a.key]}`)
    .join(" · ");

const clock = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "numeric", minute: "2-digit" });

// 방금 / 5분 전 / 2시간 전 / 그보다 오래면 시각
export function ago(iso: string, now = Date.now()) {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "방금";
  if (minutes < 60) return `${minutes}분 전`;
  if (minutes < 6 * 60) return `${Math.floor(minutes / 60)}시간 전`;
  return clock.format(new Date(iso));
}
