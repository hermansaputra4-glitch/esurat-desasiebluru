(function () {
  'use strict';

  var Store = window.ESuratStore;
  var Codes = window.ESuratCodes;
  var state = Store.loadState();
  var currentUser = Store.getSession();
  var selectedTypeId = state.letter_types[0] ? state.letter_types[0].id : 1;
  var activeAdminTab = 'overview';

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function showToast(msg, type) {
    var box = document.getElementById('toast-container');
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () { el.remove(); }, 3800);
  }

  function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
  function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

  function statusBadge(st) {
    var map = {
      diajukan: ['Diajukan', 'badge-info'],
      diverifikasi: ['Diverifikasi Operator', 'badge-warning'],
      menunggu_ttd: ['Menunggu TTD Kades', 'badge-warning'],
      selesai: ['Selesai / Terbit', 'badge-success'],
      ditolak: ['Ditolak', 'badge-danger']
    };
    var info = map[st] || [st, 'badge-neutral'];
    return '<span class="badge ' + info[1] + '">' + esc(info[0]) + '</span>';
  }

  function letterIcon(code) {
    var m = {
      SKU: '<path d="M3 9l9-6 9 6v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
      SKTM: '<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>',
      SKD: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
      SKBM: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
      SKP: '<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="13" x2="13" y2="13"/>',
      'SKCK-P': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
      SKL: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>',
      SKK: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>'
    };
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (m[code] || m.SKK) + '</svg>';
  }

  function navigate(view) {
    document.querySelectorAll('.view').forEach(function (v) { v.classList.remove('active'); });
    var target = document.getElementById('view-' + view);
    if (target) target.classList.add('active');
    document.querySelectorAll('#main-nav .nav-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.view === view);
    });
    if (view === 'warga') renderWargaPortal();
    if (view === 'admin') renderAdminTab();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function refreshAllPublic() {
    var s = state.settings;
    document.getElementById('topbar-location').textContent = 'Pemerintah Desa ' + s.village_name + ' • Kec. ' + s.district_name + ' • Kab. ' + s.regency_name;
    document.getElementById('topbar-hours').textContent = s.service_hours;

    var stats = Store.computeStats(state);
    document.getElementById('stat-total').textContent = stats.total_requests;
    document.getElementById('stat-completed').textContent = stats.completed_requests;
    document.getElementById('stat-avg-min').textContent = stats.avg_completion_minutes + ' mnt';
    document.getElementById('stat-ontime').textContent = stats.on_time_rate + '%';

    var activeTypes = state.letter_types.filter(function (t) { return t.is_active; });
    var grid = document.getElementById('home-catalog-grid');
    grid.innerHTML = activeTypes.map(function (lt) {
      return '<div class="catalog-card"><div>' +
        '<div class="catalog-icon-row"><span class="catalog-code" style="margin-bottom:0;">' + esc(lt.code) + ' • ' + esc(lt.category) + '</span><span class="catalog-icon">' + letterIcon(lt.code) + '</span></div>' +
        '<h4>' + esc(lt.name) + '</h4><p>' + esc(lt.description) + '</p></div>' +
        '<div class="catalog-footer"><span class="muted">Estimasi: <strong>' + esc(lt.sla_label) + '</strong></span>' +
        '<button class="btn btn-outline btn-sm" data-choose-type="' + lt.id + '">Ajukan</button></div></div>';
    }).join('');
    grid.querySelectorAll('[data-choose-type]').forEach(function (b) {
      b.onclick = function () { selectType(Number(b.dataset.chooseType)); navigate('layanan'); };
    });

    var ann = document.getElementById('home-announcements');
    ann.innerHTML = state.announcements.map(function (a) {
      return '<div class="announcement-card"><span class="badge badge-info">' + esc(a.category) + '</span><h4>' + esc(a.title) + '</h4><p>' + esc(a.content) + '</p></div>';
    }).join('');

    renderWizardList(document.getElementById('wizard-type-search').value || '');
    selectType(selectedTypeId);
  }

  function renderWizardList(q) {
    q = (q || '').trim().toLowerCase();
    var types = state.letter_types.filter(function (t) {
      return t.is_active && (!q || t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q) || t.description.toLowerCase().includes(q));
    });
    var list = document.getElementById('wizard-type-list');
    if (!types.length) {
      list.innerHTML = '<p class="muted" style="font-size:13px;">Tidak ada jenis surat yang cocok.</p>';
      return;
    }
    list.innerHTML = types.map(function (lt) {
      return '<button type="button" class="letter-type-item ' + (lt.id === selectedTypeId ? 'active' : '') + '" data-tid="' + lt.id + '"><strong>' + esc(lt.name) + '</strong><span>Kode ' + esc(lt.code) + ' • Estimasi ' + esc(lt.sla_label) + '</span></button>';
    }).join('');
    list.querySelectorAll('.letter-type-item').forEach(function (b) {
      b.onclick = function () { selectType(Number(b.dataset.tid)); };
    });
  }

  function selectType(id) {
    var lt = state.letter_types.find(function (t) { return t.id === id && t.is_active; }) || state.letter_types[0];
    if (!lt) return;
    selectedTypeId = lt.id;
    document.getElementById('req-letter-type-id').value = lt.id;
    document.querySelectorAll('#wizard-type-list .letter-type-item').forEach(function (el) {
      el.classList.toggle('active', Number(el.dataset.tid) === lt.id);
    });
    document.getElementById('selected-type-banner').innerHTML = '<h3>' + esc(lt.name) + ' (' + esc(lt.code) + ')</h3><p>' + esc(lt.description) + ' — <strong>Estimasi: ' + esc(lt.sla_label) + '</strong></p>';

    document.getElementById('dynamic-letter-fields').innerHTML = (lt.form_schema || []).map(function (f) {
      var req = f.required ? 'required' : '';
      var star = f.required ? ' *' : '';
      if (f.type === 'select') {
        return '<div class="form-group"><label>' + esc(f.label) + star + '</label><select data-dyn="' + esc(f.name) + '" ' + req + '>' +
          f.options.map(function (o) { return '<option value="' + esc(o) + '">' + esc(o) + '</option>'; }).join('') + '</select></div>';
      }
      return '<div class="form-group"><label>' + esc(f.label) + star + '</label><input type="' + esc(f.type || 'text') + '" data-dyn="' + esc(f.name) + '" placeholder="' + esc(f.placeholder || '') + '" ' + req + ' /></div>';
    }).join('');

    document.getElementById('req-requirements-list').innerHTML = '<strong>Persyaratan Dokumen (' + esc(lt.code) + '):</strong><ul>' +
      (lt.requirements || []).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>';
    document.getElementById('submission-receipt').classList.add('hidden');
  }

  function applyResident(r) {
    document.getElementById('req-nik').value = r.nik || '';
    document.getElementById('req-birth-date').value = r.birth_date || '';
    document.getElementById('req-name').value = r.full_name || '';
    document.getElementById('req-kk').value = r.no_kk || '';
    document.getElementById('req-birth-place').value = r.birth_place || '';
    document.getElementById('req-gender').value = r.gender || 'Laki-laki';
    document.getElementById('req-religion').value = r.religion || 'Islam';
    document.getElementById('req-marital').value = r.marital_status || 'Belum Kawin';
    document.getElementById('req-occupation').value = r.occupation || '';
    document.getElementById('req-phone').value = r.phone || '';
    document.getElementById('req-dusun').value = r.dusun || 'Dusun I';
    document.getElementById('req-address').value = r.address || '';
  }

  // --- Print Preview A4 (100% offline with Logo Asahan + Code39 + QR TTE) ---
  function openPrintPreview(trackingCode) {
    var req = state.requests.find(function (r) { return r.tracking_code.toUpperCase() === trackingCode.toUpperCase(); });
    if (!req) return showToast('Permohonan tidak ditemukan.', 'error');
    var isStaff = currentUser && ['admin', 'kades', 'operator'].includes(currentUser.role);
    if (req.status !== 'selesai' && !isStaff) {
      return showToast('Surat resmi baru dapat dicetak setelah disetujui Kepala Desa.', 'error');
    }

    var s = state.settings;
    var doc = Store.buildLetterDocument(req, state);
    var verifyText = 'https://' + (s.site_domain || 'esurat.desasiebluru.id') + '/?verify=' + req.verification_token;
    var qrSvg = Codes.renderQrSvg(verifyText, 60);
    var barcodeSvg = Codes.renderCode39Svg(req.tracking_code, 32);

    var draft = req.status !== 'selesai'
      ? '<div style="position:absolute;top:45%;left:50%;transform:translate(-50%,-50%) rotate(-30deg);font-size:48pt;font-weight:bold;color:rgba(185,28,28,0.14);pointer-events:none;white-space:nowrap;">DRAFT PREVIEW</div>'
      : '';

    var bioRows = doc.bio_fields.map(function (f) { return '<tr><td class="lbl">' + esc(f.label) + '</td><td class="sep">:</td><td><strong>' + esc(f.value) + '</strong></td></tr>'; }).join('');
    var extraRows = doc.extra_fields.map(function (f) { return '<tr><td class="lbl">' + esc(f.label) + '</td><td class="sep">:</td><td>' + esc(f.value) + '</td></tr>'; }).join('');
    var bodyHtml = doc.body_paragraphs.map(function (p) { return '<p class="surat-paragraph">' + esc(p) + '</p>'; }).join('');

    var tteHtml = req.status === 'selesai'
      ? '<div class="tte-block"><div class="tte-qr-wrap">' + qrSvg + '</div><div class="tte-meta"><div class="tte-badge">TANDA TANGAN ELEKTRONIK</div><div class="tte-sub">Disahkan oleh ' + esc(doc.signer_title) + '</div><div class="tte-hash">' + esc(doc.signature_digest) + '</div><div class="tte-time">' + esc(doc.signed_at || doc.issued_date) + '</div></div></div>'
      : '<div style="color:#b91c1c;padding:18px 0;font-size:9pt;">(Menunggu Tanda Tangan Digital Kepala Desa)</div>';

    document.getElementById('print-sheet-container').innerHTML = draft +
      '<div class="kop-surat">' +
      '<div style="width:68px;flex-shrink:0;"><img src="img/logo-asahan.png" alt="Logo Kabupaten Asahan" style="width:64px;height:auto;display:block;margin:0 auto;" /></div>' +
      '<div class="kop-text"><div class="kop-line-1">PEMERINTAH KABUPATEN ' + esc(s.regency_name.toUpperCase()) + '</div><div class="kop-line-2">KECAMATAN ' + esc(s.district_name.toUpperCase()) + '</div><div class="kop-line-3">KEPALA DESA ' + esc(s.village_name.toUpperCase()) + '</div><div class="kop-addr">' + esc(s.office_address) + ' • Telp. ' + esc(s.office_phone) + ' • Email: ' + esc(s.office_email) + '</div></div>' +
      '<div style="width:68px;flex-shrink:0;"></div></div>' +
      '<div class="surat-title-block"><h2>' + esc(doc.title) + '</h2><div class="surat-num">Nomor : <strong>' + esc(doc.letter_number) + '</strong></div></div>' +
      '<p class="surat-paragraph">' + esc(doc.opening) + '</p>' +
      '<table class="surat-table">' + bioRows + '</table>' +
      '<table class="surat-table" style="margin-top:6px;">' + extraRows + '</table>' +
      bodyHtml + '<p class="surat-paragraph">' + esc(doc.closing) + '</p>' +
      '<div class="surat-signature-row">' +
      '<div class="qr-verify-box"><div class="barcode-wrap">' + barcodeSvg + '<div class="barcode-caption">' + esc(req.tracking_code) + '</div></div>' +
      '<div style="margin-top:4px;line-height:1.3;"><div style="font-weight:700;color:#0f5132;">Verifikasi Keaslian Dokumen</div><div>Token: <strong>' + esc(req.verification_token) + '</strong></div>' +
      (doc.signature_digest ? '<div>Sidik Digital: <strong>' + esc(doc.signature_digest) + '</strong></div>' : '') +
      '<div style="color:#555;">Pindai QR TTE atau cek di <strong>' + esc(s.site_domain) + '</strong></div></div></div>' +
      '<div class="ttd-box"><div>' + esc(s.village_name) + ', ' + esc(doc.issued_date) + '</div><div><strong>' + esc(doc.signer_title) + '</strong></div>' +
      '<div class="ttd-space">' + tteHtml + '</div>' +
      '<div style="text-decoration:underline;font-weight:bold;">' + esc(doc.signer_name) + '</div>' +
      (doc.signer_nip && doc.signer_nip !== '-' ? '<div style="font-size:10pt;">' + esc(doc.signer_nip) + '</div>' : '') +
      '</div></div>';

    openModal('modal-print');
  }

  // --- Tracking & Verify ---
  function renderTrackCard(r) {
    var lt = state.letter_types.find(function (t) { return t.id === r.letter_type_id; }) || { name: 'Surat' };
    var order = ['diajukan', 'diverifikasi', 'menunggu_ttd', 'selesai'];
    var idx = order.indexOf(r.status);
    var rej = r.status === 'ditolak';
    var steps = ['1. Permohonan Masuk', '2. Verifikasi Operator', '3. Persetujuan Kades', rej ? '4. Ditolak' : '4. Terbit & Siap Cetak'];
    var stepper = steps.map(function (lbl, i) {
      var cls = (rej && i === 3) ? 'rejected' : ((!rej && idx >= i) || (rej && i === 0) ? 'done' : '');
      return '<div class="step-node ' + cls + '">' + esc(lbl) + '</div>';
    }).join('');
    var logs = (r.logs || []).map(function (l) {
      return '<div class="timeline-item"><div><strong>' + esc(l.action) + '</strong> — <span class="muted">' + esc(l.actor_name) + ' (' + esc(l.actor_role) + ')</span></div><div><time>' + Store.formatDateTime(l.created_at) + '</time></div><div class="muted" style="font-size:13px;">' + esc(l.notes) + '</div></div>';
    }).join('');
    var maskedNik = r.applicant_nik.slice(0, 6) + '******' + r.applicant_nik.slice(-4);

    return '<div class="track-card"><div class="track-card-top"><div>' +
      '<div class="muted" style="font-size:12.5px;">Kode Tracking: <strong>' + esc(r.tracking_code) + '</strong>' + (r.letter_number ? ' • No. Surat: <strong>' + esc(r.letter_number) + '</strong>' : '') + '</div>' +
      '<h3 style="margin:4px 0;">' + esc(lt.name) + '</h3><div>Pemohon: <strong>' + esc(r.applicant_name) + '</strong> (' + esc(maskedNik) + ') • Keperluan: ' + esc(r.purpose) + '</div></div>' +
      '<div style="text-align:right;">' + statusBadge(r.status) + '<div class="muted" style="font-size:12px;margin-top:4px;">Diajukan: ' + Store.formatDateTime(r.submitted_at) + '</div></div></div>' +
      (rej && r.rejection_reason ? '<div style="background:var(--danger-light);color:var(--danger);padding:10px 14px;border-radius:8px;margin-bottom:12px;"><strong>Alasan Penolakan:</strong> ' + esc(r.rejection_reason) + '</div>' : '') +
      '<div class="stepper">' + stepper + '</div>' +
      (r.status === 'selesai' ? '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:var(--primary-light);padding:12px 14px;border-radius:8px;margin-bottom:12px;"><div><strong>Dokumen Resmi Telah Terbit!</strong><br/><span class="muted" style="font-size:13px;">Token Verifikasi QR: <code>' + esc(r.verification_token) + '</code></span></div><button type="button" class="btn btn-primary btn-sm" data-print-code="' + esc(r.tracking_code) + '">Cetak / Simpan PDF Surat</button></div>' : '') +
      '<details open><summary style="cursor:pointer;font-weight:600;font-size:13.5px;color:var(--primary);">Riwayat Jejak Audit (' + (r.logs || []).length + ' catatan)</summary><div class="timeline">' + logs + '</div></details></div>';
  }

  function runTrack(query) {
    var q = (query || '').trim().toUpperCase();
    document.getElementById('track-query-input').value = q;
    var area = document.getElementById('track-results-area');
    var cleanNik = q.replace(/\D/g, '');
    var matches = state.requests.filter(function (r) {
      return r.tracking_code.toUpperCase() === q || (r.letter_number && r.letter_number.toUpperCase() === q) || (cleanNik.length === 16 && r.applicant_nik === cleanNik);
    });
    if (!matches.length) {
      area.innerHTML = '<div class="card"><p class="muted">Permohonan tidak ditemukan. Periksa Kode Tracking atau NIK Anda.</p></div>';
      return;
    }
    area.innerHTML = matches.map(renderTrackCard).join('');
    area.querySelectorAll('[data-print-code]').forEach(function (b) { b.onclick = function () { openPrintPreview(b.dataset.printCode); }; });
  }

  function runVerify(token) {
    var q = (token || '').trim().toUpperCase();
    document.getElementById('verify-token-input').value = q;
    var area = document.getElementById('verify-result-area');
    var req = state.requests.find(function (r) {
      return r.status === 'selesai' && (r.verification_token.toUpperCase() === q || (r.letter_number && r.letter_number.toUpperCase() === q));
    });
    if (!req) {
      area.innerHTML = '<div class="card" style="border-left:5px solid var(--danger);"><span class="badge badge-danger">TIDAK TERVERIFIKASI</span><p style="margin:10px 0 0;">Dokumen tidak ditemukan atau belum berstatus resmi diterbitkan oleh Pemerintah Desa Sei Beluru.</p></div>';
      return;
    }
    var lt = state.letter_types.find(function (t) { return t.id === req.letter_type_id; }) || { name: 'Surat' };
    var s = state.settings;
    var digest = Codes.computeSignatureDigest(req.letter_number, req.applicant_nik, req.verification_token, req.signer_name, req.approved_at || req.completed_at);
    var qrSvg = Codes.renderQrSvg('https://' + s.site_domain + '/?verify=' + req.verification_token, 136);
    var maskedNik = req.applicant_nik.slice(0, 6) + '******' + req.applicant_nik.slice(-4);

    area.innerHTML = '<div class="card" style="border-left:5px solid var(--success);"><div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;"><div>' +
      '<span class="badge badge-success">DOKUMEN ASLI &amp; TERVERIFIKASI</span><h3 style="margin:8px 0 4px;">' + esc(lt.name) + '</h3>' +
      '<p style="margin:0 0 10px;">Nomor Surat Resmi: <strong>' + esc(req.letter_number) + '</strong></p>' +
      '<table style="max-width:560px;"><tr><td class="muted">Atas Nama</td><td><strong>' + esc(req.applicant_name) + '</strong> (' + esc(maskedNik) + ')</td></tr>' +
      '<tr><td class="muted">Keperluan</td><td>' + esc(req.purpose) + '</td></tr>' +
      '<tr><td class="muted">Ditandatangani Oleh</td><td><strong>' + esc(req.signer_name) + '</strong> (' + esc(req.signer_title) + ')</td></tr>' +
      '<tr><td class="muted">Sidik Digital (TTE)</td><td><code>' + esc(digest) + '</code></td></tr>' +
      '<tr><td class="muted">Tanggal Terbit</td><td>' + Store.formatDateTime(req.approved_at || req.completed_at) + '</td></tr>' +
      '<tr><td class="muted">Instansi Penerbit</td><td>Pemerintah Desa ' + esc(s.village_name) + ', Kec. ' + esc(s.district_name) + ', Kab. ' + esc(s.regency_name) + '</td></tr></table></div>' +
      '<div style="text-align:center;"><div style="border:1px solid var(--border);border-radius:8px;padding:6px;background:#fff;display:inline-block;">' + qrSvg + '</div><div class="muted" style="font-size:12px;margin-top:4px;">' + esc(req.verification_token) + '</div></div></div></div>';
  }

  function renderWargaPortal() {
    var area = document.getElementById('warga-requests-list');
    if (!currentUser || !currentUser.nik) { area.innerHTML = '<div class="card"><p class="muted">Silakan login sebagai warga.</p></div>'; return; }
    document.getElementById('warga-welcome-sub').textContent = 'Selamat datang, ' + currentUser.full_name + ' (NIK: ' + currentUser.nik + ').';
    var mine = state.requests.filter(function (r) { return r.applicant_nik === currentUser.nik; });
    area.innerHTML = mine.length ? mine.map(renderTrackCard).join('') : '<div class="card"><p class="muted">Belum ada pengajuan surat.</p></div>';
    area.querySelectorAll('[data-print-code]').forEach(function (b) { b.onclick = function () { openPrintPreview(b.dataset.printCode); }; });
  }

  // --- Admin Dashboard ---
  function renderAdminTab() {
    if (!currentUser || !['admin', 'kades', 'operator'].includes(currentUser.role)) return;
    document.getElementById('admin-role-subtitle').textContent = 'Login sebagai ' + currentUser.full_name + ' (' + (currentUser.position || currentUser.role.toUpperCase()) + ')';
    document.getElementById('tab-btn-settings').classList.toggle('hidden', !['admin', 'kades'].includes(currentUser.role));

    var pending = state.requests.filter(function (r) { return ['diajukan', 'diverifikasi', 'menunggu_ttd'].includes(r.status); }).length;
    document.getElementById('badge-pending-count').textContent = pending;

    var c = document.getElementById('admin-tab-content');
    if (activeAdminTab === 'overview') renderAdminOverview(c);
    else if (activeAdminTab === 'requests') renderAdminRequests(c);
    else if (activeAdminTab === 'residents') renderAdminResidents(c);
    else if (activeAdminTab === 'types') renderAdminTypes(c);
    else if (activeAdminTab === 'announcements') renderAdminAnnouncements(c);
    else if (activeAdminTab === 'audit') renderAdminAudit(c);
    else if (activeAdminTab === 'settings') renderAdminSettings(c);
  }

  function renderAdminOverview(c) {
    var stats = Store.computeStats(state);
    var cnt = { diajukan: 0, menunggu_ttd: 0 };
    state.requests.forEach(function (r) { if (r.status === 'diajukan') cnt.diajukan++; if (r.status === 'menunggu_ttd') cnt.menunggu_ttd++; });

    var byType = state.letter_types.map(function (lt) {
      var list = state.requests.filter(function (r) { return r.letter_type_id === lt.id; });
      return { code: lt.code, name: lt.name, total: list.length, done: list.filter(function (x) { return x.status === 'selesai'; }).length };
    });
    var maxT = Math.max.apply(null, [1].concat(byType.map(function (x) { return x.total; })));

    var dusuns = ['Dusun I', 'Dusun II', 'Dusun III', 'Dusun IV', 'Dusun V'].map(function (d) {
      return { dusun: d, total: state.residents.filter(function (r) { return r.dusun === d; }).length };
    });
    var maxD = Math.max.apply(null, [1].concat(dusuns.map(function (x) { return x.total; })));

    c.innerHTML = '<div class="kpi-grid">' +
      '<div class="kpi-card"><span>Total Permohonan</span><strong>' + stats.total_requests + '</strong></div>' +
      '<div class="kpi-card"><span>Baru Diajukan</span><strong style="color:var(--info);">' + cnt.diajukan + '</strong></div>' +
      '<div class="kpi-card"><span>Menunggu TTD Kades</span><strong style="color:var(--accent);">' + cnt.menunggu_ttd + '</strong></div>' +
      '<div class="kpi-card"><span>Selesai / Terbit</span><strong style="color:var(--success);">' + stats.completed_requests + '</strong></div>' +
      '<div class="kpi-card"><span>Ketepatan SLA (' + stats.avg_completion_minutes + ' mnt)</span><strong>' + stats.on_time_rate + '%</strong></div></div>' +
      '<div class="admin-grid-2"><div class="card"><h4 style="margin:0 0 14px;">Distribusi Permohonan per Jenis Surat</h4>' +
      byType.map(function (t) { return '<div class="bar-row"><div class="bar-row-head"><span>' + esc(t.code) + ' — ' + esc(t.name) + '</span><strong>' + t.total + ' (' + t.done + ' selesai)</strong></div><div class="bar-track"><div class="bar-fill" style="width:' + Math.round((t.total / maxT) * 100) + '%"></div></div></div>'; }).join('') +
      '</div><div class="card"><h4 style="margin:0 0 14px;">Sebaran Data Penduduk (' + state.residents.length + ' Jiwa)</h4>' +
      dusuns.map(function (d) { return '<div class="bar-row"><div class="bar-row-head"><span>' + esc(d.dusun) + '</span><strong>' + d.total + ' Jiwa</strong></div><div class="bar-track"><div class="bar-fill" style="background:#198754;width:' + Math.round((d.total / maxD) * 100) + '%"></div></div></div>'; }).join('') +
      '</div></div>';
  }

  function renderAdminRequests(c) {
    var hint = currentUser.role === 'kades'
      ? '<strong>Panduan Kepala Desa:</strong> Klik <em>Menunggu TTD Kades</em> &rarr; klik <strong>Proses</strong> &rarr; klik <strong>Tandatangani Digital (TTE) &amp; Terbitkan Surat</strong>.'
      : '<strong>Panduan Operator Pelayanan:</strong> Klik <em>Perlu Verifikasi Operator</em> &rarr; klik <strong>Proses</strong> &rarr; klik <strong>Verifikasi &amp; Teruskan ke Kades</strong>.';

    c.innerHTML = '<div class="role-guide-banner">' + hint + '</div><div class="card">' +
      '<div class="quick-filter-pills" id="q-pills">' +
      '<button type="button" class="pill-filter active" data-qs="all">Semua</button>' +
      '<button type="button" class="pill-filter" data-qs="diajukan">Perlu Verifikasi Operator</button>' +
      '<button type="button" class="pill-filter" data-qs="menunggu_ttd">Menunggu TTD Kades</button>' +
      '<button type="button" class="pill-filter" data-qs="selesai">Selesai / Terbit</button>' +
      '<button type="button" class="pill-filter" data-qs="ditolak">Ditolak</button></div>' +
      '<div class="table-toolbar"><div class="table-filters"><input type="text" id="adm-req-q" placeholder="Cari Kode / No. Surat / Nama / NIK..." /></div></div>' +
      '<div id="adm-req-table"></div></div>';

    var curStatus = 'all';
    function draw() {
      var q = (document.getElementById('adm-req-q').value || '').trim().toLowerCase();
      var rows = state.requests.filter(function (r) {
        if (curStatus !== 'all' && r.status !== curStatus) return false;
        if (!q) return true;
        return r.tracking_code.toLowerCase().includes(q) || (r.letter_number || '').toLowerCase().includes(q) || r.applicant_name.toLowerCase().includes(q) || r.applicant_nik.includes(q);
      }).slice().reverse();

      var tb = document.getElementById('adm-req-table');
      if (!rows.length) { tb.innerHTML = '<p class="muted">Tidak ada permohonan sesuai filter.</p>'; return; }
      tb.innerHTML = '<div class="table-wrap"><table><thead><tr><th>Kode &amp; No. Surat</th><th>Pemohon</th><th>Jenis &amp; Keperluan</th><th>Status</th><th>Masuk</th><th>Aksi</th></tr></thead><tbody>' +
        rows.map(function (r) {
          var lt = state.letter_types.find(function (t) { return t.id === r.letter_type_id; }) || { name: '-' };
          return '<tr><td><strong>' + esc(r.tracking_code) + '</strong>' + (r.letter_number ? '<br/><small>No: <strong>' + esc(r.letter_number) + '</strong></small>' : '') + '</td>' +
            '<td><strong>' + esc(r.applicant_name) + '</strong><br/><small class="muted">' + esc(r.applicant_nik) + '</small></td>' +
            '<td><strong>' + esc(lt.name) + '</strong><br/><small class="muted">' + esc(r.purpose) + '</small></td>' +
            '<td>' + statusBadge(r.status) + '</td><td><small>' + Store.formatDateTime(r.submitted_at) + '</small></td>' +
            '<td><div class="action-group"><button class="btn btn-primary btn-sm" data-proc="' + r.id + '">Proses</button><button class="btn btn-outline btn-sm" data-prn="' + esc(r.tracking_code) + '">Cetak</button></div></td></tr>';
        }).join('') + '</tbody></table></div>';

      tb.querySelectorAll('[data-proc]').forEach(function (b) { b.onclick = function () { openProcessModal(Number(b.dataset.proc)); }; });
      tb.querySelectorAll('[data-prn]').forEach(function (b) { b.onclick = function () { openPrintPreview(b.dataset.prn); }; });
    }

    c.querySelectorAll('#q-pills .pill-filter').forEach(function (p) {
      p.onclick = function () {
        curStatus = p.dataset.qs;
        c.querySelectorAll('#q-pills .pill-filter').forEach(function (x) { x.classList.toggle('active', x === p); });
        draw();
      };
    });
    document.getElementById('adm-req-q').oninput = draw;
    draw();
  }

  function openProcessModal(id) {
    var r = state.requests.find(function (x) { return x.id === id; });
    if (!r) return;
    var lt = state.letter_types.find(function (t) { return t.id === r.letter_type_id; }) || { name: 'Surat', classification_code: '470' };
    var canApprove = ['kades', 'admin'].includes(currentUser.role);
    var snap = r.applicant_snapshot || {};

    document.getElementById('detail-modal-title').textContent = 'Detail & Proses ' + r.tracking_code;
    var formRows = Object.keys(r.form_data || {}).map(function (k) {
      return '<tr><td class="muted">' + esc(k.replace(/_/g, ' ')) + '</td><td><strong>' + esc(r.form_data[k]) + '</strong></td></tr>';
    }).join('');
    var logsHtml = (r.logs || []).map(function (l) {
      return '<div class="timeline-item"><div><strong>' + esc(l.action) + '</strong> — <span class="muted">' + esc(l.actor_name) + '</span></div><div><time>' + Store.formatDateTime(l.created_at) + '</time></div><div class="muted" style="font-size:13px;">' + esc(l.notes) + '</div></div>';
    }).join('');

    document.getElementById('detail-modal-body').innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;"><div><h4 style="margin:0;">' + esc(lt.name) + '</h4><small class="muted">Keperluan: ' + esc(r.purpose) + '</small></div>' + statusBadge(r.status) + '</div>' +
      '<div class="form-row-2" style="margin-bottom:12px;"><div class="card" style="padding:12px;"><strong style="color:var(--primary);font-size:13px;">Biodata Pemohon</strong><table>' +
      '<tr><td class="muted">Nama</td><td><strong>' + esc(r.applicant_name) + '</strong></td></tr><tr><td class="muted">NIK</td><td>' + esc(r.applicant_nik) + '</td></tr>' +
      '<tr><td class="muted">Alamat</td><td>' + esc(snap.address || '-') + ', ' + esc(snap.dusun || '') + '</td></tr></table></div>' +
      '<div class="card" style="padding:12px;"><strong style="color:var(--primary);font-size:13px;">Isian Khusus</strong><table>' + (formRows || '<tr><td class="muted">-</td></tr>') + '</table></div></div>' +
      (r.status !== 'selesai' && r.status !== 'ditolak'
        ? '<div class="card" style="background:var(--surface-soft);margin-bottom:12px;"><div class="form-group"><label>Catatan Proses / Alasan Penolakan</label><textarea id="proc-notes" rows="2" placeholder="Catatan verifikasi atau alasan penolakan..."></textarea></div><div class="action-group">' +
          (['diajukan', 'diverifikasi'].includes(r.status) ? '<button type="button" class="btn btn-primary btn-sm" id="btn-do-verify">Verifikasi &amp; Teruskan ke Kades</button>' : '') +
          (canApprove ? '<button type="button" class="btn btn-success btn-sm" id="btn-do-approve">Tandatangani Digital (TTE) &amp; Terbitkan Surat</button>' : '<span class="muted" style="font-size:12px;">TTD Digital dilakukan oleh Kepala Desa / Admin.</span>') +
          '<button type="button" class="btn btn-danger btn-sm" id="btn-do-reject">Tolak</button>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-do-preview">Pratinjau A4</button></div></div>'
        : '<div style="display:flex;justify-content:space-between;align-items:center;background:var(--primary-light);padding:12px;border-radius:8px;margin-bottom:12px;"><div>' +
          (r.status === 'selesai' ? '<strong>No. Surat: ' + esc(r.letter_number) + '</strong> • Token: <code>' + esc(r.verification_token) + '</code>' : '<strong>Ditolak:</strong> ' + esc(r.rejection_reason)) +
          '</div><button type="button" class="btn btn-primary btn-sm" id="btn-do-preview">Cetak Surat A4</button></div>') +
      '<strong style="font-size:13.5px;color:var(--primary);">Jejak Audit</strong><div class="timeline">' + logsHtml + '</div>';

    openModal('modal-detail');

    document.getElementById('btn-do-preview').onclick = function () { openPrintPreview(r.tracking_code); };
    var vBtn = document.getElementById('btn-do-verify');
    if (vBtn) vBtn.onclick = function () {
      var now = Store.nowSql();
      var notes = document.getElementById('proc-notes').value.trim() || 'Data & berkas dinyatakan lengkap. Diteruskan ke Kepala Desa.';
      r.status = 'menunggu_ttd';
      r.verified_at = r.verified_at || now;
      r.logs.push({ actor_name: currentUser.full_name, actor_role: currentUser.role, action: 'Diverifikasi & Diteruskan ke Kades', status_after: 'menunggu_ttd', notes: notes, created_at: now });
      Store.saveState(state);
      closeModal('modal-detail');
      showToast('Berkas diverifikasi dan diteruskan ke Kepala Desa.', 'success');
      refreshAllPublic();
      renderAdminTab();
    };
    var aBtn = document.getElementById('btn-do-approve');
    if (aBtn) aBtn.onclick = function () {
      var now = Store.nowSql();
      var notes = document.getElementById('proc-notes').value.trim();
      r.letter_number = r.letter_number || Store.allocateLetterNumber(state, lt.classification_code);
      r.status = 'selesai';
      r.verified_at = r.verified_at || now;
      r.approved_at = now;
      r.completed_at = now;
      r.signer_name = currentUser.role === 'kades' ? currentUser.full_name : state.settings.kades_name;
      r.signer_title = state.settings.kades_title;
      r.logs.push({ actor_name: currentUser.full_name, actor_role: currentUser.role, action: 'Disetujui & Ditandatangani Digital (TTE)', status_after: 'selesai', notes: notes || ('Nomor surat ' + r.letter_number + ' terbit dengan QR TTE & Barcode 1D.'), created_at: now });
      Store.saveState(state);
      closeModal('modal-detail');
      showToast('Surat resmi terbit! Nomor: ' + r.letter_number, 'success');
      refreshAllPublic();
      renderAdminTab();
    };
    var rBtn = document.getElementById('btn-do-reject');
    if (rBtn) rBtn.onclick = function () {
      var reason = document.getElementById('proc-notes').value.trim();
      if (!reason) return showToast('Wajib isi alasan penolakan terlebih dahulu.', 'error');
      var now = Store.nowSql();
      r.status = 'ditolak';
      r.rejection_reason = reason;
      r.logs.push({ actor_name: currentUser.full_name, actor_role: currentUser.role, action: 'Permohonan Ditolak', status_after: 'ditolak', notes: reason, created_at: now });
      Store.saveState(state);
      closeModal('modal-detail');
      showToast('Permohonan ditolak dengan catatan.', 'success');
      refreshAllPublic();
      renderAdminTab();
    };
  }

  function renderAdminResidents(c) {
    c.innerHTML = '<div class="card"><div class="table-toolbar"><div class="table-filters">' +
      '<input type="text" id="res-q" placeholder="Cari NIK / KK / Nama..." />' +
      '<select id="res-d"><option value="all">Semua Dusun</option><option>Dusun I</option><option>Dusun II</option><option>Dusun III</option><option>Dusun IV</option><option>Dusun V</option></select>' +
      '</div><button class="btn btn-primary btn-sm" id="btn-add-res">+ Tambah Penduduk</button></div><div id="res-tbl"></div></div>';

    function draw() {
      var q = (document.getElementById('res-q').value || '').trim().toLowerCase();
      var d = document.getElementById('res-d').value;
      var rows = state.residents.filter(function (r) {
        return (d === 'all' || r.dusun === d) && (!q || r.nik.includes(q) || r.no_kk.includes(q) || r.full_name.toLowerCase().includes(q));
      });
      document.getElementById('res-tbl').innerHTML = '<div class="table-wrap"><table><thead><tr><th>NIK &amp; KK</th><th>Nama</th><th>L/P &amp; TTL</th><th>Pekerjaan</th><th>Dusun</th><th>Aksi</th></tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr><td><strong>' + esc(r.nik) + '</strong><br/><small class="muted">KK: ' + esc(r.no_kk) + '</small></td><td><strong>' + esc(r.full_name) + '</strong></td><td>' + esc(r.gender) + '<br/><small class="muted">' + esc(r.birth_place) + ', ' + esc(r.birth_date) + '</small></td><td>' + esc(r.occupation) + '</td><td><strong>' + esc(r.dusun) + '</strong><br/><small class="muted">' + esc(r.address) + '</small></td><td><button class="btn btn-danger btn-sm" data-delr="' + r.id + '">Hapus</button></td></tr>';
        }).join('') + '</tbody></table></div>';
      document.querySelectorAll('[data-delr]').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Hapus data penduduk ini?')) return;
          state.residents = state.residents.filter(function (x) { return x.id !== Number(b.dataset.delr); });
          Store.saveState(state);
          draw();
          showToast('Data penduduk dihapus.', 'success');
        };
      });
    }
    document.getElementById('res-q').oninput = draw;
    document.getElementById('res-d').onchange = draw;
    document.getElementById('btn-add-res').onclick = function () {
      document.getElementById('detail-modal-title').textContent = 'Tambah Penduduk Baru';
      document.getElementById('detail-modal-body').innerHTML = '<form id="f-new-res">' +
        '<div class="form-row-2"><div class="form-group"><label>NIK (16 Digit)*</label><input type="text" id="nr-nik" maxlength="16" required /></div><div class="form-group"><label>No. KK (16 Digit)*</label><input type="text" id="nr-kk" maxlength="16" required /></div></div>' +
        '<div class="form-row-2"><div class="form-group"><label>Nama Lengkap*</label><input type="text" id="nr-name" required /></div><div class="form-group"><label>Pekerjaan*</label><input type="text" id="nr-job" value="Petani" required /></div></div>' +
        '<div class="form-row-3"><div class="form-group"><label>Tempat Lahir*</label><input type="text" id="nr-bp" value="Sei Beluru" required /></div><div class="form-group"><label>Tgl Lahir*</label><input type="date" id="nr-bd" required /></div><div class="form-group"><label>Dusun*</label><select id="nr-d"><option>Dusun I</option><option>Dusun II</option><option>Dusun III</option><option>Dusun IV</option><option>Dusun V</option></select></div></div>' +
        '<div class="form-group"><label>Alamat*</label><input type="text" id="nr-addr" required /></div><button type="submit" class="btn btn-primary">Simpan Penduduk</button></form>';
      openModal('modal-detail');
      document.getElementById('f-new-res').onsubmit = function (e) {
        e.preventDefault();
        var nik = document.getElementById('nr-nik').value.replace(/\D/g, '');
        if (nik.length !== 16) return showToast('NIK harus 16 digit.', 'error');
        state.residents.push({
          id: state.nextIds.resident++, nik: nik, no_kk: document.getElementById('nr-kk').value.replace(/\D/g, ''),
          full_name: document.getElementById('nr-name').value.trim(), occupation: document.getElementById('nr-job').value.trim(),
          birth_place: document.getElementById('nr-bp').value.trim(), birth_date: document.getElementById('nr-bd').value,
          gender: 'Laki-laki', religion: 'Islam', marital_status: 'Kawin', nationality: 'WNI',
          dusun: document.getElementById('nr-d').value, address: document.getElementById('nr-addr').value.trim(), phone: ''
        });
        Store.saveState(state);
        closeModal('modal-detail');
        draw();
        showToast('Penduduk baru ditambahkan.', 'success');
      };
    };
    draw();
  }

  function renderAdminTypes(c) {
    c.innerHTML = '<div class="card"><h4 style="margin:0 0 12px;">Master Jenis Surat &amp; Standar SLA</h4><div class="table-wrap"><table><thead><tr><th>Kode</th><th>Nama Surat</th><th>Klasifikasi</th><th>SLA</th><th>Persyaratan</th></tr></thead><tbody>' +
      state.letter_types.map(function (lt) {
        return '<tr><td><strong>' + esc(lt.code) + '</strong></td><td><strong>' + esc(lt.name) + '</strong></td><td>' + esc(lt.classification_code) + '</td><td>' + esc(lt.sla_label) + '</td><td><small>' + lt.requirements.map(esc).join(', ') + '</small></td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }

  function renderAdminAnnouncements(c) {
    c.innerHTML = '<div class="admin-grid-2"><div class="card"><h4 style="margin:0 0 12px;">Tambah Pengumuman</h4><form id="f-ann"><div class="form-group"><label>Judul*</label><input type="text" id="an-t" required /></div><div class="form-group"><label>Isi*</label><textarea id="an-c" rows="3" required></textarea></div><button type="submit" class="btn btn-primary">Terbitkan</button></form></div>' +
      '<div class="card"><h4 style="margin:0 0 12px;">Daftar Pengumuman</h4>' +
      state.announcements.map(function (a) { return '<div style="border-bottom:1px solid var(--border);padding:8px 0;"><strong>' + esc(a.title) + '</strong><p class="muted" style="margin:4px 0 0;font-size:13px;">' + esc(a.content) + '</p></div>'; }).join('') + '</div></div>';
    document.getElementById('f-ann').onsubmit = function (e) {
      e.preventDefault();
      state.announcements.unshift({ id: state.nextIds.announcement++, title: document.getElementById('an-t').value.trim(), content: document.getElementById('an-c').value.trim(), category: 'Informasi' });
      Store.saveState(state);
      refreshAllPublic();
      renderAdminAnnouncements(c);
      showToast('Pengumuman diterbitkan.', 'success');
    };
  }

  function renderAdminAudit(c) {
    var allLogs = [];
    state.requests.forEach(function (r) {
      (r.logs || []).forEach(function (l) {
        allLogs.push({ tracking_code: r.tracking_code, letter_number: r.letter_number, actor_name: l.actor_name, actor_role: l.actor_role, action: l.action, status_after: l.status_after, notes: l.notes, created_at: l.created_at });
      });
    });
    allLogs.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
    c.innerHTML = '<div class="card"><h4 style="margin:0 0 12px;">Log Audit Akuntabilitas Layanan</h4><div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Kode</th><th>Petugas</th><th>Tindakan</th><th>Status</th><th>Catatan</th></tr></thead><tbody>' +
      allLogs.map(function (l) {
        return '<tr><td><small>' + Store.formatDateTime(l.created_at) + '</small></td><td><strong>' + esc(l.tracking_code) + '</strong></td><td>' + esc(l.actor_name) + '</td><td><strong>' + esc(l.action) + '</strong></td><td>' + statusBadge(l.status_after) + '</td><td><small>' + esc(l.notes) + '</small></td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }

  function renderAdminSettings(c) {
    var s = state.settings;
    c.innerHTML = '<div class="card"><h4 style="margin:0 0 14px;">Profil Pemerintah Desa &amp; Penandatangan TTE</h4><form id="f-set">' +
      '<div class="form-row-3"><div class="form-group"><label>Nama Desa</label><input type="text" name="village_name" value="' + esc(s.village_name) + '" /></div><div class="form-group"><label>Kecamatan</label><input type="text" name="district_name" value="' + esc(s.district_name) + '" /></div><div class="form-group"><label>Kabupaten</label><input type="text" name="regency_name" value="' + esc(s.regency_name) + '" /></div></div>' +
      '<div class="form-row-3"><div class="form-group"><label>Nama Kepala Desa</label><input type="text" name="kades_name" value="' + esc(s.kades_name) + '" /></div><div class="form-group"><label>Jabatan</label><input type="text" name="kades_title" value="' + esc(s.kades_title) + '" /></div><div class="form-group"><label>NIP / NRPD</label><input type="text" name="kades_nip" value="' + esc(s.kades_nip) + '" /></div></div>' +
      '<div class="form-row-2"><div class="form-group"><label>Alamat Kantor</label><input type="text" name="office_address" value="' + esc(s.office_address) + '" /></div><div class="form-group"><label>Domain Portal</label><input type="text" name="site_domain" value="' + esc(s.site_domain) + '" /></div></div>' +
      '<button type="submit" class="btn btn-primary">Simpan Pengaturan</button></form></div>';
    document.getElementById('f-set').onsubmit = function (e) {
      e.preventDefault();
      new FormData(e.target).forEach(function (v, k) { state.settings[k] = String(v).trim(); });
      Store.saveState(state);
      refreshAllPublic();
      showToast('Pengaturan desa tersimpan.', 'success');
    };
  }

  function syncAuthUI() {
    var area = document.getElementById('nav-auth-area');
    var navW = document.getElementById('nav-warga-btn');
    var navA = document.getElementById('nav-admin-btn');
    if (!currentUser) {
      navW.classList.add('hidden');
      navA.classList.add('hidden');
      area.innerHTML = '<button class="btn btn-outline btn-sm" id="btn-open-login">Masuk / Login</button>';
      document.getElementById('btn-open-login').onclick = function () { openModal('modal-auth'); };
      return;
    }
    var isStaff = ['admin', 'kades', 'operator'].includes(currentUser.role);
    navW.classList.toggle('hidden', isStaff || !currentUser.nik);
    navA.classList.toggle('hidden', !isStaff);
    area.innerHTML = '<div class="user-pill"><span><strong>' + esc(currentUser.full_name) + '</strong> (' + esc(currentUser.role.toUpperCase()) + ')</span><button class="btn btn-outline btn-sm" id="btn-logout" style="padding:3px 9px;font-size:12px;">Keluar</button></div>';
    document.getElementById('btn-logout').onclick = function () {
      currentUser = null;
      Store.setSession(null);
      syncAuthUI();
      navigate('beranda');
      showToast('Anda telah keluar.', 'info');
    };
  }

  // --- Wire Events ---
  document.querySelectorAll('[data-view]').forEach(function (b) { b.onclick = function () { navigate(b.dataset.view); }; });
  document.querySelectorAll('[data-goto]').forEach(function (b) { b.onclick = function () { navigate(b.dataset.goto); }; });
  document.querySelectorAll('[data-nav]').forEach(function (el) { el.onclick = function (e) { e.preventDefault(); navigate(el.dataset.nav); }; });
  document.querySelectorAll('[data-close-modal]').forEach(function (b) { b.onclick = function () { closeModal(b.dataset.closeModal); }; });
  document.querySelectorAll('.modal-backdrop').forEach(function (bg) { bg.onclick = function (e) { if (e.target === bg) bg.classList.add('hidden'); }; });

  document.getElementById('btn-open-help').onclick = function () { openModal('modal-help'); };
  document.getElementById('btn-trigger-print').onclick = function () { window.print(); };
  document.getElementById('wizard-type-search').oninput = function (e) { renderWizardList(e.target.value); };

  document.querySelectorAll('[data-demo-resident]').forEach(function (b) {
    b.onclick = function () {
      var parts = b.dataset.demoResident.split('|');
      document.getElementById('req-nik').value = parts[0];
      document.getElementById('req-birth-date').value = parts[1];
      document.getElementById('btn-autofill-nik').click();
    };
  });

  document.getElementById('btn-autofill-nik').onclick = function () {
    var nik = document.getElementById('req-nik').value.replace(/\D/g, '');
    var dob = document.getElementById('req-birth-date').value;
    var fb = document.getElementById('autofill-feedback');
    if (nik.length !== 16) { fb.textContent = 'Masukkan NIK 16 digit yang valid.'; return; }
    var res = state.residents.find(function (r) { return r.nik === nik; });
    if (!res) { fb.textContent = 'NIK belum terdaftar di data induk. Silakan isi biodata manual.'; return; }
    if (dob && res.birth_date !== dob) { fb.textContent = 'Tanggal lahir tidak cocok dengan data kependudukan.'; return; }
    applyResident(res);
    fb.textContent = 'Biodata terisi otomatis: ' + res.full_name + ' (' + res.dusun + ').';
    showToast('Biodata penduduk terisi otomatis!', 'success');
  };

  document.getElementById('request-form').onsubmit = function (e) {
    e.preventDefault();
    var nik = document.getElementById('req-nik').value.replace(/\D/g, '');
    if (nik.length !== 16) return showToast('NIK harus 16 digit angka.', 'error');
    var ltId = Number(document.getElementById('req-letter-type-id').value);
    var lt = state.letter_types.find(function (t) { return t.id === ltId; });
    var dyn = {};
    document.querySelectorAll('[data-dyn]').forEach(function (el) { dyn[el.dataset.dyn] = el.value; });
    var files = [];
    var fIn = document.getElementById('req-attachments');
    for (var i = 0; i < fIn.files.length; i++) files.push({ original_name: fIn.files[i].name });

    var now = Store.nowSql();
    var tracking = Store.generateTrackingCode();
    var snap = {
      nik: nik, no_kk: document.getElementById('req-kk').value.trim() || '-',
      full_name: document.getElementById('req-name').value.trim(),
      birth_place: document.getElementById('req-birth-place').value.trim(),
      birth_date: document.getElementById('req-birth-date').value,
      gender: document.getElementById('req-gender').value,
      religion: document.getElementById('req-religion').value,
      marital_status: document.getElementById('req-marital').value,
      occupation: document.getElementById('req-occupation').value.trim(),
      phone: document.getElementById('req-phone').value.trim(),
      dusun: document.getElementById('req-dusun').value,
      address: document.getElementById('req-address').value.trim(),
      nationality: 'WNI'
    };

    var newReq = {
      id: state.nextIds.request++, tracking_code: tracking, letter_number: null, letter_type_id: ltId,
      applicant_nik: nik, applicant_name: snap.full_name, applicant_phone: snap.phone,
      applicant_snapshot: snap, purpose: document.getElementById('req-purpose').value.trim(),
      form_data: dyn, attachments: files, status: 'diajukan', priority: document.getElementById('req-priority').value,
      rejection_reason: null, signer_name: null, signer_title: null, verification_token: Store.generateToken(),
      submitted_at: now, verified_at: null, approved_at: null, completed_at: null,
      logs: [{ actor_name: snap.full_name, actor_role: 'warga', action: 'Permohonan Diajukan', status_after: 'diajukan', notes: 'Pengajuan ' + lt.name + ' diterima sistem dengan kode ' + tracking + '.', created_at: now }]
    };
    state.requests.push(newReq);
    Store.saveState(state);

    var rec = document.getElementById('submission-receipt');
    rec.innerHTML = '<h3>Permohonan e-Surat Berhasil Dikirim!</h3><p>Simpan atau salin Kode Tracking berikut:</p><div class="receipt-code">' + esc(tracking) + '</div>' +
      '<p class="muted">Pemohon: <strong>' + esc(snap.full_name) + '</strong> • Jenis: <strong>' + esc(lt.name) + '</strong></p>' +
      '<div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;"><button type="button" class="btn btn-primary btn-sm" id="rc-track">Lacak Sekarang</button><button type="button" class="btn btn-secondary btn-sm" id="rc-copy">Salin Kode</button><button type="button" class="btn btn-outline btn-sm" id="rc-new">Ajukan Lagi</button></div>';
    rec.classList.remove('hidden');
    rec.scrollIntoView({ behavior: 'smooth', block: 'center' });
    document.getElementById('rc-track').onclick = function () { runTrack(tracking); navigate('lacak'); };
    document.getElementById('rc-copy').onclick = function () {
      if (navigator.clipboard) navigator.clipboard.writeText(tracking).catch(function () {});
      showToast('Kode ' + tracking + ' disalin!', 'success');
    };
    document.getElementById('rc-new').onclick = function () { rec.classList.add('hidden'); e.target.reset(); };
    showToast('Permohonan terkirim! Kode: ' + tracking, 'success');
    refreshAllPublic();
  };

  document.getElementById('track-form').onsubmit = function (e) { e.preventDefault(); runTrack(document.getElementById('track-query-input').value); };
  document.querySelectorAll('[data-track-sample]').forEach(function (b) { b.onclick = function () { runTrack(b.dataset.trackSample); }; });
  document.getElementById('hero-track-btn').onclick = function () {
    var q = document.getElementById('hero-track-input').value.trim();
    if (!q) return showToast('Masukkan Kode Tracking atau NIK.', 'error');
    runTrack(q); navigate('lacak');
  };

  document.getElementById('verify-form').onsubmit = function (e) { e.preventDefault(); runVerify(document.getElementById('verify-token-input').value); };
  document.querySelectorAll('[data-verify-sample]').forEach(function (b) { b.onclick = function () { runVerify(b.dataset.verifySample); }; });

  document.querySelectorAll('.demo-fill-btn').forEach(function (b) {
    b.onclick = function () {
      document.getElementById('login-username').value = b.dataset.u;
      document.getElementById('login-password').value = b.dataset.p;
    };
  });

  document.getElementById('login-form').onsubmit = function (e) {
    e.preventDefault();
    var u = document.getElementById('login-username').value.trim();
    var p = document.getElementById('login-password').value;
    var found = state.users.find(function (x) { return (x.username === u || x.nik === u) && x.password === p && x.is_active; });
    if (!found) return showToast('Username/NIK atau kata sandi salah.', 'error');
    currentUser = found;
    Store.setSession(found);
    closeModal('modal-auth');
    syncAuthUI();
    showToast('Selamat datang, ' + found.full_name + '!', 'success');
    navigate(['admin', 'kades', 'operator'].includes(found.role) ? 'admin' : 'warga');
  };

  document.querySelectorAll('#admin-tabs .tab-btn').forEach(function (b) {
    b.onclick = function () {
      activeAdminTab = b.dataset.adminTab;
      document.querySelectorAll('#admin-tabs .tab-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
      renderAdminTab();
    };
  });

  document.getElementById('btn-export-csv').onclick = function () { Store.exportCsv(state); showToast('File CSV diunduh.', 'success'); };
  document.getElementById('btn-reset-demo').onclick = function () {
    if (!confirm('Reset seluruh data kembali ke data awal demo PKM?')) return;
    state = Store.resetDemo();
    refreshAllPublic();
    renderAdminTab();
    showToast('Data demo berhasil direset.', 'success');
  };

  // Boot
  refreshAllPublic();
  syncAuthUI();
  var params = new URLSearchParams(window.location.search);
  if (params.get('verify')) { navigate('verifikasi'); runVerify(params.get('verify')); }
})();
