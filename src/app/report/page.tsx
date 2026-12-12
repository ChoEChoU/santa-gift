import type { Metadata } from "next";
import { ReportView } from "./ReportView";

export const metadata: Metadata = { title: "기록 올리기 · 선타와 규돌프의 선물" };

export default function ReportPage() {
  return <ReportView />;
}
