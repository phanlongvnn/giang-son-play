'use strict';
(() => {
 const isNative = !!window.GSAndroid;
 const isAndroid = isNative || /Android/i.test(navigator.userAgent);

 // Android lần đầu mở game: tự bật Hình nhẹ (giảm 1/2 cỡ atlas GPU, tiết kiệm ~75% VRAM) nếu người chơi chưa tự chỉnh.
 if (isAndroid) {
  try {
   if (localStorage.getItem('bq_vfx_opt') === null) {
    localStorage.setItem('bq_vfx_opt', JSON.stringify({ nhe: true, canh: false, gon: true }));
   }
  } catch {}
 }

 // Fallback hệ số thu phóng cho Android WebView cũ chưa hỗ trợ tan(atan2(length, length)).
 function syncFit() {
  const w = window.innerWidth || 1280;
  const h = window.innerHeight || 720;
  const fit = Math.min(1, h / 660, w / 1280);
  document.documentElement.style.setProperty('--android-fit', fit.toFixed(4));
 }
 syncFit();
 window.addEventListener('resize', syncFit, { passive: true });
 window.visualViewport?.addEventListener('resize', syncFit, { passive: true });

 if (!isNative) return;

 document.documentElement.classList.add('android-app');

 // Gắn cầu GSKhung tối giản: ẩn mục đổi cỡ cửa sổ PC (doc() => null), bật nút "Thoát game" native.
 window.GSKhung = {
  doc: () => null,
  doi() {},
  nghe() {},
  thoat: () => {
   try { window.GSAndroid.exitApp(); } catch {}
  }
 };

 // Xử lý nút Back vật lý / vuốt quay lại của Android.
 let lastBackAt = 0;
 window.__gsAndroidBack = () => {
  try {
   // 1. Màn mở đầu (iframe)
   const opening = document.getElementById('campaign-opening');
   if (opening && !opening.hidden) {
    const odoc = opening.contentDocument;
    const odlg = odoc?.querySelector('dialog[open]');
    if (odlg) { odlg.close(); return true; }
    const now = Date.now();
    if (now - lastBackAt < 1800) {
     window.GSAndroid.exitApp();
     return true;
    }
    lastBackAt = now;
    try { window.GSAndroid.toast('Bấm quay lại lần nữa để thoát game'); } catch {}
    return true;
   }

   // 2. Hộp thoại / popup đang mở
   const dlg = document.querySelector('dialog[open]');
   if (dlg) {
    if (typeof window.dismiss === 'function') window.dismiss();
    else dlg.close();
    return true;
   }

   // 3. Đang trong trận đấu -> bật/tắt menu tạm dừng
   const combat = document.getElementById('combat');
   if (combat && !combat.hidden) {
    const cw = combat.querySelector('iframe')?.contentWindow;
    if (cw?.uiKey) {
     cw.uiKey({ code: 'Escape', preventDefault() {} });
     return true;
    }
   }

   // 4. Đang ở màn phụ (Đội hình, Chợ, Giải đấu, Cơ sở, Thám Báo, Vân Du) -> về Phủ
   const gameEl = document.getElementById('game');
   if (gameEl && !gameEl.classList.contains('manor') && typeof window.go === 'function') {
    window.go('home');
    return true;
   }

   // 5. Đang ở Phủ -> mở hộp thoại xác nhận Thoát game (đóng lại thẳng về Phủ, không bật Cài đặt)
   if (typeof window.pop === 'function') {
    const pending = typeof game !== 'undefined' && game?.series?.pending;
    const msg = pending ? 'Ván đang đánh sẽ đánh lại từ đầu. Các ván trước đã lưu.' : 'Tiến độ đã được lưu.';
    window.pop(
     'Thoát game?',
     '<p class="muted">' + msg + '</p>',
     '<button type="button" onclick="dismiss()">Ở lại</button><button type="button" class="red" onclick="GSKhung.thoat()">Thoát</button>'
    );
    return true;
   }
   if (typeof window.askQuit === 'function') {
    window.askQuit();
    return true;
   }
  } catch {}
  return false;
 };

 // Tạm dừng / khôi phục âm thanh khi ứng dụng ra nền hoặc mở lại.
 window.__gsAndroidPause = paused => {
  try {
   if (typeof window.stopSample === 'function' && paused) window.stopSample();
   const combat = document.getElementById('combat');
   const cw = combat && !combat.hidden ? combat.querySelector('iframe')?.contentWindow : null;
   if (cw) {
    cw.postMessage({ type: paused ? 'BQ60_PAUSE' : 'BQ60_RESUME' }, location.origin);
   }
   const opening = document.getElementById('campaign-opening');
   if (opening && !opening.hidden && paused) {
    opening.contentDocument?.querySelectorAll('audio,video').forEach(m => { try { m.pause(); } catch {} });
   }
  } catch {}
 };
})();
