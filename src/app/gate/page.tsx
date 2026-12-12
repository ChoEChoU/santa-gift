import type { Metadata } from "next";
import { Suspense } from "react";
import { GateView } from "./GateView";

type Props = PageProps<"/gate">;

export const metadata: Metadata = { title: "입장 · 선타와 규돌프의 선물" };

// 사이트에 처음 들어오면 보는 비밀번호 화면. 맞히면 원래 가려던 곳(next)으로 보낸다.
export default function GatePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<GateView next="/" />}>
      <WithNext searchParams={searchParams} />
    </Suspense>
  );
}

async function WithNext({ searchParams }: Pick<Props, "searchParams">) {
  const { next } = await searchParams;
  return <GateView next={typeof next === "string" ? next : "/"} />;
}
