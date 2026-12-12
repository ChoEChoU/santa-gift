"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import poster from "@/assets/poster.jpg";
import { GYMS, cleanName, getBackend } from "@/lib/kids";

const field =
  "w-full rounded-2xl border-2 border-berry/25 bg-white px-4 py-3 text-center text-xl font-bold placeholder:font-normal placeholder:text-cocoa/40 focus:border-berry focus:outline-none";
const redButton =
  "w-full rounded-2xl bg-berry py-3.5 font-display text-xl text-cream shadow-[0_4px_0_#7a1414] active:translate-y-0.5 active:shadow-none disabled:opacity-50";

// 처음 들어오면 자기 이름으로 로그인한다. 비밀번호는 없다.
// 명단에 있는 이름이면 바로 들어가고, 없으면 구역을 골라 새로 등록한다.
export function NameLogin({ onDone }: { onDone: (id: string) => void }) {
  const [name, setName] = useState("");
  const [isNew, setIsNew] = useState(false);
  const [gym, setGym] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enter(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { kids } = await getBackend().load();
      const found = kids.find((k) => k.name === cleanName(name));
      if (found) onDone(found.id);
      else setIsNew(true);
    } catch {
      setError("명단을 불러오지 못했어. 다시 해줘.");
    }
    setBusy(false);
  }

  async function register(e: FormEvent) {
    e.preventDefault();
    if (!gym) return setError("구역을 골라줘.");
    setBusy(true);
    setError(null);
    const result = await getBackend().register(name, gym);
    setBusy(false);
    if ("error" in result) setError(result.error);
    else onDone(result.id);
  }

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-34px)] w-full max-w-sm flex-col items-center justify-center gap-6 px-5 py-8">
      <Image
        src={poster}
        alt="선타와 규돌프의 선물"
        priority
        placeholder="blur"
        sizes="(max-width: 640px) 60vw, 240px"
        className="w-[min(60vw,240px)] rotate-[-1.5deg] rounded-[1.75rem] border-[6px] border-cream shadow-2xl"
      />
      {!isNew ? (
        <form onSubmit={enter} className="felt flex w-full flex-col items-center gap-3 px-6 py-6">
          <label htmlFor="name" className="font-display text-2xl text-berry">
            너는 누구니? 🦌
          </label>
          <input
            id="name"
            required
            autoFocus
            maxLength={20}
            autoComplete="name"
            placeholder="내 이름"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={field}
          />
          {error && <p className="text-sm font-bold text-berry">{error}</p>}
          <button disabled={busy || !cleanName(name)} className={redButton}>
            {busy ? "찾는 중…" : "들어가기 🎁"}
          </button>
        </form>
      ) : (
        <form onSubmit={register} className="felt flex w-full flex-col items-center gap-3 px-6 py-6">
          <p className="text-center font-display text-2xl text-berry">
            처음 왔구나!
            <br />
            {cleanName(name)}, 몇 구역이야?
          </p>
          <div className="grid w-full grid-cols-4 gap-2">
            {GYMS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGym(g)}
                className={`rounded-2xl border-2 py-2.5 font-display text-lg ${gym === g ? "border-holly bg-holly text-cream" : "border-holly/25 bg-white text-holly"}`}
              >
                {g}구역
              </button>
            ))}
          </div>
          {error && <p className="text-sm font-bold text-berry">{error}</p>}
          <button disabled={busy} className={redButton}>
            {busy ? "등록하는 중…" : "등록하고 들어가기"}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsNew(false);
              setGym(null);
              setError(null);
            }}
            className="text-sm text-cocoa/60 underline"
          >
            이름을 잘못 썼어? 다시 쓰기
          </button>
        </form>
      )}
    </main>
  );
}
