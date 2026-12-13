(function (global) {
  'use strict';

  var STORAGE_KEY = 'esurat_sei_beluru_pureweb_v1';
  var SESSION_KEY = 'esurat_sei_beluru_session_v1';

  var ROMAN_MONTHS = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
  var ID_MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

  function pad2(n) { return String(n).padStart(2, '0'); }

  function nowSql() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function formatIndonesianDate(dateInput) {
    var d = dateInput ? new Date(String(dateInput).replace(' ', 'T')) : new Date();
    if (isNaN(d.getTime())) return String(dateInput || '-');
    return pad2(d.getDate()) + ' ' + ID_MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }

  function formatDateTime(dt) {
    if (!dt) return '-';
    var d = new Date(String(dt).replace(' ', 'T'));
    if (isNaN(d.getTime())) return String(dt);
    return pad2(d.getDate()) + ' ' + ID_MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear() + ', ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' WIB';
  }

  function randHex(len) {
    var chars = '0123456789ABCDEF';
    var out = '';
    for (var i = 0; i < len; i++) out += chars[Math.floor(Math.random() * 16)];
    return out;
  }

  function createSeedState() {
    var residents = [
      { id: 1, nik: '1209061504900001', no_kk: '1209061001150001', full_name: 'Budi Santoso', birth_place: 'Sei Beluru', birth_date: '1990-04-15', gender: 'Laki-laki', religion: 'Islam', occupation: 'Wiraswasta', marital_status: 'Kawin', nationality: 'WNI', address: 'Jl. Besar Dusun I No. 14', dusun: 'Dusun I', phone: '085270112233' },
      { id: 2, nik: '1209066007940003', no_kk: '1209061204180002', full_name: 'Siti Rahmah Siregar', birth_place: 'Kisaran', birth_date: '1994-07-20', gender: 'Perempuan', religion: 'Islam', occupation: 'Pedagang', marital_status: 'Kawin', nationality: 'WNI', address: 'Jl. Melati Dusun II No. 08', dusun: 'Dusun II', phone: '085371223344' },
      { id: 3, nik: '1209060311010004', no_kk: '1209060509120007', full_name: 'Muhammad Rizky Pratama', birth_place: 'Sei Beluru', birth_date: '2001-11-03', gender: 'Laki-laki', religion: 'Islam', occupation: 'Mahasiswa', marital_status: 'Belum Kawin', nationality: 'WNI', address: 'Jl. Karya Dusun III No. 22', dusun: 'Dusun III', phone: '082167889900' },
      { id: 4, nik: '1209064802820005', no_kk: '1209061808080011', full_name: 'Nurhayati Panjaitan', birth_place: 'Meranti', birth_date: '1982-02-08', gender: 'Perempuan', religion: 'Islam', occupation: 'Petani / Pekebun', marital_status: 'Cerai Mati', nationality: 'WNI', address: 'Jl. Masjid Dusun IV No. 05', dusun: 'Dusun IV', phone: '081376554433' },
      { id: 5, nik: '1209062409870002', no_kk: '1209061110140009', full_name: 'Hendra Wijaya Manurung', birth_place: 'Pematangsiantar', birth_date: '1987-09-24', gender: 'Laki-laki', religion: 'Kristen', occupation: 'Karyawan Swasta', marital_status: 'Kawin', nationality: 'WNI', address: 'Jl. Sawit Dusun V No. 19', dusun: 'Dusun V', phone: '081260998877' },
      { id: 6, nik: '1209065205030006', no_kk: '1209060509120007', full_name: 'Putri Aulia Lestari', birth_place: 'Sei Beluru', birth_date: '2003-05-12', gender: 'Perempuan', religion: 'Islam', occupation: 'Pelajar/Mahasiswa', marital_status: 'Belum Kawin', nationality: 'WNI', address: 'Jl. Karya Dusun III No. 22', dusun: 'Dusun III', phone: '085296112200' },
      { id: 7, nik: '1209061908750001', no_kk: '1209060303050014', full_name: 'Darmawan Lubis', birth_place: 'Kisaran', birth_date: '1975-08-19', gender: 'Laki-laki', religion: 'Islam', occupation: 'Petani / Pekebun', marital_status: 'Kawin', nationality: 'WNI', address: 'Jl. Lintas Dusun I No. 41', dusun: 'Dusun I', phone: '081397445566' },
      { id: 8, nik: '1209066512980002', no_kk: '1209062201210003', full_name: 'Dewi Anggraini', birth_place: 'Sei Beluru', birth_date: '1998-12-25', gender: 'Perempuan', religion: 'Islam', occupation: 'Mengurus Rumah Tangga', marital_status: 'Kawin', nationality: 'WNI', address: 'Jl. Kenanga Dusun II No. 11', dusun: 'Dusun II', phone: '085277881122' },
      { id: 9, nik: '1209060706920008', no_kk: '1209061405190005', full_name: 'Andika Saputra', birth_place: 'Medan', birth_date: '1992-06-07', gender: 'Laki-laki', religion: 'Islam', occupation: 'Teknisi / Mekanik', marital_status: 'Kawin', nationality: 'WNI', address: 'Jl. Anggrek Dusun IV No. 17', dusun: 'Dusun IV', phone: '082274550011' },
      { id: 10, nik: '1209065001680001', no_kk: '1209060101040020', full_name: 'Maimunah Sitorus', birth_place: 'Meranti', birth_date: '1968-01-10', gender: 'Perempuan', religion: 'Islam', occupation: 'Buruh Harian Lepas', marital_status: 'Cerai Mati', nationality: 'WNI', address: 'Jl. Kebun Dusun V No. 03', dusun: 'Dusun V', phone: '085360009911' }
    ];

    var letter_types = [
      {
        id: 1, code: 'SKU', classification_code: '503', name: 'Surat Keterangan Usaha', category: 'Ekonomi & UMKM',
        description: 'Menerangkan kepemilikan dan legalitas usaha mikro/kecil warga Desa Sei Beluru untuk pengajuan KUR/perbankan maupun izin usaha.',
        sla_minutes: 20, sla_label: '± 20 Menit', is_active: true,
        requirements: ['Fotokopi KTP Elektronik', 'Fotokopi Kartu Keluarga (KK)', 'Foto lokasi/tempat usaha (opsional)'],
        form_schema: [
          { name: 'business_name', label: 'Nama Usaha', type: 'text', required: true, placeholder: 'Contoh: Warung Sembako Berkah' },
          { name: 'business_type', label: 'Bidang / Jenis Usaha', type: 'text', required: true, placeholder: 'Contoh: Perdagangan Eceran / Kuliner' },
          { name: 'business_address', label: 'Alamat Lokasi Usaha', type: 'text', required: true, placeholder: 'Contoh: Dusun I Desa Sei Beluru' },
          { name: 'business_duration', label: 'Lama Usaha Berjalan', type: 'text', required: true, placeholder: 'Contoh: 3 Tahun' }
        ]
      },
      {
        id: 2, code: 'SKTM', classification_code: '401', name: 'Surat Keterangan Tidak Mampu', category: 'Kesejahteraan Sosial',
        description: 'Keterangan kondisi ekonomi keluarga kurang mampu untuk beasiswa, KIP Kuliah, keringanan RS/BPJS, atau bantuan sosial.',
        sla_minutes: 25, sla_label: '± 25 Menit', is_active: true,
        requirements: ['Fotokopi KTP Elektronik', 'Fotokopi Kartu Keluarga (KK)', 'Surat Pengantar Kepala Dusun'],
        form_schema: [
          { name: 'monthly_income', label: 'Perkiraan Penghasilan / Bulan', type: 'select', required: true, options: ['< Rp 1.000.000', 'Rp 1.000.000 - Rp 1.500.000', 'Rp 1.500.000 - Rp 2.000.000'] },
          { name: 'dependents_count', label: 'Jumlah Tanggungan Keluarga', type: 'number', required: true, placeholder: 'Contoh: 4' },
          { name: 'target_institution', label: 'Instansi / Sekolah / RS Tujuan', type: 'text', required: true, placeholder: 'Contoh: Universitas Asahan / RSUD Kisaran' }
        ]
      },
      {
        id: 3, code: 'SKD', classification_code: '470', name: 'Surat Keterangan Domisili', category: 'Kependudukan',
        description: 'Menerangkan tempat tinggal/domisili resmi warga di wilayah Desa Sei Beluru untuk administrasi kerja atau perbankan.',
        sla_minutes: 15, sla_label: '± 15 Menit', is_active: true,
        requirements: ['Fotokopi KTP Elektronik', 'Fotokopi Kartu Keluarga (KK)'],
        form_schema: [
          { name: 'domicile_address', label: 'Alamat Domisili Saat Ini', type: 'text', required: true, placeholder: 'Jl. / Dusun tempat tinggal saat ini' },
          { name: 'stay_duration', label: 'Lama Berdomisili', type: 'text', required: true, placeholder: 'Contoh: 5 Tahun' },
          { name: 'residence_status', label: 'Status Tempat Tinggal', type: 'select', required: true, options: ['Milik Sendiri', 'Milik Orang Tua', 'Sewa / Kontrak', 'Menumpang'] }
        ]
      },
      {
        id: 4, code: 'SKBM', classification_code: '474.2', name: 'Surat Keterangan Belum Menikah', category: 'Kependudukan & Nikah',
        description: 'Surat pernyataan status belum pernah menikah untuk melamar kerja, seleksi kedinasan, atau pengantar KUA.',
        sla_minutes: 20, sla_label: '± 20 Menit', is_active: true,
        requirements: ['Fotokopi KTP Elektronik', 'Fotokopi Kartu Keluarga (KK)', 'Fotokopi Akta Kelahiran'],
        form_schema: [
          { name: 'partner_name', label: 'Nama Calon Pasangan (jika untuk KUA)', type: 'text', required: false, placeholder: 'Kosongkan jika untuk melamar kerja' }
        ]
      },
      {
        id: 5, code: 'SKP', classification_code: '471', name: 'Surat Pengantar KTP / KK / Pindah', category: 'Kependudukan',
        description: 'Surat pengantar resmi untuk pengurusan KTP-el baru/hilang, pembaruan Kartu Keluarga, atau pindah domisili.',
        sla_minutes: 15, sla_label: '± 15 Menit', is_active: true,
        requirements: ['Fotokopi Kartu Keluarga (KK)', 'KTP Lama / Surat Kehilangan Polisi (jika hilang)'],
        form_schema: [
          { name: 'service_subtype', label: 'Jenis Pengurusan Dokumen', type: 'select', required: true, options: ['Perekaman / Cetak KTP-el Baru', 'Penggantian KTP Rusak / Hilang', 'Pembaruan / Pecah Kartu Keluarga', 'Surat Pengantar Pindah Keluar'] },
          { name: 'additional_notes', label: 'Keterangan Tambahan', type: 'text', required: false, placeholder: 'Contoh: Penambahan anggota keluarga baru' }
        ]
      },
      {
        id: 6, code: 'SKCK-P', classification_code: '331', name: 'Surat Pengantar SKCK', category: 'Ketertiban & Umum',
        description: 'Surat pengantar kelakuan baik dari desa sebagai syarat pembuatan SKCK di Polsek Meranti atau Polres Asahan.',
        sla_minutes: 15, sla_label: '± 15 Menit', is_active: true,
        requirements: ['Fotokopi KTP Elektronik', 'Fotokopi Kartu Keluarga (KK)', 'Pas Foto 4x6 (saat ke Polsek/Polres)'],
        form_schema: [
          { name: 'police_station', label: 'Kepolisian Tujuan', type: 'select', required: true, options: ['Polsek Meranti', 'Polres Asahan', 'Polda Sumatera Utara'] }
        ]
      },
      {
        id: 7, code: 'SKL', classification_code: '474.1', name: 'Surat Keterangan Kelahiran', category: 'Catatan Sipil',
        description: 'Surat keterangan peristiwa kelahiran anak di Desa Sei Beluru sebagai dasar pengurusan Akta Kelahiran.',
        sla_minutes: 30, sla_label: '± 30 Menit', is_active: true,
        requirements: ['Surat Keterangan Lahir dari Bidan/RS', 'Fotokopi KTP Orang Tua', 'Fotokopi Buku Nikah & KK'],
        form_schema: [
          { name: 'child_name', label: 'Nama Lengkap Anak', type: 'text', required: true, placeholder: 'Nama lengkap bayi/anak' },
          { name: 'child_gender', label: 'Jenis Kelamin Anak', type: 'select', required: true, options: ['Laki-laki', 'Perempuan'] },
          { name: 'child_birth_date', label: 'Tanggal Lahir Anak', type: 'date', required: true },
          { name: 'child_birth_place', label: 'Tempat Lahir Anak', type: 'text', required: true, placeholder: 'Contoh: Desa Sei Beluru' },
          { name: 'father_name', label: 'Nama Ayah Kandung', type: 'text', required: true, placeholder: 'Nama ayah sesuai KTP' },
          { name: 'mother_name', label: 'Nama Ibu Kandung', type: 'text', required: true, placeholder: 'Nama ibu sesuai KTP' }
        ]
      },
      {
        id: 8, code: 'SKK', classification_code: '474.3', name: 'Surat Keterangan Kematian', category: 'Catatan Sipil',
        description: 'Surat keterangan peristiwa kematian warga untuk pengurusan Akta Kematian, BPJS, atau administrasi ahli waris.',
        sla_minutes: 30, sla_label: '± 30 Menit', is_active: true,
        requirements: ['Fotokopi KTP & KK Almarhum/ah', 'Fotokopi KTP Pelapor', 'Surat Keterangan RS/Bidan (jika ada)'],
        form_schema: [
          { name: 'deceased_name', label: 'Nama Almarhum / Almarhumah', type: 'text', required: true, placeholder: 'Nama lengkap sesuai KTP' },
          { name: 'death_date', label: 'Tanggal Meninggal Dunia', type: 'date', required: true },
          { name: 'death_place', label: 'Tempat Meninggal', type: 'text', required: true, placeholder: 'Contoh: Rumah Duka Dusun IV' },
          { name: 'death_cause', label: 'Sebab Kematian', type: 'text', required: true, placeholder: 'Contoh: Sakit / Usia Lanjut' },
          { name: 'reporter_relation', label: 'Hubungan Pelapor', type: 'text', required: true, placeholder: 'Contoh: Anak Kandung / Istri' }
        ]
      }
    ];

    var requests = [
      {
        id: 1, tracking_code: 'SB-20261205-A1B2', letter_number: '503/001/SB/XII/2026', letter_type_id: 1,
        applicant_nik: '1209061504900001', applicant_name: 'Budi Santoso', applicant_phone: '085270112233',
        applicant_snapshot: residents[0], purpose: 'Pengajuan Kredit Usaha Rakyat (KUR) BRI Unit Meranti',
        form_data: { business_name: 'UD. Berkah Sawit & Sembako', business_type: 'Perdagangan Hasil Pertanian & Sembako', business_address: 'Jl. Besar Dusun I No. 14, Desa Sei Beluru', business_duration: '4 Tahun' },
        attachments: [{ original_name: 'KTP & KK Terverifikasi' }],
        status: 'selesai', priority: 'normal', rejection_reason: null,
        signer_name: 'Suryadi, S.Pd.', signer_title: 'Kepala Desa Sei Beluru',
        verification_token: 'VRF-SB-8F29A10C4E',
        submitted_at: '2026-12-05 09:10:00', verified_at: '2026-12-05 09:18:00', approved_at: '2026-12-05 09:26:00', completed_at: '2026-12-05 09:26:00',
        logs: [
          { actor_name: 'Budi Santoso', actor_role: 'warga', action: 'Permohonan Diajukan', status_after: 'diajukan', notes: 'Warga mengajukan Surat Keterangan Usaha melalui portal e-Surat Desa.', created_at: '2026-12-05 09:10:00' },
          { actor_name: 'Rina Kartika Sari, A.Md.', actor_role: 'operator', action: 'Berkas Diverifikasi', status_after: 'diverifikasi', notes: 'NIK dan data usaha sesuai catatan Dusun I. Diteruskan untuk TTD Kepala Desa.', created_at: '2026-12-05 09:18:00' },
          { actor_name: 'Suryadi, S.Pd.', actor_role: 'kades', action: 'Disetujui & Diterbitkan', status_after: 'selesai', notes: 'Nomor surat 503/001/SB/XII/2026 diterbitkan dengan QR TTE resmi.', created_at: '2026-12-05 09:26:00' }
        ]
      },
      {
        id: 2, tracking_code: 'SB-20261206-C3D4', letter_number: '401/002/SB/XII/2026', letter_type_id: 2,
        applicant_nik: '1209060311010004', applicant_name: 'Muhammad Rizky Pratama', applicant_phone: '082167889900',
        applicant_snapshot: residents[2], purpose: 'Persyaratan Beasiswa KIP Kuliah Semester Genap',
        form_data: { monthly_income: '< Rp 1.000.000', dependents_count: '4', target_institution: 'Universitas Asahan (UNA)' },
        attachments: [{ original_name: 'Pengantar Kadus III Terlampir' }],
        status: 'selesai', priority: 'segera', rejection_reason: null,
        signer_name: 'Suryadi, S.Pd.', signer_title: 'Kepala Desa Sei Beluru',
        verification_token: 'VRF-SB-4A77D21E9B',
        submitted_at: '2026-12-06 10:05:00', verified_at: '2026-12-06 10:15:00', approved_at: '2026-12-06 10:25:00', completed_at: '2026-12-06 10:25:00',
        logs: [
          { actor_name: 'Muhammad Rizky Pratama', actor_role: 'warga', action: 'Permohonan Diajukan', status_after: 'diajukan', notes: 'Permohonan SKTM untuk beasiswa KIP Kuliah.', created_at: '2026-12-06 10:05:00' },
          { actor_name: 'Rina Kartika Sari, A.Md.', actor_role: 'operator', action: 'Berkas Diverifikasi', status_after: 'diverifikasi', notes: 'Data DTKS dan keterangan Kadus III valid.', created_at: '2026-12-06 10:15:00' },
          { actor_name: 'Suryadi, S.Pd.', actor_role: 'kades', action: 'Disetujui & Diterbitkan', status_after: 'selesai', notes: 'Surat ditandatangani elektronik dan siap dicetak warga.', created_at: '2026-12-06 10:25:00' }
        ]
      },
      {
        id: 3, tracking_code: 'SB-20261208-E5F6', letter_number: null, letter_type_id: 3,
        applicant_nik: '1209066007940003', applicant_name: 'Siti Rahmah Siregar', applicant_phone: '085371223344',
        applicant_snapshot: residents[1], purpose: 'Administrasi Pembukaan Rekening Bank Sumut',
        form_data: { domicile_address: 'Jl. Melati Dusun II No. 08, Desa Sei Beluru', stay_duration: '6 Tahun', residence_status: 'Milik Sendiri' },
        attachments: [{ original_name: 'KTP & KK sesuai data kependudukan' }],
        status: 'menunggu_ttd', priority: 'normal', rejection_reason: null,
        signer_name: null, signer_title: null, verification_token: 'VRF-SB-9C11E30F22',
        submitted_at: '2026-12-08 08:30:00', verified_at: '2026-12-08 08:42:00', approved_at: null, completed_at: null,
        logs: [
          { actor_name: 'Siti Rahmah Siregar', actor_role: 'warga', action: 'Permohonan Diajukan', status_after: 'diajukan', notes: 'Pengajuan Surat Keterangan Domisili.', created_at: '2026-12-08 08:30:00' },
          { actor_name: 'Rina Kartika Sari, A.Md.', actor_role: 'operator', action: 'Diteruskan ke Kepala Desa', status_after: 'menunggu_ttd', notes: 'Verifikasi NIK & alamat Dusun II selesai. Menunggu TTD Kepala Desa.', created_at: '2026-12-08 08:42:00' }
        ]
      },
      {
        id: 4, tracking_code: 'SB-20261208-G7H8', letter_number: null, letter_type_id: 6,
        applicant_nik: '1209065205030006', applicant_name: 'Putri Aulia Lestari', applicant_phone: '085296112200',
        applicant_snapshot: residents[5], purpose: 'Melamar Pekerjaan Administrasi Perkantoran',
        form_data: { police_station: 'Polres Asahan' }, attachments: [],
        status: 'diverifikasi', priority: 'normal', rejection_reason: null,
        signer_name: null, signer_title: null, verification_token: 'VRF-SB-7B40A91D15',
        submitted_at: '2026-12-08 09:15:00', verified_at: '2026-12-08 09:22:00', approved_at: null, completed_at: null,
        logs: [
          { actor_name: 'Putri Aulia Lestari', actor_role: 'warga', action: 'Permohonan Diajukan', status_after: 'diajukan', notes: 'Permohonan Surat Pengantar SKCK.', created_at: '2026-12-08 09:15:00' },
          { actor_name: 'Rina Kartika Sari, A.Md.', actor_role: 'operator', action: 'Berkas Diverifikasi', status_after: 'diverifikasi', notes: 'Identitas pemohon tervalidasi di database penduduk Desa Sei Beluru.', created_at: '2026-12-08 09:22:00' }
        ]
      },
      {
        id: 5, tracking_code: 'SB-20261208-J9K0', letter_number: null, letter_type_id: 5,
        applicant_nik: '1209062409870002', applicant_name: 'Hendra Wijaya Manurung', applicant_phone: '081260998877',
        applicant_snapshot: residents[4], purpose: 'Pembaruan Kartu Keluarga karena penambahan anggota keluarga',
        form_data: { service_subtype: 'Pembaruan / Pecah Kartu Keluarga', additional_notes: 'Penambahan anak kedua dalam KK' }, attachments: [],
        status: 'diajukan', priority: 'segera', rejection_reason: null,
        signer_name: null, signer_title: null, verification_token: 'VRF-SB-3D88C54A71',
        submitted_at: '2026-12-08 10:40:00', verified_at: null, approved_at: null, completed_at: null,
        logs: [
          { actor_name: 'Hendra Wijaya Manurung', actor_role: 'warga', action: 'Permohonan Diajukan', status_after: 'diajukan', notes: 'Menunggu pemeriksaan berkas oleh Operator Pelayanan Desa.', created_at: '2026-12-08 10:40:00' }
        ]
      },
      {
        id: 6, tracking_code: 'SB-20261207-L1M2', letter_number: null, letter_type_id: 7,
        applicant_nik: '1209066512980002', applicant_name: 'Dewi Anggraini', applicant_phone: '085277881122',
        applicant_snapshot: residents[7], purpose: 'Pengurusan Akta Kelahiran Anak Pertama',
        form_data: { child_name: 'Muhammad Alif', child_gender: 'Laki-laki', child_birth_date: '2026-11-28', child_birth_place: 'Klinik Bidan Meranti', father_name: 'Rudi Hartono', mother_name: 'Dewi Anggraini' },
        attachments: [], status: 'ditolak', priority: 'normal',
        rejection_reason: 'Foto Surat Keterangan Lahir dari Bidan belum dilampirkan. Silakan ajukan ulang dengan melampirkan bukti surat bidan.',
        signer_name: null, signer_title: null, verification_token: 'VRF-SB-6E22B09F33',
        submitted_at: '2026-12-07 13:05:00', verified_at: '2026-12-07 13:20:00', approved_at: null, completed_at: null,
        logs: [
          { actor_name: 'Dewi Anggraini', actor_role: 'warga', action: 'Permohonan Diajukan', status_after: 'diajukan', notes: 'Pengajuan Surat Keterangan Kelahiran.', created_at: '2026-12-07 13:05:00' },
          { actor_name: 'Rina Kartika Sari, A.Md.', actor_role: 'operator', action: 'Permohonan Ditolak', status_after: 'ditolak', notes: 'Foto Surat Keterangan Lahir dari Bidan belum dilampirkan. Silakan ajukan ulang dengan melampirkan bukti surat bidan.', created_at: '2026-12-07 13:20:00' }
        ]
      }
    ];

    return {
      settings: {
        village_name: 'Sei Beluru',
        village_code: 'SB',
        district_name: 'Meranti',
        regency_name: 'Asahan',
        province_name: 'Sumatera Utara',
        office_address: 'Jl. Besar Desa Sei Beluru, Kec. Meranti, Kab. Asahan, Sumatera Utara 21264',
        office_phone: '(0623) 345-812',
        office_email: 'pelayanan@desasiebluru.id',
        site_domain: 'esurat.desasiebluru.id',
        service_hours: 'Senin - Jumat, 08.00 - 15.30 WIB',
        kades_name: 'Suryadi, S.Pd.',
        kades_title: 'Kepala Desa Sei Beluru',
        kades_nip: 'NRPD. 120906.2008.001'
      },
      users: [
        { id: 1, username: 'admin', password: 'admin123', full_name: 'Administrator e-Surat Desa', role: 'admin', nik: null, phone: '081265001100', position: 'Admin Sistem Informasi Desa', is_active: true },
        { id: 2, username: 'kades', password: 'kades123', full_name: 'Suryadi, S.Pd.', role: 'kades', nik: '1209061205780001', phone: '081265001101', position: 'Kepala Desa Sei Beluru', is_active: true },
        { id: 3, username: 'operator', password: 'operator123', full_name: 'Rina Kartika Sari, A.Md.', role: 'operator', nik: '1209065508950002', phone: '081265001102', position: 'Kaur Pelayanan Administrasi', is_active: true },
        { id: 4, username: '1209061504900001', password: 'warga123', full_name: 'Budi Santoso', role: 'warga', nik: '1209061504900001', phone: '085270112233', position: 'Warga Dusun I', is_active: true },
        { id: 5, username: '1209066007940003', password: 'warga123', full_name: 'Siti Rahmah Siregar', role: 'warga', nik: '1209066007940003', phone: '085371223344', position: 'Warga Dusun II', is_active: true }
      ],
      residents: residents,
      letter_types: letter_types,
      requests: requests,
      announcements: [
        { id: 1, title: 'Launching Sistem e-Surat Desa Sei Beluru (Program Pengabdian Masyarakat)', content: 'Warga Desa Sei Beluru kini dapat mengajukan surat keterangan secara mandiri, melacak status secara real-time, dan memverifikasi keaslian surat dengan QR Code TTE.', category: 'Program PKM' },
        { id: 2, title: 'Jam Operasional Pelayanan Administrasi Kantor Desa', content: 'Pelayanan tatap muka dan pengambilan berkas cetak tersedia Senin s.d. Jumat pukul 08.00 - 15.30 WIB di Kantor Kepala Desa Sei Beluru, Kec. Meranti.', category: 'Layanan' },
        { id: 3, title: 'Gratis Tanpa Pungutan Biaya', content: 'Seluruh layanan penerbitan surat keterangan administrasi kependudukan melalui e-Surat Desa Sei Beluru tidak dipungut biaya (Rp 0 / Gratis).', category: 'Transparansi' }
      ],
      sequences: { '2026': 2 },
      nextIds: { resident: 11, request: 7, user: 6, announcement: 4 }
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    var seeded = createSeedState();
    saveState(seeded);
    return seeded;
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function resetDemo() {
    var seeded = createSeedState();
    saveState(seeded);
    return seeded;
  }

  function getSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function setSession(user) {
    try {
      if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  function allocateLetterNumber(state, classificationCode) {
    var now = new Date();
    var year = String(now.getFullYear());
    var roman = ROMAN_MONTHS[now.getMonth()];
    var next = (state.sequences[year] || 0) + 1;
    state.sequences[year] = next;
    var padded = String(next).padStart(3, '0');
    return classificationCode + '/' + padded + '/' + (state.settings.village_code || 'SB') + '/' + roman + '/' + year;
  }

  function generateTrackingCode() {
    var d = new Date();
    return 'SB-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + randHex(4);
  }

  function generateToken() {
    return 'VRF-SB-' + randHex(10);
  }

  function computeStats(state) {
    var total = state.requests.length;
    var completed = 0, inProgress = 0, rejected = 0, totalMins = 0, onTime = 0;
    state.requests.forEach(function (r) {
      if (r.status === 'selesai') {
        completed++;
        var lt = state.letter_types.find(function (t) { return t.id === r.letter_type_id; });
        var sla = lt ? lt.sla_minutes : 30;
        var s = new Date(String(r.submitted_at).replace(' ', 'T')).getTime();
        var e = new Date(String(r.completed_at || r.approved_at || r.submitted_at).replace(' ', 'T')).getTime();
        var mins = Math.max(1, Math.round((e - s) / 60000));
        totalMins += mins;
        if (mins <= sla) onTime++;
      } else if (r.status === 'ditolak') {
        rejected++;
      } else {
        inProgress++;
      }
    });
    return {
      total_requests: total,
      completed_requests: completed,
      in_progress_requests: inProgress,
      rejected_requests: rejected,
      avg_completion_minutes: completed ? Math.round(totalMins / completed) : 18,
      on_time_rate: completed ? Math.round((onTime / completed) * 100) : 100
    };
  }

  function buildLetterDocument(req, state) {
    var lt = state.letter_types.find(function (t) { return t.id === req.letter_type_id; }) || { code: 'SRT', name: 'Surat Keterangan' };
    var s = state.settings;
    var a = req.applicant_snapshot || {};
    var f = req.form_data || {};

    var bio = [
      { label: 'Nama Lengkap', value: a.full_name || req.applicant_name },
      { label: 'NIK', value: a.nik || req.applicant_nik },
      { label: 'No. Kartu Keluarga', value: a.no_kk || '-' },
      { label: 'Tempat / Tanggal Lahir', value: (a.birth_place || '-') + ', ' + (a.birth_date ? formatIndonesianDate(a.birth_date) : '-') },
      { label: 'Jenis Kelamin', value: a.gender || '-' },
      { label: 'Agama', value: a.religion || '-' },
      { label: 'Status Perkawinan', value: a.marital_status || '-' },
      { label: 'Pekerjaan', value: a.occupation || '-' },
      { label: 'Kewarganegaraan', value: a.nationality || 'WNI' },
      { label: 'Alamat', value: (a.address || '-') + ', ' + (a.dusun || '') + ' Desa ' + s.village_name + ', Kec. ' + s.district_name + ', Kab. ' + s.regency_name }
    ];

    var extra = [];
    var paragraphs = [];
    if (lt.code === 'SKU') {
      extra = [
        { label: 'Nama / Jenis Usaha', value: f.business_name || '-' },
        { label: 'Bidang Usaha', value: f.business_type || '-' },
        { label: 'Alamat Usaha', value: f.business_address || a.address || '-' },
        { label: 'Lama Usaha Berjalan', value: f.business_duration || '-' },
        { label: 'Keperluan', value: req.purpose }
      ];
      paragraphs = [
        'Bahwa nama tersebut di atas benar merupakan penduduk Desa ' + s.village_name + ' Kecamatan ' + s.district_name + ' Kabupaten ' + s.regency_name + ' dan sepanjang pengetahuan kami benar memiliki serta menjalankan usaha "' + (f.business_name || '-') + '" (' + (f.business_type || 'Usaha Mandiri') + ') yang berlokasi di ' + (f.business_address || 'Desa ' + s.village_name) + '.',
        'Surat Keterangan Usaha ini diberikan kepada yang bersangkutan untuk keperluan: ' + req.purpose + '.'
      ];
    } else if (lt.code === 'SKTM') {
      extra = [
        { label: 'Penghasilan / Bulan', value: f.monthly_income || '-' },
        { label: 'Jumlah Tanggungan', value: (f.dependents_count || '-') + ' Orang' },
        { label: 'Instansi Tujuan', value: f.target_institution || '-' },
        { label: 'Keperluan', value: req.purpose }
      ];
      paragraphs = [
        'Bahwa nama tersebut di atas benar penduduk Desa ' + s.village_name + ' Kecamatan ' + s.district_name + ' Kabupaten ' + s.regency_name + ' dan tergolong keluarga kurang mampu (' + (f.monthly_income || '-') + ').',
        'Surat keterangan ini diterbitkan sebagai kelengkapan administrasi untuk: ' + req.purpose + (f.target_institution ? ' pada ' + f.target_institution : '') + '.'
      ];
    } else {
      Object.keys(f).forEach(function (k) {
        if (f[k]) extra.push({ label: k.replace(/_/g, ' '), value: f[k] });
      });
      extra.push({ label: 'Keperluan', value: req.purpose });
      paragraphs = [
        'Bahwa nama tersebut di atas adalah benar warga Desa ' + s.village_name + ' Kecamatan ' + s.district_name + ' Kabupaten ' + s.regency_name + '.',
        'Surat keterangan ini diterbitkan untuk dipergunakan sebagaimana mestinya guna keperluan: ' + req.purpose + '.'
      ];
    }

    var digest = req.status === 'selesai'
      ? global.ESuratCodes.computeSignatureDigest(req.letter_number, req.applicant_nik, req.verification_token, req.signer_name || s.kades_name, req.approved_at || req.completed_at)
      : null;

    return {
      title: lt.name.toUpperCase(),
      letter_number: req.letter_number || 'DRAFT / BELUM DITERBITKAN',
      opening: 'Yang bertanda tangan di bawah ini Kepala Desa ' + s.village_name + ' Kecamatan ' + s.district_name + ' Kabupaten ' + s.regency_name + ' Provinsi ' + s.province_name + ', menerangkan dengan sebenarnya bahwa:',
      bio_fields: bio,
      extra_fields: extra,
      body_paragraphs: paragraphs,
      closing: 'Demikian surat keterangan ini diperbuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya. Apabila di kemudian hari terdapat kekeliruan, akan dilakukan perbaikan sebagaimana mestinya.',
      issued_date: formatIndonesianDate(req.approved_at || req.submitted_at),
      signed_at: req.approved_at ? formatDateTime(req.approved_at) : null,
      signer_name: req.signer_name || s.kades_name,
      signer_title: req.signer_title || s.kades_title,
      signer_nip: s.kades_nip || '-',
      signature_digest: digest
    };
  }

  function exportCsv(state) {
    var headers = ['Kode Tracking','Nomor Surat','Jenis Surat','NIK Pemohon','Nama Pemohon','Keperluan','Status','Masuk','Selesai','Penandatangan','Token Verifikasi'];
    var escCsv = function (v) { return '"' + String(v == null ? '-' : v).replace(/"/g, '""') + '"'; };
    var lines = [headers.map(escCsv).join(',')];
    state.requests.forEach(function (r) {
      var lt = state.letter_types.find(function (t) { return t.id === r.letter_type_id; });
      lines.push([r.tracking_code, r.letter_number || '-', lt ? lt.name : '-', r.applicant_nik, r.applicant_name, r.purpose, r.status, r.submitted_at, r.completed_at || '-', r.signer_name || '-', r.verification_token].map(escCsv).join(','));
    });
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'rekap-esurat-sei-beluru.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  global.ESuratStore = {
    loadState: loadState,
    saveState: saveState,
    resetDemo: resetDemo,
    getSession: getSession,
    setSession: setSession,
    nowSql: nowSql,
    formatIndonesianDate: formatIndonesianDate,
    formatDateTime: formatDateTime,
    allocateLetterNumber: allocateLetterNumber,
    generateTrackingCode: generateTrackingCode,
    generateToken: generateToken,
    computeStats: computeStats,
    buildLetterDocument: buildLetterDocument,
    exportCsv: exportCsv
  };
})(window);
