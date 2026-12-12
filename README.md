# 🎄선타와 규돌프의 선물🎁

5팀 크리스마스 독려 이벤트(12월 12일 하루) 현황판입니다.
각자 자기 이름으로 들어와(처음이면 구역을 골라 등록) 말·스·신·타를 할 때마다 올리면, 대시보드에 선물 썰매 경주, 팀 합계, 타찾 순위, 방금 올라온 소식, 시간대별·구역별·어린이별 현황이 바로 뜹니다.

| 화면 | 주소 |
|---|---|
| 입구 (포켓몬 사이트와 같은 비밀번호) | `/gate` |
| 대시보드 (20초마다 새로 불러옴) | `/` |
| 기록 올리기 | `/report` |
| 관리자 (명단 정리, 잘못 올린 기록 지우기) | `/admin` |

입구 비밀번호를 넣은 뒤 이름으로 로그인합니다(이름 로그인에는 비밀번호가 없습니다). 브라우저가 이름을 기억하고, 다른 사람이면 "다른 이름으로"로 바꿉니다.
입구 비밀번호를 바꾸려면 Vercel 환경 변수 `SITE_PASSWORD`를 넣습니다.
Next.js + Supabase + Vercel.

## 설정

### 1. Supabase

1. [supabase.com](https://supabase.com)에서 새 프로젝트를 만듭니다. Region은 Northeast Asia (Seoul).
2. **SQL Editor**에 [`supabase/schema.sql`](supabase/schema.sql)을 통째로 붙여넣고 **Run**.
3. **Authentication → Users → Add user**로 관리자 계정(이메일·비밀번호)을 만들고 **Auto Confirm User**를 켭니다.
4. **Authentication → Sign In / Providers**에서 **Allow new users to sign up**을 끕니다.
5. SQL Editor에서 관리자 이메일을 등록합니다.
   ```sql
   insert into public.admins (email) values ('관리자이메일@example.com');
   ```
6. **Project Settings → API Keys**에서 **Project URL**과 **Publishable key**를 복사해 둡니다.

### 2. 내 컴퓨터에서 돌려보기

```bash
cp .env.example .env.local   # 복사한 두 값을 채운다
pnpm install
pnpm dev
```

`.env.local` 없이 띄우면 체험 모드로 열립니다. 예시 명단과 기록이 들어 있고, 이 브라우저 안에만 저장됩니다.

### 3. Vercel

저장소를 Import하고 **Environment Variables**에 두 값을 넣은 뒤 Deploy 합니다.

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
