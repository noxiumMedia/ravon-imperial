// RAVON IMPERIAL: живая пачка, матрица, таймер, заявка. Без сторонних сервисов.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const T=JSON.parse($('#t')?.textContent||'{}');
let ok3d=null;
// без видеокарты 3D не запускаем: остаются готовые картинки, страница не тормозит
const can3d=()=>{
  if(ok3d===null)try{
    const g=document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:!window.ravonSoft}),i=g?.getExtension('WEBGL_debug_renderer_info');
    ok3d=!!g&&!navigator.connection?.saveData&&(!!window.ravonSoft||!/swiftshader|llvmpipe|software|basic render/i.test(i?g.getParameter(i.UNMASKED_RENDERER_WEBGL):''));
    g?.getExtension('WEBGL_lose_context')?.loseContext();
  }catch{ok3d=false;}
  return ok3d;
};
let lib;const engine=()=>lib||(lib=import('./pasta.js'));
const idle=f=>'requestIdleCallback'in window?requestIdleCallback(f,{timeout:1500}):setTimeout(f,300);
const seen=(el,f,m='0px')=>new IntersectionObserver(e=>f(e[e.length-1].isIntersecting),{rootMargin:m}).observe(el);
const press=(list,b)=>list.forEach(x=>x.setAttribute('aria-pressed',x===b));
const center=b=>{const r=b.parentElement;r.scrollTo({left:b.offsetLeft-r.offsetLeft-(r.clientWidth-b.offsetWidth)/2,behavior:calm?'auto':'smooth'});};

/* меню */
const menu=$('#menu');
if(menu){$('#mb').onclick=()=>{menu.showModal();$('#mc').focus();};$('#mc').onclick=()=>menu.close();menu.onclick=e=>{if(e.target.closest('a'))menu.close();};}

/* шапка: табличка появляется, когда ушла большая */
const hero=$('#hero');
if(hero)new IntersectionObserver(([e])=>root.classList.toggle('past',!e.isIntersecting),{rootMargin:'-60px 0px 0px'}).observe($('.plate',hero));

/* живая пачка */
if(hero){
  const cv=$('canvas',hero),win=$('.win',hero),chips=$$('.chips button',hero),pic=$('picture',hero);let heap=null,vis=true;
  const kind=()=>innerWidth>=900&&innerWidth>=innerHeight?'d':'m',opt=k=>k==='d'?{unit:26,tall:.66}:{unit:10.8,tall:1.4};
  const skin=c=>{root.classList.remove('pk-red','pk-blue','pk-green');root.classList.add('pk-'+c);$('meta[name=theme-color]')?.setAttribute('content',{red:'#d5121e',blue:'#12358f',green:'#0a8545'}[c]);};
  const boot=async()=>{
    try{
      const [{Heap,unpack},piles]=await Promise.all([engine(),import('./piles.js')]);let k=kind();heap=new Heap(cv,{shape:'penne',...opt(k),pile:unpack(piles[k])});hero.classList.add('live');
      const pt=e=>{hero.classList.add('stir');heap.point(e.clientX,e.clientY);},off=()=>heap.point(null);
      cv.addEventListener('pointermove',pt);cv.addEventListener('pointerdown',pt);for(const n of['pointerup','pointercancel','pointerleave'])cv.addEventListener(n,off);
      let t;new ResizeObserver(()=>{clearTimeout(t);t=setTimeout(()=>{if(Math.abs(cv.clientWidth-heap.w)<1&&Math.abs(cv.clientHeight-heap.h)<1)return;
        if(kind()!==k){k=kind();Object.assign(heap,opt(k));const s=heap.next||heap.shape;heap.next=null;heap.fill(s,s==='penne'?unpack(piles[k]):null);heap.start();}else{heap.size();heap.draw();}},140);}).observe(cv);
      seen(win,v=>{vis=v;if(!v)heap.stop();else if(heap.next||heap.world.calm<=20)heap.start();});
    }catch(e){ok3d=false;console.info('3D выключено:',e.message);}
  };
  if(can3d()&&!calm)addEventListener('load',()=>idle(boot),{once:true});
  chips.forEach(b=>b.onclick=()=>{
    if(b.getAttribute('aria-pressed')==='true')return heap?.hop();
    press(chips,b);center(b);skin(b.dataset.c);const id=b.dataset.s;
    if(heap)heap.pour(id);else{const i=$('img',pic);$$('source',pic).forEach(x=>x.srcset=x.srcset.replace(/hero-([md])-\w+/,'hero-$1-'+id));i.src=i.src.replace(/hero-([md])-\w+/,'hero-$1-'+id);}
  });
}

/* матрица */
$$('.press').forEach(box=>{
  const cv=$('canvas',box),img=$('img',box),sec=box.closest('[data-die]'),chips=$$('.chips button',sec),play=$('.play',sec);let p=null,on=false,shape=box.dataset.s,want=!calm;
  const go=()=>{if(p){on&&want?p.start():p.stop();}if(play)play.textContent=want?play.dataset.stop:play.dataset.play;};
  const boot=async()=>{try{const {Press}=await engine();p=new Press(cv,{shape});for(let i=0;i<120;i++)p.tick(1/60);p.draw();box.classList.add('ok');if(play)play.hidden=false;let t;new ResizeObserver(()=>{clearTimeout(t);t=setTimeout(()=>{p.size();p.draw();},120);}).observe(cv);go();}catch(e){ok3d=false;console.info('3D выключено:',e.message);}};
  if(can3d()){let asked=false;seen(box,v=>{if(v&&!asked){asked=true;document.readyState==='complete'?idle(boot):addEventListener('load',()=>idle(boot),{once:true});}},'500px 0px');}
  seen(box,v=>{on=v;go();});
  if(play)play.onclick=()=>{want=!want;go();};
  chips.forEach(b=>b.onclick=()=>{
    press(chips,b);center(b);shape=b.dataset.s;$$('[data-f]',sec).forEach(d=>d.hidden=d.dataset.f!==shape);
    if(p){p.set(shape);for(let i=0;i<70;i++)p.tick(1/60);p.draw();}else{$$('source',box).forEach(x=>x.srcset=x.srcset.replace(/press-([md])-\w+/,'press-$1-'+shape));img.src=img.src.replace(/press-([md])-\w+/,'press-$1-'+shape);}
  });
});

/* заявка: собираем текст и отдаём в SMS или Telegram, на сервер ничего не уходит */
const mobile=matchMedia('(pointer:coarse)').matches;
if(!mobile)$$('.sms').forEach(x=>x.hidden=true);
$$('form.form').forEach(f=>{
  const st=$('.st',f),tg=$('[data-tg]',f),v=n=>f.elements[n]?.value.trim()||'';
  const text=()=>[T.msg,...[['name',0],['phone',1],['region',2],['note',3]].filter(([n])=>v(n)).map(([n,i])=>`${T.k[i]}: ${v(n)}`)].join('\n');
  const say=(s,bad)=>{st.textContent=s;st.classList.toggle('bad',!!bad);};
  const good=()=>{const bad=['name','phone'].find(n=>v(n).length<(n==='phone'?7:2));say(bad?T.err:'',bad);if(bad)f.elements[bad].focus();return!bad;};
  const copy=async()=>{const s=text();try{await navigator.clipboard.writeText(s);}catch{const a=document.createElement('textarea');a.value=s;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();document.execCommand('copy');a.remove();}};
  f.onsubmit=e=>{e.preventDefault();if(!mobile)return tg.click();if(good()){location.href=`sms:${T.tel}${/iPhone|iPad|Mac/.test(navigator.userAgent)?'&':'?'}body=${encodeURIComponent(text())}`;setTimeout(()=>say(T.hint),1500);}};
  tg.onclick=e=>{if(!good())return e.preventDefault();tg.href=`https://t.me/${T.tel}?text=${encodeURIComponent(text())}`;setTimeout(()=>say(T.hint),1500);};
  $('[data-cp]',f).onclick=async e=>{if(!good())return;const b=e.currentTarget;await copy();const o=b.textContent;b.textContent=T.copied;setTimeout(()=>b.textContent=o,2200);};
});

/* таймер и порции */
const tm=$('#timer');
if(tm){
  const sel=$('#sh'),out=$('output',tm),ring=$('.ring',tm),vid=$('video',tm),b=$('#go'),n=$('#n'),L=ring.getTotalLength();let end=0,id=0,total=0,lock=null;ring.style.strokeDasharray=L;
  const mm=s=>`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`,mins=()=>+sel.selectedOptions[0].dataset.m;
  const need=()=>{const k=+n.textContent;$('#pa').textContent=k*100+' '+T.g;$('#wa').textContent=k+' '+T.l;$('#sa').textContent=k*10+' '+T.g;};
  const idleState=()=>{clearInterval(id);id=0;end=0;vid.pause();out.textContent=mm(mins()*60);ring.style.strokeDashoffset=0;b.textContent=T.start;document.title=T.title;lock?.release?.().catch(()=>{});lock=null;tm.classList.remove('done');};
  const beep=()=>{try{const a=new(window.AudioContext||webkitAudioContext)();[0,.35,.7].forEach(t=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=880;g.gain.setValueAtTime(.0001,a.currentTime+t);g.gain.exponentialRampToValueAtTime(.3,a.currentTime+t+.03);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+t+.26);o.connect(g).connect(a.destination);o.start(a.currentTime+t);o.stop(a.currentTime+t+.3);});}catch{}navigator.vibrate?.([200,120,200,120,300]);};
  const tick=()=>{const s=Math.max(0,(end-Date.now())/1000);out.textContent=mm(Math.ceil(s));document.title=`${mm(Math.ceil(s))} · ${T.name}`;ring.style.strokeDashoffset=L*(1-s/total);if(!s){clearInterval(id);id=0;vid.pause();beep();out.textContent=T.ready;b.textContent=T.again;tm.classList.add('done');$('#say').textContent=T.done;}};
  b.onclick=async()=>{if(id||tm.classList.contains('done')){$('#say').textContent='';return idleState();}total=mins()*60;end=Date.now()+total*1000;id=setInterval(tick,250);tick();b.textContent=T.stop;if(!calm)vid.play().catch(()=>{});try{lock=await navigator.wakeLock?.request('screen');}catch{}};
  sel.onchange=()=>{idleState();$('#say').textContent='';};
  $('#less').onclick=()=>{n.textContent=Math.max(1,+n.textContent-1);need();};$('#more').onclick=()=>{n.textContent=Math.min(20,+n.textContent+1);need();};
  const h=location.hash.slice(1);if(h&&$(`option[value="${CSS.escape(h)}"]`,sel))sel.value=h;idleState();need();
}
