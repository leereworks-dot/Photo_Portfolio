
function instagramPostCarousel(p){
 return `<section class="instagram-post-carousel" data-instagram-gallery="${escapeHTML(p.id)}" aria-label="${escapeHTML(p.title)} 인스타그램 게시물"><div class="instagram-post-stage"></div><p class="instagram-post-hint">게시물 옆으로 넘겨보세요.</p><div class="instagram-post-controls"><span class="instagram-post-count" aria-live="polite">01 / ${String(p.instagram_posts.length).padStart(2,'0')}</span><button class="instagram-post-prev" type="button">게시물 이전</button><button class="instagram-post-next" type="button">게시물 다음</button></div><a class="instagram-post-original" target="_blank" rel="noopener noreferrer" href="${escapeHTML(p.instagram_posts[0].url)}">Instagram에서 원본 보기</a></section>`;
}
let instagramEmbedLoader;
function loadInstagramPostEmbeds(){
 if(window.instgrm?.Embeds)return Promise.resolve();
 if(!instagramEmbedLoader)instagramEmbedLoader=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://www.instagram.com/embed.js';script.async=true;script.onload=resolve;script.onerror=()=>{instagramEmbedLoader=null;script.remove();reject(new Error('Instagram unavailable'));};document.head.append(script);});
 return instagramEmbedLoader;
}
const instagramPostCleanups=[];
function mountInstagramPostCarousels(){
 instagramPostCleanups.splice(0).forEach(cleanup=>cleanup());
 document.querySelectorAll('[data-instagram-gallery]').forEach(gallery=>{
  const project=projects.find(p=>p.id===gallery.dataset.instagramGallery);if(!project)return;
  const posts=project.instagram_posts,stage=gallery.querySelector('.instagram-post-stage'),count=gallery.querySelector('.instagram-post-count'),original=gallery.querySelector('.instagram-post-original');
  let index=Number(gallery.dataset.currentPost)||0,visible=false,disposed=false;
  const cards=new Map(),abort=new AbortController();
  const resize=new ResizeObserver(()=>{const card=cards.get(index);if(card)stage.style.height=card.offsetHeight+'px';});
  function clear(){resize.disconnect();cards.clear();stage.replaceChildren();}
  function paint(){
   if(!visible||disposed)return;
   const slots=[-1,0,1].map(offset=>({offset,key:(index+offset+posts.length)%posts.length}));
   const keep=new Set(slots.map(s=>s.key));for(const [key,card] of cards)if(!keep.has(key)){resize.unobserve(card);card.remove();cards.delete(key);}
   for(const {offset,key} of slots){
    let card=cards.get(key);
    if(!card){card=document.createElement('div');card.className='instagram-post-card';card.innerHTML=`<blockquote class="instagram-media" data-instgrm-permalink="${escapeHTML(posts[key].url)}" data-instgrm-version="14"><a href="${escapeHTML(posts[key].url)}" target="_blank" rel="noopener noreferrer">Instagram에서 게시물 보기</a></blockquote>`;card.querySelector('a').textContent='Instagram에서 '+posts[key].label+' 보기';const select=document.createElement('button');select.type='button';select.className='instagram-post-select';select.setAttribute('aria-label',posts[key].label+' 게시물을 가운데로 이동');select.addEventListener('click',()=>{index=key;paint();},{signal:abort.signal});card.append(select);stage.append(card);cards.set(key,card);resize.observe(card);}
    card.dataset.position=String(offset);card.querySelector('.instagram-post-select').hidden=offset===0;const frame=card.querySelector('iframe');if(frame)frame.tabIndex=offset===0?0:-1;
   }
   stage.style.height=cards.get(index).offsetHeight+'px';gallery.dataset.currentPost=String(index);count.textContent=`${String(index+1).padStart(2,'0')} / ${String(posts.length).padStart(2,'0')}`;original.href=posts[index].url;
   loadInstagramPostEmbeds().then(()=>{if(!disposed&&visible)window.instgrm?.Embeds.process();}).catch(()=>{});
  }
  function step(direction){index=(index+direction+posts.length)%posts.length;paint();}
  gallery.querySelector('.instagram-post-prev').addEventListener('click',()=>step(-1),{signal:abort.signal});
  gallery.querySelector('.instagram-post-next').addEventListener('click',()=>step(1),{signal:abort.signal});
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)paint();else clear();},{rootMargin:'120px'});observer.observe(gallery);
  instagramPostCleanups.push(()=>{disposed=true;observer.disconnect();abort.abort();clear();});
 });
}
function instagramGallery(p){
 const posts=p.instagram_posts||[];if(!posts.length)return '';
 const still=!p.video_only&&p.images?.length?`<section class="film-photo-panel"><p class="media-section-label eyebrow">Photo</p><img src="${escapeHTML(p.images[0].src)}" alt="${escapeHTML(p.title)} 촬영 이미지" loading="lazy"></section>`:'';
 return `<div class="instagram-media-grid${posts.length+(still?1:0)>1&&p.media_layout!=='stacked'?' is-paired':''}">${still}${posts.map((post,index)=>post.local_videos?.length?`<section class="local-instagram-film">${videoSlides({id:p.id+'-instagram-'+index,videos:post.local_videos,hide_video_label:true})}<a class="instagram-source" href="${escapeHTML(post.url)}" target="_blank" rel="noopener noreferrer">Instagram에서 ${escapeHTML(post.label)} 보기 ↗</a></section>`:`<section class="instagram-project" data-media-ratio="${post.media_ratio||16/9}"><div class="instagram-viewport"><iframe src="${escapeHTML(post.url.replace(/\/$/,''))}/embed/" title="${escapeHTML(p.title+' · '+post.label)}" loading="lazy" scrolling="no" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe></div><a class="instagram-source" href="${escapeHTML(post.url)}" target="_blank" rel="noopener noreferrer">Instagram에서 ${escapeHTML(post.label)} 보기 ↗</a></section>`).join('')}</div>`;
}
function projectMedia(p){if(p.gallery_sections?.length)return p.gallery_sections.map(id=>projects.find(x=>x.id===id)).filter(Boolean).map(g=>`<section class="workshop-gallery"><h4>${escapeHTML(g.title)}</h4><p class="location-caption">${escapeHTML(g.english)}</p>${projectMedia(g)}${workshopGallery(g)}${usageGallery(g)}</section>`).join('');return p.instagram_carousel?instagramPostCarousel(p):p.instagram_posts?.length?instagramGallery(p):(p.id==='wonwoo-2026'?'<p class="eyebrow media-section-label">Photo</p>':'')+photoCarousel(p)+videoSlides(p);}
function fitInstagramEmbeds(){document.querySelectorAll('.instagram-project').forEach(section=>{const ratio=Number(section.dataset.mediaRatio)||16/9;const nativeHeight=54+540/ratio;const viewport=section.querySelector('.instagram-viewport');const available=section.clientWidth;const width=Math.min(540,available,Math.max(100,(window.innerHeight-220)*540/nativeHeight));viewport.style.width=width+'px';viewport.style.height=width*nativeHeight/540+'px';viewport.querySelector('iframe').style.transform='scale('+width/540+')';});}
window.addEventListener('resize',fitInstagramEmbeds);
function usageGallery(p){return p.usage_images?.length?`<section class="workshop-gallery"><h4 class="hareumchae-caption">실제 활용 사례</h4>${photoCarousel({...p,id:p.id+"-usage",images:p.usage_images})}</section>`:"";}
function workshopGallery(p){const w=projects.find(x=>x.id===p.related_workshop);return w?`<section class="workshop-gallery"><h4>${escapeHTML(w.title)}</h4><p class="location-caption">${escapeHTML(w.english)}</p>${photoCarousel(w)}</section>`:'';}
function videoSlides(p){return p.videos?.length?`<div class="project-carousel film-carousel" data-gallery="${p.id}" data-video-gallery="true" aria-label="영상 슬라이드">${p.hide_video_label?'':`<p class="eyebrow">${p.id==='wonwoo-2026'?'Dance Film':'Video Sketch · Film'}</p>`}<div class="project-track" tabindex="0">${p.videos.map(v=>`<div class="project-slide"><video muted loop playsinline preload="metadata" src="${escapeHTML(v.src)}" aria-label="${escapeHTML(v.title)}"></video></div>`).join('')}</div><div class="project-carousel-controls"><span class="project-photo-count"></span><button class="project-prev">이전</button><button class="project-next">다음</button></div></div>`:'';}
function photoCarousel(p){return `<div class="project-carousel" data-gallery="${p.id}"><div class="project-track" tabindex="0">${p.images.map((im,i)=>`<button class="project-slide" data-photo="${i}" aria-label="사진 ${i+1} 확대"><img src="${escapeHTML(im.src)}" alt="${escapeHTML(p.title)} 사진 ${i+1}" loading="lazy"></button>`).join('')}</div><div class="project-carousel-controls"><span class="project-photo-count"></span><button class="project-prev">이전</button><button class="project-next">다음</button></div></div>`;}
'use strict';
const $=s=>document.querySelector(s);
const taxonomy=[{"id": "exhibition", "label": "전시", "children": []}, {"id": "dance", "label": "댄스", "children": [{"id": "battle", "label": "댄스배틀"}, {"id": "street", "label": "거리공연"}]}, {"id": "cinema", "label": "스틸 포토그래피", "children": [{"id": "movie", "label": "영화"}, {"id": "drama", "label": "드라마"}]}, {"id": "portrait", "label": "프로필 및 댄스필름", "children": []}, {"id": "culture", "label": "문화", "children": [{"id": "graffiti", "label": "그래피티"}]}, {"id": "other", "label": "기타", "children": []}];
const labels=Object.fromEntries(taxonomy.map(c=>[c.id,c.label]));
const subLabels=Object.fromEntries(taxonomy.flatMap(c=>c.children).map(c=>[c.id,c.label]));
let collection='all';
let projects=[],category='all',subcategory='all',year='all',activeProject=null,imageIndex=0,lastFocus=null;
function projectCategory(p){return [labels[p.category],subLabels[p.subcategory]].filter(Boolean).join(' / ');}
function renderSubcategories(){
 const group=taxonomy.find(c=>c.id===category);
 const children=group?.children||[];
 $('#subcategories').hidden=children.length===0;
 $('#subcategories').innerHTML=children.length?[{id:'all',label:group.label+' 전체'},...children].map(c=>`<button data-subcategory="${c.id}" class="${c.id===subcategory?'active':''}" aria-pressed="${c.id===subcategory}">${c.label}</button>`).join(''):'';
 $('#subcategories').querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>{subcategory=button.dataset.subcategory;renderSubcategories();renderProjects();}));
}
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const collectionLabels={all:'전체 작업',battle:'대회',performance:'공연',exhibition:'전시',culture:'문화',portrait:'프로필 및 댄스필름',other:'기타',cinema:'스틸 포토그래피'};
function collectionIncludes(p){
 if(p.creditOnly)return false;
 if(collection==='all')return true;
 if(collection==='battle')return p.category==='dance'&&(p.subcategory==='battle'||[7,16].includes(p.index));
 if(collection==='performance')return p.category==='dance'&&p.subcategory==='street';
 return p.category===collection;
}
function renderProjects(){
 const selected=projects.filter(p=>collectionIncludes(p)&&(category==='all'||p.category===category)&&(subcategory==='all'||p.subcategory===subcategory)&&(year==='all'||String(p.year)===year));
 const years=[...new Set(selected.map(p=>p.year))].sort((a,b)=>(b||0)-(a||0));
 const buckets=years.map(y=>({year:y,items:selected.filter(p=>p.year===y),heading:''}));
 function photoButton(p,im,i){return `<button class="project-slide" data-project="${p.id}" data-photo="${i}" aria-label="${escapeHTML(p.title)} 사진 ${i+1} 확대"><img src="${escapeHTML(im.src)}" alt="${escapeHTML(p.title)} — ${i+1}" loading="lazy" decoding="async"></button>`;}
 $('#projects').innerHTML=buckets.map(({year:y,items:yearItems,heading})=>`<section class="project-year-group" aria-label="${y||'기타'} 작업"><h3 class="project-year-heading">${y||(collection==='performance'?'개인 댄스필름':'기타 작업')}</h3><div class="year-projects">${heading?`<p class="portrait-section-label">${escapeHTML(heading)}</p>`:''}${yearItems.sort((a,b)=>(a.display_order??100)-(b.display_order??100)).map(p=>`<article class="review-project"><header class="review-project-heading"><div><p class="eyebrow">${escapeHTML(projectCategory(p))}</p><h4>${escapeHTML(p.title)}</h4><p class="review-english">${escapeHTML(p.english)}</p></div></header>${p.description?`<p class="review-description${p.id==='hareumchae-2026'?' hareumchae-caption':''}">${escapeHTML(p.description)}</p>`:''}${projectMedia(p)}${workshopGallery(p)}${usageGallery(p)}${(p.embeds||[]).filter(u=>u.startsWith('https://www.youtube.com/embed/')).map(u=>`<iframe class="review-video" src="${escapeHTML(u)}" title="${escapeHTML(p.title)} 영상" loading="lazy" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe>`).join('')}${p.video_url?`<a class="review-video-link" href="${escapeHTML(p.video_url)}" target="_blank" rel="noopener noreferrer">영상 보기</a>`:''}</article>`).join('')}</div></section>`).join('');
 const showLcdc=['exhibition','all'].includes(collection)&&(year==='all'||year==='2026')&&category==='all';
 if(showLcdc)$('#projects').insertAdjacentHTML('beforeend',`<section class="project-year-group"><h3 class="project-year-heading">2026</h3><article class="review-project"><header class="review-project-heading"><p class="eyebrow">전시 · 영상</p><h4>LCDC 《두 개의 지도》 전시 토크</h4></header><p class="review-description">최용준 · 최지원 2인전 — 촬영 · 편집 이은지</p>${instagramGallery({title:'LCDC 《두 개의 지도》 전시 토크',instagram_posts:[{url:'https://www.instagram.com/p/DUSLt1akRbZ/',label:'전시 토크',media_ratio:16/9}]})}</article></section>`);
 mountProjectCarousels();fitInstagramEmbeds();setupMotion($('#projects'));
 $('#empty').hidden=selected.length>0||showLcdc;$('#empty').textContent=year==='all'&&collection!=='all'?`${collectionLabels[collection]} 작업은 곧 추가됩니다.`:year==='all'&&category!=='all'?`${subcategory==='all'?labels[category]:subLabels[subcategory]} 작업은 곧 추가됩니다.`:'해당 조건의 작업이 아직 없습니다. 다른 분야나 연도를 선택해 주세요.';$('#result-count').textContent=`${selected.length+(showLcdc?1:0)}개 프로젝트`;
}
let careerReturnScroll=0,pendingCareerDetail=false,previousRoute=location.hash,restoreCareerPosition=false;
if('scrollRestoration' in history)history.scrollRestoration='manual';
document.addEventListener('click',event=>{
 const link=event.target.closest('#credits a[href^="#/"]');
 if(!link||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 careerReturnScroll=window.scrollY;
 history.replaceState({...history.state,careerScrollY:careerReturnScroll},'', '#career');
 pendingCareerDetail=true;
});
function showHome(section){
 $('#home').hidden=false;$('#collection').hidden=true;$('#project-detail').hidden=true;activeProject=null;document.title='LEERE.WORKS — 이은지 사진 포트폴리오';
 if(section){requestAnimationFrame(()=>{if(section==='career'&&restoreCareerPosition)window.scrollTo({top:history.state?.careerScrollY??careerReturnScroll,behavior:'instant'});else document.getElementById(section)?.scrollIntoView({behavior:'instant'});});}
 else window.scrollTo({top:0,behavior:'instant'});
}
function renderRoute(){
 if($('#lightbox').open)closeLightbox();
 const hash=location.hash;
 restoreCareerPosition=hash==='#career'&&(/^#\/(project|film)\//.test(previousRoute)||history.state?.careerScrollY!==undefined);
 if(pendingCareerDetail&&/^#\/(project|film)\//.test(hash)){history.replaceState({...history.state,returnToCareer:true},'');pendingCareerDetail=false;}
 previousRoute=hash;
 projects.filter(p=>p.shuffle_by_post).forEach(p=>{const shuffle=items=>{for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]];}return items;};const groups=new Map();p.images.forEach(im=>{const key=im.post_group;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(im)});const pinned=(p.fixed_front||[]).map(src=>p.images.find(im=>im.src===src)).filter(Boolean);groups.forEach((ims,key)=>groups.set(key,ims.filter(im=>!pinned.includes(im))));const first=[],rest=[];groups.forEach(images=>{shuffle(images);if(images.length){first.push(images[0]);rest.push(...images.slice(1));}});p.images=[...pinned,...shuffle(first),...shuffle(rest)];p.initial_photo=p.title==='브레이킹 프로젝트'?0:1;});
 document.querySelectorAll('video').forEach(video=>video.pause());document.querySelectorAll('.instagram-project iframe').forEach(frame=>frame.removeAttribute('src'));
 const talkFrame=document.querySelector('#lcdc-film iframe');
 if(talkFrame){if(!talkFrame.dataset.originalSrc)talkFrame.dataset.originalSrc=talkFrame.getAttribute('src')||'';
 if(hash==='#/film/lcdc'){if(!talkFrame.getAttribute('src'))talkFrame.setAttribute('src',talkFrame.dataset.originalSrc);}
 else talkFrame.removeAttribute('src');}
 const film=document.getElementById('lcdc-film');
 if(film.parentElement.id==='home')document.getElementById('home').after(film);
 film.hidden=true;
 if(hash==='#/film/lcdc'){
  const back=film.querySelector('.back-link');back.href=history.state?.returnToCareer?'#career':'#work';back.textContent=history.state?.returnToCareer?'← 이력 목록':'← WORKS';
  $('#home').hidden=true;$('#collection').hidden=true;$('#project-detail').hidden=true;film.hidden=false;setupMotion(film);document.title='두 개의 지도 — LEERE.WORKS';window.scrollTo({top:0,behavior:'instant'});return;
 }

 if(hash.startsWith('#/collection/')){
  const key=hash.slice(13);collection=collectionLabels[key]?key:'all';category='all';subcategory='all';year='all';$('#year').value='all';
  $('#home').hidden=true;$('#project-detail').hidden=true;$('#collection').hidden=false;activeProject=null;
  $('#collection-title').textContent=collectionLabels[collection];delete $('#collection-title').dataset.motionReady;$('#collection-title').classList.remove('is-revealed');document.title=collectionLabels[collection]+' — LEERE.WORKS';
  $('#collection .filter-bar').hidden=false;$('#collection .categories').hidden=collection!=='all';
  const availableYears=[...new Set(projects.filter(collectionIncludes).map(p=>p.year).filter(Boolean))].sort((a,b)=>b-a);$('#year').innerHTML='<option value="all">전체 연도</option>'+availableYears.map(y=>`<option value="${y}">${y}</option>`).join('');
  document.querySelectorAll('[data-category]').forEach(b=>{b.classList.toggle('active',b.dataset.category==='all');b.setAttribute('aria-pressed',String(b.dataset.category==='all'));});
  renderSubcategories();renderProjects();setupMotion($('#collection'));window.scrollTo({top:0,behavior:'instant'});return;
 }
 if(!hash.startsWith('#/project/')){showHome(['#work','#about','#career','#contact'].includes(hash)?hash.slice(1):null);return;}
 const p=projects.find(p=>p.id===hash.slice(10));
 if(!p){showHome('work');return;}
 activeProject=p;$('#collection').hidden=true;$('#home').hidden=true;$('#project-detail').hidden=false;document.title=`${p.title} — LEERE.WORKS`;
 $('#project-detail').innerHTML=`<a class="back-link" href="${history.state?.returnToCareer?'#career':'#/collection/'+collection}">${history.state?.returnToCareer?'← 이력 목록':collectionLabels[collection]}</a><div class="detail-heading"><div><p class="eyebrow">${projectCategory(p)}</p><h1>${escapeHTML(p.title)}</h1><p class="english">${escapeHTML(p.english)}</p></div><p class="detail-meta">${p.year??''}${p.year?' / ':''}${p.instagram_carousel?p.instagram_posts.length+' INSTAGRAM POSTS':p.medium==='video'?'MOVING IMAGE':`${p.images.length} PHOTOGRAPHS`}</p></div>${p.description?`<p class="detail-description${p.id==='hareumchae-2026'?' hareumchae-caption':''}">${escapeHTML(p.description)}</p>`:''}<div class="detail-gallery${p.poster?' has-main-poster':''}">${p.images.map((im,i)=>`<button class="detail-photo" data-photo="${i}" aria-label="${escapeHTML(p.title)} 사진 ${i+1} 확대"><img src="${escapeHTML(im.src)}" alt="${escapeHTML(p.title)} — ${i+1}" loading="${i?'lazy':'eager'}" decoding="async"></button>`).join('')}${(p.embeds||[]).filter(u=>u.startsWith('https://www.youtube.com/embed/')).map(u=>`<iframe class="video" src="${escapeHTML(u)}" title="${escapeHTML(p.title)} 영상" loading="lazy" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`).join('')}</div>${p.video_url?`<p><a class="source-link" href="${escapeHTML(p.video_url)}" target="_blank" rel="noopener noreferrer">영상 보기</a></p>`:''}${p.source?.includes("notion.site/")?`<a class="source-link" href="${escapeHTML(p.source)}" target="_blank" rel="noopener noreferrer">노션에서 원본 프로젝트 보기</a>`:""}`;
 {const gallery=$('#project-detail .detail-gallery');gallery.outerHTML=projectMedia(p)+workshopGallery(p)+usageGallery(p);mountProjectCarousels();fitInstagramEmbeds();}
 window.scrollTo({top:0,behavior:'instant'});
}
function displayImage(){const image=activeProject.images[imageIndex];$('#lightbox-image').src=image.src;$('#lightbox-image').alt=`${activeProject.title} — ${imageIndex+1}`;$('#lightbox-count').textContent=`${imageIndex+1} / ${activeProject.images.length}`;$('#previous-image').hidden=$('#next-image').hidden=activeProject.images.length<2;}
function openLightbox(index){lastFocus=document.activeElement;imageIndex=index;displayImage();$('#lightbox').showModal();document.body.style.overflow='hidden';}
function closeLightbox(){$('#lightbox').close();document.body.style.overflow='';lastFocus?.focus();}
function stepImage(step){imageIndex=(imageIndex+step+activeProject.images.length)%activeProject.images.length;displayImage();}
$('#close-lightbox').addEventListener('click',closeLightbox);$('#previous-image').addEventListener('click',()=>stepImage(-1));$('#next-image').addEventListener('click',()=>stepImage(1));
$('#lightbox').addEventListener('cancel',event=>{event.preventDefault();closeLightbox();});
$('#lightbox').addEventListener('click',event=>{if(event.target===$('#lightbox'))closeLightbox();});
$('#lightbox').addEventListener('keydown',event=>{if(event.key==='ArrowLeft'){event.preventDefault();stepImage(-1);}if(event.key==='ArrowRight'){event.preventDefault();stepImage(1);}});
let touchStart=null;$('#lightbox-image').addEventListener('touchstart',event=>{touchStart=event.changedTouches[0].screenX;},{passive:true});$('#lightbox-image').addEventListener('touchend',event=>{const delta=event.changedTouches[0].screenX-touchStart;if(touchStart!==null&&Math.abs(delta)>50)stepImage(delta<0?1:-1);touchStart=null;},{passive:true});
document.querySelectorAll('[data-category]').forEach(button=>button.addEventListener('click',()=>{category=button.dataset.category;subcategory='all';renderSubcategories();document.querySelectorAll('[data-category]').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});renderProjects();}));
$('#year').addEventListener('change',event=>{year=event.target.value;renderProjects();});
window.addEventListener('hashchange',renderRoute);
fetch('projects.json?v=20261127discoloop').then(r=>{if(!r.ok)throw new Error('Failed to load');return r.json();}).then(data=>{projects=data;projects.filter(p=>p.mix_after).forEach(p=>{const head=p.images.slice(0,p.mix_after),back=(p.fixed_back||[]).map(src=>p.images.find(im=>im.src===src)).filter(Boolean),tail=p.images.slice(p.mix_after).filter(im=>!back.includes(im));for(let i=tail.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[tail[i],tail[j]]=[tail[j],tail[i]];}p.images=[...head,...tail,...back];});projects.filter(p=>p.shuffle_by_shot).forEach(p=>{const pinned=p.images.slice(0,p.mix_after||3),groups=new Map();for(const im of p.images.slice(pinned.length)){const key=im.shot_group||'action';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(im);}const mixed=[];let last='';while([...groups.values()].some(a=>a.length)){let keys=[...groups.keys()].filter(k=>groups.get(k).length&&k!==last);if(!keys.length)keys=[...groups.keys()].filter(k=>groups.get(k).length);const key=keys[Math.floor(Math.random()*keys.length)];mixed.push(groups.get(key).pop());last=key;}p.images=[...pinned,...mixed];});addCreditPhotoGroups();buildMainRows();const years=[...new Set(projects.map(p=>p.year).filter(Boolean))].sort((a,b)=>b-a);$('#year').insertAdjacentHTML('beforeend',years.map(y=>`<option value="${y}">${y}</option>`).join(''));renderProjects();renderRoute();linkCareerEntries();compactCareerLabels();}).catch(()=>{$('#load-error').hidden=false;});
function creditDestination(item,year){
 const imported=projects.find(p=>p.credit_match&&String(p.year)===String(year)&&p.credit_match.some(key=>item.includes(key)));if(imported)return "#/project/"+imported.id;
 if(item.includes('LCDC'))return '#/film/lcdc';
 const rules=[[/친애적왕자대인|중국 드라마/,'친애적왕자대인'],[/브레이킹 프로젝트/,'브레이킹 프로젝트'],[/시드니/,'시드니 오페라하우스 · WAZAC'],[/No\.46/,'B-on Top No.46'],[/No\.102/,'World Breaking Classic · A-Friday Night No.102'],[/No\.101/,'World Breaking Classic · A-Friday Night No.101'],[/Youniverse/i,'YOUNIVERSE'],[/Grimmmjam/i,'Grimmmjam'],[/R16/,'R16 China · 베이징'],[/Freestyle Session.*중국/,'Freestyle Session · 중국대표 선발전'],[/Freestyle Session.*한국/,'Freestyle Session · 한국대표 선발전'],[/유열의 음악앨범/,'유열의 음악앨범'],[/재심/,'재심']];
 for(const [pattern,title] of rules){if(pattern.test(item)){const p=projects.find(p=>p.title===title&&(title!=='브레이킹 프로젝트'||String(p.year)===String(year)));if(p)return '#/project/'+p.id;}}
 if(item.includes('댄싱노원')&&String(year)==='2023'){const p=projects.find(p=>p.title==='댄싱노원 · 올장르 배틀'&&p.year===2023);if(p)return '#/project/'+p.id;}
 if(item.includes('B-on Top')&&String(year)==='2024')return '#/project/credit-bontop-2024';
 if(item.includes('와작')&&String(year)==='2024'){const p=projects.find(p=>p.title==='거리공연 · 와작');if(p)return '#/project/'+p.id;}
 if(item.includes('개인 프로필'))return '#/collection/portrait';
 if(item.includes('한국 영화')||item.includes('<부라더>'))return '#/project/credit-cinema';
 return null;
}
function linkCareerEntries(){document.querySelectorAll('#credits .career-compact-label').forEach(n=>n.remove());document.querySelectorAll('#credits .career-full-label').forEach(n=>n.replaceWith(document.createTextNode(n.textContent)));document.querySelectorAll('#credits .credit-group').forEach(group=>{const year=group.querySelector('h3').getAttribute('aria-label')||group.querySelector('h3').textContent;group.querySelectorAll('li').forEach(li=>{if(li.querySelector('a'))return;if(li.textContent.includes('아티스트 개인 프로필')){const a=document.createElement('a');a.href='#/project/credit-artists-2026';a.textContent='아티스트 개인 프로필/사진/영상 촬영';const names=document.createElement('div');names.className='career-work-titles';names.textContent='B-Boy Poker / Dancer Juhye-Ko / BIRDIE';li.replaceChildren(a,names);return;}if(li.textContent.includes('스페인 투어')){const text=li.textContent;li.textContent=text;const links=document.createElement('div');projects.filter(p=>p.id.startsWith('spain-')).forEach((p,i)=>{if(i)links.append(document.createTextNode(' · '));const a=document.createElement('a');a.href='#/project/'+p.id;a.textContent=({'spain-fira-tarrega-2026':'FiraTàrrega','spain-navarra-mun-2026':'La Noche en Blanco','spain-la-merce-2026':'La Mercè'})[p.id]||p.title.replace(' · 스페인 투어','');links.append(a)});li.append(links);return;}if(li.textContent.includes('개인 프로필')&&li.textContent.includes('그래피티')){const a=document.createElement('a');a.href='#/project/credit-portrait-2024';a.textContent=li.textContent;const names=document.createElement('div');names.className='career-work-titles';names.textContent=[...new Set(projects.filter(p=>!p.creditOnly&&String(p.year)===String(year)&&['portrait','culture'].includes(p.category)).map(p=>p.title))].join(' · ');li.replaceChildren(a,names);return;}
if(li.textContent==='한국 영화 현장 스틸 포토그래퍼'||li.textContent==='중국 드라마 현장 스틸 포토그래퍼'){const korean=li.textContent.startsWith('한국');const a=document.createElement('a');a.href=korean?'#/project/credit-cinema':'#/project/dear-prince-2017';a.textContent=li.textContent;const titles=document.createElement('div');titles.className='career-work-titles';titles.textContent=korean?'〈유열의 음악앨범〉 · 〈재심〉 · 〈부라더〉 · 〈V.I.P〉 · 〈디바〉 · 〈0.0MHz〉 · 〈출국〉 등':'〈친애적왕자대인〉 · 亲爱的王子大人 · Dear Prince, 2017';li.replaceChildren(a,titles);return;}const url=creditDestination(li.textContent,year);if(url){const a=document.createElement('a');a.href=url;a.textContent=li.textContent;li.replaceChildren(a);}})});}
function compactCareerLabels(){
 const rules=[['B-on Top (Breaking On Top) Monthly Breaking Battle','B-on Top · 브레이킹 배틀'],['World Breaking Classic & A-Friday Night','WBC · A-Friday Night'],['국가유산청 & 내셔널 지오그래픽 어패럴 주최 포토크루 촬영 및 단체 전시 참여','국가유산청 × 내셔널 지오그래픽 어패럴 포토크루 · 촬영 및 전시'],['서울문화재단 서울거리예술센터 창작지원 사업 선정 프로젝트','서울거리예술센터 창작지원 선정작'],['성수 LCDC 최용준·최지원 사진 2인전 아티스트 토크 촬영 및 편집','LCDC 최용준·최지원 2인전 · 아티스트 토크 촬영·편집']];
 document.querySelectorAll('#credits li').forEach(li=>{const walker=document.createTreeWalker(li,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);for(const node of nodes){let short=node.textContent;for(const [full,compact] of rules)short=short.split(full).join(compact);if(short===node.textContent)continue;const full=document.createElement('span'),compact=document.createElement('span');full.className='career-full-label';full.textContent=node.textContent;compact.className='career-compact-label';compact.textContent=short;node.replaceWith(full,compact);}});
}
fetch('credits.json?v=20261124e', {cache:'no-store'}).then(r=>r.json()).then(groups=>{
 $('#credits').innerHTML=groups.map(g=>`<section class="credit-group"><h3>${escapeHTML(g.year)}</h3><div class="credit-fields">${(g.fields||[{label:'촬영 이력',items:g.items}]).map(field=>`<div class="credit-field"><h4>${escapeHTML(field.label)}</h4><ul>${field.items.map((item,i)=>`<li class="career-line" style="--line-delay:${i*220}ms">${escapeHTML(item)}</li>`).join('')}</ul></div>`).join('')}</div></section>`).join('');
 setupMotion($('#credits'));linkCareerEntries();compactCareerLabels();
}).catch(()=>{});

const siteHeader=document.querySelector('.site-header');
let measuredHeaderHeight=0;
new ResizeObserver(()=>{const height=Math.ceil(siteHeader.getBoundingClientRect().height);if(height!==measuredHeaderHeight){measuredHeaderHeight=height;document.documentElement.style.setProperty('--site-header-height',height+'px');}}).observe(siteHeader);
const updateScrollHeader=()=>document.body.classList.toggle('is-scrolled',window.scrollY>20);
window.addEventListener('scroll',updateScrollHeader,{passive:true});updateScrollHeader();
const sectionObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;const id=entry.target.id;document.querySelectorAll('.site-header nav a').forEach(a=>{if(a.getAttribute('href')==='#'+id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}},{rootMargin:'-15% 0px -70% 0px'});
['work','about','career','contact'].forEach(id=>sectionObserver.observe(document.getElementById(id)));

const mobileInteraction=()=>window.matchMedia('(pointer:coarse), (max-width:700px)').matches;
const carouselMotion=()=>!mobileInteraction()&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const projectGalleryObservers=[];
function mountProjectCarousels(){
 mountInstagramPostCarousels();
 projectGalleryObservers.forEach(observer=>observer.disconnect());projectGalleryObservers.length=0;
 document.querySelectorAll('[data-gallery]').forEach(gallery=>{
  gallery.carouselAbort?.abort();gallery.carouselAbort=new AbortController();
  const on=(node,type,listener)=>node.addEventListener(type,listener,{signal:gallery.carouselAbort.signal});
  const track=gallery.querySelector('.project-track'),slides=Array.from(track.querySelectorAll('.project-slide'));
  if(gallery.dataset.videoGallery)slides.forEach(slide=>{const video=slide.querySelector('video');const fit=()=>{if(video.videoWidth&&video.videoHeight)slide.style.setProperty('--video-ratio',video.videoWidth+'/'+video.videoHeight);};on(video,'loadedmetadata',()=>{fit();paint();});fit();});
  if(gallery.dataset.videoGallery&&slides.length===1){gallery.classList.add('single-film');const video=slides[0].querySelector('video');const fit=()=>{if(video.videoWidth&&video.videoHeight)track.style.aspectRatio=video.videoWidth+'/'+video.videoHeight;};on(video,'loadedmetadata',fit);fit();}
  const previous=gallery.querySelector('.project-prev'),next=gallery.querySelector('.project-next'),count=gallery.querySelector('.project-photo-count');
  let position=Math.min(projects.find(p=>p.id===gallery.dataset.gallery)?.initial_photo??0,slides.length-1),target=position,frame=0,drag=null,suppressClick=false;
  let galleryVisible=false;
  function syncVideo(){if(!gallery.dataset.videoGallery)return;slides.forEach((slide,i)=>{const v=slide.querySelector('video');if(!v)return;const active=galleryVisible&&i===Math.round(position)&&Math.abs(position-Math.round(position))<.08&&!document.hidden&&!gallery.closest('[hidden]');v.muted=true;if(active){if(v.paused)v.play().catch(()=>{});}else v.pause();});}
  const videoVisibility=new IntersectionObserver(entries=>{galleryVisible=entries[0].isIntersecting;syncVideo()},{threshold:.2});if(gallery.dataset.videoGallery){videoVisibility.observe(gallery);projectGalleryObservers.push(videoVisibility);on(document,'visibilitychange',syncVideo);}
  const clamp=value=>Math.max(0,Math.min(slides.length-1,value));
  function paint(){
   const width=track.clientWidth;if(!width||!slides.length)return;
   if(gallery.dataset.videoGallery&&slides.length>1){const video=slides[Math.round(position)]?.querySelector('video');const ratio=video?.videoWidth&&video.videoHeight?video.videoWidth/video.videoHeight:16/9;const height=Math.ceil(width*(window.matchMedia('(max-width:640px)').matches?.62:.42)/ratio*1.16+40)+'px';if(track.style.height!==height)track.style.height=height;}
   const radius=width*.8,step=.48,depth=Math.min(60,width*.06);
   slides.forEach((slide,i)=>{let distance=i-position;if(position<.5&&i===slides.length-1&&slides.length>2)distance=-1-position;const angle=Math.max(-1.5,Math.min(1.5,distance*step));const x=radius*Math.sin(angle),z=slides.length===1?0:depth-radius*(1-Math.cos(angle));slide.style.transform=`translate(-50%,-50%) translate3d(${x}px,${Math.min(Math.abs(distance),3)*12}px,${z}px) rotateY(${angle*180/Math.PI}deg) scale(${1+.16*(1-Math.min(Math.abs(distance),1))})`;slide.style.zIndex=String(Math.round(z+1000));slide.style.visibility=Math.abs(distance)>1.5?'hidden':'visible';slide.style.opacity=String(1-Math.min(Math.abs(distance),1)*.28);slide.style.filter=`blur(${Math.min(Math.abs(distance),1)*.7}px)`;slide.tabIndex=Math.round(position)===i?0:-1;});
   syncVideo();count.textContent=`${String(Math.round(position)+1).padStart(2,'0')} / ${String(slides.length).padStart(2,'0')}`;previous.disabled=target===0;next.disabled=target===slides.length-1;
  }
  function animate(){frame=0;const difference=target-position;position=Math.abs(difference)<.001?target:position+difference*.16;paint();if(position!==target&&gallery.isConnected)frame=requestAnimationFrame(animate);}
  function move(index){target=clamp(index);cancelAnimationFrame(frame);if(!carouselMotion()){position=target;paint();}else frame=requestAnimationFrame(animate);}
  on(previous,'click',()=>move(target-1));on(next,'click',()=>move(target+1));
  on(track,'keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(target+(e.key==='ArrowRight'?1:-1));}});
  slides.forEach((slide,i)=>on(slide,'click',()=>{if(suppressClick)return;if(i!==Math.round(position)){move(i);return;}if(gallery.dataset.videoGallery){const v=slide.querySelector('video');v.muted=!v.muted;return;}activeProject=projects.find(p=>p.id===gallery.dataset.gallery);if(!activeProject&&gallery.dataset.gallery.endsWith("-usage")){const parent=projects.find(p=>p.id===gallery.dataset.gallery.slice(0,-6));if(parent)activeProject={...parent,images:parent.usage_images};}if(activeProject)openLightbox(i);}));
  on(track,'pointerdown',e=>{if(e.button!==0)return;cancelAnimationFrame(frame);drag={x:e.clientX,position,pointer:e.pointerId};suppressClick=false;track.classList.add('is-dragging');});
  on(track,'pointermove',e=>{if(!drag||e.pointerId!==drag.pointer)return;const delta=e.clientX-drag.x;if(Math.abs(delta)>5){suppressClick=true;if(!track.hasPointerCapture(e.pointerId))track.setPointerCapture(e.pointerId);}position=clamp(drag.position-delta/(track.clientWidth*.34));target=position;paint();});
  on(track,'pointerup',e=>{if(!drag||e.pointerId!==drag.pointer)return;const start=drag,delta=e.clientX-start.x;drag=null;track.classList.remove('is-dragging');let index=Math.round(position);if(Math.abs(delta)>35&&index===Math.round(start.position))index=Math.round(start.position)+(delta<0?1:-1);move(index);if(suppressClick)setTimeout(()=>{suppressClick=false;},0);});
  on(track,'pointercancel',()=>{drag=null;suppressClick=false;track.classList.remove('is-dragging');move(Math.round(position));});
  const observer=new ResizeObserver(paint);observer.observe(track);projectGalleryObservers.push(observer);paint();
 });
}

const motionTargets=new Set();
const motionObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('is-revealed');}else{entry.target.classList.remove('is-revealed');}}},{threshold:.08,rootMargin:'0px 0px -7% 0px'});
function setupMotion(root){
 if(window.matchMedia('(max-width:700px)').matches)return;
 for(const node of motionTargets){if(!node.isConnected){motionObserver.unobserve(node);motionTargets.delete(node);}}
 root.querySelectorAll('h2:not(#collection-title),.review-project-heading h4,.credit-group h3').forEach(heading=>{
  if(heading.dataset.motionReady)return;heading.dataset.motionReady='true';heading.classList.add('motion-text');heading.setAttribute('aria-label',(heading.innerText||heading.textContent).replace(/\s+/g,' ').trim());
  const walker=document.createTreeWalker(heading,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);let index=0;const letterInterval=heading.matches('.credit-group h3,.project-year-heading')?140:80;
  for(const node of nodes){const fragment=document.createDocumentFragment();for(const character of Array.from(node.textContent)){const span=document.createElement('span');span.className='typing-char';span.textContent=character;span.setAttribute('aria-hidden','true');span.style.setProperty('--char-delay',`${120+index++*letterInterval}ms`);fragment.append(span);}node.replaceWith(fragment);}
  motionTargets.add(heading);motionObserver.observe(heading);
 });
 root.querySelectorAll('.career-line:not(#credits .career-line)').forEach(line=>{if(line.dataset.motionReady)return;line.dataset.motionReady='true';line.classList.add('motion-line');motionTargets.add(line);motionObserver.observe(line);});
}
setupMotion(document);

// Move the fixed orbital field gently across the page as the reader scrolls.
(()=>{const orbit=document.querySelector('.site-orbits');if(!orbit)return;let queued=false;function update(){const y=window.scrollY;const x=Math.sin(y/850)*17;orbit.style.transform=`translateX(${x}vw) rotate(${Math.sin(y/1400)*7}deg)`;queued=false}window.addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(update)}},{passive:true});update()})();

// Pick a new landscape selection when returning to the main page as well.

// Reveal category lettering in place with a left-to-right clipping mask.
const categoryRevealObserver=new IntersectionObserver(entries=>{for(const entry of entries){const title=entry.target.querySelector('h3');if(window.matchMedia('(max-width:700px)').matches){if(entry.isIntersecting&&!entry.target.dataset.mobileRevealed){entry.target.dataset.mobileRevealed='true';if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)entry.target.animate([{transform:'translateX(18px)',opacity:0},{transform:'translateX(0)',opacity:1}],{duration:600,easing:'cubic-bezier(.22,.61,.36,1)'});categoryRevealObserver.unobserve(entry.target);}continue;}if(entry.isIntersecting){title.getAnimations().forEach(a=>a.cancel());title.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],{duration:1600,delay:150,easing:'cubic-bezier(.22,.61,.36,1)',fill:'both'});}else{title.getAnimations().forEach(a=>a.cancel());title.style.clipPath='none';}}},{threshold:.8});document.querySelectorAll('.directory-top').forEach(card=>categoryRevealObserver.observe(card));

const orderedCareerObserver=new IntersectionObserver(entries=>{
 const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top||a.boundingClientRect.left-b.boundingClientRect.left);
 visible.forEach((e,i)=>{e.target.style.setProperty('--line-delay',`${Math.min(i*35,140)}ms`);e.target.classList.add('is-revealed')});
 entries.filter(e=>!e.isIntersecting).forEach(e=>e.target.classList.remove('is-revealed'));
},{threshold:0,rootMargin:'0px 0px 160px 0px'});
function watchCareerLines(){if(window.matchMedia('(max-width:700px)').matches)return;document.querySelectorAll('#credits .career-line:not([data-ordered])').forEach(n=>{n.dataset.ordered='true';n.classList.add('motion-line');n.style.setProperty('--line-delay','0ms');orderedCareerObserver.observe(n)})}
const careerWatch=new MutationObserver(watchCareerLines);careerWatch.observe(document.getElementById('credits'),{childList:true,subtree:true});watchCareerLines();


function buildMainRows(){
 const get=id=>projects.find(p=>p.id===id);const photo=(id,index=0)=>get(id)?.images[index];
 const hareum=get('hareumchae-2026');const cleaning=hareum?.images.find(im=>im.source_name==='하름채_프로필-7.jpg');
 const picks={
 portrait:[{src:'assets/juhye-2026-headstand.jpg.webp'},{src:'assets/b4ee8d9fb333f6bd.png.webp'},{src:"assets/337e70c7bce3db2f.png.webp"}],
 battle:[{src:'assets/7c522a11a86519bc.jpg.webp'},{src:'assets/instagram-official/126a40f3b71c8542e078.jpg.webp'},{src:'assets/a319861e4ca9bba0.png.webp'}],
 cinema:[{src:get('21017802af978092ba28c7142c035559')?.poster||photo('21017802af978092ba28c7142c035559')?.src},photo('21017802af97806cb11ffc3d103dbd2f'),photo('dear-prince-2017',1)],
 performance:[photo('21017802af9780a4adced6711858bb7b',1),photo('spain-fira-tarrega-2026'),photo('ig-2026-suwon',1)],
 exhibition:get('heritage-photocrew-2026')?.images.slice(0,3),
 culture:[photo('17517802af9780bd9c17ddd30a2581b0',1),{src:'assets/graffiti-hwang-sunjin-cover.png.webp'}],
 other:[{src:'assets/sangju/094.jpg.webp'},photo('hareumchae-2026',0),cleaning]};
 const groups={battle:p=>p.category==='dance'&&p.subcategory==='battle',portrait:p=>p.category==='portrait',cinema:p=>p.category==='cinema'};
 document.querySelectorAll('.directory-card').forEach(card=>{const key=card.getAttribute('href').split('/').pop();const images=(picks[key]||projects.filter(groups[key]||(()=>false)).slice(0,3).map(p=>p.images[p.initial_photo||0])).filter(Boolean);const box=card.querySelector('.directory-image');if(images.length)box.innerHTML=images.map(im=>im.video?`<img data-video-preview="${im.video}" alt="황선진 그래피티 작업 영상 캡처">`:`<img src="${escapeHTML(im.src)}" alt="${key} 작업 미리보기" loading="lazy">`).join('');});
 document.querySelectorAll('[data-video-preview]').forEach(img=>{const video=document.createElement('video');video.muted=true;video.playsInline=true;video.preload='auto';video.addEventListener('loadedmetadata',()=>{video.currentTime=video.duration*.5;},{once:true});video.addEventListener('seeked',()=>{const canvas=document.createElement('canvas');canvas.width=960;canvas.height=Math.round(960*video.videoHeight/video.videoWidth);canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);img.src=canvas.toDataURL('image/jpeg',.9);video.removeAttribute('src');video.load();},{once:true});video.src=img.dataset.videoPreview;video.load();});
}

function addCreditPhotoGroups(){
 const groups=[{id:'credit-artists-2026',title:'아티스트 개인 프로필/사진/영상 촬영',year:2026,category:'portrait',filter:p=>['wonwoo-2026','juhye-ko-2026','graffiti-hwang-sunjin-2026'].includes(p.id),member_order:['wonwoo-2026','juhye-ko-2026','graffiti-hwang-sunjin-2026']},{id:'credit-bontop-2024',title:'B-on Top · 2024',year:2024,category:'dance',subcategory:'battle',filter:p=>p.year===2024&&p.title.startsWith('B-on Top')},{id:'credit-cinema',title:'한국 영화 현장 스틸 포토그래퍼',year:null,category:'cinema',filter:p=>p.category==='cinema'&&p.subcategory!=='drama'},{id:'credit-portrait-2024',title:'댄서 개인 프로필 사진·영상, 그래피티 사진 등',year:2024,category:'portrait',filter:p=>p.year===2024&&['portrait','culture'].includes(p.category)}];
 for(const g of groups){const members=projects.filter(p=>!p.creditOnly&&g.filter(p)).sort((a,b)=>g.member_order?g.member_order.indexOf(a.id)-g.member_order.indexOf(b.id):(b.year||0)-(a.year||0)||(a.display_order??100)-(b.display_order??100));projects.push({id:g.id,title:g.title,english:'',year:g.year,category:g.category,subcategory:g.subcategory,images:members.flatMap(p=>p.images),gallery_sections:members.map(p=>p.id),embeds:[],source:'',creditOnly:true});}
}

// Keep the film viewer focused on one playing clip at a time.
document.addEventListener('play',event=>{if(event.target.tagName==='VIDEO')document.querySelectorAll('.film-slides video').forEach(video=>{if(video!==event.target)video.pause()})},true);

// Unload the external player when the browser leaves this document as well.
window.addEventListener('pagehide',()=>{document.querySelectorAll('video').forEach(video=>video.pause());document.querySelectorAll('.instagram-project iframe').forEach(frame=>frame.removeAttribute('src'));document.querySelectorAll('#lcdc-film iframe').forEach(frame=>frame.removeAttribute('src'));});
window.addEventListener('pageshow',event=>{if(event.persisted)renderRoute();});
