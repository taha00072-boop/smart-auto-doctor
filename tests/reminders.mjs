/* The reminders inside the app, proven in both directions.

   The rule: a notification is a promise the phone can keep. So the app schedules only the three things
   it already knows, only when the phone has said yes, and it never claims a reminder the phone did not
   take. A phone with notifications switched off is told so, plainly, instead of being scheduled into
   a void.

   js/reminders.js runs against a stubbed Capacitor plugin, so each case is a second and nothing needs
   a real phone.

   Usage: node tests/reminders.mjs */
import fs from 'node:fs';
import vm from 'node:vm';

const fails = [];
let passes = 0;
const ok = (cond, what) => { if (cond) passes++; else fails.push(what); };

function boot(opts) {
  const o = Object.assign({ native: true, permission: 'granted', request: 'granted', throwOnSchedule: false, take: null }, opts || {});
  const calls = { schedule: [], cancel: [], request: 0, check: 0 };
  const plugin = {
    checkPermissions: async () => { calls.check++; return { display: o.permission }; },
    requestPermissions: async () => { calls.request++; o.permission = o.request; return { display: o.request }; },
    addListener: async () => ({ remove() {} }),
    schedule: async ({ notifications }) => { if (o.throwOnSchedule) throw new Error('nope'); calls.schedule.push(notifications.map((n) => ({ id: n.id, title: n.title, at: n.schedule.at.getTime(), route: n.extra && n.extra.route }))); return { notifications: o.take == null ? notifications.map((n) => ({ id: n.id })) : notifications.slice(0, o.take).map((n) => ({ id: n.id })) }; },
    cancel: async ({ notifications }) => { calls.cancel.push(notifications.map((n) => n.id)); return {}; }
  };
  const ctx = {
    console, Date, JSON, Math, Promise, setTimeout, clearTimeout,
    navigator: { onLine: true },
    fetch: async () => (o.page ? { ok: true, text: async () => o.page } : { ok: false, text: async () => '' })
  };
  if (o.native) ctx.Capacitor = { Plugins: { LocalNotifications: plugin } };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync('js/reminders.js', 'utf8'), ctx, { filename: 'js/reminders.js' });
  const SAD = ctx.SAD;
  SAD.T = (en) => en;
  SAD.build = '1.6.332';
  SAD.save = () => {};
  SAD.db = { license: null, reminders: { ids: [] } };
  SAD.carnet = { due: () => [] };
  return { R: SAD.reminders, SAD, calls };
}

const DOC = { vid: 'v1', key: 'insurance', name: 'Insurance', date: '2030-01-10', n: 20, lead: 7 };

/* 1. a browser has no scheduler at all, and says so instead of pretending */
{
  const { R, calls } = boot({ native: false });
  ok(R.native() === false, 'a browser must not report a native scheduler');
  ok((await R.state()) === 'browser', 'a browser state must be "browser"');
  ok((await R.sync()).scheduled === 0, 'a browser must schedule nothing');
  ok(R.card((en) => en, (x) => x) === '', 'a browser must get no reminders card');
  ok(calls.schedule.length === 0, 'no schedule call may happen in a browser');
}

/* 2. the phone says no: nothing is scheduled, nothing is claimed, and the card says why */
{
  const { R, SAD, calls } = boot({ permission: 'denied' });
  SAD.carnet = { due: () => [DOC] };
  const r = await R.enable();
  ok(r.ok === false && r.why === 'denied', 'a refused permission must report denied, got ' + JSON.stringify(r));
  ok(calls.request === 0, 'a phone that already refused must not be asked again, requests=' + calls.request);
  ok(calls.schedule.length === 0, 'a refused permission must schedule nothing');
  ok((SAD.db.reminders.ids || []).length === 0, 'a refused permission must record no ids');
  const s = await R.sync();
  ok(s.scheduled === 0 && s.why === 'denied', 'sync on a refused phone must schedule nothing, got ' + JSON.stringify(s));
  R.savedState = 'denied';
  const card = R.card((en) => en, (x) => x);
  ok(/switched off/.test(card), 'the card must say notifications are switched off in the phone settings');
  ok(!/data-rem-on/.test(card), 'a phone that refused must not be offered the button again');
}

/* 3. the phone says yes: exactly the things the app knows, and nothing invented */
{
  const { R, SAD, calls } = boot({ permission: 'prompt' });
  SAD.carnet = { due: () => [DOC] };
  const r = await R.enable();
  ok(r.ok === true, 'a granted permission must succeed, got ' + JSON.stringify(r));
  ok(calls.request === 1, 'the permission must be asked once, from the tap');
  const got = calls.schedule[0] || [];
  ok(got.length === 2, 'a due document and an unfinished activation is two reminders, got ' + got.length);
  ok(/Insurance/.test(got[0].title + '') || /A date/.test(got[0].title + ''), 'the first reminder must be the document, got ' + got[0].title);
  ok(/Finish activating/.test(got[1].title), 'the second must be the unfinished activation, got ' + got[1].title);
  ok(got[0].at > Date.now(), 'a reminder must be in the future');
  /* the notebook promises "N days before", so the phone must wake on that day, not on the due date */
  const want = new Date('2030-01-10T09:00:00').getTime() - 7 * 86400000;
  ok(Math.abs(got[0].at - want) < 1000, 'the reminder must fire on the lead day the notebook promises, got ' + new Date(got[0].at).toISOString() + ' wanted ' + new Date(want).toISOString());
}

/* 4. nothing to say means nothing scheduled: an activated phone with no dates and no update */
{
  const { R, SAD, calls } = boot({ permission: 'granted' });
  SAD.db.license = { key: 'SAD-AAAA-BBBB-CCCC' };
  const s = await R.sync();
  ok(s.scheduled === 0 && s.why === 'nothing', 'with nothing known there must be no reminder, got ' + JSON.stringify(s));
  ok((calls.schedule[0] || []).length === 0, 'nothing may be scheduled when there is nothing to say');
}

/* 5. the newer version, once this copy has seen one */
{
  const { R, SAD, calls } = boot({ permission: 'granted' });
  SAD.db.license = { key: 'SAD-AAAA-BBBB-CCCC' };
  SAD.db.newerVersion = '1.6.340';
  const s = await R.sync();
  ok(s.scheduled === 1, 'a seen newer version is one reminder, got ' + JSON.stringify(s));
  ok(/newer version/.test(calls.schedule[0][0].title), 'the newer-version reminder must name itself');
}

/* 6. running twice never leaves two of the same reminder */
{
  const { R, SAD, calls } = boot({ permission: 'granted' });
  SAD.carnet = { due: () => [DOC] };
  await R.sync();
  await R.sync();
  ok(calls.cancel.length === 1 && calls.cancel[0].length === 2, 'the second run must take the first two back, got ' + JSON.stringify(calls.cancel));
  ok((SAD.db.reminders.ids || []).length === 2, 'two reminders must be recorded, not four, got ' + (SAD.db.reminders.ids || []).length);
}

/* 7. the phone refuses the schedule: nothing is claimed */
{
  const { R, SAD } = boot({ permission: 'granted', throwOnSchedule: true });
  SAD.carnet = { due: () => [DOC] };
  const s = await R.sync();
  ok(s.scheduled === 0 && s.why === 'error', 'a schedule the phone refused must claim nothing, got ' + JSON.stringify(s));
  ok((SAD.db.reminders.ids || []).length === 0, 'a refused schedule must record no ids');
}

/* 8. the phone takes only some of them: only the taken ones are claimed */
{
  const { R, SAD } = boot({ permission: 'granted', take: 1 });
  SAD.carnet = { due: () => [DOC] };
  const s = await R.sync();
  ok(s.scheduled === 1, 'only what the phone took may be claimed, got ' + JSON.stringify(s));
  ok((SAD.db.reminders.ids || []).length === 1, 'one id, not two, when the phone took one');
}

/* 8b. a target set once does not slide when the app is opened again */
{
  const { R, SAD, calls } = boot({ permission: 'granted' });
  SAD.carnet = { due: () => [DOC] };
  await R.sync();
  const first = calls.schedule[0][1].at;
  SAD.db.reminders.plan.actAt = first;   /* as it would be after the first run */
  await R.sync();
  ok(calls.schedule[1][1].at === first, 'the activation reminder must keep its day, not slide forward on every open: ' + calls.schedule[1][1].at + ' vs ' + first);
}

/* 8c. the tap knows which screen the reminder is about */
{
  const { R, SAD, calls } = boot({ permission: 'granted' });
  SAD.carnet = { due: () => [DOC] };
  SAD.db.license = { key: 'SAD-AAAA-BBBB-CCCC' };
  await R.sync();
  ok(calls.schedule[0][0].route === 'carnet', 'the document reminder must carry the notebook route, got ' + JSON.stringify(calls.schedule[0][0]));
}

/* 9. the newer version is only claimed once this copy has actually seen one on the download page */
{
  const { R, SAD, calls } = boot({ permission: 'granted', page: '<a href="apk/smart-auto-doctor-1.6.340.apk">x</a>' });
  SAD.db.license = { key: 'SAD-AAAA-BBBB-CCCC' };
  const v = await R.checkUpdate();
  ok(v === '1.6.340', 'a newer build on the page must be seen as newer, got ' + v);
  ok(SAD.db.newerVersion === '1.6.340', 'the seen version must be recorded');
  ok((calls.schedule[0] || []).length === 1, 'the seen version must schedule exactly one reminder, got ' + JSON.stringify(calls.schedule));
}
{
  const { R, SAD, calls } = boot({ permission: 'granted', page: '<a href="apk/smart-auto-doctor-1.6.332.apk">x</a>' });
  SAD.db.license = { key: 'SAD-AAAA-BBBB-CCCC' };
  const v = await R.checkUpdate();
  ok(v === null && !SAD.db.newerVersion, 'the same version must not be called newer, got ' + v);
  ok((calls.schedule[0] || []).length === 0, 'the same version must schedule nothing');
}
{
  const { R, SAD } = boot({ permission: 'granted', page: '<a href="apk/smart-auto-doctor-1.6.332.apk">x</a>' });
  SAD.db.license = { key: 'SAD-AAAA-BBBB-CCCC' };
  SAD.db.newerVersion = '1.6.340';
  const v = await R.checkUpdate();
  ok(v === null && !SAD.db.newerVersion, 'a version that is no longer newer must be forgotten, got ' + v);
}

console.log(`${passes} assertions pass, ${fails.length} fail`);
if (fails.length) { for (const f of fails) console.log('FAIL  ' + f); process.exit(1); }
console.log('three reminders, only where the phone said yes, and nothing claimed that the phone did not take\n');
process.exit(0);
