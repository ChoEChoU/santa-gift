// 사이트 입구 비밀번호. 서버(proxy, 서버 액션)에서만 쓴다.
// 포켓몬 사이트(가랏! 5팀몬)와 같은 비밀번호로 열린다. 비밀번호 자체는 코드에 두지 않고 SHA-256만 둔다.
// Vercel에 SITE_PASSWORD 환경 변수를 넣으면 그 값으로 바뀐다 (포켓몬 사이트에 넣어 두었다면 같은 값을 넣는다).
import { createHash, timingSafeEqual } from "node:crypto";

export const GATE_COOKIE = "santa_gate";

const PASSWORD_HASH = "47393a4ddb0f3feb0900002a7044a0f17914a3f3b49011f01d5389f6773855da";

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
const expected = () =>
  process.env.SITE_PASSWORD ? sha256(`training-pokemon:${process.env.SITE_PASSWORD}`) : PASSWORD_HASH;

export function checkPassword(input: string) {
  const a = Buffer.from(sha256(`training-pokemon:${input}`));
  const b = Buffer.from(expected());
  return a.length === b.length && timingSafeEqual(a, b);
}

// 비밀번호를 맞힌 브라우저에 남기는 표. 비밀번호가 바뀌면 표도 바뀌어 다시 넣어야 한다.
export const gateToken = () => sha256(`santa-gate:${expected()}`);

// 들어온 뒤 돌아갈 곳 ("/report" 같은 이 사이트 안의 주소만)
export function safeNext(next: string) {
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/gate") ? next : "/";
}
