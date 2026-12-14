'use strict';
(()=>{
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 const root=document.documentElement,de=root.lang==='de',reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const save=(key,value)=>{try{localStorage.setItem('portfolio-'+key,value)}catch{}};
 const get=key=>{try{return localStorage.getItem('portfolio-'+key)}catch{return null}};
 if(!de && location.pathname.endsWith('/') && get('language')==='de')location.replace('de.html'+location.hash);
 all('[data-language]').forEach(a=>{
  const file=a.getAttribute('href');
  function align(){a.setAttribute('href',file+location.hash)}
  align();window.addEventListener('hashchange',align);
  a.addEventListener('click',()=>save('language',a.dataset.language));
 });
 const theme=$('#theme-toggle'),reading=$('#reading-toggle');
 function syncTheme(){
  const dark=root.dataset.theme==='dark';
  theme.setAttribute('aria-pressed',String(dark));
  theme.title=de?(dark?'Hellmodus aktivieren':'Dunkelmodus aktivieren'):(dark?'Switch to light mode':'Switch to dark mode');
 }
 theme.onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';save('theme',root.dataset.theme);syncTheme()};
 matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',e=>{
  if(!get('theme')){root.dataset.theme=e.matches?'dark':'light';syncTheme()}
 });
 syncTheme();
 function syncReading(){
  reading.hidden=false;reading.setAttribute('aria-pressed',String(root.dataset.reading==='easy'));
 }
 syncReading();
 reading.onclick=()=>{
  const easy=root.dataset.reading!=='easy';
  if(easy)root.dataset.reading='easy';else delete root.dataset.reading;
  save('reading',easy?'easy':'standard');syncReading();
  if(header.classList.contains('open')){closeAll();burger.focus({preventScroll:true})}
  if($('.case-top') && scrollY>innerHeight) $('.chapter').scrollIntoView();
 };
 const header=$('header'),menu=$('.project-menu'),toggle=$('.project-menu-toggle'),panel=$('#project-dropdown'),burger=$('#hamburger'),compact=matchMedia('(max-width: 1000px)');
 let timer,hover=false;
 function projects(open){clearTimeout(timer);panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(!open)hover=false}
 function mobile(open){header.classList.toggle('open',open);burger.setAttribute('aria-expanded',String(open))}
 function closeAll(){projects(false);mobile(false)}
 burger.onclick=()=>{projects(false);mobile(!header.classList.contains('open'));if(header.classList.contains('open'))toggle.focus({preventScroll:true})};
 toggle.onclick=()=>{projects(hover||panel.hidden);hover=false};
 menu.addEventListener('pointerenter',e=>{
  if(compact.matches||e.pointerType!=='mouse')return;
  clearTimeout(timer);
  if(panel.hidden)timer=setTimeout(()=>{hover=true;projects(true)},150);
 });
 menu.addEventListener('pointerleave',e=>{
  if(compact.matches||e.pointerType!=='mouse')return;
  clearTimeout(timer);
  timer=setTimeout(()=>{if(!menu.contains(document.activeElement))projects(false)},220);
 });
 header.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
   if(!panel.hidden){projects(false);toggle.focus()}
   else if(header.classList.contains('open')){closeAll();burger.focus()}
  }
 });
 document.addEventListener('focusin',e=>{
  if(!header.contains(e.target))closeAll();
  else if(!menu.contains(e.target))projects(false);
 });
 document.addEventListener('click',e=>{
  if(!header.contains(e.target)||e.target.closest('a'))closeAll();
  else if(!menu.contains(e.target))projects(false);
 });
 compact.addEventListener?.('change',closeAll);
 let lastY=scrollY;
 function checkHeader(){
  const y=Math.max(0,scrollY);
  header.classList.toggle('header-scrolled',y>8);
  if(Math.abs(y-lastY)<12 && y>30)return;
  header.classList.toggle('header-hidden',y>130 && y>lastY && panel.hidden && !header.classList.contains('open'));
  lastY=y;
 }
 addEventListener('scroll',checkHeader,{passive:true});
 addEventListener('pageshow',()=>{lastY=scrollY;header.classList.remove('header-hidden');closeAll()});
 // Keep each cover in place when navigating between gallery and case study.
 const cards=$('.cards');
 if(cards){
  const views=all('[data-view]');
  $('.views').hidden=false;
  function show(view){
   cards.classList.toggle('as-list',view==='list');
   views.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
  }
  show(get('layout')==='list'?'list':'grid');
  views.forEach(b=>b.onclick=()=>{
   save('layout',b.dataset.view);
   if(document.startViewTransition&&!reduced.matches)document.startViewTransition(()=>show(b.dataset.view));
   else show(b.dataset.view);
  });
 }
 // Video and original project images remain ordinary media without dialog support.
 function wireDialog(dialog){
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
   const r=dialog.getBoundingClientRect();
   if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
  });
 }
 const film=$('#film');
 if(film && film.showModal){
  wireDialog(film);
  const player=film.querySelector('video');
  $('[data-video]').onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey)return;
   e.preventDefault();film.showModal();player.play().catch(()=>{});
  };
  film.addEventListener('close',()=>player.pause());
 }
 const images=all('.project-extra img');
 if(images.length && typeof HTMLDialogElement!=='undefined'){
  const dialog=document.createElement('dialog'),large=new Image(),close=document.createElement('button');
  dialog.id='zoom';close.className='close';close.setAttribute('aria-label',de?'Schließen':'Close');
  close.append($('#hamburger .x').cloneNode(true));dialog.append(close,large);document.body.append(dialog);wireDialog(dialog);
  images.forEach(img=>{
   const button=document.createElement('button');button.className='zoomable';
   button.setAttribute('aria-label',(de?'Vergrößern – ':'Enlarge – ')+img.alt);
   const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');
   icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('class','icon');icon.setAttribute('aria-hidden','true');
   icon.innerHTML='<path fill="none" stroke="currentColor" stroke-width="2" d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>';
   img.before(button);button.append(img,icon);
   button.onclick=()=>{
    large.alt=img.alt;large.src=img.srcset?img.srcset.split(',').pop().trim().split(' ')[0]:img.src;
    dialog.setAttribute('aria-label',img.alt);dialog.showModal();
   };
  });
 }
})();
