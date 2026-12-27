/* "Tốc gộp": giao diện chỉ hiện một chỉ số "Tốc" = Điểm Tốc; logic vẫn tách tốc đánh / tốc chạy. Di chuột vào hiện hai số thật.
   Điểm Tốc = trung bình (tốc đánh / chuẩn, tốc chạy / chuẩn) × 100; chuẩn = 1,04 đòn/giây, chạy 208.
   Thẻ/thiên phú/aura Tốc tăng cả hai chỉ số (game60.js).
   Tệp này không đổi chỉ số: máu ×1,2 và tốc ×1,3 đã nằm trong baseStats của game60-data.js (gộp 22/12/2026). */
(() => {
  const CHUAN={danh:1.04,chay:208};
  const so=(v,d=1)=>Number(v).toLocaleString('vi-VN',{minimumFractionDigits:d,maximumFractionDigits:d});
  const diem=(danh,chay)=>Math.round((danh/CHUAN.danh+chay/CHUAN.chay)/2*100);
  const tip=(danh,chay)=>'Tốc đánh '+so(danh)+' đòn/giây · Tốc chạy '+so(chay,0);
  const tipThe=pct=>'Tốc đánh +'+so(pct,0)+'% · Tốc chạy +'+so(pct,0)+'%';
  globalThis.BQToc={CHUAN,diem,tip,tipThe};
})();
