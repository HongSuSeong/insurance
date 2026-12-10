// 사이트 잠금: src/index.html(원본)을 비밀번호로 암호화해서 index.html(배포용)을 만든다.
//   SITE_PASSWORD=비밀번호 node tools/encrypt-site.mjs
// 원본을 고친 뒤에는 꼭 다시 실행해서 index.html을 새로 만들어야 사이트에 반영된다.
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const pw = (process.env.SITE_PASSWORD || '').trim();
if (!pw) { console.error('SITE_PASSWORD 환경변수로 비밀번호를 넣어 주세요.'); process.exit(1); }

const root = new URL('..', import.meta.url);
const plain = readFileSync(new URL('src/index.html', root));
const template = readFileSync(new URL('tools/lock-template.html', root), 'utf8');

const ITER = 300000;   // PBKDF2 반복 횟수 (휴대폰에서 1초 안쪽으로 열리는 수준)
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' },
  base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));

const b64 = u => Buffer.from(u).toString('base64');
const payload = JSON.stringify({ v: 1, iter: ITER, salt: b64(salt), iv: b64(iv), ct: b64(ct) });
if (!template.includes('__PAYLOAD__')) { console.error('tools/lock-template.html에 __PAYLOAD__ 자리가 없습니다.'); process.exit(1); }
const out = template.replace('__PAYLOAD__', () => payload);
writeFileSync(new URL('index.html', root), out);
console.log('index.html 생성: ' + out.length.toLocaleString() + ' bytes (원본 ' + plain.length.toLocaleString() + ' bytes)');
