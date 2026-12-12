"use client";

import Image from "next/image";
import Link from "next/link";
import poster from "@/assets/poster.jpg";
import { Countdown } from "@/components/Countdown";
import { NameLogin } from "@/components/NameLogin";
import { BarChart, CHART_COLORS, CumulativeChart } from "@/components/charts";
import { ACTIVITIES, GYMS, ago, countsText, getBackend, tachatRanking, totalOf, useBoard, useMe, type Kid } from "@/lib/kids";
import { hourlyTimeline } from "@/lib/timeline";

// 선타와 규돌프가 준비한 선물 세 가지 (문구는 공지 그대로)
const GIFTS = [
  { lead: "산타는 자고있을 때 다녀가는 거 알지?", title: "타찾 순위대로 깜짝 선물 지급!" },
  { lead: "찾기를 하는 새나라의 어린이들을 위한", title: "거점 보더콜리 운영" },
  { lead: "규돌프는 착한 어린이의 집에 방문할거야~", title: "멘트갈이 영상 및 타임테이블 지키기" },
];

// 1~3등은 금·은·동 장식
const MEDALS = ["bg-gold text-cocoa", "bg-[#d9dde3] text-cocoa", "bg-[#d08a4e] text-cream"];

const clock = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", second: "2-digit" });

// 전체 현황은 타 → 신 → 스 → 말 순으로 많이 한 사람부터
const byEffort = (a: Kid, b: Kid) =>
  b.tachat - a.tachat || b.sinchat - a.sinchat || b.stops - a.stops || b.talks - a.talks || a.name.localeCompare(b.name, "ko");

export function Dashboard() {
  const [meId, setMe] = useMe();
  const { board, failed, loadedAt, refresh } = useBoard();
  const kids = board?.kids ?? null;
  const list = kids ?? [];
  const ranking = tachatRanking(list);
  const gyms = GYMS.filter((g) => list.some((k) => k.gym === g));
  const timeline = board ? hourlyTimeline(board.reports) : [];
  const me = kids?.find((k) => k.id === meId);
  const myRank = ranking.find((r) => r.kid.id === meId)?.rank;

  // 처음엔 자기 이름으로 로그인한다. 관리자가 명단에서 뺀 이름이어도 다시 이름부터.
  if (meId === undefined) return null;
  if (meId === null || (kids && !me)) {
    return (
      <NameLogin
        onDone={async (id) => {
          await refresh();
          setMe(id);
        }}
      />
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-4 pb-32 sm:gap-8 sm:px-6">
      {me && (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-full bg-cream/95 px-5 py-2.5 shadow-lg">
          <span className="font-display text-lg sm:text-xl">
            🎅 {me.name} 어린이 반가워!
            {myRank && <span className="ml-2 text-berry">타찾 {myRank}등</span>}
          </span>
          <button onClick={() => setMe(null)} className="text-xs text-cocoa/60 underline">
            다른 이름으로
          </button>
        </div>
      )}
      {/* 포스터와 공지 */}
      <section className="grid items-center gap-5 md:grid-cols-[minmax(0,340px)_1fr] md:gap-8">
        <Image
          src={poster}
          alt="선타와 규돌프의 선물 포스터"
          priority
          placeholder="blur"
          sizes="(max-width: 768px) 62vw, 340px"
          className="mx-auto w-[min(62vw,340px)] rotate-[-1.5deg] rounded-[2rem] border-[6px] border-cream shadow-2xl"
        />
        <div className="flex flex-col gap-4">
          <div className="felt felt-red px-6 py-6 sm:px-8 sm:py-7">
            <h1 className="font-display text-3xl leading-tight sm:text-4xl">🎄선타와 규돌프의 선물🎁</h1>
            <p className="mt-3 text-lg leading-relaxed font-medium sm:text-xl">
              5팀 어린이들~!👋
              <br />
              선타(지역장님)와 규돌프(팀장님)가
              <br />
              크리스마스 선물을 준비했어!
            </p>
            <p aria-hidden className="mt-3 overflow-hidden text-lg tracking-[0.2em] whitespace-nowrap">
              💡💡💡💡💡💡💡💡💡💡💡
            </p>
          </div>
          <div className="felt felt-green flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-6 py-5 sm:px-8">
            <div>
              <p className="font-display text-xl">12월 12일 토요일, 오늘 하루!</p>
              <p className="text-sm opacity-85">오늘이 끝나기까지</p>
            </div>
            <Countdown />
          </div>
        </div>
      </section>

      {/* 오늘 5팀 합계 */}
      <section aria-labelledby="totals" className="flex flex-col gap-3">
        <SectionTitle id="totals">오늘 5팀이 모은 선물 꾸러미</SectionTitle>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {ACTIVITIES.map((a) => (
            <div
              key={a.key}
              className={`felt flex flex-col items-center px-3 py-5 ${a.key === "tachat" ? "felt-red" : ""}`}
            >
              <span className="font-display text-xl">{a.full}</span>
              <span className="font-display text-5xl tabular-nums sm:text-6xl">
                {kids ? totalOf(list, a.key).toLocaleString() : "·"}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 시간대별 누적 (항목마다 한 그래프, 각자 눈금) */}
      {timeline.length > 0 && (
        <section aria-labelledby="timeline" className="flex flex-col gap-3">
          <SectionTitle id="timeline">시간대별로 쌓인 선물</SectionTitle>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {ACTIVITIES.map((a) => (
              <CumulativeChart
                key={a.key}
                title={a.full}
                color={a.key === "tachat" ? CHART_COLORS.accent : CHART_COLORS.muted}
                points={timeline.map((p) => ({ label: p.label, value: p.total[a.key] }))}
              />
            ))}
          </div>
          <details className="felt px-4 py-3 text-sm">
            <summary className="cursor-pointer font-bold text-cocoa/70">표로 보기</summary>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-center tabular-nums">
                <thead className="text-xs text-cocoa/60">
                  <tr>
                    <th className="py-1 text-left font-medium">시간</th>
                    {ACTIVITIES.map((a) => (
                      <th key={a.key} className="py-1 font-medium">
                        {a.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {timeline.slice(1).map((p) => (
                    <tr key={p.range} className="border-t border-dashed border-berry/15">
                      <td className="py-1 text-left">{p.range}</td>
                      {ACTIVITIES.map((a) => (
                        <td key={a.key} className={`py-1 ${p.added[a.key] ? "" : "opacity-30"}`}>
                          +{p.added[a.key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>
      )}

      <div className="grid gap-6 sm:gap-8 lg:grid-cols-[1.1fr_1fr]">
        {/* 타찾 순위 */}
        <section id="ranking" aria-labelledby="ranking-title" className="flex flex-col gap-3">
          <SectionTitle id="ranking-title">타찾 순위</SectionTitle>
          <div className="felt px-4 py-5 sm:px-6">
            <p className="mb-3 text-center font-display text-lg text-berry">산타는 자고있을 때 다녀가는 거 알지?</p>
            {!kids ? (
              <Empty>{failed ? "현황을 불러오지 못했어. 잠시 뒤에 다시 불러올게." : "불러오는 중…"}</Empty>
            ) : ranking.length === 0 ? (
              <Empty>아직 타찾 소식이 없어. 첫 번째 주인공은 누구?</Empty>
            ) : (
              <ol className="flex flex-col gap-2">
                {ranking.map(({ kid, rank }) => (
                  <li
                    key={kid.id}
                    className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${kid.id === meId ? "bg-gold/35 ring-2 ring-gold" : "bg-white/80"}`}
                  >
                    <span
                      className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-xl ${MEDALS[rank - 1] ?? "border-2 border-berry/30 text-berry"}`}
                    >
                      {rank}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg font-bold">
                        {kid.name}
                        {kid.id === meId && <span className="ml-1 text-sm text-berry">(나)</span>}
                      </span>
                      {kid.gym && <span className="text-xs text-cocoa/60">{kid.gym}구역</span>}
                    </span>
                    <span className="font-display text-3xl text-berry tabular-nums">
                      {kid.tachat}
                      <span className="ml-0.5 text-base">타</span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>

        <div className="flex flex-col gap-6 sm:gap-8">
          {/* 방금 올라온 기록 */}
          <section aria-labelledby="news" className="flex flex-col gap-3">
            <SectionTitle id="news">방금 도착한 선물 소식</SectionTitle>
            <div className="felt px-4 py-4 sm:px-6">
              {!board ? (
                <Empty>{failed ? "소식을 불러오지 못했어." : "불러오는 중…"}</Empty>
              ) : board.reports.length === 0 ? (
                <Empty>아직 올라온 기록이 없어. 첫 소식의 주인공이 되어줘!</Empty>
              ) : (
                <ul className="flex max-h-80 flex-col gap-1.5 overflow-y-auto">
                  {board.reports.slice(0, 10).map((r) => (
                    <li key={r.id} className="flex items-baseline gap-2 rounded-xl bg-white/70 px-3 py-2">
                      <span className="font-bold">{r.name}</span>
                      <span className={`flex-1 ${r.tachat > 0 ? "font-bold text-berry" : "text-cocoa/80"}`}>
                        {countsText(r)}
                        {r.tachat > 0 && " 🎉"}
                      </span>
                      <span className="shrink-0 text-xs text-cocoa/50">{ago(r.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* 선물 안내 */}
          <section aria-labelledby="gifts" className="flex flex-col gap-3">
            <SectionTitle id="gifts">선타와 규돌프의 선물</SectionTitle>
            <ol className="flex flex-col gap-3">
              {GIFTS.map((g, i) => (
                <li key={g.title} className="felt flex items-center gap-4 px-5 py-5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-berry font-display text-2xl text-cream shadow-[0_3px_0_#7a1414]">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-sm text-cocoa/70 sm:text-base">{g.lead}</span>
                    <span className="block font-display text-xl text-berry sm:text-2xl">{g.title}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      {/* 구역별 막대 (항목마다 한 그래프) */}
      {gyms.length > 0 && (
        <section aria-labelledby="gyms" className="flex flex-col gap-3">
          <SectionTitle id="gyms">구역별 현황</SectionTitle>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {ACTIVITIES.map((a) => (
              <BarChart
                key={a.key}
                title={a.full}
                color={a.key === "tachat" ? CHART_COLORS.accent : CHART_COLORS.muted}
                rows={GYMS.map((g) => ({ label: `${g}구역`, value: totalOf(list.filter((k) => k.gym === g), a.key) }))}
              />
            ))}
          </div>
        </section>
      )}

      {/* 사람별 현황 */}
      <section aria-labelledby="everyone" className="flex flex-col gap-3">
        <SectionTitle id="everyone">어린이별 현황</SectionTitle>
        <div className="felt overflow-hidden px-1 py-3 sm:px-4">
          {list.length === 0 ? (
            <Empty>{kids ? "아직 명단이 없어." : "불러오는 중…"}</Empty>
          ) : (
            <div className="max-h-[70vh] overflow-auto">
              <table className="w-full border-separate border-spacing-y-1 text-center">
                <thead className="sticky top-0 bg-cream">
                  <tr className="text-sm text-cocoa/60">
                    <th className="py-2 pl-3 text-left font-medium">이름</th>
                    {ACTIVITIES.map((a) => (
                      <th key={a.key} className="py-2 font-medium">
                        {a.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...list].sort(byEffort).map((k) => (
                    <tr key={k.id} className={k.id === meId ? "bg-gold/35" : "bg-white/70"}>
                      <td className="rounded-l-xl py-2 pl-3 text-left">
                        <span className="font-bold">{k.name}</span>
                        {k.gym && <span className="ml-1.5 text-xs whitespace-nowrap text-cocoa/50">{k.gym}구역</span>}
                      </td>
                      {ACTIVITIES.map((a, i) => (
                        <td
                          key={a.key}
                          className={`w-11 py-2 font-display text-xl tabular-nums sm:w-24 ${i === ACTIVITIES.length - 1 ? "rounded-r-xl text-berry" : ""} ${k[a.key] === 0 ? "opacity-30" : ""}`}
                        >
                          {k[a.key]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-cream/70">
        <span>
          {loadedAt ? `${clock.format(loadedAt)} 기준` : "불러오는 중"} · 20초마다 새로 불러와
        </span>
        <Link href="/admin" className="underline">
          관리자
        </Link>
      </footer>

      {/* 어디서든 바로 기록 올리러 가는 버튼 */}
      <Link
        href="/report"
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2 rounded-full border-4 border-cream bg-berry px-7 py-3.5 font-display text-xl whitespace-nowrap text-cream shadow-[0_6px_0_#7a1414,0_12px_24px_rgb(0_0_0/0.35)] active:translate-y-0.5"
      >
        🎁 내 기록 올리기
      </Link>

      {getBackend().demo && (
        <p className="pointer-events-none fixed top-10 right-3 z-40 rounded-full bg-gold px-3 py-1 text-xs font-bold text-cocoa shadow">
          체험 모드 · 예시 기록, 이 브라우저에만 저장
        </p>
      )}
    </main>
  );
}

function SectionTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="font-display text-2xl text-cream drop-shadow-[0_2px_0_rgb(0_0_0/0.35)] sm:text-3xl">
      {children}
    </h2>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-cocoa/60">{children}</p>;
}
