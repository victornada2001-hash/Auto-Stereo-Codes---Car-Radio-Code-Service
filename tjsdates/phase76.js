// Phase 76: romantic premium visual polish, motion and contained pricing carousel.
(function(){
  if(!document.querySelector('link[data-tjs-phase76]')){
    const l=document.createElement('link');l.rel='stylesheet';l.href='/phase76.css';l.dataset.tjsPhase76='1';document.head.appendChild(l);
  }

  function t76(es,en){return typeof tjsUiLanguage!=='undefined'&&tjsUiLanguage==='en'?en:es}

  function p76Banner(){
    const hero=document.querySelector('#landing .hero .launch-copy');
    if(!hero||hero.querySelector('.p76-love-banner'))return;
    const b=document.createElement('div');
    b.className='p76-love-banner p76-enter';
    b.innerHTML=`<span class="red">${t76('Conecta.','Connect.')}</span><span class="white">${t76('Haz match.','Match.')}</span><span class="purple">${t76('Conoce algo real.','Meet something real.')}</span>`;
    const p=hero.querySelector('p');
    if(p)p.insertAdjacentElement('afterend',b);else hero.appendChild(b);
  }

  function p76AnimateVisible(root=document){
    root.querySelectorAll('main section:not(.hidden) .card, main section:not(.hidden) .sectionhead, #landing .hero > *, #onboarding .card').forEach((el,i)=>{
      el.classList.remove('p76-enter');
      void el.offsetWidth;
      el.style.animationDelay=Math.min(i*28,180)+'ms';
      el.classList.add('p76-enter');
    });
  }

  function p76PressFeedback(){
    if(document.documentElement.dataset.p76Press)return;
    document.documentElement.dataset.p76Press='1';
    document.addEventListener('click',e=>{
      const el=e.target.closest('button,.chip,.navbtn,.round,.plancard');
      if(!el||el.disabled)return;
      el.classList.remove('p76-press');void el.offsetWidth;el.classList.add('p76-press');
      setTimeout(()=>el.classList.remove('p76-press'),260);
    },{passive:true});
  }

  function p76DecoratePremium(){
    const page=$('page-premium'),grid=$('plansGrid');
    if(!page||!grid)return;
    let nav=page.querySelector('.p76-price-nav');
    if(!nav){
      nav=document.createElement('div');nav.className='p76-price-nav';
      nav.innerHTML=`<span class="p76-price-hint">${t76('Desliza para comparar planes','Swipe to compare plans')}</span><button class="btn ghost" type="button" data-dir="-1" aria-label="${t76('Plan anterior','Previous plan')}">‹</button><button class="btn ghost" type="button" data-dir="1" aria-label="${t76('Plan siguiente','Next plan')}">›</button>`;
      grid.insertAdjacentElement('beforebegin',nav);
      nav.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
        const card=grid.querySelector('.plancard');
        const step=(card?.getBoundingClientRect().width||290)+14;
        grid.scrollBy({left:Number(btn.dataset.dir)*step,behavior:'smooth'});
      });
    }else{
      const hint=nav.querySelector('.p76-price-hint');if(hint)hint.textContent=t76('Desliza para comparar planes','Swipe to compare plans');
    }
    [...grid.children].forEach((c,i)=>{c.style.animationDelay=(i*55)+'ms';c.classList.add('p76-enter')});
  }

  const baseGo=typeof go==='function'?go:null;
  if(baseGo&&!baseGo.__p76Wrapped){
    const wrapped=function(page){
      const r=baseGo(page);
      setTimeout(()=>{p76AnimateVisible();if(page==='premium')p76DecoratePremium();},40);
      return r;
    };
    wrapped.__p76Wrapped=true;go=wrapped;
  }

  const basePremium=typeof loadPremium==='function'?loadPremium:null;
  if(basePremium&&!basePremium.__p76Wrapped){
    const wrapped=async function(){const r=await basePremium();p76DecoratePremium();return r};
    wrapped.__p76Wrapped=true;loadPremium=wrapped;
  }

  window.addEventListener('tjsdates:language-changed',()=>{p76Banner();p76DecoratePremium();});
  window.addEventListener('pageshow',()=>{p76Banner();p76AnimateVisible();p76DecoratePremium();});
  p76PressFeedback();p76Banner();setTimeout(()=>{p76AnimateVisible();p76DecoratePremium();},120);
  window.__TJSDATES_ROMANTIC_VISUALS_READY=true;
})();


/* Phase 78: ensure landing signup and login CTAs always have distinct labels. */
(function(){
  function fixLandingActions(){
    const landing=document.getElementById('landing');if(!landing)return;
    const signup=landing.querySelector('.hero button[onclick*="signup"]');
    const login=landing.querySelector('.hero button[onclick*="login"]');
    const english=typeof tjsUiLanguage!=='undefined'&&tjsUiLanguage==='en';
    if(signup){const label=english?'Create account':'Crear cuenta';if(signup.textContent!==label)signup.textContent=label;if(signup.getAttribute('aria-label')!==label)signup.setAttribute('aria-label',label);}
    if(login){const label=english?'I have an account':'Ya tengo cuenta';if(login.textContent!==label)login.textContent=label;if(login.getAttribute('aria-label')!==label)login.setAttribute('aria-label',label);}
  }
  fixLandingActions();
  window.addEventListener('pageshow',fixLandingActions);
  window.addEventListener('tjsdates:language-changed',()=>setTimeout(fixLandingActions,0));
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fixLandingActions);
})();


/* Phase 79 mobile discovery navigation and simplified reaction buttons. */
(function(){
 const opts=[['↶','Regresar'],['✕','No me gusta'],['★','Super Like'],['♥','Me gusta']];
 function init(){
  document.querySelectorAll('#page-discover .actions button.round:not(.t93-action)').forEach((b,i)=>{
   if(!opts[i])return;
   if(b.textContent!==opts[i][0])b.textContent=opts[i][0];
   b.setAttribute('aria-label',opts[i][1]);
   if(!b.dataset.fx){b.dataset.fx='1';b.addEventListener('click',()=>{b.classList.remove('tjs-tap');void b.offsetWidth;b.classList.add('tjs-tap')});}
  });

 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
 window.addEventListener('pageshow',init);
})();


/* Phase 80: display-only add-on catalog. */
(function(){
 const addons=[{title:'Boost de 30 min',detail:'30 minutos de visibilidad adicional'},{title:'Boost de 60 min',detail:'60 minutos de visibilidad adicional'},{title:'1 Like destacado',detail:'Un Like destacado por compra'}];
 function mount(){
  const page=document.getElementById('page-premium');if(!page)return;
  const card=[...page.querySelectorAll('.card')].find(el=>el.querySelector('h3')?.textContent.trim()==='Compras adicionales');
  if(!card)return;
  let grid=document.getElementById('tjsAddonList');
  if(!grid){
   card.querySelector('p.note')?.remove();
   grid=document.createElement('div');grid.id='tjsAddonList';card.appendChild(grid);
   const note=document.createElement('p');note.id='tjsAddonNote';note.textContent='Las compras todavía no están habilitadas. No se realizará ningún cargo.';card.appendChild(note);
  }
  grid.innerHTML='';
  addons.forEach(item=>{
   const el=document.createElement('article');el.className='tjs-addon';
   const title=document.createElement('h4');title.textContent=item.title;
   const detail=document.createElement('p');detail.textContent=item.detail;
   const button=document.createElement('button');button.className='btn ghost';button.type='button';button.disabled=true;button.textContent='Compra próximamente';
   el.append(title,detail,button);grid.appendChild(el);
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
 window.addEventListener('pageshow',mount);
})();


/* Phase 81: immersive discovery, expanded profile and integrated photo editing. */
(function(){
const byId=id=>document.getElementById(id);
let galleryIndex=0,activeProfileId=null;
function profileSheet(candidate,optionsOnly=false){
 const old=byId('tjsProfileSheet');old?.remove();
 const backdrop=document.createElement('div');backdrop.id='tjsProfileSheet';backdrop.className='tjs-profile-sheet';
 const panel=document.createElement('div');panel.className=optionsOnly?'tjs-profile-details tjs-profile-options':'tjs-profile-details';
 const photo=candidate.photo?'<img src="'+candidate.photo+'" alt="Foto del perfil">':'<div class="tjs-photo-empty">♥</div>';
 const item=(title,value)=>'<div class="tjs-detail-item"><strong>'+title+'</strong><p>'+esc(value||'Sin especificar')+'</p></div>';
 panel.innerHTML='<button class="tjs-sheet-close" type="button">⌄ Cerrar</button>'+
 (optionsOnly?'':'<div class="tjs-sheet-hero">'+photo+'</div>')+
 '<h2>'+esc(candidate.display_name||'Perfil')+(candidate.age?' · '+candidate.age:'')+(candidate.is_verified?' <span class="tjs-verified">✿ ✓</span>':'')+'</h2>'+
 (optionsOnly?'':item('Qué busca',candidate.relationship_goal)+item('Sobre mí',candidate.bio)+item('Ciudad',candidate.city)+item('Distancia aproximada',candidate.approximate_distance_km?'A ~'+candidate.approximate_distance_km+' km':'No disponible')+
 item('Intereses',candidate.common_interests?candidate.common_interests+' intereses en común':'Sin especificar'))+
 '<div class="tjs-detail-actions"><button type="button" data-act="share">Compartir perfil</button><button type="button" data-act="block">Bloquear perfil</button><button type="button" data-act="report">Denunciar perfil</button></div>';
 panel.querySelector('.tjs-sheet-close').onclick=()=>backdrop.remove();
 panel.querySelector('[data-act="share"]').onclick=()=>{const link=location.origin; if(navigator.share)navigator.share({title:'TJSDATES',url:link}).catch(()=>{});else navigator.clipboard?.writeText(link).then(()=>toast('Enlace copiado'));};
 panel.querySelector('[data-act="block"]').onclick=async()=>{if(!confirm('¿Bloquear este perfil?'))return;const {error}=await sb.rpc('block_user',{target_user:candidate.id});if(error)return toast(error.message);backdrop.remove();loadDiscovery();};
 panel.querySelector('[data-act="report"]').onclick=()=>{showModal('<h2>Denunciar perfil</h2><p>Confirma que deseas enviar un reporte a moderación.</p><button class="btn danger" id="tjsSendReport">Enviar reporte</button>');byId('tjsSendReport').onclick=async()=>{const {error}=await sb.rpc('create_report',{target_user:candidate.id,report_reason:'fake_profile',report_comment:'Reporte desde perfil ampliado'});if(error)return toast(error.message);closeModal();toast('Reporte enviado');};};
 backdrop.onclick=e=>{if(e.target===backdrop)backdrop.remove();};
 backdrop.appendChild(panel);document.body.appendChild(backdrop);
}
window.openCurrentProfileDetails=function(){
 const candidate=candidates[candidateIndex];
 if(candidate&&!candidate.is_demo)profileSheet(candidate,true);
};
function enhanceDeck(){
 const candidate=typeof candidates!=='undefined'?candidates[candidateIndex]:null;
 const card=byId('currentCard');if(!card||!candidate||card.dataset.tjs81)return;
 card.dataset.tjs81='1';
 const info=card.querySelector('.info');if(!info)return;
 const title=info.querySelector('h3');if(title)title.innerHTML=esc(candidate.display_name||'Perfil')+(candidate.age?' '+candidate.age:'')+(candidate.is_verified?' <span class="tjs-verified" aria-label="Perfil verificado">✿ ✓</span>':'');
 const currentImg=card.querySelector('.heroimg');if(currentImg){
  const left=document.createElement('button'),right=document.createElement('button');left.className='tjs-gallery-side left';right.className='tjs-gallery-side right';
  left.type=right.type='button';left.setAttribute('aria-label','Foto anterior');right.setAttribute('aria-label','Foto siguiente');
  left.onclick=e=>{e.stopPropagation();e.preventDefault();rotate(-1)};right.onclick=e=>{e.stopPropagation();e.preventDefault();rotate(1)};
  currentImg.append(left,right);
 }
 let photos=[candidate.photo].filter(Boolean);let current=0;const uid=candidate.id;
 async function findPhotos(){
  const {data,error}=await sb.from('profile_photos').select('storage_path,position').eq('user_id',uid).eq('moderation_status','approved').order('position').limit(9);
  if(error||!data?.length)return;
  const urls=await Promise.all(data.map(p=>signed(p.storage_path)));photos=urls.filter(Boolean);updatePhoto();
 }
 function updatePhoto(){
  const img=currentImg?.querySelector('img');if(img&&photos[current])img.src=photos[current];
  indicator.textContent=photos.length>1?photos.map((_,i)=>i===current?'●':'·').join(' '):'';
 }
 function rotate(n){if(photos.length<2)return;current=(current+n+photos.length)%photos.length;updatePhoto();}
 const indicator=document.createElement('div');indicator.className='tjs-gallery-dots';card.appendChild(indicator);
 const expand=document.createElement('button');expand.className='tjs-expand';expand.type='button';expand.textContent='↑';expand.setAttribute('aria-label','Ver perfil completo');
 expand.onclick=e=>{e.stopPropagation();profileSheet(candidate)};card.appendChild(expand);
 findPhotos();
 const actions=document.querySelector('#page-discover .actions');
 if(actions&&!actions.querySelector('.t93-action')&&!actions.querySelector('.tjs-direct-message')){
  const dm=document.createElement('button');dm.className='round tjs-direct-message';dm.type='button';dm.textContent='➤';dm.setAttribute('aria-label','Mensaje directo');
  dm.onclick=()=>showModal('<h2>Mensaje directo</h2><p>Por ahora, puedes enviar mensajes a tus matches. La compra de mensajes directos todavía no está disponible.</p>');
  actions.appendChild(dm);
 }
}
const original=typeof renderDeck==='function'?renderDeck:null;
if(original){renderDeck=function(){const out=original.apply(this,arguments);setTimeout(enhanceDeck,0);return out;};}
function movePhotosIntoProfile(){
 const profile=byId('page-profile'),photos=byId('page-photos');if(!profile||!photos||profile.dataset.tjsPhotos)return;
 profile.dataset.tjsPhotos='1';
 const section=document.createElement('section');section.className='tjs-profile-photos';
 section.innerHTML='<div class="sectionhead"><h2>Mis fotos</h2><button class="btn ghost" id="tjsPreviewProfile" type="button">Vista previa</button></div>';
 const photocard=photos.querySelector('.card');if(photocard)section.appendChild(photocard);
 profile.insertBefore(section,profile.querySelector('.card'));
 byId('tjsPreviewProfile').onclick=async()=>{
  await loadProfileForm();const imgs=[...byId('photoGrid').querySelectorAll('img')].map(x=>x.src);
  profileSheet({...profile,id:session.user.id,display_name:byId('pName')?.value,city:byId('pCity')?.value,bio:byId('pBio')?.value,photo:imgs[0]||'',height_cm:byId('pHeight')?.value,occupation:byId('pOccupation')?.value});
 };
 const photoNav=document.querySelector('#app aside [data-page="photos"]');if(photoNav)photoNav.style.display='none';
 const baseGo=go;go=function(page){if(page==='photos')page='profile';const r=baseGo(page);if(page==='profile')loadPhotos();return r;};

}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',movePhotosIntoProfile);else movePhotosIntoProfile();
})();


/* Phase 83: 100 clearly identified demo-only profiles; never real accounts. */
(function(){
 const female=['Samantha','Ashley','Emily','Sofia','Valeria','Camila','Olivia','Isabella','Mia','Chloe','Natalia','Andrea','Victoria','Daniela','Emma','Avery','Abigail','Madison','Natalie','Paola','Hannah','Luna','Alexa','Renata','Gabriela','Brooklyn','Sarah','Jasmine','Elena','Allison','Nicole','Ariana','Mariana','Katherine','Lucia','Brianna','Carolina','Grace','Melissa','Diana'];
 const male=['Daniel','Ethan','Mateo','Sebastian','Noah','Alejandro','Lucas','Diego','Adrian','Oliver','Benjamin','David','Leo','Andres','Javier','Liam','Carlos','Ryan','Emilio','Alex'];
 const jobs=['Diseño gráfico','Enfermería','Marketing','Arquitectura','Fotografía','Ingeniería','Educación','Emprendimiento','Administración','Gastronomía','Tecnología','Bienes raíces','Comercio','Fitness','Arte'];
 const hobbies=['senderismo','cafés','música en vivo','viajes','playa','cine','gimnasio','cocina','fotografía','baile','lectura','mascotas','surf','yoga','conciertos','museos','fútbol','naturaleza','arte','videojuegos'];
 const goals=['Relación seria','Conocer personas','Salir a citas','Amistad','Relación a largo plazo'];
 const zonesSD=['La Jolla','North Park','Chula Vista','Pacific Beach','Downtown','Mission Valley','Hillcrest'];
 const zonesTJ=['Zona Río','Playas de Tijuana','Hipódromo','Otay','Chapultepec','Centro','La Mesa'];
 /* Synthetic illustrated portraits for demo-only profiles. */
 function demoPortrait(i,woman){
  const backgrounds=['#b8d8e5','#ddbfc4','#e7d4a6','#b7cbb9','#d5c7e9','#b6cce0','#d7bba9','#c5d6cd'];
  const skin=['#efd2b9','#e5b78f','#b97857','#f1c7a5','#91634d','#d5a078','#f0c9b3','#b58060'];
  const hair=['#211b23','#523328','#1b1519','#9c6138','#3a261e','#b27b40','#5d3228','#343037'];
  const clothes=['#222539','#6d4668','#44717a','#965b56','#404c72','#88704f','#5c3557'];
  const face=skin[(i*7+Math.floor(i/5))%skin.length];
  const mane=hair[(i*3+Math.floor(i/6))%hair.length];
  const bg=backgrounds[i%backgrounds.length],shirt=clothes[i%clothes.length];
  const eyes=i%4===0?'#658ca3':i%5===0?'#779875':'#4c3630';
  const long=woman&&i%6!==0;
  const hairBack=long?'<path d="M106 197 Q90 75 242 68 Q401 76 378 285 L342 336 L140 341 Z" fill="'+mane+'"/>':'';
  const shape=long?'<path d="M122 156 Q119 83 238 79 Q347 80 355 169 Q318 153 287 118 Q228 174 133 162 Z" fill="'+mane+'"/>':'<path d="M126 147 Q116 74 238 76 Q356 73 348 148 Q295 135 279 113 Q206 153 126 147 Z" fill="'+mane+'"/>';
  const fringe=i%3===0?'<path d="M139 130 Q197 82 280 103 Q235 146 151 157 Z" fill="'+mane+'"/>':'';
  const beard=!woman&&i%4===0?'<path d="M180 237 Q237 280 296 236 Q285 290 237 293 Q195 289 180 237" fill="'+mane+'" opacity=".45"/>':'';
  const glasses=i%9===0?'<g fill="none" stroke="#282b34" stroke-width="5"><rect x="159" y="183" width="59" height="36" rx="13"/><rect x="254" y="183" width="59" height="36" rx="13"/><path d="M218 197 Q237 188 254 197"/></g>':'';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="480" height="640" viewBox="0 0 480 640"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+bg+'"/><stop offset="1" stop-color="#343047"/></linearGradient></defs><rect width="480" height="640" fill="url(#b)"/><circle cx="408" cy="93" r="83" fill="#ffffff" opacity=".12"/><path d="M-45 640 Q0 413 172 393 Q235 376 307 394 Q477 424 528 640Z" fill="'+shirt+'"/><path d="M202 334 L277 334 L282 413 Q240 461 196 414Z" fill="'+face+'"/>'+hairBack+'<ellipse cx="238" cy="207" rx="'+(i%3===0?108:101)+'" ry="133" fill="'+face+'"/>'+shape+fringe+'<path d="M165 186 Q188 175 211 185 M265 185 Q289 175 311 187" fill="none" stroke="'+mane+'" stroke-width="6" stroke-linecap="round"/><ellipse cx="188" cy="205" rx="12" ry="8" fill="#f5eee9"/><ellipse cx="285" cy="205" rx="12" ry="8" fill="#f5eee9"/><circle cx="190" cy="205" r="6" fill="'+eyes+'"/><circle cx="286" cy="205" r="6" fill="'+eyes+'"/><path d="M239 207 Q231 244 241 245" stroke="#98674d" opacity=".48" stroke-width="4" fill="none"/><path d="M207 276 Q239 '+(i%2===0?289:278)+' 272 275" stroke="#99515b" stroke-width="5" stroke-linecap="round" fill="none"/>'+beard+glasses+'<path d="M193 407 Q240 449 281 407" stroke="#f9dfcd" stroke-opacity=".48" stroke-width="8" fill="none"/></svg>';
  return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
 }

 const kinds=['woman','man'];
 const demo=Array.from({length:100},(_,i)=>{
  const woman=i<80,city=(i<45||(i>=80&&i<90))?'San Diego':'Tijuana';
  const names=woman?female:male;const name=names[i%names.length];const age=22+(i*7%19);
  const interest=[hobbies[i%hobbies.length],hobbies[(i+6)%hobbies.length],hobbies[(i+11)%hobbies.length]];
  return {id:'demo-'+String(i+1).padStart(3,'0'),display_name:name,age,city,zone:(city==='San Diego'?zonesSD:zonesTJ)[i%7],gender:woman?'woman':'man',height_cm:woman?154+(i*3%24):166+(i*3%25),occupation:jobs[i%jobs.length],relationship_goal:goals[i%goals.length],interests:interest,common_interests:interest.length,approximate_distance_km:5+(i*3%46),is_verified:false,is_demo:true,photo:demoPortrait(i,woman),bio:'Me gusta '+interest.join(', ')+'. Disfruto conocer lugares nuevos y conectar con personas auténticas.',languages:city==='San Diego'?['English','Español']:['Español','English'],exercise:i%3?'A veces':'Frecuentemente',pets:i%2?'Me gustan los perros':'Me gustan los gatos',wants_children:i%3?'Aún no lo sé':'Quizá en el futuro'};
 });
 window.TJSDATES_DEMO_PROFILES=demo;
 let demoMode=false;
 window.tjsOpenDemoProfiles=function(){
  if(!session)return;
  demoMode=true;candidates=demo.slice();candidateIndex=0;renderDeck();
  const status=document.getElementById('discoverStatus');if(status)status.textContent='Explorando 100 perfiles de demostración. No son usuarios reales.';
 };
 const baseLoad=loadDiscovery,baseRender=renderDeck;
 loadDiscovery=async function(){
  await baseLoad.apply(this,arguments);
  if(!session)return;
  if(!candidates.length){demoMode=true;candidates=demo.slice();candidateIndex=0;renderDeck();}
  else demoMode=false;
 };
 renderDeck=function(){
  const result=baseRender.apply(this,arguments);
  const person=candidates[candidateIndex],card=document.getElementById('currentCard');
  if(person?.is_demo&&card){
   const label=document.createElement('span');label.className='tjs-small-demo';label.textContent='Demo';card.appendChild(label);
   const img=card.querySelector('.heroimg');if(img){img.classList.remove('tjs-demo-avatar');const picture=img.querySelector('img');if(picture)picture.src=person.photo;else{const image=document.createElement('img');image.src=person.photo;image.alt='Retrato ficticio de demostración';img.prepend(image);}}
   const info=card.querySelector('.info');if(info){const line=document.createElement('p');line.textContent=person.occupation+' · '+person.height_cm+' cm · '+person.interests.join(' · ');info.appendChild(line);}
  }
  return result;
 };
 function next(){if(!demoMode||!candidates[candidateIndex]?.is_demo)return false;candidateIndex++;renderDeck();return true;}
 const pass=passCurrent,like=likeCurrent,superlike=superLikeCurrent,undo=undoLast;
 passCurrent=function(){if(next())return;return pass.apply(this,arguments)};
 likeCurrent=function(){if(next()){toast('Interacción de demostración: no se envió ningún Like.');return;}return like.apply(this,arguments)};
 superLikeCurrent=function(){if(next()){toast('Interacción de demostración: no se gastaron Super Likes.');return;}return superlike.apply(this,arguments)};
 undoLast=function(){if(demoMode){candidateIndex=Math.max(0,candidateIndex-1);renderDeck();return;}return undo.apply(this,arguments)};
})();


/* Phase 84: minimum single-face photo at onboarding. */
(function(){
 let validatedFile=null,validating=false,saving=false,validationId=0;
 const input=()=>document.getElementById('tjsFaceInput');
 const status=msg=>{const el=document.getElementById('tjsFaceStatus');if(el)el.textContent=msg;};
 async function detectFace(file){
  const url=URL.createObjectURL(file);
  try{
   const image=new Image();image.src=url;await image.decode();
   if(image.naturalWidth<300||image.naturalHeight<300)throw Error('Usa una fotografía más clara (mínimo 300 × 300 píxeles).');
   // Safari and some WebViews do not expose automatic face detection. The photo remains private and pending moderation.
   if(typeof FaceDetector==='undefined')return false;
   let faces;
   try{faces=await new FaceDetector({fastMode:false,maxDetectedFaces:3}).detect(image)}catch(e){
    if(e?.name==='NotSupportedError'||e?.name==='SecurityError')return false;
    throw e;
   }
   if(faces.length!==1)throw Error(faces.length?'Debe aparecer una sola cara.':'No se detectó una cara. Sube una foto frontal y bien iluminada.');
   return true;
  }finally{URL.revokeObjectURL(url);}
 }
 async function validate(file){
  const attempt=++validationId;
  validatedFile=null;validating=false;
  if(!file)return status('');
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)return status('Usa JPG, PNG o WebP de máximo 10 MB.');
  validating=true;
  status('Comprobando la foto…');
  try{
   const face=await detectFace(file);
   if(attempt!==validationId)return;
   validatedFile=file;
   status(face?'Rostro detectado. La foto pasará a revisión.':'Foto lista para revisión manual. Verifica que se vea claramente tu rostro.');
  }catch(e){if(attempt===validationId)status(e.message||'No se pudo abrir la foto.');}
  finally{if(attempt===validationId)validating=false;}
 }
 function ready(){
  const control=input();if(!control||control.dataset.tjs84)return;control.dataset.tjs84='1';
  control.addEventListener('change',()=>validate(control.files?.[0]));
 }
 const originalFinish=finishOnboarding;
 finishOnboarding=async function(){
  const uid=session?.user?.id;
  if(!uid)return status('Inicia sesión para subir tu fotografía.');
  if(saving)return;
  if(validating)return status('Espera a que termine la comprobación de la foto.');
  if($('obName').value.trim().length<2||!document.querySelector('#obGenders .chip.on'))return originalFinish.apply(this,arguments);
  const file=validatedFile;
  saving=true;
  const control=input(),button=$('onboardingContinue');
  if(control)control.disabled=true;
  if(button)button.disabled=true;
  try{
   const {data:existing,error:lookupError}=await sb.from('profile_photos').select('id').eq('user_id',uid).limit(1);
   if(lookupError)throw lookupError;
   if(session?.user?.id!==uid)return;
   if(!existing?.length){
    if(!file)return status('Primero sube una foto en la que aparezca claramente tu rostro.');
    status('Subiendo foto para moderación…');
    const blob=await compressImage(file);
    if(session?.user?.id!==uid)return;
    const types={'image/webp':'webp','image/jpeg':'jpg','image/png':'png'};
    if(!types[blob.type])throw Error('Formato de imagen no compatible.');
    const path=uid+'/'+crypto.randomUUID()+'.'+types[blob.type];
    const bucket=sb.storage.from('profile-photos');
    const uploaded=await bucket.upload(path,blob,{contentType:blob.type,upsert:false});
    if(uploaded.error)throw uploaded.error;
    const inserted=await sb.rpc('register_my_profile_photo',{p_storage_path:path});
    if(inserted.error){
     // Delete only after a definite rejection; a transport failure could be an acknowledged upload on retry.
     if(inserted.error.code&&inserted.error.code!=='PGRST000')await bucket.remove([path]).catch(()=>{});
     throw inserted.error;
    }
    status('Foto recibida y pendiente de revisión.');
   }
   if(session?.user?.id===uid)await originalFinish.apply(this,arguments);
  }catch(e){status('No se pudo guardar la foto. Revisa tu conexión e inténtalo de nuevo.');}
  finally{saving=false;if(control)control.disabled=false;if(button)button.disabled=false;}
 };
 // Own the outer lock; the captured implementation may already use the phase-47 lock.
 finishOnboarding.__tjs47Wrapped=true;
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();

/* Phase 86: deduplicate Participants controls inside each plans card. */
(function(){
 function clean(){
  const section=document.getElementById('page-plans');
  if(!section)return;
  const buttons=[...section.querySelectorAll('button')].filter(b=>/participantes|participants/i.test(b.textContent.trim()));
  const clusters=new Map();
  buttons.forEach(b=>{
   let card=b.closest('.plancard,.plan-card,.event-card,.card,article');
   if(!card)card=b.parentElement?.parentElement;
   if(!card)return;
   if(!clusters.has(card))clusters.set(card,[]);
   clusters.get(card).push(b);
  });
  clusters.forEach(group=>group.slice(1).forEach(b=>b.remove()));
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',clean);else clean();
 const observer=new MutationObserver(()=>{if(document.getElementById('page-plans'))clean();});
 const start=()=>{const section=document.getElementById('page-plans');if(section)observer.observe(section,{childList:true,subtree:true});};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();


/* Phase 87: private official ID verification and moderator review. */
(function(){
const $id=id=>document.getElementById(id);
let sending=false;
function hideLegacy(){
 const page=$id('page-profile');if(!page)return;
 page.querySelectorAll('.card').forEach(card=>{
  const titles=[...card.querySelectorAll('h2,h3')].map(x=>x.textContent.trim().toLowerCase());
  if(titles.some(t=>t.includes('verificación por foto')||t.includes('verificación de perfil')||t.includes('photo verification')||t.includes('profile verification')))card.style.display='none';
 });
}
function mountProfile(){
 const page=$id('page-profile');if(!page)return;
 hideLegacy();if($id('tjsIdentityCard'))return;
 const box=document.createElement('div');box.className='card';box.id='tjsIdentityCard';
 box.innerHTML='<div class="sectionhead"><div><div class="pill">Seguridad</div><h2>Verificación de perfil</h2></div></div><p class="note">Sube una identificación oficial legible. Un administrador la revisará manualmente. No se mostrará en tu perfil público.</p><div class="field"><label for="tjsIdentityType">Tipo de identificación</label><select id="tjsIdentityType"><option value="ine">INE / identificación mexicana</option><option value="passport">Pasaporte</option><option value="driver_license">Licencia de conducir</option><option value="state_id">Identificación estatal de EE. UU.</option><option value="other_official">Otra identificación oficial</option></select></div><div class="field"><label for="tjsIdentityFile">Documento (JPG, PNG, WebP o PDF; máximo 10 MB)</label><input id="tjsIdentityFile" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"></div><label class="note"><input type="checkbox" id="tjsIdentityConsent"> Autorizo el uso de este documento exclusivamente para revisar mi identidad y acepto el aviso de privacidad.</label><div class="row"><button type="button" class="btn primary" id="tjsIdentitySend">Solicitar verificación</button><button type="button" class="btn ghost" id="tjsIdentityRefresh">Actualizar estado</button></div><p id="tjsIdentityStatus" class="note" role="status"></p>';
 page.appendChild(box);
 $id('tjsIdentitySend').onclick=submit;$id('tjsIdentityRefresh').onclick=refresh;
 refresh();
}
async function refresh(){
 if(!session)return;
 const {data,error}=await sb.from('identity_submissions').select('status,created_at').eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(1);
 const status=$id('tjsIdentityStatus');if(!status)return;
 if(error){status.textContent='No se pudo consultar el estado: '+error.message;return;}
 const latest=data?.[0];
 status.textContent=latest?({pending:'Solicitud recibida, pendiente de revisión manual.',approved:'Identidad aprobada. Perfil verificado.',rejected:'Solicitud rechazada. Puedes enviar otra identificación.'}[latest.status]||latest.status):'Aún no has enviado una solicitud.';
}
async function submit(){
 if(sending||!session?.user?.id)return;
 const file=$id('tjsIdentityFile')?.files?.[0],status=$id('tjsIdentityStatus');
 if(!file)return status.textContent='Selecciona una identificación oficial.';
 if(!$id('tjsIdentityConsent').checked)return status.textContent='Necesitas autorizar la revisión del documento.';
 if(!['image/jpeg','image/png','image/webp','application/pdf'].includes(file.type)||file.size>10485760)return status.textContent='Formato no admitido o archivo mayor a 10 MB.';
 sending=true;$id('tjsIdentitySend').disabled=true;status.textContent='Cargando documento de forma privada…';
 try{
  const ext=file.type==='application/pdf'?'pdf':file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';
  const path=session.user.id+'/'+crypto.randomUUID()+'.'+ext;
  const uploaded=await sb.storage.from('identity-documents').upload(path,file,{upsert:false,contentType:file.type});
  if(uploaded.error)throw uploaded.error;
  const {error}=await sb.rpc('submit_identity_verification',{doc_path:path,doc_type:$id('tjsIdentityType').value});
  if(error)throw error;
  $id('tjsIdentityFile').value='';status.textContent='Solicitud enviada. Un administrador revisará la identificación.';await refresh();
 }catch(e){status.textContent='No se pudo enviar: '+e.message;}
 finally{sending=false;$id('tjsIdentitySend').disabled=false;}
}
async function mountAdmin(){
 const section=$id('page-admin');if(!section||$id('tjsIdentityQueue'))return;
 const card=document.createElement('div');card.className='card';card.id='tjsIdentityQueue';
 card.innerHTML='<div class="sectionhead"><h2>Solicitudes de identidad oficial</h2><button class="btn ghost" id="tjsIdentityQueueReload">Actualizar</button></div><div id="tjsIdentityQueueRows">Cargando…</div>';
 section.appendChild(card);$id('tjsIdentityQueueReload').onclick=loadQueue;loadQueue();
}
async function loadQueue(){
 const root=$id('tjsIdentityQueueRows');if(!root)return;
 const {data,error}=await sb.from('identity_submissions').select('id,user_id,storage_path,document_type,created_at').eq('status','pending').order('created_at').limit(100);
 if(error){root.textContent='No se pudo consultar la cola: '+error.message;return;}
 root.innerHTML='';
 if(!data?.length){root.textContent='Sin solicitudes pendientes.';return;}
 for(const doc of data){
  const row=document.createElement('div');row.className='tjs-identity-review';
  const title=document.createElement('p');title.textContent='Usuario: '+doc.user_id+' · '+doc.document_type+' · '+new Date(doc.created_at).toLocaleDateString();row.appendChild(title);
  const preview=document.createElement('button');preview.className='btn ghost';preview.textContent='Ver identificación de forma privada';
  preview.onclick=async()=>{const {data:link,error:linkError}=await sb.storage.from('identity-documents').createSignedUrl(doc.storage_path,120);if(linkError)return toast(linkError.message);window.open(link.signedUrl,'_blank','noopener,noreferrer');};
  row.appendChild(preview);
  for(const decision of ['approved','rejected']){
   const b=document.createElement('button');b.className='btn '+(decision==='approved'?'primary':'ghost');b.textContent=decision==='approved'?'Aprobar':'Rechazar';
   b.onclick=async()=>{
    if(!confirm('¿Confirmar '+(decision==='approved'?'aprobación':'rechazo')+' de esta identidad?'))return;
    const {data:verification,error:readError}=await sb.rpc('admin_verification_queue',{lim:200});
    if(readError)return toast(readError.message);
    const item=(verification||[]).find(v=>v.user_id===doc.user_id&&v.verification_type==='legal_identity');
    if(!item)return toast('No se encontró la solicitud de verificación.');
    const {error:saveError}=await sb.rpc('admin_moderate_verification',{verification_uuid:item.id,decision,note:'Revisión manual de identificación oficial'});
    if(saveError)return toast(saveError.message);
    toast('Solicitud '+(decision==='approved'?'aprobada':'rechazada'));loadQueue();
   };row.appendChild(b);
  }
  root.appendChild(row);
 }
}
function start(){mountProfile();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
const previousGo=go;go=function(page){const result=previousGo.apply(this,arguments);if(page==='profile')mountProfile();if(page==='admin')mountAdmin();return result;};
})();


/* Phase 88: show demo library explicitly and independently of live profiles. */
(function(){
 function addControl(){
  const section=document.getElementById('page-discover');if(!section||document.getElementById('tjsDemoBrowse'))return;
  const header=section.querySelector('.sectionhead');if(!header)return;
  const button=document.createElement('button');button.id='tjsDemoBrowse';button.type='button';button.className='btn ghost';button.textContent='Ver 100 demos';
  button.onclick=()=>window.tjsOpenDemoProfiles?.();
  header.appendChild(button);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',addControl);else addControl();
 window.addEventListener('pageshow',addControl);
})();

/* Release 91: restore demo discovery when the real candidate deck is empty.
   Demo profiles are clearly marked, and demo actions never write likes/matches. */
(function(){
  const previousLoad=loadDiscovery;
  let requestSequence=0;
  loadDiscovery=async function(){
    const seq=++requestSequence;
    const result=await previousLoad.apply(this,arguments);
    if(seq!==requestSequence||!session)return result;
    if(!candidates.length&&typeof window.tjsOpenDemoProfiles==='function'){
      window.tjsOpenDemoProfiles();
      const status=document.getElementById('discoverStatus');
      if(status)status.textContent='Vista de demostración · 100 perfiles ficticios. No hay perfiles reales disponibles con estos filtros.';
    }
    return result;
  };
  const previousRender=renderDeck;
  renderDeck=function(){
    const current=candidates[candidateIndex];
    if(!current&&candidates.length===0&&session&&window.TJSDATES_DEMO_PROFILES?.length){
      window.tjsOpenDemoProfiles?.();
      return;
    }
    return previousRender.apply(this,arguments);
  };
})();

/* v93: load the final reference dashboard only after the legacy phases are ready. */
(function(){
  if(!document.querySelector('script[data-t92]')){
    const first=document.createElement('script');
    first.src='/design-v92.js?release=95';
    first.dataset.t92='1';
    first.onload=()=>{
      if(document.querySelector('script[data-t93]'))return;
      const final=document.createElement('script');
      final.src='/design-v93.js?release=99';
      final.dataset.t93='1';
      final.onload=()=>{
        const clean=document.createElement('script');
        clean.src='/design-v94.js?release=99';
        clean.dataset.t94='1';
        clean.onload=()=>{const s=document.createElement('script');s.src='/autosave-v95.js?release=95';s.dataset.t95='1';document.body.appendChild(s)};
        clean.onerror=()=>{document.getElementById('app')?.classList.add('t94-ready');console.error('TJSDATES clean-photo update failed to load')};
        document.body.appendChild(clean);
      };
      final.onerror=()=>{document.getElementById('app')?.classList.add('t93-ready','t94-ready')};
      document.body.appendChild(final);
    };
    first.onerror=()=>{document.getElementById('app')?.classList.add('t93-ready','t94-ready');console.error('Unable to load TJSDATES design assets')};
    document.body.appendChild(first);
  }
})();
