/*
 * 川﨑組 公式サイト — main.js
 *
 * 役割
 *   ・URLの # 以降(例: #business)に応じて component/business.html を読み込み、<main> に差し込む
 *   ・メニュー、アコーディオン、施工実績の絞り込み・モーダル、フォーム確認、アニメーション
 *
 * ページの文章・見た目を変えたいとき
 *   → component/ の中の該当HTMLを編集する(このファイルは触らなくてよい)
 * ページを増やしたいとき
 *   → component/新ページ名.html を作り、メニュー(index.html)に <a href="#新ページ名"> を足す
 *
 * ※ fetch で読み込むため、index.html をダブルクリックで開く(file://)と動きません。
 *   ローカルサーバー経由で開いてください(例: このフォルダで python3 -m http.server → http://localhost:8000)
 */
(function(){
'use strict';

/* ---------- helpers ---------- */
function $(s,r){return (r||document).querySelector(s)}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function dl(rows,cls){return '<dl class="dl '+(cls||'')+'">'+rows.map(function(r){return '<dt>'+r[0]+'</dt><dd>'+r[1]+'</dd>'}).join('')+'</dl>'}

/* ---------- ページの読み込み ---------- */
var token=0;
function fetchPage(id){
  if(!/^[\w-]+$/.test(id))return Promise.reject(new Error('invalid page id'));
  return fetch('component/'+id+'.html',{cache:'no-cache'}).then(function(res){
    if(!res.ok)throw new Error('HTTP '+res.status);
    return res.text();
  });
}
function render(){
  var id=(location.hash||'#home').slice(1),t=++token;
  // 存在しないページ名のときは、元の動作どおりホームを表示する
  fetchPage(id).catch(function(){id='home';return fetchPage('home')}).then(function(html){
    if(t!==token)return; // 読み込み中に別のページへ移動した場合は破棄
    show(id,html);
  },function(){
    if(t!==token)return;
    $('#main').innerHTML='<div class="page"><section class="section"><div class="wrap"><p class="draft"><b>読み込みエラー</b>component フォルダのHTMLを読み込めませんでした。index.html を直接開かず、ローカルサーバー経由(例: python3 -m http.server)で開いてください。</p></div></section></div>';
  });
}
function show(r,html){
  stopCarousels();
  $('#main').innerHTML=html;
  setNav();setMenu(false);
  window.scrollTo({top:0,behavior:'instant'});
  if($('#wgrid'))filterWorks('all');
  initBizFilter();
  initCarousels();
  enhance(r);
}
// 表示中ページの <div class="page" data-nav="..."> を見て、メニューの現在地を強調する
function setNav(){
  var pg=$('#main .page'),k=(pg&&pg.dataset.nav)||'';
  document.querySelectorAll('#gnav [data-nav],#drawer [data-nav]').forEach(function(a){
    if(a.dataset.nav===k)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
}
function setMenu(open){
  var b=$('#burger'),d=$('#drawer');
  d.classList.toggle('open',open); document.body.classList.toggle('menu-open',open);
  if(open&&!reduce){var li=[].slice.call(d.querySelectorAll('li'));try{if(M&&M.animate&&M.stagger)M.animate(li,{opacity:[0,1],transform:['translateX(-14px)','translateX(0px)']},{duration:.4,delay:M.stagger(.05),ease:EASE});else li.forEach(function(x,i){wa(x,[{opacity:0,transform:'translateX(-14px)'},{opacity:1,transform:'none'}],400,i*50)})}catch(e){}}
  b.setAttribute('aria-expanded',open?'true':'false'); b.setAttribute('aria-label',open?'メニューを閉じる':'メニューを開く');
}

/* ---------- カルーセル ---------- */
var carouselTimers=[];
function stopCarousels(){carouselTimers.forEach(clearInterval);carouselTimers=[]}
function initCarousels(){
  document.querySelectorAll('[data-carousel]').forEach(function(root){
    var track=root.querySelector('.carousel-track'),slides=root.querySelectorAll('.carousel-slide'),dotsBox=root.querySelector('.carousel-dots');
    if(!track||slides.length<2)return;
    var i=0,n=slides.length,timer=null,sx=0,dur=5000;
    var isFade=root.dataset.mode==='fade',seekBar=root.querySelector('.carousel-seek-bar');
    if(seekBar)root.style.setProperty('--seek-dur',dur+'ms');
    var dots=[];
    if(dotsBox){
      dotsBox.innerHTML='';
      dots=[].map.call(slides,function(_,k){
        var b=document.createElement('button');
        b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-label',(k+1)+'枚目を表示');
        b.addEventListener('click',function(){go(k);restart()});
        dotsBox.appendChild(b);return b;
      });
    }
    var viewport=root.querySelector('.carousel-viewport');
    function resetSeek(running){
      if(!seekBar)return;
      seekBar.classList.remove('is-running');
      void seekBar.offsetWidth;
      if(running&&!reduce&&root.dataset.autoplay!=='false')seekBar.classList.add('is-running');
    }
    function go(next){
      i=(next+n)%n;
      if(isFade){
        slides.forEach(function(s,k){s.classList.toggle('is-active',k===i)});
      }else if(viewport){
        var max=Math.max(0,track.scrollWidth-viewport.clientWidth);
        track.style.transform='translateX(-'+Math.min(slides[i].offsetLeft,max)+'px)';
      }else{
        track.style.transform='translateX(-'+(i*100)+'%)';
      }
      dots.forEach(function(d,k){d.setAttribute('aria-selected',k===i?'true':'false')});
      resetSeek(!!timer);
    }
    function start(){
      if(reduce||root.dataset.autoplay==='false')return;
      timer=setInterval(function(){go(i+1)},dur);
      carouselTimers.push(timer);
      resetSeek(true);
    }
    function restart(){if(timer){clearInterval(timer);timer=null}start()}
    var prev=root.querySelector('.prev'),nextBtn=root.querySelector('.next');
    if(prev)prev.addEventListener('click',function(){go(i-1);restart()});
    if(nextBtn)nextBtn.addEventListener('click',function(){go(i+1);restart()});
    if(!isFade){
      root.addEventListener('mouseenter',function(){if(timer){clearInterval(timer);timer=null;resetSeek(false)}});
      root.addEventListener('mouseleave',function(){if(!timer)start()});
    }
    root.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});
    root.addEventListener('touchend',function(e){var dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>40){go(i+(dx<0?1:-1));restart()}},{passive:true});
    go(0);start();
  });
}

/* ---------- 事業マップ・施工事例絞り込み ---------- */
function initBizFilter(){
  document.querySelectorAll('[data-biz-filter]').forEach(function(root){
    var pins=root.querySelectorAll('.biz-pin[data-biz-cat]');
    var tabs=root.querySelectorAll('.biz-tab[data-biz-cat]');
    var intros=root.querySelectorAll('[data-biz-intro]');
    var cards=root.querySelectorAll('[data-biz-list] .biz-work-card');
    var countEl=root.querySelector('[data-biz-count]');
    function apply(cat){
      var n=0;
      cards.forEach(function(c){
        var show=cat==='all'||c.dataset.cat===cat;
        c.hidden=!show;
        if(show)n++;
      });
      pins.forEach(function(p){p.classList.toggle('is-active',p.dataset.bizCat===cat)});
      tabs.forEach(function(t){
        var active=t.dataset.bizCat===cat;
        t.classList.toggle('is-active',active);
        t.setAttribute('aria-selected',active?'true':'false');
      });
      intros.forEach(function(box){box.hidden=box.dataset.bizIntro!==cat});
      if(countEl)countEl.textContent=n+'件を表示';
    }
    pins.forEach(function(p){
      p.addEventListener('click',function(){
        var next=p.classList.contains('is-active')?'all':p.dataset.bizCat;
        apply(next);
      });
    });
    tabs.forEach(function(t){
      t.addEventListener('click',function(){apply(t.dataset.bizCat)});
    });
    apply('all');
  });
}

/* ---------- 施工実績の絞り込み ----------
   各カード(.wcard)の data-cat と、<select id="wf"> の option の値を一致させておく */
function filterWorks(f){
  var n=0;
  document.querySelectorAll('#wgrid .wcard').forEach(function(c){
    var show=f==='all'||c.dataset.cat===f;
    c.hidden=!show; if(show)n++;
  });
  var el=$('#wcount'); if(el)el.textContent=n+'件を表示';
}

/* ---------- modal ---------- */
var dlg=$('#modal');
function openModal(html,plain){$('#mbody').innerHTML=html;dlg.classList.toggle('m-plain',!!plain);dlg.showModal()}
$('#mclose').addEventListener('click',function(){dlg.close()});
dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close()});

/* ---------- motion ---------- */
var M=window.Motion||null, EASE=[0.2,0.7,0.2,1], CSSE='cubic-bezier(.2,.7,.2,1)';
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function wa(el,kf,ms,delay){return el.animate(kf,{duration:ms,delay:delay,easing:CSSE,fill:'backwards'})}
function play(el,delay){
  var done=function(){el.classList.remove('pre');el.style.opacity='';el.style.transform=''};
  if(reduce){done();return}
  var kf={opacity:[0,1],transform:['translateY(18px)','translateY(0px)']};
  try{
    var a=(M&&M.animate)?M.animate(el,kf,{duration:.6,delay:delay,ease:EASE}):wa(el,[{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],600,delay*1000);
    Promise.resolve(a.finished||a).then(done,done);
  }catch(e){done()}
}
function onView(el,fn,margin){
  if(M&&M.inView){M.inView(el,function(){fn()},{margin:margin||'0px 0px -8% 0px'});return}
  var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){io.disconnect();fn()}})},{rootMargin:margin||'0px 0px -8% 0px'});io.observe(el);
}
function count(b){
  var node=b.firstChild,n=+b.dataset.n,set=function(v){node.nodeValue=String(Math.round(v))};
  if(reduce||!node||node.nodeType!==3)return;
  onView(b,function(){
    set(0);
    if(M&&M.animate){try{M.animate(0,n,{duration:1.3,ease:'easeOut',onUpdate:set}).finished.then(function(){set(n)},function(){set(n)});return}catch(e){}}
    var t0=performance.now();(function f(t){var k=Math.min(1,(t-t0)/1300);set(n*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f);else set(n)})(t0);
  },'0px');
}
function enhance(r){
  var main=$('#main'),els=[].slice.call(main.querySelectorAll('.sec-title,.eyebrow,.lead,.card,.wcard,.stat,.step,.flow>div,.acc,.tl li,.bars li,.tbl-wrap,.filters,.wgrid'))
    .filter(function(el){return !el.closest('.hero,.pagehead')&&!el.closest('.pre')});
  var seen=new Map();
  els.forEach(function(el){
    var top=el.getBoundingClientRect().top; if(top<window.innerHeight)return;
    var idx=seen.get(el.parentNode)||0; seen.set(el.parentNode,idx+1);
    el.classList.add('pre'); onView(el,function(){play(el,Math.min(idx,5)*0.07)});
  });
  setTimeout(function(){[].forEach.call(document.querySelectorAll('.pre'),function(el){play(el,0)})},8000);
  main.querySelectorAll('.stat b[data-n]').forEach(count);
  if(r==='home'&&!reduce){
    var hw=[].slice.call(main.querySelectorAll('.hw'));
    try{
      if(M&&M.animate&&M.stagger)M.animate(hw,{opacity:[0,1],transform:['translateY(24px)','translateY(0px)'],filter:['blur(8px)','blur(0px)']},{duration:.9,delay:M.stagger(.14),ease:EASE});
      else hw.forEach(function(h,i){wa(h,[{opacity:0,transform:'translateY(24px)',filter:'blur(8px)'},{opacity:1,transform:'none',filter:'blur(0)'}],900,i*140)});
    }catch(e){}
  }
  if(window.__gauge)window.__gauge(0);
}
function buildGauge(){
  var g=document.createElement('div');g.id='gauge';g.setAttribute('aria-hidden','true');
  var t='',i;for(i=0;i<=12;i++)t+='<i class="t'+(i%4===0?' m':'')+'" style="top:'+(i/12*100)+'%"></i>';
  g.innerHTML='<span class="lb">DEPTH</span><span class="ln"></span>'+t+'<div class="mk" id="gmk"><b id="gv">0.0</b><span>m</span></div>';
  document.body.appendChild(g);
  var mk=g.querySelector('#gmk'),gv=g.querySelector('#gv');
  window.__gauge=function(p){p=Math.max(0,Math.min(1,p||0));mk.style.top=(p*100)+'%';gv.textContent=(p*12).toFixed(1)};
  var fb=function(){var h=document.documentElement.scrollHeight-window.innerHeight;window.__gauge(h>0?window.scrollY/h:0)};
  if(M&&M.scroll&&!reduce)M.scroll(function(p){window.__gauge(p)});else window.addEventListener('scroll',fb,{passive:true});
}

/* ---------- events ---------- */
document.addEventListener('click',function(e){
  // アコーディオン
  var t=e.target.closest('.acc-btn');
  if(t){var a=t.closest('.acc'),o=!a.classList.contains('open');a.classList.toggle('open',o);t.setAttribute('aria-expanded',o?'true':'false');return}
  // 施工実績カード → モーダル(カードのHTMLの内容をそのまま表示する)
  var w=e.target.closest('.wcard');
  if(w){
    var art=w.querySelector('.ph svg,.ph img'),pic=art?art.outerHTML:'';
    if(art)art.querySelectorAll('[id]').forEach(function(n){pic=pic.split(n.id).join(n.id+'-m')}); // カード側のSVGとidが重ならないようにする
    openModal('<div class="m-scene">'+pic+'</div><div class="m-body"><span class="tag">'+esc(w.querySelector('.tag').textContent)+'</span><h2 id="mt">'+esc(w.querySelector('h3').textContent)+'</h2><p>'+esc(w.querySelector('.wb p').textContent)+'</p>'+dl([['所在地','（記入）'],['発注者','（記入）'],['工期','（記入）'],['施工内容','（工法・規模・使用船舶など）']])+'<p class="draft"><b>仮原稿</b>写真と詳細は実際の現場情報に差し替えてください。</p><div class="btns"><a class="btn btn-accent" href="#recruit" onclick="document.getElementById(\'modal\').close()">採用情報を見る</a></div></div>');
    return}
  var l=e.target.closest('a[href^="#"]');
  if(l&&dlg.open)dlg.close();
  if(l&&l.closest('#drawer'))setMenu(false);
});
document.addEventListener('change',function(e){
  if(e.target.id==='wf')filterWorks(e.target.value);
});
document.addEventListener('submit',function(e){
  var f=e.target.closest('form[data-form]'); if(!f)return; e.preventDefault();
  var ok=true,set=function(n,m){var el=f.querySelector('[data-err="'+n+'"]');if(el)el.textContent=m;if(m)ok=false};
  set('name',f.elements.name.value.trim()?'':'お名前を入力してください。');
  set('mail',/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.mail.value.trim())?'':'メールアドレスを正しい形式で入力してください。');
  set('agree',f.agree.checked?'':'同意にチェックを入れてください。');
  if(!ok){var bad=f.querySelector('.err:not(:empty)');if(bad){var i=bad.parentElement.querySelector('input');if(i)i.focus()}return}
  var rows=[['お名前',esc(f.elements.name.value.trim())],['メール',esc(f.mail.value.trim())]];
  if(f.kind!==undefined||f.dataset.form==='entry'){rows.push(['職種',esc(f.querySelector('[name=job]:checked').value)],['区分',esc(f.querySelector('[name=type]:checked').value)],['勤務地',esc(f.place.value)])}
  else rows.push(['種類',esc(f.topic.value)]);
  openModal('<div class="m-body"><span class="tag">確認</span><h2 id="mt">入力内容を確認しました</h2><p class="draft"><b>DEMO</b>このページはデモのため、内容は送信されていません。</p>'+dl(rows)+'<div class="btns"><button class="btn btn-accent" type="button" onclick="document.getElementById(\'modal\').close()">閉じる</button></div></div>',true);
});
$('#burger').addEventListener('click',function(){setMenu($('#burger').getAttribute('aria-expanded')!=='true')});
document.addEventListener('keydown',function(e){if(e.key==='Escape')setMenu(false)});
window.addEventListener('hashchange',render);

buildGauge(); render();
})();
