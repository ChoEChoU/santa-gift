"use client";

import Image from "next/image";
import { useActionState } from "react";
import poster from "@/assets/poster.jpg";
import { enterSite } from "./actions";

export function GateView({ next }: { next: string }) {
  const [error, action, pending] = useActionState(enterSite, null);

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
      <form action={action} className="felt flex w-full flex-col items-center gap-3 px-6 py-6">
        <label htmlFor="password" className="font-display text-2xl text-berry">
          비밀번호
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoFocus
          autoComplete="current-password"
          placeholder="5팀 비밀번호를 넣어줘"
          className="w-full rounded-2xl border-2 border-berry/25 bg-white px-4 py-3 text-center text-xl font-bold placeholder:font-normal placeholder:text-cocoa/40 focus:border-berry focus:outline-none"
        />
        <input type="hidden" name="next" value={next} />
        {error && (
          <p role="alert" className="text-sm font-bold text-berry">
            {error}
          </p>
        )}
        <button
          disabled={pending}
          className="w-full rounded-2xl bg-berry py-3.5 font-display text-xl text-cream shadow-[0_4px_0_#7a1414] active:translate-y-0.5 active:shadow-none disabled:opacity-50"
        >
          {pending ? "확인하는 중…" : "선물 보러 가기 🎁"}
        </button>
      </form>
    </main>
  );
}
