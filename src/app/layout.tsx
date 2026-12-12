import type { Metadata, Viewport } from "next";
import { Jua, Noto_Sans_KR } from "next/font/google";
import poster from "@/assets/poster.jpg";
import { Snow } from "@/components/Snow";
import "./globals.css";

const jua = Jua({ variable: "--font-jua", weight: "400", preload: false });
const notoSansKr = Noto_Sans_KR({ variable: "--font-noto-kr", preload: false });

export const metadata: Metadata = {
  title: "선타와 규돌프의 선물",
  description: "5팀 어린이들~! 선타와 규돌프가 크리스마스 선물을 준비했어!",
  // 카톡으로 주소를 보내면 포스터가 미리보기로 뜬다
  openGraph: { title: "🎄선타와 규돌프의 선물🎁", images: [{ url: poster.src, width: poster.width, height: poster.height }] },
};

export const viewport: Viewport = { themeColor: "#163a2a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${jua.variable} ${notoSansKr.variable} h-full antialiased`}>
      <body className="min-h-full">
        <div aria-hidden className="lights sticky top-0 z-30" />
        <Snow />
        {children}
      </body>
    </html>
  );
}
