p = '/home/sandbox/noor-src/app.js'
s = open(p, encoding='utf-8').read()

pairs = [
    ("bigPrayTitle: 'الصلاة', bigPraySub: 'لم تُعلَّم صلاة اليوم بعد',",
     "bigPrayTitle: 'الصلاة', bigPraySub: 'لم تُسجَّل صلاة اليوم بعد',"),
    ("praySubOne: 'صلاة واحدة عُلِّمت اليوم', praySubMany: '{n} صلوات عُلِّمت اليوم', praySubAll: 'الصلوات الخمس تمّت اليوم',",
     "praySubOne: 'سُجّلت صلاة واحدة اليوم', praySubMany: 'سُجّلت {n} صلوات اليوم', praySubAll: 'سُجّلت الصلوات الخمس اليوم',"),
    ("bigPrayTitle: 'Prayer', bigPraySub: 'No prayer marked yet today',",
     "bigPrayTitle: 'Prayer', bigPraySub: 'No prayer recorded yet today',"),
    ("praySubOne: 'One prayer marked today', praySubMany: '{n} prayers marked today', praySubAll: 'All five prayers done today',",
     "praySubOne: 'One prayer recorded today', praySubMany: '{n} prayers recorded today', praySubAll: 'All five prayers recorded today',"),
]
for old, new in pairs:
    assert old in s, old[:50]
    s = s.replace(old, new)
open(p, 'w', encoding='utf-8').write(s)
print('wording fixed')

# keep the preview copy in step
q = '/home/sandbox/push-preview/app.js'
t = open(q, encoding='utf-8').read()
for old, new in pairs:
    t = t.replace(old, new)
open(q, 'w', encoding='utf-8').write(t)
print('preview copy in step')
