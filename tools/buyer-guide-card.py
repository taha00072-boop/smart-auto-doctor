import pathlib

TPL = """<!doctype html>
<html lang="{lang}" dir="{dir}">
<head><meta charset="utf-8">
<style>
@font-face{{font-family:"Cairo SAD";src:url("file:///downloads/final/smart-auto-doctor/fonts/cairo-ar.woff2") format("woff2");font-weight:200 900}}
@font-face{{font-family:"Cairo SAD";src:url("file:///downloads/final/smart-auto-doctor/fonts/cairo-lat.woff2") format("woff2");font-weight:200 900}}
*{{box-sizing:border-box;margin:0;padding:0}}
html,body{{width:1080px;height:1350px}}
body{{background:#0e1015;font-family:"Cairo SAD",system-ui,sans-serif;color:#eef0f4;display:flex;align-items:center;justify-content:center}}
.card{{position:relative;width:968px;height:1238px;border-radius:34px;padding:62px 60px 40px;display:flex;flex-direction:column;
  background:
    radial-gradient(1200px 620px at 85% -12%, rgba(240,210,122,.11), transparent 62%),
    radial-gradient(900px 520px at -12% 112%, rgba(212,175,55,.08), transparent 62%),
    linear-gradient(180deg,#171a21,#12151b);
  border:1px solid #2b303b;box-shadow:0 0 0 1px rgba(212,175,55,.10), 0 30px 80px rgba(0,0,0,.55);overflow:hidden}}
.card:before{{content:"";position:absolute;inset:18px;border:1px solid rgba(216,180,90,.22);border-radius:24px;pointer-events:none}}
.top{{display:flex;align-items:center;gap:20px}}
.mark{{width:66px;height:66px;border-radius:18px;border:1px solid rgba(216,180,90,.45);display:flex;align-items:center;justify-content:center;
  background:linear-gradient(180deg,rgba(240,210,122,.16),rgba(212,175,55,.06))}}
.mark svg{{width:40px;height:40px}}
.brand{{font-weight:800;letter-spacing:.15em;font-size:21px;color:#f0d27a;text-transform:uppercase}}
.kicker{{font-size:18px;color:#9aa3b2;margin-top:3px}}
h1{{font-size:{h1size}px;line-height:1.2;font-weight:800;margin:46px 0 12px;color:#f7f2e6}}
.rule{{width:110px;height:5px;border-radius:5px;background:linear-gradient(90deg,#f0d27a,#c9a227);margin:0 0 8px}}
.list{{flex:1;display:flex;flex-direction:column;justify-content:center;gap:26px;padding:34px 0 10px}}
.row{{display:flex;align-items:center;gap:26px;padding:34px 32px;border-radius:22px;background:linear-gradient(180deg,#1e222b,#191d25);border:1px solid #2b303b}}
.num{{flex:0 0 66px;height:66px;border-radius:19px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:28px;
  color:#1b1500;background:linear-gradient(180deg,#f0d27a,#d4af37);box-shadow:0 6px 18px rgba(212,175,55,.25)}}
.name{{font-size:35px;font-weight:700;color:#f2f4f8;direction:ltr;text-align:left}}
.ble{{margin-{blepos}:auto;font-size:17px;font-weight:700;letter-spacing:.05em;color:#f0d27a;border:1px solid rgba(216,180,90,.35);border-radius:999px;padding:8px 18px;background:rgba(212,175,55,.08);white-space:nowrap}}
.foot{{margin-top:auto;direction:{fdir};display:flex;align-items:center;justify-content:center;gap:18px;padding:26px 10px 6px;
  border-top:1px solid rgba(216,180,90,.18);color:#b6ab97;font-size:{footsize}px;letter-spacing:.04em}}
.foot b{{color:#f0d27a;font-weight:700}}
.dot{{width:6px;height:6px;border-radius:50%;background:#d4af37;opacity:.7}}
</style></head>
<body>
<div class="card">
  <div class="top">
    <div class="mark"><svg viewBox="0 0 24 24" fill="none" stroke="#f0d27a" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13l2-5a2 2 0 0 1 1.9-1.3h10.2A2 2 0 0 1 19 8l2 5"/><path d="M3 13h18v4a1 1 0 0 1-1 1h-2"/><path d="M6 18H4a1 1 0 0 1-1-1v-4"/><circle cx="7.5" cy="17.5" r="1.6"/><circle cx="16.5" cy="17.5" r="1.6"/></svg></div>
    <div><div class="brand">Smart Auto Doctor</div><div class="kicker">{kicker}</div></div>
  </div>
  <h1>{title}</h1>
  <div class="rule"></div>
  <div class="list">
{rows}
  </div>
  <div class="foot"><b>{footL}</b><span class="dot"></span><span>{footR}</span></div>
</div>
</body></html>
"""

def row(n, name, chip):
    ch = ('<div class="ble">%s</div>' % chip) if chip else ''
    return ('    <div class="row"><div class="num">%s</div>'
            '<div class="name">%s</div>%s</div>' % (n, name, ch))

ar = TPL.format(
    lang='ar', dir='rtl', kicker='دليل التوافق',
    title='دليل شراء وصلة<br><bdi dir="ltr">OBD-II BLE</bdi>', h1size=66, blepos='inline-start',
    fdir='rtl', footsize=25,
    rows='\n'.join([
        row('١', 'Vgate iCar Pro BLE 4.0', 'BLE 4.0'),
        row('٢', 'OBDLink CX BLE', 'BLE'),
        row('٣', 'ELM327 V1.5 PIC18F25K80', 'كلون'),
        row('٤', 'ArCoon ARC-103', ''),
    ]),
    footL='<bdi dir="ltr">OBD-II BLE 4.0+</bdi>', footR='فيشة ١٦ طرف')

en = TPL.format(
    lang='en', dir='ltr', kicker='Compatibility guide',
    title='OBD-II BLE<br>Buyer Guide', h1size=68, blepos='inline-end',
    fdir='ltr', footsize=25,
    rows='\n'.join([
        row('1', 'Vgate iCar Pro BLE 4.0', 'BLE 4.0'),
        row('2', 'OBDLink CX BLE', 'BLE'),
        row('3', 'ELM327 V1.5 PIC18F25K80', 'CLONE'),
        row('4', 'ArCoon ARC-103', ''),
    ]),
    footL='OBD-II BLE 4.0+', footR='16-PIN PORT')

pathlib.Path('/downloads/card-ar.html').write_text(ar, encoding='utf-8')
pathlib.Path('/downloads/card-en.html').write_text(en, encoding='utf-8')
print('written')
