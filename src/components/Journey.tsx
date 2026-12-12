import type { Activity, Kid } from "@/lib/kids";

// 선물까지 가는 길: 말걸기 → 스탑 → 신찾 → 타찾(선물). 해낸 정거장은 불이 켜지고 규돌프가 가장 먼 곳에 서 있다.
const STATIONS: { key: Activity; icon: string; label: string }[] = [
  { key: "talks", icon: "💬", label: "말걸기" },
  { key: "stops", icon: "✋", label: "스탑" },
  { key: "sinchat", icon: "🔍", label: "신찾" },
  { key: "tachat", icon: "🎁", label: "타찾" },
];

// 다음 목표: 순위에 오르기 → 한 등수 위로 → 1등 지키기
function nextStep(me: Kid, ranking: { kid: Kid; rank: number }[]) {
  if (me.tachat === 0) {
    const started = me.talks + me.stops + me.sinchat > 0;
    return started ? "타찾 1개면 선물 순위에 올라가! 🎁" : "오늘 첫 말걸기부터 시작해볼까? 💬";
  }
  const rank = ranking.find((r) => r.kid.id === me.id)?.rank ?? 0;
  if (rank === 1) {
    const tied = ranking.filter((r) => r.rank === 1).length > 1;
    return tied ? "지금 공동 1등! 하나만 더 하면 단독 1등이야 🎅" : "지금 1등! 선타가 제일 먼저 찾아갈 거야 🎅";
  }
  // 바로 위 등수의 타찾 수까지 따라잡으면 그 등수가 된다
  const above = ranking.filter((r) => r.kid.tachat > me.tachat).at(-1);
  if (!above) return `지금 ${rank}등!`;
  return `지금 ${rank}등! 타찾 ${above.kid.tachat - me.tachat}개면 ${above.rank}등까지 올라가 🛷`;
}

export function Journey({ me, ranking, onSwitch }: { me: Kid; ranking: { kid: Kid; rank: number }[]; onSwitch: () => void }) {
  const furthest = STATIONS.map((s) => me[s.key] > 0).lastIndexOf(true); // 아직 아무것도 없으면 -1
  const giftOpen = me.tachat > 0;

  return (
    <section aria-labelledby="journey" className="felt flex flex-col gap-4 px-4 pt-5 pb-5 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1">
        <h2 id="journey" className="font-display text-xl sm:text-2xl">
          🎅 {me.name} 어린이의 선물 여정
        </h2>
        <button onClick={onSwitch} className="text-xs text-cocoa/60 underline">
          다른 이름으로
        </button>
      </div>

      <ol className="relative grid grid-cols-4 pt-8">
        {/* 썰매 길: 정거장 가운데를 잇는다. 해낸 곳까지는 빨갛게 채운다 */}
        <span aria-hidden className="absolute top-[3.75rem] right-[12.5%] left-[12.5%] border-t-4 border-dotted border-berry/25" />
        {furthest > 0 && (
          <span
            aria-hidden
            className="absolute top-[3.75rem] left-[12.5%] h-1 rounded-full bg-berry transition-[width] duration-700"
            style={{ width: `${(furthest / (STATIONS.length - 1)) * 75}%` }}
          />
        )}
        {STATIONS.map((s, i) => {
          const done = me[s.key] > 0;
          const isGift = s.key === "tachat";
          return (
            <li key={s.key} className="relative flex flex-col items-center gap-1.5">
              {i === Math.max(furthest, 0) && (
                <span aria-hidden className="absolute -top-8 animate-bounce text-2xl">
                  🦌
                </span>
              )}
              <span
                className={`relative z-10 grid size-14 place-items-center rounded-full text-2xl transition ${
                  done
                    ? isGift
                      ? "bg-gold shadow-[0_0_0_4px_#fff6e6,0_0_18px_6px_rgb(244_182_63/0.75)]"
                      : "bg-berry shadow-[0_0_0_4px_#fff6e6]"
                    : "border-2 border-dashed border-berry/30 bg-white"
                }`}
              >
                {/* 아직 못 간 정거장은 그림만 흐리게 (원은 불투명해서 뒤의 길이 비치지 않는다) */}
                <span className={done ? "" : "opacity-50 grayscale"}>{s.icon}</span>
              </span>
              <span className={`text-xs sm:text-sm ${done ? "font-bold" : "text-cocoa/50"}`}>{s.label}</span>
              <span className={`font-display text-2xl leading-none ${isGift && done ? "text-berry" : ""} ${done ? "" : "text-cocoa/40"}`}>
                {me[s.key]}
              </span>
            </li>
          );
        })}
      </ol>

      {/* 규돌프의 한마디 (다음 목표) */}
      <p className={`rounded-2xl px-4 py-3 text-center font-display text-lg leading-snug text-balance sm:text-xl ${giftOpen ? "bg-gold/30 text-cocoa" : "bg-berry/10 text-berry"}`}>
        🦌 {nextStep(me, ranking)}
      </p>
    </section>
  );
}
