// GitHub Actions에서 실행: 이번 달 비밀번호로 잠근 사이트를 출력 폴더에 만든다.
//   SITE_SEED=… node tools/build-site.mjs _site
// - PW_FILE: 메일 단계가 쓸 이번 달 비밀번호를 적어 둘 파일 (사이트 폴더 밖, 로그에는 찍지 않음)
// - SITE_NOW: 테스트용 기준 시각 (예: 2027-01-03T00:00:00Z)
import { appendFileSync, cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lockHtml, readSource } from './encrypt-site.mjs';
import { validPasswords, GRACE_DAYS } from './site-passwords.mjs';

const out = resolve(process.argv[2] || '_site');
const now = process.env.SITE_NOW ? new Date(process.env.SITE_NOW) : new Date();
let pw;
try { pw = validPasswords(process.env.SITE_SEED, now); }
catch (e) { console.error(e.message + ' GitHub 저장소 Settings → Secrets and variables → Actions 에 등록해 주세요.'); process.exit(1); }
// GitHub Actions 로그에 혹시 찍혀도 가려지게
if (process.env.GITHUB_ACTIONS) for (const p of pw.list) console.log('::add-mask::' + p);

mkdirSync(out, { recursive: true });
cpSync(fileURLToPath(new URL('../lib', import.meta.url)), resolve(out, 'lib'), { recursive: true });
writeFileSync(resolve(out, '.nojekyll'), '');
writeFileSync(resolve(out, 'index.html'), await lockHtml(readSource(), pw.list));

if (process.env.PW_FILE) writeFileSync(process.env.PW_FILE, JSON.stringify(
  { password: pw.current, year: pw.year, month: pw.month, day: pw.day, graceDays: GRACE_DAYS }));
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `first_day=${pw.day === 1}\n`);
console.log(`사이트 생성: ${pw.year}년 ${pw.month}월 ${pw.day}일 기준, 열 수 있는 비밀번호 ${pw.list.length}개` +
  (pw.list.length > 1 ? ` (지난달 비밀번호는 ${GRACE_DAYS}일까지)` : ''));
