import { NextResponse, type NextRequest } from "next/server";
import { GATE_COOKIE, gateToken } from "@/lib/gate";

// 사이트 비밀번호를 넣은 브라우저만 들어온다. 처음이면 비밀번호 화면(/gate)으로 보낸다.
export function proxy(request: NextRequest) {
  if (request.cookies.get(GATE_COOKIE)?.value === gateToken()) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  const url = request.nextUrl.clone();
  url.pathname = "/gate";
  url.search = pathname === "/" && !search ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // 비밀번호 화면과 그림·스크립트 파일은 그대로 연다 (카톡 미리보기 포스터 포함)
  matcher: ["/((?!gate|_next/static|_next/image|favicon\\.ico|icon\\.png|apple-icon\\.png).*)"],
};
