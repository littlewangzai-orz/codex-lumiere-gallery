(() => {
  'use strict';
  const bridge=window.chrome?.webview;
  if(!bridge)return;
  const frame=document.getElementById('canvas');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const dim=matchMedia('(prefers-color-scheme: dark)');
  let selected,request=0,paused=false,compact=false,raf=0;
  const alert=(status,sequence=0)=>bridge.postMessage({status,sequence});
  function draw(){
    if(!selected)return;
    const {scene,canvas,stats,config}=selected;
    const dark=config.tone==='dark'||(config.tone!=='light'&&dim.matches);
    LumiereGlass.paint(scene,canvas,stats,config,dark,
      LumiereGlass.zones(innerWidth,innerHeight,config.layout,compact));
    scene.pause(paused||document.hidden||reduced.matches);
  }
  function schedule(){
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw()});
  }
  async function change(m){
    const token=++request, config=m.config;
    if(!/^[a-z0-9-]{1,30}$/.test(m.id)||!config)throw Error('Invalid artwork');
    if(selected?.id===m.id){
      selected.config=config;
    }else{
      const image=new Image();
      image.src='art/'+m.id+'.jpg';
      await image.decode();
      if(token!==request)return;
      const stats=LumiereGlass.analyze(m.id,image);
      const group=document.createElement('div');
      group.className='glass-frame';
      group.style.setProperty('--dream-skin-art','url("art/'+m.id+'.jpg")');
      const canvas=document.createElement('div');
      group.appendChild(canvas);
      const scene=createLumiereScene(group,canvas,m.id);
      if(!scene)throw Error('Missing scene');
      const old=selected?.group;
      selected?.scene.pause(true);
      selected={group,id:m.id,stats,config,canvas,scene};
      frame.appendChild(group);
      DynamicSkin.frame(old,config.motion&&!paused&&!document.hidden);
    }
    draw();
    // Acknowledge our own canvas only. The native host separately checks
    // window ownership, position, visibility and the input pass-through flags.
    if(!CSS.supports('mask-composite','intersect')||
        getComputedStyle(selected.canvas).maskImage==='none')throw Error('Missing masks');
    alert('painted',m.sequence);
  }
  bridge.addEventListener('message',({data})=>{
    if(data?.action==='show')change(data).catch(()=>alert('error',data.sequence));
    else if(data?.action==='visibility'){
      paused=!!data.paused;
      compact=!!data.compact;
      if(paused)DynamicSkin.clear();
      draw();
    }
  });
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('resize',schedule);
  reduced.addEventListener('change',schedule);
  dim.addEventListener('change',schedule);
  alert('ready');
})();
