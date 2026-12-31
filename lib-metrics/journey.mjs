// Closed vocabulary for both ingestion and rendering. Keep old builds readable.
const steps={
 open:'Mở game',load_error:'Gặp lỗi tải',load_retry:'Bấm thử tải lại',ready:'Tải xong',menu:'Hiện menu',begin:'Bấm Khởi đầu mới',
 film_play:'Phim bắt đầu',film_25:'Xem 25% phim',film_50:'Xem 50% phim',film_75:'Xem 75% phim',
 film_error:'Lỗi phát phim',film_skip:'Bỏ qua phim',film_end:'Xem hết phim',to_form:'Chuyển sang lập Phủ',
 form:'Mở màn lập Phủ',rename:'Đổi tên',crest:'Chọn huy hiệu',starter:'Chọn bộ khởi đầu',locked:'Bấm bộ chưa mở',
 guide_off:'Tắt hướng dẫn',guide_on:'Bật lại hướng dẫn',submit:'Bấm Lập Phủ',invalid:'Tên không hợp lệ',
 save_error:'Lỗi lưu Phủ',created:'Đã lưu Phủ',disabled:'Lập Phủ không tập',continue:'Tiếp tục Phủ'
}
const phases={setup:'Mở bài tập',select:'Đổi lựa chọn',move:'Di chuyển quân',valid:'Đội hình hợp lệ',
 deploy:'Bấm Vào tập',quick:'Bấm Đấu nhanh',started:'Trận bắt đầu',error:'Lỗi vào trận',leave:'Rời ván',
 lose:'Thua',win:'Thắng',result:'Hiện kết quả',result_win:'Màn thắng',result_lose:'Màn thua',skip_prompt:'Hỏi bỏ qua',skip:'Xác nhận bỏ tập'}
for(let n=1;n<=3;n++)for(const [key,label] of Object.entries(phases))steps['p'+n+'_'+key]='Tập '+n+' · '+label
Object.assign(steps,{chest:'Đến rương lập Phủ',claimed:'Nhận quà',manor:'Vào Phủ'})
export const validStep=k=>typeof k==='string'&&Object.hasOwn(steps,k)&&k!=='open'&&k!=='ready'
export const stepLabel=k=>Object.hasOwn(steps,k)?steps[k]:'Hướng dẫn'

// One browser, first fresh entry in the window. A reload can continue the same
// saved run. A second founding cannot repair the first run's conversion.
export function journey(events,now,{table,kpis,box,pct,fmt},entries){
 const people=new Map()
 for(const e of events){
  if(!/^gs-\d+$/.test(e.build)||Number(e.build.slice(3))<3)continue
  let p=people.get(e.person)
  if(!p){
   if(e.name!=='open'||!entries.has(e.id)||e.data.existing!==false)continue
   people.set(e.person,p={seen:new Set(),time:e.at,last:'open',session:e.session,tries:[0,0,0]})
  }
  if(p.done||p.stop)continue
  if(p.save&&e.save&&e.save!==p.save)continue
  if(e.name==='open'&&p.save&&e.session!==p.session)continue
  if(e.session!==p.session&&e.name==='open'&&!p.save&&!e.data.existing)p.session=e.session
  if(p.save&&e.save===p.save)p.session=e.session
  if(e.session!==p.session)continue
  p.time=Math.max(p.time,e.at)
  const k=e.name==='onboard'?e.data.step:e.name
  if(!Object.hasOwn(steps,k)||!['ready','open','onboard'].includes(e.name))continue
  if(k==='created'&&e.save)p.save=e.save
  if(p.save&&!e.save)continue
  if(k==='ready'&&!['open','load_error','load_retry'].includes(p.last)){p.seen.add(k);continue}
  if(/^p[123]_result$/.test(k)&&[k[0]+k[1]+'_win',k[0]+k[1]+'_lose'].includes(p.last)){
    p.last=k+'_'+p.last.slice(3)
    p.seen.add(k);p.seen.add(p.last)
  }else{
    p.seen.add(k);p.last=k
  }
  if(/^p[123]_started$/.test(k))p.tries[Number(k[1])-1]++
  if(k==='disabled'||/^p[123]_skip$/.test(k))p.stop=true
  if(k==='manor')p.done=true
 }
 const all=[...people.values()],n=all.length
 if(!n)return box('Từ mở game đến hết 3 trận tập','<p>Chưa có trình duyệt mới trong bộ lọc này kể từ khi bật đo chi tiết (gs-03).</p>')
 const reached=k=>all.filter(p=>p.seen.has(k)).length
 const stopped=all.filter(p=>!p.done&&!p.stop&&now-p.time>=1800000)
 const ended=k=>stopped.filter(p=>p.last===k).length
 const skip=all.filter(p=>p.stop).length
 const latest=Object.keys(steps).filter(k=>ended(k)).sort((a,b)=>ended(b)-ended(a))
 const info='Mỗi trình duyệt chưa có bản lưu tính một lần từ gs-03. Bộ lọc áp dụng lúc mở game. Tạm tính dừng nếu 30 phút không có sự kiện. Khi chơi tiếp cùng bản lưu, mốc dừng được cập nhật. Không tính người chủ động bỏ tập là dừng.'
 let html=kpis(['Mở mới',fmt(n),'Trình duyệt'],['Đã lập Phủ',fmt(reached('created')),pct(reached('created'),n)+' lượt mở mới'],['Chủ động bỏ tập',fmt(skip),'Tắt hoặc xác nhận bỏ'],['Thắng trận 3',fmt(reached('p3_win')),'Không tính bỏ qua'],['Đã vào Phủ',fmt(reached('manor')),'Sau hướng dẫn'],['Còn theo dõi',fmt(n-skip-stopped.length-all.filter(p=>p.done).length),'Chưa kết luận'])
 html+=table('Dừng ở bước nào?','Mốc cuối ghi nhận|Dừng ≥ 30 phút|Tỷ lệ dừng tại bước',latest.map(k=>[steps[k],ended(k),pct(ended(k),reached(k))]),info)
 html+=table('Ba trận tập','Trận|Mở bài|Đủ đội|Vào sân|Thua ít nhất 1 lần|Đánh lại|Thắng|Xem kết quả|Bỏ tập',[1,2,3].map(i=>{
   const count=k=>reached('p'+i+'_'+k)
   return [i,count('setup'),count('valid'),count('started'),count('lose'),all.filter(p=>p.tries[i-1]>1).length,count('win'),count('result'),count('skip')]
 }),'Đếm trình duyệt riêng biệt cho từng mốc. Một người có thể thua rồi thắng cùng bài.')
 const rows=keys=>keys.map(k=>[steps[k],reached(k),pct(reached(k),n),ended(k)])
 const keys=Object.keys(steps)
 html+=table('Mở game và lập Phủ','Bước|Đã tới|% mở mới|Dừng',rows(keys.slice(0,keys.indexOf('p1_setup')).filter(k=>k!=='continue')),'Các lựa chọn như đổi tên, xem phim hoặc bỏ qua phim là những nhánh riêng. Mở trực tiếp có thể không qua menu.')
 html+=table('Chi tiết trong từng bài tập','Bước|Đã tới|% mở mới|Dừng',rows(keys.slice(keys.indexOf('p1_setup')).filter(k=>reached(k)||!k.startsWith('p'))),'Hiển thị các thao tác đã ghi nhận. Đội hình mặc định có thể hợp lệ ngay khi mở bài.')
 return html
}
