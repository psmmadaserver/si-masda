
/* siMADA hotfix: fungsi scanner QR Guru dipasang pada window secara global.
   Pada versi sebelumnya blok fungsi scanner ikut tertelan template literal
   cetak ID Card Siswa sehingga onclick tombol tidak pernah menemukan fungsi. */
(function () {
  var scannerInstance = null;
  var starting = false;
  var busy = false;

  function status(message, type) {
    var el = document.getElementById('guruQrStatus');
    if (!el) return;
    el.className = 'alert mt-3 mb-0 ' + (type === 'error' ? 'alert-danger' : type === 'success' ? 'alert-success' : 'alert-info');
    el.textContent = message;
    el.classList.remove('d-none');
  }

  window.stopGuruQrScanner = async function () {
    var current = scannerInstance;
    scannerInstance = null;
    if (current) {
      try {
        // Html5Qrcode memakai isScanning sebagai PROPERTY boolean, bukan method.
        // Tetap dukung method untuk kompatibilitas dengan versi library lain.
        var scanning = typeof current.isScanning === 'function'
          ? current.isScanning()
          : current.isScanning === true;
        if (scanning && typeof current.stop === 'function') await current.stop();
      } catch (e) {
        console.warn('[siMADA QR Guru] Gagal menghentikan kamera:', e);
      }
      try { if (typeof current.clear === 'function') current.clear(); } catch (e) {}
    }
    starting = false;
    var target = document.getElementById('guruQrReader');
    if (target) {
      target.querySelectorAll('video').forEach(function (video) {
        try { var stream = video.srcObject; if (stream && stream.getTracks) stream.getTracks().forEach(function (track) { track.stop(); }); } catch (e) {}
        try { video.pause(); video.srcObject = null; } catch (e) {}
      });
    }
    status('Kamera berhasil dimatikan.', 'success');
  };

  window.updateGuruQrMode = function () {
    var jenis = document.getElementById('guruQrJenis');
    var statusSelect = document.getElementById('guruQrStatusSelect');
    var wrap = document.getElementById('guruQrStatusWrap');
    var leave = document.getElementById('guruLeaveInline');
    var scan = document.getElementById('guruQrScannerArea');
    var pulang = jenis && jenis.value === 'pulang';
    var izin = !pulang && statusSelect && statusSelect.value !== 'Hadir';
    if (wrap) wrap.classList.toggle('d-none', !!pulang);
    if (leave) leave.classList.toggle('d-none', !izin);
    if (scan) scan.classList.toggle('d-none', !!izin);
    if (izin) {
      var leaveStatus = document.getElementById('guruLeaveStatus');
      if (leaveStatus) leaveStatus.value = statusSelect.value;
      window.stopGuruQrScanner();
    }
  };

  window.startGuruQrScanner = async function () {
    if (starting || busy) return;
    var target = document.getElementById('guruQrReader');
    if (!target) { status('Area kamera QR Guru tidak ditemukan. Muat ulang halaman lalu coba kembali.', 'error'); return; }
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      status('Kamera membutuhkan alamat HTTPS dan izin kamera browser. Buka aplikasi melalui URL HTTPS.', 'error');
      return;
    }
    if (typeof window.Html5Qrcode !== 'function') {
      status('Library pemindai belum termuat. Periksa koneksi internet, lalu muat ulang aplikasi.', 'error');
      return;
    }

    starting = true;
    status('Menghubungkan kamera… Mohon izinkan akses kamera jika diminta browser.');
    try {
      await window.stopGuruQrScanner();
      target.innerHTML = '';

      // Minta izin kamera secara langsung. Stream sementara langsung dilepas
      // sebelum Html5Qrcode mengambil alih perangkat.
      var permissionStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } }
      });
      permissionStream.getTracks().forEach(function (track) { track.stop(); });

      var cameras = await window.Html5Qrcode.getCameras();
      if (!cameras || !cameras.length) throw new Error('Browser tidak menemukan kamera pada perangkat ini.');
      var camera = cameras.find(function (item) {
        return /back|rear|environment|belakang/i.test(item.label || '');
      }) || cameras[cameras.length - 1];

      var formats = [];
      if (window.Html5QrcodeSupportedFormats) {
        ['QR_CODE', 'CODE_128', 'CODE_39', 'CODE_93', 'CODABAR', 'EAN_13', 'EAN_8', 'ITF'].forEach(function (key) {
          var value = window.Html5QrcodeSupportedFormats[key];
          if (typeof value === 'number') formats.push(value);
        });
      }
      var options = formats.length ? { formatsToSupport: formats, verbose: false } : { verbose: false };
      var scanner = new window.Html5Qrcode('guruQrReader', options);
      scannerInstance = scanner;

      await scanner.start(
        camera.id,
        {
          fps: 10,
          qrbox: function (width, height) {
            var side = Math.floor(Math.min(width, height) * 0.72);
            return { width: side, height: side };
          },
          aspectRatio: 1,
          disableFlip: false
        },
        function (decodedText) {
          if (busy) return;
          busy = true;
          status('QR terbaca. Memproses absensi dan lokasi GPS…');
          window.stopGuruQrScanner().then(function () {
            window.submitGuruQrAttendance(decodedText);
          });
        },
        function () {}
      );
      starting = false;
      status('Kamera aktif. Arahkan QR/barcode pada kartu guru ke kotak pemindai.', 'success');
    } catch (error) {
      var failedScanner = scannerInstance;
      scannerInstance = null;
      if (failedScanner) {
        try { if (typeof failedScanner.isScanning !== 'function' || failedScanner.isScanning()) await failedScanner.stop(); } catch (e) {}
        try { failedScanner.clear(); } catch (e) {}
      }
      starting = false;
      var message = error && error.message ? error.message : String(error || 'Kesalahan tidak diketahui');
      status('Kamera tidak dapat diaktifkan: ' + message + '. Periksa izin kamera browser dan tutup aplikasi lain yang sedang memakai kamera.', 'error');
      console.error('[siMADA QR Guru] Kamera gagal:', error);
    }
  };

  window.submitGuruQrAttendance = function (qrToken) {
    status('Memeriksa QR dan mengambil lokasi GPS…');
    if (!navigator.geolocation) {
      status('Browser tidak mendukung GPS.', 'error');
      busy = false;
      return;
    }
    navigator.geolocation.getCurrentPosition(function (position) {
      if (!window.google || !google.script || !google.script.run) {
        status('Koneksi layanan absensi tidak tersedia. Muat ulang aplikasi dan coba kembali.', 'error');
        busy = false;
        return;
      }
      google.script.run
        .withSuccessHandler(function (result) {
          result = result || {};
          var waMessage = result.whatsapp && result.whatsapp.success
            ? 'Notifikasi WhatsApp terkirim.'
            : 'Absensi diproses; notifikasi WhatsApp belum terkirim.';
          status((result.message || 'Absensi berhasil diproses.') + ' ' + (result.nama || '') + ' ' + (result.waktu || '') + '. ' + waMessage, result.success === false ? 'error' : 'success');
          busy = false;
          if (typeof window.loadJurnalData === 'function') window.loadJurnalData();
          if (typeof window.loadRekapStatusKehadiranGuru === 'function') window.loadRekapStatusKehadiranGuru();
        })
        .withFailureHandler(function (error) {
          status(error && error.message ? error.message : 'Absensi gagal disimpan.', 'error');
          busy = false;
        })
        .catatAbsensiGuruQr({
          qrToken: qrToken,
          jenis: (document.getElementById('guruQrJenis') || {}).value || 'masuk',
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
    }, function (error) {
      status('Lokasi GPS gagal diperoleh: ' + (error && error.message ? error.message : 'izin lokasi belum diberikan') + '.', 'error');
      busy = false;
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  };
})();

