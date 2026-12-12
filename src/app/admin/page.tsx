import type { Metadata } from "next";
import { AdminView } from "./AdminView";

export const metadata: Metadata = { title: "관리자 · 선타와 규돌프의 선물" };

export default function AdminPage() {
  return <AdminView />;
}
