export function momentAt(story,time){
 const t=Math.max(0,Math.min(time,story.duration));
 let scene=0;for(let i=1;i<story.scenes.length;i++)if(t>=story.scenes[i].start)scene=i;
 let cue=-1;for(let i=0;i<story.cues.length;i++)if(t>=story.cues[i].start)cue=i;
 const current=story.scenes[scene],local=t-current.start;
 const transition=scene===0?story.prelude.transitionEnd:.95;
 return{scene,cue:cue>=0&&t<=story.cues[cue].end?cue:-1,progress:Math.max(0,Math.min(1,local/(current.end-current.start))),previous:scene===0?0:scene,mix:Math.min(1,local/transition),image:scene+1};
}
export function clockLabel(time){const total=Math.max(0,Math.floor(time));return Math.floor(total/60)+':'+String(total%60).padStart(2,'0');}
