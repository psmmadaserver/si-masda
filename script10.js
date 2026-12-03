document.addEventListener("DOMContentLoaded", function(){
  try { loadPublicHomeMenu(); } catch(e) {}
  try { loadPublicHomeFeaturedAnnouncement(); } catch(e) {}
});
  // ==========================================
  // HALAMAN AWAL PUBLIK DAN PILIHAN MENU
  // ==========================================
  var PUBLIC_HOME_MENU_DEFS = [
    {key:'ppdb',label:'PPDB',fullLabel:'Pendaftaran Siswa Baru',desc:'Informasi dan formulir pendaftaran peserta didik baru.',icon:'bi-mortarboard',action:'ppdb'},
    {key:'pengumuman',label:'Pengumuman',fullLabel:'Pengumuman',desc:'Informasi dan pemberitahuan terbaru dari Madrasah.',icon:'bi-megaphone',action:'pengumuman'},
    {key:'absensiQr',label:'Absensi QR',fullLabel:'Absensi QR Siswa',desc:'Akses layanan absensi masuk dan pulang siswa.',icon:'bi-qr-code-scan',action:'absensiQr'},
    {key:'profil',label:'Profil Madrasah',fullLabel:'Profil Madrasah',desc:'Informasi identitas dan profil Madrasah.',icon:'bi-building',action:'profil'},
    {key:'struktur',label:'Struktur',fullLabel:'Struktur Organisasi',desc:'Lihat struktur organisasi Madrasah.',icon:'bi-diagram-3',action:'struktur'},
    {key:'dashboard',label:'Dashboard',fullLabel:'Dashboard',desc:'Ringkasan data dan aktivitas Madrasah.',icon:'bi-grid-1x2',action:'login'},
    {key:'master',label:'Data Master',fullLabel:'Data Master',desc:'Pengelolaan data dasar Madrasah.',icon:'bi-database',action:'login'},
    {key:'hariEfektif',label:'Hari Efektif',fullLabel:'Hari Efektif',desc:'Kalender dan hari efektif pembelajaran.',icon:'bi-calendar2-week',action:'login'},
    {key:'jurnal',label:'Jurnal Guru',fullLabel:'Jurnal Guru',desc:'Layanan pencatatan jurnal kegiatan guru.',icon:'bi-journal-text',action:'login'},
    {key:'honor',label:'Honor Guru',fullLabel:'Honor Guru',desc:'Informasi dan pengelolaan honor guru.',icon:'bi-wallet2',action:'login'},
    {key:'absensi',label:'Absensi',fullLabel:'Absensi Pelajaran',desc:'Pengelolaan kehadiran pembelajaran.',icon:'bi-calendar-check',action:'login'},
    {key:'absensiPembiasaan',label:'Pembiasaan',fullLabel:'Absensi Pembiasaan',desc:'Pencatatan pembiasaan sholat siswa.',icon:'bi-moon-stars',action:'login'},
    {key:'kesiswaan',label:'Kesiswaan',fullLabel:'Kesiswaan',desc:'Layanan administrasi kesiswaan.',icon:'bi-person-badge',action:'login'},
    {key:'sarpras',label:'Sarpras',fullLabel:'Sarana & Prasarana',desc:'Informasi inventaris dan fasilitas Madrasah.',icon:'bi-box-seam',action:'login'},
    {key:'website',label:'Website',fullLabel:'Link Terkait',desc:'Tautan dan sumber informasi Madrasah.',icon:'bi-globe',action:'login'},
    {key:'whatsapp',label:'WhatsApp',fullLabel:'WhatsApp Gateway',desc:'Pengelolaan notifikasi WhatsApp Madrasah.',icon:'bi-whatsapp',action:'login'},
    {key:'pengaturan',label:'Pengaturan',fullLabel:'Pengaturan User',desc:'Pengaturan pengguna dan hak akses.',icon:'bi-gear',action:'login'}
  ];
  var publicHomeSelectedMenus = [];
  function loadPublicHomeMenu(){
    if(!(window.google&&google.script&&google.script.run))return;
    google.script.run.withSuccessHandler(function(cfg){
      publicHomeSelectedMenus=cfg&&Array.isArray(cfg.menus)?cfg.menus:[];
      renderPublicHomeMenu();renderPublicHomeMenuSettings();
    }).withFailureHandler(function(){publicHomeSelectedMenus=[];renderPublicHomeMenu();renderPublicHomeMenuSettings();}).getPublicHomeMenuConfig();
    google.script.run.withSuccessHandler(function(p){
      p=p||{};var name=String(p['Nama Madrasah']||'MAS DARUL AMIN');
      ['homeSchoolName','homeFooterSchoolName','homeWelcomeSchoolName'].forEach(function(id){var el=document.getElementById(id);if(el)el.textContent=name;});
      var phone=String(p['No. Handphone']||p['No. HP']||p['No HP']||p['No. Telepon']||p['Telepon']||'').trim();
      var email=String(p['Email']||p['Email Madrasah']||'').trim();
      var phoneEl=document.getElementById('homeSchoolPhone'),phoneWrap=document.getElementById('homePhoneWrap');
      var emailEl=document.getElementById('homeSchoolEmail'),emailWrap=document.getElementById('homeEmailWrap');
      if(phoneEl)phoneEl.textContent=phone;if(phoneWrap)phoneWrap.style.display=phone?'':'none';
      if(emailEl)emailEl.textContent=email;if(emailWrap)emailWrap.style.display=email?'':'none';
      if(p['Logo']){var src=String(p['Logo']).replace(/"/g,'&quot;');var logo=document.getElementById('homeLogoContainer');if(logo)logo.innerHTML='<img src="'+src+'" alt="Logo Madrasah">';var watermark=document.getElementById('homeHeroLogoWatermark');if(watermark)watermark.innerHTML='<img src="'+src+'" alt="Logo Madrasah">';var loginBrand=document.getElementById('loginBrandLogo');if(loginBrand)loginBrand.src=src;}
    }).getProfil();
  }
  function renderPublicHomeMenu(){
    var nav=document.getElementById('publicHomeNavLinks');if(!nav)return;
    var selected=PUBLIC_HOME_MENU_DEFS.filter(function(m){return publicHomeSelectedMenus.indexOf(m.key)>=0;});
    nav.innerHTML=selected.map(function(m){return '<a href="#publicHomeDynamicContent" data-home-menu="'+m.key+'" title="'+escapeHtml(m.fullLabel)+'">'+escapeHtml(m.label)+'</a>';}).join('');
    nav.querySelectorAll('[data-home-menu]').forEach(function(link){link.addEventListener('click',function(ev){ev.preventDefault();openPublicHomeService(link.getAttribute('data-home-menu'));});});
    var cta=document.getElementById('publicHomePPDBCta');if(cta)cta.style.display=publicHomeSelectedMenus.indexOf('ppdb')>=0?'':'none';
  }
  function renderPublicHomeMenuSettings(){
    var box=document.getElementById('publicHomeMenuSettings');if(!box)return;
    box.innerHTML=PUBLIC_HOME_MENU_DEFS.map(function(m){var checked=publicHomeSelectedMenus.indexOf(m.key)>=0?' checked':'';return '<div class="col-12 col-md-6 col-xl-4"><label class="border rounded-3 p-3 d-flex align-items-start gap-2 h-100"><input class="form-check-input mt-1 public-home-menu-check" type="checkbox" value="'+m.key+'"'+checked+'><span><strong class="d-block">'+escapeHtml(m.fullLabel)+'</strong><small class="text-muted">'+escapeHtml(m.desc)+'</small></span></label></div>';}).join('');
  }
  function savePublicHomeMenu(){
    var boxes=document.querySelectorAll('.public-home-menu-check:checked');var menus=Array.from(boxes).map(function(el){return el.value;});
    google.script.run.withSuccessHandler(function(r){publicHomeSelectedMenus=menus;renderPublicHomeMenu();appNotify((r&&r.message)||'Tampilan halaman awal berhasil disimpan.','success');}).withFailureHandler(function(e){appNotify('Gagal menyimpan tampilan halaman awal: '+(e.message||e),'error');}).savePublicHomeMenuConfig(menus,masdaGetSessionToken_());
  }
  function showLoginPage(type){var home=document.getElementById('publicHomePage'),login=document.getElementById('loginPage'),main=document.getElementById('mainApp');if(main)main.classList.add('d-none');if(home)home.classList.remove('d-none');if(login){login.classList.remove('d-none');login.classList.remove('login-student-mode','login-admin-mode');login.classList.add(type==='student'?'login-student-mode':'login-admin-mode');}var badge=document.getElementById('loginPortalBadge');if(badge)badge.innerHTML=type==='student'?'<i class="bi bi-mortarboard me-1"></i>Portal Siswa':'<i class="bi bi-shield-check me-1"></i>Portal Guru &amp; Staf';var alertBox=document.getElementById('loginAlert');if(alertBox)alertBox.innerHTML='';var menu=document.getElementById('publicHomeLoginMenu');if(menu)menu.classList.add('d-none');window.scrollTo({top:0,behavior:'smooth'});}
  function backToPublicHome(){var home=document.getElementById('publicHomePage'),login=document.getElementById('loginPage'),main=document.getElementById('mainApp');if(main)main.classList.add('d-none');if(login){login.classList.remove('d-none');login.classList.remove('login-student-mode','login-admin-mode');login.classList.add('login-admin-mode');}if(home)home.classList.remove('d-none');closePublicHomeContent();window.scrollTo({top:0,behavior:'smooth'});}
  function togglePublicHomeLoginMenu(){var menu=document.getElementById('publicHomeLoginMenu'),btn=document.getElementById('publicHomeLoginToggle');if(!menu)return;var opening=menu.classList.contains('d-none');menu.classList.toggle('d-none',!opening);if(btn)btn.setAttribute('aria-expanded',opening?'true':'false');}
  function showPublicHomeLogin(type){showLoginPage(type==='student'?'student':'admin');var toggle=document.getElementById('publicHomeLoginToggle');if(toggle)toggle.setAttribute('aria-expanded','false');if(type==='student'){setTimeout(function(){var f=document.getElementById('studentLoginNisn');if(f)f.focus();},120);}else{var u=document.getElementById('loginUser');if(u)u.focus();}}
  function publicHomeSlide(direction){var dots=document.querySelectorAll('.public-home-slide-dots span');if(!dots.length)return;var active=0;dots.forEach(function(d,i){if(d.style.backgroundColor==='rgb(255, 212, 59)')active=i;});var next=(active+(direction<0?dots.length-1:1))%dots.length;dots.forEach(function(d,i){d.style.width=i===next?'22px':'7px';d.style.background=i===next?'#ffd43b':'#ffffff65';});}
  function loadPublicHomeFeaturedAnnouncement(){
    var copy=document.getElementById('publicHomeFeaturedAnnouncement'),imageBox=document.getElementById('publicHomeFeaturedImage');
    if(!copy||!imageBox||!(window.google&&google.script&&google.script.run))return;
    google.script.run.withSuccessHandler(function(rows){
      rows=Array.isArray(rows)?rows:[];
      if(!rows.length){copy.innerHTML='<span class="public-home-eyebrow"><i class="bi bi-megaphone-fill me-1"></i> PENGUMUMAN Madrasah</span><h1>Belum ada <span>Pengumuman</span></h1><p class="hero-quote">Belum ada pengumuman yang dipublikasikan oleh Madrasah.</p><p class="hero-description">Silakan kunjungi kembali halaman ini untuk melihat informasi terbaru dari MAS Darul Amin.</p>';imageBox.innerHTML='<div class="featured-image-placeholder"><i class="bi bi-megaphone"></i></div>';return;}
      var r=rows[0]||{},title=String(r.Judul||'Pengumuman Madrasah'),content=String(r['Isi Pengumuman']||'');
      copy.innerHTML='<span class="public-home-eyebrow"><i class="bi bi-megaphone-fill me-1"></i> PENGUMUMAN Madrasah</span><h1>'+ppdbEscape(title)+'</h1><p class="featured-announcement-title">Informasi resmi MAS Darul Amin</p><p class="featured-announcement-body">'+ppdbEscape(content)+'</p>';
      if(r['URL Gambar']){imageBox.innerHTML='<img src="'+ppdbEscape(r['URL Gambar'])+'" alt="Gambar pengumuman">';var im=imageBox.querySelector('img');if(im)im.onerror=function(){imageBox.innerHTML='<div class="featured-image-placeholder"><i class="bi bi-megaphone"></i></div>';};}
      else imageBox.innerHTML='<div class="featured-image-placeholder"><i class="bi bi-megaphone"></i></div>';
    }).withFailureHandler(function(){copy.innerHTML='<span class="public-home-eyebrow"><i class="bi bi-megaphone-fill me-1"></i> PENGUMUMAN Madrasah</span><h1>Pengumuman <span>Madrasah</span></h1><p class="hero-quote">Pengumuman belum dapat dimuat saat ini.</p><p class="hero-description">Silakan coba kembali beberapa saat lagi.</p>';imageBox.innerHTML='<div class="featured-image-placeholder"><i class="bi bi-megaphone"></i></div>';}).getPengumuman(true);
  }
  function closePublicHomeContent(){var area=document.getElementById('publicHomeDynamicContent'),body=document.getElementById('publicHomeContentBody');if(area)area.classList.add('d-none');if(body)body.innerHTML='';}
  function openPublicHomeService(key){
    if(publicHomeSelectedMenus.indexOf(key)<0)return;
    if(key==='ppdb'){openPublicPPDBForm();return;}
    if(key==='absensiQr'){showLoginPage('admin');startLoginQrScanner();return;}
    if(key==='pengumuman'){
      var area=document.getElementById('publicHomeDynamicContent'),body=document.getElementById('publicHomeContentBody');if(!area||!body)return;
      area.classList.remove('d-none');body.innerHTML='<h2><i class="bi bi-megaphone me-2"></i>Pengumuman Madrasah</h2><div class="text-secondary py-3">Memuat pengumuman...</div>';area.scrollIntoView({behavior:'smooth',block:'start'});
      google.script.run.withSuccessHandler(function(rows){if(!rows||!rows.length){body.innerHTML='<h2>Pengumuman Madrasah</h2><p class="text-secondary">Belum ada pengumuman yang dipublikasikan.</p>';return;}body.innerHTML='<h2>Pengumuman Madrasah</h2>'+rows.map(function(r){return '<article class="public-home-announcement">'+(r['URL Gambar']?'<img src="'+ppdbEscape(r['URL Gambar'])+'" alt="Gambar pengumuman">':'')+'<h3 class="h5 fw-bold">'+ppdbEscape(r.Judul||'Pengumuman')+'</h3><p class="mb-0" style="white-space:pre-wrap">'+ppdbEscape(r['Isi Pengumuman']||'')+'</p></article>';}).join('');}).withFailureHandler(function(e){body.innerHTML='<h2>Pengumuman Madrasah</h2><p class="text-danger">Pengumuman belum dapat dimuat.</p>';}).getPengumuman(true);return;
    }
    if(key==='profil'){
      var area=document.getElementById('publicHomeDynamicContent'),body=document.getElementById('publicHomeContentBody');if(!area||!body)return;
      area.classList.remove('d-none');body.innerHTML='<h2>Profil Madrasah</h2><p class="text-secondary">Memuat profil Madrasah...</p>';area.scrollIntoView({behavior:'smooth',block:'start'});
      google.script.run.withSuccessHandler(function(p){p=p||{};body.innerHTML='<h2>Profil Madrasah</h2><div class="row g-3">'+(p.Logo?'<div class="col-12 col-md-3"><img src="'+String(p.Logo).replace(/"/g,'&quot;')+'" alt="Logo Madrasah" style="max-width:150px;max-height:150px;object-fit:contain"></div>':'')+'<div class="col"><h3 class="h5 fw-bold">'+ppdbEscape(p['Nama Madrasah']||'MAS Darul Amin')+'</h3><p>'+ppdbEscape(p['Visi Misi']||'Informasi profil Madrasah belum dilengkapi.')+'</p>'+(p['No. Handphone']?'<p><i class="bi bi-telephone me-2"></i>'+ppdbEscape(p['No. Handphone'])+'</p>':'')+(p.Email?'<p><i class="bi bi-envelope me-2"></i>'+ppdbEscape(p.Email)+'</p>':'')+'</div></div>';}).getProfil();return;
    }
    if(key==='struktur'){
      var area=document.getElementById('publicHomeDynamicContent'),body=document.getElementById('publicHomeContentBody');if(!area||!body)return;
      area.classList.remove('d-none');body.innerHTML='<h2>Struktur Organisasi</h2><p class="text-secondary">Memuat struktur organisasi...</p>';area.scrollIntoView({behavior:'smooth',block:'start'});
      google.script.run.withSuccessHandler(function(rows){if(!rows||!rows.length){body.innerHTML='<h2>Struktur Organisasi</h2><p class="text-secondary">Data struktur organisasi belum tersedia.</p>';return;}body.innerHTML='<h2>Struktur Organisasi</h2><div class="row g-3">'+rows.map(function(r){return '<div class="col-12 col-sm-6 col-lg-4"><div class="border rounded-3 p-3 h-100"><strong>'+ppdbEscape(r.nama||'')+'</strong><div class="text-secondary small">'+ppdbEscape(r.jabatan||'')+'</div></div></div>';}).join('')+'</div>';}).getStruktur();return;
    }
    if(key==='website'){
      var area=document.getElementById('publicHomeDynamicContent'),body=document.getElementById('publicHomeContentBody');if(!area||!body)return;
      area.classList.remove('d-none');body.innerHTML='<h2><i class="bi bi-globe me-2"></i>Website Lainnya</h2><p class="text-secondary">Memuat daftar website dan layanan terkait...</p>';area.scrollIntoView({behavior:'smooth',block:'start'});
      google.script.run.withSuccessHandler(function(items){
        items=Array.isArray(items)?items:[];
        if(!items.length){body.innerHTML='<h2><i class="bi bi-globe me-2"></i>Website Lainnya</h2><p class="text-secondary py-3">Belum ada website atau layanan yang dipublikasikan.</p>';return;}
        body.innerHTML='<h2><i class="bi bi-globe me-2"></i>Website Lainnya</h2><p class="text-secondary mb-4">Pilih layanan digital yang ingin Anda kunjungi.</p><div class="row g-3">'+items.map(function(w){
          var color=/^#[0-9a-f]{6}$/i.test(w.warna||'')?w.warna:'#2563eb';
          var icon=/^[a-z0-9 -]+$/i.test(w.ikon||'')?w.ikon:'bi bi-globe2';
          var logo=w.logo&&/^https?:\/\//i.test(w.logo)?'<img src="'+ppdbEscape(w.logo)+'" alt="" style="width:48px;height:48px;object-fit:contain" onerror="this.style.display=\'none\'">':'<i class="'+ppdbEscape(icon)+'"></i>';
          var url=/^https?:\/\//i.test(w.url||'')?w.url:'#';
          return '<div class="col-12 col-sm-6 col-lg-4"><article class="card h-100 border-0 shadow-sm rounded-4 p-3 p-md-4 website-tile"><div class="rounded-4 d-flex align-items-center justify-content-center mb-3" style="width:58px;height:58px;background:'+color+'18;color:'+color+';font-size:1.7rem">'+logo+'</div><h3 class="h5 fw-bold">'+ppdbEscape(w.nama||'Website')+'</h3><p class="text-secondary small flex-grow-1">'+ppdbEscape(w.deskripsi||'Buka website layanan terkait.')+'</p><a href="'+ppdbEscape(url)+'" target="_blank" rel="noopener noreferrer" class="btn btn-sm rounded-pill text-white mt-auto" style="background:'+color+'">Buka Website <i class="bi bi-box-arrow-up-right ms-1"></i></a></article></div>';
        }).join('')+'</div>';
      }).withFailureHandler(function(){body.innerHTML='<h2>Website Lainnya</h2><p class="text-danger">Daftar website belum dapat dimuat. Silakan coba kembali.</p>';}).getWebsiteTerkait(false);return;
    }
    try{sessionStorage.setItem('MASDA_HOME_TARGET_MENU',key);}catch(e){}
    showLoginPage('admin');var u=document.getElementById('loginUser');if(u)u.focus();
  }


