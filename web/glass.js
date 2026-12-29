/* Shared by the gallery preview and the click-through desktop canvas.
   The only pixels sampled by Dynamic Skin are the 16 local JPEGs. */
const LumiereGlass = (() => {
  'use strict';
  const cache=new Map();
  const px=n=>Math.round(n*10)/10+'px';
  const unit=n=>Math.max(0,Math.min(1,n/100));
  const alpha=n=>'rgba(0,0,0,'+Math.max(0,Math.min(.46,n)).toFixed(4)+')';
  function limits(c,slim=false){
    const on=c.strength>0?1:0;
    return {peak:unit(c.strength)*(slim?.18:.46),
      reading:unit(c.reading)*.21*on,input:unit(c.input)*.21*on,
      left:unit(c.left)*.44*on,right:unit(c.right)*.44*on};
  }
  function analyze(id,img) {
    if(!cache.has(id))cache.set(id,DynamicSkin.analyze(img));
    return cache.get(id);
  }
  function zones(w,h,layout='both',compact=false){
    const single=layout==='center'||w<820||compact;
    const left=single?0:Math.min(w*.20,260);
    const right=layout==='both'&&!single&&w>=1210?Math.min(w*.20,300):0;
    const mid=(left+w-right)/2;
    const gap=w-left-right;
    const slim=gap<1040||compact;
    const column=Math.min(760,gap*(slim?.72:.82));
    return {width:w,height:h,start:left,end:w-right,columnLeft:mid-column/2,
      columnRight:mid+column/2,roof:Math.min(84,h*.17),zoom:Math.min(1,gap/970),slim};
  }
  function paint(scene,canvas,stats,config,dark,g){
    const c=config.adaptive===false?{...config,left:config.transparency,right:config.transparency,
      reading:config.transparency,input:config.transparency,blur:0,effects:0,motion:false}:config;
    const tint=DynamicSkin.palette(stats?.accentRgb,dark?'dark':'light');
    const set=(name,val)=>canvas.style.setProperty('--glass-'+name,String(val));
    set('accent',tint.accent);set('base',tint.panelAlt);
    set('focus',((stats?.focusX??.5)*100).toFixed(1)+'%');
    const {width:w,height:h,start:a,end:b,columnLeft:l,columnRight:r,roof,zoom=1}=g;
    const slim=g.slim||h<260;
    const m=limits(c,slim);
    const left=alpha(m.left),right=alpha(m.right);
    const middle=alpha(m.reading);
    const art=alpha(m.peak),input=alpha(m.input);
    const leftWing=l-a,rightWing=b-r;
    const lm=px(a+leftWing*.26),rm=px(b-rightWing*.26);
    const l2=px(l-leftWing*.50),r2=px(r+rightWing*.50);
    set('across','linear-gradient(to right,'+[
      left+' 0',left+' '+px(a),art+' '+lm,art+' '+l2,'transparent '+px(l),
      'transparent '+px(r),art+' '+r2,art+' '+rm,right+' '+px(b),right+' 100%'
    ].join(',')+')');
    set('down','linear-gradient(transparent 0,rgba(0,0,0,.24) '+px(roof*.88)+',#000 '+px(roof+Math.min(h*.22,150*zoom))+')');
    const foot=Math.min(h*.23,152*zoom),feather=Math.min(h*.055,36*zoom);
    set('column','linear-gradient(90deg,transparent '+l2+',black '+px(l)+',black '+px(r)+',transparent '+r2+')');
    set('vertical','linear-gradient('+middle+' '+px(h-foot)+','+input+' '+px(h-foot+feather)+')');
    // Preserve light detail against dark desktops. Keep an actual alpha
    // ceiling even if the user sets every slider to 100.
    const brightness=stats?.brightness??.5;
    set('brightness',dark?Math.min(1.42,1.07+(.59-brightness)*.79):Math.max(.83,1.08-(brightness-.48)*.51));

    canvas.setAttribute('data-ds-safe',stats?.safeArea||'center');
    scene.levels({...c,reading:Math.min(100,c.reading*3.8),left:Math.min(100,c.left*2.6),right:Math.min(100,c.right*2.6)},dark);
    scene.layout(g);
  }
  return Object.freeze({analyze,zones,paint,limits});
})();
