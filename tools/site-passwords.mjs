// 매달 바뀌는 사이트 비밀번호 (한국시간 기준)
// - 비밀번호는 비밀 값(SITE_SEED)과 연·월로 계산함. 저장소에는 비밀번호가 남지 않음
// - 매월 1일에 새 비밀번호로 바뀌고, 지난달 비밀번호도 GRACE_DAYS일까지 함께 열림
import { createHmac } from 'node:crypto';

export const GRACE_DAYS = 7;

// 한국시간 기준 연·월·일
export function kstDate(now = new Date()) {
  const k = new Date(now.getTime() + 9 * 3600 * 1000);
  return { year: k.getUTCFullYear(), month: k.getUTCMonth() + 1, day: k.getUTCDate() };
}

// 그 달의 6자리 비밀번호
export function monthPassword(seed, year, month) {
  const h = createHmac('sha256', seed).update(`site-password:${year}-${String(month).padStart(2, '0')}`).digest();
  return String(h.readUInt32BE(0) % 1000000).padStart(6, '0');
}

// 지금 열 수 있는 비밀번호들. current는 이번 달 비밀번호
export function validPasswords(seed, now = new Date()) {
  if (!seed) throw new Error('SITE_SEED(비밀 값)가 없습니다.');
  const { year, month, day } = kstDate(now);
  const current = monthPassword(seed, year, month);
  const list = [current];
  if (day <= GRACE_DAYS) {
    const prev = month === 1 ? monthPassword(seed, year - 1, 12) : monthPassword(seed, year, month - 1);
    if (prev !== current) list.push(prev);
  }
  return { current, list, year, month, day };
}
