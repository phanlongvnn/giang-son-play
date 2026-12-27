// Minh họa kho Vân Du. Mỗi hình 48 đơn vị, dùng nét nâu và mảng màu men.
const tranhKho=(()=>{
 const muc='#492a1d',nga='#fff1bf',vang='#e9b65c',son='#b63727',ngoc='#287264',go='#ad6633',sat='#52606a',tre='#c99c53';
 const ve=(d,m,net=muc,w=1.8)=>'<path d="'+d+'" fill="'+m+'" stroke="'+net+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" fill-rule="evenodd"/>';
 const net=(d,m=muc,w=1.6)=>ve(d,'none',m,w);
 const mang=(d,m)=>ve(d,m,'none');
 const oval=(x,y,a,b,m,c=muc,w=1.7)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+m+'" stroke="'+c+'" stroke-width="'+w+'"/>';
 const cham=(x,y,r,m)=>oval(x,y,r,r,m,'none');
 const buoc=(x,y)=>'<g transform="translate('+x+' '+y+')">'+ve('M0 0Q9-7 10-2Q10 2 0 0L10 6L6 7Z',son,muc,1.1)+cham(0,0,2,vang)+'</g>';
 const dau={
 the:'M24 35Q11 25 19 23Q22 22 24 25Q27 21 30 24Q34 27 24 35Z',
 luc:'M17 27l4-6 3 3 3-1 4 4-3 7h-8ZM21 27l4 2v-3Z',
 thu:'M24 21l8 3q-1 8-8 12-7-4-8-12ZM24 25l-4 2 4 5 4-5Z',
 toc:'M16 36Q17 21 33 21L29 28H25L28 30L23 33H20Z',
 hiem:'M16 33l10-10-3-2 10-1-1 11-3-3-10 9Z',
 thienco:'M24 19l2 7 7 2-7 2-2 8-2-8-7-2 7-2Z',
 lu:'M25 38a7 7 0 1 1 6-7h-3a4 4 0 1 0-3 4Z',
 truongsinh:'M17 34Q13 22 24 26Q35 22 31 34L24 38ZM24 24q0-6 8-6-1 6-8 6Z'
 };
 const than={
 thienco:'M19 7h10v8l10 11-4 14-11 4-11-4-4-14 10-11Z',
 lu:'M20 8h8v3q9 4 3 11 12 9 4 18-11 8-22 0-8-9 4-18-6-7 3-11Z',
 truongsinh:'M17 8h14l-2 6q0 3 11 7l-4 19-12 4-12-4-4-19q11-4 11-7Z'
 };
 function binh(k,m){
  const d=than[k]||'M18 9h12v6C49 24 40 43 24 43S-1 24 18 15Z';
  return ve('M19 9L18 3H30L29 9Z',go)+ve(d,m)+
   mang('M12 35Q26 43 37 26L34 38Q23 46 12 35Z','#37180438')+
   net('M14 28q0-4 4-6',nga,2.4)+ve('M16 7h16v4H16Z',vang)+net('M18 8h10',nga,1.2)+
   net('M18 14q6 2 12 0',son,2.6)+buoc(30,14)+mang(dau[k],k==='lu'?go:nga)
 }
 const la=(m)=>ve('M8 39Q4 16 39 6Q38 39 8 39Z',m)+net('M5 43L33 13M16 31l-1-10M22 25l10-1',nga,1.7);
 const long=(m)=>ve('M10 36Q4 26 17 17l3 4 1-8Q32 3 42 5Q41 19 32 24l-8 1 5 3Q19 38 10 36Z',m)+net('M5 43L36 11M16 31l2-6M23 24l1-5','#875f39',2);
 const hat=(m)=>ve('M13 36Q3 21 34 5Q44 35 25 41Q17 43 13 36Z',m)+net('M15 28Q15 21 27 14',nga,2.5);
 const da=(m)=>ve('M4 28L11 12 28 6 43 19 40 35 23 42 8 37Z',m)+mang('M5 28L21 22 39 34 23 41 9 36Z','#34130042')+net('M12 13L21 22 40 19M21 22l2 17',nga);
 const vong=(m)=>ve('M24 4a20 20 0 1 0 .1 0ZM24 12a12 12 0 1 0 .1 0Z',m)+net('M9 21Q11 11 22 8M29 39l6-4',nga,2.2);
 const gay=(m)=>ve('M6 39L33 5l8 6-27 33Z',m)+net('M12 36L34 10',nga,2);
 const khan=(m)=>ve('M6 9Q20 17 42 6L37 29l-7-2 3 15-11-5-10 5 4-15-7 3Z',m)+net('M10 14q11 6 27-1M16 36l8-4 5 3',nga,2)+net('M20 19l-3 9m10-9 2 8',muc);
 const mat=(m)=>ve('M5 9L15 13 24 4 33 13 43 9 39 32 24 44 9 32Z',m)+ve('M10 17l11 4-4 5-6-3ZM38 17l-11 4 4 5 6-3Z',nga)+net('M24 17v12h-4M17 32q7 7 14 0',muc,2.5);
 const non=ve('M4 28Q15 5 24 8q9-3 20 20L24 41Z',tre)+net('M5 28Q24 35 43 28M24 9L13 28M24 9L34 28',nga);
 const noi=(m)=>ve('M9 15h30l-3 5Q48 35 31 41H17Q0 35 12 20Z',m)+oval(24,15,16,5,'#5d3728')+net('M10 24q14 6 28 0M14 34l3 2',vang,2.4);
 const mu=ve('M6 32Q6 10 24 8Q42 10 42 32L32 42l-3-9H19l-3 9Z',sat)+ve('M4 27l20-4 20 4v6l-20-4-20 4Z',vang)+net('M24 9v13',vang,4)+cham(24,26,3,son);
 const bong=ve('M9 25Q4 17 13 14Q12 5 21 8Q28 1 33 11Q45 11 40 21Q45 31 33 31Q25 42 18 33Q9 36 9 25Z',son)+net('M14 17q12 15 21-2M19 13l4 9 6-10',nga,2)+cham(24,21,4,vang);
 const h={
 trasen:ve('M6 22H42Q40 34 29 37v3h8l-4 3H15l-4-3h8v-3Q8 34 6 22Z','#f5dfba')+oval(24,21,18,5,'#bc8140')+net('M18 13q-6-4 0-9m9 9q-5-5 1-10',go,2)+mang('M24 35q-7-6 0-10 7 4 0 10ZM14 26l8 9q-6-1-8-9ZM34 26l-8 9q6-1 8-9Z','#b64453'),
 thuocnam:ve('M18 44l-3-14Q3 25 3 12q8 0 14 9Q8 10 16 3q7 4 7 17Q26 6 40 4q-1 12-12 19l16-6q-4 12-17 14l4 10Z','#598044')+net('M16 27L9 17M22 32L33 12M20 32l3 9',nga)+ve('M12 29l20-6 2 5-20 6Z',son)+buoc(22,29),
 phongan:da(sat)+ve('M18 10l14 4-7 22-14-4Z',son)+net('M22 16l5 2-8 5 5 2-6 4',nga,2),
 hangrao:ve('M7 12l4-7 4 7v30H7ZM20 10l4-7 4 7v32h-8ZM33 13l4-7 4 7v29h-8Z',tre)+ve('M4 22l40-5v6L4 28Z',go)+net('M9 22l4 5m9-7 4 5m9-6 4 4',nga),
 caylien:gay(go)+net('M25 16Q17 3 10 12q-2 7 7 4',go,4)+ve('M29 13q0-11 13-9-1 10-13 9Z',ngoc),
 chantinh:ve('M4 13l13 3 4 8 4-5 8 4 10-9-5 19-18 8L9 33Z','#b4734c')+net('M8 23l22 6 9-4',nga,3),
 hotraon:ve('M4 12L16 17 21 14 25 18 30 14 44 11 38 33Q24 45 10 33Z','#abb8b7')+oval(24,23,12,6,'#e8e6cc')+net('M12 31q12 9 24 0',nga),
 trikhon:vong(tre)+oval(24,24,8,7,go)+net('M8 31L34 10M13 38L40 17',nga,3)+buoc(32,32),
 dotden:ve('M4 30L18 6 40 13 44 27 32 25 26 39Z','#a64729')+net('M12 31L25 10M22 35l13-22',muc,3)+net('M9 29L22 9',vang,2),
 tiengga:long('#b35736'),giuthuyen:vong('#8e6540')+net('M31 9q-12 16 2 20l9 12',muc,5)+net('M31 9q-12 16 2 20l9 12',tre,2),
 bagang:hat(vang)+mang('M28 21l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z',nga),quala:hat('#34343b'),
 cocbun:ve('M5 39L19 21l2 4 4-11 16-10-5 19-7 3 3 2-17 16Z','#68422e')+net('M12 39L34 15',tre),
 thuyenluong:non+net('M13 33Q28 51 36 32',son,2),
 chiendan:mat(go),ganhxiec:net('M10 26Q-1 6 24 6T37 26',go,5)+oval(24,29,13,12,vang)+net('M13 29h22m-11 0v11',muc,2.5)+cham(24,25,3,nga),
 banhngheo:la(ngoc)+net('M19 15l9 2-3 9-6-2 11-6',nga),
 traucau:da('#d8d4c2'),namnua:gay(tre)+net('M15 28l8 6m1-18 8 6M10 35l7 6',muc,2),
 chimtrang:long('#fff8e4'),
 cansot:ve('M6 14l36 0-6 24-8 4-4-6-6 5-6-3Z',tre)+oval(24,14,18,6,'#8e5830')+net('M14 20l4 17m5-17v13m10-13-3 15M10 25h28m-27 6h25',nga),
 canvoi:gay('#d4a665')+net('M11 33l6 4m0-11 4 3m1-10 6 5m-1-11 4 3',muc,2),
 doiguom:ve('M4 25L10 10 29 5 43 21 30 25 26 40 10 38Z','#727344')+net('M11 10l5 13-6 15m6-15 12-3 1-14m-1 14 6 4',nga,2),
 xaccao:khan('#fcf4dd'),trauvang:da('#35544e')+net('M14 31L24 16l7 14Z',vang),
 nguatrang:ve('M8 12Q1 42 24 42T40 12l-8 3q5 19-8 19T16 15Z','#eee8d2')+net('M11 17v4m26-4v4M13 28l2 3m20-3-2 3',go,2),
 cho:gay(go)+oval(35,12,9,8,son)+net('M25 15l9 8',vang,3),
 vuotrong:ve('M4 16l12 5 9-7 19 3-3 17Q18 40 6 32Z',go)+net('M6 26l13 2 8-6 14 2',vang,3),
 khochung:khan('#827465')+ve('M19 18l12 2-3 10-12-3Z',tre),
 quathi:oval(24,27,17,14,'#ca8134')+ve('M24 15L11 9l9 1 4-7 4 7 10-1-8 8Z','#626731')+net('M12 29l5 5m14-14-3 13',go,2),
 caibong:ve('M4 26h40Q40 36 28 36v4h7v3H13v-3h7v-4Q8 36 4 26Z',go)+oval(24,25,20,4,vang)+ve('M23 25Q12 18 27 3q-1 9 4 11 4 10-8 11Z','#ed8024')+cham(24,20,3,nga),
 ngocchim:oval(24,24,17,17,'#c6a170')+oval(21,21,12,12,'#dfc692','none')+cham(16,16,4,nga)+cham(30,28,2,go),
 nguasat:ve('M6 10h36Q40 34 24 43 8 34 6 10Z',sat)+net('M10 16h28L24 36Z','#b6c6c8')+cham(24,20,3,vang),
 noicom:oval(24,24,21,13,'#b45532')+oval(24,24,15,7,'#684033')+net('M6 20Q24 3 42 20',vang,2),
 thanhdo:ve('M4 19L23 8 44 15V31L24 41 4 34Z','#b76541')+net('M5 19l19 8 20-12M24 27v12',nga),
 giengngoc:long('#eee8d8')+buoc(13,34),
 haidau:la('#657e32')+net('M16 16l3 4m8 9 6 2M13 25l3 3',muc),
 cayneu:ve('M5 12l17 9 16-15 5 13L24 40 5 28Z','#b96440')+net('M9 21l14 10 16-15',vang,2)+cham(24,26,2,muc),
 colau:net('M10 44L27 13M16 44L35 20M9 42L13 21',go,2)+ve('M12 28Q3 20 15 8q6 8-3 20ZM18 28Q15 11 32 3q1 13-14 25ZM25 34q0-15 18-22-3 15-18 22Z','#e9cc91')+buoc(14,35),
 hoaho:ve('M5 43L27 14l-4-6 7-4 13 12-6 6-5-3Z',sat)+net('M15 32l15-17M29 8l9 8','#b9c8ca',2),
 suchai:oval(24,24,13,20,tre)+net('M12 20h24M12 27h24',son,3)+oval(24,10,5,3,go),
 cockien:oval(24,24,20,18,go)+oval(24,24,16,14,'#e8bf7c')+net('M13 24l6-3 5-7 4 7 7 3-7 3-4 7-5-7Z',go),
 thachsung:ve('M6 12h13l3 7 6-7h14l-5 20-14 7-12-5Z','#e7c698')+net('M9 21q15 7 30 0M12 27q11 6 24 0',ngoc,2),
 quatmo:ve('M19 37L6 25 4 11 14 5 22 10 29 4 43 12 40 23 34 20 35 29 24 37Z',tre)+net('M22 44l1-29M23 35L12 14M24 34l10-21',go,2),
 luoisat:net('M5 19L24 4 43 19 24 43ZM5 29L24 13 43 29M12 12l24 16M36 12L12 28',sat,4),
 doiao:khan('#e2a62e')+net('M17 11l7 13 9-13',son,3),
 laykien:la('#77873d')+net('M14 24l8 1 2-10 6 3-4 10',muc,2.7),
 tuthuc:net('M10 44L27 20',ngoc,3)+ve('M14 38q-13-4-9-13 12 3 9 13ZM16 38q7-13 21-6-9 11-21 6Z',ngoc)+bong,
 cuoivoi:vong('#c58b43')+buoc(25,39),vongphu:da('#b87357')+net('M18 29q-4-6 3-10m5 10q-4-6 3-10',nga,2.5),
 matna:mat(son)+ve('M16 9l8-6 8 6-8 5Z',vang)+cham(24,10,2,ngoc),
 longga:ve('M4 37Q7 7 24 8q17-1 20 29Z',tre)+net('M10 35Q11 14 24 10Q37 14 38 35M18 35l4-24m8 24-4-24M8 24h32',go,2)+ve('M3 35h42v6H3Z',son)+oval(24,6,4,3,vang),
 mucovuot:mu+ve('M19 21Q4 17 4 3l7 6-1-5 12 10ZM29 21Q44 17 44 3l-7 6 1-5-12 10Z',vang),mukhongvuot:mu,
 nieucom:noi('#ac5132')+ve('M10 15Q12 8 18 9Q23 1 29 9Q36 9 38 15Q24 20 10 15Z','#fff7e1')+mang('M19 30l5-3 5 3-5 6Z',vang),
 caydan:oval(15,33,11,11,go)+oval(15,33,8,8,tre)+ve('M15 28L33 4l7 4-20 24Z',go)+net('M11 37L36 7',nga)+net('M28 8l12 9M32 4l11 8',muc,2),
 codo:ve('M9 8Q16 3 26 9T44 7L36 20l7 9q-9 6-18 0T9 29Z',son)+net('M8 4v40',go,4)+net('M12 11q8-3 15 1l9 2M12 24q8-3 15 1l9 2',vang)+mang('M24 12l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z',vang),
 duisat:gay(sat)+ve('M19 17L28 4l9 1 7 9-11 13Z',sat)+net('M23 15l11 8M29 8l10 8',vang,2.5)+buoc(10,36),
 khando:khan(son)+buoc(26,21)
 };
 return (k,mau)=>'<svg class="vatPham" viewBox="0 0 48 48" aria-hidden="true">'+oval(24,43,16,2.6,'#46250d29','none')+(h[k]||binh(k,mau))+'</svg>';
})();
const gach=(x,y,n,dx,dy,l)=>`<path class="manh" d="${Array.from({length:n},(_,i)=>`M${x+i*dx} ${y+i*dy}l-${l*.45} ${l}`).join('')}"/>`;
const nha=(x,y,w)=>`<path class="tuong" d="M${x-w*.36} ${y}v-${w*.3}h${w*.72}v${w*.3}z"/><path class="ngoi" d="M${x-w*.56} ${y-w*.3}q${w*.14} -${w*.04} ${w*.22} -${w*.24}h${w*.68}q${w*.08} ${w*.2} ${w*.22} ${w*.24}q-${w*.56} ${w*.07} -${w*1.12} 0z"/>${gach(x-w*.22,y-w*.48,7,w*.085,0,w*.13)}<path d="M${x-w*.1} ${y}v-${w*.18}h${w*.2}v${w*.18}"/>`;
const NUOC='<path class="nuoc" d="M430 420C560 490 640 430 800 490S960 560 1060 640 1230 800 1330 830M446 406C580 474 660 416 816 474S980 548 1078 626 1250 786 1346 814M1180 590q25-14 50 0t50 0 50 0 50 0M1400 450q20-12 40 0t40 0M1170 480q20-12 40 0t40 0"/>';
const TRANH={
 nuitan:`<path class="nui" d="M226 420q40-60 78-118 22 22 38 44 26-66 62-112 34 48 60 100 18-18 34-30 36 56 56 116-160 14-328 0z"/>${gach(300,320,5,-13,20,30)}${gach(404,250,7,-10,22,34)}${gach(420,262,6,13,22,30)}${gach(498,322,4,13,22,26)}`,
 phongchau:'<path class="la" d="M646 300c-58-2-64-58-20-70-8-44 58-60 80-26 34-26 82 6 66 42 42 14 26 62-22 56-30 14-78 14-104-2z"/><path class="manh" d="M640 270q12-16 26 0M690 236q14-18 30 0M724 272q14-16 28 0M668 222q10-14 22 0"/><path class="than" d="M684 306q2 36-22 60h62q-20-26-18-60z"/>',
 thanglong:nha(940,400,150)+nha(940,330,84),
 datrach:'<path class="dam" d="M982 690c16-40 148-44 178-8 12 34-38 46-88 44s-96-10-90-36z"/><path class="nuoc" d="M1015 690q16-9 32 0t32 0M1070 708q16-9 32 0"/><path d="M998 676l-12-72M1012 670l-2-84M1026 668l14-66M1138 668l12-76M1124 664l0-86M1110 664l-14-58"/><path class="ngoi" d="M980 606l8-34 8 34zM1004 588l6-36 6 36zM1144 594l6-34 8 34zM1118 580l6-36 6 36z"/>',
 vandon:'<path class="than" d="M1262 520q70 14 148 0-14 40-36 44h-74q-28-10-38-44z"/><path class="ngoi" d="M1342 512V384q64 44 56 122zM1328 508q-50-12-50-82 34 14 50 40z"/><path class="manh" d="M1346 430l34 6M1346 460l46 4M1346 488l52 2M1290 456l36 8"/>',
 phudong:`<path d="M1118 300V168M1136 300V184M1154 300V196M1118 196l-22-16M1118 220l-20-10M1136 210l20-18M1154 226l20-14"/>${nha(1230,304,104)}`,
 hoalu:`<path class="nui" d="M760 700q6-90 34-108 24 14 30 70 8-84 38-96 30 20 34 134-70 10-136 0z"/>${gach(792,612,4,-3,22,20)}${gach(862,590,5,-3,22,22)}<path d="M736 700v-74M736 630q-22 6-26 24 18-2 26-10M912 702v-60M912 646q20 4 24 20-16 0-24-8"/>`,
 lamson:`<path class="nui" d="M214 716q40-70 92-82 60 18 96 82-96 14-188 0z"/>${gach(290,650,5,-12,12,24)}${gach(320,654,5,14,12,24)}<path d="M308 634v-74"/><path class="ngoi" d="M308 560q34-12 62 4-20 14-12 30-26-10-50 0z"/>`};
const banDo=()=>`<svg class="khac" viewBox="0 0 1536 1024" aria-hidden="true"><defs><filter id="tay"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter></defs><g class="net" filter="url(#tay)">${NUOC}${Object.entries(TRANH).map(([k,x])=>`<g ${VUNG[k].khoa?'opacity=".4"':''}>${x}</g>`).join('')}</g></svg>`;
