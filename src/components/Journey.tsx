import { countsText, type Kid } from "@/lib/kids";

// 선물은 타찾 순위대로. 그래서 여정도 타찾 순위를 올라가는 길이다.
// 길의 오른쪽 끝은 언제나 🎁 1등, 그 앞에 지금의 나와 바로 위 등수가 선다.
type Step = { title: string; tachat: number; me?: boolean; gift?: boolean };
type Ranked = { kid: Kid; rank: number }[];

function plan(me: Kid, ranking: Ranked): { steps: Step[]; message: string } {
  const values = [...new Set(ranking.map((r) => r.kid.tachat))]; // 큰 수부터 (순위가 이미 정렬돼 있다)
  const rankOf = (v: number) => ranking.find((r) => r.kid.tachat === v)?.rank ?? 0;
  const leader = values[0];

  if (me.tachat === 0) {
    if (leader === undefined) {
      return {
        steps: [{ title: "나 · 출발", tachat: 0, me: true }, { title: "1등", tachat: 1, gift: true }],
        message: "아직 아무도 타찾이 없어. 첫 타찾이면 바로 1등! 🎁",
      };
    }
    const steps: Step[] = [{ title: "나 · 순위 밖", tachat: 0, me: true }];
    if (leader > 1) steps.push({ title: "순위 진입", tachat: 1 });
    steps.push({ title: "1등", tachat: leader, gift: true });
    return { steps, message: "타찾 1개면 선물 순위에 올라가! 🎁" };
  }

  const rank = rankOf(me.tachat);
  if (rank === 1) {
    if (ranking.filter((r) => r.rank === 1).length > 1) {
      return {
        steps: [{ title: "나 · 공동 1등", tachat: me.tachat, me: true }, { title: "단독 1등", tachat: me.tachat + 1, gift: true }],
        message: "지금 공동 1등! 하나만 더 하면 단독 1등이야 🎅",
      };
    }
    const second = values[1];
    if (second === undefined) {
      return { steps: [{ title: "나 · 1등", tachat: me.tachat, me: true, gift: true }], message: "지금 1등! 선타가 제일 먼저 찾아갈 거야 🎅" };
    }
    return {
      steps: [{ title: `${rankOf(second)}등`, tachat: second }, { title: "나 · 1등", tachat: me.tachat, me: true, gift: true }],
      message: `지금 1등! ${rankOf(second)}등보다 타찾 ${me.tachat - second}개 앞서 있어 🎅`,
    };
  }

  // 바로 위 등수의 타찾 수까지 따라잡으면 그 등수가 된다
  const above = values.filter((v) => v > me.tachat).at(-1)!;
  const steps: Step[] = [{ title: `나 · ${rank}등`, tachat: me.tachat, me: true }];
  if (rankOf(above) !== 1) steps.push({ title: `${rankOf(above)}등`, tachat: above });
  steps.push({ title: "1등", tachat: leader, gift: true });
  return { steps, message: `지금 ${rank}등! 타찾 ${above - me.tachat}개면 ${rankOf(above)}등까지 올라가 🛷` };
}

export function Journey({ me, ranking, onSwitch }: { me: Kid; ranking: Ranked; onSwitch: () => void }) {
  const { steps, message } = plan(me, ranking);
  const meAt = steps.findIndex((s) => s.me);
  const won = steps[meAt].gift;

  return (
    <section aria-labelledby="journey" className="felt flex flex-col gap-4 px-4 pt-5 pb-5 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1">
        <div>
          <h2 id="journey" className="font-display text-xl sm:text-2xl">
            🎅 {me.name} 어린이의 선물 여정
          </h2>
          <p className="text-xs text-cocoa/60">
            타찾 순위대로 선물! · 내 기록 {countsText(me) || "아직 없음"}
          </p>
        </div>
        <button onClick={onSwitch} className="text-xs text-cocoa/60 underline">
          다른 이름으로
        </button>
      </div>

      <div role="list" aria-label="타찾 순위 여정" className="flex items-start justify-center pt-8">
        {steps.map((s, i) => {
          const gap = i > 0 ? s.tachat - steps[i - 1].tachat : 0;
          const behindMe = i <= meAt; // 내 앞쪽(왼쪽)은 이미 지나온 길
          return (
            <div key={s.title} className={`flex items-start ${i > 0 ? "flex-1" : ""}`}>
              {i > 0 && (
                <div aria-hidden className="relative mt-7 flex-1 px-1">
                  <span className={`block ${behindMe ? "h-1 rounded-full bg-berry" : "border-t-4 border-dotted border-berry/35"}`} />
                  <span className="absolute -top-6 left-1/2 -translate-x-1/2 rounded-full bg-white px-2 py-0.5 font-display text-sm whitespace-nowrap text-berry shadow-sm">
                    타 +{gap}
                  </span>
                </div>
              )}
              <div role="listitem" className="relative flex w-20 shrink-0 flex-col items-center gap-1 sm:w-24">
                {s.me && (
                  <span aria-hidden className="absolute -top-8 animate-bounce text-2xl">
                    🦌
                  </span>
                )}
                <span
                  className={`grid size-14 place-items-center rounded-full text-2xl ${
                    s.gift && s.me
                      ? "bg-gold shadow-[0_0_0_4px_#fff6e6,0_0_18px_6px_rgb(244_182_63/0.75)]"
                      : s.me
                        ? "bg-berry shadow-[0_0_0_4px_#fff6e6]"
                        : s.gift
                          ? "border-2 border-dashed border-gold bg-gold/15"
                          : "border-2 border-dashed border-berry/30 bg-white"
                  }`}
                >
                  {/* 앞쪽 목표는 🎯, 내 뒤에서 쫓아오는 등수는 🏃 */}
                  {s.gift ? "🎁" : s.me ? "🛷" : i < meAt ? "🏃" : "🎯"}
                </span>
                <span className={`text-center text-xs leading-tight sm:text-sm ${s.me ? "font-bold" : "text-cocoa/70"}`}>{s.title}</span>
                <span className={`font-display text-xl leading-none ${s.me ? "text-berry" : "text-cocoa/60"}`}>타 {s.tachat}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 규돌프의 한마디 (다음 목표) */}
      <p className={`rounded-2xl px-4 py-3 text-center font-display text-lg leading-snug text-balance sm:text-xl ${won ? "bg-gold/30 text-cocoa" : "bg-berry/10 text-berry"}`}>
        🦌 {message}
      </p>
    </section>
  );
}
