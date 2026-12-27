// Local instrumental files only. One clock drives music, drum and subtitles.
export class OpeningAudio {
 constructor(){this.context=null;this.buffers=new Map();this.sources=[];this.running=false;this.offset=0;this.config={muted:false,musicVolume:.2};this.prepared=null;}
 unlock(){if(!this.context){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Trình duyệt chưa hỗ trợ âm thanh.');this.context=new AC();this.master=this.context.createGain();this.master.gain.value=.7;this.master.connect(this.context.destination);this.musicGain=this.context.createGain();this.musicGain.connect(this.master);this.drumGain=this.context.createGain();this.drumGain.gain.value=.40;this.drumGain.connect(this.master);}this.configure(this.config);return this.context.resume();}
 configure(config){this.config={...this.config,...config};if(!this.context)return;const now=this.context.currentTime;this.master.gain.setTargetAtTime(this.config.muted?0:.7,now,.035);this.musicGain.gain.setTargetAtTime(this.config.musicVolume,now,.04);}
 async prepare(story){if(this.prepared)return this.prepared;this.story=story;this.prepared=(async()=>{const urls=[story.audio.music,story.audio.drum];await Promise.all(urls.map(async url=>{if(this.buffers.has(url))return;const res=await fetch(url);if(!res.ok)throw Error('Không tải được âm thanh: '+url.split('/').pop());const data=await res.arrayBuffer();this.buffers.set(url,{data,decoded:null});}));})().catch(e=>{this.prepared=null;throw e;});return this.prepared;}
 async decode(){if(!this.context)throw Error('Bấm Bắt đầu để bật âm thanh.');await Promise.all([...this.buffers.values()].map(async item=>{if(!item.decoded)item.decoded=await this.context.decodeAudioData(item.data.slice(0));}));}
 source(url,start,destination,offset=0){const buffer=this.buffers.get(url)?.decoded;if(!buffer||offset>=buffer.duration)return;const node=this.context.createBufferSource();node.buffer=buffer;node.connect(destination);node.start(start,Math.max(0,offset));this.sources.push(node);}
 stopSources(){for(const s of this.sources){try{s.stop();}catch{}s.disconnect();}this.sources=[];}
 async prepareMenu(){if(this.menuBuffer)return;if(!this.menuPromise)this.menuPromise=(async()=>{const r=await fetch('assets/audio/menu-flute-from-001.wav');if(!r.ok)throw Error('Không tải được nhạc menu.');this.menuBuffer=await this.context.decodeAudioData(await r.arrayBuffer());})().catch(e=>{this.menuPromise=null;throw e;});return this.menuPromise;}
 async playMenu(fade=0){if(!this.context||this.context.state!=='running'||this.running||this.menuSource||this.menuStarting)return;this.menuStarting=true;const token=this.menuToken;try{await this.prepareMenu();if(token!==this.menuToken||this.running||this.context.state!=='running')return;const n=this.context.createBufferSource();n.buffer=this.menuBuffer;n.loop=true;
 const now=this.context.currentTime;
 if(fade>0){
   const rise=this.context.createGain();
   rise.gain.setValueAtTime(0,now);
   rise.gain.linearRampToValueAtTime(1,now+fade);
   n.connect(rise).connect(this.musicGain);
   n.onended=()=>rise.disconnect();
 }else n.connect(this.musicGain);
 n.start(now);this.menuSource=n;}finally{this.menuStarting=false;}}
 stopMenu(){this.menuToken=(this.menuToken||0)+1;if(this.menuSource){try{this.menuSource.stop();}catch{}this.menuSource.disconnect();this.menuSource=null;}}
 play(offset=0){if(!this.context||this.context.state!=='running')return false;this.stopMenu();this.stopSources();this.offset=offset;this.anchor=this.context.currentTime+.035;this.running=true;this.source(this.story.audio.music,this.anchor,this.musicGain,offset);this.source(this.story.audio.drum,this.anchor,this.drumGain,offset);
  return true;
 }
 elapsed(){return this.running?Math.max(this.offset,this.offset+this.context.currentTime-this.anchor):this.offset;}
 pause(time=this.elapsed()){this.offset=time;this.running=false;this.stopSources();}
 stop(){this.stopMenu();this.pause(0);}
 get diagnostics(){return{running:this.running,menuPlaying:!!this.menuSource,contextState:this.context?.state||'not-created',files:this.buffers.size,muted:this.config.muted,musicVolume:this.config.musicVolume};}
}
