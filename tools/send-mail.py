# GitHub Actions에서 실행: 이번 달 사이트 비밀번호를 받는 사람마다 메일로 보낸다 (Gmail).
# 환경변수
#   PW_FILE            tools/build-site.mjs가 남긴 이번 달 비밀번호 파일
#   SITE_URL           사이트 주소 (예: https://hongsuseong.github.io/insurance/)
#   MAIL_USERNAME      보내는 Gmail 주소
#   MAIL_APP_PASSWORD  그 Gmail의 앱 비밀번호 (16자리)
#   MAIL_TO            받는 사람. 한 줄에 한 명씩 "이름 <메일주소>" (쉼표로 구분해도 됨)
#   MAIL_DRY_RUN       테스트용: 보내지 않고 이 폴더에 .eml 파일로 저장
import json, os, smtplib, ssl, sys, urllib.parse
from email.message import EmailMessage
from email.utils import formataddr, getaddresses
from html import escape


def recipients(raw):
    out = []
    for name, addr in getaddresses([raw.replace('\n', ',').replace(';', ',')]):
        name, addr = name.strip(), addr.strip()
        if '@' in addr:
            out.append((name, addr))
    return out


def build(name, addr, sender, info, site):
    pw, y, m, day, grace = info['password'], info['year'], info['month'], info['day'], info['graceDays']
    link = site + ('?' + urllib.parse.urlencode({'담당': name}) if name else '') + '#' + pw
    who = f'{name}님, ' if name else ''
    grace_line = f'지난달 비밀번호도 {m}월 {grace}일까지는 열립니다.' if day <= grace else ''
    text = '\n'.join([
        f'{who}{y}년 {m}월 자동차 보험 설계요청서 사이트 비밀번호입니다.',
        '',
        f'■ 비밀번호: {pw}',
        f'■ 사용 기간: {m}월 한 달 (다음 달 1일에 새 비밀번호를 보내 드립니다)',
        *([grace_line] if grace_line else []),
        '',
        '■ 고객에게 보낼 링크 (누르면 비밀번호 없이 바로 열림' + (f', 담당자명 {name} 자동 입력' if name else '') + ')',
        link,
        '',
        '※ 매월 1일 자동으로 보내는 메일입니다. 비밀번호와 링크는 고객 외에는 전달하지 마세요.',
    ])
    html = f'''<div style="font-family:sans-serif;font-size:15px;line-height:1.6;color:#1d2433">
<p>{escape(who)}{y}년 {m}월 자동차 보험 설계요청서 사이트 비밀번호입니다.</p>
<p style="font-size:26px;font-weight:700;letter-spacing:4px;margin:12px 0">{pw}</p>
<p>사용 기간: {m}월 한 달 (다음 달 1일에 새 비밀번호를 보내 드립니다)<br>{escape(grace_line)}</p>
<p><b>고객에게 보낼 링크</b> (누르면 비밀번호 없이 바로 열림{escape(f", 담당자명 {name} 자동 입력" if name else "")})<br>
<a href="{escape(link)}" style="word-break:break-all">{escape(urllib.parse.unquote(link))}</a></p>
<p style="color:#6b7385;font-size:13px">※ 매월 1일 자동으로 보내는 메일입니다. 비밀번호와 링크는 고객 외에는 전달하지 마세요.</p>
</div>'''
    msg = EmailMessage()
    msg['Subject'] = f'[자동차 보험 설계요청서] {y}년 {m}월 비밀번호'
    msg['From'] = formataddr(('설계요청서 알림', sender))
    msg['To'] = formataddr((name, addr))
    msg.set_content(text)
    msg.add_alternative(html, subtype='html')
    return msg


def main():
    env = os.environ
    with open(env['PW_FILE'], encoding='utf-8') as f:
        info = json.load(f)
    site = env.get('SITE_URL') or 'https://hongsuseong.github.io/insurance/'
    if not site.endswith('/'):
        site += '/'
    sender = env.get('MAIL_USERNAME', '').strip()
    to = recipients(env.get('MAIL_TO', ''))
    missing = [k for k, v in (('MAIL_USERNAME', sender), ('MAIL_TO', to),
                              ('MAIL_APP_PASSWORD', env.get('MAIL_APP_PASSWORD') or env.get('MAIL_DRY_RUN'))) if not v]
    if missing:
        sys.exit('메일 설정이 없습니다: ' + ', '.join(missing) + ' → 저장소 Settings → Secrets and variables → Actions 에 등록해 주세요.')
    msgs = [build(n, a, sender, info, site) for n, a in to]

    if env.get('MAIL_DRY_RUN'):
        os.makedirs(env['MAIL_DRY_RUN'], exist_ok=True)
        for i, msg in enumerate(msgs):
            with open(os.path.join(env['MAIL_DRY_RUN'], f'{i + 1}.eml'), 'wb') as f:
                f.write(bytes(msg))
        print(f'테스트: 메일 {len(msgs)}통을 파일로 저장')
        return

    app_pw = env['MAIL_APP_PASSWORD'].replace(' ', '')
    failed = 0
    with smtplib.SMTP_SSL('smtp.gmail.com', 465, context=ssl.create_default_context(), timeout=30) as s:
        try:
            s.login(sender, app_pw)
        except smtplib.SMTPAuthenticationError:
            sys.exit('Gmail 로그인 실패: MAIL_USERNAME과 MAIL_APP_PASSWORD(앱 비밀번호)를 확인해 주세요.')
        for i, msg in enumerate(msgs):
            try:
                s.send_message(msg)
            except smtplib.SMTPException as e:
                failed += 1
                print(f'{i + 1}번째 받는 사람에게 보내기 실패: {type(e).__name__}')
    print(f'메일 {len(msgs) - failed}/{len(msgs)}통 보냄')
    if failed:
        sys.exit(1)


if __name__ == '__main__':
    main()
