const token = (new URLSearchParams(location.search).get('id') || '').trim().toLowerCase();
const demo = new URLSearchParams(location.search).get('demo') === '1' || (!SETTINGS.apiUrl && !token);
let CONFIG = {demo, valid:demo, name:demo?'Bạn+':'Quý khách', max:3, token:demo?'demo':token, rsvp:null};
let valid = demo;
let guestLoading = false;
let guestError = '';
const API_VERSION = 'wedding-v7-nha-gai';
class ApiError extends Error {}
function endpoint(action) {
  if (!SETTINGS.apiUrl || !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(SETTINGS.apiUrl)) throw new ApiError('Chưa thiết lập đúng URL Apps Script /exec.');
  const url = new URL(SETTINGS.apiUrl);
  url.searchParams.set('action', action);
  if (action === 'guest') url.searchParams.set('id', token);
  url.searchParams.set('_', Date.now());
  return url;
}
function checked(result) {
  if (!result || result.version !== API_VERSION) throw new ApiError('Sai API hoặc deployment cũ: cần triển khai Code.gs V3 nhà gái và cập nhật đúng URL /exec.');
  if (!result.ok) throw new ApiError(result.error || 'Máy chủ không trả kết quả hợp lệ.');
  return result;
}
async function fetchJson(url, options={}) {
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(), 14000);
  try {
    const response = await fetch(url, {redirect:'follow', credentials:'omit', cache:'no-store', signal:controller.signal, ...options});
    if (!response.ok) throw new Error('HTTP '+response.status);
    return checked(await response.json());
  } finally {clearTimeout(timer);}
}
function jsonpGuest() {
  return new Promise((resolve,reject)=>{
    const cb = 'weddingCb_'+Date.now()+'_'+Math.random().toString(36).slice(2);
    const script = document.createElement('script');
    const url = endpoint('guest'); url.searchParams.set('callback',cb);
    let timer;
    function clean(){clearTimeout(timer);script.remove();delete window[cb];}
    window[cb] = result=>{clean();try{resolve(checked(result));}catch(e){reject(e);}};
    script.onerror = ()=>{clean();reject(new Error('Không truy cập được Apps Script. Kiểm tra quyền Anyone và URL /exec.'));};
    script.referrerPolicy='no-referrer'; script.src=url.toString();
    timer=setTimeout(()=>{clean();reject(new Error('Apps Script không phản hồi. Kiểm tra quyền Anyone hoặc phiên bản triển khai.'));},12000);
    document.head.append(script);
  });
}
async function readGuest(){
  try{return await fetchJson(endpoint('guest'));}
  catch(e){if(e instanceof ApiError)throw e;return jsonpGuest();}
}
const delay = ms=>new Promise(resolve=>setTimeout(resolve,ms));
function matches(r,data){return !!r&&r.attendance===data.attendance&&Number(r.count)===data.count&&String(r.message||'')===data.message;}
function formPost(body){
  const iframe=document.createElement('iframe');iframe.name='rsvp_'+Date.now();iframe.hidden=true;
  const f=document.createElement('form');f.method='POST';f.action=SETTINGS.apiUrl;f.target=iframe.name;f.hidden=true;
  for(const [name,value] of body){const input=document.createElement('input');input.type='hidden';input.name=name;input.value=value;f.append(input);}
  document.body.append(iframe,f);f.submit();f.remove();setTimeout(()=>iframe.remove(),45000);
}
async function apiCall(action,data={}) {
  if(action==='guest') return readGuest();
  const body=new URLSearchParams({action:'rsvp',id:token,attendance:data.attendance,count:String(data.count),message:data.message});
  try{return await fetchJson(endpoint('rsvp'),{method:'POST',body});}
  catch(e){
    if(e instanceof ApiError)throw e;
    // A POST may have been written even if its redirected response was blocked by CORS.
    try{const result=await readGuest();if(matches(result.rsvp,data))return {ok:true};}catch(err){if(err instanceof ApiError)throw err;}
    // Send as a normal form if the browser blocked fetch. Confirm with a read before showing success.
    formPost(body);
    for(let i=0;i<5;i++){
      await delay(1200+i*400);
      try{const result=await readGuest();if(matches(result.rsvp,data))return {ok:true};}catch(err){if(err instanceof ApiError)throw err;}
    }
    throw new Error('Chưa xác nhận được dữ liệu đã lưu. Vui lòng thử lại.');
  }
}
const GIFT_ASSETS={"groom":{"qr":"assets/images/qr-chu-re.png","label":"Chú rể – Thành Đạt","filename":"QR-chu-re.png"},"bride":{"qr":"assets/images/qr-co-dau.webp","label":"Cô dâu – Tố Uyên","filename":"QR-co-dau.webp"}};
const MUSIC_SRC="assets/audio/nhac-nen.mp3";
const $=s=>document.querySelector(s);
// Chỉ bật bản đồ khi đã có địa chỉ tiệc nhà gái được xác nhận.
const mapLink=$('#mapLink');
if (SETTINGS.mapUrl && /^https:\/\//.test(SETTINGS.mapUrl)) {
  mapLink.href=SETTINGS.mapUrl; mapLink.removeAttribute('aria-disabled');
} else {
  mapLink.addEventListener('click', e=>{e.preventDefault();alert('Địa chỉ tiệc nhà gái chưa được cập nhật.');});
}

// Center the visible ink, not only the line box. Recalculate after fonts load/resize.
function centerInk(){
  const ctx=document.createElement('canvas').getContext('2d');
  if(!ctx)return;
  for(const el of [$('#guestText'),$('#rsvpOpen span')]){
    if(!el||!el.textContent.trim())continue;
    const st=getComputedStyle(el);
    ctx.font=`${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    const m=ctx.measureText(el.textContent.trim());
    // Avoid single-line correction if a name has wrapped.
    const line=parseFloat(st.lineHeight)||parseFloat(st.fontSize);
    const offset=el.getBoundingClientRect().height>line*1.5?0:
      (m.actualBoundingBoxAscent-m.actualBoundingBoxDescent-m.fontBoundingBoxAscent+m.fontBoundingBoxDescent)/2;
    el.style.setProperty('--optical-y',Number.isFinite(offset)?`${offset}px`:'0px');
  }
}
if(document.fonts){document.fonts.ready.then(centerInk);document.fonts.addEventListener('loadingdone',centerInk);}
window.addEventListener('resize',centerInk);

function displayGuest(){
  const name=valid?CONFIG.name:'Quý khách';
  $('#guestText').textContent=name;$('#guest').classList.toggle('long',name.length>25);$('#formGuest').textContent=name;requestAnimationFrame(centerInk);
  const notice=$('#notice');notice.hidden=valid&&!demo;notice.className=valid?'demo-note':'blocked';
  notice.textContent=demo?'Chế độ thử nghiệm — không ghi Google Sheets.':valid?'':guestLoading?'Đang kiểm tra thư mời…':guestError||'Vui lòng mở đường link thư mời riêng của bạn.';
  $('#rsvpOpen').disabled=guestLoading;$('#rsvpOpen').style.opacity=guestLoading?'.55':'';
}
displayGuest();
function reveal(){document.body.classList.remove('loading');$('#invite').inert=false;$('#invite').classList.add('ready');$('#intro').classList.add('hide');setTimeout(()=>{ $('#intro').remove(); startMusic(); },350)}


const music = $('#weddingMusic');
let introFinished = false, fadeFrame = 0, starting = false;
const TARGET_VOLUME = 0.55, FADE_MS = 3000;
music.loop=true;music.preload='auto';music.volume=0;
function fadeMusic(){
  cancelAnimationFrame(fadeFrame);music.volume=0;const t=performance.now();
  function frame(now){if(music.paused)return;const p=Math.min(1,(now-t)/FADE_MS);music.volume=TARGET_VOLUME*p;if(p<1)fadeFrame=requestAnimationFrame(frame);}
  fadeFrame=requestAnimationFrame(frame);
}
async function playMusic(){if(!introFinished||starting||!music.paused)return;starting=true;try{await music.play();fadeMusic();}catch(e){console.info('Nhạc sẽ phát khi trình duyệt cho phép.',e.name);}finally{starting=false;}}
function startMusic(){introFinished=true;playMusic();}
for(const event of ['click','touchend','keydown'])document.addEventListener(event,playMusic,{passive:true});
const t0=performance.now(); const art=$('.art');function start(){setTimeout(reveal,Math.max(0,1150-(performance.now()-t0)))}if(art.complete)start();else{art.addEventListener('load',start,{once:true});art.addEventListener('error',start,{once:true})}
let saved=CONFIG.rsvp||null;if(demo){try{saved=JSON.parse(localStorage.getItem('wedding-nha-gai-demo-rsvp')||'null')}catch(e){}}
const form=$('#rsvpForm');const count=$('#count');function populateCount(){count.replaceChildren();for(let i=1;i<=3;i++){const o=document.createElement('option');o.value=i;o.textContent=i+' người';count.append(o)}}populateCount();
function toggleCount(){$('#countWrap').hidden=form.attendance.value==='no';count.disabled=form.attendance.value==='no'}function fill(){if(saved){form.attendance.value=saved.attendance;count.value=String(Math.min(3,Math.max(1,Number(saved.count)||1)));$('#message').value=saved.message||''}toggleCount()}
form.addEventListener('change',toggleCount);$('#rsvpOpen').addEventListener('click',()=>{if(!valid){if(token){awaitGuestAndOpen();}else{alert('Vui lòng mở đường link thư mời riêng đã được gửi cho bạn.');}return;}fill();$('#status').textContent=demo?'Chế độ thử nghiệm — chưa gửi dữ liệu thật.':'';$('#status').className='status';$('#rsvpDialog').showModal()});$('#giftOpen').addEventListener('click',()=>$('#giftDialog').showModal());document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}));
form.addEventListener('submit',e=>{e.preventDefault();if(!valid)return;const data={token:CONFIG.token,attendance:form.attendance.value,count:form.attendance.value==='yes'?Number(count.value):0,message:$('#message').value.trim()};const btn=$('#send'),status=$('#status');btn.disabled=true;status.className='status';status.textContent='Đang gửi…';const ok=()=>{saved=data;btn.disabled=false;status.textContent=demo?'Đã lưu bản thử nghiệm trên thiết bị này.':'Cảm ơn bạn! Xác nhận đã được ghi nhận.';};const fail=err=>{btn.disabled=false;status.className='status error';status.textContent='Chưa gửi được xác nhận. '+(err&&err.message?err.message:'Vui lòng thử lại.')};if(demo){try{localStorage.setItem('wedding-nha-gai-demo-rsvp',JSON.stringify(data));ok()}catch(e){fail(e)}}else {apiCall('rsvp',data).then(ok).catch(fail)}});
function gift(who){const c=$('#giftContent');c.replaceChildren();document.querySelectorAll('[data-gift]').forEach(b=>b.classList.toggle('active',b.dataset.gift===who));const g=GIFT_ASSETS[who];if(!g||!g.qr){const box=document.createElement('div');box.className='qr-placeholder';box.innerHTML='<div><svg viewBox="0 0 40 40" fill="none" stroke="#a1235d" stroke-width="2"><path d="M3 3h12v12H3zM25 3h12v12H25zM3 25h12v12H3zM24 24h7v7h6v6H24zM7 7h4v4H7zM29 7h4v4h-4zM7 29h4v4H7z"/></svg>Chưa cung cấp mã QR ngân hàng</div>';c.append(box);return}const image=new Image();image.src=g.qr;image.alt='Mã QR mừng cưới '+g.label;image.className='qr-image';c.append(image);const info=document.createElement('p');info.className='account';info.textContent=g.label;c.append(info);const note=document.createElement('p');note.className='qr-note';note.textContent='Vui lòng kiểm tra đúng người nhận trong ứng dụng ngân hàng trước khi chuyển khoản.';c.append(note);const save=document.createElement('a');save.className='copy save-qr';save.href=g.qr;save.download=g.filename;save.textContent='Lưu ảnh QR';c.append(save);if(g.number){const b=document.createElement('button');b.className='copy';b.type='button';b.textContent='Sao chép số tài khoản';b.onclick=async()=>{try{await navigator.clipboard.writeText(g.number);b.textContent='Đã sao chép'}catch(e){b.textContent='Không thể sao chép tự động'}};c.append(b)}}document.querySelectorAll('[data-gift]').forEach(b=>b.onclick=()=>gift(b.dataset.gift));gift('bride');fill();
async function initGuest(){
  if(demo)return true;
  if(!token){guestError='Vui lòng mở đường link thư mời riêng của bạn.';displayGuest();return false;}
  if(!/^[a-f0-9]{64}$/.test(token)){guestError='Đường link khách mời không hợp lệ.';displayGuest();return false;}
  if(guestLoading)return false;
  guestLoading=true;displayGuest();
  try{const result=await apiCall('guest');if(Number(result.guest?.max)!==3)throw new ApiError('Backend chưa cập nhật giới hạn 3 người. Vui lòng lưu Code.gs mới và Deploy New version.');CONFIG={...CONFIG,...result.guest};valid=true;saved=result.rsvp||null;guestError='';populateCount();fill();return true;}
  catch(err){valid=false;guestError=err.message||'Không tải được thư mời. Vui lòng thử lại.';console.warn(err);return false;}
  finally{guestLoading=false;displayGuest();}
}
async function awaitGuestAndOpen(){if(await initGuest())$('#rsvpOpen').click();else alert(guestError||'Đang tải thư mời, vui lòng thử lại.');}
initGuest();
