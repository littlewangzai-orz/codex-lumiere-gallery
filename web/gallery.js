'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const paths={
  tune:'M3 6H7M12 6H21M3 18H12M17 18H21M9.5 3.5a2.5 2.5 0 1 0 .01 0M14.5 15.5a2.5 2.5 0 1 0 .01 0',
  left:'M14 5l-7 7 7 7',right:'M10 5l7 7-7 7',close:'M6 6l12 12M6 18 18 6',
  moon:'M20.8 13A9 9 0 0 1 11 3.2 9 9 0 1 0 20.8 13ZM18 2v5m-2.5-2.5h5',
  sun:'M12 7a5 5 0 1 0 .01 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l1.6 1.6M18.4 18.4 20 20M20 4l-1.6 1.6M5.6 18.4 4 20',
  expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',shrink:'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
  out:'M6 18 18 6M7 6h11v11',preview:'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M9 21h6M12 18v3M8 4v14',
  pause:'M8 5v14M16 5v14',play:'M7 4v16l13-8Z',clock:'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2',
  check:'M4 12l5 5L20 6',return:'M7 7 3 11l4 4M3 11h11a5 5 0 1 1 0 10h-2',
  art:'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1M3 17l6-6 4 4 3-3 5 5M15 7a1.5 1.5 0 1 0 .01 0'
};
function icon(key){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(key==='pause'?3:1.65)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'}
all('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon)));
const names={'梵高':'文森特·梵高','莫奈':'克劳德·莫奈','穆夏':'阿尔丰斯·穆夏'};
const schemes={
  'starry-night':'#1c344e #436797 #8299b2 #cac9a4 #d7ac42',almond:'#315957 #699495 #95beb8 #bdc9ad #eee1be',
  venice:'#48384f #805f73 #bf7260 #d49b57 #e4bd8c',impression:'#304b57 #55717f #879da8 #d7b69e #e58957',
  'mucha-evening':'#39494a #6d776d #b38c60 #d49b6e #e9cda5','mucha-morning':'#405549 #799582 #acb694 #d6b290 #e8d6a3',
  'starry-rhone':'#193e55 #416f85 #729490 #b7ba85 #d6af52',irises:'#2e4b43 #53608e #738f69 #b8a465 #c87f44',
  westminster:'#4f465a #81647b #a08092 #d29487 #edc19c','water-lilies':'#304b48 #507981 #779974 #9d9dc0 #dad3c7',
  'mucha-night':'#2b454b #67797d #9d9c89 #bca879 #eee0bc','mucha-day':'#574530 #967349 #b9a678 #deae6b #eddbb7',
  'cafe-terrace':'#1c3952 #376482 #8c8664 #be8533 #e9c165',sunflowers:'#50452e #967334 #bda347 #d7bc55 #ecdc9f',
  'le-havre':'#253c47 #50646c #738186 #b59469 #e4b578',bridge:'#213f3e #446464 #6d8c67 #8e9e91 #c7c5a2'
};
const artistNames={'梵高':'Vincent van Gogh','莫奈':'Claude Monet','穆夏':'Alphonse Mucha'};
const briefNames={'梵高':'Van Gogh','莫奈':'Monet','穆夏':'Mucha','全部作品':'Collection','全部':'All artists'};
const captions={
 'starry-night':'Follow the sweep of the sky down to the village. The cypress repeats that upward movement in a much darker color.',
 almond:'Compare the dark branches and the pale petals. As the branches run out of the frame, the blue spaces take on shapes of their own.',
 'starry-rhone':'Follow the gold reflections downward. The brushstrokes break each column of light into ripples on the Rhône.',
 irises:'Trace the green leaves as they weave through the blue flowers. Each stem bends in a slightly different direction.',
 'cafe-terrace':'The pool of yellow light under the awning meets a deep blue night. The angle of the tables draws the eye down the street.',
 sunflowers:'Look for the small shifts from lemon to ochre. The petals, seed heads and vase each carry a different shade of yellow.',
 venice:'Look across the water to the silhouette of Venice. The warm glow of the sky reappears in the broken strokes below.',
 impression:'The orange disc of the sun and its reflection stand out against the cool haze. The small boats give the harbor its scale.',
 westminster:'A distant silhouette comes into focus through the shifting light. Look for its edges where sky and water meet.',
 'water-lilies':'Some marks float on the surface, while others suggest reflections. Follow a single patch of color as the two layers meet.',
 'le-havre':'Compare the shapes of the harbor with their reflections in the water. A few strokes turn a solid form into a wavering line.',
 bridge:'The arch leads the eye across the water. Beneath it, small patches of light pick out the lilies from the green reflections.',
 'mucha-morning':'Follow the long curves of the figure and the surrounding plants. Mucha carries the rhythm of the pose into the frame.',
 'mucha-day':'The shape of the tall panel sets a rhythm for the folds of fabric and the curving botanical details.',
 'mucha-evening':'The pose sets the pace of the composition. Notice how the contours of the fabric wind into the surrounding ornament.',
 'mucha-night':'Look at the stillness of the face against the movement of the lines. The repeating curves give the panel a quiet rhythm.'
};
const host=window.chrome?.webview;
let catalog=[],subset=[],filter='全部作品',artwork,state,timer,simulation=true,simulationBefore=true,renderView=null;
let editing=false,saving=false,darkPreview=matchMedia('(prefers-color-scheme:dark)').matches;
const reducedMotion=matchMedia('(prefers-reduced-motion:reduce)');
let profile=null,exportDark=false,playWanted=false,visible=true,serial=0,english=false;
const pad=n=>String(n).padStart(2,'0');
const lang=(cn,en)=>english?en:cn;
const workTitle=a=>english&&a.original?a.original:a.title;
const localKeys={language:'lumiere.language',prefs:'lumiere.preview.v1'};
function readLocal(key){try{return localStorage.getItem(key)}catch{return null}}
function writeLocal(key,value){try{localStorage.setItem(key,value)}catch{/* Private browsing can deny storage. */}}
function say(s){if(!s)return;clearTimeout(timer);$('#toast').textContent=s;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,3600)}
function setLanguage(en){
 english=en;
 document.documentElement.lang=en?'en':'zh-CN';
 document.title=lang('拾光画廊','Lumière')+' · Windows 0.2.0 Beta';
 $('#language').textContent=lang('EN','中文');
 $('#language').lang=lang('en','zh-CN');
 $('#language').title=lang('Switch to English','切换为中文');
 for(const item of all('[data-en]')){
   if(!item.hasAttribute('data-cn'))item.dataset.cn=item.textContent;
   item.textContent=lang(item.dataset.cn,item.dataset.en);
 }
 const labels={
   artists:['按画家筛选','Filter by artist'],options:['画廊设置','Gallery settings'],integration:['桌面画层','Desktop canvas'],restore:['关闭桌面画层','Turn off canvas'],
   mixClose:['关闭分区调节','Close panel settings'],palette:['配色','Palette'],mix:['分区调节','Panel settings'],
   tone:['切换预览配色','Switch preview theme'],prev:['上一幅 (←)','Previous (←)'],next:['下一幅 (→)','Next (→)'],
   full:$('.expanded')?['返回画廊 (Esc)','Back to gallery (Esc)']:['放大欣赏 (F)','Enlarge (F)'],
   sample:['对话页效果模拟','Simulated conversation']
 };
 for(const [id,txt] of Object.entries(labels)){
   const el=$('#'+id);el.setAttribute('aria-label',lang(...txt));
   if(el.matches('button'))el.title=lang(...txt);
 }
 $('.stage').setAttribute('aria-label',lang('作品预览','Artwork preview'));
 $('.info').setAttribute('aria-label',lang('作品资料和壁纸控制','Artwork details and controls'));
 $('#settings [data-close]').setAttribute('aria-label',lang('关闭','Close'));
 $('#contrast').title=lang('均衡宽屏布局的遮罩上限。窄窗和紧凑窗口会自动减淡。','Mask limits for a wide window. A compact view softens the art.');
 for(const el of all('#artists button'))el.textContent=lang(el.dataset.artist,briefNames[el.dataset.artist]);
 for(const el of all('#artist option'))el.textContent=lang(el.value,briefNames[el.value]);
 for(const key of Object.keys(sliders))$('#bars [for="'+key+'"]').textContent=lang(sliders[key],sliderEn[key]);
 if(artwork){
   for(const tile of all('.tile')){
     const a=subset.find(p=>p.id===tile.dataset.id);labelTile(tile,a);
   }
   showDetails(artwork);
   if(editing)mixText();
   redraw();
 }
}
$('#language').onclick=()=>{setLanguage(!english);writeLocal(localKeys.language,english?'en':'zh')};

// Native messages and browser-only previews share the rendering code.
// A browser tab has no path to a running Codex instance.
function onState(msg){
 if(!msg||typeof msg!=='object')return;
 if('visibility' in msg){visible=msg.visibility;syncPlayer();return}
 if(!msg.op||!msg.plan)return;
 const last=state;state=msg;
 if(!last||state.op.tone!==last.op.tone){
   darkPreview=state.op.tone==='dark'||(state.op.tone!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches);
 }
 if(!artwork){
   $('main').inert=$('footer').inert=$('#artists').inert=false;
   group('全部作品',state.op.current||state.plan.id);
 }else if(state.op.current&&state.op.current!==last?.op.current&&artwork.id===last?.op.current){
   group(subset.some(p=>p.id===state.op.current)?filter:'全部作品',state.op.current);
 }
 if(last&&(state.op.motion!==last.op.motion||state.op.effects!==last.op.effects)){
   playWanted=state.op.motion&&state.op.effects>0&&!reducedMotion.matches;
 }
 if(saving&&!state.busy&&(state.note||state.error||Object.entries(levels()).every(([k,v])=>v===state.op[k]))){
   saving=false;if(!state.error)closePanel();
 }
 if(editing)mixText();
 redraw();
 if(msg.error||msg.note)say(msg.error||msg.note);
}
function post(cmd,data={}){
 if(host){host.postMessage({cmd,...data});return}
 if(cmd==='ready'||cmd==='rendered')return;
 if(cmd==='source'){
    const src=artwork.source;
    if(safeSource(src))window.open(src,'_blank','noopener,noreferrer');
    return;
 }
 if(!['settings','levels','apply'].includes(cmd))return;
 const op={...state.op};
 if(cmd==='apply')op.current=data.id;
 else Object.assign(op,data);
 const reset=cmd==='settings'&&['artist','twice','sunrise','sunset','auto'].some(k=>op[k]!==state.op[k]);
 if(reset)op.slot='';
 updatePreview(op,lang('已保存到本地预览。','Saved in this browser.'));
}
function safeSource(value){
 try{
   const u=new URL(value);
   if(u.protocol!=='https:'||u.username||u.password||u.port||u.search)return false;
   return (u.hostname==='commons.wikimedia.org'&&u.pathname.startsWith('/wiki/File:'))||
          (u.hostname==='www.nga.gov'&&u.pathname.startsWith('/artworks/'))||
          (u.hostname==='www.getty.edu'&&u.pathname.startsWith('/art/collection/object/'));
 }catch{return false}
}
function rotation(op,now){
 const t=now.getHours()*60+now.getMinutes(),day=t>=op.sunrise&&t<op.sunset;
 const n=new Date(now);n.setHours(0,0,0,0);if(t<op.sunrise)n.setDate(n.getDate()-1);
 const index=Math.floor(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())/86400000);
 const mode=op.twice?(day?'day':'night'):'daily',next=op.twice&&day?op.sunset:op.sunrise;
 const pool=op.artist==='全部'?catalog:catalog.filter(a=>a.artist===op.artist);
 const matching=pool.filter(a=>a.period===mode);
 const works=matching.length?matching:pool.length?pool:catalog;
 if(!Number.isInteger(op.anchor))op.anchor=index;
 const k=((index-op.anchor)%works.length+works.length)%works.length;
 const when=t<next?'今天 ':'明天 ';
 return {slot:index+'/'+mode,id:works[k].id,next:when+pad(Math.floor(next/60))+':'+pad(next%60)};
}
function updatePreview(op,note=''){
 const plan=rotation(op,new Date());
 if(!catalog.some(a=>a.id===op.current)||(op.auto&&plan.slot!==op.slot))op.current=plan.id;
 op.slot=plan.slot;
 writeLocal(localKeys.prefs,JSON.stringify(op));
 onState({op,plan,note,connection:'offline',startup:false,busy:false});
}
function browserPreview(){
 const op={...presetValues.balanced,transparency:38,tone:'system',layout:'both',adaptive:true,motion:true,auto:true,twice:true,artist:'全部',sunrise:420,sunset:1140,current:'',slot:''};
 try{
   const saved=JSON.parse(readLocal(localKeys.prefs));
   for(const key of Object.keys(op)){
     if(typeof saved?.[key]!==typeof op[key])continue;
     if(typeof op[key]==='number'&&(!Number.isInteger(saved[key])||saved[key]<0||saved[key]>({sunrise:1439,sunset:1439,blur:14}[key]??100)))continue;
     op[key]=saved[key];
   }
   if(Number.isInteger(saved?.anchor))op.anchor=saved.anchor;
 }catch{/* A corrupt local preference must not prevent previews. */}
 if(!catalog.some(a=>a.artist===op.artist))op.artist='全部';
 if(op.twice&&op.sunset<=op.sunrise){op.sunrise=420;op.sunset=1140}
 $('#startupRow').hidden=$('#quit').hidden=true;
 updatePreview(op);
 function tick(){
   const next=rotation(state.op,new Date());
   if(next.slot!==state.plan.slot||next.next!==state.plan.next)updatePreview({...state.op});
 }
 setInterval(tick,15000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
}
function loadCollection(data){
 if(!Array.isArray(data)||!data.length||data.length>Object.keys(schemes).length||
    data.some(a=>!a||typeof a.id!=='string'||!Object.hasOwn(schemes,a.id)||
     typeof a.artist!=='string'||!Object.hasOwn(names,a.artist)||typeof a.title!=='string'||
     typeof a.file!=='string'||!/^[a-z0-9_-]+\.jpe?g$/i.test(a.file)||
     ['credit','original','story','storyEn','source'].some(k=>a[k]!=null&&typeof a[k]!=='string'))||
    new Set(data.map(a=>a.id)).size!==data.length)throw Error('Bad collection');
 catalog=data;
 const artists=Object.keys(names).filter(k=>catalog.some(a=>a.artist===k));
 $('#artists').inert=true;
 for(const key of ['全部作品',...artists]){
   const el=document.createElement('button');
   el.dataset.artist=key;el.textContent=lang(key,briefNames[key]);el.onclick=()=>group(key);$('#artists').append(el);
 }
 for(const key of ['全部',...artists])$('#artist').add(new Option(lang(key,briefNames[key]),key));
 if(host){host.addEventListener('message',e=>onState(e.data));post('ready')}
 else browserPreview();
}
async function init(){
 setLanguage(readLocal(localKeys.language)==='en');
 // File URLs cannot normally fetch neighbouring JSON in Chromium. Let the
 // user open just the local index, without a server or broader file access.
 if(!host&&location.protocol==='file:'){
   const dialog=$('#openCatalog'),picker=$('#catalogFile');
   dialog.addEventListener('cancel',e=>e.preventDefault());
   picker.onchange=async()=>{
     const file=picker.files[0];if(!file)return;
     try{
       if(file.name!=='catalog.json'||file.size>1048576)throw Error();
       loadCollection(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));dialog.close();
     }catch{
       picker.value='';picker.setCustomValidity(lang('请选择此画廊的 catalog.json。','Choose the catalog.json from this gallery.'));
       picker.reportValidity();picker.setCustomValidity('');
     }
   };
   dialog.showModal();return;
 }
 const response=await fetch('catalog.json',{redirect:'error'});
 if(!response.ok)throw Error('Catalog missing');
 loadCollection(await response.json());
}
function labelTile(tile,a){
 tile.title=lang(a.artist,briefNames[a.artist])+' · '+workTitle(a);
 tile.querySelector('span').textContent=workTitle(a);
}
function group(key,id){
 filter=key;subset=catalog.filter(p=>key==='全部作品'||p.artist===key);
 all('#artists button').forEach(el=>{el.classList.toggle('selected',el.dataset.artist===key);el.setAttribute('aria-pressed',el.dataset.artist===key)});
 $('#tiles').replaceChildren();
 for(const a of subset){
   const tile=document.createElement('button');tile.className='tile';tile.dataset.id=a.id;tile.title=a.artist+' · '+a.title;
   const box=document.createElement('div');box.className='thumb';
   const img=new Image();img.alt='';img.src='art/'+a.file;img.draggable=false;
   img.style.objectPosition='center '+({'mucha-night':'35%','mucha-day':'22%','mucha-evening':'29%','mucha-morning':'25%',sunflowers:'28%'}[a.id]||'44%');
   const span=document.createElement('span');span.textContent=a.title;
   box.append(img);tile.append(box,span);labelTile(tile,a);tile.onclick=()=>choose(a);$('#tiles').append(tile);
 }
 choose(subset.find(p=>p.id===id)||subset.find(p=>p.id===artwork?.id)||subset[0]);
}
function choose(a){
 artwork=a;profile=null;serial++;const token=serial;
 const photo=$('#art');photo.src='art/'+a.file;photo.alt=a.artist+'《'+a.title+'》';
 $('#wash').style.backgroundImage='url("art/'+a.file+'")';
 $('.stage').classList.toggle('portrait',a.artist==='穆夏'||a.id==='cafe-terrace'||a.id==='sunflowers');
 $('.stage').style.setProperty('--dream-skin-art','url("art/'+a.file+'")');
 $('#sampleLayer').replaceChildren();
 renderView=createLumiereScene($('.stage'),$('#sampleLayer'),a.id);
 playWanted=state.op.motion&&state.op.effects>0&&!reducedMotion.matches;
 showDetails(a);
 $('#position').textContent=pad(subset.indexOf(a)+1)+'　/　'+pad(subset.length);
 $('.info').scrollTop=0;
 all('.tile').forEach(e=>{const on=e.dataset.id===a.id;e.classList.toggle('active',on);e.setAttribute('aria-pressed',on)});
 const tile=$('.tile.active'),strip=$('#tiles');
 if(tile.offsetLeft<strip.scrollLeft+strip.offsetLeft||tile.offsetLeft+tile.offsetWidth>strip.offsetLeft+strip.scrollLeft+strip.clientWidth)strip.scrollLeft=tile.offsetLeft-strip.offsetLeft-strip.clientWidth/2+tile.offsetWidth/2;
 redraw();
 photo.decode().then(()=>{
   if(token!==serial)return;
   try{profile=LumiereGlass.analyze(a.id,photo)}catch{/* File previews can taint local image canvases. */}
   previewLevels();post('rendered');
 }).catch(()=>{
   if(token===serial)say(lang('此作品未能载入，请检查 art 文件夹。','Artwork unavailable. Check the art folder.'));
 });
}
function showDetails(a){
 const title=workTitle(a);
 $('h1').textContent=title;$('h1').classList.toggle('long',title.length>=(english?15:7));
 $('#original').textContent=english?a.title:(a.original||'');
 $('#painter').textContent=lang(names[a.artist],artistNames[a.artist]);$('#year').textContent=a.year||'';
 $('#period').innerHTML=a.period==='night'?icon('moon')+lang(' 夜间馆藏',' Night'):icon('sun')+lang(' 日间馆藏',' Day');
 const colors=schemes[a.id].split(' ');$('#palette').innerHTML=colors.map(c=>'<i style="background:'+c+'" title="'+c+'"></i>').join('');
 document.documentElement.style.setProperty('--ink',colors[0]);
 $('#story').textContent=lang(a.story||'',a.storyEn||captions[a.id]||a.story||'');
 $('#source span').textContent=english?'Artwork source':(a.credit||'作品资料').split(' · ')[0];
 $('#source').title=(a.credit||a.title)+' · '+lang('查看出处','Open source');
 $('#source').hidden=!safeSource(a.source);
}
function syncPlayer(){
 if(!artwork||!state)return;
 const canAnimate=simulation&&state.op.adaptive&&state.op.motion&&(editing?+$('#effects').value:state.op.effects)>0&&(editing?+$('#strength').value:state.op.strength)>0;
 const moving=!!(canAnimate&&visible&&!document.hidden&&playWanted);
 $('#play').hidden=!canAnimate;
 $('#play').innerHTML=playWanted?icon('pause')+lang('暂停预览','Pause'):icon('play')+lang('播放预览','Play');
 renderView?.pause(!moving);
}
document.addEventListener('visibilitychange',syncPlayer);
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',e=>{if(state?.op.tone==='system'&&artwork){darkPreview=e.matches;previewLevels()}});
reducedMotion.addEventListener('change',()=>{playWanted=state?.op.motion&&!reducedMotion.matches;syncPlayer()});
function redraw(){
 const {op,connection,busy,plan}=state;
 const active=op.current===artwork.id,online=connection==='online'&&!!host,linked=online&&op.linked;
 $('#current').hidden=!active;$('#current').textContent=linked?lang('画层已开启','Canvas on'):lang('已选作品','Selected');
 $('#restore').hidden=!op.linked;
 $('#goActive').hidden=!op.current;
 all('.tile').forEach(e=>e.classList.toggle('on',e.dataset.id===op.current));
 if(!editing)fillSliders(op);
 $('#levelSummary').textContent=op.adaptive?lang('阅读 ','Text ')+op.reading+'%　'+lang('两侧 ','Art ')+op.strength+'%':lang('统一调节','Shared levels');
 previewLevels();
 const next=english?plan.next.replace('今天','Today').replace('明天','Tomorrow'):plan.next;
 $('#when span').textContent=op.auto?(op.twice?lang('昼夜轮换','Day & night'):lang('每日轮换','Daily'))+'　·　'+next+lang(' 换画',''):lang('已暂停轮换　·　更改设置','Rotation paused · Settings');
 $('#status').dataset.state=linked?'linked':connection;
 $('#status span').textContent=linked?
    (state.displayed==='Codex'||state.displayed==='Skydive'?lang('画层已在 '+state.displayed+' 显示过。','Canvas shown on '+state.displayed+'.'):lang('画层已开启，切回 Codex 即可查看。','Canvas on. Switch to Codex to view.')):
    online?lang('当前为模拟预览，已内置 Dynamic Skin。','Preview · Dynamic Skin built in.'):
    host?lang('未找到商店版 Codex，可独立看画。','Store version of Codex not found. Preview only.'):
    lang('浏览器本地预览，选择仅保存在此设备。','Browser preview. Choices stay on this device.');
 $('#apply').innerHTML=busy?lang('正在更新…','Updating…'):
    online?(linked&&active?icon('check')+lang('画层已开启','Canvas is on'):icon('preview')+
      (linked?lang('切换到这幅画','Use this artwork'):lang('开启 Codex 画层','Enable Codex canvas'))):
    active?icon('check')+lang('已选为当前作品','Selected in gallery'):icon('art')+lang('设为画廊当前作品','Select in gallery');
 for(const btn of ['integration','apply','tuning','options','restore','when','mixSave','mixCancel','mixClose','source'])$('#'+btn).disabled=busy;
 if($('#desk').open)deskState();
 $('#mixSave').textContent=saving?lang('正在保存…','Saving…'):lang('保存分区设置','Save panels');
}
const sliderEn={strength:'Artwork',reading:'Reading',left:'Left panel',right:'Right panel',input:'Input box',blur:'Soft focus',effects:'Effects',transparency:'Panels'};
const sliders={strength:'两侧画作浓度',reading:'阅读区透明度',left:'左栏透明度',right:'右栏透明度',input:'输入框透明度',blur:'阅读区柔焦',effects:'两侧动效强度',transparency:'面板透明度'};
const presetValues={
 soft:{strength:66,reading:5,left:10,right:10,input:5,blur:7,effects:42},
 balanced:{strength:82,reading:12,left:18,right:16,input:10,blur:5,effects:68},
 rich:{strength:94,reading:20,left:24,right:22,input:15,blur:5,effects:86}
};
for(const [key,name] of Object.entries(sliders)){
 const row=document.createElement('div');row.className='slider';row.dataset.name=key;
 const max=key==='blur'?14:100;
 row.innerHTML='<label for="'+key+'">'+name+'</label><input type="range" min="0" max="'+max+'" step="1" id="'+key+'"><output id="'+key+'Out" for="'+key+'"></output>';
 $('#bars').append(row);
 $('#'+key).oninput=()=>{
    if(key==='effects'&&state.op.motion&&!reducedMotion.matches)playWanted=+$('#effects').value>0;
    previewLevels()
 };
}
function fillSliders(data){for(const [k,v] of Object.entries(data))if(k in sliders)$('#'+k).value=v}
function levels(){return Object.fromEntries(Object.keys(sliders).map(k=>[k,+$('#'+k).value]))}
function previewGeometry(){
 if(!renderView||!simulation||!state)return;
 const stage=$('.stage'),w=stage.clientWidth,h=stage.clientHeight;
 if(w<=0||h<=0)return;
 const note=$('#textSample').getBoundingClientRect(),layout=stage.getBoundingClientRect();
 const unit=Math.max(.3,w/1880);

 const roof=$('#sampleTitle').getBoundingClientRect().bottom-layout.top+5;
 const config=levels();
 const left=state.op.layout==='center'?0:w*.17,right=state.op.layout==='both'?w*.17:0;
 LumiereGlass.paint(renderView,$('#sampleLayer'),profile,{...config,motion:state.op.motion,adaptive:state.op.adaptive},
   darkPreview,{width:w,height:h,start:left,end:w-right,columnLeft:note.left-layout.left-3,
    columnRight:note.right-layout.left+3,zoom:unit,roof});
}
new ResizeObserver(()=>previewGeometry()).observe($('.stage'));
function updateSafety(v,adaptive){
 const badge=$('#contrast');
 badge.hidden=!adaptive;
 if(!adaptive)return;
 const {reading,peak}=LumiereGlass.limits(v);
 const pct=n=>(n*100).toFixed(1)+'%';
 const risk=v.strength>0&&(v.reading>35||Math.max(v.left,v.right)>55);
 badge.classList.toggle('risk',risk);
 badge.textContent=lang('叠色上限　正文 ','Max tint · Text ')+pct(reading)+lang('　画作边缘 ',' · Wings ')+pct(peak)+
   (risk?lang('　建议调低透明度',' · Try lower settings'):'');
}
function previewLevels(){
 const val=levels(),adaptive=state.op.adaptive;
 for(const key of Object.keys(sliders)){
   const n=val[key];$('#'+key+'Out').textContent=n+(key==='blur'?' px':'%');
   $('#'+key).style.setProperty('--n',(key==='blur'?n*100/14:n)+'%');
   $('#'+key).closest('.slider').hidden=adaptive?key==='transparency':!['transparency','strength'].includes(key);
   $('#'+key).disabled=key==='effects'&&!state.op.motion;
 }
 $('#bars [for="strength"]').textContent=adaptive?lang('两侧画作浓度','Artwork'):lang('壁纸浓度','Wallpaper');
 $('#presets').hidden=!adaptive;
 updateSafety(val,adaptive);
 all('[data-style]').forEach(b=>b.setAttribute('aria-pressed',Object.entries(presetValues[b.dataset.style]).every(([k,n])=>val[k]===n)));
 $('.stage').classList.toggle('sim',simulation);$('.stage').classList.toggle('originalShell',!adaptive);
 $('#simulate').innerHTML=icon('preview')+(simulation?lang('查看原画','Original'):lang('界面预览','Preview'));
 $('#tone').innerHTML=icon(darkPreview?'sun':'moon')+(darkPreview?lang('浅色预览','Light'):lang('深色预览','Dark'));
 $('.stage').dataset.layout=state.op.layout||'both';
 if(!simulation)renderView?.levels({...val,motion:false},darkPreview);
 $('.stage').dataset.mode=darkPreview?'dark':'light';
 previewGeometry();syncPlayer();
}
function mixText(){
 $('#mixTip').textContent=state.op.adaptive?lang('透明度越高，透出的画面越多。建议阅读区不超过 20%。','Higher transparency reveals more of the painting. Try 20% or less for reading.'):lang('当前为统一透明度。可在设置中开启分区显示。','Native colors are on. Enable panels in rotation settings.');
 $('#mixNote').textContent=state.op.linked&&state.connection!=='online'?lang('联动已暂停，此时只能预览。','Sync paused. Preview only.'):!state.op.motion?lang('动效已关闭，可在轮换设置中开启。','Motion is off. Enable it in rotation settings.'):state.op.linked?lang('保存后同步到 Codex，适用于全部画作。','Changes sync with Codex for all paintings.'):lang('保存后应用于全部画作的本地预览。','Changes affect all gallery previews.');
}
function openPanel(){
 if(state.busy||editing)return;
 simulationBefore=simulation;simulation=true;editing=true;
 $('.info').hidden=true;$('#mix').hidden=false;$('#mix').scrollTop=0;
 mixText();
 $('#simulate').hidden=true;fillSliders(state.op);previewLevels();$(state.op.adaptive?'#reading':'#strength').focus({preventScroll:true});
}
function closePanel(){
 editing=false;simulation=simulationBefore;
 $('#mix').hidden=true;$('.info').hidden=false;$('#simulate').hidden=false;
 fillSliders(state.op);previewLevels();$('#tuning').focus({preventScroll:true});
}
$('#tuning').onclick=openPanel;
$('#mixClose').onclick=$('#mixCancel').onclick=()=>{if(!saving)closePanel()};
$('#mixSave').onclick=()=>{
 if(state.busy||saving)return;
 saving=true;$('#mixSave').disabled=true;post('levels',levels());
};
all('[data-style]').forEach(b=>b.onclick=()=>{fillSliders(presetValues[b.dataset.style]);playWanted=state.op.motion&&!reducedMotion.matches;previewLevels()});
$('#tone').onclick=()=>{darkPreview=!darkPreview;previewLevels()};
$('#simulate').onclick=()=>{simulation=!simulation;previewLevels()};
function move(i){choose(subset[(subset.indexOf(artwork)+i+subset.length)%subset.length])}
$('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1);
$('#goActive').onclick=()=>group('全部作品',state.op.current);
$('#tiles').onwheel=e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();$('#tiles').scrollBy({left:e.deltaY*2,behavior:'instant'})}};
$('#play').onclick=()=>{playWanted=!playWanted;syncPlayer()};
$('#full').onclick=()=>{const expanded=$('.stage').classList.toggle('expanded');$('#full').innerHTML=icon(expanded?'shrink':'expand');$('#full').title=expanded?lang('返回画廊 (Esc)','Back to gallery (Esc)'):lang('放大欣赏 (F)','Enlarge (F)');$('#full').setAttribute('aria-label',$('#full').title)};
$('.stage').ondblclick=e=>{if(!e.target.closest('button'))$('#full').click()};
$('#restore').onclick=()=>{
 if(!state.busy&&state.op.linked)post('restore');
};
$('#apply').onclick=()=>{
 if(state.connection==='online'&&(!state.op.linked||state.op.current===artwork.id)){openDesk();return}
 if(state.busy)return;
 if(state.op.current===artwork.id&&(state.op.linked||state.connection!=='online')){
   say(lang('已经是当前作品。','This artwork is already selected.'));return;
 }
 post('apply',{id:artwork.id,localOnly:state.connection!=='online'});
};
$('#source').onclick=()=>{if(safeSource(artwork.source))post('source',{id:artwork.id})};
function deskState(){
 const linked=state.op.linked,available=host&&state.connection==='online';
 $('#deskState').textContent=available?(linked?lang('正在使用画层。','Canvas is on.'):
    lang('准备显示《'+artwork.title+'》。','Ready to show '+workTitle(artwork)+'.')):
    lang('此处为预览。桌面画层需要 Windows 客户端和商店版 Codex。','Preview only. The desktop canvas requires the Windows app and Store version of Codex.');
 $('#legacy').hidden=!state.legacy;
 const checks=[];
 if(linked)checks.push(state.sawCodex?lang('✓ Codex 画层与点击穿透','✓ Codex canvas and hit test'):lang('等待 Codex 前台窗口','Waiting for Codex'));
 if(linked&&state.sawSkydive)checks.push(lang('✓ Skydive 画层与点击穿透','✓ Skydive canvas and hit test'));
 if(state.dotRequested){
   checks.push(lang('✓ Windows 已接受 Dot 请求','✓ Windows accepted Dot launch'));
   checks.push(state.dotForeground?lang('✓ 检测到商店版前台窗口','✓ Store app in foreground'):lang('未确认商店版前台窗口','Store app foreground not confirmed'));
   checks.push(state.dotResponsive?lang('✓ Skydive 窗口有响应','✓ Skydive window responded'):lang('未确认 Skydive 窗口','Skydive window not confirmed'));
 }
 $('#seen').hidden=!checks.length;
 $('#seen').textContent=checks.join('  ·  ');
 $('.launch').hidden=!available;
 $('#deskAction').textContent=available?(linked?lang('关闭画层','Turn off'):lang('开启画层','Enable canvas')):lang('返回画廊','Return');
 $('#deskAction').disabled=!!state.busy;
}
function openDesk(){if(!state.busy){deskState();$('#desk').showModal()}}
$('#integration').onclick=openDesk;
$('#deskAction').onclick=()=>{
 $('#desk').close();
 if(state.op.linked)post('restore');
 else if(host&&state.connection==='online')post('apply',{id:artwork.id});
};
for(const [id,cmd] of [['launchDot','skydive'],['launchCodex','codex']]){
 $('#'+id).onclick=()=>{$('#desk').close();post(cmd)};
}
function themeCode(dark){
 const [surface,,ink]=renderView.palette(dark).map(c=>'#'+c);
 const accent=renderView.accent(dark);
 const semanticColors=dark?{diffAdded:'#8bdcb1',diffRemoved:'#ffa4a0',skill:'#d4b6ff'}:{diffAdded:'#176044',diffRemoved:'#992f37',skill:'#644393'};
 return 'codex-theme-v1:'+JSON.stringify({codeThemeId:'codex',theme:{accent,contrast:55,fonts:{code:null,ui:null},
   ink,opaqueWindows:true,semanticColors,surface},variant:dark?'dark':'light'});
}
function fillTheme(){
 $('#themeValue').value=themeCode(exportDark);
 $('#themeTitle').textContent=workTitle(artwork)+'  ·  '+(exportDark?lang('深色','Dark'):lang('浅色','Light'));
 $('#switchTheme').textContent=exportDark?lang('改为浅色','Light colors'):lang('改为深色','Dark colors');
 $('#copyResult').textContent='';
}
$('#themeButton').onclick=()=>{$('#desk').close();exportDark=darkPreview;fillTheme();$('#theme').showModal()};
$('#switchTheme').onclick=()=>{exportDark=!exportDark;fillTheme()};
$('#copyTheme').onclick=async()=>{
 const value=$('#themeValue');
 try{await navigator.clipboard.writeText(value.value);$('#copyResult').textContent=lang('已复制配色。','Copied.')}
 catch{value.focus();value.select();$('#copyResult').textContent=lang('代码已选中，按 Ctrl+C 复制。','Press Ctrl+C to copy the selected text.')}
};
function optFields(){
 $('#prefs fieldset').disabled=!$('#auto').checked;
 $('#moonlabel').hidden=!$('#twice').checked;$('#sunset').disabled=!$('#twice').checked;
 $('#sunlabel span').textContent=$('#twice').checked?lang('日间','Day'):lang('换画时间','Change at');
}
function openOptions(){
 const op=state.op;
 $('#scheduleScope').textContent=!host?lang('画廊页面打开时自动换画，选择仅保存在当前浏览器。','Rotation runs while this page is open. Settings stay in this browser.'):state.connection==='online'&&op.linked?lang('关窗后在托盘继续轮换。退出画廊会关闭画层，下次打开时需要重新启用。','Closing keeps the canvas active in the tray. After quitting, enable it again manually.'):lang('设置仅用于画廊。关闭窗口后，画廊在托盘中继续轮换。','Only the gallery changes. Closing the window keeps rotation running in the tray.');
 $('#toneSetting').value=op.tone||'system';$('#layoutSetting').value=op.layout||'both';
 for(const key of ['auto','twice','motion','adaptive'])$('#'+key).checked=op[key];
 $('#artist').value=op.artist;if(!$('#artist').value)$('#artist').value='全部';$('#startup').checked=state.startup;
 for(const key of ['sunrise','sunset'])$('#'+key).value=pad(Math.floor(op[key]/60))+':'+pad(op[key]%60);
 $('#sunset').setCustomValidity('');optFields();$('#settings').showModal();
}
$('#auto').onchange=optFields;$('#twice').onchange=optFields;
$('#options').onclick=openOptions;$('#when').onclick=openOptions;
$('#prefs').oninput=()=>$('#sunset').setCustomValidity('');
$('#prefs').onsubmit=e=>{
 e.preventDefault();const data={artist:$('#artist').value,tone:$('#toneSetting').value,layout:$('#layoutSetting').value};
 for(const key of ['auto','twice','motion','adaptive','startup'])data[key]=$('#'+key).checked;
 for(const key of ['sunrise','sunset']){const [h,m]=$('#'+key).value.split(':').map(Number);data[key]=60*h+m}
 if(data.auto&&data.twice&&data.sunrise>=data.sunset){$('#sunset').setCustomValidity(lang('夜间时间应当晚于日间时间。','Night must start after day.'));$('#sunset').reportValidity();return}
 if(data.twice&&!data.auto&&data.sunrise>=data.sunset){data.sunrise=state.op.sunrise;data.sunset=state.op.sunset;data.twice=state.op.twice}
 if(data.twice&&data.sunrise>=data.sunset)data.sunset=Math.min(1439,data.sunrise+60);
 $('#settings').close();post('settings',data);
};
all('[data-close]').forEach(el=>el.onclick=()=>el.closest('dialog').close());
$('#quit').onclick=()=>post('quit');
document.onkeydown=e=>{
 if(e.key==='Escape'&&editing&&!saving&&!$('dialog[open]')&&!$('.expanded')){closePanel();return}
 if(e.ctrlKey||e.metaKey||e.altKey||!artwork||$('dialog[open]')||e.target.matches('input,select'))return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
 if(e.key==='Escape'&&$('.expanded')||e.key.toLowerCase()==='f'&&!e.ctrlKey)$('#full').click();
};
init().catch(e=>say(lang('未能读取馆藏，请检查 catalog.json 和 art 文件夹。','Cannot load collection. Check catalog.json and the art folder.')));
