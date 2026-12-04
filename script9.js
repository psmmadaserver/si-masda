
  // Notifikasi konsisten dengan tampilan aplikasi, tanpa dialog alert bawaan browser.
  function appNotify(message, type) {
    var stack = document.getElementById('appNotificationStack');
    if (!stack) { window.console && console.log(message); return; }
    var text = String(message == null ? '' : message);
    var normalized = String(type || '').toLowerCase();
    if (!normalized) {
      if (/gagal|error|tidak valid|ditolak|wajib diisi|tidak dapat|belum dipilih|warning/i.test(text)) normalized = 'error';
      else if (/berhasil|sukses|tersimpan|ditambahkan|diperbarui|dihapus/i.test(text)) normalized = 'success';
      else normalized = 'info';
    }
    var cfg = normalized === 'success' ? {title:'Berhasil',icon:'bi-check-circle-fill',color:'#059669',bg:'#d1fae5'} :
      normalized === 'error' ? {title:'Perlu diperiksa',icon:'bi-exclamation-triangle-fill',color:'#dc2626',bg:'#fee2e2'} :
      normalized === 'warning' ? {title:'Perhatian',icon:'bi-exclamation-circle-fill',color:'#d97706',bg:'#fef3c7'} :
      {title:'Informasi',icon:'bi-info-circle-fill',color:'#0284c7',bg:'#e0f2fe'};
    var item = document.createElement('div');
    item.className = 'app-notification';
    item.style.setProperty('--toast-color', cfg.color);
    item.style.setProperty('--toast-bg', cfg.bg);
    var icon = document.createElement('div'); icon.className = 'app-toast-icon';
    var iconEl = document.createElement('i'); iconEl.className = 'bi ' + cfg.icon; icon.appendChild(iconEl);
    var body = document.createElement('div'); body.className = 'flex-grow-1';
    var title = document.createElement('div'); title.className = 'app-toast-title'; title.textContent = cfg.title;
    var msg = document.createElement('div'); msg.className = 'app-toast-message'; msg.textContent = text;
    body.appendChild(title); body.appendChild(msg);
    var close = document.createElement('button'); close.type = 'button'; close.className = 'app-toast-close'; close.setAttribute('aria-label','Tutup notifikasi'); close.innerHTML = '&times;';
    var progress = document.createElement('div'); progress.className = 'app-toast-progress';
    item.append(icon, body, close, progress); stack.appendChild(item);
    var timer = setTimeout(dismiss, 4500);
    function dismiss(){ clearTimeout(timer); if(item.parentNode){item.style.opacity='0';item.style.transform='translateY(-6px)';item.style.transition='all .18s ease';setTimeout(function(){if(item.parentNode)item.remove();},190);} }
    close.addEventListener('click', dismiss);
  }

  // Dialog konfirmasi khusus aplikasi. Sengaja tidak memakai Bootstrap Modal
  // agar tidak membuat .modal-backdrop yang dapat tertinggal dan mengunci layar.
  // Dialog konfirmasi stabil: event tombol dipasang langsung dan setiap penutupan
  // selalu memulihkan scroll serta membersihkan backdrop yatim.
  var __appConfirmResolver = null;
  var __appConfirmPreviousOverflow = '';
  function appConfirm(message, options) {
    options = options || {};
    var el = document.getElementById('appConfirmModal');
    var msg = document.getElementById('appConfirmMessage');
    var title = document.getElementById('appConfirmTitle');
    var okBtn = document.getElementById('appConfirmOk');
    var cancelBtn = document.getElementById('appConfirmCancel');
    var closeBtn = document.getElementById('appConfirmClose');
    if (!el || !msg || !title || !okBtn || !cancelBtn || !closeBtn) {
      appNotify('Dialog konfirmasi tidak tersedia. Muat ulang aplikasi lalu coba kembali.', 'error');
      return Promise.resolve(false);
    }
    // Jika dialog sebelumnya tertinggal akibat interaksi/modal yang terputus,
    // tutup dan reset dahulu. Jangan menolak semua konfirmasi berikutnya.
    if (__appConfirmResolver) closeAppConfirm(false);

    return new Promise(function(resolve) {
      __appConfirmResolver = resolve;
      __appConfirmPreviousOverflow = document.body.style.overflow || '';
      msg.textContent = String(message || 'Apakah Anda yakin ingin melanjutkan?');
      title.innerHTML = '<i class="bi ' + (options.icon || 'bi-question-circle-fill') + ' ' +
        (options.danger ? 'text-danger' : 'text-primary') + ' me-2"></i>' + escapeHtml(options.title || 'Konfirmasi');
      okBtn.className = 'btn ' + (options.danger ? 'btn-danger' : 'btn-primary');
      okBtn.innerHTML = '<i class="bi ' + (options.danger ? 'bi-trash3' : 'bi-check2') + ' me-1"></i>' +
        escapeHtml(options.confirmText || (options.danger ? 'Ya, Hapus' : 'Ya, Lanjutkan'));
      cancelBtn.textContent = options.cancelText || 'Batal';

      // Ganti handler, bukan menambah listener berulang setiap kali dialog dipanggil.
      okBtn.onclick = function(event) { if (event) { event.preventDefault(); event.stopPropagation(); } closeAppConfirm(true); };
      cancelBtn.onclick = function(event) { if (event) { event.preventDefault(); event.stopPropagation(); } closeAppConfirm(false); };
      closeBtn.onclick = function(event) { if (event) { event.preventDefault(); event.stopPropagation(); } closeAppConfirm(false); };
      el.onclick = function(event) { if (event.target === el) closeAppConfirm(false); };
      el.onkeydown = function(event) {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeAppConfirm(false); }
      };

      // Bersihkan hanya backdrop yatim. Jangan menghapus backdrop jika modal Bootstrap lain masih terbuka.
      if (!document.querySelector('.modal.show')) {
        document.querySelectorAll('.modal-backdrop').forEach(function(backdrop) { backdrop.remove(); });
        document.body.classList.remove('modal-open');
        document.body.style.removeProperty('padding-right');
      }
      el.style.setProperty('display', 'flex', 'important');
      el.style.setProperty('visibility', 'visible', 'important');
      el.style.setProperty('opacity', '1', 'important');
      el.style.setProperty('pointer-events', 'auto', 'important');
      el.classList.add('is-visible');
      el.setAttribute('aria-hidden', 'false');
      el.setAttribute('tabindex', '-1');
      document.body.style.overflow = 'hidden';
      setTimeout(function() { try { okBtn.focus(); } catch (e) {} }, 0);
    });
  }

  function closeAppConfirm(result) {
    var el = document.getElementById('appConfirmModal');
    var resolver = __appConfirmResolver;
    __appConfirmResolver = null;
    if (el) {
      el.classList.remove('is-visible');
      el.style.setProperty('display', 'none', 'important');
      el.style.removeProperty('visibility');
      el.style.removeProperty('opacity');
      el.style.removeProperty('pointer-events');
      el.setAttribute('aria-hidden', 'true');
      el.onclick = null;
      el.onkeydown = null;
    }
    document.body.style.overflow = __appConfirmPreviousOverflow;
    // Perbaiki layar terkunci akibat backdrop yang tertinggal dari interaksi sebelumnya.
    if (!document.querySelector('.modal.show')) {
      document.querySelectorAll('.modal-backdrop').forEach(function(backdrop) { backdrop.remove(); });
      document.body.classList.remove('modal-open');
      document.body.style.removeProperty('padding-right');
      if (__appConfirmPreviousOverflow === '') document.body.style.removeProperty('overflow');
    }
    if (resolver) resolver(!!result);
  }

  var currentUser = null;
  var userAksesList = [];
  // Sesi aman: token disimpan per-tab (sessionStorage), bukan password pengguna.
  var MASDA_SESSION_KEY = 'siMADA_sessionToken';
  function masdaGetSessionToken_() { try { return sessionStorage.getItem(MASDA_SESSION_KEY) || sessionStorage.getItem('siMasDA_sessionToken') || ''; } catch(e) { return ''; } }

  function activateUserSession(res) {
    if (!res || !res.success) return false;
    currentUser = res;
    window.currentUser = res;
    userAksesList = (res.akses || '').split(',').map(function(s) { return s.trim().toLowerCase(); });
    window.userAksesDetail = res.aksesDetail || {};
    if (String(res.role).toLowerCase() === 'guru' && userAksesList.indexOf('honor') === -1) userAksesList.push('honor');

    var loginPage = document.getElementById('loginPage');
    var mainApp = document.getElementById('mainApp');
    var publicHome = document.getElementById('publicHomePage');
    if (loginPage) loginPage.classList.add('d-none');
    if (publicHome) publicHome.classList.add('d-none');
    if (mainApp) mainApp.classList.remove('d-none');
    var badge = document.getElementById('userRoleBadge');
    var mobileBadge = document.getElementById('mobileUserRoleBadge');
    if (badge) badge.innerText = res.role + ' (' + res.nama + ')';
    if (mobileBadge) mobileBadge.innerText = res.role;

    applyRBACMenuVisibility();
    // Rekap QR Guru/Siswa hanya ditampilkan kepada Administrator.
    // Kartu pemindai tetap tersedia bagi pengguna non-Administrator yang memiliki izin menu.
    var isAdministratorSession = String(res.role || '').trim().toLowerCase() === 'administrator';
    var guruQrRecapCard = document.querySelector('#sec-kurikulum .guru-qr-table-card');
    var siswaQrRecapCard = document.querySelector('#sec-kurikulum .student-qr-table-card');
    if (guruQrRecapCard) guruQrRecapCard.classList.toggle('d-none', !isAdministratorSession);
    if (siswaQrRecapCard) siswaQrRecapCard.classList.toggle('d-none', !isAdministratorSession);
    var permitCard = document.getElementById('studentPermitCard');
    if (permitCard) permitCard.classList.toggle('d-none', String(res.role).toLowerCase() !== 'siswa');
    var honorControls = document.getElementById('honorAdminControls');
    var honorBulan = document.getElementById('honorBulan');
    var isTeacherLogin = String(res.role).toLowerCase() === 'guru';
    if (honorControls) honorControls.classList.toggle('d-none', isTeacherLogin);
    if (isTeacherLogin) {
      if (honorBulan) { honorBulan.value = getLocalTodayStr().substring(0, 7); honorBulan.readOnly = true; }
    } else {
      if (honorBulan) honorBulan.readOnly = false;
    }
    loadProfilData();
    loadAllAppData();
    var firstAvailableMenu = getFirstAvailableMenu();
    var requestedHomeMenu = '';
    try { requestedHomeMenu = sessionStorage.getItem('MASDA_HOME_TARGET_MENU') || ''; sessionStorage.removeItem('MASDA_HOME_TARGET_MENU'); } catch(e) {}
    if (requestedHomeMenu && hasAccess(requestedHomeMenu)) switchNav(requestedHomeMenu);
    else if (firstAvailableMenu) switchNav(firstAvailableMenu);
    else {
      document.querySelectorAll('.content-section').forEach(function(sec) { sec.classList.add('d-none'); });
      appNotify('Akun siswa belum diberi izin untuk membuka menu apa pun. Silakan hubungi Administrator.', 'warning');
    }
    return true;
  }

  function restoreSavedSession() {
    var token = '';
    try { token = sessionStorage.getItem(MASDA_SESSION_KEY) || ''; } catch (e) {}
    if (!token || !window.google || !google.script || !google.script.run) return;
    showMasdaLoader('sync');
    google.script.run
      .withSuccessHandler(function(res) {
        if (res && res.success) {
          activateUserSession(res);
          hideMasdaLoader(650);
        } else {
          try { sessionStorage.removeItem(MASDA_SESSION_KEY); } catch (e) {}
          hideMasdaLoader(0);
        }
      })
      .withFailureHandler(function() { hideMasdaLoader(0); })
      .getSessionUser(token);
  }

  var globalMasterData = { guru: [], kelas: [], siswa: [], jadwal: [] };
  var globalJurnalData = [];
  var jurnalScheduleData = [];
  var jurnalQrCanInput = true;
  var globalSarprasData = [];
  var globalPrintSchoolProfile = {};
  var globalPenggunaData = [];
  var globalStrukturData = [];
  var currentHonorData = []; // Tampung data honor per hitung
  var honorSnapshotByPeriod = Object.create(null); // Pembanding hasil refresh per periode
  var schoolMap = null, schoolMarker = null, schoolCircle = null;
  var sarprasChart = null;
  var currentZoomLevel = 1.0;

  var menuLabelsMap = {
    'dashboard': 'Dashboard',
    'profil': 'Profil',
    'struktur': 'Struktur',
    'master': 'Master',
    'jurnal': 'Jurnal',
    'honor': 'Honor Guru',
    'absensi': 'Absensi',
    'kesiswaan': 'Kesiswaan',
    'sarpras': 'SarPras',
    'pengaturan': 'Pengaturan',
    'website': 'Website Lainnya'
  };

  function escapeHtml(value) { return String(value == null ? '' : value).replace(/[&<>\"']/g, function(ch) { return {'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'}[ch]; }); }

  // Helper: Format Tanggal Lokal YYYY-MM-DD (Bebas Bug Timezone UTC)
  function getLocalTodayStr() {
    var d = new Date();
    var yyyy = d.getFullYear();
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    return yyyy + '-' + mm + '-' + dd;
  }

  // Helper: Mendapatkan Nama Hari dari String YYYY-MM-DD
  function getDayNameFromDateStr(dateStr) {
    if (!dateStr) return 'Senin';
    var parts = dateStr.split('-');
    if (parts.length !== 3) return 'Senin';
    var dateObj = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    var hariArr = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    return hariArr[dateObj.getDay()];
  }

  // Helper: Menutup Modal Bootstrap secara Terpusat
  function hideModal(modalId) {
    var modalEl = document.getElementById(modalId);
    if (!modalEl || !window.bootstrap || !bootstrap.Modal) return;
    var modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();
    else {
      modalEl.classList.remove('show');
      modalEl.style.display = 'none';
      modalEl.setAttribute('aria-hidden', 'true');
    }
  }

  // Format Rupiah
  function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
  }

  window.onload = function() {
    var todayStr = getLocalTodayStr();
    document.getElementById('jurTanggal').value = todayStr;
    document.getElementById('jurHari').value = getDayNameFromDateStr(todayStr);
    document.getElementById('absensiSelectTanggal').value = todayStr;
    document.getElementById('rekapHarianTanggal').value = todayStr;
    document.getElementById('rekapBulananMonth').value = todayStr.substring(0, 7);
    document.getElementById('honorBulan').value = todayStr.substring(0, 7);
  };

  // ==========================================
  // LOGIN & IMPLEMENTASI RBAC
  // ==========================================
  // Loading screen dengan teks yang menyesuaikan menu/aksi tujuan.
  var masdaLoaderTimer = null;
  var masdaLoaderMessages = {
    dashboard: ['Membuka Dashboard', 'Menyiapkan ringkasan aktivitas dan statistik Madrasah.'],
    absensiGuruQr: ['Membuka Absensi QR Guru', 'Menyiapkan pemindai kartu QR, GPS, dan rekap kehadiran guru.'],
    profil: ['Membuka Profil Madrasah', 'Mengambil informasi identitas, logo, dan lokasi Madrasah.'],
    struktur: ['Membuka Struktur Organisasi', 'Menyiapkan susunan organisasi dan data jabatan.'],
    master: ['Membuka Data Master', 'Menyiapkan data kelas, siswa, guru, dan jadwal mata pelajaran.'],
    jurnal: ['Membuka Jurnal Guru', 'Menyiapkan catatan kegiatan pembelajaran.'],
    honor: ['Menghitung Data Honor', 'Mengolah data mengajar dan menyiapkan rekap honor guru.'],
    absensi: ['Membuka Absensi Pelajaran', 'Menyiapkan data kehadiran dan jadwal pembelajaran.'],
    absensiPembiasaan: ['Membuka Absensi Pembiasaan', 'Mencatat pembiasaan sholat Dhuha dan Dzuhur siswa.'],
    kesiswaan: ['Membuka Kesiswaan', 'Menyiapkan data dan administrasi peserta didik.'],
    sarpras: ['Membuka Sarana & Prasarana', 'Menyiapkan inventaris dan kondisi fasilitas Madrasah.'],
    pengaturan: ['Membuka Pengaturan', 'Menyiapkan konfigurasi aplikasi dan hak akses pengguna.'],
    website: ['Membuka Website Madrasah', 'Menyiapkan konten dan informasi website Madrasah.'],
    login: ['Memverifikasi Akun', 'Memeriksa hak akses dan menyinkronkan data dari Google Sheets.'],
    sync: ['Memproses Data Google Sheets', 'Mohon tunggu sejenak, pembaruan data sedang disinkronkan ke spreadsheet...'],
    logout: ['Mengakhiri Sesi', 'Menutup sesi dengan aman dan mengembalikan Anda ke halaman masuk.']
  };
  function showMasdaLoader(key, customTitle, customDescription) {
    var overlay = document.getElementById('masdaLoadingScreen');
    if (!overlay) return;
    var msg = masdaLoaderMessages[key] || masdaLoaderMessages.sync;
    document.getElementById('masdaLoadingStatus').textContent = 'Memproses Data Google Sheets';
    document.getElementById('masdaLoadingTitle').textContent = customTitle || msg[0];
    document.getElementById('masdaLoadingDescription').textContent = customDescription || msg[1];
    var wrap = document.getElementById('masdaLoaderLogoWrap');
    var logo = document.querySelector('#sidebarLogoContainer img, #loginLogoContainer img');
    if (logo && logo.src) wrap.innerHTML = '<img class="loader-logo" alt="Logo siMADA" src="' + logo.src.replace(/"/g, '&quot;') + '">';
    else wrap.innerHTML = '<div class="loader-logo-fallback"><i class="bi bi-mortarboard-fill"></i></div>';
    overlay.classList.add('is-active');
    overlay.setAttribute('aria-hidden', 'false');
    if (masdaLoaderTimer) clearTimeout(masdaLoaderTimer);
  }
  function hideMasdaLoader(delay) {
    if (masdaLoaderTimer) clearTimeout(masdaLoaderTimer);
    masdaLoaderTimer = setTimeout(function() {
      var overlay = document.getElementById('masdaLoadingScreen');
      if (overlay) { overlay.classList.remove('is-active'); overlay.setAttribute('aria-hidden', 'true'); }
    }, typeof delay === 'number' ? delay : 350);
  }


  function showStudentLogin() { document.getElementById('studentLoginBox').classList.toggle('d-none'); }
  var masdaScanClockTimer = null;
  function updateMasdaScanClock() {
    var now=new Date();
    var clock=document.getElementById('masdaScanClock');
    var date=document.getElementById('masdaScanDate');
    if(clock) clock.textContent=now.toLocaleTimeString('id-ID',{hour12:false});
    if(date) date.textContent=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  }
  function stopLoginQrScanner() {
    var box=document.getElementById('loginQrScanBox'); if(box) box.classList.add('d-none');
    if(masdaScanClockTimer){clearInterval(masdaScanClockTimer);masdaScanClockTimer=null;}
    if (masdaQrScanner) {
      var old=masdaQrScanner; masdaQrScanner=null;
      try { var p=old.stop(); if(p&&p.then)p.then(function(){try{old.clear();}catch(e){}}).catch(function(){}); else {try{old.clear();}catch(e){}} } catch(e) {}
    }
  }

  // Extract NISN from a plain NISN, MASDA-NISN, URL, JSON, or text printed into a QR/barcode.
  function extractNisnFromStudentCode(raw) {
    var s=String(raw==null?'':raw).trim();
    if(!s) return '';
    try {
      var obj=JSON.parse(s);
      if(obj && typeof obj==='object') {
        var keys=['nisn','NISN','studentNisn','student_nisn','idSiswa','id_siswa','id'];
        for(var i=0;i<keys.length;i++) if(obj[keys[i]]!=null) {
          var got=extractNisnFromStudentCode(String(obj[keys[i]]));
          if(got) return got;
        }
      }
    } catch(e) {}
    try {
      if(/^https?:\/\//i.test(s)) {
        var u=new URL(s);
        var vals=['nisn','studentNisn','student_nisn','id','siswa'];
        for(var j=0;j<vals.length;j++) {
          var v=u.searchParams.get(vals[j]);
          if(v) { var found=extractNisnFromStudentCode(v); if(found)return found; }
        }
        s=decodeURIComponent(u.pathname+' '+u.search+' '+u.hash);
      }
    } catch(e) {}
    s=s.replace(/^(MASDA|NISN|SISWA)\s*[-:#=]\s*/i,'').trim();
    // Indonesian NISN is normally 10 digits. Prefer exact/labelled NISN over other numeric IDs.
    var labelled=s.match(/(?:NISN|NISN\s*SISWA)\s*[:=#-]?\s*(\d{10})/i);
    if(labelled) return labelled[1];
    if(/^\d{10}$/.test(s)) return s;
    var matches=s.match(/\d{10}/g);
    if(matches && matches.length===1) return matches[0];
    // Some card QR payloads use delimiter-separated fields; allow 10-digit token among fields only.
    if(matches && matches.length>1) {
      var tokens=s.split(/[\s,;|:/\\?&=_\-]+/);
      for(var k=0;k<tokens.length;k++) if(/^\d{10}$/.test(tokens[k])) return tokens[k];
    }
    return '';
  }

  function getLoginQrFormats() {
    if(typeof Html5QrcodeSupportedFormats==='undefined') return undefined;
    return [
      Html5QrcodeSupportedFormats.QR_CODE,
      Html5QrcodeSupportedFormats.CODE_128,
      Html5QrcodeSupportedFormats.CODE_39,
      Html5QrcodeSupportedFormats.CODE_93,
      Html5QrcodeSupportedFormats.CODABAR,
      Html5QrcodeSupportedFormats.EAN_13,
      Html5QrcodeSupportedFormats.EAN_8,
      Html5QrcodeSupportedFormats.ITF,
      Html5QrcodeSupportedFormats.UPC_A,
      Html5QrcodeSupportedFormats.UPC_E,
      Html5QrcodeSupportedFormats.DATA_MATRIX,
      Html5QrcodeSupportedFormats.PDF_417
    ].filter(function(x){return typeof x==='number';});
  }

  function processLoginQrDecoded(decoded) {
    if (masdaQrBusy) return;
    var nisn=extractNisnFromStudentCode(decoded);
    var result=document.getElementById('loginQrResult');
    if(!nisn) {
      if(result) result.innerHTML='<div class="alert alert-warning small">Kode berhasil dibaca, tetapi NISN 10 digit tidak ditemukan. Pastikan barcode/QR pada kartu memuat NISN, atau cetak ulang QR dengan isi hanya NISN siswa.</div>';
      return;
    }
    masdaQrBusy=true;
    var modeEl=document.getElementById('loginQrMode');
    var jenis=modeEl ? modeEl.value : 'masuk';
    if(result) result.innerHTML='<div class="text-info">NISN '+escapeHtml(nisn)+' terbaca. Menyimpan absen '+(jenis==='pulang'?'pulang':'masuk')+'...</div>';
    if(masdaQrScanner){
      var old=masdaQrScanner; masdaQrScanner=null;
      try { var p=old.stop(); if(p&&p.then)p.then(function(){try{old.clear();}catch(e){}}).catch(function(){}); } catch(e){}
    }
    google.script.run.withSuccessHandler(function(r){
      var alertBox=document.getElementById('loginAlert');
      if(alertBox) alertBox.innerHTML='<div class="alert '+(r&&r.success?'alert-success':'alert-warning')+' py-2 small"><b>'+escapeHtml((r&&r.message)||'')+'</b>'+(r&&r.siswa?'<div>'+escapeHtml(r.siswa.nama)+' · '+escapeHtml(r.siswa.kelas)+' · NISN '+escapeHtml(r.siswa.nisn)+'</div>':'')+'</div>';
      if(result) result.innerHTML='<div class="alert '+(r&&r.success?'alert-success':'alert-warning')+' small">'+escapeHtml((r&&r.message)||'Selesai')+'</div>';
      masdaQrBusy=false;
    }).withFailureHandler(function(err){
      if(result)result.innerHTML='<div class="alert alert-danger small">'+escapeHtml(err.message||err)+'</div>';
      masdaQrBusy=false;
    }).catatAbsensiGerbang(nisn,jenis,'Hadir');
  }

  async function startLoginQrScanner() {
    var box=document.getElementById('loginQrScanBox'),
        result=document.getElementById('loginQrResult'),
        reader=document.getElementById('loginQrReader'),
        fallback=document.getElementById('loginQrCameraFallback');
    if (!box || !reader) return;

    box.classList.remove('d-none');
    updateMasdaScanClock();
    if(masdaScanClockTimer) clearInterval(masdaScanClockTimer);
    masdaScanClockTimer=setInterval(updateMasdaScanClock,1000);
    if(fallback) fallback.classList.add('d-none');
    reader.innerHTML='';
    masdaQrBusy=false;

    function showCameraError(title, detail) {
      if(fallback) fallback.classList.add('d-none');
      if(result) {
        result.innerHTML='<div class="small text-muted text-center" role="status"><i class="bi bi-camera-video me-1"></i> Kamera browser belum dapat dimulai. Pemindai akan tetap mencoba menggunakan kamera browser.</div>';
      }
    }

    if (!window.isSecureContext) {
      showCameraError('Browser tidak mengizinkan kamera pada koneksi ini.',
        'Halaman tidak dianggap secure context. Buka situs menggunakan HTTPS. Kamera hanya tersedia pada HTTPS atau localhost.');
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCameraError('API kamera tidak tersedia di browser ini.',
        'Gunakan Chrome terbaru dan buka situs secara langsung. Browser tertanam (in-app browser) dapat membatasi kamera.');
      return;
    }
    if (typeof Html5Qrcode==='undefined') {
      showCameraError('Library pemindai QR/barcode belum termuat.',
        'Pastikan koneksi internet dapat mengakses unpkg.com, lalu muat ulang halaman.');
      return;
    }

    if (masdaQrScanner) {
      var prev=masdaQrScanner; masdaQrScanner=null;
      try { await prev.stop(); } catch(e) {}
      try { prev.clear(); } catch(e) {}
    }

    var tempStream=null;
    try {
      // Explicitly request camera permission first. This also gives a clearer permission error.
      tempStream=await navigator.mediaDevices.getUserMedia({
        audio:false,
        video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}
      });
      tempStream.getTracks().forEach(function(track){track.stop();});
      tempStream=null;

      // After permission is granted, choose a real camera device ID; this is more compatible
      // with mobile browsers than passing an object-shaped facingMode to Html5Qrcode.
      var cameras=await Html5Qrcode.getCameras();
      if(!cameras || !cameras.length) {
        showCameraError('Kamera tidak ditemukan.',
          'Izin kamera sudah diberikan tetapi browser tidak melaporkan perangkat kamera. Tutup dan buka kembali Chrome, lalu coba lagi.');
        return;
      }
      var selected=cameras.find(function(c){return /back|rear|environment|belakang/i.test(c.label||'');}) || cameras[cameras.length-1];
      var formats=getLoginQrFormats();
      try {
        masdaQrScanner=formats && formats.length
          ? new Html5Qrcode('loginQrReader',{formatsToSupport:formats,verbose:false})
          : new Html5Qrcode('loginQrReader');
      } catch(e) {
        masdaQrScanner=new Html5Qrcode('loginQrReader');
      }
      await masdaQrScanner.start(
        selected.id,
        {fps:15,qrbox:function(viewW,viewH){
          var size=Math.floor(Math.min(viewW,viewH)*0.82);
          return {width:Math.min(320,size),height:Math.min(280,size)};
        },aspectRatio:1.0,disableFlip:false},
        function(decoded){processLoginQrDecoded(decoded);}
      );
      if(result) result.innerHTML='<div class="masda-scan-status"><span class="masda-scan-pulse"></span> Kamera aktif — arahkan QR/barcode kartu siswa ke kotak pemindai.</div>';
    } catch(err) {
      if(tempStream) tempStream.getTracks().forEach(function(track){track.stop();});
      var detail=String(err && (err.message||err.name) || err || 'UnknownError');
      var lower=detail.toLowerCase();
      var title='Kamera tidak dapat diakses.';
      if(lower.indexOf('notallowed')>=0 || lower.indexOf('permission')>=0 || lower.indexOf('denied')>=0) {
        title='Izin kamera masih ditolak oleh browser atau sistem HP.';
        detail='Error: '+detail+'. Pada Android, aktifkan juga izin Kamera untuk aplikasi Chrome di Setelan HP → Aplikasi → Chrome → Izin → Kamera → Izinkan.';
      } else if(lower.indexOf('notfound')>=0 || lower.indexOf('no camera')>=0) {
        title='Perangkat kamera tidak ditemukan.';
      } else if(lower.indexOf('notreadable')>=0 || lower.indexOf('could not start')>=0 || lower.indexOf('in use')>=0) {
        title='Kamera sedang dipakai atau tidak dapat dimulai.';
        detail='Tutup aplikasi lain yang memakai kamera (WhatsApp, kamera, browser lain), lalu coba lagi. Detail: '+detail;
      } else if(lower.indexOf('secure')>=0) {
        title='Kamera membutuhkan HTTPS.';
      }
      showCameraError(title,detail);
      if(masdaQrScanner) {
        try { await masdaQrScanner.stop(); } catch(e) {}
        try { masdaQrScanner.clear(); } catch(e) {}
        masdaQrScanner=null;
      }
    }
  }


  function submitStudentPermit(status) {
    if (!currentUser || String(currentUser.role).toLowerCase()!=='siswa') { appNotify('Silakan login menggunakan NISN siswa terlebih dahulu.','error'); return; }
    var reason=document.getElementById('studentPermitReason').value || '', out=document.getElementById('studentPermitResult');
    out.innerHTML='<span class="text-muted">Menyimpan pengajuan...</span>';
    google.script.run.withSuccessHandler(function(r){ out.innerHTML='<div class="alert '+(r&&r.success?'alert-success':'alert-danger')+' py-2 mb-0">'+escapeHtml((r&&r.message)||'')+'</div>'; if(r&&r.success){appNotify(r.message);if(document.getElementById('absensiSelectTanggal'))document.getElementById('absensiSelectTanggal').value=r.tanggal;} }).withFailureHandler(function(e){out.innerHTML='<div class="alert alert-danger py-2 mb-0">'+escapeHtml(e.message||e)+'</div>';}).ajukanIzinSakitSiswa(masdaGetSessionToken_(),status,reason);
  }

  function handleStudentLogin() {
    var nisn = document.getElementById('studentLoginNisn').value.trim(), alertBox = document.getElementById('loginAlert');
    if (!nisn) { alertBox.innerHTML = '<div class="alert alert-warning py-2 small">Masukkan NISN siswa.</div>'; return; }
    showMasdaLoader('login');
    google.script.run.withSuccessHandler(function(res) {
      if (res && res.success) {
        try { sessionStorage.setItem(MASDA_SESSION_KEY, res.sessionToken); } catch(e) {}
        activateUserSession(res); hideMasdaLoader(500);
        setTimeout(function(){ if (hasAccess('absensiQr')) switchNav('absensiQr'); }, 600);
      } else { hideMasdaLoader(0); alertBox.innerHTML = '<div class="alert alert-danger py-2 small">' + escapeHtml(res.message || 'Login siswa gagal') + '</div>'; }
    }).withFailureHandler(function(err){hideMasdaLoader(0);alertBox.innerHTML='<div class="alert alert-danger py-2 small">'+escapeHtml(err.message || err)+'</div>';}).loginSiswaDenganNisn(nisn);
  }

  function toggleLoginPassword() {
    var input = document.getElementById('loginPass');
    var icon = document.getElementById('toggleLoginPasswordIcon');
    var button = document.getElementById('toggleLoginPassword');
    if (!input) return;
    var reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    if (icon) icon.className = reveal ? 'bi bi-eye-slash' : 'bi bi-eye';
    if (button) {
      button.setAttribute('aria-label', reveal ? 'Sembunyikan password' : 'Perlihatkan password');
      button.setAttribute('aria-pressed', reveal ? 'true' : 'false');
    }
  }

  function handleLogin() {
    var u = document.getElementById('loginUser').value.trim();
    var p = document.getElementById('loginPass').value.trim();
    var alertBox = document.getElementById('loginAlert');
    var btn = document.getElementById('btnLogin');
    var spinner = document.getElementById('loginSpinner');

    if (!u || !p) {
      alertBox.innerHTML = '<div class="alert alert-danger py-2 small">Username dan Password wajib diisi!</div>';
      return;
    }

    btn.disabled = true;
    spinner.classList.remove('d-none');
    showMasdaLoader('login');
    alertBox.innerHTML = '';

    google.script.run
      .withSuccessHandler(function(res) {
        btn.disabled = false;
        spinner.classList.add('d-none');
        if (res.success) {
          showMasdaLoader('sync');
          if (res.sessionToken) {
            try { sessionStorage.setItem(MASDA_SESSION_KEY, res.sessionToken); } catch (e) {}
          }
          activateUserSession(res);
          hideMasdaLoader(850);
        } else {
          hideMasdaLoader(0);
          alertBox.innerHTML = '<div class="alert alert-danger py-2 small">' + res.message + '</div>';
        }
      })
      .withFailureHandler(function(err) {
        hideMasdaLoader(0);
        btn.disabled = false;
        spinner.classList.add('d-none');
        alertBox.innerHTML = '<div class="alert alert-danger py-2 small">Error login: ' + err.message + '</div>';
      })
      .checkLogin(u, p);
  }

  function hasAccess(menuKey) {
    // Administrator selalu memiliki akses penuh. Untuk akun lain, detail RBAC
    // menjadi sumber utama agar nilai OFF mengalahkan daftar akses lama yang stale.
    if (currentUser && String(currentUser.role || '').trim().toLowerCase() === 'administrator') return true;
    var key = String(menuKey || '').toLowerCase();
    var detail = window.userAksesDetail || {};
    if (Object.prototype.hasOwnProperty.call(detail, key)) return String(detail[key]).toLowerCase() !== 'off';
    if (key === 'absensiGuruQr' && (detail.jurnal === 'edit' || userAksesList.indexOf('jurnal') > -1 || detail.operatorAbsensiGuru === 'edit')) return true;
    if (key === 'bimbinganKonseling') return !!(currentUser && String(currentUser.role || '').trim().toLowerCase() !== 'siswa' && hasAccess('kesiswaan'));
    if (key === 'kurikulum') return isAdminUser();
    return userAksesList.indexOf(key) > -1 || userAksesList.indexOf('all') > -1;
  }

  function syncMobileBottomNav(activeKey) {
    var bottom = document.getElementById('mobileBottomNav');
    var side = document.getElementById('sidebarNavList');
    if (!bottom || !side) return;
    var activeLink = side.querySelector('.nav-item[data-menu] .nav-link.active');
    var activeItem = activeLink ? activeLink.closest('.nav-item[data-menu]') : null;
    var current = activeKey || (activeItem ? activeItem.getAttribute('data-menu') : '');
    bottom.innerHTML = '';
    side.querySelectorAll('.nav-item[data-menu]').forEach(function(item) {
      if (item.classList.contains('d-none')) return;
      var key = item.getAttribute('data-menu');
      if (!key || !hasAccess(key)) return;
      var source = item.querySelector('.nav-link');
      if (!source) return;
      var icon = source.querySelector('i');
      var label = (source.textContent || '').replace(/\s+/g, ' ').trim();
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'mobile-bottom-item' + (key === current ? ' active' : '');
      button.setAttribute('data-menu', key);
      button.setAttribute('aria-label', label || key);
      button.setAttribute('title', label || key);
      button.setAttribute('aria-current', key === current ? 'page' : 'false');
      if (icon) {
        var iconCopy = icon.cloneNode(true);
        iconCopy.className = (iconCopy.className || '').replace(/\bme-\d+\b/g, '').trim();
        button.appendChild(iconCopy);
      } else {
        var fallback = document.createElement('i'); fallback.className = 'bi bi-circle'; button.appendChild(fallback);
      }
      var shortLabels = {dashboard:'Home',profil:'Profil',struktur:'Struktur',master:'Data',hariEfektif:'Efektif',jurnal:'Jurnal',honor:'Honor',whatsapp:'WA',absensiGuruQr:'QR Guru',absensiQr:'QR',absensi:'Absen',absensiPembiasaan:'Biasaan',kurikulum:'Kurikulum',bimbinganKonseling:'BK',ppdb:'PPDB',pengumuman:'Info',kesiswaan:'Siswa',sarpras:'Sarpras',bendahara:'Bayar',pengaturan:'Atur',website:'Link'};
      var caption = document.createElement('span');
      caption.className = 'mobile-bottom-label';
      caption.textContent = shortLabels[key] || label;
      button.appendChild(caption);
      button.addEventListener('click', function(ev) { switchNav(key, ev); });
      bottom.appendChild(button);
    });
  }

  function applyRBACMenuVisibility() {
    var navItems = document.querySelectorAll('#sidebarNavList .nav-item[data-menu]');
    navItems.forEach(function(item) {
      var menuKey = item.getAttribute('data-menu');
      if (hasAccess(menuKey)) item.classList.remove('d-none');
      else item.classList.add('d-none');
    });
    var adminNav=document.getElementById('navAdministrasi'); if(adminNav){var anyAdmin=['kurikulum','bendahara','kesiswaan','bimbinganKonseling','sarpras'].some(function(k){return hasAccess(k);});adminNav.classList.toggle('d-none',!anyAdmin);}
    syncMobileBottomNav();
  }

  function getFirstAvailableMenu() {
    if (hasAccess('dashboard')) return 'dashboard';
    var allKeys = ['dashboard', 'profil', 'struktur', 'master', 'hariEfektif', 'jurnal', 'honor', 'absensi', 'absensiPembiasaan', 'kurikulum', 'bendahara', 'kesiswaan', 'bimbinganKonseling', 'sarpras', 'pengaturan', 'website', 'whatsapp', 'absensiGuruQr', 'absensiQr', 'ppdb', 'pengumuman'];
    for (var i = 0; i < allKeys.length; i++) {
      if (hasAccess(allKeys[i])) return allKeys[i];
    }
    return ''; // Tidak ada menu yang diizinkan.
  }

  function canEditMenu(menuKey) {
    if (menuKey === 'bimbinganKonseling') return canEditMenu('kesiswaan');
    if (!currentUser || String(currentUser.role).toLowerCase() === 'administrator') return true;
    var detail = window.userAksesDetail || {};
    if (detail[menuKey]) return detail[menuKey] === 'edit';
    return hasAccess(menuKey); // kompatibilitas akun lama
  }

  function applyMenuEditMode(menuKey) {
    var section = document.getElementById('sec-' + menuKey);
    if (!section) return;
    var editable = canEditMenu(menuKey);
    section.querySelectorAll('button[onclick], input[type="file"]').forEach(function(el) {
      var action = (el.getAttribute('onclick') || '').toLowerCase();
      var isMutation = /save|simpan|delete|hapus|edit|openmodal|upload|tambah|add|update|import/.test(action) || el.type === 'file';
      if (isMutation) {
        el.disabled = !editable;
        el.title = editable ? '' : 'Hak akses hanya melihat';
        if (!editable) el.classList.add('permission-readonly'); else el.classList.remove('permission-readonly');
      }
    });
    if (!editable) {
      section.querySelectorAll('input:not([type="file"]), textarea, select').forEach(function(el) {
        var id = (el.id || '').toLowerCase();
        var isFilter = /bulan|tanggal|search|cari|filter|kelasselect|rekapharian|rekapbulanan/.test(id) || el.type === 'month' || el.type === 'date';
        if (!isFilter && !el.closest('.modal')) {
          el.setAttribute('data-permission-readonly', '1');
          if (el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'radio') el.disabled = true;
          else el.readOnly = true;
        }
      });
    } else {
      section.querySelectorAll('[data-permission-readonly="1"]').forEach(function(el) { el.readOnly = false; el.disabled = false; el.removeAttribute('data-permission-readonly'); });
    }
  }

  function switchNav(targetKey, e) {
    if (e) e.preventDefault();

    if (!hasAccess(targetKey)) {
      appNotify('Akses Ditolak: Anda tidak memiliki izin untuk membuka menu ini!');
      return;
    }

    if (currentUser) showMasdaLoader(targetKey);
    if(['kurikulum','bendahara','kesiswaan','bimbinganKonseling','sarpras'].indexOf(targetKey)>-1){var sub=document.getElementById('administrasiSubmenu');if(sub&&!sub.classList.contains('show'))bootstrap.Collapse.getOrCreateInstance(sub,{toggle:false}).show();}
    document.querySelectorAll('.content-section').forEach(function(sec) { sec.classList.add('d-none'); });
    document.querySelectorAll('#sidebarNavList .nav-link').forEach(function(lnk) { lnk.classList.remove('active'); });

    var targetSec = document.getElementById('sec-' + targetKey);
    if (targetSec) {
      targetSec.classList.remove('d-none');
      // Paksa repaint pada Android Chrome selepas menukar menu.
      targetSec.style.visibility = 'visible';
      targetSec.style.transform = 'none';
      targetSec.style.display = '';
      void targetSec.getBoundingClientRect().height;
      requestAnimationFrame(function() {
        void targetSec.getBoundingClientRect().height;
        targetSec.style.transform = 'none';
        if (window.matchMedia('(max-width: 767.98px)').matches) {
          window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
          setTimeout(function() { window.dispatchEvent(new Event('resize')); void targetSec.offsetHeight; }, 80);
        }
      });
    }
    // Tutup overlay segera setelah section tujuan ditampilkan. Pemanggilan API
    // untuk memuat data menu berjalan asynchronous dan tidak boleh mengunci UI.
    if (currentUser) hideMasdaLoader(250);
    applyMenuEditMode(targetKey);
    if(targetKey==='bendahara') initBendahara();

    var activeNavItem = document.querySelector('#sidebarNavList .nav-item[data-menu="' + targetKey + '"] .nav-link');
    if (activeNavItem) activeNavItem.classList.add('active');
    syncMobileBottomNav(targetKey);
    var activeBottomItem = document.querySelector('#mobileBottomNav .mobile-bottom-item[data-menu="' + targetKey + '"]');
    if (activeBottomItem && window.matchMedia('(max-width: 767.98px)').matches) {
      activeBottomItem.scrollIntoView({ behavior:'smooth', block:'nearest', inline:'center' });
    }

    var sidebarEl = document.getElementById('sidebarMenu');
    var bsOffcanvas = sidebarEl ? bootstrap.Offcanvas.getInstance(sidebarEl) : null;
    if (bsOffcanvas) bsOffcanvas.hide();

    // Android Chrome kadang tidak mengecat ulang konten setelah offcanvas ditutup.
    // Pertahankan header fixed, lalu lakukan repaint ringan pada section aktif.
    if (window.matchMedia('(max-width: 767.98px)').matches) {
      var resetMobileMenuViewport = function() {
        var app = document.getElementById('mainApp');
        var activeSection = document.getElementById('sec-' + targetKey);
        if (app) { app.style.visibility = 'visible'; void app.offsetHeight; }
        if (activeSection) {
          activeSection.classList.remove('d-none');
          activeSection.style.display = '';
          activeSection.style.visibility = 'visible';
          activeSection.style.opacity = '1';
          void activeSection.getBoundingClientRect().height;
        }

        var resetScroll = function() {
          window.scrollTo(0, 0);
          document.documentElement.scrollTop = 0;
          document.body.scrollTop = 0;
          if (app) app.scrollTop = 0;
        };
        resetScroll();

        requestAnimationFrame(function() {
          if (activeSection) {
            // Membaca layout dan mengganti opacity sementara memicu repaint
            // tanpa mengubah ukuran/posisi section atau mengganggu header.
            void activeSection.getBoundingClientRect();
            activeSection.style.opacity = '0.999';
            void activeSection.offsetHeight;
            activeSection.style.opacity = '1';
          }
          // Nudge scroll 1px lalu kembali ke atas: membantu Chrome Android
          // menyegarkan viewport setelah perubahan kelas d-none/offcanvas.
          window.scrollTo(0, 1);
          requestAnimationFrame(function() {
            resetScroll();
            if (activeSection) void activeSection.getBoundingClientRect().height;
          });
        });
      };
      if (sidebarEl && sidebarEl.classList.contains('show')) {
        sidebarEl.addEventListener('hidden.bs.offcanvas', resetMobileMenuViewport, { once: true });
      }
      [0, 120, 300, 550].forEach(function(delay) { setTimeout(resetMobileMenuViewport, delay); });
    }

    if (targetKey === 'bendahara') { if (currentUser && String(currentUser.role || '').toLowerCase() === 'siswa') { var ap=document.getElementById('bendaharaAdminPanel'),sp=document.getElementById('bendaharaSiswaPanel'); if(ap)ap.classList.add('d-none'); if(sp)sp.classList.remove('d-none'); loadBendaharaSiswa(); } else { var ap2=document.getElementById('bendaharaAdminPanel'),sp2=document.getElementById('bendaharaSiswaPanel'); if(ap2)ap2.classList.remove('d-none'); if(sp2)sp2.classList.add('d-none'); loadBendahara(); } }
    if (targetKey === 'honor') loadHonorGuru();
    if (targetKey === 'hariEfektif') loadHariEfektif();
    if (targetKey === 'website') loadWebsiteTerkait();
    if (targetKey === 'whatsapp') loadWaGateway();
    if (targetKey === 'whatsapp') loadAbsensiGerbang();
    if (targetKey === 'ppdb') loadPPDB();
    if (targetKey === 'dashboard') { refreshDashboard(); refreshStatistikPembiasaan(); }
    if (targetKey === 'absensi') loadAbsensiKelasOptions();
    if (targetKey === 'absensiPembiasaan') loadAbsensiPembiasaanPage();
    if (targetKey === 'absensiQr') { updateQrAttendanceClock(); setQrAttendanceMode((document.getElementById('qrAttendanceMode')||{}).value||'masuk'); }
    if (targetKey === 'absensiGuruQr') { loadGuruLeaveOptions(); updateGuruQrMode(); }
    if (targetKey === 'kurikulum') { if (isAdminUser()) { var gd=document.getElementById('guruAttendanceDate'); if(gd && !gd.value) gd.value=getLocalTodayStr(); var gm=document.getElementById('guruAttendanceMonth'); if(gm && !gm.value) gm.value=getLocalTodayStr().slice(0,7); var sd=document.getElementById('studentAttendanceDate'); if(sd&&!sd.value)sd.value=getLocalTodayStr(); var sm=document.getElementById('studentAttendanceMonth'); if(sm&&!sm.value)sm.value=getLocalTodayStr().slice(0,7); loadKurikulumTab(window.kurikulumCurrentTab||'guru'); } }
    if (targetKey === 'bimbinganKonseling') { loadKesiswaanData(); }
    if (targetKey === 'pengumuman') loadPengumuman();
    if (targetKey === 'profil' && schoolMap) {
      setTimeout(function() { schoolMap.invalidateSize(); }, 300);
    }
    if (currentUser) hideMasdaLoader(520);
  }

  async function logout(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    try {
      var confirmed = window.confirm('Apakah Anda yakin ingin keluar dari aplikasi siMADA?');
      if (!confirmed) return;

      // Logout bersifat lokal seperti alur aplikasi sebelumnya; reset seluruh status sesi UI.
      showMasdaLoader('logout');
      var savedToken = '';
      try { savedToken = sessionStorage.getItem(MASDA_SESSION_KEY) || ''; sessionStorage.removeItem(MASDA_SESSION_KEY); } catch (e) {}
      if (savedToken && window.google && google.script && google.script.run) {
        google.script.run.logoutSession(savedToken);
      }
      currentUser = null;
      userAksesList = [];
      window.userAksesDetail = {};
      window.currentUser = null;

      var mainApp = document.getElementById('mainApp');
      var loginPage = document.getElementById('loginPage');
      var publicHome = document.getElementById('publicHomePage');
      if (mainApp) mainApp.classList.add('d-none');
      if (loginPage) loginPage.classList.add('d-none');
      if (publicHome) publicHome.classList.remove('d-none');
      try { sessionStorage.removeItem('MASDA_HOME_TARGET_MENU'); } catch (e) {}

      var user = document.getElementById('loginUser');
      var pass = document.getElementById('loginPass');
      if (user) user.value = '';
      if (pass) pass.value = '';

      // Bersihkan modal/backdrop yatim agar halaman login tetap bisa diklik.
      closeAppConfirm(false);
      if (!document.querySelector('.modal.show')) {
        document.querySelectorAll('.modal-backdrop').forEach(function(backdrop) { backdrop.remove(); });
        document.body.classList.remove('modal-open');
        document.body.style.removeProperty('padding-right');
        document.body.style.removeProperty('overflow');
      }
      hideMasdaLoader(450);
    } catch (err) {
      closeAppConfirm(false);
      hideMasdaLoader(0);
      appNotify('Tidak dapat keluar dari aplikasi: ' + (err && err.message ? err.message : err), 'error');
    }
  }

  // ==========================================
  // PEMUATAN DATA SESUAI HAK AKSES
  // ==========================================
  function loadAllAppData() {
    if (hasAccess('dashboard')) refreshDashboard();
    if (hasAccess('struktur')) loadStrukturData();
    if (hasAccess('master') || hasAccess('jurnal') || hasAccess('absensi') || hasAccess('kesiswaan')) loadMasterData();
    if (hasAccess('jurnal')) loadJurnalData();
    if (hasAccess('kesiswaan') || hasAccess('bimbinganKonseling')) loadKesiswaanData();
    if (hasAccess('sarpras')) loadSarprasData();
    if (hasAccess('pengaturan')) loadPenggunaData();
  }

  // Jam dan tanggal real-time pada kartu Statistik Kehadiran Guru.
  var dashGuruClockTimer = null;
  function updateDashGuruLiveClock() {
    var el = document.getElementById('dashGuruLiveTime');
    if (!el) return;
    var now = new Date();
    var hari = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
    var bulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    var tanggal = hari[now.getDay()] + ', ' + now.getDate() + ' ' + bulan[now.getMonth()] + ' ' + now.getFullYear();
    var jam = [now.getHours(), now.getMinutes(), now.getSeconds()].map(function(v){ return String(v).padStart(2,'0'); }).join(':');
    el.textContent = tanggal + ' • ' + jam;
  }
  function startDashGuruLiveClock() {
    updateDashGuruLiveClock();
    if (dashGuruClockTimer) clearInterval(dashGuruClockTimer);
    dashGuruClockTimer = setInterval(updateDashGuruLiveClock, 1000);
  }
  startDashGuruLiveClock();
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) updateDashGuruLiveClock(); });

  function updateDashboardAttendanceBar(barId, percent, paletteOffset, isTeacher) {
    var bar=document.getElementById(barId);
    if(!bar) return;
    var value=Number(percent);
    if(!isFinite(value)) value=0;
    value=Math.max(0,Math.min(100,value));
    bar.style.width=value+'%';
    // Warna tetap berdasarkan kategori agar perubahan status mudah dibaca.
    var statusColors = {
      dashBarHadir: ['#34d399', '#059669'],
      dashBarBolos: ['#fb7185', '#e11d48'],
      dashBarIzin: ['#fbbf24', '#d97706'],
      dashBarSakit: ['#60a5fa', '#2563eb'],
      dashBarAlpha: ['#a3e635', '#16a34a'],
      dashBarGuruHadir: ['#e879f9', '#c026d3'],
      dashBarGuruTidakHadir: ['#c084fc', '#7c3aed']
    };
    var colors = statusColors[barId] || (isTeacher ? ['#e879f9','#7c3aed'] : ['#34d399','#059669']);
    bar.style.background='linear-gradient(90deg, '+colors[0]+', '+colors[1]+')';
    bar.style.opacity = value > 0 ? '1' : '0.35';
    bar.setAttribute('aria-valuenow',String(value));
    bar.setAttribute('aria-valuemin','0');
    bar.setAttribute('aria-valuemax','100');
  }

  function updateDashboardTotalBars(siswa, guru, kelas) {
    var values = [
      ['dashBarTotalSiswa', Number(siswa) || 0],
      ['dashBarTotalGuru', Number(guru) || 0],
      ['dashBarTotalKelas', Number(kelas) || 0]
    ];
    var maxValue = Math.max.apply(null, values.map(function(item) { return item[1]; }));
    values.forEach(function(item) {
      var bar = document.getElementById(item[0]);
      if (!bar) return;
      var width = maxValue > 0 ? (item[1] / maxValue) * 100 : 0;
      bar.style.width = width + '%';
      bar.setAttribute('aria-valuenow', String(item[1]));
      bar.setAttribute('aria-valuemin', '0');
      bar.setAttribute('aria-valuemax', String(maxValue));
      bar.setAttribute('role', 'progressbar');
    });
  }

  function refreshDashboard() {
    google.script.run.withSuccessHandler(function(data) {
      document.getElementById('dashSiswa').innerText = data.siswa || 0;
      document.getElementById('dashGuru').innerText = data.guru || 0;
      document.getElementById('dashKelas').innerText = data.kelas || 0;
      updateDashboardTotalBars(data.siswa || 0, data.guru || 0, data.kelas || 0);

      if (data.absensiHariIni) {
        // Siswa yang terlambat tetap dihitung hadir di Madrasah.
        // Sakit dan izin tetap kategori terpisah, tidak ditambahkan ke hadir.
        var totalHadirDashboard = (Number(data.absensiHariIni.totalHadir) || 0) + (Number(data.absensiHariIni.totalTerlambat) || 0);
        var pctHadirDashboard = Math.min(100, (Number(data.absensiHariIni.pctHadir) || 0) + (Number(data.absensiHariIni.pctTerlambat) || 0));
        document.getElementById('dashPctHadir').innerText = pctHadirDashboard + '%';
        document.getElementById('dashSubHadir').innerText = totalHadirDashboard + ' Siswa Hadir (termasuk terlambat)';
        document.getElementById('dashPctBolos').innerText = data.absensiHariIni.pctBolos + '%';
        document.getElementById('dashSubBolos').innerText = data.absensiHariIni.totalBolos + ' Siswa Bolos';
        var pA=document.getElementById('dashPctAlpha'),sA=document.getElementById('dashSubAlpha');
        if(pA)pA.innerText=(data.absensiHariIni.pctAlpha||0)+'%';
        if(sA)sA.innerText=(data.absensiHariIni.totalAlpha||0)+' Siswa Alpha';
        updateDashboardAttendanceBar('dashBarAlpha',data.absensiHariIni.pctAlpha||0,285,false);
        var pT=document.getElementById('dashPctTerlambat'),sT=document.getElementById('dashSubTerlambat');
        if(pT)pT.innerText=(data.absensiHariIni.pctTerlambat||0)+'%';
        if(sT)sT.innerText=(data.absensiHariIni.totalTerlambat||0)+' Siswa Terlambat';
        updateDashboardAttendanceBar('dashBarTerlambat',data.absensiHariIni.pctTerlambat||0,35,false);
        updateDashboardAttendanceBar('dashBarHadir', pctHadirDashboard, 0, false);
        updateDashboardAttendanceBar('dashBarBolos', data.absensiHariIni.pctBolos, 58, false);
        var pI=document.getElementById('dashPctIzin'),pS=document.getElementById('dashPctSakit'),sI=document.getElementById('dashSubIzin'),sS=document.getElementById('dashSubSakit');
        if(pI)pI.innerText=(data.absensiHariIni.pctIzin||0)+'%'; if(pS)pS.innerText=(data.absensiHariIni.pctSakit||0)+'%';
        if(sI)sI.innerText=(data.absensiHariIni.totalIzin||0)+' Siswa Izin'; if(sS)sS.innerText=(data.absensiHariIni.totalSakit||0)+' Siswa Sakit';
        updateDashboardAttendanceBar('dashBarIzin', data.absensiHariIni.pctIzin||0, 118, false);
        updateDashboardAttendanceBar('dashBarSakit', data.absensiHariIni.pctSakit||0, 205, false);
      }

      if (data.absensiGuruHariIni) {
        document.getElementById('dashGuruPctHadir').innerText = data.absensiGuruHariIni.pctHadir + '%';
        document.getElementById('dashGuruPctTidakHadir').innerText = data.absensiGuruHariIni.pctTidakHadir + '%';
        updateDashboardAttendanceBar('dashBarGuruHadir', data.absensiGuruHariIni.pctHadir, 0, true);
        updateDashboardAttendanceBar('dashBarGuruTidakHadir', data.absensiGuruHariIni.pctTidakHadir, 72, true);
        var guruStats=[['Tepat','pctTepatWaktu'],['Terlambat','pctTerlambat'],['Izin','pctIzin'],['Sakit','pctSakit'],['PulangTepat','pctPulangTepatWaktu'],['PulangAwal','pctPulangAwal']];
        guruStats.forEach(function(item,idx){var val=Number(data.absensiGuruHariIni[item[1]])||0;var label=document.getElementById('dashGuruPct'+item[0]);if(label)label.innerText=val+'%';updateDashboardAttendanceBar('dashBarGuru'+item[0],val,[145,35,190,260,155,15][idx],true);});
      }

      if (data.sarpras) {
        renderSarprasConditionSummary(data.sarpras.baik, data.sarpras.ringan, data.sarpras.berat, data.sarpras.totalUnit);
      }
    }).withFailureHandler(function(err) {
      console.error('[siMADA dashboard]', err);
      appNotify('Dashboard belum dapat diperbarui: ' + (err && err.message ? err.message : err), 'error');
    }).getDashboardSummary();
  }
  // Statistik dashboard disegarkan berkala agar perubahan Hadir/Izin/Sakit/Alpha segera terlihat.
  if(!window.masdaDashboardRefreshTimer){
    window.masdaDashboardRefreshTimer=window.setInterval(function(){
      var sec=document.getElementById('sec-dashboard');
      if(!document.hidden && sec && !sec.classList.contains('d-none')) refreshDashboard();
    },30000);
  }

  function renderSarprasConditionSummary(baik, ringan, berat, totalUnit) {
    baik = Math.max(0, Number(baik) || 0);
    ringan = Math.max(0, Number(ringan) || 0);
    berat = Math.max(0, Number(berat) || 0);
    var total = Math.max(0, Number(totalUnit) || (baik + ringan + berat));
    var kondisiTotal = baik + ringan + berat;
    var denominator = kondisiTotal || total;
    var items = [
      {value:baik,pctId:'dashSarprasPctBaik',countId:'dashSarprasCountBaik',gaugeId:'dashSarprasGaugeBaik'},
      {value:ringan,pctId:'dashSarprasPctRingan',countId:'dashSarprasCountRingan',gaugeId:'dashSarprasGaugeRingan'},
      {value:berat,pctId:'dashSarprasPctBerat',countId:'dashSarprasCountBerat',gaugeId:'dashSarprasGaugeBerat'}
    ];
    items.forEach(function(item){
      var pct=denominator>0?Math.round(item.value/denominator*100):0;
      var pctEl=document.getElementById(item.pctId),countEl=document.getElementById(item.countId),gaugeEl=document.getElementById(item.gaugeId);
      if(pctEl)pctEl.textContent=pct+'%';
      if(countEl)countEl.textContent=item.value.toLocaleString('id-ID');
      if(gaugeEl)gaugeEl.style.setProperty('--gauge-pct',pct);
    });
    var header=document.getElementById('dashSarprasTotalHeader');
    if(header)header.textContent=total.toLocaleString('id-ID')+' Total Unit';
    // Urutan grafik disamakan dengan lingkaran di bawahnya:
    // Kondisi Baik -> Rusak Ringan -> Rusak Berat.
    renderChartSarprasTrend([
      denominator>0?Math.round(baik/denominator*100):0,
      denominator>0?Math.round(ringan/denominator*100):0,
      denominator>0?Math.round(berat/denominator*100):0
    ]);
  }

  function renderChartSarprasTrend(values) {
    var canvas=document.getElementById('chartSarprasTrend');
    if(!canvas || typeof Chart==='undefined') return;
    if(sarprasChart) sarprasChart.destroy();
    var ctx=canvas.getContext('2d');
    var red='#ff3b30', yellow='#ffc928', green='#16c96b';
    sarprasChart=new Chart(ctx,{
      type:'line',
      data:{
        labels:['Kondisi Baik','Rusak Ringan','Rusak Berat'],
        datasets:[{
          data:values,
          fill:true,
          backgroundColor:function(context){
            var chart=context.chart,area=chart.chartArea;
            if(!area) return 'rgba(255,201,40,.12)';
            var gradient=chart.ctx.createLinearGradient(area.left,0,area.right,0);
            gradient.addColorStop(0,'rgba(22,201,107,.22)');
            gradient.addColorStop(.5,'rgba(255,201,40,.19)');
            gradient.addColorStop(1,'rgba(255,59,48,.24)');
            return gradient;
          },
          borderColor:yellow,
          segment:{
            borderColor:function(context){
              var chart=context.chart,area=chart.chartArea;
              if(!area) return yellow;
              var p0=context.p0.x,p1=context.p1.x;
              var gradient=chart.ctx.createLinearGradient(p0,0,p1,0);
              if(context.p0DataIndex===0){
                gradient.addColorStop(0,green);
                gradient.addColorStop(1,yellow);
              }else{
                gradient.addColorStop(0,yellow);
                gradient.addColorStop(1,red);
              }
              return gradient;
            }
          },
          borderWidth:4,tension:.28,
          pointRadius:5,pointHoverRadius:7,
          pointBackgroundColor:'#fff',
          pointBorderColor:[green,yellow,red],
          pointBorderWidth:3
        }]
      },
      options:{
        responsive:true,maintainAspectRatio:false,
        interaction:{intersect:false,mode:'index'},
        plugins:{legend:{display:false},tooltip:{callbacks:{label:function(c){return c.parsed.y+'%';}}}},
        scales:{
          x:{grid:{display:false},border:{display:false},ticks:{color:function(context){return [green,'#d99b00',red][context.index]||'#98a3b5';},font:{size:10,weight:'700'}}},
          y:{display:false,min:0,max:100,grid:{display:false},border:{display:false}}
        }
      }
    });
  }

  // ==========================================
  // PROFIL Madrasah & PETA GPS
  // ==========================================
  // Muat logo Madrasah sejak halaman login dibuka, tidak harus menunggu pengguna masuk.
  function loadLoginLogo() {
    if (!(window.google && google.script && google.script.run)) return;
    google.script.run
      .withSuccessHandler(function(p) {
        if (!p || !p['Logo']) return;
        var src = String(p['Logo']);
        var loginLogo = document.getElementById('loginLogoContainer');
        if (loginLogo) loginLogo.innerHTML = '<img src="' + src.replace(/"/g, '&quot;') + '" class="login-logo-img rounded" alt="Logo Madrasah" onerror="this.style.display=\'none\'">';
        var loaderWrap = document.getElementById('masdaLoaderLogoWrap');
        if (loaderWrap) loaderWrap.innerHTML = '<img class="loader-logo" alt="Logo siMADA" src="' + src.replace(/"/g, '&quot;') + '">';
      })
      .withFailureHandler(function(err) { console.warn('Logo Madrasah belum dapat dimuat:', err); })
      .getProfil();
  }

  function loadProfilData() {
    google.script.run.withSuccessHandler(function(p) {
      globalPrintSchoolProfile = p || {};
      updatePrintSchoolBranding();
      // Nama merek aplikasi konsisten untuk semua peran pengguna.
      // Nama resmi Madrasah tetap disimpan dan ditampilkan pada formulir Profil Madrasah.
      document.getElementById('loginSchoolName').innerText = 'siMADA';
      document.getElementById('mobileSchoolName').innerText = 'siMADA';
      document.getElementById('sidebarSchoolName').innerText = 'siMADA';
      document.getElementById('printSchoolTitle').innerText = 'siMADA';

      document.getElementById('profNama').value = p['Nama Madrasah'] || '';
      document.getElementById('profNism').value = p['NISM'] || '';
      document.getElementById('profNpsn').value = p['NPSN'] || '';
      document.getElementById('profKepsek').value = p['Kepala Madrasah'] || '';
      document.getElementById('profPhone').value = p['No. Handphone'] || p['No. HP'] || p['No HP'] || p['No. Telepon'] || p['Telepon'] || '';
      document.getElementById('profEmail').value = p['Email'] || p['Email Madrasah'] || '';
      document.getElementById('profVisiMisi').value = p['Visi Misi'] || '';

      var lat = parseFloat(p['Latitude']) || -6.200000;
      var lng = parseFloat(p['Longitude']) || 106.816666;
      var rad = parseInt(p['Radius'], 10) || 100;

      document.getElementById('profLat').value = lat;
      document.getElementById('profLng').value = lng;
      document.getElementById('profRadius').value = rad;

      if (p['Logo']) {
        document.getElementById('profLogoBase64').value = p['Logo'];
        document.getElementById('imgLogoPreview').src = p['Logo'];
        document.getElementById('logoPreviewContainer').classList.remove('d-none');
        document.getElementById('loginLogoContainer').innerHTML = '<img src="' + p['Logo'] + '" class="login-logo-img rounded" alt="Logo">';
        document.getElementById('sidebarLogoContainer').innerHTML = '<img src="' + p['Logo'] + '" class="brand-logo-img rounded" alt="Logo">';
        var mobileLogo = document.getElementById('mobileAppLogo');
        if (mobileLogo) { mobileLogo.src = p['Logo']; mobileLogo.style.display = 'block'; }
        var sidebarMobileLogo = document.getElementById('sidebarMobileLogo');
        if (sidebarMobileLogo) { sidebarMobileLogo.src = p['Logo']; sidebarMobileLogo.style.display = 'block'; }
      }

      initSchoolMap(lat, lng, rad);
    }).getProfil();
  }

  function previewLogo(e) {
    var file = e.target.files[0];
    if (file) {
      var reader = new FileReader();
      reader.onload = function(evt) {
        document.getElementById('profLogoBase64').value = evt.target.result;
        document.getElementById('imgLogoPreview').src = evt.target.result;
        document.getElementById('logoPreviewContainer').classList.remove('d-none');
      };
      reader.readAsDataURL(file);
    }
  }

  function initSchoolMap(lat, lng, radius) {
    if (!schoolMap) {
      schoolMap = L.map('schoolMap').setView([lat, lng], 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
      }).addTo(schoolMap);

      schoolMarker = L.marker([lat, lng], { draggable: true }).addTo(schoolMap);
      schoolCircle = L.circle([lat, lng], { radius: radius, color: '#0284c7', fillColor: '#38bdf8', fillOpacity: 0.3 }).addTo(schoolMap);

      schoolMarker.on('dragend', function() {
        var pos = schoolMarker.getLatLng();
        document.getElementById('profLat').value = pos.lat.toFixed(6);
        document.getElementById('profLng').value = pos.lng.toFixed(6);
        updateMapFromInputs();
      });

      schoolMap.on('click', function(e) {
        schoolMarker.setLatLng(e.latlng);
        document.getElementById('profLat').value = e.latlng.lat.toFixed(6);
        document.getElementById('profLng').value = e.latlng.lng.toFixed(6);
        updateMapFromInputs();
      });
    } else {
      schoolMap.setView([lat, lng], 16);
      schoolMarker.setLatLng([lat, lng]);
      schoolCircle.setLatLng([lat, lng]);
      schoolCircle.setRadius(radius);
    }
  }

  function updateMapFromInputs() {
    var lat = parseFloat(document.getElementById('profLat').value) || -6.200000;
    var lng = parseFloat(document.getElementById('profLng').value) || 106.816666;
    var rad = parseInt(document.getElementById('profRadius').value, 10) || 100;

    if (schoolMap && schoolMarker && schoolCircle) {
      schoolMarker.setLatLng([lat, lng]);
      schoolCircle.setLatLng([lat, lng]);
      schoolCircle.setRadius(rad);
      schoolMap.panTo([lat, lng]);
    }
  }

  function getLocationGPS() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(function(pos) {
        document.getElementById('profLat').value = pos.coords.latitude.toFixed(6);
        document.getElementById('profLng').value = pos.coords.longitude.toFixed(6);
        updateMapFromInputs();
        appNotify('Lokasi GPS berhasil ditemukan!');
      }, function(err) {
        appNotify('Gagal mengambil GPS: ' + err.message);
      });
    } else {
      appNotify('Browser tidak mendukung Fitur Geolocation GPS.');
    }
  }

  function submitProfil() {
    var data = {
      'Nama Madrasah': document.getElementById('profNama').value,
      'NISM': document.getElementById('profNism').value,
      'NPSN': document.getElementById('profNpsn').value,
      'Kepala Madrasah': document.getElementById('profKepsek').value,
      'No. Handphone': document.getElementById('profPhone').value,
      'Email': document.getElementById('profEmail').value,
      'Visi Misi': document.getElementById('profVisiMisi').value,
      'Logo': document.getElementById('profLogoBase64').value,
      'Latitude': document.getElementById('profLat').value,
      'Longitude': document.getElementById('profLng').value,
      'Radius': document.getElementById('profRadius').value
    };

    google.script.run.withSuccessHandler(function(res) {
      appNotify(res);
      loadProfilData();
    }).simpanProfil(data);
  }

  // ==========================================
  // STRUKTUR ORGANISASI
  // ==========================================
  function loadStrukturData() {
    google.script.run.withSuccessHandler(function(list) {
      globalStrukturData = list || [];
      renderStrukturTree(globalStrukturData);
      populateStrukturParentSelect();
    }).getStruktur();
  }

  function populateStrukturParentSelect() {
    var opts = '<option value="">-- Posisi Utama / Root --</option>';
    globalStrukturData.forEach(function(item) {
      opts += '<option value="' + item.id + '">' + item.nama + ' (' + item.jabatan + ')</option>';
    });
    document.getElementById('stParent').innerHTML = opts;
    document.getElementById('editStParent').innerHTML = opts;
  }

  function renderStrukturTree(list) {
    var view = document.getElementById('treeGraphicView');
    if (!list || list.length === 0) {
      view.innerHTML = '<div class="text-muted py-4">Belum ada data struktur organisasi.</div>';
      return;
    }

    var map = {}, roots = [];
    list.forEach(function(item) {
      map[item.id] = { id: item.id, nama: item.nama, jabatan: item.jabatan, parentId: item.parentId, children: [] };
    });

    list.forEach(function(item) {
      if (item.parentId && map[item.parentId]) {
        map[item.parentId].children.push(map[item.id]);
      } else {
        roots.push(map[item.id]);
      }
    });

    function buildHtml(node) {
      var html = '<li>';
      html += '  <div class="org-card">';
      html += '    <strong>' + node.nama + '</strong>';
      html += '    <small>' + node.jabatan + '</small>';
      html += '    <div class="btn-group mt-1 no-print">';
      html += '      <button class="btn btn-outline-primary btn-xs" onclick="openEditStrukturModal(\'' + node.id + '\')"><i class="bi bi-pencil"></i></button>';
      html += '      <button class="btn btn-outline-danger btn-xs" onclick="deleteStrukturItem(\'' + node.id + '\')"><i class="bi bi-trash"></i></button>';
      html += '    </div>';
      html += '  </div>';

      if (node.children && node.children.length > 0) {
        html += '<ul>';
        node.children.forEach(function(child) { html += buildHtml(child); });
        html += '</ul>';
      }
      html += '</li>';
      return html;
    }

    var treeHtml = '<ul>';
    roots.forEach(function(root) { treeHtml += buildHtml(root); });
    treeHtml += '</ul>';

    view.innerHTML = treeHtml;
  }

  function addStrukturItem() {
    var nama = document.getElementById('stNama').value.trim();
    var jab = document.getElementById('stJabatan').value.trim();
    var parentId = document.getElementById('stParent').value;

    if (!nama || !jab) {
      appNotify('Nama dan Jabatan wajib diisi!');
      return;
    }

    var newId = String(new Date().getTime());
    globalStrukturData.push({ id: newId, nama: nama, jabatan: jab, parentId: parentId });
    document.getElementById('stNama').value = '';
    document.getElementById('stJabatan').value = '';

    renderStrukturTree(globalStrukturData);
    populateStrukturParentSelect();
  }

  function openEditStrukturModal(id) {
    var item = globalStrukturData.find(function(x) { return String(x.id) === String(id); });
    if (!item) return;

    document.getElementById('editStId').value = item.id;
    document.getElementById('editStNama').value = item.nama;
    document.getElementById('editStJabatan').value = item.jabatan;
    document.getElementById('editStParent').value = item.parentId || '';

    new bootstrap.Modal(document.getElementById('modalEditStruktur')).show();
  }

  function saveEditStrukturModal() {
    var id = document.getElementById('editStId').value;
    var item = globalStrukturData.find(function(x) { return String(x.id) === String(id); });
    if (item) {
      item.nama = document.getElementById('editStNama').value.trim();
      item.jabatan = document.getElementById('editStJabatan').value.trim();
      item.parentId = document.getElementById('editStParent').value;

      renderStrukturTree(globalStrukturData);
      populateStrukturParentSelect();
      hideModal('modalEditStruktur');
    }
  }

  async function deleteStrukturItem(id) {
    if (window.confirm('Hapus pejabat ini dari struktur?')) {
      globalStrukturData = globalStrukturData.filter(function(x) { return String(x.id) !== String(id); });
      renderStrukturTree(globalStrukturData);
      populateStrukturParentSelect();
    }
  }

  function simpanStrukturLengkap() {
    google.script.run.withSuccessHandler(function(res) {
      appNotify(res);
      loadStrukturData();
    }).simpanStruktur(globalStrukturData);
  }

  function zoomStruktur(val) {
    currentZoomLevel = Math.min(1.8, Math.max(0.4, currentZoomLevel + val));
    applyStrukturZoom();
  }

  function resetZoomStruktur() {
    currentZoomLevel = 1.0;
    applyStrukturZoom();
  }

  function applyStrukturZoom() {
    document.getElementById('treeGraphicView').style.transform = 'scale(' + currentZoomLevel + ')';
    document.getElementById('zoomLevelIndicator').innerText = Math.round(currentZoomLevel * 100) + '%';
  }

  // ==========================================
  // DATA MASTER: GURU, KELAS, SISWA, JADWAL
  // ==========================================
  function loadMasterData() {
    google.script.run.withSuccessHandler(function(data) {
      globalMasterData = data;
      populateSarprasResponsibleSelect();
      renderTableGuru(data.guru || []);
      renderTableKelas(data.kelas || []);
      renderTableSiswa(data.siswa || []);
      renderTableJadwal(data.jadwal || []);
      populateAllDropdowns();
      populateJurnalExportClassFilter();
    }).getMasterData();
  }

  function populateAllDropdowns() {
    var gOpts = '<option value="">-- Pilih Guru --</option>';
    sortedMasterGuru(globalMasterData.guru).forEach(function(g) {
      // Potong tampilan mapel jika sangat panjang
      var shortMapel = g[3] && g[3].length > 25 ? g[3].substring(0, 25) + '...' : (g[3] || '-');
      gOpts += '<option value="' + g[1] + '">' + g[1] + ' (' + shortMapel + ')</option>';
    });

    var kOpts = '<option value="">-- Pilih Kelas --</option>';
    var kAllOpts = '<option value="">-- Semua Kelas --</option>';
    sortedMasterKelas(globalMasterData.kelas).forEach(function(k) {
      var opt = '<option value="' + k[1] + '">' + k[1] + '</option>';
      kOpts += opt;
      kAllOpts += opt;
    });

    var sOpts = '<option value="">-- Pilih Siswa --</option>';
    sortedMasterSiswa(globalMasterData.siswa).forEach(function(s) {
      sOpts += '<option value="' + s[0] + '|' + s[1] + '">' + s[1] + ' (' + s[2] + ')</option>';
    });

    document.getElementById('mkWali').innerHTML = gOpts;
    document.getElementById('msKelas').innerHTML = kOpts;
    document.getElementById('mjKelas').innerHTML = kOpts;
    document.getElementById('mjGuru').innerHTML = gOpts;
    updateJurnalGuruOptions();
    document.getElementById('absensiSelectKelas').innerHTML = kOpts;
    document.getElementById('rekapHarianKelas').innerHTML = kAllOpts;
    document.getElementById('rekapBulananKelas').innerHTML = kAllOpts;
    document.getElementById('kesiswaanSelectSiswa').innerHTML = sOpts;
  }

  // Pengurutan hanya pada sisi tampilan; urutan dan isi data di Spreadsheet tidak diubah.
  function masterSortText(a, b) {
    return String(a == null ? '' : a).trim().localeCompare(String(b == null ? '' : b).trim(), 'id', { sensitivity: 'base', numeric: true });
  }
  function sortedMasterGuru(list) { return (list || []).slice().sort(function(a,b){ return masterSortText(a[1],b[1]); }); }
  function sortedMasterKelas(list) { return (list || []).slice().sort(function(a,b){ return masterSortText(a[1],b[1]); }); }
  function sortedMasterSiswa(list) { return (list || []).slice().sort(function(a,b){ var byClass=masterSortText(a[2],b[2]); return byClass || masterSortText(a[1],b[1]); }); }

  // --- MASTER GURU ---
  function renderTableGuru(list) {
    var tbody=document.getElementById('tblMasterGuru');
    if(!list||!list.length){tbody.innerHTML='<tr><td colspan="13" class="text-center text-muted">Data Guru Kosong</td></tr>';return;}
    var html='';
    sortedMasterGuru(list).forEach(function(g){
      var nip=escapeHtml(g[0]||''), nama=escapeHtml(g[1]||'-');
      var initials=String(g[1]||'G').trim().split(/\s+/).slice(0,2).map(function(x){return x.charAt(0);}).join('').toUpperCase();
      var photo=String(g[11]||'').trim();
      var photoCell=photo ? '<img src="'+escapeHtml(photo)+'" alt="Foto guru" style="width:38px;height:38px;border-radius:50%;object-fit:cover">' : '<span class="guru-avatar-mini">'+escapeHtml(initials||'G')+'</span>';
      html+='<tr><td>'+photoCell+'</td><td class="text-nowrap">'+nip+'</td><td class="fw-semibold">'+nama+'</td><td>'+escapeHtml(g[13]||'-')+'</td>';
      html+='<td>'+escapeHtml(g[3]||'-')+'</td><td class="text-end text-nowrap">'+formatRupiah(Number(g[10])||0)+'</td>';
      html+='<td class="text-end text-nowrap">'+formatRupiah(Number(g[4])||0)+'</td><td class="text-end text-nowrap">'+formatRupiah(Number(g[5])||0)+'</td>';
      html+='<td><span class="badge rounded-pill text-bg-light border">'+escapeHtml(g[12]||'Guru')+'</span></td>';
      html+='<td><span class="badge '+(g[16]==='Sertifikasi'?'text-bg-success':'text-bg-secondary')+'">'+escapeHtml(g[16]||'Non-Sertifikasi')+'</span></td>';
      html+='<td>'+escapeHtml(g[6]||'-')+'</td><td class="text-muted">'+(g[7]?'••••••••':'-')+'</td>';
      html+='<td class="text-nowrap"><button type="button" class="btn btn-sm btn-outline-info me-1" title="Cetak ID Card Guru" data-nip="'+nip+'" onclick="printGuruIdCard(this.dataset.nip)"><i class="bi bi-person-badge"></i></button><button class="btn btn-sm btn-outline-primary me-1" title="Edit data guru" data-nip="'+nip+'" onclick="editGuru(this.dataset.nip)"><i class="bi bi-pencil"></i></button><button type="button" class="btn btn-sm btn-outline-danger" title="Hapus guru" data-nip="'+nip+'" onclick="deleteGuru(this.dataset.nip)"><i class="bi bi-trash"></i></button></td></tr>';
    });
    tbody.innerHTML=html;
  }


  var mgFotoDataUrl = '';
  function previewGuruPhoto(input) {
    var file=input&&input.files&&input.files[0];if(!file)return;
    if(!/^image\//i.test(file.type)){appNotify('File harus berupa gambar.','error');input.value='';return;}
    var reader=new FileReader();
    reader.onload=function(ev){
      var img=new Image();
      img.onload=function(){
        var maxSide=320,scale=Math.min(1,maxSide/Math.max(img.width,img.height));
        var canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
        var ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
        var quality=.78,dataUrl=canvas.toDataURL('image/jpeg',quality);
        while(dataUrl.length>44000&&quality>.35){quality-=.08;dataUrl=canvas.toDataURL('image/jpeg',quality);}
        if(dataUrl.length>45000){appNotify('Foto masih terlalu besar. Pilih foto lain dengan ukuran lebih kecil.','error');input.value='';return;}
        mgFotoDataUrl=dataUrl;document.getElementById('mgFotoData').value=dataUrl;
        document.getElementById('mgFotoPreview').innerHTML='<img src="'+dataUrl+'" style="width:76px;height:76px;object-fit:cover;border-radius:14px;border:1px solid #dbe3ef" alt="Preview foto guru">';
      };
      img.onerror=function(){appNotify('Foto tidak dapat dibaca. Silakan pilih file gambar lain.','error');};
      img.src=String(ev.target.result||'');
    };
    reader.readAsDataURL(file);
  }
  function openModalGuru() {
    ['mgOldNip','mgNip','mgNama','mgNoHp','mgMapel','mgUsername','mgPassword'].forEach(function(id){document.getElementById(id).value='';});
    document.getElementById('mgTransport').value='0';document.getElementById('mgJabatan').value='0';
    document.getElementById('mgTarif').value='0';document.getElementById('mgJabatanNama').value='Guru';document.getElementById('mgKategoriHonor').value='Pengajar';document.getElementById('mgStatusSertifikasi').value='Non-Sertifikasi';
    document.getElementById('mgFotoFile').value='';document.getElementById('mgFotoData').value='';document.getElementById('mgFotoPreview').innerHTML='';mgFotoDataUrl='';
    document.getElementById('mgPassword').placeholder='Tentukan password guru';
    document.getElementById('modalGuruTitle').innerText='Tambah Data Guru';
    new bootstrap.Modal(document.getElementById('modalGuru')).show();
  }
  function editGuru(nip) {
    var g=globalMasterData.guru.find(function(x){return String(x[0])===String(nip);});if(!g)return;
    document.getElementById('mgOldNip').value=g[0];document.getElementById('mgNip').value=g[0];document.getElementById('mgNama').value=g[1];document.getElementById('mgNoHp').value=g[13]||'';
    document.getElementById('mgMapel').value=g[3]||'';document.getElementById('mgTransport').value=g[4]||0;document.getElementById('mgJabatan').value=g[5]||0;
    document.getElementById('mgUsername').value=g[6]||'';document.getElementById('mgPassword').value='';
    document.getElementById('mgPassword').placeholder=g[7]?'Password tersimpan (isi jika ingin mengganti)':'Tentukan password guru';
    document.getElementById('mgTarif').value=g[10]||0;document.getElementById('mgJabatanNama').value=g[12]||'Guru';document.getElementById('mgKategoriHonor').value=g[15]||'Pengajar';document.getElementById('mgStatusSertifikasi').value=g[16]||'Non-Sertifikasi';
    mgFotoDataUrl=String(g[11]||'');document.getElementById('mgFotoData').value=mgFotoDataUrl;document.getElementById('mgFotoFile').value='';
    document.getElementById('mgFotoPreview').innerHTML=mgFotoDataUrl?'<img src="'+escapeHtml(mgFotoDataUrl)+'" style="width:76px;height:76px;object-fit:cover;border-radius:14px;border:1px solid #dbe3ef" alt="Foto guru">':'';
    document.getElementById('modalGuruTitle').innerText='Edit Data Guru';
    new bootstrap.Modal(document.getElementById('modalGuru')).show();
  }
  function saveGuruModal() {
    var data={oldNip:document.getElementById('mgOldNip').value,nip:document.getElementById('mgNip').value.trim(),
      nama:document.getElementById('mgNama').value.trim(),noHp:document.getElementById('mgNoHp').value.trim(),mapel:document.getElementById('mgMapel').value.trim(),
      transport:document.getElementById('mgTransport').value,tjJabatan:document.getElementById('mgJabatan').value,
      tarif:document.getElementById('mgTarif').value,jabatanNama:document.getElementById('mgJabatanNama').value.trim(),kategoriHonor:document.getElementById('mgKategoriHonor').value,statusSertifikasi:document.getElementById('mgStatusSertifikasi').value,
      foto:document.getElementById('mgFotoData').value||mgFotoDataUrl,username:document.getElementById('mgUsername').value.trim(),
      password:document.getElementById('mgPassword').value.trim()};
    if(!data.nip||!data.nama){appNotify('NIP dan Nama Guru wajib diisi!');return;}
    google.script.run.withSuccessHandler(function(res){appNotify(res,'success');hideModal('modalGuru');loadMasterData();refreshDashboard();})
      .withFailureHandler(function(err){appNotify('Gagal menyimpan guru: '+(err&&err.message?err.message:err),'error');}).simpanGuru(data);
  }

  async function deleteGuru(nip) {
    if (window.confirm('Hapus data guru NIP: ' + nip + '?')) {
      google.script.run.withSuccessHandler(function(res) {
        appNotify(res);
        loadMasterData();
        refreshDashboard();
      }).withFailureHandler(function(err) { appNotify('Gagal menghapus guru: ' + (err && err.message ? err.message : err), 'error'); }).hapusGuru(nip);
    }
  }

  // --- PERBAIKAN MODAL DATA MASTER ---
  // Semua modal master dipindahkan ke body agar tidak terpotong/tertutup
  // oleh parent dengan overflow, transform, atau stacking context.
  function prepareMasterModal(modalId) {
    var modalEl = document.getElementById(modalId);
    if (!modalEl) return null;
    if (modalEl.parentElement !== document.body) document.body.appendChild(modalEl);
    if (!modalEl.dataset.masterModalCleanupBound) {
      modalEl.addEventListener('hidden.bs.modal', function() {
        // Rapikan backdrop yang tertinggal hanya ketika tidak ada modal lain terbuka.
        setTimeout(function() {
          if (!document.querySelector('.modal.show')) {
            document.querySelectorAll('.modal-backdrop').forEach(function(backdrop) { backdrop.remove(); });
            document.body.classList.remove('modal-open');
            document.body.style.removeProperty('overflow');
            document.body.style.removeProperty('padding-right');
          }
        }, 30);
      });
      modalEl.dataset.masterModalCleanupBound = '1';
    }
    return modalEl;
  }

  function showMasterModal(modalId) {
    var modalEl = prepareMasterModal(modalId);
    if (!modalEl || !window.bootstrap || !bootstrap.Modal) {
      appNotify('Formulir belum siap. Silakan muat ulang halaman.', 'error');
      return;
    }
    // Hapus backdrop yatim yang bisa membuat layar gelap dan menutup tombol.
    if (!document.querySelector('.modal.show')) {
      document.querySelectorAll('.modal-backdrop').forEach(function(backdrop) { backdrop.remove(); });
      document.body.classList.remove('modal-open');
      document.body.style.removeProperty('overflow');
      document.body.style.removeProperty('padding-right');
    }
    bootstrap.Modal.getOrCreateInstance(modalEl, {backdrop: true, keyboard: true, focus: true}).show();
  }

  // --- MASTER KELAS ---
  function renderTableKelas(list) {
    var tbody = document.getElementById('tblMasterKelas');
    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Data Kelas Kosong</td></tr>';
      return;
    }

    var html = '';
    sortedMasterKelas(list).forEach(function(k) {
      html += '<tr>';
      html += '  <td>' + k[0] + '</td><td>' + k[1] + '</td><td>' + k[2] + '</td>';
      html += '  <td><button class="btn btn-sm btn-outline-primary me-1" onclick="editKelas(\'' + k[0] + '\')"><i class="bi bi-pencil"></i></button>';
      html += '  <button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteKelas(\'' + k[0] + '\')"><i class="bi bi-trash"></i></button></td>';
      html += '</tr>';
    });
    tbody.innerHTML = html;
  }

  function openModalKelas() {
    document.getElementById('mkId').value = '';
    document.getElementById('mkNama').value = '';
    document.getElementById('mkWali').value = '';
    document.getElementById('modalKelasTitle').innerText = 'Tambah Data Kelas';
    showMasterModal('modalKelas');
  }

  function editKelas(id) {
    var k = globalMasterData.kelas.find(function(x) { return String(x[0]) === String(id); });
    if (!k) return;

    document.getElementById('mkId').value = k[0];
    document.getElementById('mkNama').value = k[1];
    document.getElementById('mkWali').value = k[2];
    document.getElementById('modalKelasTitle').innerText = 'Edit Data Kelas';
    showMasterModal('modalKelas');
  }

  function saveKelasModal() {
    var data = {
      id: document.getElementById('mkId').value,
      namaKelas: document.getElementById('mkNama').value.trim(),
      waliKelas: document.getElementById('mkWali').value
    };

    if (!data.namaKelas) {
      appNotify('Nama Kelas wajib diisi!');
      return;
    }

    google.script.run.withSuccessHandler(function(res) {
      appNotify(res);
      hideModal('modalKelas');
      loadMasterData();
      refreshDashboard();
    }).simpanKelas(data);
  }

  async function deleteKelas(id) {
    if (window.confirm('Hapus kelas ini?')) {
      google.script.run.withSuccessHandler(function(res) {
        appNotify(res);
        loadMasterData();
        refreshDashboard();
      }).withFailureHandler(function(err) { appNotify('Gagal menghapus kelas: ' + (err && err.message ? err.message : err), 'error'); }).hapusKelas(id);
    }
  }

  // --- MASTER SISWA ---
  function renderTableSiswa(list) {
    var tbody = document.getElementById('tblMasterSiswa');
    var filter = document.getElementById('filterKelasSiswa');
    if (filter) {
      var selected = filter.value || '';
      var opts = '<option value="">Semua Kelas</option>';
      sortedMasterKelas(globalMasterData.kelas || []).forEach(function(k) { opts += '<option value="' + escapeHtml(String(k[1] || '')) + '">' + escapeHtml(String(k[1] || '')) + '</option>'; });
      filter.innerHTML = opts; filter.value = selected;
    }
    var kelasFilter = filter ? filter.value : '';
    var filtered = sortedMasterSiswa(list || []).filter(function(s) { return !kelasFilter || String(s[2] || '') === kelasFilter; });
    if (!filtered.length) { tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">Data Siswa Kosong</td></tr>'; return; }
    var html = '';
    filtered.forEach(function(s) {
      var nisn = String(s[0] || ''), name = String(s[1] || ''), photo = String(s[8] || '');
      var photoHtml = photo ? '<img src="' + escapeHtml(photo) + '" alt="Foto ' + escapeHtml(name) + '" style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:1px solid #dbe3ef">' : '<span class="d-inline-flex align-items-center justify-content-center bg-light border rounded-circle text-secondary" style="width:40px;height:40px"><i class="bi bi-person-fill"></i></span>';
      html += '<tr><td class="text-center">' + photoHtml + '</td><td>' + escapeHtml(nisn) + '</td><td>' + escapeHtml(name) + '</td><td>' + escapeHtml(String(s[2] || '')) + '</td><td>' + escapeHtml(String(s[3] || '')) + '</td>';
      html += '<td>' + escapeHtml(String(s[4] || '-')) + '</td><td><span class="badge text-bg-light border">' + escapeHtml(String(s[5] || ('MASDA-' + nisn))) + '</span></td>';
      html += '<td><button type="button" class="btn btn-sm btn-outline-success me-1" title="Cetak ID Card" onclick="showStudentIdCard(\'' + encodeURIComponent(nisn) + '\')"><i class="bi bi-person-vcard"></i></button>';
      html += '<button type="button" class="btn btn-sm btn-outline-primary me-1" onclick="editSiswa(\'' + encodeURIComponent(nisn) + '\')"><i class="bi bi-pencil"></i></button>';
      html += '<button type="button" class="btn btn-sm btn-outline-danger" onclick="deleteSiswa(\'' + encodeURIComponent(nisn) + '\')"><i class="bi bi-trash"></i></button></td></tr>';
    });
    tbody.innerHTML = html;
  }
  function filterSiswaByKelas() { renderTableSiswa(globalMasterData.siswa || []); }
  // escapeHtml sudah didefinisikan pada bagian awal sistem utama.

  function openModalSiswa() {
    document.getElementById('msOldNisn').value = '';
    document.getElementById('msNisn').value = '';
    document.getElementById('msNama').value = '';
    document.getElementById('msKelas').value = '';
    document.getElementById('msJk').value = 'Laki-laki';
    document.getElementById('msNoHpWali').value = '';
    document.getElementById('msFotoFile').value = '';
    document.getElementById('msFotoData').value = '';
    document.getElementById('msFotoPreview').innerHTML = '';
    setStudentRbacModes(null);
    document.getElementById('modalSiswaTitle').innerText = 'Tambah Data Siswa';
    showMasterModal('modalSiswa');
  }

  function editSiswa(nisn) {
    try { nisn = decodeURIComponent(nisn); } catch(e) {}
    var s = globalMasterData.siswa.find(function(x) { return String(x[0]) === String(nisn); });
    if (!s) return;

    document.getElementById('msOldNisn').value = s[0];
    document.getElementById('msNisn').value = s[0];
    document.getElementById('msNama').value = s[1];
    document.getElementById('msKelas').value = s[2];
    document.getElementById('msJk').value = s[3] || 'Laki-laki';
    document.getElementById('msNoHpWali').value = s[4] || '';
    document.getElementById('msFotoFile').value = '';
    document.getElementById('msFotoData').value = s[8] || '';
    document.getElementById('msFotoPreview').innerHTML = s[8] ? '<img src="' + escapeHtml(s[8]) + '" alt="Foto siswa" style="width:82px;height:82px;object-fit:cover;border-radius:14px;border:1px solid #dbe3ef">' : '';
    setStudentRbacModes({akses:s[6]||'', aksesDetail:s[7]||''});
    document.getElementById('modalSiswaTitle').innerText = 'Edit Data Siswa';
    showMasterModal('modalSiswa');
  }

  // Default deny: menu siswa baru tidak aktif sebelum admin memberi izin.
  var STUDENT_RBAC_DEFAULT = {};
  function setStudentRbacModes(saved) {
    var detail = {}, akses = '';
    if (saved) { akses = saved.akses || ''; try { detail = typeof saved.aksesDetail === 'string' ? JSON.parse(saved.aksesDetail || '{}') : (saved.aksesDetail || {}); } catch(e) { detail = {}; } }
    document.querySelectorAll('.ms-rbac-mode').forEach(function(el) {
      var key = el.getAttribute('data-menu');
      var value = saved ? (detail[key] || (akses.split(',').map(function(x){return x.trim();}).indexOf(key)>=0 ? 'view' : 'off')) : (STUDENT_RBAC_DEFAULT[key] || 'off');
      el.value = value;
    });
  }
  function collectStudentRbacModes() {
    var detail = {}, keys = [];
    document.querySelectorAll('.ms-rbac-mode').forEach(function(el) { var key=el.getAttribute('data-menu'), val=el.value; detail[key]=val; if(val!=='off') keys.push(key); });
    return {akses:keys.join(','),aksesDetail:detail};
  }

  function previewSiswaPhoto(input) {
    var file = input && input.files && input.files[0];
    if (!file) return;
    if (!file.type || file.type.indexOf('image/') !== 0) { appNotify('File harus berupa gambar.','error'); input.value=''; return; }
    var reader = new FileReader();
    reader.onload = function(ev) {
      var img = new Image();
      img.onload = function() {
        var maxSide = 320, scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        var canvas = document.createElement('canvas'); canvas.width=Math.max(1,Math.round(img.width*scale)); canvas.height=Math.max(1,Math.round(img.height*scale));
        var ctx = canvas.getContext('2d'); ctx.drawImage(img,0,0,canvas.width,canvas.height);
        // PNG transparan dipertahankan agar foto yang sudah dihapus background-nya tetap berupa cutout asli.
        // Untuk foto biasa, gunakan JPEG terkompresi seperti sebelumnya.
        var isPng = String(file.type || '').toLowerCase() === 'image/png';
        var dataUrl, quality = 0.78;
        if (isPng) {
          dataUrl = canvas.toDataURL('image/png');
          if (dataUrl.length > 45000) {
            // Coba ukuran lebih kecil sambil tetap menjaga kanal transparansi.
            var pngScale = Math.min(0.82, 250 / Math.max(canvas.width, canvas.height));
            var pngCanvas = document.createElement('canvas');
            pngCanvas.width = Math.max(1, Math.round(canvas.width * pngScale));
            pngCanvas.height = Math.max(1, Math.round(canvas.height * pngScale));
            pngCanvas.getContext('2d').drawImage(canvas, 0, 0, pngCanvas.width, pngCanvas.height);
            dataUrl = pngCanvas.toDataURL('image/png');
          }
        } else {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          while (dataUrl.length > 44000 && quality > 0.35) { quality -= 0.08; dataUrl = canvas.toDataURL('image/jpeg', quality); }
        }
        if (dataUrl.length > 45000) { appNotify('Foto transparan PNG masih terlalu besar. Gunakan PNG transparan dengan ukuran lebih kecil (maksimal sekitar 250 px).','error'); input.value=''; return; }
        document.getElementById('msFotoData').value=dataUrl;
        document.getElementById('msFotoPreview').innerHTML='<img src="'+dataUrl+'" alt="Preview foto siswa" style="width:82px;height:82px;object-fit:cover;border-radius:14px;border:1px solid #dbe3ef">';
      };
      img.onerror=function(){appNotify('Foto tidak dapat dibaca. Silakan pilih file gambar lain.','error');input.value='';};
      img.src=ev.target.result;
    };
    reader.onerror=function(){appNotify('Gagal membaca foto.','error');};
    reader.readAsDataURL(file);
  }

  function saveSiswaModal() {
    var data = {
      oldNisn: document.getElementById('msOldNisn').value,
      nisn: document.getElementById('msNisn').value.trim(),
      nama: document.getElementById('msNama').value.trim(),
      kelas: document.getElementById('msKelas').value,
      jk: document.getElementById('msJk').value,
      noHpWali: document.getElementById('msNoHpWali').value.trim(),
      foto: document.getElementById('msFotoData').value || ''
    };
    var studentAccess = collectStudentRbacModes();
    data.akses = studentAccess.akses;
    // Kirim sebagai JSON string agar seluruh pilihan RBAC tersimpan konsisten
    // melalui google.script.run; backend simpanSiswa memang menerima format string.
    data.aksesDetail = JSON.stringify(studentAccess.aksesDetail);

    if (!data.nisn || !data.nama || !data.kelas) {
      appNotify('NISN, Nama, dan Kelas wajib diisi!', 'warning');
      return;
    }

    var btn = document.getElementById('btnSaveSiswaModal');
    if (btn && btn.disabled) return;
    if (btn) { btn.disabled = true; btn.dataset.oldHtml = btn.innerHTML; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Menyimpan...'; }

    google.script.run.withSuccessHandler(function(res) {
      if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.oldHtml || '<i class="bi bi-save me-1"></i>Simpan Siswa'; }
      appNotify(res || 'Data siswa berhasil disimpan.');
      hideModal('modalSiswa');
      loadMasterData();
      refreshDashboard();
    }).withFailureHandler(function(err) {
      if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.oldHtml || '<i class="bi bi-save me-1"></i>Simpan Siswa'; }
      appNotify('Gagal menyimpan data siswa dan RBAC: ' + (err && err.message ? err.message : err), 'danger');
    }).simpanSiswa(data);
  }

  async function deleteSiswa(nisn) {
    try { nisn = decodeURIComponent(nisn); } catch(e) {}
    if (window.confirm('Hapus siswa NISN: ' + nisn + '?')) {
      google.script.run.withSuccessHandler(function(res) {
        appNotify(res);
        loadMasterData();
        refreshDashboard();
      }).withFailureHandler(function(err) { appNotify('Gagal menghapus siswa: ' + (err && err.message ? err.message : err), 'error'); }).hapusSiswa(nisn);
    }
  }

  // --- MASTER JADWAL: KARTU PER HARI ---
  var MASTER_JADWAL_DAYS = ['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'];
  function normalizeJadwalDay(value) {
    var v = String(value || '').trim().toLowerCase();
    var found = MASTER_JADWAL_DAYS.find(function(day){ return day.toLowerCase() === v; });
    return found || String(value || '').trim();
  }
  function openModalJadwalForDay(day) {
    openModalJadwal();
    document.getElementById('mjHari').value = day;
  }
  function renderTableJadwal(list) {
    var root = document.getElementById('tblMasterJadwal');
    if (!root) return;
    var searchEl = document.getElementById('jadwalSearchInput');
    var query = searchEl ? String(searchEl.value || '').trim().toLowerCase() : '';
    var source = (list || []).slice();
    var dayOrder = MASTER_JADWAL_DAYS.reduce(function(o,d,i){o[d.toLowerCase()]=i;return o;},{});
    source.sort(function(a,b){
      var da=normalizeJadwalDay(a[1]).toLowerCase(), db=normalizeJadwalDay(b[1]).toLowerCase();
      var dayDiff=(dayOrder[da] == null ? 99 : dayOrder[da])-(dayOrder[db] == null ? 99 : dayOrder[db]);
      if(dayDiff) return dayDiff;
      var classDiff=masterSortText(a[2],b[2]); if(classDiff) return classDiff;
      var jamA=parseInt(String(a[3]||'').replace(/\D/g,''),10)||0, jamB=parseInt(String(b[3]||'').replace(/\D/g,''),10)||0;
      return jamA-jamB || masterSortText(a[4],b[4]);
    });
    if (query) source = source.filter(function(j){return [j[1],j[2],j[3],j[4],j[5]].join(' ').toLowerCase().indexOf(query)!==-1;});
    var html = '';
    MASTER_JADWAL_DAYS.forEach(function(day){
      var dayRows = source.filter(function(j){return normalizeJadwalDay(j[1]).toLowerCase()===day.toLowerCase();});
      var counts = {};
      dayRows.forEach(function(j){var key=String(j[2]||'').trim().toLowerCase()+'|'+String(j[3]||'').trim().toLowerCase();counts[key]=(counts[key]||0)+1;});
      var cls='day-'+day.toLowerCase();
      html += '<section class="jadwal-day-card '+cls+'">';
      html += '<div class="jadwal-day-head"><h5 class="jadwal-day-title"><i class="bi bi-calendar-week"></i>'+day+'</h5><button type="button" class="jadwal-add-day" onclick="openModalJadwalForDay(\''+day+'\')"><i class="bi bi-plus-lg me-1"></i>Tambah</button></div>';
      if (!dayRows.length) {
        html += '<div class="jadwal-empty">'+(query?'Tidak ada jadwal yang cocok.':'Belum ada jadwal untuk hari ini.')+'</div>';
      } else {
        html += '<div class="table-responsive"><table class="jadwal-day-table"><thead><tr><th>Jam</th><th>Kelas</th><th>Mata Pelajaran</th><th>Guru Pengampu</th><th>Aksi</th></tr></thead><tbody>';
        dayRows.forEach(function(j){
          var key=String(j[2]||'').trim().toLowerCase()+'|'+String(j[3]||'').trim().toLowerCase();
          var conflict=counts[key]>1;
          html += '<tr><td><span class="jadwal-slot">'+escapeHtml(j[3]||'-')+'</span>'+(j[6]||j[7]?'<div class="small text-muted mt-1">'+escapeHtml(j[6]||'--:--')+' – '+escapeHtml(j[7]||'--:--')+'</div>':'')+(conflict?'<div class="jadwal-conflict"><i class="bi bi-exclamation-triangle-fill"></i> Slot sudah terisi</div>':'')+'</td>';
          html += '<td><span class="badge rounded-pill" style="background:var(--soft);color:var(--day);border:1px solid var(--line)">'+escapeHtml(j[2]||'-')+'</span></td>';
          html += '<td>'+escapeHtml(j[4]||'-')+'</td><td>'+escapeHtml(j[5]||'-')+'</td>';
          html += '<td class="jadwal-actions"><button type="button" class="btn btn-sm btn-outline-primary me-1" title="Edit" onclick="editJadwal(\''+String(j[0]).replace(/\\/g,'\\\\').replace(/'/g,"\\'")+'\')"><i class="bi bi-pencil"></i></button><button type="button" class="btn btn-sm btn-outline-danger" title="Hapus" onclick="deleteJadwal(\''+String(j[0]).replace(/\\/g,'\\\\').replace(/'/g,"\\'")+'\')"><i class="bi bi-trash"></i></button></td></tr>';
        });
        html += '</tbody></table></div>';
      }
      html += '</section>';
    });
    var otherDays = source.filter(function(j){return MASTER_JADWAL_DAYS.indexOf(normalizeJadwalDay(j[1]))===-1;});
    if(otherDays.length){html+='<section class="jadwal-day-card"><div class="jadwal-day-head"><h5 class="jadwal-day-title"><i class="bi bi-calendar-week"></i>Hari Lainnya</h5></div><div class="jadwal-empty">Terdapat '+otherDays.length+' jadwal dengan nama hari di luar Senin–Sabtu.</div></section>';}
    root.innerHTML = html;
  }

  function prepareJadwalModal() {
    return prepareMasterModal('modalJadwal');
  }

  function showJadwalModal() {
    showMasterModal('modalJadwal');
  }

  function openModalJadwal() {
    prepareJadwalModal();
    document.getElementById('mjOldId').value = '';
    document.getElementById('mjHari').value = 'Senin';
    document.getElementById('mjKelas').value = '';
    document.getElementById('mjJam').value = 'Jam 1';
    document.getElementById('mjJamMulai').value = '07:00';
    document.getElementById('mjJamSelesai').value = '07:45';
    document.getElementById('mjGuru').value = '';
    document.getElementById('mjMapel').value = '';
    document.getElementById('dlMapelGuru').innerHTML = '';
    document.getElementById('modalJadwalTitle').innerText = 'Tambah Jadwal Pelajaran';
    showJadwalModal();
  }

  // FITUR 1: Memproses guru yang mengajar lebih dari 1 mata pelajaran
  function onSelectGuruJadwal() {
    var gNama = document.getElementById('mjGuru').value;
    var g = globalMasterData.guru.find(function(x) { return String(x[1] || '').trim() === String(gNama || '').trim(); });
    var dl = document.getElementById('dlMapelGuru');
    var inputMapel = document.getElementById('mjMapel');
    
    dl.innerHTML = '';
    inputMapel.value = '';

    if (g && g[3]) {
      // Pecah string mata pelajaran dengan pemisah koma
      var mapels = String(g[3]).split(/[,;\n\r]+/);
      mapels.forEach(function(m) {
        var trimmed = m.trim();
        if(trimmed !== '') {
          var opt = document.createElement('option');
          opt.value = trimmed;
          dl.appendChild(opt);
        }
      });
      // Otomatis isikan mapel pertama ke input text
      if(mapels.length > 0 && mapels[0].trim()) {
        inputMapel.value = mapels[0].trim();
      }
    }
  }

  function editJadwal(id) {
    var j = globalMasterData.jadwal.find(function(x) { return String(x[0]) === String(id); });
    if (!j) return;

    document.getElementById('mjOldId').value = j[0];
    document.getElementById('mjHari').value = j[1];
    document.getElementById('mjKelas').value = j[2];
    document.getElementById('mjJam').value = j[3];
    document.getElementById('mjJamMulai').value = j[6] || '';
    document.getElementById('mjJamSelesai').value = j[7] || '';
    document.getElementById('mjGuru').value = j[5];
    
    // Panggil logika untuk membangun datalist (opsi mapel)
    onSelectGuruJadwal();
    // Timpa nilai text box dengan data yang tersimpan dari database
    document.getElementById('mjMapel').value = j[4];

    document.getElementById('modalJadwalTitle').innerText = 'Edit Jadwal Pelajaran';
    showJadwalModal();
  }

  function saveJadwalModal() {
    var data = {
      oldId: document.getElementById('mjOldId').value,
      hari: document.getElementById('mjHari').value,
      kelas: document.getElementById('mjKelas').value,
      jam: document.getElementById('mjJam').value,
      jamMulai: document.getElementById('mjJamMulai').value,
      jamSelesai: document.getElementById('mjJamSelesai').value,
      mapel: document.getElementById('mjMapel').value.trim(),
      guru: document.getElementById('mjGuru').value
    };

    if (!data.kelas || !data.mapel || !data.guru) {
      appNotify('Kelas, Mapel, dan Guru Wajib diisi!');
      return;
    }

    google.script.run.withSuccessHandler(function(res) {
      appNotify(res);
      hideModal('modalJadwal');
      loadMasterData();
    }).simpanJadwal(data);
  }

  async function deleteJadwal(id) {
    if (window.confirm('Hapus jadwal ini?')) {
      google.script.run.withSuccessHandler(function(res) {
        appNotify(res);
        loadMasterData();
      }).withFailureHandler(function(err) { appNotify('Gagal menghapus jadwal: ' + (err && err.message ? err.message : err), 'error'); }).hapusJadwal(id);
    }
  }

  // --- UPLOAD EXCEL DATA MASTER ---
  function uploadExcelGuru(e) {
    parseExcelFile(e, function(rows) {
      var list = rows.map(function(r) { return { nip: r[0], nama: r[1], email: r[2] || '', mapel: r[3] || '' }; });
      google.script.run.withSuccessHandler(function(res) { appNotify(res); loadMasterData(); refreshDashboard(); }).simpanBatchGuru(list);
    });
  }

  function uploadExcelKelas(e) {
    parseExcelFile(e, function(rows) {
      var list = rows.map(function(r) { return { id: r[0], namaKelas: r[1], waliKelas: r[2] || '' }; });
      google.script.run.withSuccessHandler(function(res) { appNotify(res); loadMasterData(); refreshDashboard(); }).simpanBatchKelas(list);
    });
  }

  function uploadExcelSiswa(e) {
    parseExcelFile(e, function(rows) {
      var list = rows.map(function(r) { return { nisn: r[0], nama: r[1], kelas: r[2], jk: r[3] || 'Laki-laki' }; });
      google.script.run.withSuccessHandler(function(res) { appNotify(res); loadMasterData(); refreshDashboard(); }).simpanBatchSiswa(list);
    });
  }

  function uploadExcelJadwal(e) {
    parseExcelFile(e, function(rows) {
      var list = rows.map(function(r) { return { id: r[0], hari: r[1], kelas: r[2], jam: r[3], mapel: r[4], guru: r[5] }; });
      google.script.run.withSuccessHandler(function(res) { appNotify(res); loadMasterData(); }).simpanBatchJadwal(list);
    });
  }

  function parseExcelFile(e, callback) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(evt) {
      var data = new Uint8Array(evt.target.result);
      var workbook = XLSX.read(data, { type: 'array' });
      var firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      var rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
      if (rows.length > 1) callback(rows.slice(1));
      e.target.value = '';
    };
    reader.readAsArrayBuffer(file);
  }

  // ==========================================
  // JURNAL GURU & VALIDASI JADWAL / GPS
  // ==========================================
  function loadJurnalData() {
    google.script.run.withSuccessHandler(function(list) {
      globalJurnalData = list || [];
      renderTableJurnal(globalJurnalData);
      populateJurnalExportClassFilter();
    }).getJurnalData();
    loadJurnalFormOptions();
  }

  function loadGuruLeaveOptions() {
    var select=document.getElementById('guruLeaveNip');
    if(!select) return;
    var previous=select.value;
    select.innerHTML='<option value="">Memuat data guru...</option>';
    google.script.run.withSuccessHandler(function(rows){
      rows=Array.isArray(rows)?rows:[];
      rows.sort(function(a,b){return String(a.nama||'').localeCompare(String(b.nama||''),'id');});
      var html='<option value="">-- Pilih Guru (NIP — Nama) --</option>';
      rows.forEach(function(g){
        var nip=String(g.nip||'').trim(), nama=String(g.nama||'').trim();
        if(nip && nama) html+='<option value="'+escapeHtml(nip)+'">'+escapeHtml(nip+' — '+nama)+'</option>';
      });
      select.innerHTML=html;
      if(previous && rows.some(function(g){return String(g.nip||'').trim()===previous;})) select.value=previous;
      if(!rows.length) select.innerHTML='<option value="">Tidak ada data guru di Master Guru</option>';
    }).withFailureHandler(function(err){
      select.innerHTML='<option value="">Gagal memuat data guru</option>';
      console.error('Gagal memuat daftar guru untuk Izin/Sakit:',err);
    }).getGuruLeaveOptions();
  }

  var kurikulumCurrentTab = 'guru';
  function loadKurikulumTab(kind) {
    kind = kind === 'siswa' ? 'siswa' : 'guru';
    kurikulumCurrentTab = kind;
    if (!isAdminUser()) return;
    if (kind === 'guru') {
      var btnG=document.getElementById('kurikulumGuruTab');
      if(btnG && window.bootstrap && bootstrap.Tab) bootstrap.Tab.getOrCreateInstance(btnG).show();
      var d=document.getElementById('guruAttendanceDate'),m=document.getElementById('guruAttendanceMonth');
      if(d&&!d.value)d.value=getLocalTodayStr(); if(m&&!m.value)m.value=getLocalTodayStr().slice(0,7);
      loadRekapStatusKehadiranGuru();
    } else {
      var btnS=document.getElementById('kurikulumSiswaTab');
      if(btnS && window.bootstrap && bootstrap.Tab) bootstrap.Tab.getOrCreateInstance(btnS).show();
      var d2=document.getElementById('studentAttendanceDate'),m2=document.getElementById('studentAttendanceMonth');
      if(d2&&!d2.value)d2.value=getLocalTodayStr(); if(m2&&!m2.value)m2.value=getLocalTodayStr().slice(0,7);
      loadRekapStatusKehadiranSiswa();
    }
  }

  var guruQrReportMode='daily';
  function setGuruQrReportMode(mode){
    guruQrReportMode=mode==='monthly'?'monthly':'daily';
    var daily=document.getElementById('gqDailyDateWrap'),monthly=document.getElementById('gqMonthlyDateWrap');
    if(daily)daily.classList.toggle('d-none',guruQrReportMode!=='daily');
    if(monthly)monthly.classList.toggle('d-none',guruQrReportMode!=='monthly');
    var db=document.getElementById('gqDailyBtn'),mb=document.getElementById('gqMonthlyBtn');
    if(db){db.classList.toggle('active',guruQrReportMode==='daily');db.classList.toggle('btn-primary',guruQrReportMode==='daily');db.classList.toggle('btn-outline-primary',guruQrReportMode!=='daily');}
    if(mb){mb.classList.toggle('active',guruQrReportMode==='monthly');mb.classList.toggle('btn-primary',guruQrReportMode==='monthly');mb.classList.toggle('btn-outline-primary',guruQrReportMode!=='monthly');}
    var d=document.getElementById('guruAttendanceDate'),m=document.getElementById('guruAttendanceMonth');
    if(guruQrReportMode==='daily'&&d&&!d.value)d.value=getLocalTodayStr();
    if(guruQrReportMode==='monthly'&&m&&!m.value)m.value=(d&&d.value?d.value:getLocalTodayStr()).slice(0,7);
    loadRekapStatusKehadiranGuru();
  }
  function loadRekapStatusKehadiranGuru() {
    if (!isAdminUser()) return;
    var kurikulumPage=document.getElementById('sec-kurikulum'); if(!kurikulumPage || kurikulumPage.classList.contains('d-none')) return;
    var dateEl=document.getElementById('guruAttendanceDate'),monthEl=document.getElementById('guruAttendanceMonth'),body=document.getElementById('guruAttendanceSummaryBody'),foot=document.getElementById('guruAttendanceSummaryFoot');
    if(!body)return;
    var monthly=guruQrReportMode==='monthly',period=monthly?((monthEl&&monthEl.value)||getLocalTodayStr().slice(0,7)):((dateEl&&dateEl.value)||getLocalTodayStr());
    body.innerHTML='<tr><td colspan="9">Memuat rekap...</td></tr>';if(foot)foot.innerHTML='';
    var runner=google.script.run.withSuccessHandler(function(res){
      res=res||{};var rows=Array.isArray(res.rows)?res.rows:[],totals=res.totals||{},den=Number(res.denominator||rows.length||0);
      function count(key){var n=Number(totals[key]||0);return Number.isFinite(n)?n:0;}
      function pct(n){return (den>0?(n/den*100):0).toFixed(2).replace('.',',')+'%';}
      function setTotal(id,n){var el=document.getElementById(id);if(el)el.textContent=n+' ('+pct(n)+')';}
      var totalGuru=Number(res.totalGuru||rows.length||0),totalGuruEl=document.getElementById('gqTotalGuru');if(totalGuruEl)totalGuruEl.textContent=totalGuru+' (100,00%)';
      setTotal('gqTotalBelum',count('belumAbsen'));setTotal('gqTotalTepat',count('tepatWaktu'));setTotal('gqTotalTerlambat',count('terlambat'));setTotal('gqTotalPulangTepat',count('pulangTepat'));setTotal('gqTotalPulangAwal',count('pulangAwal'));setTotal('gqTotalIzin',count('izin'));setTotal('gqTotalSakit',count('sakit'));
      if(!rows.length){body.innerHTML='<tr><td colspan="9" class="text-muted">Tidak ada data guru pada periode ini.</td></tr>';return;}
      body.innerHTML=rows.map(function(r){
        function mark(ok,kind){return ok?'<span class="guru-status-mark '+kind+'" aria-label="Ada">✓</span>':'<span class="guru-status-empty">—</span>';}
        if(monthly){var c=r.counts||{};return '<tr><td class="guru-nip-cell">'+escapeHtml(r.nip||'')+'</td><td class="text-start guru-name-cell">'+escapeHtml(r.nama||'')+'</td>'+['belumAbsen','tepatWaktu','terlambat','pulangTepat','pulangAwal','izin','sakit'].map(function(k){return '<td>'+((Number(c[k]||0)>0)?'<strong>'+Number(c[k])+'</strong>':'<span class="guru-status-empty">—</span>')+'</td>';}).join('')+'</tr>';}
        function timeCell(value){return value?'<span class="gq-time-value">'+escapeHtml(value)+'</span>':'<span class="guru-status-empty">—</span>';}
        var jamMasuk=r.jamMasuk||'',jamPulang=r.jamPulang||'';
        return '<tr><td class="guru-nip-cell">'+escapeHtml(r.nip||'')+'</td><td class="text-start guru-name-cell">'+escapeHtml(r.nama||'')+'</td><td>'+mark(r.status==='Belum Absen','is-missing')+'</td><td>'+((r.status==='Masuk Tepat Waktu')?timeCell(jamMasuk):'<span class="guru-status-empty">—</span>')+'</td><td>'+((r.status==='Masuk Terlambat')?timeCell(jamMasuk):'<span class="guru-status-empty">—</span>')+'</td><td>'+((r.pulang==='Pulang Tepat Waktu')?timeCell(jamPulang):'<span class="guru-status-empty">—</span>')+'</td><td>'+((r.pulang==='Pulang Awal')?(jamPulang?timeCell(jamPulang):mark(true,'is-early')):'<span class="guru-status-empty">—</span>')+'</td><td>'+mark(r.status==='Izin','is-leave')+'</td><td>'+mark(r.status==='Sakit','is-sick')+'</td></tr>';
      }).join('');
    }).withFailureHandler(function(err){body.innerHTML='<tr><td colspan="9" class="text-danger">Gagal memuat rekap: '+escapeHtml(err&&err.message||err)+'</td></tr>';});
    if(monthly)runner.getRekapStatusKehadiranGuruBulanan(period);else runner.getRekapStatusKehadiranGuru(period);
  }

  var studentQrReportMode='daily';
  function setStudentQrReportMode(mode){
    studentQrReportMode=mode==='monthly'?'monthly':'daily';
    var daily=document.getElementById('sqrDailyDateWrap'),monthly=document.getElementById('sqrMonthlyDateWrap');
    if(daily)daily.classList.toggle('d-none',studentQrReportMode!=='daily');if(monthly)monthly.classList.toggle('d-none',studentQrReportMode!=='monthly');
    var db=document.getElementById('sqrDailyBtn'),mb=document.getElementById('sqrMonthlyBtn');
    if(db){db.classList.toggle('active',studentQrReportMode==='daily');db.classList.toggle('btn-warning',studentQrReportMode==='daily');db.classList.toggle('btn-outline-warning',studentQrReportMode!=='daily');}
    if(mb){mb.classList.toggle('active',studentQrReportMode==='monthly');mb.classList.toggle('btn-warning',studentQrReportMode==='monthly');mb.classList.toggle('btn-outline-warning',studentQrReportMode!=='monthly');}
    var d=document.getElementById('studentAttendanceDate'),m=document.getElementById('studentAttendanceMonth');
    if(studentQrReportMode==='daily'&&d&&!d.value)d.value=getLocalTodayStr();if(studentQrReportMode==='monthly'&&m&&!m.value)m.value=(d&&d.value?d.value:getLocalTodayStr()).slice(0,7);
    loadRekapStatusKehadiranSiswa();
  }
  function loadRekapStatusKehadiranSiswa(){
    if (!isAdminUser()) return;
    var kurikulumPage=document.getElementById('sec-kurikulum'); if(!kurikulumPage || kurikulumPage.classList.contains('d-none')) return;
    var dateEl=document.getElementById('studentAttendanceDate'),monthEl=document.getElementById('studentAttendanceMonth'),body=document.getElementById('studentAttendanceSummaryBody');if(!body)return;
    var monthly=studentQrReportMode==='monthly',period=monthly?((monthEl&&monthEl.value)||getLocalTodayStr().slice(0,7)):((dateEl&&dateEl.value)||getLocalTodayStr());
    body.innerHTML='<tr><td colspan="10">Memuat rekap...</td></tr>';
    var runner=google.script.run.withSuccessHandler(function(res){
      res=res||{};var rows=Array.isArray(res.rows)?res.rows:[],totals=res.totals||{},den=Number(res.denominator||rows.length||0);
      function count(k){var n=Number(totals[k]||0);return Number.isFinite(n)?n:0;}function pct(n){return (den>0?n/den*100:0).toFixed(2).replace('.',',')+'%';}
      function set(id,n){var el=document.getElementById(id);if(el)el.textContent=n+' ('+pct(n)+')';}
      var totalSiswa=Number(res.totalSiswa||rows.length||0),totalSiswaEl=document.getElementById('sqrTotalSiswa');if(totalSiswaEl)totalSiswaEl.textContent=totalSiswa+' (100,00%)';set('sqrTotalBelum',count('belumAbsen'));set('sqrTotalHadir',count('hadir'));set('sqrTotalTerlambat',count('terlambat'));set('sqrTotalIzin',count('izin'));set('sqrTotalSakit',count('sakit'));set('sqrTotalAlpha',count('alpha'));set('sqrTotalPulangTepat',count('pulangTepat'));set('sqrTotalPulangAwal',count('pulangAwal'));
      if(!rows.length){body.innerHTML='<tr><td colspan="10" class="text-muted">'+escapeHtml(res.message||'Tidak ada data siswa pada periode ini.')+'</td></tr>';return;}
      body.innerHTML=rows.map(function(r){
        if(monthly){var c=r.counts||{};return '<tr><td>'+escapeHtml(r.nisn||'')+'</td><td class="text-start fw-semibold">'+escapeHtml(r.nama||'')+'</td>'+['belumAbsen','hadir','terlambat','izin','sakit','alpha','pulangTepat','pulangAwal'].map(function(k){return '<td>'+((Number(c[k]||0)>0)?'<strong>'+Number(c[k])+'</strong>':'<span class="sqr-status-empty">—</span>')+'</td>';}).join('')+'</tr>';}
        function mark(ok,kind){return ok?'<span class="sqr-status-mark '+kind+'" aria-label="Ada">✓</span>':'<span class="sqr-status-empty">—</span>';}
        function timeCell(v){return v?'<strong class="sqr-time-value">'+escapeHtml(v)+'</strong>':'<span class="sqr-status-empty">—</span>';}
        return '<tr><td>'+escapeHtml(r.nisn||'')+'</td><td class="text-start fw-semibold">'+escapeHtml(r.nama||'')+'</td><td>'+mark(r.status==='Belum Absen','is-missing')+'</td><td>'+(r.status==='Hadir'?timeCell(r.jamMasuk):'<span class="sqr-status-empty">—</span>')+'</td><td>'+(r.status==='Terlambat'?timeCell(r.jamMasuk):'<span class="sqr-status-empty">—</span>')+'</td><td>'+mark(r.status==='Izin','is-leave')+'</td><td>'+mark(r.status==='Sakit','is-sick')+'</td><td>'+mark(r.status==='Alpha','is-alpha')+'</td><td>'+(r.pulang==='Pulang Tepat Waktu'?timeCell(r.jamPulang):'<span class="sqr-status-empty">—</span>')+'</td><td>'+(r.pulang==='Pulang Awal'?(r.jamPulang?timeCell(r.jamPulang):mark(true,'is-early')):'<span class="sqr-status-empty">—</span>')+'</td></tr>';
      }).join('');
    }).withFailureHandler(function(err){body.innerHTML='<tr><td colspan="10" class="text-danger">Gagal memuat rekap: '+escapeHtml(err&&err.message||err)+'</td></tr>';});
    if(monthly)runner.getRekapStatusKehadiranSiswaBulanan(period);else runner.getRekapStatusKehadiranSiswa(period);
  }

  // Export PDF untuk seluruh isi tabel rekap QR Guru/Siswa sesuai mode dan periode aktif.
  // Data diambil dari seluruh baris tabel yang sudah dirender, tanpa pemotongan halaman.
  function exportAbsensiQrPdf(jenis) {
    if (!isAdminUser()) { appNotify('Rekap absensi QR hanya dapat diakses Administrator.', 'error'); return; }
    try {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        appNotify('Library PDF belum tersedia. Periksa koneksi internet lalu muat ulang aplikasi.', 'error');
        return;
      }
      var isGuru = String(jenis || '').toLowerCase() === 'guru';
      var mode = isGuru ? guruQrReportMode : studentQrReportMode;
      var tableId = isGuru ? 'guruAttendanceSummaryTable' : 'studentAttendanceSummaryTable';
      var table = document.getElementById(tableId);
      if (!table) { appNotify('Tabel rekap tidak ditemukan.', 'error'); return; }
      var body = table.querySelector('tbody');
      var dataRows = body ? Array.prototype.slice.call(body.querySelectorAll('tr')) : [];
      if (!dataRows.length || dataRows.every(function(tr){ return tr.querySelectorAll('td').length < 2; })) {
        appNotify('Belum ada data tabel yang dapat diekspor.', 'warning'); return;
      }
      if (dataRows.some(function(tr){ return /Memuat rekap/i.test(tr.innerText || ''); })) {
        appNotify('Rekap masih dimuat. Tunggu sampai tabel selesai diperbarui.', 'warning'); return;
      }
      if (dataRows.some(function(tr){ return /Gagal memuat/i.test(tr.innerText || ''); })) {
        appNotify('Rekap gagal dimuat. Perbaiki atau refresh data sebelum export.', 'error'); return;
      }
      var dateValue = isGuru
        ? (mode === 'monthly' ? (document.getElementById('guruAttendanceMonth') || {}).value : (document.getElementById('guruAttendanceDate') || {}).value)
        : (mode === 'monthly' ? (document.getElementById('studentAttendanceMonth') || {}).value : (document.getElementById('studentAttendanceDate') || {}).value);
      dateValue = dateValue || (mode === 'monthly' ? getLocalTodayStr().slice(0,7) : getLocalTodayStr());
      var periodLabel = mode === 'monthly' ? ('Bulan: ' + dateValue) : ('Tanggal: ' + dateValue);
      var title = isGuru ? 'REKAP KEHADIRAN QR GURU' : 'REKAP KEHADIRAN QR SISWA';
      var totalBadgeId = isGuru ? 'gqTotalGuru' : 'sqrTotalSiswa';
      var totalBadge = document.getElementById(totalBadgeId);
      var totalLabel = isGuru ? 'Total Guru' : 'Total Siswa';
      var headRows = table.querySelectorAll('thead tr');
      var headerRow = headRows.length ? headRows[headRows.length - 1] : null;
      var headers = headerRow ? Array.prototype.map.call(headerRow.querySelectorAll('th'), function(th){ return (th.innerText || th.textContent || '').trim(); }) : [];
      var bodyRows = [];
      dataRows.forEach(function(tr){
        var cells = Array.prototype.slice.call(tr.querySelectorAll('td'));
        if (cells.length !== headers.length) return;
        bodyRows.push(cells.map(function(td){
          var value = (td.innerText || td.textContent || '').replace(/\s+/g,' ').trim();
          return value || '—';
        }));
      });
      if (!bodyRows.length) { appNotify('Tabel belum memiliki baris data lengkap untuk diekspor.', 'warning'); return; }

      var jsPDF = window.jspdf.jsPDF;
      var doc = new jsPDF({orientation:'landscape', unit:'mm', format:'a3'});
      var pageW = doc.internal.pageSize.getWidth();
      var accent = isGuru ? [117, 58, 210] : [211, 153, 0];
      doc.setFont('helvetica','bold'); doc.setFontSize(16); doc.setTextColor(32,48,83);
      doc.text(title, 12, 14);
      doc.setFont('helvetica','normal'); doc.setFontSize(8); doc.setTextColor(95,108,132);
      doc.text('siMADA — Sistem Manajemen MAS Darul Amin', 12, 20);
      doc.text(periodLabel + '  |  ' + (mode === 'monthly' ? 'Rekap Bulanan' : 'Rekap Harian'), 12, 26);
      doc.setFont('helvetica','bold'); doc.setFontSize(9); doc.setTextColor(42,55,82);
      doc.text(totalLabel + ': ' + (totalBadge ? totalBadge.textContent.trim() : bodyRows.length), 12, 33);

      // Ringkasan angka total di header tabel ikut dimasukkan ke PDF.
      var totalHeaderCells = table.querySelectorAll('thead tr:first-child th');
      var summary = [];
      Array.prototype.forEach.call(totalHeaderCells, function(th){
        var span = Number(th.getAttribute('colspan') || 1);
        if (th.classList.contains('gq-total-spacer') || th.classList.contains('sqr-total-spacer')) return;
        var categoryCell = th;
        var categoryIndex = summary.length;
        var categoryNamesGuru = ['Belum Absen','Masuk Tepat Waktu','Masuk Terlambat','Pulang Tepat Waktu','Pulang Awal','Izin','Sakit'];
        var categoryNamesSiswa = ['Belum Absen','Hadir','Terlambat','Izin','Sakit','Alpha','Pulang Tepat Waktu','Pulang Awal'];
        summary.push([(isGuru ? categoryNamesGuru : categoryNamesSiswa)[categoryIndex] || 'Status', (categoryCell.innerText || categoryCell.textContent || '').trim()]);
      });
      var startY = 38;
      if (summary.length) {
        doc.autoTable({
          head:[['Ringkasan Status','Jumlah (Persentase)']], body:summary,
          startY:startY, theme:'grid',
          styles:{font:'helvetica',fontSize:7,cellPadding:1.8,textColor:[48,59,79]},
          headStyles:{fillColor:accent,textColor:[255,255,255],fontStyle:'bold'},
          margin:{left:12,right:12}, tableWidth:105
        });
        startY = (doc.lastAutoTable && doc.lastAutoTable.finalY ? doc.lastAutoTable.finalY : startY+20) + 5;
      }
      doc.autoTable({
        head:[headers], body:bodyRows, startY:startY,
        theme:'grid',
        styles:{font:'helvetica',fontSize:7,cellPadding:2,overflow:'linebreak',valign:'middle',textColor:[43,54,75]},
        headStyles:{fillColor:accent,textColor:[255,255,255],fontStyle:'bold',halign:'center'},
        alternateRowStyles:{fillColor:isGuru?[247,244,253]:[255,250,232]},
        columnStyles:{0:{cellWidth:32},1:{cellWidth:48}},
        margin:{left:10,right:10,top:12,bottom:15},
        didDrawPage:function(data){
          var pageH=doc.internal.pageSize.getHeight();
          doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(120,130,148);
          doc.text('Dicetak melalui siMADA • MAS Darul Amin',10,pageH-7);
          doc.text('Halaman '+doc.internal.getNumberOfPages(),pageW-10,pageH-7,{align:'right'});
        }
      });
      var safePeriod = String(dateValue).replace(/[^0-9-]/g,'');
      doc.save('Rekap_Absensi_QR_'+(isGuru?'Guru':'Siswa')+'_'+(mode==='monthly'?'Bulanan_':'Harian_')+safePeriod+'.pdf');
      appNotify('PDF rekap '+(isGuru?'guru':'siswa')+' berhasil dibuat.', 'success');
    } catch (err) {
      console.error('Export PDF Absensi QR:', err);
      appNotify('Gagal membuat PDF: ' + (err && err.message ? err.message : err), 'error');
    }
  }

  function loadJurnalFormOptions() {
    var tanggal = document.getElementById('jurTanggal').value || getLocalTodayStr();
    google.script.run.withSuccessHandler(function(res) {
      res = res || {};
      jurnalScheduleData = Array.isArray(res.schedules) ? res.schedules : [];
      jurnalQrCanInput = res.canInput !== false;
      document.getElementById('jurHari').value = res.hari || getDayNameFromDateStr(tanggal);
      var notice = document.getElementById('jurScheduleNotice');
      if (notice) {
        notice.className = 'alert ' + (jurnalQrCanInput ? 'alert-info' : 'alert-warning') + ' py-2 small';
        notice.textContent = res.message || 'Jadwal jurnal berhasil dimuat.';
        notice.classList.remove('d-none');
      }
      setJurnalFormEnabled(jurnalQrCanInput);
      updateJurnalGuruOptions();
    }).withFailureHandler(function(err) {
      jurnalScheduleData = [];
      jurnalQrCanInput = false;
      setJurnalFormEnabled(false);
      var notice = document.getElementById('jurScheduleNotice');
      if (notice) { notice.className = 'alert alert-danger py-2 small'; notice.textContent = 'Gagal memuat referensi jurnal: ' + (err.message || err); notice.classList.remove('d-none'); }
    }).getJurnalFormOptions(tanggal, currentUser || {});
  }

  function setJurnalFormEnabled(enabled) {
    var ids = ['jurTanggal','jurHari','jurGuru','jurMapel','jurKelas','jurJam','jurMateri','btnSimpanJurnal'];
    ids.forEach(function(id) {
      var el = document.getElementById(id);
      if (el) { el.disabled = !enabled; el.setAttribute('aria-disabled', enabled ? 'false' : 'true'); }
    });
    var formCard = document.getElementById('jurMateri') && document.getElementById('jurMateri').closest('.card');
    if (formCard) formCard.classList.toggle('jurnal-locked', !enabled);
    var notice = document.getElementById('jurScheduleNotice');
    if (notice && !enabled) {
      notice.className = 'alert alert-warning py-2 small mb-3';
      if (!notice.textContent || notice.textContent.indexOf('Absen Masuk QR') < 0) {
        notice.textContent = 'Form jurnal terkunci. Silakan lakukan Absen Masuk QR terlebih dahulu pada tanggal jurnal.';
      }
      notice.classList.remove('d-none');
    }
  }

  function renderTableJurnal(list) {
    var tbody = document.getElementById('tblJurnal');
    if (!tbody) return;
    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="10" class="text-center text-muted py-4"><i class="bi bi-journal-x me-2"></i>Belum ada catatan jurnal mengajar.</td></tr>';
      return;
    }
    var html = '';
    list.forEach(function(j, idx) {
      var statusText = String(j[6] || '-');
      var isSub = /pengganti/i.test(statusText);
      var statusBadge = isSub ? 'jurnal-badge-sub' : (/pengampu/i.test(statusText) ? 'jurnal-badge-main' : (/terlambat/i.test(statusText) ? 'jurnal-badge-late' : (/hadir/i.test(statusText) ? 'jurnal-badge-main' : 'jurnal-badge-neutral')));
      var guruPengampu = j[9] || j[2] || '-';
      var guruPengisi = j[10] || j[2] || '-';
      var gps = String(j[7] || '-');
      var safeId = String(j[0] || '');
      html += '<tr>';
      html += '<td class="jurnal-no">' + (idx + 1) + '</td><td><span class="jurnal-date"><i class="bi bi-calendar3"></i>' + escapeHtml(j[1] || '') + '</span></td>';
      html += '<td class="jurnal-person">' + escapeHtml(guruPengisi) + '</td><td class="jurnal-person">' + escapeHtml(guruPengampu) + '</td>';
      html += '<td><span class="jurnal-subject">' + escapeHtml(j[3] || '-') + '</span></td><td><span class="jurnal-class">' + escapeHtml(j[4] || '-') + '</span></td>';
      html += '<td class="jurnal-material">' + escapeHtml(j[5] || '-') + '</td>';
      html += '<td><span class="jurnal-status ' + statusBadge + '"><i class="bi ' + (isSub ? 'bi-arrow-left-right' : 'bi-check-circle-fill') + '"></i>' + escapeHtml(statusText) + '</span></td>';
      html += '<td><span class="jurnal-gps"><i class="bi bi-geo-alt-fill"></i>' + escapeHtml(gps) + '</span></td>';
      html += '<td class="no-print"><div class="jurnal-actions"><button type="button" class="btn-jurnal-delete" data-jurnal-id="' + escapeHtml(safeId) + '" onclick="deleteJurnalFromButton(this)" title="Hapus jurnal"><i class="bi bi-trash3-fill"></i></button></div></td>';
      html += '</tr>';
    });
    tbody.innerHTML = html;
  }

  function deleteJurnalFromButton(button) {
    var id = button && button.getAttribute('data-jurnal-id');
    if (!id) { appNotify('ID jurnal tidak ditemukan. Muat ulang tabel lalu coba kembali.', 'error'); return; }
    deleteJurnal(id);
  }

  function onJurnalTanggalChange() {
    var dt = document.getElementById('jurTanggal').value;
    if (dt) {
      document.getElementById('jurHari').value = getDayNameFromDateStr(dt);
      loadJurnalFormOptions();
    }
  }

  function updateJurnalGuruOptions() {
    var hari = document.getElementById('jurHari').value;
    var select = document.getElementById('jurGuru');
    if (!select) return;
    var previous = select.value;
    var names = {};
    (jurnalScheduleData || []).forEach(function(j) {
      if (String(j[1] || '').trim().toLowerCase() === String(hari || '').trim().toLowerCase() && String(j[5] || '').trim()) names[String(j[5]).trim()] = true;
    });
    var list = Object.keys(names).sort(function(a,b){return a.localeCompare(b);});
    select.innerHTML = '<option value="">' + (list.length ? '-- Pilih Guru Terjadwal --' : '-- Tidak Ada Jadwal Hari Ini --') + '</option>' + list.map(function(n){return '<option value="'+escapeHtml(n)+'">'+escapeHtml(n)+'</option>';}).join('');
    if (names[previous]) select.value = previous;
    updateJurnalScheduleValidation();
  }

  function updateJurnalScheduleValidation() {
    var hari = document.getElementById('jurHari').value;
    var guru = document.getElementById('jurGuru').value;
    var noticeBox = document.getElementById('jurScheduleNotice');
    var mapelSelect = document.getElementById('jurMapel');
    var kelasSelect = document.getElementById('jurKelas');

    if (!guru || !hari) {
      if (jurnalQrCanInput) noticeBox.classList.add('d-none');
      return;
    }

    var schedules = jurnalScheduleData.filter(function(j) {
      return String(j[1]).toLowerCase() === String(hari).toLowerCase() && String(j[5]).toLowerCase() === String(guru).toLowerCase();
    });

    if (schedules.length === 0) {
      noticeBox.className = 'alert alert-warning py-2 small';
      noticeBox.innerHTML = '<i class="bi bi-exclamation-triangle-fill me-1"></i> Perhatian: Guru <b>' + guru + '</b> tidak memiliki jadwal mengajar pada hari <b>' + hari + '</b>.';
      noticeBox.classList.remove('d-none');
      mapelSelect.innerHTML = '<option value="">-- Tidak Ada Jadwal --</option>';
      kelasSelect.innerHTML = '<option value="">-- Tidak Ada Jadwal --</option>';
    } else {
      noticeBox.className = 'alert alert-info py-2 small';
      noticeBox.innerHTML = '<i class="bi bi-check-circle-fill me-1"></i> Ditemukan <b>' + schedules.length + '</b> jadwal mengajar untuk ' + guru + ' pada hari ' + hari + '.';
      noticeBox.classList.remove('d-none');

      var mOpts = '', kOpts = '';
      var seenKelas = {};
      schedules.forEach(function(s) {
        mOpts += '<option value="' + s[4] + '">' + s[4] + ' (' + s[3] + ' - ' + s[2] + ')</option>';
        if (!seenKelas[s[2]]) {
          seenKelas[s[2]] = true;
          kOpts += '<option value="' + s[2] + '">' + s[2] + '</option>';
        }
      });
      mapelSelect.innerHTML = mOpts;
      kelasSelect.innerHTML = kOpts;
      updateJurnalJamOptions();
    }
  }

  function updateJurnalJamOptions() {
    var jamSelect = document.getElementById('jurJam');
    var hari = document.getElementById('jurHari').value;
    var guru = document.getElementById('jurGuru').value;
    var mapel = document.getElementById('jurMapel').value;
    var kelas = document.getElementById('jurKelas').value;
    var schedules = (jurnalScheduleData || []).filter(function(j) {
      return String(j[1]).toLowerCase() === String(hari).toLowerCase() &&
        String(j[5]).toLowerCase() === String(guru).toLowerCase() &&
        String(j[2]).toLowerCase() === String(kelas).toLowerCase() &&
        String(j[4]).toLowerCase() === String(mapel).toLowerCase();
    });
    var html = '<option value="">-- Pilih Jam --</option>';
    var seen = {};
    schedules.forEach(function(j) { var jam = String(j[3] || '').trim(); if (jam && !seen[jam]) { seen[jam] = true; html += '<option value="' + escapeHtml(jam) + '">' + escapeHtml(jam) + '</option>'; } });
    jamSelect.innerHTML = html;
  }

  function submitGuruLeave() {
    var data={nip:String(document.getElementById('guruLeaveNip').value||'').trim(),status:document.getElementById('guruLeaveStatus').value,tanggalMulai:document.getElementById('guruLeaveStart').value,tanggalSelesai:document.getElementById('guruLeaveEnd').value||document.getElementById('guruLeaveStart').value,alasan:String(document.getElementById('guruLeaveReason').value||'').trim()};
    var out=document.getElementById('guruLeaveResult');
    if(!data.nip||!data.tanggalMulai||!data.alasan){appNotify('NIP, tanggal mulai, dan alasan wajib diisi.','warning');return;}
    out.innerHTML='<span class="text-muted">Menyimpan...</span>';
    var btn=document.querySelector('#guruLeaveInline .guru-qr-action-btn');if(btn)btn.disabled=true;
    google.script.run.withSuccessHandler(function(res){var wa=res&&res.whatsapp;var waText=wa&&wa.success?'Notifikasi WhatsApp terkirim.':'Data tersimpan, tetapi WA belum terkirim: '+((wa&&wa.message)||'periksa nomor guru dan Gateway.');out.innerHTML='<span class="text-success">'+escapeHtml((res.message||'Berhasil disimpan.')+' '+waText)+'</span>';document.getElementById('guruLeaveReason').value='';if(btn)btn.disabled=false;refreshDashboard();loadJurnalData();loadRekapStatusKehadiranGuru();}).withFailureHandler(function(err){out.innerHTML='<span class="text-danger">'+escapeHtml(err.message||err)+'</span>';if(btn)btn.disabled=false;}).catatIzinSakitGuru(data,masdaGetSessionToken_());
  }

  function submitJurnal() {
    if (!jurnalQrCanInput) { appNotify('Anda harus melakukan Absen Masuk QR terlebih dahulu sebelum mengisi jurnal.', 'warning'); return; }
    var data = {
      tanggal: document.getElementById('jurTanggal').value,
      hari: document.getElementById('jurHari').value,
      guru: (currentUser && String(currentUser.role || '').toLowerCase() === 'guru' && currentUser.nama) ? currentUser.nama : document.getElementById('jurGuru').value,
      guruPengampu: document.getElementById('jurGuru').value,
      mapel: document.getElementById('jurMapel').value,
      kelas: document.getElementById('jurKelas').value,
      jam: document.getElementById('jurJam').value,
      materi: document.getElementById('jurMateri').value.trim()
    };

    if (!data.tanggal || !data.guruPengampu || !data.mapel || !data.kelas || !data.jam || !data.materi) {
      appNotify('Semua isian formulir Jurnal Wajib diisi!');
      return;
    }

    var btn = document.getElementById('btnSimpanJurnal');
    btn.disabled = true;

    sendJurnalToBackend(data, btn);
  }

  function sendJurnalToBackend(data, btn) {
    google.script.run.withSuccessHandler(function(res) {
      btn.disabled = false;
      appNotify(res);
      if (String(res).indexOf('Jurnal berhasil disimpan') === 0 || String(res).indexOf('Jurnal disimpan,') === 0) { document.getElementById('jurMateri').value = ''; loadJurnalData(); refreshDashboard(); }
    }).withFailureHandler(function(err) {
      btn.disabled = !jurnalQrCanInput;
      appNotify('Gagal menyimpan jurnal: ' + (err && err.message ? err.message : err), 'error');
    }).simpanJurnal(data, currentUser || {});
  }

  async function deleteJurnal(id) {
    id = String(id || '').trim();
    if (!id) { appNotify('ID jurnal tidak valid.', 'error'); return; }
    if (!window.confirm('Hapus catatan jurnal ini? Data yang dihapus tidak dapat dikembalikan.')) return;
    var buttons = document.querySelectorAll('[data-jurnal-id]');
    buttons.forEach(function(b){ if (b.getAttribute('data-jurnal-id') === id) { b.disabled = true; b.innerHTML = '<span class="spinner-border spinner-border-sm"></span>'; } });
    google.script.run.withSuccessHandler(function(res) {
      var msg = String(res || '');
      if (/berhasil dihapus/i.test(msg)) { appNotify(msg, 'success'); loadJurnalData(); refreshDashboard(); }
      else { appNotify(msg || 'Data jurnal tidak berhasil dihapus.', 'warning'); loadJurnalData(); }
    }).withFailureHandler(function(err) {
      buttons.forEach(function(b){ if (b.getAttribute('data-jurnal-id') === id) { b.disabled = false; b.innerHTML = '<i class="bi bi-trash3-fill"></i>'; } });
      appNotify('Gagal menghapus jurnal: ' + (err && err.message ? err.message : err), 'error');
    }).hapusJurnal(id);
  }

  // ==========================================
  // Link Terkait - CRUD ADMIN
  // ==========================================
  function isAdminUser() { return currentUser && String(currentUser.role || '').trim().toLowerCase() === 'administrator'; }
  function loadWebsiteTerkait() {
    var wrap = document.getElementById('websiteCards');
    if (!wrap) return;
    var admin = isAdminUser();
    var addBtn = document.getElementById('btnTambahWebsite');
    if (addBtn) addBtn.classList.toggle('d-none', !admin);
    google.script.run.withFailureHandler(function(err) { wrap.innerHTML = '<div class="col-12"><div class="alert alert-danger">Gagal memuat website: ' + escapeHtml(err.message || err) + '</div></div>'; })
      .withSuccessHandler(function(items) {
        items = items || [];
        if (!items.length) { wrap.innerHTML = '<div class="col-12"><div class="text-center text-muted py-5">Belum ada website yang ditambahkan.</div></div>'; return; }
        wrap.innerHTML = items.map(function(w) {
          var color = /^#[0-9a-f]{6}$/i.test(w.warna || '') ? w.warna : '#2563eb';
          var icon = /^[a-z0-9 -]+$/i.test(w.ikon || '') ? w.ikon : 'bi bi-globe2';
          var actions = admin ? '<div class="d-flex gap-2 mt-3"><button class="btn btn-sm btn-light border rounded-pill flex-fill" onclick="editWebsite(\'' + escapeHtml(w.id) + '\')"><i class="bi bi-pencil me-1"></i>Edit</button><button type="button" class="btn btn-sm btn-light border text-danger rounded-pill" onclick="deleteWebsite(\'' + escapeHtml(w.id) + '\')" title="Hapus"><i class="bi bi-trash"></i></button></div>' : '';
          var logoHtml = w.logo && /^https?:\/\//i.test(w.logo) ? '<img src="' + escapeHtml(w.logo) + '" alt="Logo ' + escapeHtml(w.nama) + '" style="width:54px;height:54px;object-fit:contain;border-radius:14px" onerror="this.style.display=\'none\'">' : '<i class="' + escapeHtml(icon) + '"></i>';
          return '<div class="col-12 col-sm-6 col-lg-4 col-xl-3"><div class="card h-100 border-0 shadow-sm rounded-4 p-3 p-md-4 website-tile" style="transition:transform .2s,box-shadow .2s"><div class="d-flex align-items-start justify-content-between"><div class="rounded-4 d-flex align-items-center justify-content-center" style="width:54px;height:54px;background:' + color + '18;color:' + color + ';font-size:1.65rem">' + logoHtml + '</div><span class="badge rounded-pill" style="background:' + color + '18;color:' + color + '">Layanan</span></div><h6 class="fw-bold mt-3 mb-1">' + escapeHtml(w.nama) + '</h6><p class="text-muted small flex-grow-1 mb-3">' + escapeHtml(w.deskripsi || 'Buka layanan Link Terkait') + '</p><a href="' + escapeHtml(w.url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-sm rounded-pill text-white mt-auto" style="background:' + color + '">Buka Website <i class="bi bi-arrow-up-right ms-1"></i></a>' + actions + '</div></div>';
        }).join('');
        window.websiteTerkaitCache = items;
      }).getWebsiteTerkait(admin);
  }
  function openFormWebsite(item) {
    if (!isAdminUser()) { appNotify('Hanya admin yang dapat mengelola Link Terkait.'); return; }
    item = item || {}; document.getElementById('webId').value = item.id || '';
    document.getElementById('webNama').value = item.nama || ''; document.getElementById('webUrl').value = item.url || '';
    document.getElementById('webDeskripsi').value = item.deskripsi || ''; document.getElementById('webIkon').value = item.ikon || 'bi bi-globe2';
    document.getElementById('webWarna').value = item.warna || '#2563eb'; document.getElementById('webLogo').value = item.logo || ''; document.getElementById('webUrutan').value = item.urutan || 1;
    document.getElementById('webAktif').value = item.aktif === false ? 'false' : 'true';
    document.getElementById('websiteFormTitle').innerText = item.id ? 'Edit website' : 'Tambah website';
    document.getElementById('formWebsiteWrap').classList.remove('d-none'); document.getElementById('webNama').focus();
  }
  function editWebsite(id) { var item = (window.websiteTerkaitCache || []).find(function(x) { return String(x.id) === String(id); }); if (item) openFormWebsite(item); }
  function closeFormWebsite() { document.getElementById('formWebsiteWrap').classList.add('d-none'); }
  function saveWebsite() {
    if (!isAdminUser()) { appNotify('Hanya admin yang dapat mengelola Link Terkait.'); return; }
    var data = {id:document.getElementById('webId').value, nama:document.getElementById('webNama').value.trim(), url:document.getElementById('webUrl').value.trim(), deskripsi:document.getElementById('webDeskripsi').value.trim(), ikon:document.getElementById('webIkon').value.trim(), warna:document.getElementById('webWarna').value, logo:document.getElementById('webLogo').value.trim(), urutan:document.getElementById('webUrutan').value, aktif:document.getElementById('webAktif').value === 'true'};
    if (!data.nama || !data.url) { appNotify('Nama dan URL website wajib diisi.'); return; }
    var btn = document.getElementById('btnSimpanWebsite'); btn.disabled = true;
    google.script.run.withFailureHandler(function(err) { btn.disabled = false; appNotify('Gagal menyimpan: ' + (err.message || err)); })
      .withSuccessHandler(function(msg) { btn.disabled = false; appNotify(msg); closeFormWebsite(); loadWebsiteTerkait(); })
      .simpanWebsiteTerkait(data);
  }
  async function deleteWebsite(id) {
    if (!isAdminUser()) { appNotify('Hanya admin yang dapat mengelola Link Terkait.'); return; }
    if (!window.confirm('Hapus website ini dari daftar?')) return;
    google.script.run.withFailureHandler(function(err) { appNotify('Gagal menghapus: ' + (err.message || err)); })
      .withSuccessHandler(function(msg) { appNotify(msg); loadWebsiteTerkait(); }).hapusWebsiteTerkait(id);
  }

  // ==========================================
  // HONOR GURU (FITUR 3)
  // ==========================================
  function loadHonorGuru() {
    var bulanTahun = document.getElementById('honorBulan').value;
    var tbody = document.getElementById('tblHonor');
    var btn = document.getElementById('btnHitungHonor');
    var isGuru = currentUser && String(currentUser.role).toLowerCase() === 'guru';
    if (!bulanTahun) { appNotify('Silakan pilih Bulan & Tahun terlebih dahulu!'); return; }
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Memperbarui...'; }
    tbody.innerHTML = '<tr><td colspan="12" class="text-center text-muted">Sedang memperbarui rekap honor...</td></tr>';
    var runner = google.script.run.withFailureHandler(function(err) {
      if (btn) { btn.disabled = false; btn.innerHTML = '<i class="bi bi-arrow-clockwise me-1"></i> Hitung / Perbarui Rekap'; }
      tbody.innerHTML = '<tr><td colspan="12" class="text-center text-danger">' + (err.message || err) + '</td></tr>';
      appNotify('Gagal memperbarui rekap honor: ' + (err.message || err), 'error');
    }).withSuccessHandler(function(data) {
      var freshData = Array.isArray(data) ? data : [];
      var snapshot = JSON.stringify(freshData.map(function(x) {
        return [x.nip,x.nama,x.kategoriHonor||'Pengajar',Number(x.kehadiran)||0,Number(x.tarif)||0,Number(x.hariTransport)||0,Number(x.transport)||0,Number(x.jabatan)||0,x.pembayaran&&x.pembayaran.status||'',x.pembayaran&&x.pembayaran.tanggal||''];
      }));
      var previousSnapshot = honorSnapshotByPeriod[bulanTahun];
      var hadPrevious = Object.prototype.hasOwnProperty.call(honorSnapshotByPeriod, bulanTahun);
      honorSnapshotByPeriod[bulanTahun] = snapshot;
      currentHonorData = freshData;
      if (isGuru) {
        renderTeacherHonorDashboard(currentHonorData[0] || null, bulanTahun);
        document.getElementById('teacherHonorDashboard').classList.remove('d-none');
        document.getElementById('teacherHonorHistoryCard').classList.remove('d-none');
        document.getElementById('honorPaymentAdminPanel').classList.add('d-none');
        document.getElementById('honorTableWrap').classList.add('d-none');
        loadTeacherHonorHistory();
      } else {
        document.getElementById('teacherHonorDashboard').classList.add('d-none');
        document.getElementById('teacherHonorHistoryCard').classList.add('d-none');
        document.getElementById('honorPaymentAdminPanel').classList.remove('d-none');
        document.getElementById('honorTableWrap').classList.remove('d-none');
        var dateInput=document.getElementById('honorTanggalBayar'); if(dateInput&&!dateInput.value)dateInput.value=getLocalTodayStr();
      }
      var html = '', grandTotal = 0;
      if (!currentHonorData.length) {
        html = '<tr><td colspan="12" class="text-center text-muted">Belum ada data pegawai pada Master Guru.</td></tr>';
      } else {
        currentHonorData.forEach(function(item) {
          var tarif = Number(item.tarif) || 0;
          var transport = Number(item.transport) || 0;
          var jabatan = Number(item.jabatan) || 0;
          var kehadiran = Number(item.kehadiran) || 0;
          var hariTransport = Number(item.hariTransport) || 0;
          var total = kehadiran * tarif + hariTransport * transport + jabatan;
          grandTotal += total;
          var kategori = item.kategoriHonor || 'Pengajar';
          var badgeKategori = kategori === 'Non-Pengajar' ? 'bg-info text-dark' : (kategori === 'Gabungan' ? 'bg-warning text-dark' : 'bg-primary');
          var sudahDibayar=!!item.pembayaran;
          html += '<tr><td class="text-center honor-admin-col">'+(sudahDibayar?'<i class="bi bi-check-circle-fill text-success" title="Sudah dibayar"></i>':'<input class="form-check-input honor-pilih-guru" type="checkbox" value="'+String(item.nip||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'" aria-label="Pilih '+String(item.nama||'').replace(/"/g,'&quot;')+'">')+'</td><td>' + (item.nip || '-') + '</td><td class="fw-semibold">' + (item.nama || '-') + '</td>';
          html += '<td><span class="badge '+badgeKategori+'">' + kategori + '</span></td>';
          html += '<td class="text-center"><span class="badge bg-primary">' + kehadiran + ' jurnal</span></td>';
          html += '<td class="text-end">' + formatRupiah(tarif) + '</td>';
          html += '<td class="text-center">' + hariTransport + ' hari</td>';
          html += '<td class="text-end">' + formatRupiah(transport) + '</td>';
          var honorNipKey = encodeURIComponent(String(item.nip || ''));
          html += '<td class="text-end" style="min-width:170px"><div class="input-group input-group-sm justify-content-end"><span class="input-group-text">Rp</span><input type="text" inputmode="numeric" autocomplete="off" placeholder="Nominal" class="form-control text-end honor-jabatan-input" id="honorJabatan_'+honorNipKey+'" value="'+(jabatan>0?jabatan.toLocaleString('id-ID'):'')+'" oninput="formatNominalTjJabatan(this)" aria-label="Tunjangan jabatan '+honorSlipEscape_(item.nama||item.nip)+'" style="max-width:115px"><button type="button" class="btn btn-outline-primary" title="Simpan dan sinkronkan ke Master Guru" onclick="simpanTjJabatanDariHonor(decodeURIComponent(\''+honorNipKey+'\'))"><i class="bi bi-save"></i></button><button type="button" class="btn btn-outline-danger" title="Hapus tunjangan guru ini" onclick="hapusTjJabatanSatuGuru(decodeURIComponent(\''+honorNipKey+'\'))"><i class="bi bi-trash"></i></button></div></td>';
          html += '<td class="text-end fw-bold text-dark">' + formatRupiah(total) + '</td><td style="min-width:150px;height:48px"></td>';
          html += '<td class="text-center"><div class="d-flex align-items-center justify-content-center gap-1 flex-nowrap">'+(sudahDibayar?'<div class="d-flex flex-column align-items-center"><span class="badge bg-success-subtle text-success">Sudah Dibayar</span><small class="text-muted">'+(item.pembayaran.tanggal||'')+'</small></div>':'<button type="button" class="btn btn-sm btn-outline-success" onclick="konfirmasiBayarHonorGuru(\''+encodeURIComponent(String(item.nip||''))+ '\')"><i class="bi bi-check2-circle me-1"></i>Bayar</button>')+'<button type="button" class="btn btn-sm btn-outline-secondary" title="Cetak slip guru ini" aria-label="Cetak slip guru ini" onclick="printHonorSlipByNip(decodeURIComponent(\'' + encodeURIComponent(String(item.nip || '')) + '\'))"><i class="bi bi-printer-fill"></i></button></div></td></tr>';
        });
      }
      tbody.innerHTML = html;
      document.getElementById('honorGrandTotal').innerText = formatRupiah(grandTotal);
      if (btn) { btn.disabled = false; btn.innerHTML = '<i class="bi bi-arrow-clockwise me-1"></i> Hitung / Perbarui Rekap'; }
      if (hadPrevious && previousSnapshot === snapshot) appNotify('Data honor sudah terbaru.', 'success');
      else appNotify('Rekap honor berhasil diperbarui dari jurnal, Absensi QR, dan Master Guru.', 'success');
    });
    if (isGuru) runner.getHonorGuruSaya(bulanTahun, currentUser.username);
    else runner.getRekapHonorGuru(bulanTahun);
  }

  // Format nominal tunjangan jabatan dengan pemisah ribuan titik saat diketik.
  function formatNominalTjJabatan(input) {
    if (!input) return;
    var digits = String(input.value || '').replace(/\D/g, '');
    input.value = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  // Simpan perubahan Tj. Jabatan dari tabel Honor ke satu kolom Master Guru.
  function simpanTjJabatanDariHonor(nip) {
    if (!isAdminUser()) { appNotify('Hanya Administrator yang dapat mengubah tunjangan jabatan.', 'error'); return; }
    var key = encodeURIComponent(String(nip || ''));
    var input = document.getElementById('honorJabatan_' + key);
    if (!input) { appNotify('Kolom nominal tunjangan tidak ditemukan.', 'error'); return; }
    var nominalText = String(input.value || '').replace(/\D/g, '');
    var nominal = nominalText === '' ? NaN : Number(nominalText);
    if (!isFinite(nominal) || nominal < 0) { appNotify('Masukkan nominal tunjangan jabatan yang valid (nol atau lebih).', 'warning'); input.focus(); return; }
    var button = input.parentElement.querySelector('button');
    if (button) { button.disabled = true; button.innerHTML = '<span class="spinner-border spinner-border-sm"></span>'; }
    google.script.run.withFailureHandler(function(err) {
      if (button) { button.disabled = false; button.innerHTML = '<i class="bi bi-save"></i>'; }
      appNotify('Gagal menyimpan tunjangan jabatan: ' + (err && err.message ? err.message : err), 'error');
    }).withSuccessHandler(function(message) {
      appNotify(message || 'Tunjangan jabatan berhasil disimpan.', 'success');
      // Muat ulang rekap dari Master Guru agar nilai dan Total Honor selalu sinkron.
      loadMasterData();
      loadHonorGuru();
    }).simpanTunjanganJabatanGuru(nip, nominal);
  }

  // Hapus tunjangan satu guru: nilai Master Guru dikosongkan secara numerik (0).
  function hapusTjJabatanSatuGuru(nip) {
    if (!isAdminUser()) { appNotify('Hanya Administrator yang dapat mengubah tunjangan jabatan.', 'error'); return; }
    if (!confirm('Hapus nominal Tj Jabatan / Bulan guru ini? Nilai pada Master Guru juga akan menjadi 0.')) return;
    google.script.run.withFailureHandler(function(err) {
      appNotify('Gagal menghapus tunjangan: ' + (err && err.message ? err.message : err), 'error');
    }).withSuccessHandler(function(message) {
      appNotify(message || 'Tunjangan jabatan berhasil dihapus.', 'success');
      loadMasterData(); loadHonorGuru();
    }).simpanTunjanganJabatanGuru(nip, 0);
  }

  // Simpan semua nilai yang sedang tampil pada tabel, termasuk input kosong sebagai 0.
  function simpanSemuaTjJabatan() {
    if (!isAdminUser()) { appNotify('Hanya Administrator yang dapat mengubah tunjangan jabatan.', 'error'); return; }
    var inputs = Array.prototype.slice.call(document.querySelectorAll('#tblHonor .honor-jabatan-input'));
    if (!inputs.length) { appNotify('Belum ada data honor untuk disimpan.', 'warning'); return; }
    var data = inputs.map(function(input) {
      var nip = decodeURIComponent(input.id.replace(/^honorJabatan_/, ''));
      var digits = String(input.value || '').replace(/\D/g, '');
      return { nip: nip, nominal: digits === '' ? 0 : Number(digits) };
    });
    if (data.some(function(x){ return !x.nip || !isFinite(x.nominal) || x.nominal < 0; })) { appNotify('Ada nominal atau identitas guru yang tidak valid.', 'warning'); return; }
    var btn = document.querySelector('#honorJabatanBulkActions button.btn-primary');
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Menyimpan...'; }
    google.script.run.withFailureHandler(function(err) {
      if (btn) { btn.disabled = false; btn.innerHTML = '<i class="bi bi-save me-1"></i>Simpan Semua'; }
      appNotify('Gagal menyimpan semua tunjangan: ' + (err && err.message ? err.message : err), 'error');
    }).withSuccessHandler(function(message) {
      appNotify(message || 'Semua tunjangan jabatan berhasil disimpan.', 'success');
      loadMasterData(); loadHonorGuru();
    }).simpanBanyakTunjanganJabatanGuru(data);
  }

  function hapusSemuaTjJabatan() {
    if (!isAdminUser()) { appNotify('Hanya Administrator yang dapat mengubah tunjangan jabatan.', 'error'); return; }
    var inputs = Array.prototype.slice.call(document.querySelectorAll('#tblHonor .honor-jabatan-input'));
    if (!inputs.length) { appNotify('Belum ada data honor untuk dihapus.', 'warning'); return; }
    if (!confirm('Hapus seluruh nominal Tj Jabatan / Bulan untuk ' + inputs.length + ' guru? Nilai Tj. Jabatan di Master Guru juga akan menjadi 0.')) return;
    var data = inputs.map(function(input) { return { nip: decodeURIComponent(input.id.replace(/^honorJabatan_/, '')), nominal: 0 }; });
    var btn = document.querySelector('#honorJabatanBulkActions button.btn-outline-danger');
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Menghapus...'; }
    google.script.run.withFailureHandler(function(err) {
      if (btn) { btn.disabled = false; btn.innerHTML = '<i class="bi bi-trash me-1"></i>Hapus Semua'; }
      appNotify('Gagal menghapus semua tunjangan: ' + (err && err.message ? err.message : err), 'error');
    }).withSuccessHandler(function(message) {
      appNotify(message || 'Semua tunjangan jabatan berhasil dihapus.', 'success');
      loadMasterData(); loadHonorGuru();
    }).simpanBanyakTunjanganJabatanGuru(data);
  }

  function renderTeacherHonorDashboard(item, bulanTahun) {
    var el = function(id){ return document.getElementById(id); };
    if (!item) {
      ['teacherHonorKehadiran','teacherHonorHariTransport'].forEach(function(id){el(id).innerText='0';});
      ['teacherHonorTotal','teacherHonorTotalSmall','teacherHonorDonutTotal','teacherHonorTransport','teacherHonorJabatan'].forEach(function(id){el(id).innerText='Rp 0';});
      el('teacherHonorName').innerText = currentUser && currentUser.nama ? currentUser.nama : 'Honor Guru';
      el('teacherHonorPeriod').innerText = 'Periode ' + bulanTahun;
      el('teacherHonorDonut').style.background = 'conic-gradient(#e2e8f0 0deg 360deg)';
      el('teacherHonorLegend').innerHTML = '<div class="text-muted small">Belum ada data honor untuk periode ini.</div>';
      return;
    }
    var kehadiran = Number(item.kehadiran)||0, hari = Number(item.hariTransport)||0;
    var transport = hari * (Number(item.transport)||0), jabatan = Number(item.jabatan)||0, tarif = Number(item.tarif)||0, honorHadir = kehadiran * tarif;
    var total = honorHadir + transport + jabatan;
    el('teacherHonorName').innerText = item.nama || (currentUser && currentUser.nama) || 'Honor Guru';
    el('teacherHonorPeriod').innerText = 'Periode ' + bulanTahun;
    el('teacherHonorKehadiran').innerText = kehadiran + ' kali';
    el('teacherHonorTransport').innerText = formatRupiah(transport);
    el('teacherHonorHariTransport').innerText = hari + ' hari hadir';
    el('teacherHonorJabatan').innerText = formatRupiah(jabatan);
    el('teacherHonorTotal').innerText = formatRupiah(total);
    el('teacherHonorTotalSmall').innerText = formatRupiah(total);
    el('teacherHonorDonutTotal').innerText = formatRupiah(total);
    var vals = [honorHadir, transport, jabatan], colors = ['#2563eb','#14b8a6','#a78bfa'];
    var sum = vals.reduce(function(a,b){return a+b;},0), deg = 0, parts=[];
    vals.forEach(function(v,i){ var next = deg + (sum ? v/sum*360 : 120); parts.push(colors[i]+' '+deg+'deg '+next+'deg'); deg=next; });
    el('teacherHonorDonut').style.background = 'conic-gradient(' + parts.join(',') + ')';
    el('teacherHonorLegend').innerHTML = [
      ['Honor Kehadiran',honorHadir,colors[0]],['Tj. Transport',transport,colors[1]],['Tj. Jabatan',jabatan,colors[2]]
    ].map(function(x){return '<div class="honor-legend"><span class="honor-legend-dot" style="background:'+x[2]+'"></span><span class="flex-grow-1">'+x[0]+'</span><strong>'+formatRupiah(x[1])+'</strong></div>';}).join('');
  }

  function honorSlipEscape_(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];});
  }
  function buildHonorSlipHtml_(item, bulan) {
    var p = globalPrintSchoolProfile || {};
    var logo = p['Logo'] || (document.getElementById('profLogoBase64') || {}).value || '';
    var school = p['Nama Madrasah'] || 'MAS Darul Amin';
    var contact = [p['Alamat'] || p['Alamat Madrasah'] || '', p['No. Handphone'] || p['No. HP'] || '', p['Email'] || ''].filter(Boolean).join(' | ');
    var tarif = Number(item.tarif)||0, kehadiran = Number(item.kehadiran)||0;
    var transportRate = Number(item.transport)||0, hari = Number(item.hariTransport)||0, jabatan = Number(item.jabatan)||0;
    var honorMengajar = tarif * kehadiran, totalTransport = transportRate * hari, total = honorMengajar + totalTransport + jabatan;
    var periodText = bulan || document.getElementById('honorBulan').value || '-';
    var logoHtml = logo ? '<img class="slip-logo" src="'+String(logo).replace(/"/g,'%22')+'" alt="Logo Madrasah">' : '<div class="slip-logo" style="display:grid;place-items:center;border:1px solid #ddd;font-weight:bold">LOGO</div>';
    return '<section class="slip-card"><header class="slip-head">'+logoHtml+'<div class="slip-school"><h2>'+honorSlipEscape_(school)+'</h2><p>'+honorSlipEscape_(contact)+'</p><p>'+((p['NISM']?'NISM: '+honorSlipEscape_(p['NISM'])+' &nbsp; ':'')+(p['NPSN']?'NPSN: '+honorSlipEscape_(p['NPSN']):''))+'</p></div></header>'+
      '<div class="slip-title">SLIP HONOR GURU / PEGAWAI</div><div class="slip-period">Periode Pembayaran: <strong>'+honorSlipEscape_(periodText)+'</strong></div>'+
      '<table class="slip-ident"><tr><td style="width:20%">NIP / ID</td><td style="width:3%">:</td><td><strong>'+honorSlipEscape_(item.nip||'-')+'</strong></td><td style="width:20%">Kategori</td><td style="width:3%">:</td><td>'+honorSlipEscape_(item.kategoriHonor||'Pengajar')+'</td></tr><tr><td>Nama Pegawai</td><td>:</td><td colspan="4"><strong>'+honorSlipEscape_(item.nama||'-')+'</strong></td></tr></table>'+
      '<table class="slip-lines"><thead><tr><th style="width:7%">No.</th><th>Uraian Komponen</th><th style="width:18%">Volume</th><th style="width:23%;text-align:right">Jumlah</th></tr></thead><tbody>'+
      '<tr><td>1</td><td>Honor mengajar / jurnal valid</td><td>'+kehadiran+' jurnal × '+honorSlipEscape_(formatRupiah(tarif))+'</td><td style="text-align:right">'+honorSlipEscape_(formatRupiah(honorMengajar))+'</td></tr>'+
      '<tr><td>2</td><td>Tunjangan transport</td><td>'+hari+' hari × '+honorSlipEscape_(formatRupiah(transportRate))+'</td><td style="text-align:right">'+honorSlipEscape_(formatRupiah(totalTransport))+'</td></tr>'+
      '<tr><td>3</td><td>Tunjangan jabatan</td><td>1 bulan</td><td style="text-align:right">'+honorSlipEscape_(formatRupiah(jabatan))+'</td></tr>'+
      '<tr class="slip-total"><td colspan="3" style="text-align:right">TOTAL HONOR DITERIMA</td><td style="text-align:right">'+honorSlipEscape_(formatRupiah(total))+'</td></tr></tbody></table>'+
      '<p style="font-size:9pt;margin-top:14px">Terbilang: <strong>'+honorSlipEscape_(terbilangRupiah_(total))+'</strong></p>'+
      '<div class="slip-sign"><div>Mengetahui,<br>Kepala Madrasah<div class="space"></div><strong>'+honorSlipEscape_(p['Kepala Madrasah']||'................................')+'</strong></div><div>'+honorSlipEscape_(p['Kota']||'')+', '+new Date().toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})+'<br>Bendahara<div class="space"></div><strong>................................</strong></div></div></section>';
  }
  function terbilangRupiah_(n) {
    n = Math.floor(Math.max(0, Number(n)||0));
    if (!n) return 'nol rupiah';
    var a=['','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan','sepuluh','sebelas'];
    function words(x){if(x<12)return a[x];if(x<20)return words(x-10)+' belas';if(x<100)return words(Math.floor(x/10))+' puluh '+words(x%10);if(x<200)return 'seratus '+words(x-100);if(x<1000)return words(Math.floor(x/100))+' ratus '+words(x%100);if(x<2000)return 'seribu '+words(x-1000);if(x<1000000)return words(Math.floor(x/1000))+' ribu '+words(x%1000);if(x<1000000000)return words(Math.floor(x/1000000))+' juta '+words(x%1000000);return words(Math.floor(x/1000000000))+' miliar '+words(x%1000000000);}
    return words(n).replace(/\s+/g,' ').trim()+' rupiah';
  }
  function printHonorSlipByNip(nip) {
    var item = (currentHonorData||[]).find(function(x){return String(x.nip||'')===String(nip||'');});
    if (!item) { appNotify('Data guru tidak ditemukan pada rekap periode ini.','error'); return; }
    renderHonorSlipPrint_([item]);
  }
  function printHonorSlips() {
    if (!currentHonorData || !currentHonorData.length) { appNotify('Hitung honor terlebih dahulu sebelum mencetak slip.'); return; }
    var rows = currentHonorData.slice();
    // Untuk akun guru, endpoint getHonorGuruSaya memang hanya mengembalikan data miliknya.
    if (!rows.length) { appNotify('Tidak ada data slip yang dapat dicetak.','error'); return; }
    renderHonorSlipPrint_(rows);
  }
  function renderHonorSlipPrint_(rows) {
    try {
      rows = Array.isArray(rows) ? rows.filter(Boolean) : [];
      if (!rows.length) { appNotify('Tidak ada data slip yang dapat dicetak.', 'warning'); return; }
      var month = (document.getElementById('honorBulan')||{}).value || '-';
      // Buka jendela cetak langsung dari aksi klik agar tidak dianggap pop-up tertunda.
      var printWindow = window.open('', '_blank', 'width=980,height=720');
      if (!printWindow) {
        appNotify('Jendela cetak diblokir browser. Izinkan pop-up untuk situs siMADA, lalu klik cetak kembali.', 'error');
        return;
      }
      var cards = rows.map(function(item){ return buildHonorSlipHtml_(item, month); });
      var sheets = '';
      for (var i = 0; i < cards.length; i += 6) {
        sheets += '<div class="slip-page">' + cards.slice(i, i + 6).join('') + '</div>';
      }
      var printCss = '<style>@page{size:A4 portrait;margin:7mm}*{box-sizing:border-box}html,body{margin:0;padding:0;font-family:Arial,sans-serif;color:#111}.slip-page{width:100%;height:283mm;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);gap:4mm;page-break-after:always;break-after:page;overflow:hidden}.slip-page:last-child{page-break-after:auto;break-after:auto}.slip-card{min-width:0;min-height:0;border:1px solid #64748b;border-radius:2mm;padding:3mm;overflow:hidden;display:flex;flex-direction:column;break-inside:avoid;page-break-inside:avoid}.slip-head{display:flex;align-items:center;gap:2.5mm;border-bottom:1px solid #334155;padding-bottom:2mm;margin-bottom:2mm}.slip-logo{width:13mm;height:13mm;object-fit:contain;flex:0 0 13mm}.slip-school{text-align:center;flex:1;min-width:0}.slip-school h2{font-size:9pt;line-height:1.1;margin:0 0 1mm;font-weight:800}.slip-school p{margin:0;font-size:5.5pt;line-height:1.2}.slip-title{text-align:center;font-size:7.5pt;line-height:1.1;font-weight:800;letter-spacing:.03em;margin:1mm 0}.slip-period{text-align:center;margin-bottom:1.5mm;font-size:6.5pt}.slip-ident{width:100%;border-collapse:collapse;margin-bottom:1mm}.slip-ident td{padding:.7mm 1mm;font-size:6.2pt;line-height:1.15}.slip-lines{width:100%;border-collapse:collapse;margin:1mm 0}.slip-lines th,.slip-lines td{border:1px solid #64748b;padding:1mm;font-size:5.8pt;line-height:1.15}.slip-lines th{background:#eaf3ef;text-align:left}.slip-total{font-weight:800;font-size:6.4pt;background:#e8f5ee}.slip-card>p{font-size:5.7pt!important;line-height:1.15;margin:1mm 0!important}.slip-sign{display:flex;justify-content:space-between;gap:4mm;margin-top:auto;padding-top:2mm;text-align:center;font-size:5.7pt;line-height:1.15}.slip-sign>div{width:48%}.slip-sign .space{height:9mm}.slip-sign strong{text-decoration:underline}@media screen{body{background:#eef2f7;padding:12px}.slip-page{background:#fff;max-width:196mm;height:283mm;margin:0 auto 14px;padding:0;box-shadow:0 4px 18px #0002}.slip-card{background:#fff}}</style>';
      printWindow.document.open();
      printWindow.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Slip Honor - '+honorSlipEscape_(month)+'</title>'+printCss+'</head><body>'+sheets+'</body></html>');
      printWindow.document.close();
      var doPrint = function(){ setTimeout(function(){ try { printWindow.focus(); printWindow.print(); } catch(e) { appNotify('Jendela cetak terbuka, tetapi dialog cetak gagal dijalankan: '+(e.message||e), 'error'); } }, 450); };
      if (printWindow.document.readyState === 'complete') doPrint();
      else printWindow.onload = doPrint;
    } catch (err) {
      appNotify('Gagal menyiapkan slip honor: ' + (err && err.message ? err.message : err), 'error');
      console.error('[siMADA] Cetak slip honor gagal:', err);
    }
  }
  function konfirmasiBayarHonorGuru(encodedNip) {
    var nip=decodeURIComponent(String(encodedNip||'')),bulan=document.getElementById('honorBulan').value;
    var item=(currentHonorData||[]).find(function(x){return String(x.nip||'')===nip;});
    if(!item||!bulan)return;
    var tanggal=(document.getElementById('honorTanggalBayar')||{}).value||getLocalTodayStr();
    if(!window.confirm('Konfirmasi pembayaran honor '+item.nama+' sebesar '+formatRupiah(item.totalHonor)+' untuk periode '+bulan+'?'))return;
    var keterangan=window.prompt('Keterangan pembayaran (opsional):','')||'';
    google.script.run.withFailureHandler(function(err){appNotify('Gagal menyimpan pembayaran: '+(err.message||err),'error');})
      .withSuccessHandler(function(res){appNotify((res&&res.message)||'Pembayaran berhasil disimpan.','success');loadHonorGuru();})
      .simpanPembayaranHonorGuru({periode:bulan,nip:nip,tanggalDibayar:tanggal,keterangan:keterangan});
  }
  function bayarHonorMassalTerpilih() {
    var nips=Array.prototype.slice.call(document.querySelectorAll('.honor-pilih-guru:checked')).map(function(x){return x.value;});
    if(!nips.length){appNotify('Pilih minimal satu guru yang belum dibayar.','warning');return;}
    var bulan=document.getElementById('honorBulan').value,tanggal=(document.getElementById('honorTanggalBayar')||{}).value||getLocalTodayStr();
    var jumlah=nips.reduce(function(sum,nip){var x=(currentHonorData||[]).find(function(y){return String(y.nip)===String(nip);});return sum+(x?Number(x.totalHonor)||0:0);},0);
    if(!window.confirm('Konfirmasi pembayaran massal untuk '+nips.length+' guru dengan total '+formatRupiah(jumlah)+' pada periode '+bulan+'?'))return;
    var keterangan=window.prompt('Keterangan pembayaran massal (opsional):','')||'';
    google.script.run.withFailureHandler(function(err){appNotify('Pembayaran massal gagal: '+(err.message||err),'error');})
      .withSuccessHandler(function(res){appNotify((res&&res.message)||'Pembayaran massal selesai.','success');loadHonorGuru();})
      .simpanPembayaranHonorMassal({periode:bulan,nips:nips,tanggalDibayar:tanggal,keterangan:keterangan});
  }
  function loadTeacherHonorHistory() {
    var body=document.getElementById('teacherHonorHistoryBody');if(!body)return;
    body.innerHTML='<tr><td colspan="4" class="text-center text-muted">Memuat riwayat pembayaran...</td></tr>';
    google.script.run.withFailureHandler(function(err){body.innerHTML='<tr><td colspan="4" class="text-center text-danger">'+(err.message||err)+'</td></tr>';})
      .withSuccessHandler(function(rows){rows=Array.isArray(rows)?rows:[];document.getElementById('teacherHonorHistoryCount').innerText=rows.length+' Pembayaran';
        if(!rows.length){body.innerHTML='<tr><td colspan="4" class="text-center text-muted py-3">Belum ada riwayat pembayaran honor.</td></tr>';return;}
        body.innerHTML=rows.map(function(x,i){var d=x.tanggalDibayar||'-';return '<tr><td class="fw-semibold">'+x.periode+'</td><td class="text-end fw-bold text-success">'+formatRupiah(x.total)+'</td><td>'+d+'</td><td class="text-center"><button class="btn btn-sm btn-outline-primary" type="button" onclick="lihatDetailRiwayatHonor('+i+')"><i class="bi bi-eye me-1"></i>Detail</button></td></tr>';}).join('');
        window._teacherHonorHistoryRows=rows;
      }).getRiwayatPembayaranHonorSaya();
  }
  function lihatDetailRiwayatHonor(index) {
    var x=(window._teacherHonorHistoryRows||[])[index];if(!x)return;
    var lines=[['Honor mengajar ('+x.jurnal+' jurnal × '+formatRupiah(x.tarif)+')',x.honorMengajar],['Transport ('+x.hariQR+' hari × '+formatRupiah(x.transportRate)+')',x.totalTransport],['Tunjangan jabatan',x.jabatan]];
    var html='<div class="mb-3"><div class="small text-muted">Periode pembayaran</div><h5 class="fw-bold mb-0">'+x.periode+'</h5><div class="small text-muted">Dibayar '+(x.tanggalDibayar||'-')+'</div></div><div class="table-responsive"><table class="table table-sm"><tbody>'+lines.map(function(r){return '<tr><td>'+r[0]+'</td><td class="text-end">'+formatRupiah(r[1])+'</td></tr>';}).join('')+'<tr class="fw-bold table-light"><td>Total diterima</td><td class="text-end text-success">'+formatRupiah(x.total)+'</td></tr></tbody></table></div>'+(x.keterangan?'<div class="small text-muted">Keterangan: '+x.keterangan+'</div>':'');
    document.getElementById('honorHistoryDetailBody').innerHTML=html;
    var modal=bootstrap.Modal.getOrCreateInstance(document.getElementById('honorHistoryDetailModal'));modal.show();
  }

  // Ekspos eksplisit untuk tombol onclick pada tabel dan kartu Honor Guru.
  window.konfirmasiBayarHonorGuru = konfirmasiBayarHonorGuru;
  window.bayarHonorMassalTerpilih = bayarHonorMassalTerpilih;
  window.lihatDetailRiwayatHonor = lihatDetailRiwayatHonor;
  window.printHonorSlipByNip = printHonorSlipByNip;
  window.printHonorSlips = printHonorSlips;

  function exportPdfHonor() {
    if (!currentHonorData || !currentHonorData.length) {
      appNotify('Tidak ada data honor yang bisa di-export. Klik Hitung Honor terlebih dahulu.'); return;
    }
    var bulan = document.getElementById('honorBulan').value;
    var rows = currentHonorData.map(function(item) {
      var tarif = Number(item.tarif) || 0;
      var transport = Number(item.transport) || 0, jabatan = Number(item.jabatan) || 0;
      var kategori=item.kategoriHonor||'Pengajar';
      return [item.nip, item.nama, kategori, item.kehadiran + ' jurnal', formatRupiah(tarif),
        (Number(item.hariTransport) || 0) + ' hari', formatRupiah(transport), formatRupiah(jabatan),
        formatRupiah((Number(item.kehadiran) || 0) * tarif + (Number(item.hariTransport) || 0) * transport + jabatan), ''];
    });
    generatePdfTable('Rekapitulasi Honor Guru - ' + bulan,
      ['NIP', 'Nama Pegawai', 'Kategori', 'Jurnal Valid', 'Tarif/Jam', 'Hari QR', 'Tj Transport/Hari', 'Tj Jabatan/Bulan', 'Total Honor', 'Keterangan / Tanda Tangan'], rows);
  }

  // Antrean penyimpanan per siswa agar perubahan cepat Jam 1-4 tidak saling menimpa.
  // Satu permintaan aktif per siswa; perubahan terbaru dikirim setelah permintaan sebelumnya selesai.
  var absensiSaveQueues = Object.create(null);


  // ==========================================
  // ABSENSI PEMBIASAAN
  // ==========================================
  function todayLocalInput_(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  var pembiasaanRowsCache=[];

  // Dropdown kelas dimuat melalui endpoint referensi khusus, bukan getMasterData().
  // Dengan demikian izin menu Data Master tidak menjadi prasyarat modul absensi.
  function loadAbsensiKelasOptions(){
    google.script.run.withSuccessHandler(function(data){
      var rows=data||[], current=document.getElementById('absensiSelectKelas').value;
      var options='<option value="">-- Semua Kelas --</option>';
      var allOptions='<option value="">-- Semua Kelas --</option>';
      rows.sort(function(a,b){return String(a[1]||'').localeCompare(String(b[1]||''),'id',{numeric:true,sensitivity:'base'});});
      rows.forEach(function(k){
        var name=String(k[1]||'').trim(); if(!name)return;
        var safe=escapeHtml(name);
        options+='<option value="'+safe+'">'+safe+'</option>';
        allOptions+='<option value="'+safe+'">'+safe+'</option>';
      });
      var sel=document.getElementById('absensiSelectKelas');
      if(sel){sel.innerHTML=options;if(rows.some(function(k){return String(k[1]||'').trim()===current;}))sel.value=current;}
      ['rekapHarianKelas','rekapBulananKelas'].forEach(function(id){
        var el=document.getElementById(id), keep=el?el.value:'';
        if(el){el.innerHTML=allOptions;if(rows.some(function(k){return String(k[1]||'').trim()===keep;}))el.value=keep;}
      });
      var dateEl=document.getElementById('absensiSelectTanggal');if(dateEl&&!dateEl.value)dateEl.value=todayLocalInput_();
      loadAbsensiSiswa();
    }).withFailureHandler(function(e){appNotify('Gagal memuat daftar kelas: '+(e.message||e));}).getDaftarKelasAbsensi();
  }

  function loadAbsensiPembiasaanPage(){
    var date=document.getElementById('pembiasaanTanggal');
    if(!date.value) date.value=todayLocalInput_();

    // Endpoint V3 mengembalikan array baris kelas secara langsung:
    // [[id, namaKelas, ...], ...]. Tetap dukung format object {kelas:[]} 
    // agar kompatibel dengan deployment lama tanpa mengubah kontrak backend.
    google.script.run.withSuccessHandler(function(data){
      var sel=document.getElementById('pembiasaanKelas');
      if(!sel) return;
      var keep=sel.value;
      var rows=Array.isArray(data) ? data : ((data && Array.isArray(data.kelas)) ? data.kelas : []);
      rows.sort(function(a,b){var an=Array.isArray(a)?(a[1]||a[0]||''):(a.namaKelas||a.kelas||a.nama||'');var bn=Array.isArray(b)?(b[1]||b[0]||''):(b.namaKelas||b.kelas||b.nama||'');return String(an).localeCompare(String(bn),'id',{numeric:true,sensitivity:'base'});});
      sel.innerHTML='<option value="">Semua Kelas</option>';
      rows.forEach(function(k){
        var name=String(Array.isArray(k) ? (k[1] || k[0] || '') : (k.namaKelas || k.kelas || k.nama || '')).trim();
        if(!name) return;
        var o=document.createElement('option');
        o.value=name;
        o.textContent=name;
        sel.appendChild(o);
      });
      // Pertahankan kelas terpilih jika masih tersedia; selain itu gunakan Semua Kelas.
      sel.value=rows.some(function(k){
        return String(Array.isArray(k) ? (k[1] || k[0] || '') : (k.namaKelas || k.kelas || k.nama || '')).trim()===keep;
      }) ? keep : '';
      loadAbsensiPembiasaan();
    }).withFailureHandler(function(e){
      appNotify('Gagal memuat daftar kelas: '+(e && e.message ? e.message : e));
    }).getDaftarKelasPembiasaan();

  }
  function loadAbsensiPembiasaan(){
    var date=document.getElementById('pembiasaanTanggal').value||todayLocalInput_(), kelas=document.getElementById('pembiasaanKelas').value;
    var body=document.getElementById('tblAbsensiPembiasaan');body.innerHTML='<tr><td colspan="5" class="text-center">Memuat data siswa...</td></tr>';
    google.script.run.withSuccessHandler(function(list){
      list=(list||[]).slice().sort(function(a,b){var c=String(a.kelas||'').localeCompare(String(b.kelas||''),'id',{numeric:true,sensitivity:'base'});return c||String(a.nama||'').localeCompare(String(b.nama||''),'id',{sensitivity:'base'});});
      pembiasaanRowsCache=list;
      if(!list||!list.length){body.innerHTML='<tr><td colspan="5" class="text-center text-muted">Tidak ada siswa pada kelas tersebut.</td></tr>';return;}
      body.innerHTML=list.map(function(s){return '<tr data-nisn="'+escapeHtml(s.nisn)+'" data-nama="'+escapeHtml(s.nama)+'"><td>'+escapeHtml(s.nisn)+'</td><td>'+escapeHtml(s.nama)+'</td><td>'+escapeHtml(s.kelas)+'</td>'+['dhuha','dzuhur'].map(function(f){var value=s[f]||'';return '<td class="text-center"><button type="button" class="pb-switch" data-value="'+escapeHtml(value)+'" aria-label="Pilih '+f+'" onclick="geserStatusPembiasaan(this,\''+f+'\',event)" onpointerup="geserStatusPembiasaan(this,\''+f+'\',event)"><span class="pb-track"><span class="pb-label ya">Ya</span><span class="pb-label mid">·</span><span class="pb-label tidak">Tidak</span></span><span class="pb-knob"></span></button></td>';}).join('')+'</tr>';}).join('');
    }).withFailureHandler(function(e){body.innerHTML='<tr><td colspan="5" class="text-danger text-center">'+escapeHtml(e.message||e)+'</td></tr>';}).getAbsensiPembiasaan(date,kelas);
  }
  function geserStatusPembiasaan(button,field,event){
    var rect=button.getBoundingClientRect(),x=(event&&typeof event.clientX==='number'?event.clientX:(rect.left+rect.width/2))-rect.left;
    var oldValue=button.dataset.value||'',nextValue=x<rect.width*.46?'Ya':(x>rect.width*.54?'Tidak':oldValue);
    // Area tengah mempertahankan posisi netral/posisi sebelumnya; sisi kiri memilih Ya, sisi kanan memilih Tidak.
    if(!nextValue||nextValue===oldValue)return;
    var row=button.closest('tr'),nisn=row.dataset.nisn,cached=pembiasaanRowsCache.find(function(z){return String(z.nisn)===String(nisn);})||{};
    var item={tanggal:document.getElementById('pembiasaanTanggal').value,nisn:nisn,dhuha:field==='dhuha'?nextValue:(cached.dhuha||''),dzuhur:field==='dzuhur'?nextValue:(cached.dzuhur||''),changedField:field};
    button.disabled=true;button.dataset.value=nextValue;
    google.script.run.withSuccessHandler(function(res){cached[field]=nextValue;button.dataset.value=nextValue;button.disabled=false;appNotify(res&&res.message?res.message:res);}).withFailureHandler(function(err){button.dataset.value=oldValue;button.disabled=false;appNotify('Gagal menyimpan: '+(err&&err.message?err.message:err),'error');}).simpanAbsensiPembiasaan(item);
  }
  function saveTemplatePembiasaan(){
    google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Format tersimpan.');}).withFailureHandler(function(e){appNotify(e.message||e);}).simpanTemplateAbsensiPembiasaan({dhuha:document.getElementById('pembiasaanTemplateDhuha').value,dzuhur:document.getElementById('pembiasaanTemplateDzuhur').value});
  }
  function rekapPembiasaan(mode){
    var date=document.getElementById('pembiasaanTanggal').value||todayLocalInput_(), kelas=document.getElementById('pembiasaanKelas').value;
    if(mode==='bulanan'){var bulan=date.substring(0,7);google.script.run.withSuccessHandler(function(list){var rows=(list||[]).map(function(s){return [s.nisn,s.nama,s.kelas,s.dhuhaYa,s.dhuhaTidak,s.dzuhurYa,s.dzuhurTidak];});generatePdfTable('Rekap Absensi Pembiasaan Bulanan - '+bulan,['NISN','Nama Siswa','Kelas','Dhuha Ya','Dhuha Tidak','Dzuhur Ya','Dzuhur Tidak'],rows);}).getRekapAbsensiPembiasaanBulanan(bulan,kelas);return;}
    google.script.run.withSuccessHandler(function(list){var rows=(list||[]).map(function(s){return [s.nisn,s.nama,s.kelas,s.dhuha||'Belum diisi',s.dzuhur||'Belum diisi'];});generatePdfTable('Rekap Absensi Pembiasaan Harian - '+date,['NISN','Nama Siswa','Kelas','Sholat Dhuha','Sholat Dzuhur'],rows);}).getAbsensiPembiasaan(date,kelas);
  }
  function refreshStatistikPembiasaan(){
    google.script.run.withSuccessHandler(function(s){if(!s)return;[['Dhuha','dhuha'],['TidakDhuha','tidakDhuha'],['Dzuhur','dzuhur'],['TidakDzuhur','tidakDzuhur']].forEach(function(pair){var key=pair[0],v=s[pair[1]]||{count:0,pct:0};var p=document.getElementById('pbPct'+key),b=document.getElementById('pbBar'+key),sub=document.getElementById('pbSub'+key);if(p)p.textContent=v.pct+'%';if(b)b.style.width=v.pct+'%';if(sub)sub.textContent=v.count+' dari '+(s.total||0)+' siswa';});}).getStatistikAbsensiPembiasaan(todayLocalInput_());
  }

  // ==========================================
  // ABSENSI PELAJARAN & REKAPITULASI
  // ==========================================
  // Kelas visual status Absensi Pelajaran.
  function getAbsensiPillClass(status) {
    var s = String(status || 'Alpha').trim().toLowerCase();
    if (s === 'alpha') return 'att-pill-alpha';
    if (s === 'izin') return 'att-pill-izin';
    if (s === 'sakit') return 'att-pill-sakit';
    if (s === 'bolos') return 'att-pill-bolos';
    if (s === 'hadir') return 'att-pill-hadir';
    if (s === 'terlambat') return 'att-pill-terlambat';
    return 'att-pill-alpha';
  }

  var absensiRenderToken = 0;
  function loadAbsensiSiswa() {
    var k = document.getElementById('absensiSelectKelas').value;
    var t = document.getElementById('absensiSelectTanggal').value;
    var tbody = document.getElementById('tblAbsensi');
    var token = ++absensiRenderToken;
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted"><span class="spinner-border spinner-border-sm me-2"></span>Memuat data siswa... Mohon tunggu.</td></tr>';

    google.script.run.withSuccessHandler(function(list) {
      if(token !== absensiRenderToken) return; // Abaikan respons filter sebelumnya.
      if (!list || list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Tidak ada data siswa untuk filter kelas ini.</td></tr>';
        return;
      }
      list=(list||[]).slice().sort(function(a,b){var c=String(a.kelas||'').localeCompare(String(b.kelas||''),'id',{numeric:true,sensitivity:'base'});return c||String(a.nama||'').localeCompare(String(b.nama||''),'id',{sensitivity:'base'});});
      // Render bertahap agar browser tidak membeku saat Semua Kelas berisi banyak siswa.
      tbody.innerHTML = '';
      var index=0, chunkSize=60;
      function renderChunk(){
        if(token !== absensiRenderToken) return;
        var end=Math.min(index+chunkSize,list.length), html='';
        for(;index<end;index++){
          var s=list[index];
          html += '<tr data-nisn="' + escapeHtml(s.nisn) + '" data-nama="' + escapeHtml(s.nama) + '" data-kelas="' + escapeHtml(s.kelas||'') + '">';
          // Urutan kolom harus sama dengan header: Kelas, NISN, Nama Siswa.
          html += '  <td>' + escapeHtml(s.kelas || '') + '</td><td>' + escapeHtml(s.nisn) + '</td><td>' + escapeHtml(s.nama) + '</td>';
          ['jam1','jam2','jam3','jam4'].forEach(function(jam){
            var status=String(s[jam]||'Alpha'), isChecked=['Hadir','Izin','Sakit','Terlambat'].indexOf(status)>=0;
            html += '  <td class="text-center"><label class="att-pill-wrap" title="Klik untuk mengubah Hadir/Bolos"><input type="checkbox" title="'+escapeHtml(status)+'" data-status="'+escapeHtml(status)+'" onchange="onAbsensiJamChange(this)" class="form-check-input att-cb '+jam+'" '+(isChecked?'checked':'')+'><span class="status-label att-pill '+getAbsensiPillClass(status)+'">'+escapeHtml(status)+'</span></label></td>';
          });
          html += '</tr>';
        }
        tbody.insertAdjacentHTML('beforeend',html);
        if(index<list.length) window.requestAnimationFrame(renderChunk);
      }
      renderChunk();
    }).withFailureHandler(function(e){
      if(token !== absensiRenderToken) return;
      tbody.innerHTML='<tr><td colspan="7" class="text-center text-danger">Gagal memuat absensi: '+escapeHtml(e&&e.message?e.message:e)+'</td></tr>';
      appNotify('Gagal memuat data Absensi Pelajaran. '+(e&&e.message?e.message:e));
    }).getSiswaByKelas(k, t);
  }

  function onAbsensiJamChange(input) {
    var status = input.checked ? 'Hadir' : 'Bolos';
    input.dataset.status = status;
    input.title = status;
    var label = input.parentElement.querySelector('.status-label');
    if (label) {
      label.textContent = status;
      label.className = 'status-label att-pill ' + getAbsensiPillClass(status);
      label.title = 'Perubahan menunggu disimpan…';
    }

    var row = input.closest('tr[data-nisn]');
    if (!row) return;
    var tanggal = document.getElementById('absensiSelectTanggal').value;
    var kelas = row.getAttribute('data-kelas') || document.getElementById('absensiSelectKelas').value;
    var item = {
      tanggal: tanggal,
      kelas: kelas,
      nisn: row.getAttribute('data-nisn'),
      nama: row.getAttribute('data-nama')
    };
    ['jam1', 'jam2', 'jam3', 'jam4'].forEach(function(jam) {
      var cb = row.querySelector('.' + jam);
      item[jam] = cb ? (cb.dataset.status || (cb.checked ? 'Hadir' : 'Alpha')) : 'Alpha';
    });

    var key = [tanggal, kelas, item.nisn].join('|');
    var queue = absensiSaveQueues[key] || (absensiSaveQueues[key] = {
      timer: null, inFlight: false, latest: null, version: 0, savedVersion: 0
    });
    queue.latest = item;
    queue.version++;
    queue.row = row;
    if (queue.timer) clearTimeout(queue.timer);
    if (label) {
      label.title = 'Perubahan menunggu disimpan…';
    }
    // Debounce singkat: gabungkan klik cepat, lalu simpan snapshot terbaru.
    queue.timer = setTimeout(function() {
      queue.timer = null;
      kirimAbsensiTerbaru_(key);
    }, 180);
  }

  function kirimAbsensiTerbaru_(key) {
    var queue = absensiSaveQueues[key];
    if (!queue || queue.inFlight || !queue.latest || queue.savedVersion === queue.version) return;
    queue.inFlight = true;
    var versionKirim = queue.version;
    var snapshot = JSON.parse(JSON.stringify(queue.latest));

    google.script.run
      .withSuccessHandler(function(res) {
        queue.inFlight = false;
        if (res && res.__masdaRpcError) {
          appNotify('Gagal menyimpan absensi ' + snapshot.nisn + ': ' + (res.message || 'Backend menolak penyimpanan.'), 'error');
          return;
        }
        queue.savedVersion = versionKirim;
        if (queue.row && queue.row.isConnected) {
          var labels = queue.row.querySelectorAll('.status-label');
          labels.forEach(function(el) { el.title = 'Tersimpan'; });
        }
        if (queue.savedVersion < queue.version) {
          // Ada perubahan lebih baru saat request berjalan; simpan versi terbaru setelah ini selesai.
          kirimAbsensiTerbaru_(key);
        } else {
          appNotify('Absensi ' + snapshot.nisn + ' tersimpan.','success');
          refreshDashboard();
        }
      })
      .withFailureHandler(function(e) {
        queue.inFlight = false;
        appNotify('Gagal menyimpan absensi ' + snapshot.nisn + ': ' +
          (e && e.message ? e.message : e), 'error');
        // Jangan menghapus snapshot terbaru. Klik berikutnya atau tombol Simpan dapat mengirim ulang.
      })
      .simpanAbsensi([snapshot], snapshot.tanggal);
  }

  function simpanAbsensiLengkap() {
    var k=document.getElementById('absensiSelectKelas').value,t=document.getElementById('absensiSelectTanggal').value;
    var rows=document.querySelectorAll('#tblAbsensi tr[data-nisn]'),list=[];
    rows.forEach(function(r){
      var item={tanggal:t,kelas:(r.getAttribute('data-kelas')||k),nisn:r.getAttribute('data-nisn'),nama:r.getAttribute('data-nama')};
      ['jam1','jam2','jam3','jam4'].forEach(function(j){var cb=r.querySelector('.'+j);item[j]=cb ? (cb.dataset.status || (cb.checked?'Hadir':'Alpha')) : 'Alpha';});
      list.push(item);
    });
    google.script.run.withSuccessHandler(function(res){appNotify(res,'success');refreshDashboard();})
      .withFailureHandler(function(e){appNotify('Gagal menyimpan absensi: '+(e&&e.message?e.message:e),'error');}).simpanAbsensi(list,t);
  }

  function openModalRekapHarian() {
    var input = document.getElementById('rekapHarianTanggal');
    if (input && !input.value) { var now = new Date(); input.value = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0'); }
    var tbody = document.getElementById('tblRekapHarian');
    if (tbody) tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Memuat rekap...</td></tr>';
    showModalSafe('modalRekapHarian');
    fetchRekapHarian();
  }

  function fetchRekapHarian() {
    var t = document.getElementById('rekapHarianTanggal').value;
    var k = document.getElementById('rekapHarianKelas').value;
    var tbody = document.getElementById('tblRekapHarian');
    if (tbody) tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Memuat rekap...</td></tr>';
    google.script.run.withSuccessHandler(function(res) {
      res = res || {};
      document.getElementById('rkHarianTotalJam').innerText = res.totalJam || 0;
      document.getElementById('rkHarianTotalHadir').innerText = (res.totalHadir || 0) + ' (' + (res.pctHadir || 0) + '%)';
      document.getElementById('rkHarianTotalBolos').innerText = (res.totalBolos || 0) + ' (' + (res.pctBolos || 0) + '%)';
      if (!res.detail || !res.detail.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Tidak ada data absensi untuk filter ini</td></tr>';
        return;
      }
      tbody.innerHTML = res.detail.map(function(d) {
        return '<tr><td>' + escapeHtml(d.kelas || '') + '</td><td>' + escapeHtml(d.nisn || '') + '</td><td>' + escapeHtml(d.nama || '') + '</td><td>' + escapeHtml(d.jam1 || '-') + '</td><td>' + escapeHtml(d.jam2 || '-') + '</td><td>' + escapeHtml(d.jam3 || '-') + '</td><td>' + escapeHtml(d.jam4 || '-') + '</td></tr>';
      }).join('');
    }).withFailureHandler(function(err) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger">Gagal memuat rekap: ' + escapeHtml(err && err.message ? err.message : err) + '</td></tr>';
    }).getRekapAbsensiHarian(t, k);
  }

  function openModalRekapBulanan() {
    var input = document.getElementById('rekapBulananMonth');
    if (input && !input.value) { var now = new Date(); input.value = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0'); }
    var tbody = document.getElementById('tblRekapBulananSummary');
    if (tbody) tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Memuat rekap...</td></tr>';
    showModalSafe('modalRekapBulanan');
    fetchRekapBulanan();
  }

  function fetchRekapBulanan() {
    var m = document.getElementById('rekapBulananMonth').value;
    var k = document.getElementById('rekapBulananKelas').value;
    var tbody = document.getElementById('tblRekapBulananSummary');
    if (tbody) tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Memuat rekap...</td></tr>';
    google.script.run.withSuccessHandler(function(res) {
      res = res || {};
      document.getElementById('rkBulananTotalJam').innerText = res.totalJam || 0;
      document.getElementById('rkBulananPctHadir').innerText = (res.pctHadir || 0) + '% (' + (res.totalHadir || 0) + ')';
      document.getElementById('rkBulananPctBolos').innerText = (res.pctBolos || 0) + '% (' + (res.totalBolos || 0) + ')';
      if (!res.siswaBolosSummary || !res.siswaBolosSummary.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Tidak ada catatan siswa bolos pada bulan ini</td></tr>';
        return;
      }
      tbody.innerHTML = res.siswaBolosSummary.map(function(s) {
        return '<tr><td>' + escapeHtml(s.kelas || '') + '</td><td>' + escapeHtml(s.nisn || '') + '</td><td>' + escapeHtml(s.nama || '') + '</td><td class="text-danger fw-bold">' + escapeHtml(s.bolos || 0) + ' Jam</td></tr>';
      }).join('');
    }).withFailureHandler(function(err) {
      tbody.innerHTML = '<tr><td colspan="4" class="text-center text-danger">Gagal memuat rekap: ' + escapeHtml(err && err.message ? err.message : err) + '</td></tr>';
    }).getRekapAbsensiBulanan(m, k);
  }

  // ==========================================
  // KESISWAAN V2
  // ==========================================
  var kesPortalCache = null;

  // ================= BENDAHARA =================
  var bendaharaRowsCache=[];
  var bendaharaJenisCache=[];
  function rupiahBendahara(v){return 'Rp '+(Number(v)||0).toLocaleString('id-ID');}
  function isiSelectJenisBendahara(){
    var filter=document.getElementById('bendaharaFilterJenis'),form=document.getElementById('bendJenisBaru');
    var oldFilter=filter?filter.value:'',oldForm=form?form.value:'';
    if(filter)filter.innerHTML='<option value="">Semua</option>'+bendaharaJenisCache.map(function(x){return '<option value="'+escapeHtml(x)+'">'+escapeHtml(x)+'</option>';}).join('');
    if(form)form.innerHTML='<option value="">-- Pilih Jenis Pembayaran --</option>'+bendaharaJenisCache.map(function(x){return '<option value="'+escapeHtml(x)+'">'+escapeHtml(x)+'</option>';}).join('');
    if(filter&&oldFilter)filter.value=oldFilter;if(form&&oldForm)form.value=oldForm;
  }
  function muatJenisPembayaranBendahara(callback){
    google.script.run.withSuccessHandler(function(list){bendaharaJenisCache=Array.isArray(list)?list:[];isiSelectJenisBendahara();if(typeof callback==='function')callback();})
      .withFailureHandler(function(e){appNotify('Gagal memuat jenis pembayaran: '+(e.message||e),'error');if(typeof callback==='function')callback();})
      .getJenisPembayaranBendahara();
  }
  function initBendahara(){
    google.script.run.withSuccessHandler(function(master){var rows=(master&&master.kelas)||[],opts='<option value="">Semua Kelas</option>';rows.forEach(function(r){var nm=String(r[1]||r[0]||'').trim();if(nm)opts+='<option value="'+escapeHtml(nm)+'">'+escapeHtml(nm)+'</option>';});['bendaharaFilterKelas','bendKelasBaru'].forEach(function(id){var el=document.getElementById(id);if(el){var keep=el.value;el.innerHTML=opts;el.value=keep;}});muatJenisPembayaranBendahara(loadBendahara);}).withFailureHandler(function(e){appNotify('Gagal memuat kelas: '+(e.message||e),'error');}).getMasterData();
  }
  var bendaharaDetailNisnAktif='';
  function bendaharaGroupRows(rows){
    var map={};(rows||[]).forEach(function(x){var key=String(x.nisn||'');if(!map[key])map[key]={nisn:x.nisn,nama:x.nama,kelas:x.kelas,rows:[]};map[key].rows.push(x);});
    return Object.keys(map).map(function(k){var g=map[k];g.rows.sort(function(a,b){return String(a.jenis).localeCompare(String(b.jenis),'id');});g.total=g.rows.reduce(function(a,x){return a+(Number(x.nominal)||0);},0);g.dibayar=g.rows.reduce(function(a,x){return a+(Number(x.dibayar)||0);},0);g.sisa=Math.max(0,g.total-g.dibayar);g.status=g.total>0&&g.sisa<=0?'Lunas':'Belum Lunas';return g;}).sort(function(a,b){return String(a.nama).localeCompare(String(b.nama),'id');});
  }
  function bendaharaChip(text,cls){return '<span class="bend-value-chip '+cls+'">'+text+'</span>';}
  function renderBendaharaSemua(body,groups){
    var types=(bendaharaJenisCache||[]).slice();
    (bendaharaRowsCache||[]).forEach(function(r){if(r.jenis&&types.indexOf(r.jenis)<0)types.push(r.jenis);});
    types.sort(function(a,b){return String(a).localeCompare(String(b),'id');});
    body.innerHTML=groups.map(function(g){
      var feePills=types.map(function(j){var matches=g.rows.filter(function(r){return String(r.jenis)===String(j);});if(!matches.length)return '<span class="bend-fee-pill bend-fee-none"><i class="bi bi-dash-circle"></i>'+escapeHtml(j)+' · Belum ditagihkan</span>';return matches.map(function(x){var lunas=Number(x.dibayar)>=Number(x.nominal),tahun=x.tahunAjaran?' · '+escapeHtml(x.tahunAjaran):'';return '<span class="bend-fee-pill '+(lunas?'bend-fee-paid':'bend-fee-unpaid')+'"><i class="bi '+(lunas?'bi-check-circle-fill':'bi-x-circle-fill')+'"></i>'+escapeHtml(j)+tahun+'</span>';}).join('');}).join('');
      return '<tr class="'+(g.status==='Lunas'?'bend-row-lunas':'bend-row-belum')+'"><td>'+escapeHtml(g.nisn)+'</td><td class="fw-semibold">'+escapeHtml(g.nama)+'</td><td>'+escapeHtml(g.kelas)+'</td><td><div class="bend-fee-list">'+(feePills||'<span class="text-muted small">Belum ada jenis pembayaran.</span>')+'</div></td><td>'+bendaharaChip(rupiahBendahara(g.total),'bend-chip-bill')+'</td><td>'+bendaharaChip(rupiahBendahara(g.dibayar),'bend-chip-paid')+'</td><td>'+bendaharaChip(rupiahBendahara(g.sisa),g.sisa>0?'bend-chip-balance':'bend-chip-zero')+'</td><td><span class="badge '+(g.status==='Lunas'?'text-bg-success':'text-bg-danger')+'">'+g.status+'</span></td><td class="no-print"><button class="btn btn-success btn-sm" data-nisn="'+escapeHtml(g.nisn)+'" onclick="bukaDetailBendahara(this)"><i class="bi bi-eye"></i> Detail</button> <button class="btn btn-outline-primary btn-sm" data-nisn="'+escapeHtml(g.nisn)+'" onclick="cetakKwitansiAdmin(this)"><i class="bi bi-printer"></i> Kwitansi</button></td></tr>';
    }).join('');
  }
  function renderBendaharaSatuJenis(body,rows){
    body.innerHTML=rows.map(function(x){var sisa=Math.max(0,x.nominal-x.dibayar);return '<tr><td>'+escapeHtml(x.nisn)+'</td><td>'+escapeHtml(x.nama)+'</td><td>'+escapeHtml(x.kelas)+'</td><td>'+bendaharaChip(escapeHtml(x.jenis),'bend-chip-type')+'</td><td>'+bendaharaChip(rupiahBendahara(x.nominal),'bend-chip-bill')+'</td><td>'+bendaharaChip(rupiahBendahara(x.dibayar),'bend-chip-paid')+'</td><td>'+bendaharaChip(rupiahBendahara(sisa),sisa>0?'bend-chip-balance':'bend-chip-zero')+'</td><td><span class="badge '+(x.status==='Lunas'?'text-bg-success':'text-bg-danger')+'">'+escapeHtml(x.status)+'</span></td><td class="no-print">'+(sisa>0?'<button class="btn btn-success btn-sm" data-id="'+escapeHtml(x.id)+'" data-sisa="'+sisa+'" onclick="catatBayarBendahara(this)"><i class="bi bi-cash"></i> Bayar</button>':'<span class="text-success small">Selesai</span>')+' <button class="btn btn-outline-primary btn-sm" data-nisn="'+escapeHtml(x.nisn)+'" onclick="cetakKwitansiAdmin(this)"><i class="bi bi-printer"></i></button></td></tr>';}).join('');
  }
  function loadBendaharaSiswa(){
    var box=document.getElementById('bendSiswaCards');if(!box)return;box.innerHTML='<div class="col-12 text-center text-muted py-4">Memuat data pembayaran...</div>';
    google.script.run.withSuccessHandler(function(r){
      r=r||{};var siswa=r.siswa||{},rows=r.tagihan||[],hist=r.kwitansi||[];
      document.getElementById('bendSiswaNama').textContent=siswa.nama||'Pembayaran Saya';document.getElementById('bendSiswaIdentitas').textContent='NISN '+(siswa.nisn||'')+' · Kelas '+(siswa.kelas||'');
      var total=0,paid=0;rows.forEach(function(x){total+=Number(x.nominal)||0;paid+=Number(x.dibayar)||0;});
      document.getElementById('bendSiswaTotal').textContent=rupiahBendahara(total);document.getElementById('bendSiswaDibayar').textContent=rupiahBendahara(paid);document.getElementById('bendSiswaSisa').textContent=rupiahBendahara(Math.max(0,total-paid));
      if(!rows.length){box.innerHTML='<div class="col-12"><div class="alert alert-info mb-0">Belum ada tagihan pembayaran yang tercatat untuk akun Anda.</div></div>';}
      else box.innerHTML=rows.map(function(x){var sisa=Math.max(0,Number(x.nominal)-Number(x.dibayar)),done=sisa<=0;return '<div class="col-12 col-md-6"><div class="card h-100 border-0 shadow-sm" style="border-radius:16px;border-left:5px solid '+(done?'#16a36a':'#e4a11b')+'!important"><div class="card-body"><div class="d-flex justify-content-between align-items-start gap-2"><div><div class="fw-bold text-dark">'+escapeHtml(x.jenis)+'</div><div class="small text-muted">Tahun ajaran '+escapeHtml(x.tahunAjaran||'-')+'</div></div><span class="badge '+(done?'text-bg-success':'text-bg-warning')+'">'+(done?'Lunas':'Belum Lunas')+'</span></div><div class="row g-2 mt-2"><div class="col-4"><small class="text-muted">Tagihan</small><div class="fw-semibold">'+rupiahBendahara(x.nominal)+'</div></div><div class="col-4"><small class="text-muted">Dibayar</small><div class="fw-semibold text-success">'+rupiahBendahara(x.dibayar)+'</div></div><div class="col-4"><small class="text-muted">Sisa</small><div class="fw-semibold '+(sisa?'text-danger':'text-success')+'">'+rupiahBendahara(sisa)+'</div></div></div></div></div></div>';}).join('');

    }).withFailureHandler(function(e){box.innerHTML='<div class="col-12"><div class="alert alert-danger">'+escapeHtml(e.message||e)+'</div></div>';}).getBendaharaSaya(masdaGetSessionToken_());
  }
  function buatHtmlKwitansiBendahara_(r){
    var esc=function(v){return escapeHtml(String(v==null?'':v));};
    var rows=(r.tagihan||[]).map(function(x){return '<tr><td>'+esc(x.jenis)+'</td><td>'+esc(x.tahunAjaran||'-')+'</td><td class="num">'+rupiahBendahara(x.tagihan)+'</td><td class="num">'+rupiahBendahara(x.dibayar)+'</td><td class="num">'+rupiahBendahara(x.sisa)+'</td><td>'+esc(x.status)+'</td></tr>';}).join('');
    var hist=(r.riwayat||[]).map(function(x){return '<tr><td>'+esc(x.tanggal)+'</td><td>'+esc(x.jenis)+'</td><td>'+esc(x.keterangan||'-')+'</td><td class="num">'+rupiahBendahara(x.nominal)+'</td></tr>';}).join('');
    return '<!doctype html><html><head><meta charset="utf-8"><title>Kwitansi '+esc(r.nomor)+'</title><style>body{font:13px Arial,sans-serif;color:#17233b;padding:24px}.paper{max-width:850px;margin:auto;border:2px solid #1d4ed8;border-radius:12px;padding:24px}.head{text-align:center;border-bottom:2px solid #dbe5f5;padding-bottom:12px;margin-bottom:14px}.head h2{margin:0;color:#17336c}.muted{color:#64748b}.meta{display:grid;grid-template-columns:1fr 1fr;gap:7px 20px;margin:14px 0}.summary{display:flex;gap:10px;margin:16px 0}.sum{flex:1;border:1px solid #dbe5f5;border-radius:8px;padding:10px}.sum b{display:block;font-size:16px;margin-top:4px}table{width:100%;border-collapse:collapse;margin:12px 0;font-size:12px}th,td{border:1px solid #dbe3ef;padding:7px;text-align:left}th{background:#eaf1ff}.num{text-align:right;white-space:nowrap}.status{font-weight:bold;color:'+(r.status==='LUNAS'?'#087443':'#b45309')+'}.sign{display:flex;justify-content:space-between;margin-top:42px;text-align:center}.sign div{width:42%}@media print{body{padding:0}.paper{border:1px solid #333;border-radius:0}}</style></head><body><div class="paper"><div class="head"><h2>'+esc(r.namaMadrasah||'MAS Darul Amin')+'</h2><b>KWITANSI / REKAP PEMBAYARAN SISWA</b><div class="muted">Satu dokumen untuk seluruh jenis pembayaran siswa</div></div><div class="meta"><div><b>Nomor Kwitansi:</b> '+esc(r.nomor)+'</div><div><b>Tanggal Cetak:</b> '+esc(r.tanggalCetak)+'</div><div><b>Nama:</b> '+esc(r.nama)+'</div><div><b>NISN / Kelas:</b> '+esc(r.nisn)+' / '+esc(r.kelas)+'</div></div><div class="summary"><div class="sum">Total Tagihan<b>'+rupiahBendahara(r.totalTagihan)+'</b></div><div class="sum">Total Dibayar<b>'+rupiahBendahara(r.totalDibayar)+'</b></div><div class="sum">Sisa<b>'+rupiahBendahara(r.sisa)+'</b></div></div><div class="status">STATUS KESELURUHAN: '+esc(r.status)+'</div><h3>Rincian Jenis Pembayaran</h3><table><thead><tr><th>Jenis Pembayaran</th><th>Tahun Ajaran</th><th>Tagihan</th><th>Dibayar</th><th>Sisa</th><th>Status</th></tr></thead><tbody>'+(rows||'<tr><td colspan="6">Belum ada tagihan yang ditetapkan.</td></tr>')+'</tbody></table><h3>Riwayat Pembayaran Diterima</h3><table><thead><tr><th>Tanggal</th><th>Jenis Pembayaran</th><th>Keterangan</th><th>Nominal</th></tr></thead><tbody>'+(hist||'<tr><td colspan="4">Belum ada pembayaran yang diterima.</td></tr>')+'</tbody></table><p class="muted">Dokumen ini merangkum seluruh tagihan dan pembayaran siswa. Status BELUM LUNAS tetap dapat dicetak sebagai bukti rincian kewajiban pembayaran, bukan bukti penerimaan uang yang belum dibayarkan.</p><div class="sign"><div>Siswa / Wali<br><br><br>(........................)</div><div>Bendahara<br><br><br>(........................)</div></div></div><script>window.onload=function(){window.print();};<\/script></body></html>';
  }
  function cetakKwitansiSiswa(){
    var w=window.open('','_blank');if(!w){appNotify('Izinkan pop-up browser untuk mencetak kwitansi.','warning');return;}w.document.write('<p style="font:14px Arial;padding:24px">Menyiapkan kwitansi...</p>');
    google.script.run.withSuccessHandler(function(r){w.document.open();w.document.write(buatHtmlKwitansiBendahara_(r));w.document.close();}).withFailureHandler(function(e){w.close();appNotify('Gagal membuat kwitansi: '+(e.message||e),'error');}).getKwitansiPembayaranSiswa(masdaGetSessionToken_());
  }
  function cetakKwitansiAdmin(el){
    var nisn=el&&el.dataset?el.dataset.nisn:'';if(!nisn)return;var w=window.open('','_blank');if(!w){appNotify('Izinkan pop-up browser untuk mencetak kwitansi.','warning');return;}w.document.write('<p style="font:14px Arial;padding:24px">Menyiapkan kwitansi...</p>');
    google.script.run.withSuccessHandler(function(r){w.document.open();w.document.write(buatHtmlKwitansiBendahara_(r));w.document.close();}).withFailureHandler(function(e){w.close();appNotify('Gagal membuat kwitansi: '+(e.message||e),'error');}).getKwitansiBendaharaAdmin(nisn);
  }

  function loadBendahara(){
    var kelas=(document.getElementById('bendaharaFilterKelas')||{}).value||'',jenis=(document.getElementById('bendaharaFilterJenis')||{}).value||'';
    var body=document.getElementById('tblBendahara');if(!body)return;var head=document.getElementById('theadBendahara');if(head)head.innerHTML=!jenis?'<th>NISN</th><th>Nama Siswa</th><th>Kelas</th><th>Jenis Pembayaran &amp; Status</th><th>Total Tagihan</th><th>Total Dibayar</th><th>Sisa</th><th>Status</th><th class="no-print">Aksi</th>':'<th>NISN</th><th>Nama Siswa</th><th>Kelas</th><th>Jenis Pembayaran</th><th>Tagihan</th><th>Dibayar</th><th>Sisa</th><th>Status</th><th class="no-print">Aksi</th>';body.innerHTML='<tr><td colspan="9" class="text-center">Memuat pembayaran...</td></tr>';
    google.script.run.withSuccessHandler(function(rows){bendaharaRowsCache=rows||[];var total=0,paid=0; bendaharaRowsCache.forEach(function(x){total+=Number(x.nominal)||0;paid+=Number(x.dibayar)||0;});var groups=bendaharaGroupRows(bendaharaRowsCache);document.getElementById('bendTotalTagihan').textContent=rupiahBendahara(total);document.getElementById('bendSudahDibayar').textContent=rupiahBendahara(paid);document.getElementById('bendBelumDibayar').textContent=rupiahBendahara(total-paid);document.getElementById('bendJumlahSiswa').textContent=groups.length+' Siswa';
      if(!bendaharaRowsCache.length){body.innerHTML='<tr><td colspan="9" class="text-center text-muted">Belum ada tagihan untuk filter ini. Gunakan Tambah Tagihan untuk memulai.</td></tr>';return;}
      if(!jenis)renderBendaharaSemua(body,groups);else renderBendaharaSatuJenis(body,bendaharaRowsCache);
      if(bendaharaDetailNisnAktif)renderDetailBendaharaIsi(bendaharaDetailNisnAktif);
    }).withFailureHandler(function(e){body.innerHTML='<tr><td colspan="9" class="text-danger text-center">'+escapeHtml(e.message||e)+'</td></tr>';}).getBendaharaData(kelas,jenis);
  }
  function bukaDetailBendahara(el){var nisn=el&&el.dataset?el.dataset.nisn:el;bendaharaDetailNisnAktif=String(nisn||'');renderDetailBendaharaIsi(bendaharaDetailNisnAktif);bootstrap.Modal.getOrCreateInstance(document.getElementById('modalDetailBendahara')).show();}
  function renderDetailBendaharaIsi(nisn){var g=bendaharaGroupRows(bendaharaRowsCache).filter(function(x){return String(x.nisn)===String(nisn);})[0];var title=document.getElementById('bendDetailIdentitas'),target=document.getElementById('bendDetailIsi');if(!target)return;if(!g){target.innerHTML='<div class="text-muted">Data pembayaran siswa tidak ditemukan.</div>';return;}if(title)title.textContent=g.nama+' · NISN '+g.nisn+' · Kelas '+g.kelas;
    target.innerHTML='<div class="row g-2 mb-3"><div class="col-md-4"><div class="bend-value-chip bend-chip-bill w-100">Total Tagihan: '+rupiahBendahara(g.total)+'</div></div><div class="col-md-4"><div class="bend-value-chip bend-chip-paid w-100">Dibayar: '+rupiahBendahara(g.dibayar)+'</div></div><div class="col-md-4"><div class="bend-value-chip bend-chip-balance w-100">Sisa: '+rupiahBendahara(g.sisa)+'</div></div></div>'+(g.rows||[]).map(function(x){var sisa=Math.max(0,x.nominal-x.dibayar);return '<div class="bend-detail-line d-flex flex-wrap justify-content-between align-items-center gap-2"><div class="flex-grow-1"><div class="fw-bold">'+escapeHtml(x.jenis)+'</div><div class="small text-muted">'+(x.tahunAjaran?'Tahun '+escapeHtml(x.tahunAjaran)+' · ':'')+'Tagihan '+rupiahBendahara(x.nominal)+' · Dibayar '+rupiahBendahara(x.dibayar)+' · Sisa '+rupiahBendahara(sisa)+'</div><span class="badge mt-1 '+(sisa<=0?'text-bg-success':'text-bg-danger')+'">'+(sisa<=0?'Lunas':'Belum Lunas')+'</span></div><div>'+(sisa>0?'<button class="btn btn-success btn-sm" data-id="'+escapeHtml(x.id)+'" data-sisa="'+sisa+'" onclick="catatBayarBendahara(this)"><i class="bi bi-cash"></i> Bayar</button>':'<span class="text-success small fw-bold"><i class="bi bi-check-circle-fill"></i> Selesai</span>')+'</div></div>';}).join('');
  }
  function bukaFormTagihanBendahara(){var y=document.getElementById('bendTahunAjaran');if(y&&!y.value){var n=new Date().getFullYear();y.value=n+'/'+(n+1);}bootstrap.Modal.getOrCreateInstance(document.getElementById('modalTagihanBendahara')).show();}
  function simpanTagihanBendaharaUI(){var data={jenis:document.getElementById('bendJenisBaru').value,kelas:document.getElementById('bendKelasBaru').value,nominal:Number(document.getElementById('bendNominalBaru').value||0),tahunAjaran:document.getElementById('bendTahunAjaran').value,keterangan:document.getElementById('bendKeteranganBaru').value};if(!data.jenis){appNotify('Pilih jenis pembayaran terlebih dahulu.','error');return;}if(!(data.nominal>0)){appNotify('Masukkan nominal tagihan yang benar.','error');return;}google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Tagihan dibuat.');bootstrap.Modal.getOrCreateInstance(document.getElementById('modalTagihanBendahara')).hide();loadBendahara();}).withFailureHandler(function(e){appNotify('Gagal membuat tagihan: '+(e.message||e),'error');}).simpanTagihanBendahara(data);}
  function bukaFormJenisPembayaranBendahara(){var el=document.getElementById('bendNamaJenisBaru');if(el)el.value='';bootstrap.Modal.getOrCreateInstance(document.getElementById('modalJenisPembayaranBendahara')).show();muatDaftarKelolaJenisPembayaranBendahara();}
  function simpanJenisPembayaranBendaharaUI(){var nama=String((document.getElementById('bendNamaJenisBaru')||{}).value||'').trim();if(!nama){appNotify('Nama jenis pembayaran wajib diisi.','error');return;}google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Jenis pembayaran berhasil ditambahkan.');bootstrap.Modal.getOrCreateInstance(document.getElementById('modalJenisPembayaranBendahara')).hide();muatJenisPembayaranBendahara(function(){var form=document.getElementById('bendJenisBaru');if(form)form.value=r.nama||nama;var filter=document.getElementById('bendaharaFilterJenis');if(filter)filter.value='';loadBendahara();});}).withFailureHandler(function(e){appNotify('Gagal menyimpan jenis pembayaran: '+(e.message||e),'error');}).simpanJenisPembayaranBendahara(nama);}
  function bukaKelolaJenisPembayaranBendahara(){
    var modal=bootstrap.Modal.getOrCreateInstance(document.getElementById('modalJenisPembayaranBendahara'));
    modal.show();muatDaftarKelolaJenisPembayaranBendahara();
  }
  function muatDaftarKelolaJenisPembayaranBendahara(){
    var box=document.getElementById('bendKelolaJenisList');if(!box)return;box.innerHTML='<div class="text-muted">Memuat daftar jenis pembayaran...</div>';
    google.script.run.withSuccessHandler(function(list){
      list=list||[];var aktif=list.filter(function(x){return x.aktif;});
      if(!aktif.length){box.innerHTML='<div class="text-muted">Tidak ada jenis pembayaran aktif.</div>';return;}
      box.innerHTML=aktif.map(function(x){return '<div class="d-flex align-items-center justify-content-between gap-2 border rounded-3 p-2 mb-2 bg-light"><div class="flex-grow-1"><div class="fw-semibold">'+escapeHtml(x.nama)+'</div><div class="text-muted" style="font-size:11px">'+(Number(x.jumlahTagihan)||0)+' tagihan tersimpan</div></div><button type="button" class="btn btn-outline-danger btn-sm" data-id="'+escapeHtml(x.id)+'" data-nama="'+escapeHtml(x.nama)+'" onclick="konfirmasiHapusJenisPembayaranBendahara(this)"><i class="bi bi-trash3"></i> Hapus</button></div>';}).join('');
    }).withFailureHandler(function(e){box.innerHTML='<div class="text-danger">Gagal memuat daftar: '+escapeHtml(e.message||e)+'</div>';}).getDaftarKelolaJenisPembayaranBendahara();
  }
  function konfirmasiHapusJenisPembayaranBendahara(el){
    var id=el&&el.dataset?el.dataset.id:'',nama=el&&el.dataset?el.dataset.nama:'';if(!id)return;
    var ok=confirm('Hapus jenis pembayaran "'+nama+'" dari pilihan aktif?\n\nTagihan dan riwayat pembayaran yang sudah ada TIDAK akan dihapus. Jenis ini tidak dapat dipilih untuk tagihan baru.');if(!ok)return;
    el.disabled=true;google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Jenis pembayaran berhasil dihapus.');muatDaftarKelolaJenisPembayaranBendahara();muatJenisPembayaranBendahara(function(){var f=document.getElementById('bendaharaFilterJenis');if(f&&f.value===nama)f.value='';loadBendahara();});}).withFailureHandler(function(e){el.disabled=false;appNotify('Gagal menghapus jenis pembayaran: '+(e.message||e),'error');}).hapusJenisPembayaranBendahara(id);
  }
  function catatBayarBendahara(id,sisa){if(id&&id.dataset){sisa=Number(id.dataset.sisa||0);id=id.dataset.id;}var raw=prompt('Masukkan nominal pembayaran (maksimal '+rupiahBendahara(sisa)+'):',String(sisa));if(raw===null)return;var n=Number(String(raw).replace(/[^0-9]/g,''));if(!(n>0)){appNotify('Nominal pembayaran tidak valid.','error');return;}var ket=prompt('Keterangan pembayaran (opsional):','');google.script.run.withSuccessHandler(function(r){appNotify(r);loadBendahara();}).withFailureHandler(function(e){appNotify('Gagal mencatat pembayaran: '+(e.message||e),'error');}).catatPembayaranBendahara(id,n,ket||'');}
  function exportBendaharaPdf(){var jenis=(document.getElementById('bendaharaFilterJenis')||{}).value||'';if(!jenis){var rows=bendaharaGroupRows(bendaharaRowsCache).map(function(g){var jenisRiwayat=(bendaharaJenisCache||[]).slice();(bendaharaRowsCache||[]).forEach(function(x){if(x.jenis&&jenisRiwayat.indexOf(x.jenis)<0)jenisRiwayat.push(x.jenis);});var status=jenisRiwayat.map(function(j){var x=g.rows.filter(function(r){return r.jenis===j;})[0];return j+': '+(x?(Number(x.dibayar)>=Number(x.nominal)?'Lunas':'Belum Lunas'):'Belum ditagihkan');}).join(' | ');return [g.nisn,g.nama,g.kelas,status,rupiahBendahara(g.total),rupiahBendahara(g.dibayar),rupiahBendahara(g.sisa),g.status];});generatePdfTable('Rekap Semua Jenis Pembayaran Siswa',['NISN','Nama Siswa','Kelas','Jenis Pembayaran & Status','Total Tagihan','Total Dibayar','Sisa','Status'],rows);return;}var rows=bendaharaRowsCache.map(function(x){return [x.nisn,x.nama,x.kelas,x.jenis,rupiahBendahara(x.nominal),rupiahBendahara(x.dibayar),rupiahBendahara(x.nominal-x.dibayar),x.status];});generatePdfTable('Laporan Pembayaran Siswa',['NISN','Nama Siswa','Kelas','Jenis Pembayaran','Tagihan','Dibayar','Sisa','Status'],rows);}


  function loadKesiswaanData() {
    var student = String(currentUser && currentUser.role || '').toLowerCase() === 'siswa';
    document.getElementById('kesAdminPanel').classList.toggle('d-none', student);
    document.getElementById('kesStudentPanel').classList.toggle('d-none', !student);
    google.script.run.withSuccessHandler(function(res){
      kesPortalCache=res||{}; document.getElementById('kesTahunPelajaran').textContent='Tahun Pelajaran '+(res.tahunPelajaran||'');
      if(student){renderKesiswaanStudent(res);return;} renderKesiswaanAdmin(res);
    }).withFailureHandler(function(err){appNotify('Gagal memuat Kesiswaan: '+(err&&err.message||err),'danger');}).getKesiswaanPortal(masdaGetSessionToken_());
  }
  function kesEsc(v){return escapeHtml(String(v==null?'':v));}
  function kesFillStudentSelect(id,list){var el=document.getElementById(id);if(!el)return;var old=el.value;el.innerHTML='<option value="">-- Pilih Siswa --</option>'+(list||[]).map(function(s){return '<option value="'+kesEsc(s.nisn)+'">'+kesEsc(s.nama)+' — '+kesEsc(s.kelas)+'</option>';}).join('');if(old)el.value=old;}
  function kesCards(list,kind,student){if(!list||!list.length)return '<div class="text-muted small py-3 text-center">'+(kind==='pelanggaran'?'Tidak ada catatan pelanggaran yang sesuai filter.':kind==='pembinaan'?'Tidak ada catatan pembinaan yang sesuai filter.':'Tidak ada catatan prestasi yang sesuai filter.')+'</div>';return list.map(function(x){var color=kind==='pelanggaran'?'danger':kind==='pembinaan'?'success':'primary';var title=student?x.nama:(x.namaSiswa||'Nama siswa tidak tersedia');var detail=student?'':'<div class="small fw-semibold text-body">'+kesEsc(x.nama)+'</div>';return '<div class="d-flex justify-content-between align-items-center gap-2 border rounded-3 p-3 mb-2"><div class="min-w-0"><div class="fw-semibold">'+kesEsc(title)+'</div>'+detail+'<div class="small text-muted">Kelas: '+kesEsc(x.kelas||'-')+' · '+kesEsc(x.tanggal)+(x.tingkat?' · '+kesEsc(x.tingkat):'')+'</div>'+(student?'':'<div class="small text-muted">Ditemukan oleh: '+kesEsc(x.ditemukanOleh)+' · Diinput: '+kesEsc(x.diinputOleh)+'</div>')+(x.keterangan?'<div class="small">'+kesEsc(x.keterangan)+'</div>':'')+'</div><span class="badge rounded-pill text-bg-'+color+' text-nowrap">'+(kind==='pembinaan'?'-':'')+Number(x.poin||0)+' Poin</span></div>';}).join('');}
  function renderKesiswaanStudent(r){document.getElementById('kesStudentGreeting').textContent='Assalamu’alaikum, '+(r.student&&r.student.nama||'')+'. Berikut data kesiswaan Anda pada tahun pelajaran '+r.tahunPelajaran+'.';document.getElementById('kesStuPelanggaran').textContent=r.totals.pelanggaran||0;document.getElementById('kesStuPembinaan').textContent=r.totals.pembinaan||0;document.getElementById('kesStuPrestasi').textContent=r.totals.prestasi||0;['pelanggaran','pembinaan','prestasi'].forEach(function(k){document.getElementById('kesStuList'+k.charAt(0).toUpperCase()+k.slice(1)).innerHTML=kesCards(r[k],k,true);});}
  function renderKesiswaanAdmin(r){document.getElementById('kesAdminPelanggaran').textContent=r.totals.pelanggaran||0;document.getElementById('kesAdminPembinaan').textContent=r.totals.pembinaan||0;document.getElementById('kesAdminPrestasi').textContent=r.totals.prestasi||0;var cfg=r.config||{};['kesPelSiswa','kesBinSiswa','kesPreSiswa'].forEach(function(id){kesFillStudentSelect(id,cfg.siswa);});var lp=document.getElementById('kesPelJenis'),lr=document.getElementById('kesPreJenis');lp.innerHTML='<option value="">-- Pilih Jenis --</option>'+(cfg.pelanggaran||[]).map(function(x){return '<option value="'+kesEsc(x.id)+'">'+kesEsc(x.jenis)+' ('+x.poin+' poin)</option>';}).join('');lr.innerHTML='<option value="">-- Pilih Jenis --</option>'+(cfg.prestasi||[]).map(function(x){return '<option value="'+kesEsc(x.id)+'">'+kesEsc(x.jenis)+' — '+kesEsc(x.tingkat)+' ('+x.poin+' poin)</option>';}).join('');
 var pelRows=(cfg.pelanggaran||[]).map(function(x){return '<tr><td>'+kesEsc(x.jenis)+'</td><td>'+x.poin+'</td><td class="text-nowrap"><button class="btn btn-sm btn-outline-primary me-1" onclick="kesEditJenis(\'pelanggaran\',\''+kesEsc(x.id)+'\')" title="Edit"><i class="bi bi-pencil-square"></i></button><button class="btn btn-sm btn-outline-danger" onclick="kesHapusJenis(\'pelanggaran\',\''+kesEsc(x.id)+'\')" title="Hapus"><i class="bi bi-trash"></i></button></td></tr>';}).join('');
 var preRows=(cfg.prestasi||[]).map(function(x){return '<tr><td>'+kesEsc(x.jenis)+'</td><td>'+kesEsc(x.tingkat)+'</td><td>'+x.poin+'</td><td class="text-nowrap"><button class="btn btn-sm btn-outline-primary me-1" onclick="kesEditJenis(\'prestasi\',\''+kesEsc(x.id)+'\')" title="Edit"><i class="bi bi-pencil-square"></i></button><button class="btn btn-sm btn-outline-danger" onclick="kesHapusJenis(\'prestasi\',\''+kesEsc(x.id)+'\')" title="Hapus"><i class="bi bi-trash"></i></button></td></tr>';}).join('');
 document.getElementById('kesJenisPelList').innerHTML='<div class="table-responsive"><table class="table table-hover table-bordered align-middle mb-0"><thead class="table-light"><tr><th>Jenis Pelanggaran</th><th>Poin</th><th style="width:110px">Aksi</th></tr></thead><tbody>'+(pelRows||'<tr><td colspan="3" class="text-center text-muted">Belum ada jenis pelanggaran.</td></tr>')+'</tbody></table></div>';
 document.getElementById('kesJenisPreList').innerHTML='<div class="table-responsive"><table class="table table-hover table-bordered align-middle mb-0"><thead class="table-light"><tr><th>Jenis Prestasi</th><th>Tingkat</th><th>Poin</th><th style="width:110px">Aksi</th></tr></thead><tbody>'+(preRows||'<tr><td colspan="4" class="text-center text-muted">Belum ada jenis prestasi.</td></tr>')+'</tbody></table></div>';var semuaKelas=(cfg.siswa||[]).map(function(x){return String(x.kelas||'').trim();});['pelanggaran','pembinaan','prestasi'].forEach(function(k){(r[k]||[]).forEach(function(x){semuaKelas.push(String(x.kelas||'').trim());});});var kelasList=[...new Set(semuaKelas.filter(Boolean))].sort(function(a,b){return a.localeCompare(b,'id');});['pelanggaran','pembinaan','prestasi'].forEach(function(k){var f=document.getElementById('kesFilterKelas'+k.charAt(0).toUpperCase()+k.slice(1));if(f){var keep=f.value;f.innerHTML='<option value="">Semua Kelas</option>'+kelasList.map(function(c){return '<option value="'+kesEsc(c)+'">'+kesEsc(c)+'</option>';}).join('');f.value=keep;} });kesRenderAllRiwayatAdmin();}
 function kesRenderAllRiwayatAdmin(){['pelanggaran','pembinaan','prestasi'].forEach(function(k){kesFilterRiwayatAdmin(k);});}
 function kesFilterRiwayatAdmin(kind){if(!kesPortalCache)return;var cap=kind.charAt(0).toUpperCase()+kind.slice(1),f=document.getElementById('kesFilterKelas'+cap),kelas=f?f.value:'',list=(kesPortalCache[kind]||[]).filter(function(x){return !kelas||String(x.kelas||'')===kelas;});var target=document.getElementById('kesAdminList'+cap);if(target)target.innerHTML=kesCards(list,kind,false);}
 function kesEditJenis(kind,id){var isP=kind==='prestasi',list=isP?kesPortalCache.config.prestasi:kesPortalCache.config.pelanggaran,item=(list||[]).filter(function(x){return String(x.id)===String(id);})[0];if(!item)return;document.getElementById(isP?'kesJenisPreId':'kesJenisPelId').value=item.id;document.getElementById(isP?'kesJenisPreNama':'kesJenisPelNama').value=item.jenis;document.getElementById(isP?'kesJenisPrePoin':'kesJenisPelPoin').value=item.poin;if(isP)document.getElementById('kesJenisPreTingkat').value=item.tingkat||'';document.getElementById(isP?'kesJenisPreFormTitle':'kesJenisPelFormTitle').textContent='Edit Jenis '+(isP?'Prestasi':'Pelanggaran');document.getElementById(isP?'kesJenisPreNama':'kesJenisPelNama').scrollIntoView({behavior:'smooth',block:'center'});}
 function kesHapusJenis(kind,id){if(!confirm('Hapus jenis ini dari daftar pilihan? Riwayat yang sudah menggunakan jenis ini tetap tersimpan.'))return;google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Jenis berhasil dihapus.');kesResetJenisForm(kind);loadKesiswaanData();}).withFailureHandler(function(e){appNotify(e.message||e,'danger');}).kesiswaanDeleteJenis_(kind,id);}
 function kesResetJenisForm(kind){var isP=kind==='prestasi';['Id','Nama','Poin'].forEach(function(s){var el=document.getElementById(isP?'kesJenisPre'+s:'kesJenisPel'+s);if(el)el.value='';});if(isP)document.getElementById('kesJenisPreTingkat').value='';document.getElementById(isP?'kesJenisPreFormTitle':'kesJenisPelFormTitle').textContent='Tambah Jenis '+(isP?'Prestasi':'Pelanggaran');}
  function kesUpdatePoint(kind){var isP=kind==='prestasi',sel=document.getElementById(isP?'kesPreJenis':'kesPelJenis'),list=isP?(kesPortalCache.config.prestasi||[]):(kesPortalCache.config.pelanggaran||[]),item=list.filter(function(x){return x.id===sel.value;})[0];document.getElementById(isP?'kesPrePoin':'kesPelPoin').value=item?item.poin:'';}
  function kesSimpanJenis(kind){var isP=kind==='prestasi',data={id:document.getElementById(isP?'kesJenisPreId':'kesJenisPelId').value,jenis:document.getElementById(isP?'kesJenisPreNama':'kesJenisPelNama').value.trim(),poin:document.getElementById(isP?'kesJenisPrePoin':'kesJenisPelPoin').value,tingkat:isP?document.getElementById('kesJenisPreTingkat').value.trim():''};if(!data.jenis||Number(data.poin)<=0){appNotify('Nama jenis dan poin wajib diisi.','warning');return;}google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Berhasil');kesResetJenisForm(kind);loadKesiswaanData();}).withFailureHandler(function(e){appNotify(e.message||e,'danger');}).kesiswaanSaveJenis_(kind,data);}
  function kesLoadPelanggaranSiswa(){var nisn=document.getElementById('kesBinSiswa').value,sel=document.getElementById('kesBinPelanggaran'),info=document.getElementById('kesBinSisaInfo');sel.innerHTML='<option value="">Memuat riwayat...</option>';document.getElementById('kesBinPoin').value='';if(!nisn){sel.innerHTML='<option value="">-- Pilih siswa terlebih dahulu --</option>';info.textContent='Pilih siswa untuk memuat riwayat pelanggaran yang masih memiliki poin.';return;}google.script.run.withSuccessHandler(function(list){list=list||[];sel.innerHTML='<option value="">-- Pilih Riwayat Pelanggaran --</option>'+list.map(function(x){return '<option value="'+kesEsc(x.id)+'" data-sisa="'+Number(x.sisa||0)+'">'+kesEsc(x.tanggal)+' · '+kesEsc(x.jenis)+' · Sisa '+Number(x.sisa||0)+' poin</option>';}).join('');if(!list.length){sel.innerHTML='<option value="">Tidak ada pelanggaran dengan sisa poin</option>';info.textContent='Siswa ini tidak memiliki riwayat pelanggaran yang masih dapat dikurangi.';}else{info.textContent='Pilih satu riwayat pelanggaran. Pengurangan hanya diterapkan pada catatan yang dipilih.';}}).withFailureHandler(function(e){sel.innerHTML='<option value="">Gagal memuat riwayat</option>';appNotify(e.message||e,'danger');}).getKesiswaanPelanggaranUntukPembinaan(nisn,document.getElementById('kesBinTanggal').value);}
  function kesUpdateSisaPoinPembinaan(){var sel=document.getElementById('kesBinPelanggaran'),opt=sel.options[sel.selectedIndex],sisa=opt?Number(opt.getAttribute('data-sisa')||0):0;document.getElementById('kesBinPoin').max=sisa||'';document.getElementById('kesBinSisaInfo').textContent=sisa?'Sisa poin pada pelanggaran ini: '+sisa+' poin. Pengurangan tidak boleh melebihi jumlah tersebut.':'Pilih riwayat pelanggaran yang akan dikurangi.';}
  function kesSimpanTransaksi(kind){var isP=kind==='prestasi',isB=kind==='pembinaan',prefix=isB?'kesBin':isP?'kesPre':'kesPel';var data={tanggal:document.getElementById(prefix+'Tanggal').value,nisn:document.getElementById(prefix+'Siswa').value,keterangan:document.getElementById(isB?'kesBinKet':isP?'kesPreKet':'kesPelKet').value.trim()};if(isB){data.poin=document.getElementById('kesBinPoin').value;data.pelanggaranId=document.getElementById('kesBinPelanggaran').value;}else{data.jenisId=document.getElementById(isP?'kesPreJenis':'kesPelJenis').value;data.ditemukanOleh=document.getElementById(isP?'kesPrePenemu':'kesPelPenemu').value.trim();}if(!data.tanggal||!data.nisn||(isB&&(!data.poin||!data.keterangan||!data.pelanggaranId))||(!isB&&!data.jenisId)){appNotify('Lengkapi data wajib terlebih dahulu.','warning');return;}google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Berhasil');['kesPelKet','kesPreKet','kesBinKet','kesBinPoin'].forEach(function(id){var el=document.getElementById(id);if(el)el.value='';});loadKesiswaanData();}).withFailureHandler(function(e){appNotify(e.message||e,'danger');}).kesiswaanSaveTransaksi_(kind,data);}
  document.addEventListener('DOMContentLoaded',function(){var d=getLocalTodayStr();['kesPelTanggal','kesBinTanggal','kesPreTanggal'].forEach(function(id){var e=document.getElementById(id);if(e)e.value=d;});});


  // ==========================================
  // SARPRAS
  // ==========================================
  function loadSarprasData() {
    google.script.run.withSuccessHandler(function(list) {
      globalSarprasData = list || [];
      populateSarprasKategoriDatalist();
      renderSarprasTable();
    }).getSarprasData();
  }

  function populateSarprasKategoriDatalist() {
    var dl = document.getElementById('dlKategori');
    var selectFilter = document.getElementById('filterKategoriSarpras');
    var katSet = {};

    globalSarprasData.forEach(function(s) {
      var k = String(s[2]).trim() || 'Umum';
      katSet[k] = true;
    });

    var dlHtml = '', selHtml = '<option value="">-- Semua Kategori --</option>';
    for (var kName in katSet) {
      dlHtml += '<option value="' + kName + '">';
      selHtml += '<option value="' + kName + '">' + kName + '</option>';
    }

    dl.innerHTML = dlHtml;
    selectFilter.innerHTML = selHtml;
  }

  function renderSarprasTable() {
    var filterEl = document.getElementById('filterKategoriSarpras');
    var filter = filterEl ? filterEl.value : '';
    var tbody = document.getElementById('tblSarpras');
    var filtered = globalSarprasData || [];
    if (filter) {
      filtered = filtered.filter(function(s) { return String(s[2]).trim() === filter; });
      document.getElementById('sarprasTableTitle').innerHTML = '<i class="bi bi-box-seam me-1 text-primary"></i> Inventaris Kategori: <b>' + escapeHtml(filter) + '</b>';
    } else {
      document.getElementById('sarprasTableTitle').innerHTML = '<i class="bi bi-box-seam me-1 text-primary"></i> Daftar Inventaris SarPras';
    }
    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="text-center text-muted">Data SarPras Kosong</td></tr>';
      return;
    }
    var html = '';
    filtered.forEach(function(s) {
      var idArg = "'" + String(s[0] || '').replace(/'/g, "\\'") + "'";
      html += '<tr>';
      html += '<td class="sarpras-id-cell">' + escapeHtml(s[0] || '-') + '</td>';
      html += '<td class="fw-semibold">' + escapeHtml(s[1] || '-') + '</td>';
      html += '<td><span class="badge bg-light text-dark border">' + escapeHtml(s[2] || 'Umum') + '</span></td>';
      html += '<td><span class="sarpras-number-badge sarpras-number-total">' + escapeHtml(s[3] || '0') + '</span></td>';
      html += '<td><span class="sarpras-number-badge sarpras-number-good">' + escapeHtml(s[4] || '0') + '</span></td>';
      html += '<td><span class="sarpras-number-badge sarpras-number-light">' + escapeHtml(s[5] || '0') + '</span></td>';
      html += '<td><span class="sarpras-number-badge sarpras-number-heavy">' + escapeHtml(s[6] || '0') + '</span></td>';
      html += '<td><span class="text-muted small">' + escapeHtml(s[7] || '-') + '</span></td>';
      html += '<td class="no-print text-nowrap"><button type="button" class="btn btn-sm btn-outline-primary me-1" title="Edit barang" aria-label="Edit barang" onclick="editSarpras(' + idArg + ')"><i class="bi bi-pencil-square"></i></button><button type="button" class="btn btn-sm btn-outline-danger" title="Hapus barang" aria-label="Hapus barang" onclick="deleteSarpras(' + idArg + ')"><i class="bi bi-trash"></i></button></td>';
      html += '</tr>';
    });
    tbody.innerHTML = html;
  }

  function editSarpras(id) {
    var item = (globalSarprasData || []).find(function(row) { return String(row[0]) === String(id); });
    if (!item) { appNotify('Data barang tidak ditemukan. Muat ulang daftar SarPras.', 'error'); return; }
    document.getElementById('spEditId').value = String(item[0] || '');
    document.getElementById('spNama').value = item[1] || '';
    document.getElementById('spKategori').value = item[2] || 'Umum';
    document.getElementById('spJumlah').value = item[3] || 0;
    document.getElementById('spBaik').value = item[4] || 0;
    document.getElementById('spRRingan').value = item[5] || 0;
    document.getElementById('spRBerat').value = item[6] || 0;
    document.getElementById('spKeterangan').value = item[7] || '';
    document.getElementById('spFormTitle').innerHTML = '<i class="bi bi-pencil-square me-1 text-primary"></i>Edit Fasilitas Barang';
    document.getElementById('spSubmitBtn').innerHTML = '<i class="bi bi-check2-circle me-1"></i> Perbarui Barang Sarpras';
    document.getElementById('spCancelEditBtn').classList.remove('d-none');
    var formCard = document.getElementById('spFormTitle').closest('.card');
    if (formCard) formCard.scrollIntoView({behavior:'smooth', block:'center'});
  }

  function cancelEditSarpras() {
    document.getElementById('spEditId').value = '';
    ['spNama','spKategori','spJumlah','spBaik','spRRingan','spRBerat','spKeterangan'].forEach(function(id) { document.getElementById(id).value = ''; });
    document.getElementById('spFormTitle').innerHTML = '<i class="bi bi-plus-circle me-1 text-primary"></i>Tambah Fasilitas Barang Baru';
    document.getElementById('spSubmitBtn').innerHTML = '<i class="bi bi-save me-1"></i> Simpan Barang Sarpras';
    document.getElementById('spCancelEditBtn').classList.add('d-none');
  }

  function submitSarpras() {
    var editId = document.getElementById('spEditId').value.trim();
    var data = {
      id: editId,
      nama: document.getElementById('spNama').value.trim(),
      kategori: document.getElementById('spKategori').value.trim() || 'Umum',
      jumlah: document.getElementById('spJumlah').value,
      baik: document.getElementById('spBaik').value || 0,
      rusakRingan: document.getElementById('spRRingan').value || 0,
      rusakBerat: document.getElementById('spRBerat').value || 0,
      keterangan: document.getElementById('spKeterangan').value.trim()
    };
    if (!data.nama || data.jumlah === '') {
      appNotify('Nama Barang dan Jumlah Wajib diisi!');
      return;
    }
    var runner = google.script.run.withSuccessHandler(function(res) {
      appNotify(res);
      cancelEditSarpras();
      loadSarprasData();
      refreshDashboard();
    }).withFailureHandler(function(err) {
      appNotify((editId ? 'Gagal memperbarui' : 'Gagal menyimpan') + ' data SarPras: ' + (err && err.message ? err.message : err), 'error');
    });
    if (editId) runner.updateSarprasById(data);
    else runner.simpanSarpras(data);
  }

  async function deleteSarpras(id) {
    if (window.confirm('Hapus inventaris barang ini?')) {
      google.script.run.withSuccessHandler(function(res) {
        appNotify(res);
        loadSarprasData();
        refreshDashboard();
      }).withFailureHandler(function(err) { appNotify('Gagal menghapus sarana/prasarana: ' + (err && err.message ? err.message : err), 'error'); }).hapusSarpras(id);
    }
  }

  // ==========================================
  // PENGATURAN USER & MANAJEMEN RBAC
  // ==========================================
  function loadPenggunaData() {
    google.script.run.withSuccessHandler(function(list) {
      globalPenggunaData = list || [];
      renderTablePengguna(globalPenggunaData);
    }).getPenggunaData();
  }

  function renderTablePengguna(list) {
    var tbody = document.getElementById('tblPengguna');
    if (!list || list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Belum ada pengguna terdaftar.</td></tr>';
      return;
    }

    var html = '';
    list.forEach(function(u, idx) {
      var aksesArr = (u[5] || '').split(',').map(function(s) { return s.trim(); });
      var badgesHtml = '';
      aksesArr.forEach(function(k) {
        if (k) {
          var label = menuLabelsMap[k] || k;
          badgesHtml += '<span class="badge bg-secondary me-1 mb-1" style="font-size: 0.68rem;">' + label + '</span>';
        }
      });

      html += '<tr>';
      html += '  <td>' + u[0] + '</td><td>' + u[4] + '</td><td>' + u[1] + '</td><td>' + u[2] + '</td>';
      html += '  <td><span class="badge bg-info text-dark">' + u[3] + '</span></td>';
      html += '  <td>' + badgesHtml + '</td>';
      html += '  <td class="no-print">';
      html += '    <button class="btn btn-sm btn-outline-primary me-1" onclick="openModalPengguna(' + idx + ')"><i class="bi bi-pencil"></i></button>';
      html += '    <button type="button" class="btn btn-sm btn-outline-danger" onclick="deletePengguna(\'' + u[0] + '\')"><i class="bi bi-trash"></i></button>';
      html += '  </td>';
      html += '</tr>';
    });
    tbody.innerHTML = html;
  }

  // Modal Bootstrap: gunakan instance tunggal agar backdrop tidak tertinggal/stuck.
  function showModalSafe(modalId) {
    var el = document.getElementById(modalId);
    if (!el) { console.error('Modal tidak ditemukan: ' + modalId); return null; }
    if (!window.bootstrap || !bootstrap.Modal) {
      console.error('Bootstrap Modal belum dimuat.');
      return null;
    }
    var instance = bootstrap.Modal.getOrCreateInstance
      ? bootstrap.Modal.getOrCreateInstance(el, {backdrop:true, keyboard:true, focus:true})
      : (bootstrap.Modal.getInstance(el) || new bootstrap.Modal(el, {backdrop:true, keyboard:true, focus:true}));
    instance.show();
    return instance;
  }

  function openModalPengguna(editIdx) {
    setAllRbacModes("off");

    if (editIdx !== undefined && globalPenggunaData[editIdx]) {
      var u = globalPenggunaData[editIdx];
      document.getElementById('muOldId').value = u[0];
      document.getElementById('muNama').value = u[4];
      document.getElementById('muUsername').value = u[1];
      document.getElementById('muPassword').value = u[2];
      document.getElementById('muRole').value = u[3];
      document.getElementById('modalPenggunaTitle').innerText = 'Edit Pengguna & Hak Akses';

      var detail = {};
      try { detail = u[6] ? JSON.parse(u[6]) : {}; } catch (e) { detail = {}; }
      document.querySelectorAll('.rbac-mode').forEach(function(sel) {
        var key = sel.getAttribute('data-menu');
        var mode = detail[key];
        if (!mode) mode = (String(u[5] || '').split(',').map(function(x){return x.trim();}).indexOf(key) > -1) ? 'view' : 'off';
        sel.value = mode;
      });
    } else {
      document.getElementById('muOldId').value = '';
      document.getElementById('muNama').value = '';
      document.getElementById('muUsername').value = '';
      document.getElementById('muPassword').value = '';
      document.getElementById('muRole').value = 'Administrator';
      document.getElementById('modalPenggunaTitle').innerText = 'Tambah Pengguna Baru';
      onRoleChangeModal();
    }

    showModalSafe('modalPengguna');
  }

  function onRoleChangeModal() {
    var role = document.getElementById('muRole').value;
    setAllRbacModes('off');
    var defaults = {};
    if (role === 'Administrator') {
      ['dashboard','profil','struktur','master','jurnal','honor','absensi','absensiPembiasaan','kesiswaan','sarpras','pengaturan','website'].forEach(function(k){ defaults[k]='edit'; });
    } else if (role === 'Guru') {
      defaults = {dashboard:'view', master:'view', jurnal:'edit', honor:'view', absensi:'edit', absensiPembiasaan:'edit', website:'view'};
    } else if (role === 'Siswa') {
      defaults = {dashboard:'view', kesiswaan:'view', website:'view'};
    } else {
      defaults = {dashboard:'view', website:'view'};
    }
    Object.keys(defaults).forEach(function(k) { var el=document.getElementById('rbac_'+k); if(el) el.value=defaults[k]; });
  }

  function setAllRbacModes(mode) {
    document.querySelectorAll('.rbac-mode').forEach(function(el) { el.value = mode; });
  }

  function toggleAllRbacCheckboxes(checked) {
    setAllRbacModes(checked ? 'edit' : 'off');
  }

  function savePenggunaModal() {
    var selectedAkses = [];
    var aksesDetail = {};
    document.querySelectorAll('.rbac-mode').forEach(function(sel) {
      var mode = sel.value || 'off';
      var key = sel.getAttribute('data-menu');
      aksesDetail[key] = mode;
      if (mode !== 'off') selectedAkses.push(key);
    });

    var data = {
      oldId: document.getElementById('muOldId').value,
      nama: document.getElementById('muNama').value.trim(),
      username: document.getElementById('muUsername').value.trim(),
      password: document.getElementById('muPassword').value.trim(),
      role: document.getElementById('muRole').value,
      akses: selectedAkses.join(','),
      aksesDetail: aksesDetail
    };

    if (!data.nama || !data.username || !data.password) {
      appNotify('Nama, Username, dan Password Wajib diisi!');
      return;
    }

    google.script.run.withSuccessHandler(function(res) {
      appNotify(res);
      hideModal('modalPengguna');
      loadPenggunaData();
      loadMasterData();
    }).withFailureHandler(function(err) { appNotify('Gagal menyimpan pengguna: ' + (err && err.message ? err.message : err), 'error'); }).simpanPengguna(data);
  }

  async function deletePengguna(id) {
    if (window.confirm('Hapus pengguna sistem ini?')) {
      google.script.run.withSuccessHandler(function(res) {
        appNotify(res);
        loadPenggunaData();
      }).withFailureHandler(function(err) { appNotify('Gagal menghapus pengguna: ' + (err && err.message ? err.message : err), 'error'); }).hapusPengguna(id);
    }
  }

  // Inisialisasi logo halaman input/login saat halaman siap.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadLoginLogo, { once: true });
  } else {
    loadLoginLogo();
  }

  // Branding untuk semua hasil cetak dan PDF.
  function updatePrintSchoolBranding() {
    var p = globalPrintSchoolProfile || {};
    var logo = p['Logo'] || document.getElementById('profLogoBase64')?.value || '';
    var img = document.getElementById('printSchoolLogo');
    if (img) {
      if (logo) { img.src = logo; img.style.display = 'block'; }
      else { img.removeAttribute('src'); img.style.display = 'none'; }
    }
    var title = document.getElementById('printSchoolTitle');
    var sub = document.getElementById('printSchoolSubtitle');
    var tagline = document.getElementById('printSchoolTagline');
    var schoolName = p['Nama Madrasah'] || 'MAS Darul Amin';
    if (title) title.textContent = schoolName;
    if (sub) sub.textContent = [p['NISM'] ? 'NISM: ' + p['NISM'] : '', p['NPSN'] ? 'NPSN: ' + p['NPSN'] : ''].filter(Boolean).join('  |  ');
    if (tagline) tagline.textContent = 'siMADA — Sistem Manajemen ' + schoolName;
  }

  // Dropdown ini sengaja dipilih manual oleh admin setiap akan mencetak/mengekspor Sarpras.
  function populateSarprasResponsibleSelect() {
    var select = document.getElementById('sarprasResponsibleSelect');
    if (!select) return;
    var previous = select.value;
    var teachers = (globalMasterData && globalMasterData.guru) || [];
    var names = teachers.map(function(g) {
      return { id: String(g[0] || g[1] || '').trim(), name: String(g[1] || '').trim() };
    }).filter(function(g) { return g.name; });
    var seen = {};
    select.innerHTML = '<option value="">-- Pilih Guru --</option>';
    names.forEach(function(g) {
      var key = g.name.toLocaleLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      var opt = document.createElement('option');
      opt.value = g.name;
      opt.textContent = g.name + (g.id && g.id !== g.name ? ' (' + g.id + ')' : '');
      select.appendChild(opt);
    });
    if (previous && Array.from(select.options).some(function(o) { return o.value === previous; })) select.value = previous;
  }

  function getSarprasResponsibleName() {
    var select = document.getElementById('sarprasResponsibleSelect');
    return select ? String(select.value || '').trim() : '';
  }

  function prepareSarprasSignatures() {
    var box = document.getElementById('sarprasPrintSignatures');
    if (!box) return;
    var p = globalPrintSchoolProfile || {};
    var kepsek = String(p['Kepala Madrasah'] || '').trim();
    var penanggung = getSarprasResponsibleName();
    box.innerHTML = '<div class="signature-column"><div>Mengetahui,</div><div>Kepala Madrasah</div><div class="signature-space"></div><div class="signature-name">' + escapeHtml(kepsek || '........................................') + '</div></div>' +
      '<div class="signature-column"><div>Penanggung Jawab Sarpras</div><div class="signature-space"></div><div class="signature-name">' + escapeHtml(penanggung || '........................................') + '</div></div>';
  }

  function printCurrentSection() {
    var sarpras = document.getElementById('sec-sarpras');
    var isSarpras = sarpras && !sarpras.classList.contains('d-none');
    document.body.classList.toggle('printing-sarpras', !!isSarpras);
    if (isSarpras) {
      if (!getSarprasResponsibleName()) {
        alert('Silakan pilih guru Penanggung Jawab Sarpras terlebih dahulu.');
        document.body.classList.remove('printing-sarpras');
        var selector = document.getElementById('sarprasResponsibleSelect');
        if (selector) selector.focus();
        return;
      }
      prepareSarprasSignatures();
    }
    updatePrintSchoolBranding();
    window.print();
  }
  window.addEventListener('afterprint', function() { document.body.classList.remove('printing-sarpras'); });

  // ==========================================
  // EXPORT PDF HELPERS
  // ==========================================
  function generatePdfTable(title, headers, rows, options) {
    options = options || {};
    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF({ orientation: 'landscape' });
    var p = globalPrintSchoolProfile || {};
    var logo = p['Logo'] || document.getElementById('profLogoBase64')?.value || '';
    var pageW = doc.internal.pageSize.getWidth();
    var headerY = 13;
    try {
      if (logo && /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(logo)) {
        var fmt = /image\/(png)/i.test(logo) ? 'PNG' : (/image\/webp/i.test(logo) ? 'WEBP' : 'JPEG');
        doc.addImage(logo, fmt, 14, 7, 18, 18);
      }
    } catch (e) { console.warn('Logo tidak dapat dimasukkan ke PDF:', e); }
    doc.setFontSize(13);
    doc.text(String(p['Nama Madrasah'] || 'siMADA'), pageW / 2, headerY, { align: 'center' });
    doc.setFontSize(9);
    var ident = [p['NISM'] ? 'NISM: ' + p['NISM'] : '', p['NPSN'] ? 'NPSN: ' + p['NPSN'] : ''].filter(Boolean).join(' | ');
    if (ident) doc.text(ident, pageW / 2, headerY + 6, { align: 'center' });
    doc.setFontSize(9);
    doc.text('siMADA — Sistem Manajemen ' + String(p['Nama Madrasah'] || 'MAS Darul Amin'), pageW / 2, headerY + 12, { align: 'center' });
    doc.setLineWidth(0.5);
    doc.line(14, 29, pageW - 14, 29);
    doc.setFontSize(11);
    doc.text(title, 14, 36);
    doc.autoTable({
      head: [headers], body: rows, startY: 41,
      styles: options.guruFull ? { fontSize: 6, cellPadding: 2, overflow: 'linebreak', valign: 'middle' } : {},
      headStyles: options.guruFull ? { fontSize: 6, cellPadding: 2 } : {},
      margin: { left: 14, right: 14, bottom: options.sarprasSignatures ? 48 : 14 },
      didDrawPage: function() {
        var pageCount = doc.internal.getNumberOfPages();
        doc.setFontSize(8);
        doc.text('Halaman ' + doc.internal.getCurrentPageInfo().pageNumber + ' / ' + pageCount, doc.internal.pageSize.getWidth() - 14, doc.internal.pageSize.getHeight() - 6, { align: 'right' });
      }
    });
    if (options.sarprasSignatures) {
      var pgs = doc.internal.getNumberOfPages();
      doc.setPage(pgs);
      var pageH = doc.internal.pageSize.getHeight(), pageW = doc.internal.pageSize.getWidth();
      var y = pageH - 39;
      // Tanda tangan selalu berada pada halaman terakhir dan diberi ruang di bawah tabel.
      if (doc.lastAutoTable && doc.lastAutoTable.finalY > y - 8) { doc.addPage(); y = pageH - 39; }
      var kepsek = String(p['Kepala Madrasah'] || '').trim();
      var pj = getSarprasResponsibleName();
      doc.setFontSize(9);
      doc.text('Mengetahui,', pageW * 0.27, y - 24, { align: 'center' });
      doc.text('Kepala Madrasah', pageW * 0.27, y - 19, { align: 'center' });
      doc.text('Penanggung Jawab Sarpras', pageW * 0.73, y - 19, { align: 'center' });
      doc.text(kepsek || '........................................', pageW * 0.27, y, { align: 'center' });
      doc.text(pj || '........................................', pageW * 0.73, y, { align: 'center' });
      doc.setLineWidth(0.2);
      doc.line(pageW * 0.27 - 30, y + 1, pageW * 0.27 + 30, y + 1);
      doc.line(pageW * 0.73 - 30, y + 1, pageW * 0.73 + 30, y + 1);
    }
    doc.save(title.toLowerCase().replace(/[^a-z0-9]+/g, '_') + '.pdf');
  }

  function exportPdfGuru() {
    var gurus = globalMasterData.guru || [];
    if (!gurus.length) { appNotify('Data Master Guru masih kosong.', 'warning'); return; }
    var headers = ['Foto', 'NIP', 'Nama Lengkap', 'No. HP', 'Mata Pelajaran', 'Tarif/Jam (Rp)', 'Tj. Transport (Rp)', 'Tj. Jabatan (Rp)', 'Jabatan', 'Username', 'Password Awal'];
    var rows = gurus.map(function(g) {
      return [
        g[11] ? 'Foto tersedia' : 'Tidak ada foto', g[0] || '', g[1] || '', g[13] || '', g[3] || '',
        formatRupiah(Number(g[10]) || 0), formatRupiah(Number(g[4]) || 0), formatRupiah(Number(g[5]) || 0),
        g[12] || 'Guru', g[6] || '', g[7] ? '••••••••' : '-'
      ];
    });
    generatePdfTable('Data Master Guru - Seluruh Kolom', headers, rows, { guruFull: true });
  }

  function exportPdfKelas() {
    generatePdfTable('Data Master Kelas', ['ID', 'Nama Kelas', 'Wali Kelas'], globalMasterData.kelas.map(function(k) { return [k[0], k[1], k[2]]; }));
  }

  function exportPdfSiswa() {
    generatePdfTable('Data Master Siswa', ['NISN', 'Nama Siswa', 'Kelas', 'JK'], globalMasterData.siswa.map(function(s) { return [s[0], s[1], s[2], s[3]]; }));
  }

  function exportPdfJadwal() {
    generatePdfTable('Jadwal Pelajaran', ['ID', 'Hari', 'Kelas', 'Jam', 'Mapel', 'Guru'], globalMasterData.jadwal.map(function(j) { return [j[0], j[1], j[2], j[3], j[4], j[5]]; }));
  }

  function populateJurnalExportClassFilter() {
    var select = document.getElementById('filterJurnalKelas');
    if (!select) return;
    var current = select.value;
    var classes = {};
    (globalMasterData.kelas || []).forEach(function(k) {
      var name = String(k[1] || '').trim();
      if (name) classes[name] = true;
    });
    (globalJurnalData || []).forEach(function(j) {
      var name = String(j[4] || '').trim();
      if (name) classes[name] = true;
    });
    var names = Object.keys(classes).sort(function(a, b) { return a.localeCompare(b, 'id'); });
    select.innerHTML = '<option value="">Semua Kelas</option>' + names.map(function(name) {
      return '<option value="' + escapeHtml(name) + '">' + escapeHtml(name) + '</option>';
    }).join('');
    if (names.indexOf(current) >= 0) select.value = current;
  }

  function resetFilterJurnalExport() {
    var kelas = document.getElementById('filterJurnalKelas');
    var mulai = document.getElementById('filterJurnalMulai');
    var selesai = document.getElementById('filterJurnalSelesai');
    if (kelas) kelas.value = '';
    if (mulai) mulai.value = '';
    if (selesai) selesai.value = '';
  }

  function normalizeJurnalDate(value) {
    if (!value) return '';
    if (Object.prototype.toString.call(value) === '[object Date]' && !isNaN(value.getTime())) {
      return value.getFullYear() + '-' + String(value.getMonth() + 1).padStart(2, '0') + '-' + String(value.getDate()).padStart(2, '0');
    }
    var str = String(value).trim();
    var iso = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) return iso[1] + '-' + String(iso[2]).padStart(2, '0') + '-' + String(iso[3]).padStart(2, '0');
    var dmy = str.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
    if (dmy) return dmy[3] + '-' + String(dmy[2]).padStart(2, '0') + '-' + String(dmy[1]).padStart(2, '0');
    var parsed = new Date(str);
    if (!isNaN(parsed.getTime())) return parsed.getFullYear() + '-' + String(parsed.getMonth() + 1).padStart(2, '0') + '-' + String(parsed.getDate()).padStart(2, '0');
    return '';
  }

  function exportPdfJurnal() {
    var kelasEl = document.getElementById('filterJurnalKelas');
    var mulaiEl = document.getElementById('filterJurnalMulai');
    var selesaiEl = document.getElementById('filterJurnalSelesai');
    var kelas = kelasEl ? String(kelasEl.value || '').trim() : '';
    var mulai = mulaiEl ? mulaiEl.value : '';
    var selesai = selesaiEl ? selesaiEl.value : '';
    if (mulai && selesai && mulai > selesai) {
      alert('Tanggal mulai tidak boleh lebih besar daripada tanggal selesai.');
      return;
    }
    var filtered = (globalJurnalData || []).filter(function(j) {
      var rowClass = String(j[4] || '').trim();
      var rowDate = normalizeJurnalDate(j[1]);
      if (kelas && rowClass !== kelas) return false;
      if (mulai && (!rowDate || rowDate < mulai)) return false;
      if (selesai && (!rowDate || rowDate > selesai)) return false;
      return true;
    });
    if (!filtered.length) {
      alert('Tidak ada data jurnal yang sesuai dengan filter kelas dan tanggal tersebut.');
      return;
    }
    var rows = filtered.map(function(j) { return [j[0], j[1], j[10] || j[2], j[9] || j[2], j[3], j[4], j[5], j[6], j[7]]; });
    var title = 'Riwayat Jurnal Guru';
    if (kelas) title += ' - Kelas ' + kelas;
    if (mulai || selesai) title += ' (' + (mulai || 'Awal') + ' s.d. ' + (selesai || 'Terbaru') + ')';
    generatePdfTable(title, ['ID', 'Tanggal', 'Guru Pengisi', 'Guru Pengampu Jadwal', 'Mapel', 'Kelas', 'Materi', 'Status Absen', 'Jarak GPS'], rows);
  }

  function exportPdfSarprasPerKategori() {
    var filter = document.getElementById('filterKategoriSarpras').value;
    var filtered = globalSarprasData;
    var title = 'Inventaris SarPras - Semua Kategori';

    if (filter) {
      filtered = globalSarprasData.filter(function(s) { return String(s[2]).trim() === filter; });
      title = 'Inventaris SarPras Kategori - ' + filter;
    }

    var rows = filtered.map(function(s) { return [s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7] || '-']; });
    if (!getSarprasResponsibleName()) {
      alert('Silakan pilih guru Penanggung Jawab Sarpras terlebih dahulu.');
      var selector = document.getElementById('sarprasResponsibleSelect');
      if (selector) selector.focus();
      return;
    }
    generatePdfTable(title, ['ID', 'Nama Barang', 'Kategori', 'Total Unit', 'Baik', 'R.Ringan', 'R.Berat', 'Keterangan'], rows, { sarprasSignatures: true });
  }

  function exportPdfRekapHarian() {
    var t = document.getElementById('rekapHarianTanggal').value;
    var k = document.getElementById('rekapHarianKelas').value;
    google.script.run.withSuccessHandler(function(res) {
      var rows = res.detail.map(function(d) { return [d.kelas, d.nisn, d.nama, d.jam1, d.jam2, d.jam3, d.jam4]; });
      generatePdfTable('Rekap Absensi Harian - ' + t, ['Kelas', 'NISN', 'Nama Siswa', 'Jam 1', 'Jam 2', 'Jam 3', 'Jam 4'], rows);
    }).getRekapAbsensiHarian(t, k);
  }

  function exportPdfRekapBulanan() {
    var m = document.getElementById('rekapBulananMonth').value;
    var k = document.getElementById('rekapBulananKelas').value;
    google.script.run.withSuccessHandler(function(res) {
      var rows = res.siswaBolosSummary.map(function(s) { return [s.kelas, s.nisn, s.nama, s.bolos + ' Jam']; });
      generatePdfTable('Rekap Siswa Bolos Bulanan - ' + m, ['Kelas', 'NISN', 'Nama Siswa', 'Total Bolos'], rows);
    }).getRekapAbsensiBulanan(m, k);
  }
  // Pulihkan sesi ketika halaman dimuat ulang pada tab yang sama.
  window.addEventListener('load', function() { restoreSavedSession(); });

  // WhatsApp Gateway UI: tab, template, test, and history.
  var waTestMode='masuk';
  var waDefaultMasuk='Assalamu’alaikum Wr. Wb.\nYth. Bapak/Ibu Wali dari *{nama}* (NISN: {nisn} / Kelas: {kelas}).\n\nMenginformasikan bahwa putra/putri Bapak/Ibu telah melakukan *ABSEN MASUK* di *{Madrasah}* pada:\n📅 Tanggal: {tanggal}\n⏰ Waktu: {jam} WIB\n✅ Status: {status}\n\nTerima kasih.\n— siMADA';
  var waDefaultPulang='Assalamu’alaikum Wr. Wb.\nYth. Bapak/Ibu Wali dari *{nama}* (NISN: {nisn} / Kelas: {kelas}).\n\nMenginformasikan bahwa putra/putri Bapak/Ibu telah melakukan *ABSEN PULANG* dari *{Madrasah}* pada:\n📅 Tanggal: {tanggal}\n⏰ Waktu: {jam} WIB\n✅ Status: {status}\n\nTerima kasih.\n— siMADA';
  var waDefaultGuruMasuk='🔔 *NOTIFIKASI ABSENSI GURU*\n\nNama: *{nama}*\nNIP: {nip}\nTanggal: {tanggal}\nJam Masuk: {jam} WIB\nStatus: *{status}*\nJarak: {jarak} meter\nMetode: {metode}\nPetugas: {petugas}\n\n{madrasah} — siMADA';
  var waDefaultGuruPulang='🔔 *NOTIFIKASI ABSENSI PULANG GURU*\n\nNama: *{nama}*\nNIP: {nip}\nTanggal: {tanggal}\nJam Pulang: {jam} WIB\nStatus: *{status}*\nJarak: {jarak} meter\nMetode: {metode}\nPetugas: {petugas}\n\n{madrasah} — siMADA';
  var waDefaultDhuha='Assalamu’alaikum Wr. Wb.\nYth. Bapak/Ibu Wali dari *{nama}*.\n\nKami informasikan bahwa ananda pada tanggal {tanggal} *{status} {ibadah}*.\nKelas: {kelas}\n— siMADA';
  var waDefaultDzuhur=waDefaultDhuha;
  function showWaTab(tab){document.querySelectorAll('[data-wa-tab]').forEach(function(b){b.classList.toggle('active',b.getAttribute('data-wa-tab')===tab);});document.querySelectorAll('[data-wa-panel]').forEach(function(p){p.classList.toggle('active',p.getAttribute('data-wa-panel')===tab);});if(tab==='history')loadWaHistory();if(tab==='template')loadWaTestStudents();}
  function initHariEfektifYearSelect(){
    var sel=document.getElementById('heTahun'); if(!sel||sel.options.length)return;
    var y=new Date().getFullYear(), opts='';
    for(var n=y-1;n<=y+2;n++)opts+='<option value="'+n+'"'+(n===y?' selected':'')+'>'+n+'</option>';
    sel.innerHTML=opts;
    document.getElementById('heTanggal').value=new Date().toISOString().slice(0,10);
  }
  function loadHariEfektif(){
    initHariEfektifYearSelect();
    var y=document.getElementById('heTahun').value, body=document.getElementById('heEventsBody');
    if(body)body.innerHTML='<tr><td colspan="5" class="text-center text-secondary p-4">Memuat kalender...</td></tr>';
    google.script.run.withSuccessHandler(function(cfg){
      document.getElementById('heJamMasuk').value=cfg.jamMasuk||'07:00';
      document.getElementById('heJamPulang').value=cfg.jamPulang||'13:00';
      document.getElementById('heBatasAlphaSiswa').value=cfg.batasAlphaSiswa||'07:15';
      for(var d=1;d<=7;d++){var inp=document.getElementById('hePulang'+d);if(inp)inp.value=(cfg.jamPulangPerHari||{})[String(d)]||'';}
      document.querySelectorAll('.he-weekday').forEach(function(el){el.checked=(cfg.hariEfektif||[]).indexOf(Number(el.value))>=0;});
      var rows=cfg.events||[];
      if(!rows.length){body.innerHTML='<tr><td colspan="5" class="text-center text-secondary p-4">Belum ada tanggal khusus pada tahun '+escapeHtml(String(y))+'. Tambahkan hari libur atau hari efektif khusus di atas.</td></tr>';return;}
      body.innerHTML=rows.map(function(ev){
        var badge=ev.jenis==='Hari Efektif'||ev.jenis==='Kegiatan Khusus'?'text-bg-success':(ev.jenis==='Libur Nasional'?'text-bg-danger':'text-bg-warning');
        return '<tr><td class="text-nowrap">'+escapeHtml(ev.tanggal)+'</td><td><span class="badge '+badge+'">'+escapeHtml(ev.jenis)+'</span></td><td>'+escapeHtml(ev.keterangan)+'</td><td>'+(ev.jamPulang?escapeHtml(ev.jamPulang):'<span class="text-muted">Mengikuti pengaturan biasa</span>')+'</td><td><button class="btn btn-sm btn-outline-danger" type="button" onclick="hapusKalenderAkademikUI(&quot;'+escapeHtml(ev.tanggal)+'&quot;)"><i class="bi bi-trash"></i></button></td></tr>';
      }).join('');
    }).withFailureHandler(function(e){if(body)body.innerHTML='<tr><td colspan="5" class="text-danger text-center p-4">'+escapeHtml(e.message||e)+'</td></tr>';}).getHariEfektifConfig(y,masdaGetSessionToken_());
  }
  function saveHariEfektifSettingsUI(){
    var jamPulangPerHari={};for(var d=1;d<=7;d++){var inp=document.getElementById('hePulang'+d);if(inp&&inp.value)jamPulangPerHari[String(d)]=inp.value;}var cfg={jamMasuk:document.getElementById('heJamMasuk').value,jamPulang:document.getElementById('heJamPulang').value,batasAlphaSiswa:document.getElementById('heBatasAlphaSiswa').value,jamPulangPerHari:jamPulangPerHari,hariEfektif:Array.from(document.querySelectorAll('.he-weekday:checked')).map(function(el){return Number(el.value);})};
    google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Pengaturan tersimpan.','success');loadHariEfektif();}).withFailureHandler(function(e){appNotify(e.message||e,'error');}).saveHariEfektifSettings(cfg,masdaGetSessionToken_());
  }
  function saveKalenderAkademikUI(){
    var ev={tanggal:document.getElementById('heTanggal').value,jenis:document.getElementById('heJenis').value,keterangan:document.getElementById('heKeterangan').value.trim(),jamPulang:document.getElementById('heJamPulangKhusus').value};
    if(!ev.tanggal||!ev.keterangan){appNotify('Tanggal dan keterangan wajib diisi.','error');return;}
    if(ev.tanggal.substring(0,4)!==document.getElementById('heTahun').value){appNotify('Tanggal harus berada pada tahun yang dipilih.','error');return;}
    google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Tanggal kalender tersimpan.','success');document.getElementById('heKeterangan').value='';document.getElementById('heJamPulangKhusus').value='';loadHariEfektif();}).withFailureHandler(function(e){appNotify(e.message||e,'error');}).saveKalenderAkademikEvent(ev,masdaGetSessionToken_());
  }
  function hapusKalenderAkademikUI(tanggal){
    if(!confirm('Hapus tanggal '+tanggal+' dari kalender akademik?'))return;
    google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Tanggal dihapus.','success');loadHariEfektif();}).withFailureHandler(function(e){appNotify(e.message||e,'error');}).deleteKalenderAkademikEvent(tanggal,masdaGetSessionToken_());
  }
  function loadWaGateway(){
    google.script.run.withSuccessHandler(function(c){
      var provider=document.getElementById('waProvider');if(provider)provider.value=c.provider||'Fonnte';
      document.getElementById('waDeviceLabel').value=c.deviceLabel||'';document.getElementById('waToken').value='';
      document.getElementById('waTokenStatus').textContent=c.configured?'Token API tersimpan ('+c.tokenMasked+'). Isi token baru hanya jika ingin mengganti.':'Token API belum dikonfigurasi.';
      document.getElementById('waSendMasuk').checked=c.sendMasuk!==false;document.getElementById('waSendPulang').checked=c.sendPulang!==false;
      document.getElementById('waDeviceStatus').textContent=c.configured?'TOKEN API TERSIMPAN':'BELUM TERTAUT';document.getElementById('waStatusIcon').className='bi '+(c.configured?'bi-wifi':'bi-wifi-off')+' fs-3 rounded-4 p-2';
      document.getElementById('waQrTitle').textContent=c.configured?'Token API tersimpan — siap meminta QR':'Token API belum dikonfigurasi';
      document.getElementById('waQrDescription').textContent=c.configured?'Tekan Tampilkan Kode QR WhatsApp untuk meminta QR dari API Fonnte. Jika perangkat sudah terhubung, API akan memberi tahu bahwa QR tidak diperlukan.':'Buka dashboard Fonnte, buat perangkat dan simpan token perangkat pada tab Template Pesan & Uji Coba sebelum meminta QR.';
      var qrOut=document.getElementById('waQrOutput');if(qrOut)qrOut.innerHTML='';
    }).getWhatsAppGatewayConfig();
    google.script.run.withSuccessHandler(function(t){t=t||{};document.getElementById('waTemplateMasuk').value=t.masuk||waDefaultMasuk;document.getElementById('waTemplatePulang').value=t.pulang||waDefaultPulang;document.getElementById('waTemplateGuruMasuk').value=t.guruMasuk||waDefaultGuruMasuk;document.getElementById('waTemplateGuruPulang').value=t.guruPulang||waDefaultGuruPulang;document.getElementById('waTemplateDhuha').value=t.dhuha||waDefaultDhuha;document.getElementById('waTemplateDzuhur').value=t.dzuhur||waDefaultDzuhur;}).getWhatsAppTemplates();
    loadWaTestStudents();
  }
  function showWhatsAppQr(){
    var out=document.getElementById('waQrOutput'),title=document.getElementById('waQrTitle'),desc=document.getElementById('waQrDescription');
    if(!out)return;out.innerHTML='<div class="small text-secondary"><span class="spinner-border spinner-border-sm me-2"></span>Meminta kode QR dari Fonnte...</div>';
    google.script.run.withSuccessHandler(function(r){
      if(r&&r.success&&r.qr){title.textContent='Pindai QR dengan WhatsApp di HP pengirim';desc.textContent='Buka WhatsApp di HP pengirim → Perangkat tertaut → Tautkan perangkat, lalu pindai QR ini. QR bersifat sementara; minta QR baru jika kedaluwarsa.';var qrSrc=r.qrIsDataUri?r.qr:(r.qrIsUrl?r.qr:'data:image/png;base64,'+r.qr);out.innerHTML='<div class="p-3 bg-white border rounded-3 d-inline-block"><img alt="QR tautkan perangkat WhatsApp" style="width:260px;max-width:100%;height:auto;display:block" src="'+qrSrc+'"></div><div class="small text-secondary mt-2">QR berasal dari API Fonnte.</div>';return;}
      var msg=(r&&r.message)||'QR belum dapat ditampilkan.';title.textContent='Kode QR belum tersedia';desc.textContent=msg;out.innerHTML='<div class="alert alert-warning small mb-0">'+escapeHtml(msg)+'</div>';
    }).withFailureHandler(function(e){out.innerHTML='<div class="alert alert-danger small mb-0">Gagal meminta QR: '+escapeHtml(e&&e.message?e.message:e)+'</div>';}).getWhatsAppGatewayQr();
  }
  function saveWaQuickSettings(){var cfg={deviceLabel:document.getElementById('waDeviceLabel').value,sendMasuk:document.getElementById('waSendMasuk').checked,sendPulang:document.getElementById('waSendPulang').checked};google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Pengaturan otomatis tersimpan.','success');loadWaGateway();}).withFailureHandler(function(e){appNotify('Gagal menyimpan: '+(e.message||e),'error');}).saveWhatsAppGatewayConfig(cfg);}
  function saveWaGateway(){var cfg={provider:'Fonnte',deviceLabel:document.getElementById('waDeviceLabel').value,token:document.getElementById('waToken').value,sendMasuk:document.getElementById('waSendMasuk').checked,sendPulang:document.getElementById('waSendPulang').checked};var templates={masuk:document.getElementById('waTemplateMasuk').value,pulang:document.getElementById('waTemplatePulang').value,guruMasuk:document.getElementById('waTemplateGuruMasuk').value,guruPulang:document.getElementById('waTemplateGuruPulang').value,dhuha:document.getElementById('waTemplateDhuha').value,dzuhur:document.getElementById('waTemplateDzuhur').value};google.script.run.withSuccessHandler(function(r){google.script.run.withSuccessHandler(function(){appNotify(r.message||'Template dan pengaturan tersimpan.','success');document.getElementById('waToken').value='';loadWaGateway();}).withFailureHandler(function(e){appNotify('Pengaturan tersimpan, tetapi template gagal disimpan: '+(e.message||e),'error');}).saveWhatsAppTemplates(templates);}).withFailureHandler(function(e){appNotify('Gagal menyimpan: '+(e.message||e),'error');}).saveWhatsAppGatewayConfig(cfg);}
  function resetWaTemplates(){document.getElementById('waTemplateMasuk').value=waDefaultMasuk;document.getElementById('waTemplatePulang').value=waDefaultPulang;document.getElementById('waTemplateGuruMasuk').value=waDefaultGuruMasuk;document.getElementById('waTemplateGuruPulang').value=waDefaultGuruPulang;document.getElementById('waTemplateDhuha').value=waDefaultDhuha;document.getElementById('waTemplateDzuhur').value=waDefaultDzuhur;}
  function loadWaTestStudents(){var sel=document.getElementById('waTestStudent');if(!sel)return;google.script.run.withSuccessHandler(function(data){var arr=(data&&data.siswa)||[];sel.innerHTML='<option value="">Pilih siswa...</option>'+arr.map(function(s){return '<option value="'+escapeHtml(String(s[0]||''))+'" data-phone="'+escapeHtml(String(s[4]||''))+'">'+escapeHtml(String(s[1]||''))+' — '+escapeHtml(String(s[2]||''))+' — NISN '+escapeHtml(String(s[0]||''))+'</option>';}).join('');var count=arr.filter(function(s){return String(s[4]||'').trim();}).length;document.getElementById('waGuardianCount').textContent='Siswa memiliki No. WA Wali: '+count+' / '+arr.length+' Siswa';sel.onchange=function(){var o=sel.options[sel.selectedIndex];document.getElementById('waTestPhone').value=o?o.getAttribute('data-phone')||'':'';};}).getMasterData();}
  function setWaTestMode(mode){waTestMode=mode;document.getElementById('waTestMasukBtn').className=mode==='masuk'?'btn btn-outline-success flex-fill':'btn btn-light border flex-fill';document.getElementById('waTestPulangBtn').className=mode==='pulang'?'btn btn-outline-success flex-fill':'btn btn-light border flex-fill';}
  function testWaSelectedStudent(){var sel=document.getElementById('waTestStudent'),nisn=sel.value,phone=document.getElementById('waTestPhone').value.trim(),out=document.getElementById('waTestResult');if(!nisn){appNotify('Pilih siswa terlebih dahulu.','error');return;}if(!phone){appNotify('Nomor WhatsApp wali belum diisi.','error');return;}out.innerHTML='<div class="small text-secondary">Mengirim pesan uji...</div>';google.script.run.withSuccessHandler(function(r){out.innerHTML='<div class="alert '+(r.success?'alert-success':'alert-warning')+' small">'+escapeHtml(r.message|| (r.success?'Pesan berhasil dikirim.':'Pengiriman belum berhasil.'))+'</div>';loadWaHistory();}).withFailureHandler(function(e){out.innerHTML='<div class="alert alert-danger small">'+escapeHtml(e.message||e)+'</div>';}).testWhatsAppTemplate(nisn,phone,waTestMode);}
  function loadWaHistory(){var body=document.getElementById('tblWaHistory');if(!body)return;body.innerHTML='<tr><td colspan="6" class="text-center text-secondary p-4">Memuat riwayat...</td></tr>';google.script.run.withSuccessHandler(function(rows){rows=rows||[];document.getElementById('waHistoryCount').textContent=rows.length;if(!rows.length){body.innerHTML='<tr><td colspan="6" class="text-center text-secondary p-5">Belum ada riwayat pengiriman WhatsApp.</td></tr>';return;}body.innerHTML=rows.map(function(r){return '<tr><td>'+escapeHtml(r[0]||'')+'</td><td>'+escapeHtml(r[1]||'—')+'</td><td>'+escapeHtml(r[2]||'')+'</td><td>'+escapeHtml(r[3]||'')+'</td><td><span class="badge '+(String(r[4]).toLowerCase().indexOf('berhasil')>=0?'text-bg-success':'text-bg-warning')+'">'+escapeHtml(r[4]||'Tidak diketahui')+'</span></td><td class="small">'+escapeHtml(r[5]||'')+'</td></tr>';}).join('');}).withFailureHandler(function(){body.innerHTML='<tr><td colspan="6" class="text-center text-danger p-4">Riwayat belum dapat dimuat.</td></tr>';}).getWhatsAppDeliveryHistory();}
  function handleQrEntryStatusChange(){
    var status=(document.getElementById('qrStatusMasuk')||{}).value||'Hadir';
    var panel=document.getElementById('qrManualPermitPanel'), scanMasuk=document.getElementById('qrScanMasukBtn'), reader=document.getElementById('qrReader');
    var manual=status==='Izin'||status==='Sakit';
    if(panel)panel.classList.toggle('d-none',!manual);
    if(scanMasuk)scanMasuk.classList.toggle('d-none',manual);
    if(manual){stopQrScanner();loadSiswaBelumAbsenUntukIzinSakit();}
    else if(reader)reader.innerHTML='';
  }
  function loadSiswaBelumAbsenUntukIzinSakit(){
    var cls=document.getElementById('qrPermitClass'), student=document.getElementById('qrPermitStudent'), status=(document.getElementById('qrStatusMasuk')||{}).value||'Izin';
    if(!cls||!student)return;
    student.innerHTML='<option value="">Memuat daftar siswa...</option>';
    google.script.run.withSuccessHandler(function(res){
      res=res||{};var classes=res.kelasList||[],current=cls.value;
      cls.innerHTML='<option value="">Pilih kelas</option>'+classes.map(function(k){return '<option value="'+escapeHtml(k)+'"'+(k===current?' selected':'')+'>'+escapeHtml(k)+'</option>';}).join('');
      if(!cls.value){student.innerHTML='<option value="">Pilih kelas terlebih dahulu</option>';return;}
      var rows=res.siswa||[];
      if(!rows.length){student.innerHTML='<option value="">Semua siswa kelas ini sudah absen / tidak ada data</option>';return;}
      student.innerHTML='<option value="">Pilih siswa</option>'+rows.map(function(x){return '<option value="'+escapeHtml(x.nisn)+'">'+escapeHtml(x.nama)+' · '+escapeHtml(x.nisn)+'</option>';}).join('');
    }).withFailureHandler(function(e){student.innerHTML='<option value="">'+escapeHtml(e.message||e)+'</option>';}).getSiswaBelumAbsenGerbang(cls.value,masdaGetSessionToken_());
  }
  function catatIzinSakitSiswaTerpilih(){
    var status=(document.getElementById('qrStatusMasuk')||{}).value||'', nisn=(document.getElementById('qrPermitStudent')||{}).value||'', out=document.getElementById('qrAttendanceResult');
    if(['Izin','Sakit'].indexOf(status)<0){appNotify('Pilih status Izin atau Sakit terlebih dahulu.','warning');return;}
    if(!document.getElementById('qrPermitClass').value||!nisn){appNotify('Pilih kelas dan siswa terlebih dahulu.','warning');return;}
    if(out)out.innerHTML='<div class="alert alert-info">Menyimpan status '+escapeHtml(status)+' dan mengirim notifikasi wali...</div>';
    google.script.run.withSuccessHandler(function(r){
      var wa=r&&r.whatsapp;var msg=(r&&r.message)||'Status berhasil diproses.';
      if(wa&&!wa.success)msg+=' Catatan notifikasi: '+(wa.message||'belum berhasil dikirim.');
      if(out)out.innerHTML='<div class="alert '+(r&&r.success?'alert-success':'alert-warning')+'"><b>'+escapeHtml(msg)+'</b>'+(r&&r.siswa?'<div>'+escapeHtml(r.siswa.nama)+' · '+escapeHtml(r.siswa.kelas)+' · '+escapeHtml(status)+'</div>':'')+'</div>';
      if(r&&r.success){loadAbsensiGerbang();loadRekapStatusKehadiranSiswa();loadSiswaBelumAbsenUntukIzinSakit();}
    }).withFailureHandler(function(e){if(out)out.innerHTML='<div class="alert alert-danger">'+escapeHtml(e.message||e)+'</div>';}).catatIzinSakitGerbang(nisn,status,masdaGetSessionToken_());
  }

  function loadAbsensiGerbang() {
    var body=document.getElementById('tblAbsensiGerbang'); if(!body)return;
    google.script.run.withSuccessHandler(function(rows){
      if(!rows||!rows.length){body.innerHTML='<tr><td colspan="7" class="text-center text-muted">Belum ada absensi gerbang hari ini.</td></tr>';return;}
      body.innerHTML=rows.map(function(r){var st=String(r[6]||'Hadir'), cls=st.toLowerCase().indexOf('terlambat')>=0?'text-bg-warning':(st.toLowerCase().indexOf('bolos')>=0?'text-bg-danger':(st==='Izin'||st==='Sakit'?'text-bg-info':'text-bg-success'));return '<tr><td>'+escapeHtml(r[0])+'</td><td>'+escapeHtml(r[1]||'-')+'</td><td>'+escapeHtml(r[2]||'-')+'</td><td>'+escapeHtml(r[3])+'</td><td>'+escapeHtml(r[4])+'</td><td>'+escapeHtml(r[5])+'</td><td><span class="badge '+cls+'">'+escapeHtml(st)+'</span></td></tr>';}).join('');
    }).getAbsensiGerbangHariIni();
  }
  var masdaQrScanner=null, masdaQrMode='masuk', masdaQrBusy=false;
  function setQrAttendanceMode(mode) {
    var statusLabel=document.querySelector('#sec-absensiQr .qr-status-label');
    var statusSelect=document.getElementById('qrStatusMasuk');
    var isEntry=(mode||'masuk')==='masuk';
    if(statusLabel)statusLabel.classList.toggle('d-none',!isEntry);
    if(statusSelect)statusSelect.classList.toggle('d-none',!isEntry);
    if(!isEntry){
      var panel=document.getElementById('qrManualPermitPanel');
      if(panel)panel.classList.add('d-none');
      stopQrScanner();
    } else handleQrEntryStatusChange();
    var hint=document.getElementById('qrCameraHint');
    if(hint)hint.innerHTML='<i class="bi bi-camera-video"></i> Mode '+(isEntry?'absen masuk':'absen pulang')+'. Tekan Mulai Kamera untuk memulai pemindaian.';
  }
  function updateQrAttendanceClock(){
    // Pakai zona waktu Madrasah Indonesia (WIB) agar jam/tanggal konsisten dengan GAS.
    var clock=document.getElementById('qrSystemClock'),date=document.getElementById('qrSystemDate');
    try {
      var parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
      var values={};parts.forEach(function(p){if(p.type!=='literal')values[p.type]=p.value;});
      if(clock)clock.textContent=values.hour+':'+values.minute+':'+values.second;
      if(date)date.textContent=values.year+'-'+values.month+'-'+values.day;
    } catch(err) {
      var now=new Date();
      if(clock)clock.textContent=now.toLocaleTimeString('id-ID',{hour12:false});
      if(date)date.textContent=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
    }
  }
  // Tetap diperbarui setiap detik, termasuk jika halaman QR sedang dibiarkan terbuka.
  updateQrAttendanceClock();
  if(window.masdaQrClockTimer)clearInterval(window.masdaQrClockTimer);
  window.masdaQrClockTimer=setInterval(updateQrAttendanceClock,1000);
  function startQrScanner(mode) {
    mode=mode||((document.getElementById('qrAttendanceMode')||{}).value)||'masuk';
    masdaQrMode=mode;updateQrAttendanceClock();
    var status=(document.getElementById('qrStatusMasuk')||{}).value||'Hadir';
    if(mode==='masuk' && ['Izin','Sakit'].indexOf(status)>=0){
      appNotify('Untuk status Izin/Sakit, pilih siswa melalui daftar kelas.','warning');return;
    }
    if(typeof Html5Qrcode==='undefined'){appNotify('Library kamera QR belum termuat. Periksa koneksi internet lalu muat ulang halaman.','error');return;}
    var reader=document.getElementById('qrReader'),hint=document.getElementById('qrCameraHint'),stage=document.getElementById('qrCameraStage'),overlay=document.getElementById('qrCameraOverlay');
    if(!reader)return;
    stopQrScanner();
    reader.innerHTML='';
    if(hint)hint.innerHTML='<i class="bi bi-hourglass-split"></i> Meminta izin kamera...';
    if(!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      var secureMsg='Kamera memerlukan HTTPS dan izin kamera browser. Buka deployment Apps Script melalui URL HTTPS langsung di Chrome.';
      if(hint)hint.textContent=secureMsg;
      appNotify(secureMsg,'error');return;
    }
    (async function(){
      var stream=null;
      try{
        stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
        stream.getTracks().forEach(function(t){t.stop();});stream=null;
        var cameras=await Html5Qrcode.getCameras();
        if(!cameras||!cameras.length)throw new Error('Browser tidak menemukan kamera. Tutup aplikasi lain yang memakai kamera lalu coba lagi.');
        var camera=cameras.find(function(c){return /back|rear|environment|belakang/i.test(c.label||'');})||cameras[cameras.length-1];
        var formats=typeof Html5QrcodeSupportedFormats!=='undefined'?[Html5QrcodeSupportedFormats.QR_CODE,Html5QrcodeSupportedFormats.CODE_128,Html5QrcodeSupportedFormats.CODE_39,Html5QrcodeSupportedFormats.CODE_93,Html5QrcodeSupportedFormats.CODABAR,Html5QrcodeSupportedFormats.EAN_13,Html5QrcodeSupportedFormats.EAN_8,Html5QrcodeSupportedFormats.ITF].filter(function(v){return typeof v==='number';}):[];
        try{masdaQrScanner=formats.length?new Html5Qrcode('qrReader',{formatsToSupport:formats,verbose:false}):new Html5Qrcode('qrReader');}
        catch(e){masdaQrScanner=new Html5Qrcode('qrReader');}
        await masdaQrScanner.start(camera.id,{fps:12,qrbox:function(w,h){var size=Math.floor(Math.min(w,h)*.78);return {width:Math.min(330,size),height:Math.min(260,size)};},aspectRatio:1.0,disableFlip:false},function(decoded){
          if(masdaQrBusy)return;
          var nisn=extractNisnFromStudentCode(decoded);
          if(!nisn){var out=document.getElementById('qrAttendanceResult');if(out)out.innerHTML='<div class="alert alert-warning">Kode terbaca, tetapi NISN tidak ditemukan. Pastikan QR/barcode kartu memuat NISN siswa.</div>';return;}
          masdaQrBusy=true;
          var out=document.getElementById('qrAttendanceResult');
          if(out)out.innerHTML='<div class="alert alert-info">NISN '+escapeHtml(nisn)+' terbaca. Menyimpan absensi...</div>';
          stopQrScanner();
          google.script.run.withSuccessHandler(function(r){
            var el=document.getElementById('qrAttendanceResult'),wa=r&&r.whatsapp,msg=(r&&r.message)||'Proses selesai.';
            if(wa&&!wa.success)msg+=' Catatan notifikasi: '+(wa.message||'notifikasi belum berhasil dikirim.');
            if(el)el.innerHTML='<div class="alert '+(r&&r.success?'alert-success':'alert-warning')+'"><b>'+escapeHtml(msg)+'</b>'+(r&&r.siswa?'<div>'+escapeHtml(r.siswa.nama)+' · '+escapeHtml(r.siswa.kelas)+' · NISN '+escapeHtml(r.siswa.nisn)+'</div>':'')+'</div>';
            masdaQrBusy=false;
            loadAbsensiGerbang();
            if(r&&r.success){refreshDashboard();loadRekapStatusKehadiranSiswa();if(mode==='masuk'){var t=document.getElementById('absensiSelectTanggal'),k=document.getElementById('absensiSelectKelas');if(t&&k&&String(k.value)===String(r.siswa.kelas))loadAbsensiSiswa();}
            if(hint)hint.innerHTML='<i class="bi bi-check-circle"></i> Absensi tersimpan. Tekan Mulai Kamera untuk memindai siswa berikutnya.';}
          }).withFailureHandler(function(e){if(out)out.innerHTML='<div class="alert alert-danger">'+escapeHtml(e.message||e)+'</div>';masdaQrBusy=false;}).catatAbsensiGerbang(nisn,mode,mode==='masuk'?status:'Hadir');
        });
        if(stage)stage.classList.add('camera-active');
        if(overlay)overlay.classList.add('d-none');
        if(hint)hint.innerHTML='<i class="bi bi-camera-video-fill text-success"></i> Kamera aktif — arahkan QR/barcode kartu siswa ke kotak pemindai.';
        var startBtn=document.getElementById('qrStartCameraBtn');if(startBtn)startBtn.disabled=true;
      }catch(err){
        if(stream)stream.getTracks().forEach(function(t){t.stop();});
        if(masdaQrScanner){try{await masdaQrScanner.stop();}catch(e){}try{masdaQrScanner.clear();}catch(e){}masdaQrScanner=null;}
        var msg=String(err&&(err.message||err)||err);
        if(/NotAllowedError|Permission denied/i.test(msg))msg='Izin kamera ditolak. Klik ikon kamera di bilah alamat browser dan izinkan akses kamera.';
        else if(/NotFoundError|Requested device not found/i.test(msg))msg='Kamera tidak ditemukan pada perangkat ini.';
        else if(/NotReadableError|Could not start video source/i.test(msg))msg='Kamera sedang digunakan aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.';
        if(hint)hint.innerHTML='<span class="text-danger"><i class="bi bi-exclamation-triangle"></i> '+escapeHtml(msg)+'</span>';
        appNotify('Kamera tidak dapat dibuka: '+msg,'error');
      }
    })();
  }
  function stopQrScanner() {
    var reader=document.getElementById('qrReader'),stage=document.getElementById('qrCameraStage'),overlay=document.getElementById('qrCameraOverlay'),hint=document.getElementById('qrCameraHint'),startBtn=document.getElementById('qrStartCameraBtn');
    if(masdaQrScanner){var old=masdaQrScanner;masdaQrScanner=null;try{var p=old.stop();if(p&&p.then)p.then(function(){try{old.clear();}catch(e){}}).catch(function(){});else old.clear();}catch(e){}}
    if(stage)stage.classList.remove('camera-active');
    if(overlay)overlay.classList.remove('d-none');
    if(startBtn)startBtn.disabled=false;
    if(hint && reader && !reader.querySelector('video'))hint.innerHTML='<i class="bi bi-camera-video"></i> Kamera tidak aktif. Tekan tombol Mulai Kamera dan izinkan akses kamera browser.';
  }
  function setStudentIdCardTheme(theme) {
    var card = document.getElementById('studentIdCardPrint');
    if (!card) return;
    card.classList.remove('theme-blue', 'theme-green', 'theme-purple');
    card.classList.add('theme-' + (['blue','green','purple'].indexOf(theme) >= 0 ? theme : 'blue'));
    window.masdaBulkIdTheme = (['blue','green','purple'].indexOf(theme) >= 0 ? theme : 'blue');
    document.querySelectorAll('#studentIdCardModal .id-card-theme-btn').forEach(function(btn) {
      var active = btn.getAttribute('data-theme') === theme;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }
  function printAllStudentIdCards() {
    var students = (globalMasterData.siswa || []).slice();
    var classFilter = document.getElementById('filterKelasSiswa');
    if (classFilter && classFilter.value) students = students.filter(function(s){ return String(s[2] || '') === String(classFilter.value); });
    if (!students.length) { appNotify('Tidak ada data siswa untuk dicetak.', 'warning'); return; }
    if (!window.confirm('Cetak ID Card untuk ' + students.length + ' siswa? Pastikan printer dan ukuran kertas sudah sesuai.')) return;
    var profile = globalPrintSchoolProfile || {};
    var schoolName = String(profile['Nama Madrasah'] || 'MADRASAH ALIYAH DARUL AMIN');
    var logo = String(profile['Logo'] || (document.getElementById('profLogoBase64') || {}).value || '');
    var theme = (window.masdaBulkIdTheme || 'blue');
    var staging = document.createElement('div');
    staging.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;overflow:hidden';
    document.body.appendChild(staging);
    var cards = students.map(function(s, i) {
      var q = document.createElement('div'); q.id = 'masda-bulk-qr-' + i; staging.appendChild(q);
      try { new QRCode(q, {text:'MASDA-' + String(s[0] || ''), width:68, height:68, correctLevel:QRCode.CorrectLevel.M}); } catch(e) {}
      return {s:s, qr:q};
    });
    window.setTimeout(function(){
      var cardHtml = cards.map(function(item){
        var s=item.s, photo=String(s[8] || ''), qrHtml=item.qr.innerHTML || '';
        if (!qrHtml) qrHtml='<div style="width:68px;height:68px;border:1px solid #111;display:flex;align-items:center;justify-content:center;font-size:9px">MASDA</div>';
        var photoHtml = photo ? '<img class="photo" src="'+escapeHtml(photo)+'">' : '<div class="photo placeholder"></div>';
        var safeLogo = logo ? '<img class="logo" src="'+escapeHtml(logo)+'">' : '';
        var nm=escapeHtml(s[1]||''), nisn=escapeHtml(s[0]||''), kelas=escapeHtml(s[2]||'-');
        if(theme==='green') return '<article class="card green">'+safeLogo+'<div class="school">'+escapeHtml(schoolName)+'<small>KARTU IDENTITAS SISWA</small></div>'+photoHtml+'<div class="name">'+nm+'</div><div class="tag">'+kelas+'</div><div class="bottom"><div class="qr">'+qrHtml+'</div><div class="meta">NISN: '+nisn+'<br>Kelas: '+kelas+'</div></div></article>';
        if(theme==='purple') return '<article class="card purple">'+safeLogo+'<div class="school">'+escapeHtml(schoolName)+'<small>KARTU IDENTITAS SISWA</small></div>'+photoHtml+'<div class="name">'+nm+'</div><div class="tag">'+kelas+'</div><div class="bottom"><div class="qr">'+qrHtml+'</div><div class="meta">NISN: '+nisn+'<br>Kelas: '+kelas+'</div></div></article>';
        return '<article class="card blue">'+safeLogo+'<div class="school">'+escapeHtml(schoolName)+'<small>KARTU IDENTITAS SISWA</small></div>'+photoHtml+'<div class="name">'+nm+'</div><div class="tag">'+kelas+'</div><div class="bottom"><div class="qr">'+qrHtml+'</div></div></article>';
      }).join('');
      staging.remove();
      var win=window.open('', '_blank');
      if(!win){appNotify('Jendela cetak diblokir browser. Izinkan pop-up untuk aplikasi ini.', 'error');return;}
      win.document.open();
      win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Cetak Semua ID Card siMADA</title><style>@page{size:A4;margin:8mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;margin:0;color:#111}.grid{display:grid;grid-template-columns:repeat(3,2.25in);gap:7mm 5mm;justify-content:center}.card{width:2.25in;height:3.55in;position:relative;overflow:hidden;border-radius:12px;padding:10px;break-inside:avoid;page-break-inside:avoid;color:#fff;background:linear-gradient(160deg,#071d43,#0753a2 62%,#081b42)}.logo{position:absolute;top:10px;left:10px;width:28px;height:28px;object-fit:contain;background:#fff;border-radius:6px;padding:2px;z-index:3}.school{position:relative;z-index:3;margin-left:34px;font-size:8px;font-weight:bold;text-transform:uppercase;max-width:calc(100% - 38px)}.school small{display:block;font-size:6px;margin-top:3px}.photo{position:absolute;left:0;right:0;bottom:0;width:100%;height:78%;object-fit:contain;object-position:center bottom;border:0;border-radius:0;background:transparent;mask-image:linear-gradient(to bottom,#000 0%,#000 82%,rgba(0,0,0,.9) 90%,rgba(0,0,0,.55) 96%,rgba(0,0,0,0) 100%)}.placeholder{background:linear-gradient(#cbd5e1,#64748b)}.name{position:absolute;right:6px;bottom:52px;writing-mode:vertical-rl;transform:rotate(180deg);font-size:10px;font-weight:bold;max-height:66%;z-index:3}.tag{position:absolute;right:7px;bottom:9px;writing-mode:vertical-rl;transform:rotate(180deg);font-size:7px;z-index:3}.bottom{position:absolute;left:9px;bottom:9px;z-index:4;display:flex;align-items:flex-end;gap:6px}.qr{background:#fff;border-radius:4px;padding:3px;line-height:0}.qr img,.qr canvas{width:60px!important;height:60px!important}.meta{font-size:7px;line-height:1.6}.green{background:linear-gradient(150deg,#007343 0 12%,#fff 12% 86%,#007343 86%);color:#092b20;border:2px solid #087647}.green .photo,.purple .photo{position:relative;display:block;width:1.35in;height:1.45in;margin:10px auto 4px;border-radius:10px;mask-image:none;border:2px solid #087647}.green .name,.purple .name{position:relative;right:auto;bottom:auto;writing-mode:initial;transform:none;text-align:center;font-size:10px}.green .tag,.purple .tag{position:relative;right:auto;bottom:auto;writing-mode:initial;transform:none;text-align:center}.green .bottom,.purple .bottom{position:absolute;left:8px;bottom:8px;display:flex}.purple{background:linear-gradient(155deg,#f8f3ff,#fff 55%,#e9d5ff);color:#271044;border:2px solid #7c3aed}.purple .photo{border:3px solid #7c3aed;border-radius:50%;width:1.35in;height:1.35in}.blue:after{content:"";position:absolute;inset:0;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2790%27 height=%2790%27 viewBox=%270 0 90 90%27%3E%3Cg fill=%27none%27 stroke=%27white%27 stroke-opacity=%27.14%27%3E%3Cpath d=%27M45 4 57 16 45 28 33 16Z M16 33 28 45 16 57 4 45Z M74 33 86 45 74 57 62 45Z M45 62 57 74 45 86 33 74Z%27/%3E%3C/g%3E%3C/svg%3E");pointer-events:none;z-index:2}.blue .photo{z-index:1}.qr img{object-fit:contain}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.card{box-shadow:none}} </style></head><body><div class="grid">${cardHtml}</div>


<script>
  // --- ABSENSI GURU QR + GPS ---
  var guruQrScannerInstance=null, guruQrBusy=false, guruQrStarting=false;
  function setGuruQrStatus(message,type){var el=document.getElementById('guruQrStatus');if(el){el.className='alert mt-3 mb-0 '+(type==='error'?'alert-danger':type==='success'?'alert-success':'alert-light border');el.textContent=message;el.classList.remove('d-none');}}
  function updateGuruQrMode(){
    var jenis=document.getElementById('guruQrJenis'),status=document.getElementById('guruQrStatusSelect'),wrap=document.getElementById('guruQrStatusWrap'),leave=document.getElementById('guruLeaveInline'),scan=document.getElementById('guruQrScannerArea');
    var pulang=jenis&&jenis.value==='pulang', izin=!pulang&&status&&status.value!=='Hadir';
    if(wrap)wrap.classList.toggle('d-none',pulang); if(leave)leave.classList.toggle('d-none',!izin); if(scan)scan.classList.toggle('d-none',izin);
    if(izin){var ls=document.getElementById('guruLeaveStatus');if(ls)ls.value=status.value;stopGuruQrScanner();}
    if(!izin&&leave){var out=document.getElementById('guruLeaveResult');if(out)out.textContent='';}
  }
  function stopGuruQrScanner(){
    var scanner=guruQrScannerInstance;
    guruQrScannerInstance=null;
    if(!scanner){guruQrStarting=false;return Promise.resolve();}
    return Promise.resolve().then(function(){
      return scanner.stop();
    }).catch(function(){}).then(function(){try{scanner.clear();}catch(e){}}).finally(function(){guruQrStarting=false;});
  }
  async function startGuruQrScanner(){
    if(guruQrBusy||guruQrStarting)return;
    if(typeof Html5Qrcode==='undefined'){setGuruQrStatus('Library pemindai QR belum tersedia. Periksa koneksi internet lalu muat ulang aplikasi.','error');return;}
    var target=document.getElementById('guruQrReader');
    if(!target){setGuruQrStatus('Area kamera tidak ditemukan. Muat ulang menu Absensi QR Guru.','error');return;}
    if(!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      setGuruQrStatus('Kamera memerlukan HTTPS dan izin kamera browser. Buka aplikasi melalui alamat HTTPS langsung.','error');return;
    }
    guruQrStarting=true;setGuruQrStatus('Meminta izin dan menyiapkan kamera…');
    try{
      await stopGuruQrScanner();
      target.innerHTML='';
      // Meminta izin lebih dahulu agar daftar kamera memuat label perangkat.
      var permissionStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'}}});
      permissionStream.getTracks().forEach(function(track){track.stop();});
      var cameras=await Html5Qrcode.getCameras();
      if(!cameras||!cameras.length)throw new Error('Browser tidak menemukan kamera. Tutup aplikasi lain yang sedang memakai kamera.');
      var camera=cameras.find(function(item){return /back|rear|environment|belakang/i.test(item.label||'');})||cameras[cameras.length-1];
      var formats=typeof Html5QrcodeSupportedFormats!=='undefined' ? [Html5QrcodeSupportedFormats.QR_CODE,Html5QrcodeSupportedFormats.CODE_128,Html5QrcodeSupportedFormats.CODE_39,Html5QrcodeSupportedFormats.CODE_93,Html5QrcodeSupportedFormats.CODABAR,Html5QrcodeSupportedFormats.EAN_13,Html5QrcodeSupportedFormats.EAN_8,Html5QrcodeSupportedFormats.ITF].filter(function(value){return typeof value==='number';}) : [];
      var scanner;
      try{scanner=formats.length?new Html5Qrcode('guruQrReader',{formatsToSupport:formats,verbose:false}):new Html5Qrcode('guruQrReader');}
      catch(initError){scanner=new Html5Qrcode('guruQrReader');}
      guruQrScannerInstance=scanner;
      await scanner.start(camera.id,{fps:12,qrbox:function(w,h){var side=Math.floor(Math.min(w,h)*.72);return {width:side,height:side};},aspectRatio:1.0,disableFlip:false},function(decoded){
        if(guruQrBusy)return;
        guruQrBusy=true;setGuruQrStatus('QR terbaca. Memproses absensi dan lokasi GPS…');
        stopGuruQrScanner().then(function(){submitGuruQrAttendance(decoded);});
      });
      guruQrStarting=false;setGuruQrStatus('Kamera aktif. Arahkan QR/barcode pada kartu guru ke kotak pemindai.');
    }catch(err){
      var scannerOnError=guruQrScannerInstance;guruQrScannerInstance=null;
      if(scannerOnError){try{await scannerOnError.stop();}catch(e){}try{scannerOnError.clear();}catch(e){}}
      guruQrStarting=false;
      var detail=err&&err.message?err.message:String(err||'Kesalahan tidak diketahui');
      setGuruQrStatus('Kamera tidak dapat dibuka: '+detail+'. Periksa izin kamera browser dan pastikan kamera tidak sedang digunakan aplikasi lain.','error');
    }
  }
  function submitGuruQrAttendance(qrToken){
    setGuruQrStatus('Memeriksa QR dan mengambil lokasi GPS…');
    if(!navigator.geolocation){setGuruQrStatus('Browser tidak mendukung GPS.','error');guruQrBusy=false;return;}
    navigator.geolocation.getCurrentPosition(function(pos){
      google.script.run.withSuccessHandler(function(res){res=res||{};var wa=res.whatsapp&&res.whatsapp.success?'Notifikasi WhatsApp terkirim.':'Absensi tercatat, tetapi WhatsApp belum terkirim: '+((res.whatsapp&&res.whatsapp.message)||'periksa nomor guru dan koneksi Gateway.');setGuruQrStatus((res.message||'Absensi berhasil.')+' | '+(res.nama||'')+' | '+(res.waktu||'')+' | '+(res.jarak||0)+' m. '+wa,'success');guruQrBusy=false;loadJurnalData();loadRekapStatusKehadiranGuru();})
      .withFailureHandler(function(err){setGuruQrStatus(err&&err.message?err.message:'Absensi gagal.','error');guruQrBusy=false;})
      .catatAbsensiGuruQr({qrToken:qrToken,jenis:document.getElementById('guruQrJenis').value,lat:pos.coords.latitude,lng:pos.coords.longitude});
    },function(err){setGuruQrStatus('Lokasi GPS gagal diperoleh: '+err.message+'. Pastikan izin lokasi aktif.','error');guruQrBusy=false;},{enableHighAccuracy:true,timeout:20000,maximumAge:0});
  }
  function printGuruQrCard(nip){
    var g=(globalMasterData.guru||[]).find(function(x){return String(x[0])===String(nip);});if(!g){appNotify('Data guru tidak ditemukan.','error');return;}
    var token=String(g[14]||g[0]||'').trim();if(!token){appNotify('NIP guru belum diisi. Lengkapi NIP pada Master Guru terlebih dahulu.','error');return;}
    var w=window.open('','_blank','width=520,height=680');if(!w){appNotify('Izinkan pop-up untuk mencetak kartu QR.','error');return;}
    w.document.write('<!doctype html><html><head><title>Kartu Guru</title><style>body{font-family:Arial;text-align:center;padding:30px}.card{border:2px solid #1748c9;border-radius:18px;padding:24px;width:320px;margin:auto}#qr{display:flex;justify-content:center;margin:20px}h2{margin:8px 0}small{color:#555}</style></head><body><div class="card"><h2>MAS DARUL AMIN</h2><p>KARTU ABSENSI GURU</p><div id="qr"></div><h3>'+String(g[1]||'').replace(/[<>]/g,'')+'</h3><small>NIP: '+String(g[0]||'').replace(/[<>]/g,'')+'</small><p><small>Gunakan QR ini untuk absensi masuk dan pulang melalui siMADA.</small></p></div><script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script><script>new QRCode(document.getElementById("qr"),{text:'+JSON.stringify(token)+',width:220,height:220});setTimeout(function(){window.print()},700)<\/script>

  <div id="honorSlipPrintRoot" aria-hidden="true"></div>
</body></html>');w.document.close();
  }



</body></html>`);
      win.onload = function() { setTimeout(function() { win.print(); }, 700); };
      win.document.close();
    }, 700);
  }


  // --- ID CARD GURU: mengikuti desain ID Card Siswa dengan warna biru-cyan lebih terang ---
  function guruIdCardEscape(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function(c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function guruIdCardData(g) {
    return {
      nip: String(g[0] || '').trim(),
      nama: String(g[1] || '').trim(),
      jabatan: String(g[12] || 'Guru').trim(),
      foto: String(g[11] || '').trim(),
      token: String(g[14] || g[0] || '').trim()
    };
  }
  function guruIdCardMarkup(g, logo, schoolName, qrHtml) {
    var d = guruIdCardData(g);
    var safeLogo = logo ? '<img class="guru-id-logo" src="' + guruIdCardEscape(logo) + '" alt="Logo">' : '';
    var photo = d.foto
      ? '<img class="guru-id-photo" src="' + guruIdCardEscape(d.foto) + '" alt="Foto guru">'
      : '<div class="guru-id-photo guru-id-photo-empty"></div>';
    return '<article class="guru-id-card">' + safeLogo +
      '<div class="guru-id-school">' + guruIdCardEscape(schoolName) +
      '<small>KARTU IDENTITAS GURU</small></div>' + photo +
      '<div class="guru-id-name">' + guruIdCardEscape(d.nama) + '</div>' +
      '<div class="guru-id-role">' + guruIdCardEscape(d.jabatan) + '</div>' +
      '<div class="guru-id-qr">' + qrHtml + '</div>' +
      '<div class="guru-id-nip">NIP: ' + guruIdCardEscape(d.nip) + '</div></article>';
  }
  function guruIdCardPrintCss() {
    return '@page{size:A4;margin:8mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;margin:0;color:#10213f}' +
      '.guru-id-grid{display:grid;grid-template-columns:repeat(3,2.25in);gap:7mm 5mm;justify-content:center;align-items:start}' +
      '.guru-id-card{position:relative;width:2.25in;height:3.55in;overflow:hidden;border-radius:15px;padding:12px;color:#fff;background:linear-gradient(155deg,#18c8f2 0%,#168fe8 42%,#164db8 100%);break-inside:avoid;page-break-inside:avoid;isolation:isolate}' +
      '.guru-id-card:before{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2790%27 height=%2790%27 viewBox=%270 0 90 90%27%3E%3Cg fill=%27none%27 stroke=%27white%27 stroke-opacity=%27.22%27%3E%3Cpath d=%27M45 4 57 16 45 28 33 16Z M16 33 28 45 16 57 4 45Z M74 33 86 45 74 57 62 45Z M45 62 57 74 45 86 33 74Z%27/%3E%3C/g%3E%3C/svg%3E")}' +
      '.guru-id-logo{position:absolute;z-index:4;top:10px;left:10px;width:30px;height:30px;object-fit:contain;background:#fff;border-radius:7px;padding:2px}' +
      '.guru-id-school{position:relative;z-index:3;margin-left:35px;max-width:calc(100% - 40px);font-size:9px;line-height:1.2;font-weight:800;text-transform:uppercase;letter-spacing:.3px}.guru-id-school small{display:block;font-size:7px;margin-top:3px}' +
      '.guru-id-photo{position:absolute;z-index:1;left:0;right:0;bottom:0;width:100%;height:78%;object-fit:contain;object-position:center bottom;background:transparent;border:0;margin:0;mask-image:linear-gradient(to bottom,#000 0%,#000 82%,rgba(0,0,0,.88) 91%,rgba(0,0,0,.4) 97%,transparent 100%);-webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 82%,rgba(0,0,0,.88) 91%,rgba(0,0,0,.4) 97%,transparent 100%)}' +
      '.guru-id-photo-empty{background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(7,45,110,.55))}' +
      '.guru-id-name{position:absolute;z-index:3;right:8px;bottom:55px;max-height:66%;writing-mode:vertical-rl;transform:rotate(180deg);font-size:11px;font-weight:800;text-shadow:0 1px 4px #064078;overflow:hidden}' +
      '.guru-id-role{position:absolute;z-index:3;right:8px;bottom:10px;writing-mode:vertical-rl;transform:rotate(180deg);font-size:7px;font-weight:700;letter-spacing:.6px;text-transform:uppercase}' +
      '.guru-id-qr{position:absolute;z-index:5;left:10px;bottom:10px;background:#fff;border-radius:5px;padding:4px;line-height:0;box-shadow:0 2px 8px rgba(0,0,0,.2)}.guru-id-qr img,.guru-id-qr canvas{width:68px!important;height:68px!important;display:block}' +
      '.guru-id-nip{position:absolute;z-index:4;left:88px;bottom:12px;max-width:calc(100% - 100px);font-size:7px;font-weight:700;overflow-wrap:anywhere;text-shadow:0 1px 3px #064078}' +
      '@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.guru-id-card{box-shadow:none}}';
  }
  function buildGuruIdCardPrintWindow(guruList, title) {
    var list = (guruList || []).filter(function(g){ return guruIdCardData(g).nip && guruIdCardData(g).token; });
    if (!list.length) { appNotify('Tidak ada data guru dengan NIP/QR Token yang dapat dicetak.', 'warning'); return; }
    var profile = globalPrintSchoolProfile || {};
    var schoolName = String(profile['Nama Madrasah'] || 'MADRASAH ALIYAH DARUL AMIN');
    var logo = String(profile['Logo'] || (document.getElementById('profLogoBase64') || {}).value || '');
    var staging = document.createElement('div');
    staging.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;overflow:hidden';
    document.body.appendChild(staging);
    var items = list.map(function(g, i) {
      var d = guruIdCardData(g), qr = document.createElement('div');
      qr.id = 'guru-id-card-qr-' + i; staging.appendChild(qr);
      try { new QRCode(qr, {text:d.token, width:76, height:76, correctLevel:QRCode.CorrectLevel.M}); } catch(e) {}
      return {g:g, qr:qr};
    });
    window.setTimeout(function() {
      var cards = items.map(function(item) {
        var qrHtml = item.qr.innerHTML || '<div style="width:68px;height:68px;border:1px solid #111"></div>';
        return guruIdCardMarkup(item.g, logo, schoolName, qrHtml);
      }).join('');
      staging.remove();
      var w = window.open('', '_blank');
      if (!w) { appNotify('Jendela cetak diblokir browser. Izinkan pop-up untuk aplikasi ini.', 'error'); return; }
      w.document.open();
      w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + guruIdCardEscape(title) +
        '</title><style>' + guruIdCardPrintCss() + '</style></head><body><div class="guru-id-grid">' + cards +
        '</div><script>window.onload=function(){setTimeout(function(){window.print()},650)};<\/script></body></html>');
      w.document.close();
    }, 450);
  }
  function printGuruIdCard(nip) {
    var guru = (globalMasterData.guru || []).find(function(g){ return String(g[0]) === String(nip); });
    if (!guru) { appNotify('Data guru tidak ditemukan.', 'error'); return; }
    if (!guruIdCardData(guru).token) { appNotify('NIP/QR Token guru belum tersedia.', 'warning'); return; }
    buildGuruIdCardPrintWindow([guru], 'ID Card Guru - ' + (guru[1] || ''));
  }
  function printAllGuruIdCards() {
    var gurus = (globalMasterData.guru || []).slice();
    if (!gurus.length) { appNotify('Data guru kosong. Tidak ada ID Card untuk dicetak.', 'warning'); return; }
    var valid = gurus.filter(function(g){ return guruIdCardData(g).nip && guruIdCardData(g).token; });
    if (!valid.length) { appNotify('Tidak ada guru dengan NIP/QR Token yang valid.', 'warning'); return; }
    if (!window.confirm('Cetak ID Card untuk ' + valid.length + ' guru? Pastikan printer dan ukuran kertas sudah sesuai.')) return;
    buildGuruIdCardPrintWindow(valid, 'Cetak Semua ID Card Guru siMADA');
  }

  function showStudentIdCard(encodedNisn) {
    var nisn; try { nisn = decodeURIComponent(encodedNisn); } catch(e) { nisn = encodedNisn; }
    var s = (globalMasterData.siswa || []).find(function(x) { return String(x[0]) === String(nisn); });
    if (!s) return;
    var modal = document.getElementById('studentIdCardModal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'studentIdCardModal'; modal.className = 'modal fade'; modal.tabIndex = -1;
      modal.innerHTML = '<div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-header"><h5 class="modal-title">ID Card Siswa</h5><button class="btn-close" data-bs-dismiss="modal"></button></div><div class="modal-body"><div class="id-card-theme-picker d-flex flex-wrap justify-content-center gap-2 mb-3"><button type="button" class="id-card-theme-btn active" data-theme="blue" onclick=&quot;setStudentIdCardTheme(\'blue\')&quot;>🔵 Biru Modern</button><button type="button" class="id-card-theme-btn" data-theme="green" onclick=&quot;setStudentIdCardTheme(\'green\')&quot;>🟢 Hijau Elegan</button><button type="button" class="id-card-theme-btn" data-theme="purple" onclick=&quot;setStudentIdCardTheme(\'purple\')&quot;>🟣 Ungu Minimalis</button></div><div id="studentIdCardPrint" class="student-id-card theme-blue mx-auto"><div class="id-school-head"><img id="idCardSchoolLogo" class="id-school-logo" alt="Logo Madrasah"><div><div id="idCardSchoolName">MADRASAH ALIYAH DARUL AMIN</div><div class="opacity-75" style="font-size:8px;margin-top:3px">KARTU IDENTITAS SISWA</div></div></div><img id="idCardPhoto" class="id-student-photo" alt="Foto siswa"><div class="text-center"><div id="idCardName" class="id-student-name"></div><div class="id-student-tag">SISWA / SISWI</div></div><div class="id-card-bottom"><div class="id-meta"><div><b>NISN</b><br><span id="idCardNisn"></span></div><div style="margin-top:3px"><b>KELAS</b><br><span id="idCardKelas"></span></div></div><div class="id-qr"><div id="idCardQr"></div></div></div></div></div><div class="modal-footer"><button class="btn btn-primary" onclick="window.print()"><i class="bi bi-printer me-1"></i>Cetak ID Card</button></div></div></div>';
      document.body.appendChild(modal);
      modal.querySelectorAll('.id-card-theme-btn').forEach(function(btn) {
        btn.addEventListener('click', function() { setStudentIdCardTheme(btn.getAttribute('data-theme') || 'blue'); });
      });
    }
    var profile = globalPrintSchoolProfile || {};
    var schoolName = profile['Nama Madrasah'] || 'MADRASAH ALIYAH DARUL AMIN';
    document.getElementById('idCardSchoolName').textContent = schoolName;
    var logo = profile['Logo'] || document.getElementById('profLogoBase64')?.value || '';
    var logoEl = document.getElementById('idCardSchoolLogo');
    if (logo) { logoEl.src = logo; logoEl.style.display = 'block'; } else { logoEl.style.display = 'none'; }
    var photo = String(s[8] || '');
    var photoEl = document.getElementById('idCardPhoto');
    photoEl.src = photo || 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="220"><rect width="100%" height="100%" fill="#e2e8f0"/><circle cx="150" cy="78" r="43" fill="#94a3b8"/><path d="M55 220c8-58 42-83 95-83s87 25 95 83" fill="#94a3b8"/></svg>');
    document.getElementById('idCardName').textContent = s[1] || '';
    document.getElementById('idCardNisn').textContent = s[0] || '';
    document.getElementById('idCardKelas').textContent = s[2] || '-';
    var qr = document.getElementById('idCardQr'); qr.innerHTML = '';
    new QRCode(qr, {text: 'MASDA-' + String(s[0]), width: 68, height: 68, correctLevel: QRCode.CorrectLevel.M});
    setStudentIdCardTheme('blue');
    bootstrap.Modal.getOrCreateInstance(modal).show();
  }


  // ==========================================
  // PPDB UI
  // ==========================================
  var ppdbRows = [];
  var ppdbFieldMap = {
    noDaftar:'ppdbNoDaftar', tanggal:'ppdbTanggal', jalur:'ppdbJalur', nama:'ppdbNama', gender:'ppdbGender',
    nik:'ppdbNIK', nisn:'ppdbNISN', tempatLahir:'ppdbTempatLahir', tglLahir:'ppdbTglLahir', agama:'ppdbAgama',
    asalMadrasah:'ppdbAsalMadrasah', tahunLulus:'ppdbTahunLulus', pilihan:'ppdbPilihan', alamat:'ppdbAlamat',
    ayah:'ppdbAyah', ibu:'ppdbIbu', wali:'ppdbWali', hp:'ppdbHP', pekerjaan:'ppdbPekerjaan', status:'ppdbStatus', catatan:'ppdbCatatan'
  };
  function loadPPDB() {
    var body=document.getElementById('tblPPDBBody');
    if(body) body.innerHTML='<tr><td colspan="12" class="text-center text-muted py-4">Memuat data...</td></tr>';
    google.script.run.withSuccessHandler(function(rows){ppdbRows=Array.isArray(rows)?rows:[];renderPPDBTable();})
      .withFailureHandler(function(err){appNotify('Gagal memuat data PPDB: '+(err.message||err),'error');})
      .getDataPPDB();
  }
  function ppdbEscape(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function renderPPDBTable(){
    var body=document.getElementById('tblPPDBBody'); if(!body)return;
    var q=(document.getElementById('ppdbSearch')?.value||'').toLowerCase();
    var st=document.getElementById('ppdbFilterStatus')?.value||'';
    var rows=ppdbRows.filter(function(r){return (!st||r['Status']===st)&&(!q||[r['No. Pendaftaran'],r['Nama Lengkap'],r['NIK'],r['NISN']].join(' ').toLowerCase().includes(q));});
    document.getElementById('ppdbTotal').textContent=rows.length+' pendaftar';
    if(!rows.length){body.innerHTML='<tr><td colspan="12" class="text-center text-muted py-4">Belum ada data PPDB yang sesuai.</td></tr>';return;}
    body.innerHTML=rows.map(function(r,i){var id=ppdbEscape(r.ID), status=ppdbEscape(r.Status);
      var ortu=r['Nama Wali']||r['Nama Ayah']||r['Nama Ibu']||'-';
      var ttl=[r['Tempat Lahir'],r['Tanggal Lahir']].filter(Boolean).join(', ');
      return `<tr><td>${i+1}</td><td>${ppdbEscape(r['No. Pendaftaran'])}</td><td class="fw-semibold">${ppdbEscape(r['Nama Lengkap'])}</td><td>${ppdbEscape(r.NIK)}</td><td>${ppdbEscape(r.NISN)}</td><td>${ppdbEscape(r['Jenis Kelamin'])}</td><td>${ppdbEscape(ttl)}</td><td>${ppdbEscape(r['Asal Madrasah'])}</td><td>${ppdbEscape(ortu)}</td><td>${ppdbEscape(r['No. HP Orang Tua/Wali'])}</td><td><span class="badge ${status==='Diterima'||status==='Daftar Ulang'?'text-bg-success':status==='Ditolak'?'text-bg-danger':'text-bg-warning'}">${status}</span></td><td class="text-nowrap no-print"><button class="btn btn-sm btn-outline-primary me-1" onclick="editPPDB('${id}')"><i class="bi bi-pencil"></i></button><button class="btn btn-sm btn-outline-danger" onclick="deletePPDB('${id}')"><i class="bi bi-trash"></i></button></td></tr>`;
    }).join('');
  }
  var ppdbPublicMode = false;
  var ppdbEditingMode = false;
  function openPublicPPDBForm(){
    ppdbEditingMode = false;
    openPPDBForm();
    ppdbPublicMode = true;
    document.getElementById('ppdbModalTitle').textContent='Formulir Pendaftaran Siswa Baru';
    document.getElementById('btnSavePPDB').textContent='Kirim Pendaftaran';
    document.getElementById('ppdbId').value='';
    ['ppdbNoDaftar','ppdbStatus','ppdbCatatan'].forEach(function(id){var el=document.getElementById(id);if(el)el.closest('.col-md-4,.col-md-8')?.classList.add('d-none');});
  }
  function openPPDBForm(id){
    ppdbPublicMode = false;
    ppdbEditingMode = !!id;
    var form=document.getElementById('formPPDB');form.reset();document.getElementById('ppdbId').value='';
    /* Saat verifikasi/edit, data lama yang belum lengkap tetap boleh disimpan. */
    ['ppdbTanggal','ppdbNama','ppdbAsalMadrasah'].forEach(function(fid){var field=document.getElementById(fid);if(field)field.required=!ppdbEditingMode;});
    document.querySelectorAll('#formPPDB .d-none').forEach(function(el){if(el.classList.contains('col-md-4')||el.classList.contains('col-md-8'))el.classList.remove('d-none');});
    document.getElementById('btnSavePPDB').textContent=id?'Simpan Perubahan':'Simpan Pendaftaran';
    document.getElementById('btnSavePPDB').classList.remove('btn-success');document.getElementById('btnSavePPDB').classList.add('btn-primary');
    document.getElementById('ppdbModalTitle').textContent=id?'Edit / Verifikasi Data PPDB':'Tambah Data PPDB';
    document.getElementById('ppdbTanggal').value=new Date().toISOString().slice(0,10);
    document.getElementById('ppdbAgama').value='Islam';
    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalPPDB')).show();
  }
  function editPPDB(id){
    var r=ppdbRows.find(function(x){return String(x.ID)===String(id);});if(!r)return;
    openPPDBForm(id);document.getElementById('ppdbId').value=r.ID;
    var map={noDaftar:'No. Pendaftaran',tanggal:'Tanggal Pendaftaran',jalur:'Jalur Pendaftaran',nama:'Nama Lengkap',gender:'Jenis Kelamin',nik:'NIK',nisn:'NISN',tempatLahir:'Tempat Lahir',tglLahir:'Tanggal Lahir',agama:'Agama',asalMadrasah:'Asal Madrasah',tahunLulus:'Tahun Lulus',pilihan:'Pilihan Kelas/Jurusan',alamat:'Alamat',ayah:'Nama Ayah',ibu:'Nama Ibu',wali:'Nama Wali',hp:'No. HP Orang Tua/Wali',pekerjaan:'Pekerjaan Orang Tua',status:'Status',catatan:'Catatan'};
    Object.keys(map).forEach(function(k){var el=document.getElementById(ppdbFieldMap[k]);if(el)el.value=r[map[k]]||'';});
    document.getElementById('ppdbModalTitle').textContent='Edit Data PPDB';
  }
  function savePPDB(e){
    if(e)e.preventDefault();
    var publicMode=ppdbPublicMode, editingMode=ppdbEditingMode;
    var data={id:publicMode?'':document.getElementById('ppdbId').value};
    Object.keys(ppdbFieldMap).forEach(function(k){var el=document.getElementById(ppdbFieldMap[k]);data[k]=el?el.value:'';});
    if(!String(data.nama||'').trim()){appNotify('Nama lengkap wajib diisi.','warning');var n=document.getElementById('ppdbNama');if(n)n.focus();return;}
    var btn=document.getElementById('btnSavePPDB');
    var originalText=btn.textContent;btn.disabled=true;btn.textContent='Menyimpan...';
    var runner=google.script.run.withSuccessHandler(function(res){
      btn.disabled=false;btn.textContent=originalText;
      if(!res||res.success===false){appNotify((res&&res.message)||'Data PPDB belum berhasil disimpan.','error');return;}
      bootstrap.Modal.getOrCreateInstance(document.getElementById('modalPPDB')).hide();
      appNotify(res.message||'Data PPDB berhasil disimpan.','success');
      if(!publicMode)loadPPDB();
      ppdbPublicMode=false;ppdbEditingMode=false;
      ['ppdbTanggal','ppdbNama','ppdbAsalMadrasah'].forEach(function(fid){var field=document.getElementById(fid);if(field)field.required=true;});
    }).withFailureHandler(function(err){
      btn.disabled=false;btn.textContent=originalText;
      appNotify('Gagal menyimpan PPDB: '+(err&&err.message?err.message:err),'error');
    });
    if(publicMode) runner.kirimPPDBPublik(data); else runner.simpanPPDB(data);
  }
  function previewPengumumanImage(e){
    var f=e.target.files&&e.target.files[0];if(!f)return;
    if(f.size>3500000){appNotify('Ukuran gambar maksimal sekitar 3,5 MB.','warning');e.target.value='';return;}
    var reader=new FileReader();reader.onload=function(ev){document.getElementById('pengumumanImageBase64').value=ev.target.result;var img=document.getElementById('pengumumanPreview');img.src=ev.target.result;img.classList.remove('d-none');};reader.readAsDataURL(f);
  }
  function resetPengumumanForm(){['pengumumanId','pengumumanJudul','pengumumanIsi','pengumumanImageBase64'].forEach(function(id){document.getElementById(id).value='';});document.getElementById('pengumumanStatus').value='Publik';document.getElementById('pengumumanGambar').value='';document.getElementById('pengumumanPreview').classList.add('d-none');}
  function savePengumuman(){
    var data={id:document.getElementById('pengumumanId').value,judul:document.getElementById('pengumumanJudul').value,isi:document.getElementById('pengumumanIsi').value,status:document.getElementById('pengumumanStatus').value,imageBase64:document.getElementById('pengumumanImageBase64').value};
    google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Tersimpan','success');resetPengumumanForm();loadPengumuman();})
      .withFailureHandler(function(e){appNotify('Gagal menyimpan pengumuman: '+(e.message||e),'error');}).simpanPengumuman(data);
  }
  function loadPengumuman(){
    google.script.run.withSuccessHandler(function(rows){renderPengumuman(rows||[]);}).withFailureHandler(function(e){appNotify('Gagal memuat pengumuman: '+(e.message||e),'error');}).getPengumuman(false);
  }
  function renderPengumuman(rows){
    var box=document.getElementById('pengumumanCards');if(!box)return;
    box.innerHTML=rows.map(function(r){return '<div class="col-md-6"><div class="card h-100 border-0 shadow-sm rounded-4 overflow-hidden">'+(r['URL Gambar']?'<img src="'+ppdbEscape(r['URL Gambar'])+'" class="card-img-top" style="max-height:220px;object-fit:cover" alt="Gambar pengumuman">':'')+'<div class="card-body"><span class="badge '+(r.Status==='Publik'?'text-bg-success':'text-bg-secondary')+'">'+ppdbEscape(r.Status)+'</span><h5 class="mt-2">'+ppdbEscape(r.Judul)+'</h5><p style="white-space:pre-wrap">'+ppdbEscape(r['Isi Pengumuman'])+'</p><div class="d-flex gap-2"><button class="btn btn-sm btn-outline-primary" onclick="editPengumuman(\''+ppdbEscape(r.ID)+'\')">Edit</button><button class="btn btn-sm btn-outline-danger" onclick="deletePengumuman(\''+ppdbEscape(r.ID)+'\')">Hapus</button></div></div></div></div>';}).join('')||'<div class="col-12 text-muted">Belum ada pengumuman.</div>';
  }
  function editPengumuman(id){google.script.run.withSuccessHandler(function(rows){var r=(rows||[]).find(function(x){return String(x.ID)===String(id);});if(!r)return;document.getElementById('pengumumanId').value=r.ID;document.getElementById('pengumumanJudul').value=r.Judul;document.getElementById('pengumumanIsi').value=r['Isi Pengumuman'];document.getElementById('pengumumanStatus').value=r.Status;document.getElementById('pengumumanImageBase64').value='';document.getElementById('pengumumanPreview').classList.toggle('d-none',!r['URL Gambar']);if(r['URL Gambar'])document.getElementById('pengumumanPreview').src=r['URL Gambar'];window.scrollTo({top:0,behavior:'smooth'});}).getPengumuman(false);}
  function deletePengumuman(id){if(!confirm('Hapus pengumuman ini?'))return;google.script.run.withSuccessHandler(function(r){appNotify(r.message||'Dihapus','success');loadPengumuman();}).withFailureHandler(function(e){appNotify('Gagal menghapus: '+e.message,'error');}).hapusPengumuman(id);}
  function loadPublicAnnouncements(){var box=document.getElementById('publicAnnouncementList');if(!box)return;google.script.run.withSuccessHandler(function(rows){box.innerHTML=(rows||[]).slice(0,3).map(function(r){return '<div class="border rounded-3 p-2 mb-2 text-start bg-light">'+(r['URL Gambar']?'<img src="'+ppdbEscape(r['URL Gambar'])+'" class="img-fluid rounded mb-2" style="max-height:120px;object-fit:cover">':'')+'<strong class="d-block">'+ppdbEscape(r.Judul)+'</strong><small style="white-space:pre-wrap">'+ppdbEscape(r['Isi Pengumuman'])+'</small></div>';}).join('');}).getPengumuman(true);}
  function deletePPDB(id){
    if(!confirm('Hapus data pendaftaran PPDB ini?'))return;
    google.script.run.withSuccessHandler(function(res){appNotify(res.message||'Selesai',res.success?'success':'error');loadPPDB();})
      .withFailureHandler(function(err){appNotify('Gagal menghapus data: '+(err.message||err),'error');}).hapusPPDB(id);
  }
  function getPPDBExportRows(){
    return ppdbRows.map(function(r){return ['No. Pendaftaran','Tanggal Pendaftaran','Jalur Pendaftaran','Nama Lengkap','Jenis Kelamin','NIK','NISN','Tempat Lahir','Tanggal Lahir','Agama','Asal Madrasah','Tahun Lulus','Pilihan Kelas/Jurusan','Alamat','Nama Ayah','Nama Ibu','Nama Wali','No. HP Orang Tua/Wali','Pekerjaan Orang Tua','Status','Catatan'].map(function(k){return r[k]||'';});});
  }
  function exportPPDBExcel(){
    if(!window.XLSX){appNotify('Library Excel belum tersedia.','error');return;}
    var headers=['No. Pendaftaran','Tanggal Pendaftaran','Jalur Pendaftaran','Nama Lengkap','Jenis Kelamin','NIK','NISN','Tempat Lahir','Tanggal Lahir','Agama','Asal Madrasah','Tahun Lulus','Pilihan Kelas/Jurusan','Alamat','Nama Ayah','Nama Ibu','Nama Wali','No. HP Orang Tua/Wali','Pekerjaan Orang Tua','Status','Catatan'];
    var data=[headers].concat(getPPDBExportRows()),ws=XLSX.utils.aoa_to_sheet(data),wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Data PPDB');XLSX.writeFile(wb,'Data_PPDB_Si_MasDA.xlsx');
  }
  function exportPPDBPDF(){
    if(!window.jspdf||!window.jspdf.jsPDF){appNotify('Library PDF belum tersedia.','error');return;}
    var doc=new jspdf.jsPDF({orientation:'landscape',unit:'mm',format:'a3'});doc.setFontSize(15);doc.text('DATA PENERIMAAN PESERTA DIDIK BARU (PPDB)',14,15);
    doc.setFontSize(9);doc.text('siMADA — Sistem Manajemen MAS Darul Amin',14,21);
    var headers=['No. Pendaftaran','Tanggal','Nama Lengkap','NIK','NISN','JK','Asal Madrasah','Orang Tua/Wali','No. HP','Status'];
    var rows=ppdbRows.map(function(r){return [r['No. Pendaftaran'],r['Tanggal Pendaftaran'],r['Nama Lengkap'],r.NIK,r.NISN,r['Jenis Kelamin'],r['Asal Madrasah'],r['Nama Wali']||r['Nama Ayah']||r['Nama Ibu'],r['No. HP Orang Tua/Wali'],r.Status];});
    doc.autoTable({head:[headers],body:rows,startY:26,styles:{fontSize:7,cellPadding:2},headStyles:{fillColor:[30,64,175]},margin:{left:10,right:10}});
    doc.save('Data_PPDB_Si_MasDA.pdf');
  }

