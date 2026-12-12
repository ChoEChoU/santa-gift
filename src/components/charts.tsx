"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

// 그래프 색: 타찾만 빨강으로 강조하고 나머지는 차분한 갈색 (그래프마다 한 색, 제목으로 구별)
export const CHART_COLORS = { accent: "#c62828", muted: "#8b6f58" };
const GRID = "#eadbc3"; // 크림 바탕에서 한 단계 진한 선
const INK_MUTED = "rgb(74 44 26 / 0.55)";

// 화면에 실제로 그려지는 폭을 재서 그 크기 그대로 그린다 (글자가 줄거나 늘지 않게)
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

// 0부터 시작하는 깔끔한 최댓값 (1, 2, 5, 10, 20, 50 …)
function niceMax(value: number) {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 5, 10].find((m) => m * step >= value) ?? 10) * step;
}

type Point = { label: string; value: number };

// 누적 꺾은선 (선 2px + 옅은 면). 올리면 세로선이 가장 가까운 시각에 붙고 그때까지의 숫자가 뜬다.
export function CumulativeChart({ title, points, color }: { title: string; points: Point[]; color: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 132;
  const pad = { top: 14, right: 14, bottom: 22, left: 30 };
  const max = niceMax(Math.max(...points.map((p) => p.value), 0));
  const plotW = Math.max(width - pad.left - pad.right, 1);
  const plotH = height - pad.top - pad.bottom;
  const x = (i: number) => pad.left + (points.length === 1 ? plotW : (i / (points.length - 1)) * plotW);
  const y = (v: number) => pad.top + plotH - (v / max) * plotH;
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join(" ");
  const area = `${line} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const last = points.length - 1;
  // x축 글자는 많아야 4개 (처음·끝 포함, 겹치지 않게 고르게)
  const tickEvery = Math.max(1, Math.ceil(last / 3));
  const xTicks = points.map((_, i) => i).filter((i) => i === last || (i % tickEvery === 0 && last - i >= tickEvery / 2));
  const shown = hover ?? last;

  function onMove(e: PointerEvent<SVGRectElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - box.left) / box.width;
    setHover(Math.max(0, Math.min(last, Math.round(ratio * last))));
  }
  function onKey(e: KeyboardEvent<SVGSVGElement>) {
    if (e.key === "ArrowLeft") setHover((h) => Math.max(0, (h ?? last) - 1));
    if (e.key === "ArrowRight") setHover((h) => Math.min(last, (h ?? last) + 1));
  }

  return (
    <figure className="felt flex flex-col px-4 pt-4 pb-3">
      <figcaption className="flex items-baseline justify-between gap-2 px-1">
        <span className="font-display text-lg">{title}</span>
        <span className="text-xs text-cocoa/60">
          {points[shown]?.label}까지 <b className="font-display text-xl text-cocoa">{points[shown]?.value ?? 0}</b>
        </span>
      </figcaption>
      <div ref={ref} className="relative mt-1 h-[132px] w-full">
        {width > 0 && (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={`${title} 시간대별 누적, 지금까지 ${points[last]?.value ?? 0}`}
            tabIndex={0}
            onKeyDown={onKey}
            onBlur={() => setHover(null)}
            className="overflow-visible outline-none"
          >
            {[0, max / 2, max].map((v) => (
              <g key={v}>
                <line x1={pad.left} x2={pad.left + plotW} y1={y(v)} y2={y(v)} stroke={GRID} strokeWidth={1} />
                {v !== max / 2 && (
                  <text x={pad.left - 6} y={y(v)} dy="0.32em" textAnchor="end" fontSize={10} fill={INK_MUTED} className="tabular-nums">
                    {v}
                  </text>
                )}
              </g>
            ))}
            {xTicks.map((i) => (
              <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"} fontSize={10} fill={INK_MUTED}>
                {points[i].label}
              </text>
            ))}
            <path d={area} fill={color} fillOpacity={0.1} />
            <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={y(0)} stroke={INK_MUTED} strokeWidth={1} />}
            <circle cx={x(shown)} cy={y(points[shown].value)} r={4.5} fill={color} stroke="#fff6e6" strokeWidth={2} />
            <rect
              x={pad.left}
              y={0}
              width={plotW}
              height={height}
              fill="transparent"
              onPointerMove={onMove}
              onPointerDown={onMove}
              onPointerLeave={() => setHover(null)}
            />
          </svg>
        )}
      </div>
    </figure>
  );
}

// 가로 막대 (두께 14px, 끝만 4px 둥글게, 값은 막대 끝에). 막대에 올리면 이름과 값이 뜬다.
export function BarChart({ title, rows, color }: { title: string; rows: Point[]; color: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <figure className="felt flex flex-col gap-2 px-4 py-4">
      <figcaption className="px-1 font-display text-lg">{title}</figcaption>
      <ul className="flex flex-col gap-2">
        {rows.map((r) => (
          <li key={r.label} className="group flex items-center gap-2" title={`${r.label} ${title} ${r.value}`}>
            <span className="w-10 shrink-0 text-xs text-cocoa/70">{r.label}</span>
            <span className="flex flex-1 items-center gap-1.5">
              {r.value > 0 && (
                <span
                  className="h-3.5 rounded-r-[4px] transition-opacity group-hover:opacity-80"
                  style={{ width: `${(r.value / max) * 85}%`, background: color }}
                />
              )}
              <span className="font-display text-base tabular-nums">{r.value}</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
