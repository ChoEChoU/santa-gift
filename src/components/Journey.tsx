"use client";

import { useEffect, useRef } from "react";
import { countsText, type Kid } from "@/lib/kids";

// 선물 썰매 경주: 선물은 타찾 순위대로라서, 모두가 출발(타 0)에서 🎁(1등 자리)까지 이어진 길 위에
// 자기 타찾 수만큼 나아가 서 있다. 나는 금색 이름표, 규돌프가 내 정거장 위에 선다.
type Ranked = { kid: Kid; rank: number }[];

const MAX_NAMES = 4; // 한 정거장에 이름은 4개까지, 나머지는 '+N명'

// 규돌프의 한마디 (다음 목표)
function cheer(me: Kid, ranking: Ranked) {
  const values = [...new Set(ranking.map((r) => r.kid.tachat))]; // 큰 수부터
  const rankOf = (v: number) => ranking.find((r) => r.kid.tachat === v)?.rank ?? 0;
  if (me.tachat === 0) {
    return values.length ? "타찾 1개면 선물 순위에 올라가! 🎁" : "아직 아무도 타찾이 없어. 첫 타찾이면 바로 1등! 🎁";
  }
  const rank = rankOf(me.tachat);
  if (rank === 1) {
    if (ranking.filter((r) => r.rank === 1).length > 1) return "지금 공동 1등! 하나만 더 하면 단독 1등이야 🎅";
    const second = values[1];
    return second === undefined
      ? "지금 1등! 선타가 제일 먼저 찾아갈 거야 🎅"
      : `지금 1등! ${rankOf(second)}등보다 타찾 ${me.tachat - second}개 앞서 있어 🎅`;
  }
  // 바로 위 등수의 타찾 수까지 따라잡으면 그 등수가 된다
  const above = values.filter((v) => v > me.tachat).at(-1)!;
  return `지금 ${rank}등! 타찾 ${above - me.tachat}개면 ${rankOf(above)}등까지 올라가 🛷`;
}

export function Journey({ me, kids, ranking, onSwitch }: { me: Kid; kids: Kid[]; ranking: Ranked; onSwitch: () => void }) {
  const top = Math.max(1, ...kids.map((k) => k.tachat)); // 🎁 자리 (아무도 없으면 타 1)
  const stops = Array.from({ length: top + 1 }, (_, v) => v);
  const rankOf = (v: number) => ranking.find((r) => r.kid.tachat === v)?.rank;
  const at = (v: number) =>
    kids
      .filter((k) => k.tachat === v)
      .sort((a, b) => Number(b.id === me.id) - Number(a.id === me.id) || a.name.localeCompare(b.name, "ko"));
  const won = me.tachat === top && me.tachat > 0;

  // 길이 화면보다 길면 내 정거장이 가운데 오게 옆으로 밀어 둔다
  const road = useRef<HTMLDivElement>(null);
  const mine = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const box = road.current;
    const el = mine.current;
    if (box && el && box.scrollWidth > box.clientWidth) {
      box.scrollLeft = el.offsetLeft + el.offsetWidth / 2 - box.clientWidth / 2;
    }
  }, [me.tachat, top]);

  return (
    <section aria-labelledby="journey" className="felt flex flex-col gap-3 px-4 pt-5 pb-5 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1">
        <div>
          <h2 id="journey" className="font-display text-xl sm:text-2xl">
            🛷 선물 썰매 경주
          </h2>
          <p className="text-xs text-cocoa/60">
            타찾 순위대로 선물! · {me.name}의 기록 {countsText(me) || "아직 없음"}
          </p>
        </div>
        <button onClick={onSwitch} className="text-xs text-cocoa/60 underline">
          다른 이름으로
        </button>
      </div>

      <div ref={road} className="-mx-2 overflow-x-auto px-2 pb-1">
        <ol className="relative flex pt-8" style={{ minWidth: `${stops.length * 4.75}rem` }}>
          {/* 길: 정거장 가운데를 잇는다. 출발부터 내 자리까지는 빨갛게 */}
          <span
            aria-hidden
            className="absolute top-[3.5rem] border-t-4 border-dotted border-berry/25"
            style={{ left: `${50 / stops.length}%`, right: `${50 / stops.length}%` }}
          />
          {me.tachat > 0 && (
            <span
              aria-hidden
              className="absolute top-[3.5rem] h-1 rounded-full bg-berry transition-[width] duration-700"
              style={{ left: `${50 / stops.length}%`, width: `${(me.tachat / stops.length) * 100}%` }}
            />
          )}
          {stops.map((v) => {
            const here = at(v);
            const isMe = v === me.tachat;
            const isGift = v === top;
            const shown = here.slice(0, MAX_NAMES);
            const hidden = here.slice(MAX_NAMES);
            return (
              <li key={v} ref={isMe ? mine : undefined} className="relative flex min-w-0 flex-1 flex-col items-center gap-1">
                {isMe && (
                  <span aria-hidden className="absolute -top-8 animate-bounce text-2xl">
                    🦌
                  </span>
                )}
                <span
                  className={`relative z-10 grid size-12 place-items-center rounded-full font-display ${
                    isGift
                      ? `text-2xl ${here.length ? "bg-gold shadow-[0_0_0_4px_#fff6e6,0_0_16px_5px_rgb(244_182_63/0.7)]" : "border-2 border-dashed border-gold bg-gold/15"}`
                      : isMe
                        ? "bg-berry text-lg text-cream shadow-[0_0_0_4px_#fff6e6]"
                        : here.length
                          ? "border-2 border-berry/40 bg-white text-lg text-berry"
                          : "border-2 border-dashed border-berry/20 bg-white text-base text-cocoa/35"
                  }`}
                >
                  {isGift ? "🎁" : v === 0 ? "출발" : v}
                </span>
                <span className="text-[11px] leading-tight text-cocoa/60">
                  {v === 0 ? "타 0" : `타 ${v}`}
                  {v > 0 && rankOf(v) && <b className="ml-1 text-berry">{rankOf(v)}등</b>}
                </span>
                <ul className="flex w-full flex-col items-center gap-1">
                  {shown.map((k) => (
                    <li
                      key={k.id}
                      className={`max-w-full truncate rounded-full px-2 py-0.5 text-xs ${k.id === me.id ? "bg-gold font-bold text-cocoa" : "bg-white/90 text-cocoa/80"}`}
                    >
                      {k.id === me.id ? `나 ${k.name}` : k.name}
                    </li>
                  ))}
                  {hidden.length > 0 && (
                    <li className="text-[11px] text-cocoa/60" title={hidden.map((k) => k.name).join(", ")}>
                      +{hidden.length}명
                    </li>
                  )}
                  {isGift && here.length === 0 && <li className="text-center text-[11px] text-cocoa/60">첫 타찾이 1등</li>}
                </ul>
              </li>
            );
          })}
        </ol>
      </div>

      {/* 규돌프의 한마디 (다음 목표) */}
      <p className={`rounded-2xl px-4 py-3 text-center font-display text-lg leading-snug text-balance sm:text-xl ${won ? "bg-gold/30 text-cocoa" : "bg-berry/10 text-berry"}`}>
        🦌 {cheer(me, ranking)}
      </p>
    </section>
  );
}
