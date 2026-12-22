const $=s=>document.querySelector(s), zh=document.documentElement.lang==='zh-Hans', t=(en,cn)=>zh?cn:en;
const palette=[
 ['Oat','燕麦白','#fffdf2','#e5e2d5','#c4bfb1','#817b70','#191916','#e8dac6'],
 ['Ink','墨黑','#535354','#333335','#1e1f21','#111113','#eee','#bfcfed'],
 ['Citrus','柚子黄','#fff993','#eddf37','#c4a90f','#776107','#222','#f7b396']
];
function finish(node,i){
 ['high','base','low','deep','print','bg'].forEach((prop,j)=>node.style.setProperty('--'+prop,palette[i][j+2]));
}
const products=[
  // model, name, price, category, short product notes, default finish
  ['S–01','Pocket Stereo',399,1,'Two 40 mm drivers · 18 h battery · IPX5','双 40 毫米单元 · 18 小时续航 · IPX5',0],
  ['S–02','Solo Mini',189,1,'One 45 mm driver · 12 h battery · 240 g','45 毫米单元 · 12 小时续航 · 240 克',2],
  ['H–01','Cloud Phones',549,2,'Over-ear · Active noise cancellation · 36 h battery','头戴式 · 主动降噪 · 36 小时续航',1],
  ['T–01','Groove Deck',899,3,'Belt drive · 33⅓ and 45 RPM · Built-in preamp','皮带驱动 · 双转速 · 内置前级放大器',0],
  ['M–01','Studio One',659,1,'Active monitor · 50 W · Sold individually','有源监听音箱 · 50 瓦 · 单只装',1],
  ['B–01','Cinema Bar',749,3,'Four drivers · HDMI ARC · Optical input','四单元 · HDMI ARC · 光纤输入',2]
];
const money=n=>'RM '+n.toLocaleString('en-US');
const nameOf=i=>palette[i][+zh];
const asset=file=>(zh?'../':'')+file+'.webp';
const picture=(id,color)=>asset('p'+id+color);
const stage=$('.stage'),hero=$('.hero'),details=$('.details'),art=$('.art'),dialog=$('dialog'),bag=$('#bag');
const story=$('.story'),canvas=$('.art canvas'),poster=$('.poster'),meter=$('.meter'),scrollLink=$('.base a');
const orbit=$('.orbit');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=n=>Math.min(1,Math.max(0,n));
function ease(x,start,end){
  const v=clamp((x-start)/(end-start));
  return v*v*(3-2*v);
}
function animate(node,frames){
  if(!reduced.matches)node.animate(frames,{duration:530,easing:'cubic-bezier(.2,.7,.2,1)'});
}
let active=0,frame,studio,selected=null,modelId=-1;
function init(){
  try{studio=createStudio(canvas)}catch(error){console.warn(error);studio=null}
  modelId=-1;
  art.classList.toggle('live',!!studio);
  schedule();
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();studio=null;art.classList.remove('live');
  if(selected){
    art.append(canvas);
    $('.hint')?.remove();
  }
  schedule();
});
canvas.addEventListener('webglcontextrestored',init);
function prepare(id){
  if(modelId!==id){studio.build(id);modelId=id}
  const width=Math.min(1440,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio)));
  if(canvas.width!==width){
    canvas.width=width;canvas.height=Math.round(width*7/8);
  }
}
function schedule(){
  if(!frame)frame=requestAnimationFrame(render);
}
function render(){
  frame=0;
  if(selected){
    drawDetail(selected);
    return;
  }
  const bounds=story.getBoundingClientRect();
  if(bounds.bottom<=0)return;
  const raw=clamp(-bounds.top/(story.offsetHeight-stage.offsetHeight));
  const progress=reduced.matches?Math.round(raw):raw;
  const turn=ease(progress,.015,.46);
  const opening=ease(progress,.48,.96);
  const shift=ease(progress,.35,.71);
  const out=ease(progress,.04,.19),enter=ease(progress,.73,.91);
  const travel=(18*ease(progress,.09,.25)+17*ease(progress,.48,.73))/35;
  stage.style.setProperty('--travel',travel);
  orbit.style.opacity=studio ? .52*ease(progress,.16,.28)*(1-ease(progress,.43,.55)) : 0;
  orbit.style.translate=(.5-turn)*9+'vw 0';
  stage.style.setProperty('--p',shift);
  hero.style.opacity=1-out;details.style.opacity=enter;
  hero.inert=out===1;details.inert=enter===0;
  hero.style.translate=-out*8+'% 0';
  details.style.translate=(1-enter)*8+'% 0';
  const back=progress>.73;
  scrollLink.href=back?'#collection':'#inside';
  scrollLink.textContent=back?t('↓  Shop all','↓  全系列'):t('↓  Scroll to unpack','↓  滚动拆解');
  const seams=[ease(progress,.76,.96),ease(progress,.67,.85),ease(progress,.57,.76),ease(progress,.48,.66)];
  meter.style.opacity=studio?ease(progress,.19,.22)*(1-ease(progress,.965,1)):0;
  meter.classList.toggle('opening',progress>=.48);
  meter.firstElementChild.textContent=progress<.48
    ? t('Rotation ','旋转 ')+Math.round(turn*360)+'°'
    : t('Disassembly ','拆解 ')+Math.round(opening*100)+'%';
  meter.lastElementChild.style.transform='scaleX('+(progress<.48?turn:opening)+')';
  if(!studio){
    poster.src=progress>.6?asset('open'+active):picture(0,active);
    return;
  }
  prepare(0);
  // Complete the full revolution before separating grille, baffle, drivers and coils.
  const tilt=ease(progress,.46,.72);
  const yaw=.34+turn*2*Math.PI+.04*tilt;
  const pitch=.26+.82*tilt;
  const roll=.16-.16*Math.sin(turn*Math.PI)-.01*tilt;
  const gaps=seams.map((v,i)=>v*[170,169,146,123][i]);
  studio.draw(active,yaw,pitch,roll,gaps,1-.14*tilt-.29*(gaps.reduce((a,b)=>a+b,0)/608));
}
addEventListener('resize',schedule);addEventListener('scroll',schedule,{passive:true});reduced.onchange=schedule;
function swatches(container,color,change){
  container.classList.add('colors');
  const label=document.createElement('span');
  palette.forEach((_,i)=>{
    const button=document.createElement('button');finish(button,i);
    button.setAttribute('aria-label',nameOf(i));
    button.onclick=()=>{set(i);change(i)};
    container.append(button);
  });
  container.append(label);
  function set(value){
    [...container.querySelectorAll('button')].forEach((el,j)=>el.setAttribute('aria-pressed',value===j));
    label.textContent=nameOf(value);
  }
  set(color);
}
swatches($('.hero .colors'),0,i=>{
  active=i;schedule();
  animate(art,[{scale:'.94'},{scale:'1'}]);
});
$('.buy').textContent=t('Add to bag','加入购物袋')+'　—　'+money(products[0][2])+'　↗';
$('.buy').onclick=()=>add(0,active);

// The first three slots remain compatible with the original speaker-only bag.
const cart=Array(products.length*palette.length).fill(0);
try{
  const saved=JSON.parse(localStorage.getItem('riff-bag'));
  cart.forEach((_,i)=>{if(Number.isSafeInteger(saved?.[i])&&saved[i]>=0&&saved[i]<=99)cart[i]=saved[i]});
}catch{}
function save(){
  const count=cart.reduce((a,b)=>a+b,0);
  $('.reopen').textContent=bag.textContent=t('Bag','购物袋')+' ('+count+')';
  try{localStorage.setItem('riff-bag',JSON.stringify(cart))}catch{}
}
const content=$('.contents');
function openDrawer(title){
  $('.bar strong').textContent=title;
  content.replaceChildren();
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function restore(){
  if(!selected)return;
  selected=null;
  dialog.classList.remove('experience');
  $('.bar strong').removeAttribute('aria-label');
  art.append(canvas);
  schedule();
}
function showBag(mode='bag'){
  restore();
  openDrawer(mode==='review'?t('Review order','确认订单'):t('Your bag','购物袋'));
  let total=0;
  cart.forEach((n,i)=>{
    if(!n)return;
    const id=Math.floor(i/3),color=i%3,[code,name,price]=products[id];
    total+=n*price;
    const row=document.createElement('div');row.className='row';
    row.innerHTML='<img class="linepic" alt="" src="'+picture(id,color)+'"><div><strong>'+name+'</strong><br>'+code+' · '+nameOf(color)+(mode==='review'?' × '+n:'<div class="qty"><button aria-label="'+t('Decrease','减少')+'">−</button>'+n+'<button aria-label="'+t('Increase','增加')+'">+</button></div>')+'</div><strong>'+money(n*price)+'</strong>';
    content.append(row);
    row.querySelectorAll('button').forEach((b,j)=>{
      b.disabled=j===1&&n>=99;
      b.onclick=()=>{
        const y=dialog.scrollTop;
        cart[i]+=j?1:-1;save();showBag();dialog.scrollTop=y;
      };
    });
  });
  if(total)content.insertAdjacentHTML('beforeend','<div class="row total">'+t('Total','合计')+'<strong>'+money(total)+'</strong></div><p>'+t('Demo checkout · No payment or delivery.','模拟结账 · 无需付款，不会发货。')+'</p>');
  else content.innerHTML='<p>'+ (mode==='done'?t('Demo complete. No payment was taken or order sent.','模拟购买完成。没有扣款或发送订单。'):t('Your bag is empty.','购物袋是空的。'))+'</p>';
  const action=document.createElement('button');action.className='action';content.append(action);
  action.textContent=!total?t('Keep shopping','继续购物'):mode==='review'?t('Confirm demo order','确认模拟订单'):t('Demo checkout →','模拟结账 →');
  action.onclick=()=>{
    if(!total)dialog.close();
    else if(mode==='review'){cart.fill(0);save();showBag('done')}
    else showBag('review');
  };
  if(mode==='review'){
    const edit=document.createElement('button');edit.textContent=t('← Edit bag','← 修改购物袋');edit.onclick=()=>showBag();content.append(edit);
  }
}
function add(id,color){
  const i=id*3+color;
  cart[i]=Math.min(99,cart[i]+1);save();showBag();
}
$('.reopen').onclick=bag.onclick=()=>showBag();
$('.close').onclick=()=>dialog.close();
dialog.onclose=restore;
save();
function drawDetail(item){
  const range=dialog.scrollHeight-dialog.clientHeight;
  // Changing device orientation or preview size should keep the current chapter.
  if(item.range && range!==item.range)dialog.scrollTop=item.progress*range;
  item.range=range;
  const raw=range>0?clamp(dialog.scrollTop/range):0;
  item.progress=raw;
  const step=Math.round(raw*3);
  const p=reduced.matches?step/3:raw;
  if(step!==item.step){
    item.step=step;
    item.buttons.forEach((button,i)=>button.setAttribute('aria-pressed',i===step));
    item.caption.textContent=scenes[item.id][3][step][+zh];
    item.next.textContent=step===3?t('↑ Start over','↑ 重新体验'):t('↓ Scroll to explore','↓ 滚动探索');
    animate(item.caption,[{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}]);
  }
  item.fill.style.transform='scaleX('+p+')';
  if(p!==item.lastPose)updateScore(item,p);
  item.lastPose=p;
  if(!studio || canvas.parentElement===art)return;
  prepare(item.id);
  const [yaw,pitch,roll,joints,scale]=pose(item.id,p);
  studio.draw(item.color,yaw+item.angle,pitch,roll,joints,scale*framing(item.id,p,item.angle));
}
dialog.addEventListener('scroll',()=>{if(selected)schedule()},{passive:true});
new ResizeObserver(()=>{if(selected)schedule()}).observe(dialog);
function inspect(id){
  const [code,name,price,,,,color]=products[id];
  const [bg,en,cn,steps]=scenes[id];
  dialog.classList.add('experience');
  dialog.style.setProperty('--theme',bg);
  openDrawer(name);
  $('.bar strong').innerHTML='<span class="brand"><i></i>Riff<sup>®</sup></span>';
  $('.bar strong').setAttribute('aria-label','Riff · '+name);
  content.innerHTML=`
    <div class="scene">
      <div class="intro">
        <small><b></b> ${code}　/　${zh?cn:en}</small>
        <h2>${name.split(' ').join(' <br>')}<span>.</span></h2>
        <p>${products[id][zh?5:4]}</p>
      </div>
      <div class="view">
        <svg viewBox="-400 -350 800 700" aria-hidden="true"><g>${score(id)}</g></svg>
        <img alt="${name}">
      </div>
      <div class="purchase">
        <div class="options"></div>
        <button class="action">${t('Add to bag','加入购物袋')}　—　${money(price)}　↗</button>
      </div>
      <div class="chapters">
        <div class="moment"><strong></strong><button class="next"></button></div>
        <div class="track"><div></div></div>
        <div class="stops"></div>
      </div>
    </div>`;
  const view=$('.view'), image=view.querySelector('img');
  const item=selected={id,color,angle:0,step:-1,graphic:view.querySelector('g'),
    caption:$('.moment strong'),fill:$('.track div'),next:$('.next'),buttons:[]};
  const go=i=>dialog.scrollTo({top:(dialog.scrollHeight-dialog.clientHeight)*i/3,
    behavior:reduced.matches?'instant':'smooth'});
  steps.forEach((step,i)=>{
    const button=document.createElement('button');
    button.textContent='0'+(i+1);
    button.title=step[+zh];
    button.setAttribute('aria-label',button.textContent+' · '+button.title);
    button.onclick=()=>go(i);
    $('.stops').append(button);
    item.buttons.push(button);
  });
  item.next.onclick=()=>{
    if(item.step===3)item.angle=0;
    go((item.step+1)%4);
    schedule();
  };
  function update(value){
    item.color=value;
    image.src=picture(id,value);
    schedule();
  }
  if(studio){
    view.append(canvas);
    const hint=document.createElement('div');hint.className='hint';
    hint.textContent=t('↔ Drag to rotate','↔ 拖动旋转');
    view.append(hint);
    view.tabIndex=0;
    view.setAttribute('aria-label',t('Use left and right arrow keys to rotate','按左右方向键旋转'));
    let start=null;
    view.onpointerdown=e=>{
      if(!e.isPrimary)return;
      view.setPointerCapture(e.pointerId);start=e.clientX;
    };
    view.onpointermove=e=>{
      if(start===null||!e.isPrimary)return;
      item.angle-=(e.clientX-start)*.019;start=e.clientX;schedule();
    };
    view.onlostpointercapture=()=>{start=null};
    view.onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();item.angle+=e.key==='ArrowLeft'?.25:-.25;schedule();
      }
    };
  }
  update(color);
  swatches($('.options'),color,update);
  $('.action').onclick=()=>add(id,item.color);
  dialog.scrollTop=0;
}
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
  if(e.isIntersecting){
    animate(e.target,[{opacity:0,transform:'translateY(48px)'},{opacity:1,transform:'none'}]);
    observer.unobserve(e.target);
  }
}));
const filters=[t('All','全部'),t('Speakers','音箱'),t('Headphones','耳机'),t('Home audio','家庭音响')];
filters.forEach((label,i)=>{
  const button=document.createElement('button');
  button.textContent=label;
  button.setAttribute('aria-pressed',i===0);
  button.onclick=()=>{
    document.querySelectorAll('.filters button').forEach(el=>el.setAttribute('aria-pressed',el===button));
    document.querySelectorAll('.card').forEach((card,j)=>{
      card.hidden=i!==0&&products[j][3]!==i;
      if(!card.hidden)observer.observe(card);
    });
  };
  $('.filters').append(button);
});
products.forEach(([code,name,price,category,,,color],i)=>{
  const card=document.createElement('article');card.className='card';
  card.style.setProperty('--bg',['#e6ddce','#c7d8ee','#ffc59e','#f6c5ca','#d3dfbe','#dbd4ed'][i]);
  card.innerHTML='<button class="inspect"><small>'+code+' · '+filters[category]+'</small><img loading="lazy" src="'+picture(i,color)+'" alt=""><strong>'+name+' ↗</strong></button><div class="row"><span>'+money(price)+' · '+nameOf(color)+'</span><button aria-label="'+t('Add ','加入购物袋 ')+name+'">+</button></div>';
  card.querySelector('.inspect').onclick=()=>inspect(i);
  card.querySelector('.row button').onclick=()=>add(i,color);
  $('.products').append(card);
});
$('.facts').innerHTML=[['18 h','Battery life','续航时间'],['480 g','Weight','重量'],['IPX5','Water resistance','防水等级']].map(a=>'<div class="fact"><strong>'+a[0]+'</strong>'+a[zh?2:1]+'</div>').join('');
document.querySelectorAll('.card,.fact,section h2').forEach(el=>observer.observe(el));
init();
// A short original synthesizer loop, created only on a user gesture.
const listen=$('#listen');
let ctx,bus,loop,next,step;
function stop(){
 clearInterval(loop);loop=null;
 if(bus){bus.gain.setTargetAtTime(0,ctx.currentTime,.02);const last=bus;setTimeout(()=>last.disconnect(),300)}
 listen.classList.remove('playing');listen.lastChild.textContent=t(' Play sound',' 试听');
}
listen.onclick=async()=>{
 if(loop)return stop();
 try{
 ctx??=new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();
 bus=ctx.createGain();bus.gain.value=.16;bus.connect(ctx.destination);
 next=ctx.currentTime+.04;step=0;
 function play(){
  while(next<ctx.currentTime+.3){
   const note=[261,392,523,392,330,494,659,494,220,330,440,523,196,294,392,494][step%16];
   const osc=ctx.createOscillator(),gain=ctx.createGain();
   osc.type='triangle';osc.frequency.value=note*(step%4===0?.5:1);
   gain.gain.setValueAtTime(0,next);gain.gain.linearRampToValueAtTime(.65,next+.01);gain.gain.exponentialRampToValueAtTime(.001,next+.6);
   osc.connect(gain).connect(bus);osc.start(next);osc.stop(next+.62);
   step++;next+=.2;
  }
 }
 play();loop=setInterval(play,100);listen.classList.add('playing');listen.lastChild.textContent=t(' Stop sound',' 停止试听');
 }catch{listen.textContent=t('Audio unavailable','无法播放')}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
addEventListener('pagehide',stop);
