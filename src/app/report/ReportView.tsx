"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { NameLogin } from "@/components/NameLogin";
import { ACTIVITIES, ZERO, ago, countsText, getBackend, useMe, type Counts, type Kid, type Report } from "@/lib/kids";

const redButton =
  "rounded-2xl bg-berry px-5 py-3.5 font-display text-xl text-cream shadow-[0_4px_0_#7a1414] active:translate-y-0.5 active:shadow-none disabled:opacity-50";

// 각자 기록 올리기. 이름으로 로그인한 사람만 올린다 (이 브라우저가 기억한다).
export function ReportView() {
  const [meId, setMe] = useMe();
  const [kids, setKids] = useState<Kid[] | null>(null);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    try {
      setKids((await getBackend().load()).kids);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(reload, 0);
    return () => clearTimeout(t);
  }, [reload]);

  const me = kids?.find((k) => k.id === meId);
  if (meId === undefined) return null;
  // 로그인 전이거나, 관리자가 명단에서 뺀 이름이면 다시 이름부터
  if (meId === null || (kids && !me)) {
    return (
      <NameLogin
        onDone={async (id) => {
          await reload();
          setMe(id);
        }}
      />
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 pt-4 pb-14">
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl text-cream drop-shadow-[0_2px_0_rgb(0_0_0/0.35)]">기록 올리기 🎁</h1>
        <Link href="/" className="shrink-0 text-sm text-cream/80 underline">
          대시보드 보기
        </Link>
      </header>
      {!me && <p className="text-cream/70">{failed ? "명단을 불러오지 못했어. 새로고침 해줘." : "불러오는 중…"}</p>}
      {me && <ReportForm me={me} onChanged={reload} onNotMe={() => setMe(null)} />}
    </main>
  );
}

function ReportForm({ me, onChanged, onNotMe }: { me: Kid; onChanged: () => Promise<void>; onNotMe: () => void }) {
  const [counts, setCounts] = useState<Counts>(ZERO);
  const [mine, setMine] = useState<Report[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const total = ACTIVITIES.reduce((s, a) => s + counts[a.key], 0);

  const loadMine = useCallback(async () => {
    try {
      setMine(await getBackend().reportsOf(me.id));
    } catch {
      setMine([]);
    }
  }, [me.id]);

  useEffect(() => {
    const t = setTimeout(loadMine, 0);
    return () => clearTimeout(t);
  }, [loadMine]);

  async function submit() {
    setBusy(true);
    setMessage(null);
    const failed = await getBackend().report(me.id, counts);
    setBusy(false);
    if (failed) return setMessage({ ok: false, text: failed });
    setMessage({ ok: true, text: `${countsText(counts)} 올렸어! 고마워 🎄` });
    setCounts(ZERO);
    await Promise.all([onChanged(), loadMine()]);
  }

  return (
    <>
      <div className="felt felt-red flex flex-wrap items-center justify-between gap-2 px-6 py-5">
        <div>
          <p className="font-display text-3xl">🎅 {me.name} 어린이</p>
          {me.gym && <p className="text-sm opacity-85">{me.gym}구역</p>}
        </div>
        <button onClick={onNotMe} className="text-sm underline opacity-85">
          다른 이름으로
        </button>
      </div>

      <div className="felt flex flex-col gap-4 px-5 py-5">
        <p className="text-center font-display text-xl text-berry">방금 한 만큼 넣어줘!</p>
        <div className="grid grid-cols-2 gap-3">
          {ACTIVITIES.map((a) => (
            <Counter
              key={a.key}
              label={a.full}
              value={counts[a.key]}
              onChange={(v) => setCounts((c) => ({ ...c, [a.key]: v }))}
            />
          ))}
        </div>
        <button disabled={busy || total === 0} onClick={() => void submit()} className={redButton}>
          {busy ? "올리는 중…" : total === 0 ? "숫자를 넣어줘" : `${countsText(counts)} 올리기 🎁`}
        </button>
        {message && <p className={`text-center font-bold ${message.ok ? "text-holly" : "text-berry"}`}>{message.text}</p>}
      </div>

      <div className="felt flex flex-col gap-3 px-5 py-5">
        <p className="font-display text-xl">내가 오늘 모은 선물</p>
        <dl className="grid grid-cols-4 text-center">
          {ACTIVITIES.map((a) => (
            <div key={a.key}>
              <dt className="text-xs text-cocoa/60">{a.label}</dt>
              <dd className={`font-display text-3xl tabular-nums ${a.key === "tachat" ? "text-berry" : ""}`}>{me[a.key]}</dd>
            </div>
          ))}
        </dl>
        {mine && mine.length > 0 && (
          <ul className="flex flex-col gap-1.5 border-t-2 border-dashed border-berry/20 pt-3 text-sm">
            {mine.map((r) => (
              <li key={r.id} className="flex justify-between gap-3">
                <span className="font-bold">{countsText(r)}</span>
                <span className="text-cocoa/60">{ago(r.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-cocoa/60">잘못 올렸으면 관리자에게 말해줘. 지워줄게.</p>
      </div>
    </>
  );
}

function Counter({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const step = "grid size-10 place-items-center rounded-2xl bg-berry/10 text-2xl font-bold text-berry disabled:opacity-30";
  return (
    <label className="flex flex-col items-center gap-2 rounded-2xl bg-white/80 px-1 py-3">
      <span className="font-display text-lg">{label}</span>
      <span className="flex items-center gap-1.5">
        <button type="button" aria-label={`${label} 1 줄이기`} disabled={value <= 0} onClick={() => onChange(value - 1)} className={step}>
          −
        </button>
        <input
          inputMode="numeric"
          pattern="[0-9]*"
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => onChange(Math.min(999, Number(e.target.value.replace(/\D/g, "") || 0)))}
          className="w-12 rounded-xl border-2 border-berry/20 bg-white py-1.5 text-center font-display text-3xl tabular-nums focus:border-berry focus:outline-none"
        />
        <button type="button" aria-label={`${label} 1 늘리기`} disabled={value >= 999} onClick={() => onChange(value + 1)} className={step}>
          +
        </button>
      </span>
    </label>
  );
}
