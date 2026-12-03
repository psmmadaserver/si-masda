
// PWA siMADA: registrasi service worker dan alur instalasi Android.
(function () {
  'use strict';
  var deferredInstallPrompt = null;
  var installButton = document.getElementById('pwaInstallButton');
  function isStandalone() { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }
  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault(); deferredInstallPrompt = event;
    if (installButton) installButton.classList.remove('d-none');
  });
  window.addEventListener('appinstalled', function () {
    deferredInstallPrompt = null;
    if (installButton) installButton.classList.add('d-none');
    if (typeof appNotify === 'function') appNotify('siMADA berhasil dipasang pada perangkat.', 'success');
  });
  window.installSiMADAApp = async function () {
    if (isStandalone()) { if (typeof appNotify === 'function') appNotify('siMADA sudah berjalan sebagai aplikasi.', 'info'); return; }
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try { await deferredInstallPrompt.userChoice; } catch (e) {}
      deferredInstallPrompt = null; return;
    }
    var msg = 'Untuk memasang siMADA: buka menu browser (⋮), lalu pilih “Tambahkan ke layar utama” atau “Install app”. Pastikan aplikasi dibuka melalui alamat HTTPS.';
    if (typeof appNotify === 'function') appNotify(msg, 'info'); else window.alert(msg);
  };
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/service-worker.js', { scope:'/' })
        .then(function (registration) { console.info('[siMADA PWA] Service worker aktif:', registration.scope); })
        .catch(function (error) { console.warn('[siMADA PWA] Registrasi service worker gagal:', error); });
    }, { once:true });
  }
  if (installButton && isStandalone()) installButton.classList.add('d-none');
})();
