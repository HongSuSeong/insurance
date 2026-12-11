// 사이트 잠금: 원본 HTML을 비밀번호로 암호화해서 비밀번호 입력 화면이 붙은 페이지를 만든다.
// - 페이지는 무작위 키 하나로 암호화(AES-256-GCM)하고, 그 키를 비밀번호마다 따로 감싸 둠(PBKDF2-SHA256)
//   → 이번 달·지난달 비밀번호 둘 다로 열 수 있음
// 평소에는 GitHub Actions(tools/build-site.mjs)가 자동으로 만든다. 직접 만들 때:
//   SITE_PASSWORD=비밀번호[,비밀번호2] node tools/encrypt-site.mjs [출력파일]
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ITER = 300000;   // PBKDF2 반복 횟수 (휴대폰에서 1초 안쪽으로 열리는 수준)
const b64 = u => Buffer.from(u).toString('base64');
const rand = n => crypto.getRandomValues(new Uint8Array(n));
const root = new URL('..', import.meta.url);

export const readSource = () => readFileSync(new URL('src/index.html', root));
export const readTemplate = () => readFileSync(new URL('tools/lock-template.html', root), 'utf8');

export async function lockHtml(plain, passwords, template = readTemplate()) {
  passwords = [...new Set(passwords.map(p => String(p).trim()).filter(Boolean))];
  if (!passwords.length) throw new Error('비밀번호가 없습니다.');
  if (!template.includes('__PAYLOAD__')) throw new Error('tools/lock-template.html에 __PAYLOAD__ 자리가 없습니다.');
  const s = crypto.subtle;
  const pageKey = rand(32), iv = rand(12);
  const ct = new Uint8Array(await s.encrypt({ name: 'AES-GCM', iv }, await s.importKey('raw', pageKey, 'AES-GCM', false, ['encrypt']), plain));
  const keys = [];
  for (const pw of passwords) {
    const salt = rand(16), kiv = rand(12);
    const base = await s.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const kek = await s.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    keys.push({ salt: b64(salt), iv: b64(kiv), k: b64(new Uint8Array(await s.encrypt({ name: 'AES-GCM', iv: kiv }, kek, pageKey))) });
  }
  const payload = JSON.stringify({ v: 2, iter: ITER, keys, iv: b64(iv), ct: b64(ct) });
  return template.replace('__PAYLOAD__', () => payload);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pws = (process.env.SITE_PASSWORD || '').split(',');
  if (!pws.some(p => p.trim())) { console.error('SITE_PASSWORD 환경변수로 비밀번호를 넣어 주세요.'); process.exit(1); }
  const out = process.argv[2] ? new URL(process.argv[2], 'file://' + process.cwd() + '/') : new URL('index.html', root);
  const plain = readSource();
  const html = await lockHtml(plain, pws);
  writeFileSync(out, html);
  console.log(fileURLToPath(out) + ' 생성: ' + html.length.toLocaleString() + ' bytes (원본 ' + plain.length.toLocaleString() + ' bytes)');
}
