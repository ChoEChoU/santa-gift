"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ACTIVITIES, GYMS, ago, countsText, getBackend, type Kid, type Report } from "@/lib/kids";

const field =
  "w-full rounded-2xl border-2 border-berry/25 bg-white px-4 py-3 text-lg focus:border-berry focus:outline-none";
const redButton =
  "rounded-2xl bg-berry px-5 py-3 font-display text-lg text-cream shadow-[0_4px_0_#7a1414] active:translate-y-0.5 active:shadow-none disabled:opacity-60";

// 관리자: 명단 정리(이름 고치기, 구역 바꾸기, 빼기)와 잘못 올린 기록 지우기.
// Supabase에 만든 관리자 계정(이메일·비밀번호)으로 로그인한다.
export function AdminView() {
  const [admin, setAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    const t = setTimeout(async () => setAdmin(await getBackend().isAdmin()), 0);
    return () => clearTimeout(t);
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-4 pb-14">
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl text-cream drop-shadow-[0_2px_0_rgb(0_0_0/0.35)]">관리자</h1>
        <Link href="/" className="shrink-0 text-sm text-cream/80 underline">
          대시보드 보기
        </Link>
      </header>
      {admin === null && <p className="text-cream/70">확인하는 중…</p>}
      {admin === false && <Login onDone={() => setAdmin(true)} />}
      {admin && (
        <Roster
          onSignOut={async () => {
            await getBackend().signOut();
            setAdmin(false);
          }}
        />
      )}
    </main>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const failed = await getBackend().signIn(email.trim(), password);
    setBusy(false);
    if (failed) setError(failed);
    else onDone();
  }

  return (
    <form onSubmit={submit} className="felt flex flex-col gap-3 px-6 py-6">
      <input type="email" required autoComplete="email" placeholder="관리자 이메일" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
      <input type="password" required autoComplete="current-password" placeholder="비밀번호" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
      {error && <p className="text-sm font-bold text-berry">{error}</p>}
      <button disabled={busy} className={redButton}>
        {busy ? "확인하는 중…" : "로그인"}
      </button>
    </form>
  );
}

function Roster({ onSignOut }: { onSignOut: () => void }) {
  const [kids, setKids] = useState<Kid[] | null>(null);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setKids((await getBackend().load()).kids);
    } catch {
      setMessage("명단을 불러오지 못했어.");
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(reload, 0);
    return () => clearTimeout(t);
  }, [reload]);

  const shown = (kids ?? []).filter((k) => k.name.includes(query.trim()));

  return (
    <>
      <div className="felt flex flex-col gap-2 px-5 py-5">
        <input placeholder="이름으로 찾기" value={query} onChange={(e) => setQuery(e.target.value)} className={field} />
        <p className="text-xs text-cocoa/60">명단은 각자 기록 올리기 화면에서 등록해. 여기서는 고치고 빼기만 해.</p>
        {message && <p className="text-sm font-bold text-holly">{message}</p>}
      </div>

      {!kids && <p className="text-cream/70">불러오는 중…</p>}
      {kids && shown.length === 0 && <p className="text-cream/70">{query ? "찾는 이름이 없어." : "아직 명단이 비어 있어."}</p>}

      <ul className="flex flex-col gap-3">
        {shown.map((kid) => (
          <KidCard key={kid.id} kid={kid} onChanged={reload} onMessage={setMessage} />
        ))}
      </ul>

      <button onClick={onSignOut} className="self-center text-sm text-cream/70 underline">
        로그아웃
      </button>
    </>
  );
}

function KidCard({ kid, onChanged, onMessage }: { kid: Kid; onChanged: () => Promise<void>; onMessage: (m: string) => void }) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(kid.name);
  const [reports, setReports] = useState<Report[] | null>(null);
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null); // 지울지 묻는 중인 것 ("kid" 또는 기록 id)

  async function act(run: Promise<string | null>, done: string) {
    const failed = await run;
    onMessage(failed ?? done);
    setConfirm(null);
    if (!failed) await onChanged();
    return !failed;
  }

  async function loadReports() {
    setReports(await getBackend().reportsOf(kid.id).catch(() => []));
  }

  async function rename(e: FormEvent) {
    e.preventDefault();
    if (await act(getBackend().updateKid(kid.id, { name }), `${name.trim()}(으)로 고쳤어.`)) setRenaming(false);
  }

  async function removeReport(r: Report) {
    if (await act(getBackend().removeReport(r.id), `${kid.name}의 '${countsText(r)}' 기록을 지웠어.`)) await loadReports();
  }

  return (
    <li className="felt flex flex-col gap-3 px-5 py-4">
      <div className="flex flex-wrap items-center gap-2">
        {renaming ? (
          <form onSubmit={rename} className="flex flex-1 gap-2">
            <input autoFocus required maxLength={20} value={name} onChange={(e) => setName(e.target.value)} className="min-w-0 flex-1 rounded-xl border-2 border-berry/25 bg-white px-3 py-1.5" />
            <button className="rounded-xl bg-berry px-3 text-sm font-bold text-cream">저장</button>
            <button
              type="button"
              onClick={() => {
                setRenaming(false);
                setName(kid.name);
              }}
              className="text-sm text-cocoa/60 underline"
            >
              그만
            </button>
          </form>
        ) : (
          <>
            <span className="font-display text-2xl">{kid.name}</span>
            <button onClick={() => setRenaming(true)} className="text-xs text-cocoa/60 underline">
              이름 고치기
            </button>
          </>
        )}
        <select
          aria-label={`${kid.name} 구역`}
          value={kid.gym ?? ""}
          onChange={(e) => void act(getBackend().updateKid(kid.id, { gym: e.target.value ? Number(e.target.value) : null }), `${kid.name} 구역을 바꿨어.`)}
          className="ml-auto rounded-xl border-2 border-berry/20 bg-white px-2 py-1 text-sm"
        >
          <option value="">구역 없음</option>
          {GYMS.map((g) => (
            <option key={g} value={g}>
              {g}구역
            </option>
          ))}
        </select>
      </div>

      <dl className="grid grid-cols-4 rounded-2xl bg-white/70 py-2 text-center">
        {ACTIVITIES.map((a) => (
          <div key={a.key}>
            <dt className="text-xs text-cocoa/60">{a.label}</dt>
            <dd className={`font-display text-2xl tabular-nums ${a.key === "tachat" ? "text-berry" : ""}`}>{kid[a.key]}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <button
          onClick={() => {
            setOpen(!open);
            if (!open) void loadReports();
          }}
          className="font-bold text-berry underline"
        >
          {open ? "기록 접기" : "올린 기록 보기"}
        </button>
        {confirm === "kid" ? (
          <span className="flex items-center gap-3">
            <span className="text-cocoa/70">기록까지 다 지워져. 정말 뺄까?</span>
            <button onClick={() => void act(getBackend().removeKid(kid.id), `${kid.name}을(를) 명단에서 뺐어.`)} className="font-bold text-berry underline">
              빼기
            </button>
            <button onClick={() => setConfirm(null)} className="text-cocoa/60 underline">
              그만두기
            </button>
          </span>
        ) : (
          <button onClick={() => setConfirm("kid")} className="text-cocoa/50 underline">
            명단에서 빼기
          </button>
        )}
      </div>

      {open && (
        <ul className="flex flex-col gap-1.5 border-t-2 border-dashed border-berry/20 pt-3 text-sm">
          {!reports && <li className="text-cocoa/60">불러오는 중…</li>}
          {reports?.length === 0 && <li className="text-cocoa/60">올린 기록이 없어.</li>}
          {reports?.map((r) => (
            <li key={r.id} className="flex items-center gap-3">
              <span className="flex-1 font-bold">{countsText(r)}</span>
              <span className="text-xs text-cocoa/60">{ago(r.created_at)}</span>
              {confirm === r.id ? (
                <>
                  <button onClick={() => void removeReport(r)} className="font-bold text-berry underline">
                    지우기
                  </button>
                  <button onClick={() => setConfirm(null)} className="text-cocoa/60 underline">
                    그만
                  </button>
                </>
              ) : (
                <button onClick={() => setConfirm(r.id)} className="text-cocoa/50 underline">
                  지우기
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
