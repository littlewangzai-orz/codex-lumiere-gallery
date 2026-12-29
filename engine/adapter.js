/* Small layout adapter for Dynamic Skin 1.13.0. Only visual landmarks and
   their rectangles are needed. No navigation, user content or app events. */
function attachLumiere(theme, mode) {
  if(theme.id!=='codex-lumiere-beta'||mode!=='full')return null;
  const m=/^LUMIERE\/2\/([a-z0-9-]{1,30})\/(\d{1,3})\/(\d{1,3})\/(\d{1,3})\/(\d{1,3})\/(\d{1,3})\/(\d{1,2})\/([01])$/.exec(theme.statusText||'');
  if(!m||m.slice(2,7).some(x=>+x>100)||+m[7]>14)return null;
  const opt={left:+m[2],right:+m[3],reading:+m[4],input:+m[5],effects:+m[6],blur:+m[7],motion:m[8]==='1'};
  let host,canvas,scene,observer,watched=[],frame=0,ended=false,offscreen=false,oldShell='',oldStrength=-1;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  // Retain only our own flat palette, never the app's contents. A skin
  // hand-off is synchronous, so these values are available before cleanup.
  const colors=['base','ink','link','rail','glow'];
  const palette=el=>Object.fromEntries(colors.map(k=>['--ds-lm-'+k,el.style.getPropertyValue('--ds-lm-'+k)]));
  const prior=opt.motion&&!reduced?.matches&&document.getElementById('codex-lumiere-background')
    ?{colors:palette(document.documentElement),dark:document.documentElement.getAttribute('data-dream-shell')==='dark'}:null;
  let toneAnimation=null, fadingFrame=null;
  function stopTone(){
    const a=toneAnimation;toneAnimation=null;fadingFrame=null;
    a?.cancel();
  }
  function fadeTone(layer,animation){
    if(!toneAnimation||fadingFrame!==layer||ended)return;
    const colors=toneAnimation;
    colors.play();
    // Both animations are started in the same update. No per-frame JS or
    // timers. Canceling or superseding the skin also releases the palette.
    const finish=()=>{if(colors===toneAnimation)stopTone()};
    animation.finished.then(finish,finish);
  }
  const attr=(el,key,val)=>{if(el.getAttribute(key)!==val)el.setAttribute(key,val)};
  const surfaceKey='data-lumiere-shell';
  let surfaces=new Map();
  // Expose a bounded, layout-only paint check with the existing skin status.
  // Never inspect messages or return DOM strings, image references or text.
  const health={};
  let paintTimer=0,paintKey='';
  // Walk at most two levels next to known shell landmarks, stopping before
  // scrollable content. Both the fix and its check use the same boundary.
  const skipPaint='[data-app-shell-active-page="false"],[hidden],article,[data-codex-composer-root]';
  function visitChrome(owners,visit){
    const seen=new Set();
    const inspect=el=>{
      if(!el||seen.has(el)||el===canvas||el.matches(skipPaint)||el.closest(excluded))return false;
      seen.add(el);visit(el);return true;
    };
    for(const [el,type] of owners){
      if(type==='top')continue;
      inspect(el);
      if(type==='backplate'||el.matches('aside,nav,.thread-scroll-container,[data-ds-part="thread"]'))continue;
      for(const c of Array.from(el.children).slice(0,20)){
        if(!inspect(c)||owners.has(c)||!c.matches('div,section'))continue;
        const r=c.getBoundingClientRect();
        if(r.height>innerHeight*.46&&r.width>innerWidth*.48){
          for(const g of Array.from(c.children).slice(0,10))inspect(g);
        }
      }
    }
  }
  // The Windows shell puts a decorative fill beside the main surface.
  // Restrict the override to its full-size, theme-coloured pseudo-element.
  function findBackplate(main,owners){
    if(!main)return;
    const hex=host.style.getPropertyValue('--ds-lm-base').trim();
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    function matchesBase(color){
      const relative=color.startsWith('color(srgb ');
      const v=color.match(/[\d.]+/g)?.map(Number);
      return v?.length===4&&Math.abs(v[3]-.85)<.005&&rgb.every((n,i)=>Math.abs(n-v[i]*(relative?255:1))<1);
    }
    let plate=null;
    visitChrome(owners,el=>{
      if(plate||owners.has(el)||!el.matches('div[class*="rounded"]')||
        el.closest('[data-app-shell-active-page="false"],[hidden],article,[data-codex-composer-root],[role="alertdialog"],[role="button"],[role="menuitem"]'))return;
      const r=el.getBoundingClientRect();
      if(!['top','left','right','bottom'].every(k=>Math.abs(r[k]-main.r[k])<2))return;
      const fill=getComputedStyle(el,'::before');
      if(!fill.content||fill.content==='none'||fill.content==='normal'||fill.backgroundImage!=='none')return;
      if(matchesBase(fill.backgroundColor)||(surfaces.get(el)==='backplate'&&fill.backgroundColor==='rgba(0, 0, 0, 0)'))plate=el;
    });
    if(plate)owners.set(plate,'backplate');
  }
  function checkPaint(){
    try{
      paintTimer=0;
      if(ended||!canvas?.isConnected)return;
      const w=innerWidth,h=innerHeight;
      const box=n=>n.getBoundingClientRect();
      const pos=r=>[r.left,r.top,r.width,r.height].map(Math.round);
      const size=k=>parseFloat(host.style.getPropertyValue('--ds-lm-'+k));
      const outline=el=>[
        el.matches('main')?'main':el.matches('aside')?'side':el.matches('div')?'div':'other',
        surfaces.get(el)||'extra',
        ...Object.entries({surface:'.bg-surface',panel:'[class*="app-shell-panel-background"]',frame:'[data-app-shell-frame]',
          main:'[data-app-shell-main-surface]',page:'[data-app-shell-page-surface]',thread:'.thread-scroll-container',
          shell:'[data-ds-part="main"]',active:'[data-app-shell-active-page="true"]',bg:'[class*="bg-"]',
          rounded:'[class*="rounded"]',before:'[class*="before:"]',after:'[class*="after:"]',
          native:'[class*="MainContentSurface"]',dock:'[data-app-shell-right-panel]',row:'[data-app-shell-workspace-row]'})
          .filter(([,q])=>el.matches(q)).map(([k])=>k)
      ].join('.');
      const describe=(css,pseudo)=>{
        if(pseudo&&(!css.content||css.content==='none'||css.content==='normal'))return null;
        const color=css.backgroundColor;
        const solid=color!=='transparent'&&color!=='rgba(0, 0, 0, 0)';
        const paint=[];
        if(solid)paint.push(color.match(/^rgba?\([0-9,. ]+\)$/)?color:'paint');
        if(css.backgroundImage!=='none')paint.push('gradient/image');
        if(css.backdropFilter&&css.backdropFilter!=='none')paint.push('blur');
        if(css.boxShadow!=='none')paint.push('shadow');
        if(!paint.length)return null;
        return [pseudo||'box',...paint,parseFloat(css.opacity),parseFloat(css.borderTopLeftRadius)||0];
      };
      const layers=[];
      const consider=el=>{
        if(!el.matches('main,aside,section,div,nav,form,header'))return;
        const r=box(el);
        if(r.height<h*.46||r.width<Math.min(220,w*.24)||r.bottom<h*.5||r.left>=w||r.right<=0)return;
        if(r.left>=size('l')-3&&r.right<=size('r')+3)return;
        const paints=['','::before','::after'].map(k=>describe(getComputedStyle(el,k||null),k)).filter(Boolean);
        const plate=surfaces.get(el)==='backplate';
        if(plate||paints.length||el.matches('main,[data-ds-part="main"],.thread-scroll-container')){
          const style=getComputedStyle(el);
          const visible=el.checkVisibility?.({opacityProperty:true,visibilityProperty:true,checkOpacity:true,checkVisibilityCSS:true})??style.visibility==='visible';
          const item={role:outline(el),box:pos(r),paints,visible,position:style.position,depth:style.zIndex};
          if(plate)item.clear=getComputedStyle(el,'::before').backgroundColor==='rgba(0, 0, 0, 0)';
          layers.push(item);
        }
      };
      visitChrome(surfaces,consider);
      // Keep this check independent of message text or the names of resources.
      const plate=scrollArea?.querySelector(':scope > [class*="footer-"]');
      const column=scrollArea?.querySelector(':scope > [class*="scrollColumn-"]');
      const bubble=scrollArea?.querySelector('.bg-user-message');
      const unreadDot=document.querySelector('aside.app-shell-left-panel .rounded-full.bg-unread:empty');
      const tableBar=scrollArea?.querySelector('[data-markdown-table="true"] [data-block-actions="true"]');
      const barStyle=tableBar&&getComputedStyle(tableBar);
      const group=scrollArea?.querySelector('[data-mermaid-render-status="ready"] > svg[aria-roledescription^="flowchart" i] :is(g.cluster,g.pele-cluster) > rect');
      const groupStyle=group&&getComputedStyle(group);
      const dot=document.querySelector('[data-lumiere-shell="dot"]');
      const bar=first(document,'[data-browser-sidebar-toolbar="true"]');
      const clear=el=>!!el&&!describe(getComputedStyle(el),'');
      const row=dot?.querySelector('.messages-scroll > .message-list > article.message-row');
      health.materials={
        dot:dot?{clear:clear(dot),scroll:!!dot.querySelector('.messages-scroll:not(.reply-chain-transcript)'),
          composer:!!dot.querySelector('[data-dot-composer]'),row:row?clear(row):null}:null,
        browser:bar?{toolbar:getComputedStyle(bar.el).getPropertyValue('--ds-lm-toolbar').trim()==='1',
          address:!!bar.el.querySelector('[data-browser-sidebar-address-input]')}:null,
        diagram:groupStyle?{themed:groupStyle.getPropertyValue('--ds-lm-group-applied').trim()==='1',
          radius:parseFloat(groupStyle.rx)||0}:null,
        tableActions:tableBar?{clear:barStyle.backgroundColor==='rgba(0, 0, 0, 0)'&&
          barStyle.backgroundImage==='none'&&barStyle.boxShadow==='none',
          buttons:tableBar.querySelectorAll('button,[role=button]').length}:null,
        transcript:column?{clip:getComputedStyle(column).animationName.includes('dream-skin-transcript-clip'),
          padding:parseFloat(getComputedStyle(column).getPropertyValue('--thread-scroll-padding-bottom'))||0}:null,
        bubble:bubble?getComputedStyle(bubble).backgroundColor:null,
        unread:unreadDot?getComputedStyle(unreadDot).backgroundColor:null,
        footer:plate?['::before','::after'].every(p=>getComputedStyle(plate,p).maskImage!=='none'):null
      };
      Object.assign(health,{mode:canvas.dataset.lmMode,view:canvas.dataset.lmPage,
        geometry:['a','l','r','b','roof'].map(size),paint:size('strength'),effects:size('fx'),
        wings:[...canvas.querySelectorAll('.lm2-wing')].map(n=>pos(box(n))),layers:layers.slice(0,15)});
    }catch{
      health.lastError='checkPaint';
    }
  }
  let scrollArea=null;
  // Only toggle the opacity of the two short strips at scroll boundaries.
  function edgeVisibility(){
    try{
      const el=scrollArea;
      if(!el)return;
      const top=el.scrollTop,rest=el.scrollHeight-el.clientHeight-top;
      el.toggleAttribute('data-lumiere-above',top>1);
      el.toggleAttribute('data-lumiere-below',rest>1&&el.dataset.lumiereFade==='edges');
    }catch{
      health.lastError='edgeVisibility';
    }
  }
  function trackThread(el){
    if(scrollArea!==el){
      scrollArea?.removeEventListener('scroll',edgeVisibility);
      for(const name of ['fade','above','below'])scrollArea?.removeAttribute('data-lumiere-'+name);
      scrollArea=el;
      el?.addEventListener('scroll',edgeVisibility,{passive:true});
    }
    edgeVisibility();
  }
  function blend(layer){
    // The skin re-appends its outgoing image to the body when decoding
    // finishes. Keep that same image, timer and cleanup, but place it
    // between our painting and our tints for the entire transition.
    if(!layer){if(toneAnimation)stopTone();return}
    if(!canvas?.isConnected||layer.parentElement!==document.body||
       !layer.matches('canvas[aria-hidden=true],img[aria-hidden=true]'))return;
    const veil=canvas.querySelector('.lm2-veil');
    if(!veil)return;
    layer.style.zIndex='auto';layer.style.position='absolute';
    layer.setAttribute('data-lumiere-outgoing','');
    canvas.insertBefore(layer,veil);
    if(!prior||oldShell!==(prior.dark?'dark':'light')||reduced?.matches||
       fadingFrame===layer||!host.animate||!window.CSS?.registerProperty)return;
    const next=palette(host);
    if(!Object.values(prior.colors).every(x=>/^#[0-9a-f]{6}$/i.test(x))||
       !Object.keys(next).some(k=>next[k]!==prior.colors[k]))return;
    stopTone();
    try{
      toneAnimation=host.animate([{...prior.colors,'--ds-lm-arrival':'0'},{...next,'--ds-lm-arrival':'1'}],
        {id:'lumiere-palette',duration:320,easing:'ease-out',fill:'both'});
      toneAnimation.pause();toneAnimation.currentTime=0;fadingFrame=layer;
      if(layer.fadeAnimation)fadeTone(layer,layer.fadeAnimation);
    }catch{stopTone()}
  }
  // Limit overrides to the structural owners of visible panes. Keep the
  // editor, message cards, dialogs, menus and their interactions native.
  const excluded='[role="dialog"],[aria-modal="true"],[role="menu"],[role="listbox"],[role="tooltip"],[popover],[contenteditable="true"],[data-ds-part="composer"],[data-ds-part="message"],[data-settings-panel-slug]';
  function syncSurfaces(main,thread,sidebar,dock,home,width,height,columnLeft,columnRight,dot){
    const next=new Map();
    const mark=(el,key)=>{
      if(!el||!el.matches('div,section,aside,main,header,nav,form')||el.closest(excluded))return;
      if(!next.has(el)||key==='top')next.set(el,key);
    };
    const chain=(el,limit)=>{
      for(let n=el;n&&n!==document.body&&n!==limit;n=n.parentElement){
        if(n.matches(excluded))break;
        mark(n,'pane');
      }
    };
    chain(main?.el);
    if(thread)chain(thread.el,main?.el);
    else if(home)chain(main?.el?.querySelector('[data-ds-part="home"],[data-home-feed-composer]')?.parentElement,main?.el);
    if(sidebar)chain(sidebar.el);
    if(dock){
      chain(dock.el);
      next.set(dock.el,'dock');
    }
    if(dot){
      chain(dot.el,main?.el);
      next.set(dot.el,'dot');
    }
    const page=main?.el||document;
    const anchors=[];
    const osBar=host.getAttribute('data-codex-window-chrome')==='application-menu';
    const shellMenu=parseFloat(getComputedStyle(host).getPropertyValue('--app-shell-application-menu-height'));
    let menu=isFinite(shellMenu)?Math.max(0,Math.min(shellMenu,64)):osBar?36:0;
    const candidates=document.querySelectorAll(
      '[data-app-shell-application-menu-bar] > [class~="h-(--app-shell-application-menu-height)"],[class~="group/application-menu-top-bar"],[class*="ApplicationMenuTopBar"],'+
      'header[data-app-shell-titlebar],[data-app-shell-main-titlebar],[data-app-shell-header-slot],[data-ds-part="header"],[data-app-shell-header-edge-scroll],header.app-header-tint'
    );
    let bottom=0;
    for(const el of candidates){
      if(el.closest(excluded)||el.closest('[data-ds-part="thread"]'))continue;
      const r=visible(el);
      if(!r||r.top< -2||r.top>menu+44||r.height<15||r.height>96||r.width<60)continue;
      if(r.top<2&&r.height<43&&r.width>width*.66&&osBar)menu=r.bottom;
      bottom=Math.max(bottom,r.bottom);
      anchors.push(el);
      mark(el,'top');
      for(let parent=el.parentElement;parent&&parent!==document.body&&parent!==page;parent=parent.parentElement){
        const box=visible(parent);
        if(!box||box.height>104||box.top< -1)break;
        mark(parent,'top');
      }
    }
    if(dock){
      // Follow only the top strip of a panel, never its document or cards.
      const controls='input,textarea,[role=search],[role=searchbox],[role=combobox],[contenteditable=true]';
      const card='article,[data-card],[data-thread-summary-card-host],[class*="Card"],[role=listitem]';
      const inspectTitle=(owner,depth)=>{
        for(const el of Array.from(owner.children).slice(0,8)){
          if(!el.matches('header,div,section,nav')||el.closest(excluded)||el.matches(skipPaint))continue;
          const r=visible(el);
          if(!r||r.top<dock.r.top-2||r.top>dock.r.top+14||r.width<dock.r.width*.55||el.matches(card)||el.matches(controls))continue;
          if(r.height>64){
            if(depth>0)inspectTitle(el,depth-1);
            continue;
          }
          if(r.height<20||el.querySelector(controls+','+card))continue;
          const title='header,[role=heading],[data-app-shell-right-panel-header],[data-summary-panel-header],[class*="title" i]';
          if(el.matches(title)||el.querySelector(title+',h1,h2,h3,[role=tablist]')){
            mark(el,'top');anchors.push(el);
          }
        }
      };
      inspectTitle(dock.el,3);
    }
    const roof=Math.min(height*.24,Math.max(bottom,menu+42),124);
    // Dot owns both its inset and its floating footer. Never put the
    // standard fixed transcript masks across its header or adjacent webview.
    const overlap=!dot&&thread&&thread.r.top>=menu-2&&thread.r.top<roof-6?Math.min(roof-thread.r.top,64):0;
    if(overlap>0)next.set(thread.el,'overlap');
    findBackplate(main,next);
    if(next.size!==surfaces.size||[...next].some(([el,type])=>surfaces.get(el)!==type))paintKey='';
    if(thread&&!dot){
      const {left,right,top,bottom}=thread.r;
      const footer=thread.el.querySelector(':scope > [class*="footer-"]');
      const foot=footer?.getBoundingClientRect()||thread.r;
      const limits={'footer-start':Math.max(0,columnLeft-foot.left),'footer-end':Math.max(0,foot.right-columnRight),
        'fade-left':Math.max(left,columnLeft),'fade-right':width-Math.min(right,columnRight),
        'fade-top':top,'fade-bottom':Math.max(0,height-bottom)};
      for(const [name,x] of Object.entries(limits)){
        const k='--ds-lm-'+name,v=x.toFixed(1)+'px';
        if(host.style.getPropertyValue(k)!==v)host.style.setProperty(k,v);
      }
      attr(thread.el,'data-lumiere-fade',footer&&foot.height?'footer':'edges');
    }
    const cover=overlap.toFixed(1)+'px';
    if(host.style.getPropertyValue('--ds-lm-overlap')!==cover)host.style.setProperty('--ds-lm-overlap',cover);
    for(const el of surfaces.keys())if(!next.has(el))el.removeAttribute(surfaceKey);
    for(const [el,v] of next)attr(el,surfaceKey,v);
    surfaces=next;
    return {roof,anchors};
  }
  const visible=el=>{
    if(!el||el.closest('[hidden],[data-app-shell-active-page="false"],[role="tabpanel"][aria-hidden="true"]'))return null;
    const r=el.getBoundingClientRect();
    return r.width>1&&r.height>1&&r.right>0&&r.left<window.innerWidth&&r.bottom>0&&r.top<window.innerHeight?r:null;
  };
  const first=(root,query,pred)=> {
    for(const el of root.querySelectorAll(query)){
      const r=visible(el);
      if(r&&(!pred||pred(r,el)))return {el,r};
    }
    return null;
  };
  // Messaging is also used by unrelated chats and floating previews. Look
  // for a Dot landmark in this room, not a class name on the whole app.
  const room='.messaging-root.messaging-embedded';
  const inactiveRoom='[data-floating],[inert],[aria-hidden="true"],[role="dialog"],[data-settings-panel-slug]';
  function dotRoom(root){
    return first(root,room,(r,el)=>{
      if(el.closest(inactiveRoom)||
        r.width<140||r.height<90||getComputedStyle(el).visibility==='hidden')return false;
      const live=(r,part)=>!part.closest(inactiveRoom)&&getComputedStyle(part).visibility!=='hidden';
      if(first(el,'[data-dot-composer],[data-dot-greeting]',live))return true;
      const scroll=first(el,'.messages-scroll[data-role="messages-scroll"]:not(.reply-chain-transcript)',live);
      if(!scroll)return false;
      return !!scroll.el.querySelector('[data-dot-message],[data-dot-request-card],[data-dot-answer-card]')||
        !!first(el.closest('[data-app-shell-page-surface]')||root,'[data-dot-header-controls],[data-dot-panel-actions]',live);
    });
  }
  function refreshMotionState(){
    if(!scene)return;
    scene.pause(offscreen||document.hidden||!!reduced?.matches);
  }
  function schedule(){
    if(!ended&&!frame)frame=requestAnimationFrame(()=>{frame=0;measure()});
  }
  function measure(){
    try{
      if(!canvas?.isConnected||ended)return;
      const width=window.innerWidth,height=window.innerHeight;
      if(!width||!height)return;
      const sidebar=first(document,'aside.app-shell-left-panel,[data-ds-part="sidebar"]',r=>r.left<32&&r.height>height*.36);
      const main=first(document,'main[data-app-shell-main-surface],main.main-surface,[data-ds-part="main"]',r=>r.width>width*.22);
      const root=main?.el||document;
      const dot=dotRoom(root);
      const browser=first(document,'[data-browser-sidebar-primary-focus-target]',(r,el)=>
        !el.closest('[inert],[aria-hidden="true"],[role="dialog"]')&&r.height>height*.28&&r.width>134);
      const thread=dot?first(dot.el,'.messages-scroll:not(.reply-chain-transcript)',(r,el)=>
        r.height>70&&r.width>134&&!el.closest('[data-floating],.reply-chain-focus-panel')) :
        first(root,'.thread-scroll-container,[data-ds-part="thread"]',r=>r.height>height*.2&&r.width>(browser?134:Math.min(width*.35,460)));
      const home=dot?!!first(dot.el,'[data-dot-greeting]')&&!dot.el.querySelector('.message-row'):
        !thread&&!browser&&!!first(root,'[data-testid="home-icon"],[data-ds-part="home"],[data-home-feed-composer],[data-dot-greeting]');
      host.toggleAttribute('data-lumiere-dot',!!dot);
      host.toggleAttribute('data-lumiere-browser',!!browser);
      const composer=dot?first(dot.el,'[data-dot-composer] [data-composer-surface-variant],[data-role="composer"] [data-ds-part="composer"]',
          (r,el)=>r.width>120&&!el.closest('.reply-chain-focus-panel,[data-floating]'))||
          first(dot.el,'[data-dot-composer]',(r,el)=>r.width>120&&!el.closest('.reply-chain-focus-panel,[data-floating]')):
        first(root,'[data-composer-placement="thread"] [data-ds-part="composer"],[data-ds-part="composer"],[class*="ComposerLayoutRoot"],.composer-surface-chrome',r=>r.width>Math.min(360,width*.41)&&r.height>24);
      const dock=first(document,'[data-app-shell-right-panel],.app-shell-right-panel,[data-app-shell-side-panel],[data-app-shell-focus-area="right-panel"],aside,[class*="app-shell-panel-background"],[data-panel-group-direction="horizontal"] > [data-panel]:last-child,[data-browser-sidebar-primary-focus-target]',
        (r,el)=>r.height>height*.45&&r.left>width*.25&&r.width>134&&r.right>width-48&&el!==main?.el&&
          !el.contains(thread?.el||dot?.el||null)&&!thread?.el.contains(el)&&!el.closest('[role="dialog"],[role="menu"],[inert],[aria-hidden="true"]')&&
          !first(el,'.thread-scroll-container,[data-ds-part="thread"],.messages-scroll:not(.reply-chain-transcript)'));
      let start=Math.max(0,sidebar?.r.right||0,main?.r.left||0);
      let end=Math.min(width,dock?.r.left||width,main?.r.right||width);
      if(end<=start){start=0;end=width}
      const bounds=thread?.r;
      // A thread can be a whole workspace, or an already-centered subcolumn.
      // In the latter case keep the margins instead of treating them as panels.
      if(bounds){
        const dl=bounds.left-start,dr=end-bounds.right;
        if(dl<46&&dr>86)end=Math.min(end,bounds.right);
        else if(dr<46&&dl>86)start=Math.max(start,bounds.left);
        else if(dl>=46&&dr-dl>110)end=Math.min(end,bounds.right+dl);
      }
      // Follow the true pane even when a browser occupies more than half
      // the window, or the conversation sits on the right of the browser.
      if(dot){
        start=Math.max(0,dot.r.left);
        end=Math.min(width,dot.r.right);
      }
      if(browser&&bounds){
        if(browser.r.left>=bounds.right-2)end=Math.min(end,browser.r.left);
        if(browser.r.right<=bounds.left+2)start=Math.max(start,browser.r.right);
      }
      const region=end-start;
      const text=thread?.el||main?.el||host;
      const css=getComputedStyle(text);
      const unit=parseFloat(getComputedStyle(host).fontSize)||16;
      const declared=css.getPropertyValue('--thread-content-max-width').trim();
      let content=46*unit;
      if(/^[0-9.]+(px|rem)$/.test(declared))content=parseFloat(declared)*(declared.endsWith('rem')?unit:1);
      const c=composer?.r;
      let center=(start+end)/2;
      if(c&&c.left>=start-10&&c.right<=end+10&&c.width<region-22){
        const mid=(c.left+c.right)/2;
        if(Math.abs(mid-center)<Math.max(40,region*.23)){
          if(!dock&&!dot&&mid<center-45&&end-(2*mid-start)>115){
            end=Math.max(c.right,2*mid-start);
          }
          center=mid;
          if(c.width>=content*.76)content=Math.max(content*.90,c.width);
        }
      }
      const list=dot&&thread?.el.querySelector(':scope > .message-list');
      if(list){
        const box=list.getBoundingClientRect();
        if(box.left>=start-1&&box.right<=end+1&&box.width>220&&box.width<region-22){
          center=(box.left+box.right)/2;
          content=Math.max(content,box.width);
        }
      }
      if(bounds&&bounds.width<region*.85&&bounds.width>content*.8&&
         Math.abs((bounds.left+bounds.right)/2-center)<40)content=Math.max(content,bounds.width);
      const margin=home?Math.min(content*.41,region*.36):content/2+8;
      const quiet=!!first(root,'[data-settings-panel-slug]')||(!home&&!thread&&!composer);
      const {roof,anchors}=syncSurfaces(main,thread,sidebar,dock,home,width,height,center-margin,center+margin,dot);
      trackThread(dot?null:thread?.el||null);
      scene.layout({width,height,start,end,columnLeft:center-margin,columnRight:center+margin,home,quiet,roof});
      const key=[width,height,start,end,center,margin,roof,oldShell,home,quiet,oldStrength,!!dot,!!browser].join('/');
      if(key!==paintKey){
        paintKey=key;
        if(!paintTimer)paintTimer=setTimeout(checkPaint,650);
      }
      attr(host,'data-dream-lumiere-page',home?'home':quiet?'quiet':'thread');
      const next=[host,sidebar?.el,main?.el,thread?.el,composer?.el,dock?.el,dot?.el,browser?.el,...anchors].filter(Boolean);
      if(observer&&(watched.length!==next.length||next.some((a,i)=>a!==watched[i]))){
        observer.disconnect();watched=next;for(const el of watched)observer.observe(el);
      }
    }catch{
      health.lastError='measure';
    }
  }
  function clean(){
    ended=true;observer?.disconnect();
    clearTimeout(paintTimer);
    stopTone();
    if(frame)cancelAnimationFrame(frame);
    window.removeEventListener('resize',schedule);
    document.removeEventListener('visibilitychange',refreshMotionState);
    reduced?.removeEventListener?.('change',refreshMotionState);
    trackThread(null);
    canvas?.remove();watched=[];scene=null;
    for(const el of surfaces.keys())el.removeAttribute(surfaceKey);
    surfaces.clear();
    for(const name of Array.from(host?.style||[])){
      if(name.startsWith('--ds-lm-'))host.style.removeProperty(name);
    }
    host?.removeAttribute('data-dream-lumiere');
    host?.removeAttribute('data-dream-lumiere-page');
    host?.removeAttribute('data-lumiere-dot');
    host?.removeAttribute('data-lumiere-browser');
  }
  function sync(root,idle,reveal,structural){
    if(ended||!document.body||!root)return;
    if(!Number.isFinite(reveal))reveal=oldStrength>=0?oldStrength:.82;
    if(!scene){
      host=root;
      canvas=document.createElement('div');canvas.id='codex-lumiere-background';
      scene=createLumiereScene(host,canvas,m[1]);
      if(!scene){clean();return}
      if(typeof ResizeObserver==='function')observer=new ResizeObserver(schedule);
      window.addEventListener('resize',schedule,{passive:true});
      document.addEventListener('visibilitychange',refreshMotionState);
      reduced?.addEventListener?.('change',refreshMotionState);
    }
    const shell=host.getAttribute('data-dream-shell')||'light';
    const mount=!canvas.isConnected;
    if(mount)document.body.appendChild(canvas);
    attr(host,'data-dream-lumiere','2');
    if(shell!==oldShell||oldStrength!==reveal){
      if(oldShell&&oldShell!==shell)stopTone();
      oldShell=shell;oldStrength=reveal;
      scene.levels({...opt,strength:100*reveal},shell==='dark');
      if(!mount)schedule();
    }
    offscreen=idle;refreshMotionState();
    if(mount)measure();else if(structural)schedule();
  }
  return {sync,clean,blend,fadeTone,health,reduced:()=>!opt.motion||!opt.effects||!!reduced?.matches};
}
