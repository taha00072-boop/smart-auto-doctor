/* The two screens behind «النسخ الاحتياطي ونقل البيانات» and the optional Google Drive path.
   The Drive path talks to Google directly from the browser with the drive.file scope: the app can
   only see and touch files it created itself, and nothing passes through a server of ours. */
(function () {
  if (!window.SAD) return;
  const SAD = window.SAD, V = SAD.views, T = (en, ar) => SAD.T(en, ar);
  const $ = SAD.$, esc = SAD.esc, ar = (n) => (SAD.arNum ? SAD.arNum(n) : n);

  /* ---------- Google Drive, the optional path ---------- */
  const GIS_SRC = 'https://accounts.google.com/gsi/client';
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const FOLDER = 'Smart Auto Doctor Backups';
  const KEEP = 5;                            /* how many of its own copies the folder keeps */
  const NAME = 'smart-auto-doctor-backup-';  /* the app's own file names, and nothing else */
  let gis = null, token = null, tokenClient = null;

  const clientId = () => (SAD.config && SAD.config.googleClientId) || '';
  const connected = () => !!(token && token.exp > Date.now() + 5000);

  function loadGis() {
    if (gis) return gis;
    gis = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = GIS_SRC; s.async = true; s.defer = true;
      s.onload = () => res(window.google && window.google.accounts);
      s.onerror = () => rej(new Error('gis'));
      document.head.appendChild(s);
    });
    return gis;
  }

  async function connect() {
    if (!clientId()) throw new Error('noclient');
    const g = await loadGis();
    if (!g || !g.oauth2) throw new Error('gis');
    if (!tokenClient) {
      tokenClient = g.oauth2.initTokenClient({
        client_id: clientId(),
        scope: SCOPE,
        callback: () => {}
      });
    }
    return new Promise((res, rej) => {
      tokenClient.callback = (r) => {
        if (r && r.access_token) {
          token = { value: r.access_token, exp: Date.now() + (Number(r.expires_in || 3600) * 1000) };
          res(token);
        } else rej(new Error((r && r.error) || 'denied'));
      };
      try { tokenClient.requestAccessToken({ prompt: '' }); } catch (e) { rej(e); }
    });
  }

  async function api(path, opts) {
    if (!connected()) throw new Error('expired');
    const o = Object.assign({}, opts || {});
    o.headers = Object.assign({}, o.headers || {}, { Authorization: 'Bearer ' + token.value });
    const r = await fetch('https://www.googleapis.com' + path, o);
    if (r.status === 401) { token = null; throw new Error('expired'); }
    if (!r.ok) throw new Error('http' + r.status);
    return r;
  }

  async function folderId() {
    const q = encodeURIComponent("name='" + FOLDER + "' and mimeType='application/vnd.google-apps.folder' and trashed=false");
    const r = await api('/drive/v3/files?q=' + q + '&fields=files(id,name)&pageSize=5');
    const j = await r.json();
    if (j.files && j.files.length) return j.files[0].id;
    const c = await api('/drive/v3/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' })
    });
    const f = await c.json();
    return f.id;
  }

  /* The decision on its own, so it can be checked without Google: which of the files the app can
     see are its own copies, and which of those are past the newest KEEP. Anything whose name does
     not start with the app's own pattern is never a candidate, whatever else it is. */
  function pickOld(files, keep) {
    const k = typeof keep === 'number' ? keep : KEEP;
    const mine = (files || []).filter((f) => String((f && f.name) || '').indexOf(NAME) === 0);
    return { mine: mine, old: mine.slice(k) };
  }

  /* Keep the newest KEEP copies and delete the older ones this app made itself. Three limits hold
     it in place: the folder is the app's own, the name must start with the app's own pattern, and
     the drive.file scope already hides every other file in the account. It never throws: the
     caller treats a failed cleanup as nothing at all. */
  async function prune() {
    const fid = await folderId();
    const q = encodeURIComponent("'" + fid + "' in parents and trashed=false and name contains '" + NAME + "'");
    const r = await api('/drive/v3/files?q=' + q + '&orderBy=createdTime desc&pageSize=100&fields=files(id,name,createdTime)');
    const j = await r.json();
    const picked = pickOld(j.files, KEEP);
    let removed = 0;
    for (const f of picked.old) {
      try { await api('/drive/v3/files/' + encodeURIComponent(f.id), { method: 'DELETE' }); removed++; } catch (e) { SAD.softFail('drive delete', e); }
    }
    return { found: picked.mine.length, kept: Math.min(picked.mine.length, KEEP), removed: removed };
  }

  async function upload(payload, name) {
    const fid = await folderId();
    const boundary = 'sadbackup' + Date.now();
    const meta = { name: name || SAD.backup.filename(), mimeType: 'application/json', parents: [fid] };
    const body = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(meta) +
      '\r\n--' + boundary + '\r\nContent-Type: application/json\r\n\r\n' + JSON.stringify(payload) +
      '\r\n--' + boundary + '--';
    const r = await api('/upload/drive/v3/files?uploadType=multipart&fields=id,name,createdTime', {
      method: 'POST',
      headers: { 'Content-Type': 'multipart/related; boundary=' + boundary },
      body: body
    });
    const out = await r.json();
    /* Housekeeping after a good upload only. A failed cleanup must never cost the owner the copy
       that just landed, so it is swallowed here and the upload still reports success. */
    try { out.pruned = await prune(); } catch (e) { out.pruned = null; }
    return out;
  }

  async function list() {
    const fid = await folderId();
    const q = encodeURIComponent("'" + fid + "' in parents and trashed=false");
    const r = await api('/drive/v3/files?q=' + q + '&orderBy=createdTime desc&pageSize=10&fields=files(id,name,createdTime,size)');
    const j = await r.json();
    return (j.files || []);
  }

  async function download(id) {
    const r = await api('/drive/v3/files/' + id + '?alt=media');
    return r.text();
  }

  function disconnect() {
    try { if (token && window.google && window.google.accounts && window.google.accounts.oauth2) window.google.accounts.oauth2.revoke(token.value); } catch (e) { /* silent: Google sign-in library may be blocked: the button below still works */ }
    token = null;
  }

  SAD.driveBackup = {
    clientId: clientId, connected: connected, connect: connect, upload: upload, list: list,
    download: download, disconnect: disconnect, scope: SCOPE, folder: FOLDER,
    prune: prune, pickOld: pickOld, keep: KEEP, namePattern: NAME,
    hasClient: () => !!clientId()
  };

  /* ---------- the main screen ---------- */
  V.backup = function (root) {
    const b = SAD.backup, meta = SAD.db.backupMeta || {};
    const last = b.lastExport();
    const when = last ? SAD.fmtDateHTML(last) : '';
    const c = b.counts();
    root.innerHTML = `
    <h1>${T('Backup and transfer', 'النسخ الاحتياطي ونقل البيانات')}</h1>
    <section class="card">
      <div class="row between wrap"><h3>${T('Last backup', 'آخر نسخة احتياطية')}</h3>${last ? `<span class="chip good">${T('saved', 'محفوظة')}</span>` : `<span class="chip">${T('none yet', 'لسه مفيش')}</span>`}</div>
      <p class="big-line">${last ? `<bdi>${when}</bdi>` : T('No backup has been made yet.', 'لم يتم إنشاء نسخة احتياطية بعد.')}</p>
      <p class="muted small">${T('On this phone now: ' + c.vehicles + ' car(s), ' + c.scans + ' scan(s), ' + c.repairs + ' repair(s).',
        'على الموبايل دلوقتي: ' + ar(c.vehicles) + ' عربية، ' + ar(c.scans) + ' فحص، ' + ar(c.repairs) + ' إصلاح.')}</p>
    </section>

    <section class="card">
      <h3>${T('Want your data on another phone?', 'عايز تستخدم بياناتك على جهاز تاني؟')}</h3>
      <ol class="plain">
        <li>${T('Export a backup here and keep the file (WhatsApp to yourself, Drive, or the phone storage).', 'اعمل تصدير نسخة احتياطية من هنا واحتفظ بالملف (واتساب لنفسك، أو درايف، أو ذاكرة الموبايل).')}</li>
        <li>${T('On the other phone: install the app, then import the same file from this screen.', 'على الجهاز التاني: نزّل التطبيق، وبعدين استورد نفس الملف من الشاشة دي.')}</li>
      </ol>
      <p class="muted small">${T('What the backup holds: your cars, the saved scan reports, the codes and readings you recorded, and the app settings on this phone.',
        'النسخة بتشمل: سجلات السيارات، تقارير الفحص المحفوظة، الأكواد والقراءات المسجلة، وإعدادات التطبيق المحلية.')}</p>
      <p class="muted small">${T('Import merges with what is already on the new phone: nothing is deleted and nothing is stored twice.',
        'الاستيراد بيدمج مع اللي موجود على الجهاز الجديد: مفيش حاجة بتتشال ومفيش حاجة بتتكرر.')}</p>
      <p class="note warn">${T('The licence and the device security settings are not in the file: each phone is activated on its own.',
        'الترخيص وإعدادات الأمان الخاصة بالجهاز مش بتنزل في الملف: كل جهاز بيتفعّل لوحده.')}</p>
    </section>

    <section class="card">
      <h3>${T('On this phone, no internet needed', 'على الموبايل ده، من غير نت')}</h3>
      <div class="row wrap"><button class="btn primary" id="bk-exp">${T('Export a backup', 'تصدير نسخة احتياطية')}</button>
      <label class="btn" for="bk-imp">${T('Import a backup', 'استيراد نسخة احتياطية')}</label>
      <input type="file" id="bk-imp" accept=".json,application/json" hidden></div>
      <p class="muted small">${T('Merge rule when the same record is in both: the newest edit wins, and an identical record is never stored twice.',
        'قاعدة الدمج لو نفس السجل موجود في الاتنين: الأحدث تعديلاً هو اللي يفضل، والسجل المتطابق مش بيتخزن مرتين.')}</p>
      <p class="lg-msg" id="bk-msg"></p>
    </section>

    <section class="card">
      <h3>${T('Back up to Google Drive', 'نسخ احتياطي إلى Google Drive')}</h3>
      <p class="muted small">${T('An optional path, separate from the manual export: it saves the backup in a private folder in your own Google account only.',
        'مسار اختياري منفصل عن التصدير اليدوي؛ بيحفظ النسخة في مجلد خاص على حسابك الشخصي في Google Drive بس.')}</p>
      <a class="btn" href="#/backupdrive" id="bk-drive">${T('Back up to Google Drive', 'نسخ احتياطي إلى Google Drive')}</a>
    </section>
    <div style="height:88px"></div>`;

    const msg = (t, ok) => { const m = $('#bk-msg', root); if (m) { m.textContent = t; m.className = 'lg-msg' + (ok ? ' ok' : ' bad'); } };

    $('#bk-exp', root).onclick = () => {
      const payload = b.collect();
      SAD.download(b.filename(), JSON.stringify(payload, null, 1), 'application/json');
      b.markExport('file');
      if (SAD.track) { SAD.track.action('backup_done', { where: 'file' }); SAD.track.use('backup'); }
      SAD.toast(T('The backup is in your downloads', 'النسخة الاحتياطية اتحفظت في التنزيلات'));
      SAD.render();
    };

    $('#bk-imp', root).onchange = (e) => {
      const f = e.target.files && e.target.files[0]; e.target.value = '';
      if (!f) return;
      const rd = new FileReader();
      rd.onload = async () => {
        const v = b.validate(String(rd.result || ''));
        if (!v.ok) { msg(T(v.error.en, v.error.ar), false); return; }
        const m = v.meta, cc = m.counts || {};
        const ok = await SAD.modal({
          title: T('Import this backup?', 'استيراد النسخة دي؟'),
          html: `<p>${T('The file holds: ', 'الملف فيه: ') + ar(cc.vehicles || 0) + T(' car(s), ', ' عربية، ') + ar(cc.scans || 0) + T(' scan(s), ', ' فحص، ') + ar(cc.repairs || 0) + T(' repair(s).', ' إصلاح.')}</p>
            <p class="muted small">${T('It will be merged with what is on this phone: nothing is deleted, and identical records are not duplicated. The licence is not touched.',
              'هيتدمج مع اللي على الموبايل: مفيش حاجة بتتشال، والسجلات المتطابقة مش بتتكرر. والترخيص مش هيتلمس.')}</p>`,
          buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Import', 'استورد'), value: true, primary: true }]
        });
        if (!ok) return;
        try {
          const rep = b.merge(v.payload);
          b.markImport(rep);
          SAD.save();
          msg(T('Imported. ', 'تم الاستيراد. ') + b.summary(rep), true);
          SAD.toast(T('Imported: ', 'اتستورد: ') + b.summary(rep));
          SAD.render();
        } catch (err) {
          msg(T('Nothing was changed: the import stopped before writing.', 'مفيش حاجة اتغيرت: الاستيراد وقف قبل ما يكتب.'), false);
        }
      };
      rd.onerror = () => msg(T('The file could not be read.', 'الملف مش مقروء.'), false);
      rd.readAsText(f);
    };
  };

  /* ---------- the Google Drive sub-screen ---------- */
  V.backupdrive = function (root) {
    const b = SAD.backup, D = SAD.driveBackup;
    const has = D.hasClient();
    const on = D.connected();
    root.innerHTML = `
    <div class="row between wrap"><h1><span class="h1mk">${SAD.icon('backup')}</span>${T('Google Drive backup - a cloud copy in your account', 'نسخ Google Drive — نسخة سحابية في حسابك')}</h1><a class="btn" href="#/backup">${T('Back', 'رجوع')}</a></div>
    <section class="card">
      <p>${T('The backup is made in a separate format and saved inside a private folder (Smart Auto Doctor Backups) in your own Google Drive. It does not pass through any server of ours.',
        'النسخة بتتعمل بصيغة منفصلة وبتتحفظ جوه مجلد خاص (Smart Auto Doctor Backups) في حساب Google Drive الشخصي بتاعك، ومش بتمر عبر أي سيرفر وسيط للتطبيق.')}</p>
      <p class="muted small">${T('The protection of that copy is the security of your Google account: turn on two-step verification, and do not share the backup file with anyone.',
        'حماية النسخة دي بتعتمد على أمان حساب Google بتاعك: فعّل التحقق بخطوتين، ومتشاركش ملف النسخة مع أي حد.')}</p>
      <p class="muted small">${T('The app asks for one permission only: drive.file, which lets it create and read the files it made itself. It cannot see the rest of your Drive.',
        'التطبيق بيطلب صلاحية واحدة بس: drive.file، اللي بتخليه ينشئ ويقرا الملفات اللي عملها هو بنفسه. مش بيشوف باقي الدرايف بتاعك.')}</p>
      <p class="muted small">${T('It keeps the newest ' + KEEP + ' copies in that folder and deletes the older copies it made itself, so the folder never fills your Drive.',
        'بيحتفظ بأحدث ' + ar(KEEP) + ' نسخ في المجلد ده وبيمسح الأقدم من النسخ اللي عملها هو، عشان المجلد ميملاش الدرايف.')}</p>
    </section>
    <section class="card" id="dv-card">
      ${!has ? `<p class="note warn">${T('The Google Client ID is not set in this build yet. The local export and import work normally; the cloud path turns on as soon as the ID is added.',
        'معرّف عميل Google (Client ID) لسه مش مضبوط في النسخة دي. التصدير والاستيراد المحلي شغالين عادي؛ والمسار السحابي بيتفعّل أول ما المعرّف يتضاف.')}</p>
        <p class="muted small">${T('Where it goes: js/config.js, the line googleClientId. Steps are in the README.',
        'مكانه: js/config.js في السطر googleClientId. والخطوات في README.')}</p>`
      : !on ? `<p class="muted">${T('Connect your Google account to upload a copy or restore the last one.', 'اربط حساب Google بتاعك عشان ترفع نسخة أو تستعيد آخر واحدة.')}</p>
        <button class="btn primary" id="dv-connect">${T('Connect a Google account', 'ربط حساب Google')}</button>`
      : `<p class="chip good">${T('Account connected', 'الحساب مربوط')}</p>
        <div class="row wrap"><button class="btn primary" id="dv-up">${T('Upload a backup now', 'رفع نسخة الآن إلى Google Drive')}</button>
        <button class="btn" id="dv-restore">${T('Restore the last backup', 'استعادة آخر نسخة من Google Drive')}</button>
        <button class="btn danger" id="dv-off">${T('Disconnect the account', 'فصل الحساب')}</button></div>
        <p class="muted small">${T('The connection lasts until you close the app; the app keeps no token on the phone.', 'الربط بيفضل لحد ما تقفل التطبيق؛ التطبيق مش بيحفظ أي توكن على الموبايل.')}</p>`}
      <p class="lg-msg" id="dv-msg"></p>
    </section>
    <div style="height:88px"></div>`;

    const msg = (t, ok) => { const m = $('#dv-msg', root); if (m) { m.textContent = t; m.className = 'lg-msg' + (ok ? ' ok' : ' bad'); } };
    const fail = (e) => {
      const k = String((e && e.message) || e);
      if (k === 'noclient') msg(T('The Google Client ID is not set yet.', 'معرّف عميل Google لسه مش مضبوط.'), false);
      else if (k === 'expired') msg(T('The connection ended. Connect the account again.', 'الربط خلص. اربط الحساب تاني.'), false);
      else if (k === 'denied') msg(T('Google did not give the permission, so nothing was uploaded.', 'جوجل ماعطتش الصلاحية، فمفيش حاجة اترفعت.'), false);
      else if (!navigator.onLine) msg(T('No internet right now. The local export works without it.', 'مفيش نت دلوقتي. التصدير المحلي شغال من غيره.'), false);
      else msg(T('That did not work. Try again in a moment.', 'الحاجة مكمّلتش. جرّب تاني بعد لحظة.'), false);
    };

    const c = $('#dv-connect', root); if (c) c.onclick = async () => {
      if (!navigator.onLine) return fail(new Error('offline'));
      try { await D.connect(); SAD.render(); } catch (e) { fail(e); }
    };
    const up = $('#dv-up', root); if (up) up.onclick = async () => {
      up.disabled = true; msg(T('Uploading…', 'بيترفع…'), true);
      try {
        const f = await D.upload(b.collect());
        b.markExport('drive');
        if (SAD.track) { SAD.track.action('backup_done', { where: 'drive' }); SAD.track.use('backup'); }
        const pr = f && f.pruned;
        msg(T('Uploaded: ', 'اترفع: ') + (f && f.name ? f.name : '') +
          (pr && pr.removed ? T(' Older copies deleted: ' + pr.removed + '.', ' واتمسحت ' + ar(pr.removed) + ' نسخة قديمة.') : ''), true);
        SAD.toast(T('The copy is in your Drive', 'النسخة بقت في الدرايف بتاعك'));
      } catch (e) { fail(e); }
      up.disabled = false;
    };
    const rs = $('#dv-restore', root); if (rs) rs.onclick = async () => {
      rs.disabled = true; msg(T('Looking for the last copy…', 'بيدور على آخر نسخة…'), true);
      try {
        const files = await D.list();
        if (!files.length) { msg(T('There is no copy in the Drive folder yet.', 'مفيش نسخة في مجلد الدرايف لسه.'), false); rs.disabled = false; return; }
        const text = await D.download(files[0].id);
        const v = b.validate(text);
        if (!v.ok) { msg(T(v.error.en, v.error.ar), false); rs.disabled = false; return; }
        const ok = await SAD.modal({
          title: T('Restore the last copy?', 'استعادة آخر نسخة؟'),
          html: '<p>' + T('From your Drive, made on ', 'من الدرايف بتاعك، معمولة في ') + esc(SAD.fmtDate(files[0].createdTime || Date.now())) + '.</p>' +
            '<p class="muted small">' + T('It is merged with what is on this phone: nothing is deleted and identical records are not duplicated.', 'هتتدمج مع اللي على الموبايل: مفيش حاجة بتتشال والسجلات المتطابقة مش بتتكرر.') + '</p>',
          buttons: [{ label: T('Cancel', 'إلغاء'), value: false }, { label: T('Restore', 'استعيد'), value: true, primary: true }]
        });
        if (ok) {
          const rep = b.merge(v.payload);
          b.markImport(rep); SAD.save();
          msg(T('Restored. ', 'اتستعادت. ') + b.summary(rep), true);
          SAD.render();
        }
      } catch (e) { fail(e); }
      rs.disabled = false;
    };
    const off = $('#dv-off', root); if (off) off.onclick = () => { D.disconnect(); SAD.render(); };
  };

  /* a tile in «كل الأدوات» and a path for the sub-screen */
  if (SAD.addTile) SAD.addTile('backup', 'backup', 'Backup and transfer', 'النسخ الاحتياطي ونقل البيانات', 'Files and Google Drive', 'ملفات و Google Drive');
  if (SAD.routes && SAD.routes.def) SAD.routes.def('backupdrive', { icon: 'save', en: 'Google Drive backup', ar: 'نسخ Google Drive', group: 'setup' });
})();
