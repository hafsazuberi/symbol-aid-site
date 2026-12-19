(function(){
var mf=document.getElementById('mf'),msg=document.getElementById('msg'),page=document.body.getAttribute('data-page');
function say(t,bad){msg.textContent=t;msg.className='msg'+(bad?' err':'')}
var FR='<span class="frac"><b>\u25a1</b><i></i><b>\u25a1</b></span>';
function build(el,groups){
  groups.forEach(function(sec){
    var g=document.createElement('div');g.className='grp';
    var h=document.createElement('h3');h.textContent=sec[0];
    var k=document.createElement('div');k.className='keys';
    sec[1].forEach(function(x){
      var b=document.createElement('button');b.type='button';
      if(x[0]==='@fr')b.innerHTML=FR;else b.textContent=x[0];
      if(x[0].length>3&&x[0]!=='@fr')b.className='txt';
      b.setAttribute('aria-label',x[2]);b.title=x[2];
      b.addEventListener('mousedown',function(e){e.preventDefault()});
      b.onclick=function(){
        mf.focus();
        if(x[3]==='moveToNextPlaceholder'){
          if(!nextBox(false))say('That is the last box.',true);else say('');
        }else if(x[3]){
          var ok=false;try{ok=mf.executeCommand(x[3])}catch(e){}
          if(!ok)say(/row|column/i.test(x[2])?'Place the cursor inside a matrix first.':'That key could not do anything here.',true);else say('');
        }else{mf.insert(x[1],{focus:true,format:'latex',selectionMode:'placeholder'});say('')}
      };
      k.appendChild(b);
    });
    g.appendChild(h);g.appendChild(k);el.appendChild(g);
  });
}
var kt=document.getElementById('kb-topic');
if(kt&&window.TOPICS[page])build(kt,window.TOPICS[page]);
build(document.getElementById('kb-fund'),window.FUND);

mf.addEventListener('keydown',function(e){
  if(e.key==='\\'){e.preventDefault();return}
  if(e.key==='Tab'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){if(nextBox(e.shiftKey))e.preventDefault()}
},true);

function clean(l){return l.replace(/\\placeholder(\[[^\]]*\])?\{[^}]*\}/g,'\\square').replace(/\\differentialD/g,'\\mathrm{d}').replace(/\\exponentialE/g,'\\mathrm{e}').replace(/\\imaginaryI/g,'\\mathrm{i}').replace(/\\mleft/g,'\\left').replace(/\\mright/g,'\\right')}
var BAD='One part of this expression could not be converted. Please rebuild it using the keys.';
function sel(){try{return JSON.stringify(mf.selection)+'|'+mf.position}catch(e){return ''}}
function tryCmd(c){var a=sel();try{mf.executeCommand(c)}catch(e){return false}return sel()!==a}
function nextBox(back){
  if(tryCmd(back?'moveToPreviousPlaceholder':'moveToNextPlaceholder'))return true;
  return tryCmd(back?'moveToPreviousChar':'moveToNextChar');
}
function latex(){return clean(mf.getValue('latex')||'')}
function mj(){return window.MathJax&&window.MathJax.tex2svg}
var mjP=null;
function loadMJ(){
  if(mj())return Promise.resolve();
  if(!mjP){mjP=new Promise(function(res,rej){
    var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-svg.js';s.async=true;
    s.onload=function(){(window.MathJax.startup&&window.MathJax.startup.promise?window.MathJax.startup.promise:Promise.resolve()).then(res,rej)};
    s.onerror=function(){mjP=null;rej(new Error('Could not load the copy tool. Please check your connection.'))};
    document.head.appendChild(s);
  })}
  return mjP;
}
mf.addEventListener('input',function(){loadMJ().catch(function(){})},{once:true});
function copyText(str){
  if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(str).catch(fb);
  return fb();
  function fb(){return new Promise(function(res,rej){var t=document.createElement('textarea');t.value=str;document.body.appendChild(t);t.select();var ok=false;try{ok=document.execCommand('copy')}catch(e){}t.remove();ok?res():rej(new Error('blocked'))})}
}
function fences(xml){
  try{
    var NS='http://www.w3.org/1998/Math/MathML',d=new DOMParser().parseFromString(xml,'text/xml');
    if(d.getElementsByTagName('parsererror').length)return xml;
    Array.prototype.slice.call(d.getElementsByTagNameNS(NS,'mtable')).forEach(function(t){
      var p=t.parentNode;if(!p||p.localName!=='mrow'||p.children.length!==3)return;
      var a=p.children[0],c=p.children[2];if(a.localName!=='mo'||c.localName!=='mo'||p.children[1]!==t)return;
      var f=d.createElementNS(NS,'mfenced');f.setAttribute('open',a.textContent.trim());f.setAttribute('close',c.textContent.trim());f.setAttribute('separators','');
      f.appendChild(t);p.parentNode.replaceChild(f,p);
    });
    return new XMLSerializer().serializeToString(d.documentElement);
  }catch(e){return xml}
}
var SYM={};'pm:\u00b1|mp:\u2213|times:\u00d7|div:\u00f7|le:\u2264|ge:\u2265|ne:\u2260|circ:\u00b0|pi:\u03c0|theta:\u03b8|alpha:\u03b1|beta:\u03b2|gamma:\u03b3|delta:\u03b4|Delta:\u0394|mu:\u03bc|sigma:\u03c3|rho:\u03c1|phi:\u03c6|xi:\u03be|infty:\u221e|int:\u222b|sum:\u03a3|prod:\u03a0|partial:\u2202|propto:\u221d|cdot:\u00b7|in:\u2208|notin:\u2209|cup:\u222a|cap:\u2229|subset:\u2282|subseteq:\u2286|emptyset:\u2205|angle:\u2220|perp:\u22a5|parallel:\u2225|triangle:\u25b3|cong:\u2245|sim:\u223c|to:\u2192|Rightarrow:\u21d2|Leftrightarrow:\u21d4|therefore:\u2234|square:\u25a1'.split('|').forEach(function(p){var a=p.split(':');SYM[a[0]]=a[1]});
function lin(t){
  if(/\\begin/.test(t))return null;
  var sup='\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079',sub='\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089';
  var s=t.replace(/\\left|\\right/g,'').replace(/\^\{\\circ\}/g,'\u00b0')
   .replace(/\\sqrt\s*([0-9a-zA-Z])/g,'\\sqrt{$1}').replace(/\\frac\s*([0-9a-zA-Z])\s*([0-9a-zA-Z])/g,'\\frac{$1}{$2}')
   .replace(/\\frac\s*([0-9a-zA-Z])\s*\{/g,'\\frac{$1}{').replace(/\\frac\s*\{([^{}]*)\}\s*([0-9a-zA-Z])/g,'\\frac{$1}{$2}')
   .replace(/\^\{(\d+)\}/g,function(m,d){return d.split('').map(function(c){return sup[c]}).join('')}).replace(/\^(\d)/g,function(m,d){return sup[d]})
   .replace(/_\{(\d+)\}/g,function(m,d){return d.split('').map(function(c){return sub[c]}).join('')}).replace(/_(\d)/g,function(m,d){return sub[d]})
   .replace(/\\(log|ln|sin|cos|tan|sec|csc|cot|lim|exp)(?![a-zA-Z])/g,'$1')
   .replace(/\\([a-zA-Z]+)/g,function(m,n){return SYM[n]!==undefined?SYM[n]:m});
  for(var i=0;i<10;i++){
    s=s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g,'($1)/($2)')
     .replace(/\\sqrt\[([^\]]*)\]\{([^{}]*)\}/g,function(m,n,x){return (/^\d$/.test(n)?sup[n]:'('+n+')')+'\u221a('+x+')'})
     .replace(/\\sqrt\{([^{}]*)\}/g,'\u221a($1)').replace(/\^\{([^{}]*)\}/g,'^($1)').replace(/_\{([^{}]*)\}/g,'_($1)');
  }
  return s.replace(/\\[,; ]/g,' ').replace(/[{}]/g,'');
}
function picture(l){
  var node=MathJax.tex2svg(l,{display:false}),h=document.createElement('div');
  h.style.cssText='position:absolute;left:-9999px;top:0;color:#000;font-size:40px';h.appendChild(node);document.body.appendChild(h);
  if(node.querySelector('[data-mjx-error]')){h.remove();return Promise.reject(new Error(BAD))}
  var svg=node.querySelector('svg'),r=svg.getBoundingClientRect(),pad=14,w=Math.ceil(r.width)+pad*2,ht=Math.ceil(r.height)+pad*2;
  var cl=svg.cloneNode(true);cl.setAttribute('xmlns','http://www.w3.org/2000/svg');cl.setAttribute('width',r.width);cl.setAttribute('height',r.height);cl.removeAttribute('style');
  var xml=new XMLSerializer().serializeToString(cl).replace(/currentColor/g,'#000000');h.remove();
  return new Promise(function(res,rej){
    var img=new Image();
    img.onload=function(){
      var sc=3,c=document.createElement('canvas');c.width=w*sc;c.height=ht*sc;var x=c.getContext('2d');
      x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,pad*sc,pad*sc,r.width*sc,r.height*sc);
      c.toBlob(function(b){
        if(!b)return rej(new Error('Could not make the picture.'));
        if(!(navigator.clipboard&&window.ClipboardItem))return rej(new Error('This browser cannot copy pictures.'));
        navigator.clipboard.write([new ClipboardItem({'image/png':b})]).then(res,rej);
      },'image/png');
    };
    img.onerror=function(){rej(new Error('Could not draw the picture.'))};
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);
  });
}
function run(ok,fn){
  var l=latex();
  if(!l.trim()){say('Nothing to copy yet. Build an expression first.',true);return}
  loadMJ().then(function(){return fn(l)}).then(function(){say(ok)},function(e){say('Could not copy: '+(e&&e.message?e.message:'blocked by the browser'),true)});
}
document.getElementById('bWord').onclick=function(){run('Copied. In Word, click Insert, then Equation, then paste inside the equation box.',function(l){var m=MathJax.tex2mml(l,{display:false});if(/<merror/.test(m))throw new Error(BAD);return copyText(fences(m))})};
document.getElementById('bPic').onclick=function(){run('Picture copied. Paste it anywhere.',picture)};
document.getElementById('bTxt').onclick=function(){run('Plain text copied. Fractions are written with a slash.',function(l){var s=lin(l);if(s===null)throw new Error('Matrices cannot be plain text. Use Copy for Word or Copy as picture.');return copyText(s)})};
document.getElementById('bClr').onclick=function(){mf.setValue('');mf.focus();say('')};
setTimeout(function(){if(!window.customElements||!customElements.get('math-field'))say('The editor could not load. Please check your internet connection and refresh the page.',true)},5000);
customElements.whenDefined('math-field').then(function(){try{MathfieldElement.soundsDirectory=null}catch(e){}});
function hideToggle(){try{var sr=mf.shadowRoot;if(!sr)return;['virtual-keyboard-toggle','menu-toggle'].forEach(function(p){var b=sr.querySelector('[part~="'+p+'"]');if(b)b.style.display='none'})}catch(e){}}
setTimeout(hideToggle,300);setTimeout(hideToggle,1500);
})();
