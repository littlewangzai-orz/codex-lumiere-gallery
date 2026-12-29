/* Shared local artwork renderer. Only the artwork id and numeric preferences
   enter from a theme. Never evaluate theme strings or read message contents. */
function createLumiereScene(scope, canvas, id) {
  'use strict';
  // type, light canvas/rail/ink/accent, dark canvas/rail/ink/accent, highlight, location
  const editions = {
    'almond':       'blossom e6f5f5 cde8e9 132d31 25636b 102c30 10363a e2f5f2 82cecb fff0db 44',
    'starry-night': 'stars e9eff8 cfdcf0 162942 355687 111f35 1c304e e6eef9 f0cf77 fde992 27',
    'starry-rhone': 'river e6f1f6 c5dfe6 132f42 235c74 0b2534 103249 e0f1fa edd288 ffeca7 42',
    'irises':       'iris eaf2ec d7e6d8 1b352e 465692 162922 20352e e7f1eb bbc6ff c2c9ff 52',
    'cafe-terrace': 'cafe f5f1e5 e4dfc9 243747 285e78 172634 203548 fff1d4 f1c774 ffd071 39',
    'sunflowers':   'seeds faf3db f2e6b9 382e1b 805412 261d14 34281b fff2cf eac771 ffe09a 35',
    'impression':   'dawn eaf1f3 d1e1e6 1a333f 875238 192934 213a45 f0f6f6 f4ac7e ffbc8d 45',
    'venice':       'sunset f9eee5 f1daca 412731 8b463c 302029 442c38 fdeadd f7b180 ffc07b 48',
    'westminster':  'haze f5edf3 e9dae8 3e2d40 7d4563 29202f 372c3f f9e9f4 f3b4a0 ffd5a2 53',
    'water-lilies': 'pond e6f3ef cde6e0 143433 326462 112b2d 183a38 e4f3ec b6dfc4 fff6dd 48',
    'le-havre':     'harbor e7eff1 d2e1e5 18313d 395f6e 122330 1d3342 e6f3f4 f1c384 ffd595 45',
    'bridge':       'garden e9f3e7 d7e8d5 203629 396745 142b24 20392c e5f4eb c2df99 e5ffd7 55',
    'mucha-morning':'gilt f6f3e1 e5e6cc 303724 48623b 232e27 303c30 f8f0d7 e1c981 f8df9e 32',
    'mucha-day':    'gilt fbf1db f0dfb8 422f1b 875626 332617 403221 fdf1d3 f6cb7d ffe5aa 28',
    'mucha-evening':'gilt f9eddf eed8bf 3c3023 89532e 2e251e 3b3023 fcebd5 f2bf7b fbd793 33',
    'mucha-night':  'gilt eaf1ee d5e2de 1c3335 345e63 14282c 20373c f3edda dfc483 f6d893 35'
  };
  if (!Object.hasOwn(editions,id)) return null;
  const [style,day,dayRail,dayInk,dayLink,night,nightRail,nightInk,nightLink,light,y] = editions[id].split(' ');
  const portrait=['gilt','cafe','seeds'].includes(style);
  const node=(name,parent=canvas)=>{
    const n=document.createElement('div');
    n.className='lm2-'+name; parent.appendChild(n);return n;
  };
  const prop=(el,k,v)=>{
    const key='--ds-lm-'+k, val=String(v);
    if(el.style.getPropertyValue(key)!==val)el.style.setProperty(key,val);
  };
  const set=(k,v)=>prop(scope,k,v);
  const attr=(el,k,v)=>{if(el.getAttribute(k)!==v)el.setAttribute(k,v)};
  attr(canvas,'class','lm2-canvas');
  attr(canvas,'aria-hidden','true');
  attr(canvas,'inert','');
  attr(canvas,'data-lm-style',style);
  attr(canvas,'data-lm-portrait',portrait?'yes':'no');
  set('glow','#'+light); set('y',y+'%');
  attr(canvas,'data-lm-id',id);
  const clear=node('art'), wings=[], skies=[];
  const nightScene=['stars','river','cafe'].includes(style);
  if(style==='gilt'){
    const [x,top,scale]={
      'mucha-morning':[18,5,175], 'mucha-day':[82,3,165],
      'mucha-evening':[77,6,182], 'mucha-night':[24,1,190]
    }[id];
    prop(canvas,'lx',x+'%');prop(canvas,'ly',top+'%');prop(canvas,'ls',scale+'%');
  }
  const durations=[18,23,20.5,26.7,17.3,24.6,21.4,27.5,19.6,25.4,22.6];
  function decorate(sky,side){
    const fx=node('effects',sky);
    // Deterministic locations, differing phase on the two sides. No JS animation loop.
    const motif=(kind,x,z,size,duration,delay,tilt=0)=>{
      const n=node(kind,fx);
      n.style.left=x+'%';n.style.top=z+'%';
      prop(n,'size',size+'px');prop(n,'period',duration+'s');prop(n,'phase',-delay+'s');
      prop(n,'tilt',tilt+'deg');return n;
    };
    const oneOf=(...types)=>types.includes(style);
    if(oneOf('stars','cafe','river','harbor')){
      const stars=[[13,21,8],[76,11,11],[51,34,5],[25,43,7],[85,53,5],[41,15,4],[64,47,8],[10,61,6],[93,28,6]];
      for(const [i,[x,z,w]] of stars.entries()){
        const a=(i+side*3)%stars.length;
        motif('star',side?(112-x)%100:x,z+(a*7%11)-4,style==='stars'?w*.62:w,[6.2,7.1,8.5,9.7][a%4],i*1.23+side*2.3);
      }
      if(style!=='stars'){
        // Scatter the small glints near the painted lights, with no fixed
        // pair of lamps repeated over every harbor and cafe.
        const pair=style==='river'?[[32,34,55],[74,32,44]]:style==='harbor'?[[28,51,54],[54,45,64]]:[[41,46,53],[57,23,66]];
        motif('halo',...pair[side],8.3+side,1+side*2);
      }
      if(style==='stars'){
        for(const [index,point] of [[206,69,140],[443,53,86],[662,59,86],[785,100,95],[1171,134,170],[455,268,144],[626,495,103],[681,804,184],[1355,355,153],[89,686,86],[256,730,105],[1730,252,250]].entries()){
          const n=motif('halo',0,0,point[2],[6.2,7.1,8.5,9.2][index%4],index*1.48);
          n.dataset.lmX=point[0];n.dataset.lmY=point[1];
        }
        const curl=motif('swirl',side?51:45,side?43:29,165,16.8+side*3.5,8+side*3,side?32:-22);
        node('curl',curl);node('curl',curl);
      }
    }
    if(oneOf('blossom','iris','gilt','garden','seeds')){
      const count=oneOf('blossom','iris')?10:oneOf('garden')?4:8;
      for(let i=0;i<count;i++){
        const index=(i+side*5)%durations.length,t=durations[index],j=(i*7+side*3)%11;
        const p=motif('fall',6+((i*37+side*24)%88),-5,6+j*.81,t,t*((.12+i*.381+side*.18)%1),j*26);
        prop(p,'drift',((side?-1:1)*(19+j*2.3))+'px');
        prop(p,'shade',oneOf('iris')?['#dbdfff','#9db5ff','#ced0ff'][i%3]:oneOf('gilt','seeds')?['#fbd88b','#fff3ce','#dba557'][i%3]:['#fff5e5','#fcd5ce','#fff9ee'][i%3]);
        node(oneOf('seeds','gilt')?'grain':'petal',p);
      }
    }
    if(oneOf('pond','dawn','sunset','haze','harbor','river','garden')){
      const low=oneOf('pond','garden')?24:oneOf('harbor','river')?62:51;
      // The bridge has only small gaps between the leaves. Locate these
      // highlights in source coordinates after the cover crop is known.
      if(style==='garden'){
        for(const x of (side?[.705,.778]:[.23,.32])){
          const n=motif('wake',0,0,38,8+x*3,x*10);
          n.dataset.water=x;
        }
      }else for(let i=0;i<7;i++){
        const z=low+((i*17+side*12)%(94-low));
        const x=13+((i*33+side*17)%73);
        const n=motif('wake',x,z,32+((i+side)*37)%86,6.8+i*.76+side*.44,i*2.01+side*3);
        if(style==='pond'&&i%2===0)node('ring',n);
      }
      if(!oneOf('river','harbor')){
        motif('mist',side?38:62,oneOf('garden','pond')?29:49,380,21+side*5,side*7,-8);
        motif('mist',side?67:31,oneOf('garden','pond')?67:37,258,16+side*3,6.7+side*2,3);
        if(style!=='garden')for(let i=0;i<6;i++)motif('fleck',6+((i*41+side*11)%92),low+((i*13+side*5)%(92-low)),3+i%3,5.7+i*1.13,1.5*i+side);
      }
    }
    if(style==='gilt'&&side){
        const light=motif('halo',50,0,94,12.6,5);
        light.style.top='calc(var(--ds-lm-pt) + var(--ds-lm-ph) * .025)';
        light.style.width='min(calc(var(--ds-lm-pw) * .36),calc(94px * var(--ds-lm-unit)))';
        const ornament=motif('gilding',50,50,178,14+side*5,side*9);
        ornament.style.removeProperty('top');ornament.style.removeProperty('left');
        node('gold',ornament);node('gold',ornament);
    }
    if(style==='seeds')motif('halo',side?48:55,side?54:33,93,10.6+side*2,4+side);
  }
  node('veil');
  for(let i=0;i<2;i++){
    const wing=node('wing');
    attr(wing,'data-lm-side',i?'end':'start');
    if(portrait)node('print',wing);
    wings.push(wing);
  }
  // The center and two panel tints are separate from the side picture.
  node('paper');node('rail-start');node('rail-end');node('crown');
  // All animated descendants paint after the last backdrop sampler.
  for(const side of ['start','end']){
    const sky=node('sky');attr(sky,'data-lm-side',side);skies.push(sky);
  }
  let animated=false, configured=false;
  const num=(v,f,max=100)=>Number.isFinite(+v)?Math.min(max,Math.max(0,+v)):f;
  function damping(dark){
    if(!dark)return ['stars','river','iris','garden','cafe'].includes(style) ? .64 : .32;
    if(['seeds','haze','gilt','cafe','blossom'].includes(style))return .68;
    if(['stars','iris','pond','garden'].includes(style))return .58;
    return ['river','harbor'].includes(style) ? .22 : .32;
  }
  function levels(o,dark){
    attr(canvas,'data-lm-mode',dark?'dark':'light');
    set('base','#'+(dark?night:day));set('rail','#'+(dark?nightRail:dayRail));
    set('ink','#'+(dark?nightInk:dayInk));set('link','#'+(dark?nightLink:dayLink));
    set('neutral',dark?'#0e1520':'#ffffff');
    const strength=num(o.strength,82);
    const q=damping(dark);
    canvas.style.setProperty('--lm-q',String(q));
    set('media',strength===0?0:1);
    set('media-filter',dark&&style==='stars'?'brightness(.85) saturate(.98)':'none');
    set('selection',dark?'24%':'34%');
    set('bubble-mix',dark?'21%':'28%');
    set('night-light',!dark&&nightScene?1:0);
    set('strength',strength/100);set('reading',num(o.reading,12)/100);
    set('left',num(o.left,18)/100);set('right',num(o.right,16)/100);
    set('input',num(o.input,10)/100);set('blur',num(o.blur,5,14)+'px');
    set('fx',num(o.effects,68)/100);
    const show=strength>0&&!!o.motion&&num(o.effects,68)>0;
    if(!configured||show!==animated){
      for(const [i,w] of skies.entries()){
        w.querySelector('.lm2-effects')?.remove();if(show)decorate(w,i);
      }
      animated=show;configured=true;
    }
  }
  function layout({width,height,start,end,columnLeft,columnRight,home=false,quiet=false,zoom=1,roof=82*zoom}){
    const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
    const u=clamp(zoom,.15,2);
    const px=v=>Math.round(v*10)/10+'px';
    const a=clamp(start,0,width), b=clamp(end,a,width);
    let l=clamp(columnLeft,a,b), r=clamp(columnRight,l,b);
    if(b-a<485*u||r-l<Math.min((b-a)*.55,460*u)){ l=a;r=b; }
    if(l-a<32*u) l=a;
    if(b-r<32*u) r=b;
    const dark=canvas.dataset.lmMode==='dark';
    const sea=['harbor','river'].includes(style);
    const contrast=(!dark&&sea)||(dark&&style==='seeds');
    const wide=width>=height*1.5;
    const moonlit=!dark&&nightScene;
    const spread=moonlit?.66:contrast?.54:.48;
    const limit=(moonlit?260:185)*u;
    const f1=Math.min((l-a)*spread,limit),f2=Math.min((b-r)*spread,limit);
    const outside=moonlit?.22:contrast&&sea?.435:contrast?.35:.285;
    const e1=a>1?Math.min((l-a)*outside,140*u):0,e2=width-b>1?Math.min((b-r)*outside,140*u):0;
    set('e1',px(a+e1));set('e2',px(b-e2));
    const tail=contrast?219:style==='gilt'||style==='seeds'||style==='stars'?184:161;
    set('roof',px(roof));set('falloff',px(Math.min(height*.225,tail*u)));
    set('slant',px(Math.min(width*.016,32*u)));
    const sideFit=!quiet&&r>l&&Math.max(l-a,b-r)>125*u;
    attr(canvas,'data-lm-fit',sideFit?'side':'single');
    // Preserve secondary text contrast above the brighter portrait detail.
    set('muted-weight',dark&&!sideFit&&style==='gilt'?'92%':'84%');
    attr(canvas,'data-lm-wide',wide?'yes':'no');
    set('vw',px(width/100));set('vh',px(height/100));
    const gardenShift=wide&&sideFit&&!home?clamp(.23*width-.31*height,0,.11*height):0;
    if(style==='garden')set('garden-shift',px(gardenShift));
    if(style==='dawn'){
      // Move the whole canvas, keeping the aspect ratio. In a wide thread
      // the sun (976,384) and its reflection can share the right margin.
      const fit=!home&&!quiet&&b-r>=138*u;
      const scale=Math.max(width/1600,height/1245,fit?Math.min((r+(b-r)*.535)/976,width*1.36/1600):0);
      const left=clamp(r+(b-r)*.535-976*scale,width-1600*scale,0);
      const top=clamp(height*.267-384*scale,height-1245*scale,0);
      clear.style.backgroundSize=fit?px(1600*scale)+' auto':'cover';
      clear.style.backgroundPosition=fit?px(left)+' '+px(top):'50% '+y+'%';
    }
    if(style==='gilt'){
      const aspect={'mucha-night':.367,'mucha-day':.3705,'mucha-evening':.364,'mucha-morning':.373}[id];
      const available=Math.max(0,height-roof);
      const ph=Math.max(0,Math.min((b-r)*.815/aspect,available-74*u));
      const crop=ph<available*.56;
      attr(canvas,'data-lm-crop',crop?'upper':'full');
      set('ph',px(crop?available*.84:ph));
      set('pw',px(crop?(b-r)*.96:ph*aspect));
      set('pt',px(roof+(crop?available*.06:(available-ph)*.48)));
      set('crop-height',px(Math.max(available*1.38,(b-r)/aspect)));
    }
    set('a',px(a));set('b',px(width-b));set('l',px(l));set('r',px(r));
    set('fl',px(l-f1));set('fr',px(r+f2));
    set('h',px(height));set('unit',u);
    attr(canvas,'data-lm-page',home?'home':quiet?'quiet':'thread');
    for(const [i,w] of skies.entries()){
      const sz=i?b-r:l-a;
      const pos=i?r:a;
      for(const plane of [w,wings[i]]){
        if(plane.style.left!==px(pos))plane.style.left=px(pos);
        if(plane.style.width!==px(sz))plane.style.width=px(sz);
        attr(plane,'data-lm-open',sideFit&&sz>50*u?'yes':'no');
      }
      if(style==='garden'){
        const sw=Math.max(width,height*2048/1651),sh=sw*1651/2048;
        for(const n of w.querySelectorAll('[data-water]')){
          const x=(width-sw)/2+sw*Number(n.dataset.water)-pos;
          const z=(height-sh)*.55+gardenShift+sh*.608;
          n.style.display=x<0||x>sz?'none':'';
          n.style.left=px(x);n.style.top=px(z);
          n.style.width=px(sw*.052);n.style.height=px(sh*.019);
        }
      }
      if(style==='stars'){
        const scale=Math.max(width/1920,height/1520);
        for(const n of w.querySelectorAll('[data-lm-x]')){
          const x=width*.5+(+n.dataset.lmX-960)*scale-pos,z=(height-1520*scale)*(+y/100)+(+n.dataset.lmY)*scale;
          const show=x>-40*u&&x<sz+40*u&&z>-40*u&&z<height+40*u;
          n.style.display=show?'':'none';
          if(show){n.style.left=px(x);n.style.top=px(z)}
        }
      }
    }
  }
  function pause(value){attr(canvas,'data-lm-pause',value?'yes':'no')}
  return {layout,levels,pause,style,portrait,damping,accent:dark=>'#'+(dark?nightLink:dayLink),
    palette:dark=>dark?[night,nightRail,nightInk]:[day,dayRail,dayInk]};
}
