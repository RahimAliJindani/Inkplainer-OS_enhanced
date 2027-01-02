'use strict';
// DoodleVela enhancements © 2026 Rahim Jindani. See NOTICE and LICENSE.
function fileBudget(files,max){
  if(Array.from(files).reduce((sum,file)=>sum+file.size,0)>max)throw Error('Select smaller files.');
}
const $ = id => document.getElementById(id);
const canvas = $('screen'), ctx = canvas.getContext('2d');
let scenes=[], current=0, time=0, running=false, audio=null, ac, source, recording=false;
function scene(title='New scene',caption='',seconds=5,effect='draw'){
  return {title,caption,seconds,effect};
}
function preset(){
  $('brand').value='Little Artists';
  scenes=[
    scene('What can you draw with one circle?','Grab a pencil.',3),
    scene('01   Observe','Follow the curve up to the stem.',4,'fade'),
    scene('02   Visualise','Picture a circle with a dip at the top.',4),
    scene('03   Construct','Sketch lightly. Add a stem and a leaf.',5),
    scene('04   Refine','Leave a bright spot. Shade the lower curve.'),
    scene('05   Create independently','Can you sketch and shade a pear from memory?'),
    scene('06   Create collectively','Imagine an art therapy workshop where we draw and chat together.',7),
    scene('Draw your next page','Find Food & Kitchen Adventures by Rahim Jindani on Amazon.',5,'still')
  ];
  select(0);
}
const start=i=>scenes.slice(0,i).reduce((v,s)=>v+s.seconds,0);
const total=()=>start(scenes.length);
function locate(t){
  let offset=0;
  for(let i=0;i<scenes.length;i++){
    if(t<offset+scenes[i].seconds || i===scenes.length-1)
      return [i,(t-offset)/scenes[i].seconds];
    offset+=scenes[i].seconds;
  }
}
function textBlock(str,y,size,colour,weight=700){
  ctx.fillStyle=colour;
  ctx.textAlign='center';
  let lines;
  do {
    ctx.font=weight+' '+size+'px sans-serif';
    lines=[''];
    for(const word of str.trim().split(/\s+/)){
      const last=lines.length-1, value=(lines[last]+' '+word).trim();
      if(lines[last] && ctx.measureText(value).width>880) lines.push(word);
      else lines[last]=value;
    }
    if(lines.length<=3) break;
    size-=3;
  }while(size>26);
  lines.forEach((l,i)=>ctx.fillText(l,520,y+(i-(lines.length-1)/2)*size*1.18,880));
}
function render(t,preview=false){
  const [i,f]=locate(t), s=scenes[i];
  ctx.fillStyle='white';ctx.fillRect(0,0,1080,1920);
  textBlock($('brand').value,191,48,'#007460');
  textBlock(s.title,385,78,'#162c47');
  const p=preview?1:Math.min(1,f/.76);
  if(s.img){
    const scale=Math.min(890/s.img.width,800/s.img.height);
    const w=s.img.width*scale,h=s.img.height*scale,x=520-w/2,y=930-h/2;
    ctx.save();
    if(s.effect==='fade') ctx.globalAlpha=Math.min(1,p*3);
    const draw=s.effect==='draw'&&p<1;
    const band=h/18,k=Math.floor(p*18), r=p*18-k, tip=k%2?1-r:r;
    if(draw){
      ctx.beginPath();ctx.rect(x,y,w,k*band);
      ctx.rect(x+(k%2?tip*w:0),y+k*band,r*w,band);
      ctx.clip();
    }
    ctx.drawImage(s.img,x,y,w,h);ctx.restore();
    if(draw){
      ctx.save();ctx.translate(x+tip*w,y+(k+.5)*band);ctx.rotate(.65);
      ctx.fillStyle='#f7b943';ctx.fillRect(-13,-170,26,145);
      ctx.beginPath();ctx.moveTo(-13,-25);ctx.lineTo(0,0);ctx.lineTo(13,-25);
      ctx.fillStyle='#343331';ctx.fill();ctx.restore();
    }
  } else if(!recording) textBlock('Add scene artwork',930,44,'#77868c');
  textBlock(s.caption,1480,53,'#173951',500);
  $('clock').textContent='Scene '+(i+1)+'  ·  '+t.toFixed(1)+' / '+total()+' s';
  $('seek').max=total();$('seek').value=t;
}
function rail(){
  $('rail').replaceChildren(...scenes.map((s,i)=>{
    const b=document.createElement('button');
    b.textContent=(i+1)+' · '+s.title;b.className=i===current?'active':'';
    b.onclick=()=>select(i);return b;
  }));
}
function select(i){
  stop();current=i;time=start(i);
  for(const id of ['title','caption','seconds','effect']) $(id).value=scenes[i][id];
  rail();$('rail').children[i].scrollIntoView({block:'nearest',inline:'nearest'});
  render(time,true);
}
function stop(){
  running=false;source?.stop();source=null;$('play').textContent='Play';
}
for(const id of ['title','caption','seconds','effect','brand']) $(id).oninput=()=>{
  stop();time=start(current);
  if(id!=='brand') scenes[current][id]=id==='seconds'?Math.min(60,Math.max(1,Math.round(+$(id).value||1))):$(id).value;
  rail();render(time,true);
};
$('seconds').onchange=()=>{$('seconds').value=scenes[current].seconds};
$('seek').oninput=()=>{stop();time=+$('seek').value;render(time)};
$('sample').onclick=()=>{if(confirm('Replace the timeline with Little Artists?'))preset()};
$('add').onclick=()=>{if(scenes.length>=100)return notify('100 scene limit');scenes.splice(current+1,0,scene());select(current+1)};
$('remove').onclick=()=>{if(scenes.length>1){scenes.splice(current,1);select(Math.min(current,scenes.length-1))}};
function move(d){
  const i=current+d;if(!scenes[i])return;
  scenes.splice(i,0,scenes.splice(current,1)[0]);select(i);
}
$('left').onclick=()=>move(-1);$('right').onclick=()=>move(1);
function notify(msg){$('msg').textContent=msg}
function action(id,event,fn){
  $(id)[event]=async()=>{
    try{if($(id).type==='file')fileBudget($(id).files,id==='art'?24000000:id==='load'?40000000:8000000);await fn()}catch(e){notify(e.message)}
    finally{if($(id).type==='file') $(id).value=''}
  };
}
function data(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(file);
  });
}
async function image(url){
  if(typeof url!=='string'||url.length>12000000||!/^data:image\/(jpeg|png|webp);base64,/.test(url)) throw Error('Use JPEG, PNG or WebP.');
  const img=new Image();img.src=url;await img.decode();return img;
}
for(const id of ['one','art'])action(id,'onchange',async()=>{
  const files=Array.from($(id).files).sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}));
  const first=id==='one'?current:0;
  if(files.length>100)throw Error('Maximum 100 images.');
  const imgs=[];let pixels=0;
  for(const file of files){
    const pic=await image(await data(file));
    pixels+=pic.width*pic.height;
    if(pixels>32000000)throw Error('Use smaller artwork.');
    imgs.push(pic);
  }
  imgs.forEach((img,i)=>{(scenes[first+i]??=scene()).img=img});
  select(first);notify(imgs.length+' image(s) ready');
});
function download(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
$('save').onclick=()=>{
  const rows=scenes.map(({img,...s})=>({...s,src:img?.src}));
  download(new Blob([JSON.stringify({brand:$('brand').value,scenes:rows})],{type:'application/json'}),'storyboard.json');
};
function validate(rows){
  if(!Array.isArray(rows)||!rows.length||rows.length>100)throw Error('Expected 1–100 scenes.');
  return rows.map(s=>{
    if(typeof s.title!=='string'||typeof s.caption!=='string'||!Number.isInteger(s.seconds)||s.seconds<1||s.seconds>60)
      throw Error('Invalid scene title, caption or duration.');
    return scene(s.title.slice(0,60),s.caption.slice(0,125),s.seconds,['fade','still'].includes(s.effect)?s.effect:'draw');
  });
}
action('load','onchange',async()=>{
  const doc=JSON.parse(await $('load').files[0].text()),rows=validate(doc.scenes);
  let pixels=0;
  for(const [i,s] of rows.entries()){
    if(!doc.scenes[i].src)continue;
    s.img=await image(doc.scenes[i].src);
    pixels+=s.img.width*s.img.height;
    if(pixels>32000000)throw Error('Use smaller artwork.');
  }
  scenes=rows;$('brand').value=String(doc.brand||'').slice(0,45);audio=null;select(0);notify('Project loaded. Reattach any audio.');
});
action('draft','onclick',async()=>{
  if(location.protocol==='https:')throw Error('Use the local edition for Ollama.');
  if(!$('brief').value.trim())throw Error('Enter a brief first.');
  notify('Drafting locally…');
  const response=await fetch('http://127.0.0.1:11434/api/generate',{method:'POST',redirect:'error',credentials:'omit',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({model:$('model').value,format:'json',stream:false,prompt:'Return JSON {"scenes":[{"title":"short heading","caption":"short spoken line","seconds":5}]}. Use integer seconds from 1 to 60. Write a short vertical video storyboard for: '+$('brief').value})});
  if(!response.ok)throw Error('Check Ollama and the model name.');
  const rows=validate(JSON.parse((await response.json()).response).scenes);
  if(confirm('Replace your timeline with '+rows.length+' AI scenes?')){scenes=rows;select(0)}
  notify('Draft complete');
});
action('sound','onchange',async()=>{
  ac??=new AudioContext();
  audio=await ac.decodeAudioData(await $('sound').files[0].arrayBuffer());
  notify('Audio loaded: '+audio.duration.toFixed(1)+' s. Ends at the last scene.');
});
$('clear').onclick=()=>{stop();audio=null;notify('Audio removed')};
let generation=0;
async function run(save){
  if(running){if(!recording)stop();return}
  if(save && scenes.some(s=>!s.img) && !confirm('Some scenes have no image. Export text only for those scenes?'))return;
  if(save||time>=total())time=0;
  const token=++generation,offset=time;
  let stream,rec,dest;
  if(audio)await ac.resume();
  if(save){
    const type=['video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!type)throw Error('Video recording is unavailable. Try Chrome.');
    stream=canvas.captureStream(30);
    if(audio){
      dest=ac.createMediaStreamDestination();
      stream.addTrack(dest.stream.getAudioTracks()[0]);
    }
    const chunks=[];let interrupted=false;
    const hidden=()=>{if(document.hidden){interrupted=true;generation++;stop();if(rec.state==='recording')rec.stop()}};
    document.addEventListener('visibilitychange',hidden);
    rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:8000000});
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    rec.onstop=()=>{
      document.removeEventListener('visibilitychange',hidden);
      recording=false;$('seek').disabled=false;document.querySelector('article').inert=false;
      stream.getTracks().forEach(t=>t.stop());
      if(interrupted||!chunks.length)return notify('Export failed. Try Chrome.');
      download(new Blob(chunks,{type}),'reel.'+type.split('/')[1]);notify('Export ready');
    };
    recording=true;render(0);rec.start();
    $('seek').disabled=true;
    document.querySelector('article').inert=true;
    notify('Recording in real time. Keep this tab visible.');
  }
  if(audio && offset<audio.duration){
    source=ac.createBufferSource();source.buffer=audio;source.connect(dest||ac.destination);source.start(0,offset);
  }
  running=true;$('play').textContent=save?'Recording…':'Pause';
  const began=performance.now();
  function tick(){
    if(!running||token!==generation)return;
    time=Math.min(total(),offset+(performance.now()-began)/1000);render(time);
    if(time<total())requestAnimationFrame(tick);
    else{
      stop();
      if(save){
        if(rec.state!=='inactive')rec.stop();
        recording=false;$('seek').disabled=false;document.querySelector('article').inert=false;
      }
    }
  }
  tick();
}
action('play','onclick',()=>run(false));
action('exportBtn','onclick',()=>{if(!recording){stop();return run(true)}});
preset();
