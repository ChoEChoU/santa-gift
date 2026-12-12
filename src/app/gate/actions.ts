"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { GATE_COOKIE, checkPassword, gateToken, safeNext } from "@/lib/gate";

// 사이트 비밀번호를 맞히면 이 브라우저에서는 다시 묻지 않는다.
export async function enterSite(_prev: string | null, form: FormData) {
  const password = String(form.get("password") ?? "").trim();
  if (!checkPassword(password)) return "비밀번호가 맞지 않아.";
  (await cookies()).set(GATE_COOKIE, gateToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 60,
  });
  redirect(safeNext(String(form.get("next") ?? "/")));
}
