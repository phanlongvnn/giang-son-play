'use strict';
// Huy hiệu phủ (bảng duyệt 07/12): khiên SVG vẽ bằng mã, không cần ảnh.
// Người chơi chọn ở Lập phủ (lưu S.crest); phủ máy lấy lần lượt các huy hiệu còn lại theo thứ tự id.
(()=>{
const SHIELD='M32 3 L59 10 V34 C59 51 47 62 32 69 C17 62 5 51 5 34 V10 Z';
const INK='#ffdf9f';
const EMB={
 son:`<path d="M13 49 L27 27 L33 36 L40 26 L52 49 Z" fill="${INK}"/><path d="M27 27 L30.5 32.5 L27 31 L24 33.5 Z M40 26 L44 32 L40 30.5 L37 32.5 Z" fill="#00000030"/>`,
 thuy:`<g fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"><path d="M14 30 q4.5 -5 9 0 t9 0 t9 0 t9 0"/><path d="M14 39 q4.5 -5 9 0 t9 0 t9 0 t9 0"/><path d="M16 48 q4 -4.5 8 0 t8 0 t8 0 t8 0"/></g>`,
 nhat:`<circle cx="32" cy="36" r="8.5" fill="${INK}"/><g stroke="${INK}" stroke-width="3" stroke-linecap="round">${Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);return `<line x1="${(32+c*12.5).toFixed(1)}" y1="${(36+s*12.5).toFixed(1)}" x2="${(32+c*17).toFixed(1)}" y2="${(36+s*17).toFixed(1)}"/>`}).join('')}</g>`,
 kiem:`<g stroke="${INK}" stroke-linecap="round"><line x1="19" y1="23" x2="45" y2="50" stroke-width="3.6"/><line x1="45" y1="23" x2="19" y2="50" stroke-width="3.6"/><line x1="37" y1="47" x2="47" y2="39" stroke-width="3"/><line x1="27" y1="47" x2="17" y2="39" stroke-width="3"/></g>`,
 lien:`<g fill="${INK}"><ellipse cx="32" cy="35" rx="5.5" ry="13"/><ellipse cx="32" cy="35" rx="5" ry="12" transform="rotate(-38 32 47)"/><ellipse cx="32" cy="35" rx="5" ry="12" transform="rotate(38 32 47)"/><rect x="17" y="48" width="30" height="3.2" rx="1.6"/></g>`,
 lau:`<g fill="${INK}"><path d="M15 30 L32 21 L49 30 Z"/><rect x="21" y="30" width="22" height="7"/><path d="M17 40 L32 33 L47 40 Z"/><rect x="22" y="40" width="20" height="10"/></g><rect x="29" y="43" width="6" height="7" fill="#00000045"/>`,
 truc:`<g fill="${INK}"><rect x="21" y="20" width="5" height="32" rx="2"/><rect x="30" y="24" width="5" height="28" rx="2"/><rect x="39" y="20" width="5" height="32" rx="2"/></g><g stroke="#00000040" stroke-width="1.6"><line x1="21" y1="31" x2="26" y2="31"/><line x1="21" y1="42" x2="26" y2="42"/><line x1="30" y1="35" x2="35" y2="35"/><line x1="30" y1="45" x2="35" y2="45"/><line x1="39" y1="29" x2="44" y2="29"/><line x1="39" y1="40" x2="44" y2="40"/></g>`,
 tinh:`<path d="M32 19 L36.4 30.6 L48.6 31.2 L39 38.8 L42.4 50.6 L32 43.8 L21.6 50.6 L25 38.8 L15.4 31.2 L27.6 30.6 Z" fill="${INK}"/>`
};
const LIST=[
 {id:'c0',name:'Nhật',emb:'nhat',a:'#a8322a',b:'#7a1d18'},
 {id:'c1',name:'Sơn',emb:'son',a:'#2f6b4f',b:'#1f4c37'},
 {id:'c2',name:'Thủy',emb:'thuy',a:'#2b5a85',b:'#1c3f62'},
 {id:'c3',name:'Kiếm',emb:'kiem',a:'#3b3632',b:'#24211e'},
 {id:'c4',name:'Liên',emb:'lien',a:'#7a4580',b:'#55305a'},
 {id:'c5',name:'Lâu',emb:'lau',a:'#a8742a',b:'#7d541b'},
 {id:'c6',name:'Trúc',emb:'truc',a:'#2f7a76',b:'#1f5754'},
 {id:'c7',name:'Tinh',emb:'tinh',a:'#2c3d6b',b:'#1c2849'}
];
const byId=id=>LIST.find(c=>c.id===id)||LIST[0];
let seq=0;/* id gradient riêng từng lần vẽ: id trùng nằm trong hộp đã đóng (display:none) làm khiên mất màu */
function svg(id,cls='',label=''){const c=byId(id),g='bqc'+c.id+'-'+(++seq);return `<svg class="bq-crest ${cls}" viewBox="0 0 64 72" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true"'}><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.a}"/><stop offset="1" stop-color="${c.b}"/></linearGradient></defs><path d="${SHIELD}" fill="url(#${g})" stroke="#e7c284" stroke-width="3"/><path d="${SHIELD}" fill="none" stroke="#ffe7b280" stroke-width="1.5" transform="translate(32 36) scale(.86) translate(-32 -36)"/>${EMB[c.emb]}</svg>`}
// Huy hiệu của một phủ trong giải: người chơi dùng S.crest; phủ máy aiN lấy huy hiệu thứ N trong danh sách đã bỏ huy hiệu người chơi.
function forClub(S,clubId){const mine=byId(S?.crest).id;if(!clubId||clubId==='player')return mine;const rest=LIST.filter(c=>c.id!==mine),n=parseInt(String(clubId).replace(/\D/g,''),10)||0;return rest[n%rest.length].id}
window.BQCrest={LIST,svg,forClub,byId};
})();
