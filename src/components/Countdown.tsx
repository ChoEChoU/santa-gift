"use client";

import { useEffect, useState } from "react";

// 이벤트는 12월 12일 하루. 자정(한국 시간)까지 남은 시간을 1초마다 보여준다.
export const EVENT_END = new Date("2026-12-13T00:00:00+09:00");

const pad = (n: number) => String(n).padStart(2, "0");

export function Countdown() {
  // 서버와 브라우저 시계가 달라서, 첫 화면은 비워 두고 브라우저에서 채운다
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  if (now !== null && now >= EVENT_END.getTime()) {
    return <p className="font-display text-2xl">이벤트 끝! 선물 기다려~🎁</p>;
  }
  const left = now === null ? null : Math.floor((EVENT_END.getTime() - now) / 1000);
  return (
    <p className="font-display text-4xl tabular-nums sm:text-5xl">
      {left === null ? "--:--:--" : `${pad(Math.floor(left / 3600))}:${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}`}
    </p>
  );
}
