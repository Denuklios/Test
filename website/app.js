var N0=Object.defineProperty;var U0=(s,t,e)=>t in s?N0(s,t,{enumerable:!0,configurable:!0,writable:!0,value:e}):s[t]=e;var Dt=(s,t,e)=>U0(s,typeof t!="symbol"?t+"":t,e);function us(s){if(s===void 0)throw new ReferenceError("this hasn't been initialised - super() hasn't been called");return s}function Fp(s,t){s.prototype=Object.create(t.prototype),s.prototype.constructor=s,s.__proto__=t}var en={autoSleep:120,force3D:"auto",nullTargetWarn:1,units:{lineHeight:""}},xa={duration:.5,overwrite:!1,delay:0},rf,_i,Fe,bn=1e8,we=1/bn,$u=Math.PI*2,F0=$u/4,O0=0,Op=Math.sqrt,B0=Math.cos,z0=Math.sin,si=function(t){return typeof t=="string"},We=function(t){return typeof t=="function"},ds=function(t){return typeof t=="number"},ec=function(t){return typeof t>"u"},Jn=function(t){return typeof t=="object"},tn=function(t){return t!==!1},of=function(){return typeof window<"u"},Wl=function(t){return We(t)||si(t)},Bp=typeof ArrayBuffer=="function"&&ArrayBuffer.isView||function(){},Pi=Array.isArray,k0=/random\([^)]+\)/g,H0=/,\s*/g,Cp=/(?:-?\.?\d|\.)+/gi,af=/[-+=.]*\d+[.e\-+]*\d*[e\-+]*\d*/g,vr=/[-+=.]*\d+[.e-]*\d*[a-z%]*/g,Vu=/[-+=.]*\d+\.?\d*(?:e-|e\+)?\d*/gi,lf=/[+-]=-?[.\d]+/,G0=/[^,'"\[\]\s]+/gi,V0=/^[+\-=e\s\d]*\d+[.\d]*([a-z]*|%)\s*$/i,ke,qn,Ku,cf,cn={},Zl={},zp,kp=function(t){return(Zl=jr(t,cn))&&Ii},ic=function(t,e){return console.warn("Invalid property",t,"set to",e,"Missing plugin? gsap.registerPlugin()")},va=function(t,e){return!e&&console.warn(t)},Hp=function(t,e){return t&&(cn[t]=e)&&Zl&&(Zl[t]=e)||cn},ya=function(){return 0},W0={suppressEvents:!0,isStart:!0,kill:!1},Xl={suppressEvents:!0,kill:!1},X0={suppressEvents:!0},hf={},zs=[],Qu={},Gp,Qi={},Wu={},Rp=30,Yl=[],uf="",ff=function(t){var e=t[0],i,n;if(Jn(e)||We(e)||(t=[t]),!(i=(e._gsap||{}).harness)){for(n=Yl.length;n--&&!Yl[n].targetTest(e););i=Yl[n]}for(n=t.length;n--;)t[n]&&(t[n]._gsap||(t[n]._gsap=new gf(t[n],i)))||t.splice(n,1);return t},ks=function(t){return t._gsap||ff(Tn(t))[0]._gsap},df=function(t,e,i){return(i=t[e])&&We(i)?t[e]():ec(i)&&t.getAttribute&&t.getAttribute(e)||i},Gi=function(t,e){return(t=t.split(",")).forEach(e)||t},Xe=function(t){return Math.round(t*1e5)/1e5||0},ze=function(t){return Math.round(t*1e7)/1e7||0},yr=function(t,e){var i=e.charAt(0),n=parseFloat(e.substr(2));return t=parseFloat(t),i==="+"?t+n:i==="-"?t-n:i==="*"?t*n:t/n},Y0=function(t,e){for(var i=e.length,n=0;t.indexOf(e[n])<0&&++n<i;);return n<i},Jl=function(){var t=zs.length,e=zs.slice(0),i,n;for(Qu={},zs.length=0,i=0;i<t;i++)n=e[i],n&&n._lazy&&(n.render(n._lazy[0],n._lazy[1],!0)._lazy=0)},pf=function(t){return!!(t._initted||t._startAt||t.add)},Vp=function(t,e,i,n){zs.length&&!_i&&Jl(),t.render(e,i,n||!!(_i&&e<0&&pf(t))),zs.length&&!_i&&Jl()},Wp=function(t){var e=parseFloat(t);return(e||e===0)&&(t+"").match(G0).length<2?e:si(t)?t.trim():t},Xp=function(t){return t},hn=function(t,e){for(var i in e)i in t||(t[i]=e[i]);return t},q0=function(t){return function(e,i){for(var n in i)n in e||n==="duration"&&t||n==="ease"||(e[n]=i[n])}},jr=function(t,e){for(var i in e)t[i]=e[i];return t},Pp=function s(t,e){for(var i in e)i!=="__proto__"&&i!=="constructor"&&i!=="prototype"&&(t[i]=Jn(e[i])?s(t[i]||(t[i]={}),e[i]):e[i]);return t},$l=function(t,e){var i={},n;for(n in t)n in e||(i[n]=t[n]);return i},ma=function(t){var e=t.parent||ke,i=t.keyframes?q0(Pi(t.keyframes)):hn;if(tn(t.inherit))for(;e;)i(t,e.vars.defaults),e=e.parent||e._dp;return t},Z0=function(t,e){for(var i=t.length,n=i===e.length;n&&i--&&t[i]===e[i];);return i<0},Yp=function(t,e,i,n,r){i===void 0&&(i="_first"),n===void 0&&(n="_last");var o=t[n],a;if(r)for(a=e[r];o&&o[r]>a;)o=o._prev;return o?(e._next=o._next,o._next=e):(e._next=t[i],t[i]=e),e._next?e._next._prev=e:t[n]=e,e._prev=o,e.parent=e._dp=t,e},nc=function(t,e,i,n){i===void 0&&(i="_first"),n===void 0&&(n="_last");var r=e._prev,o=e._next;r?r._next=o:t[i]===e&&(t[i]=o),o?o._prev=r:t[n]===e&&(t[n]=r),e._next=e._prev=e.parent=null},Hs=function(t,e){t.parent&&(!e||t.parent.autoRemoveChildren)&&t.parent.remove&&t.parent.remove(t),t._act=0},gr=function(t,e){if(t&&(!e||e._end>t._dur||e._start<0))for(var i=t;i;)i._dirty=1,i=i.parent;return t},J0=function(t){for(var e=t.parent;e&&e.parent;)e._dirty=1,e.totalDuration(),e=e.parent;return t},ju=function(t,e,i,n){return t._startAt&&(_i?t._startAt.revert(Xl):t.vars.immediateRender&&!t.vars.autoRevert||t._startAt.render(e,!0,n))},$0=function s(t){return!t||t._ts&&s(t.parent)},Ip=function(t){return t._repeat?to(t._tTime,t=t.duration()+t._rDelay)*t:0},to=function(t,e){var i=Math.floor(t=ze(t/e));return t&&i===t?i-1:i},Kl=function(t,e){return(t-e._start)*e._ts+(e._ts>=0?0:e._dirty?e.totalDuration():e._tDur)},sc=function(t){return t._end=ze(t._start+(t._tDur/Math.abs(t._ts||t._rts||we)||0))},rc=function(t,e){var i=t._dp;return i&&i.smoothChildTiming&&t._ts&&(t._start=ze(i._time-(t._ts>0?e/t._ts:((t._dirty?t.totalDuration():t._tDur)-e)/-t._ts)),sc(t),i._dirty||gr(i,t)),t},qp=function(t,e){var i;if((e._time||!e._dur&&e._initted||e._start<t._time&&(e._dur||!e.add))&&(i=Kl(t.rawTime(),e),(!e._dur||Ta(0,e.totalDuration(),i)-e._tTime>we)&&e.render(i,!0)),gr(t,e)._dp&&t._initted&&t._time>=t._dur&&t._ts){if(t._dur<t.duration())for(i=t;i._dp;)i.rawTime()>=0&&i.totalTime(i._tTime),i=i._dp;t._zTime=-we}},Zn=function(t,e,i,n){return e.parent&&Hs(e),e._start=ze((ds(i)?i:!i&&Ql(e)&&(!t._last||t._last._start>=t._time)?t._last?t._last._start:t._time:i||t!==ke?Mn(t,i,e):t._time)+e._delay),e._end=ze(e._start+(e.totalDuration()/Math.abs(e.timeScale())||0)),Yp(t,e,"_first","_last",t._sort?"_start":0),Ql(e)||(t._recent=e),n||qp(t,e),t._ts<0&&rc(t,t._tTime),t},Zp=function(t,e){return(cn.ScrollTrigger||ic("scrollTrigger",e))&&cn.ScrollTrigger.create(e,t)},Jp=function(t,e,i,n,r){if(vf(t,e,r),!t._initted)return 1;if(!i&&t._pt&&!_i&&(t._dur&&t.vars.lazy!==!1||!t._dur&&t.vars.lazy)&&Gp!==ji.frame)return zs.push(t),t._lazy=[r,n],1},K0=function s(t){var e=t.parent;return e&&e._ts&&e._initted&&!e._lock&&(e.rawTime()<0||s(e))},Ql=function(t){var e=t.data;return e==="isFromStart"||e==="isStart"},Q0=function(t,e,i,n){var r=t.ratio,o=e<0||!e&&(!t._start&&K0(t)&&!(!t._initted&&Ql(t))||(t._ts<0||t._dp._ts<0)&&!Ql(t))?0:1,a=t._rDelay,l=0,c,h,d;if(a&&t._repeat&&(l=Ta(0,t._tDur,e),h=to(l,a),t._yoyo&&h&1&&(o=1-o),h!==to(t._tTime,a)&&(r=1-o,t.vars.repeatRefresh&&t._initted&&t.invalidate())),o!==r||_i||n||t._zTime===we||!e&&t._zTime){if(!t._initted&&Jp(t,e,n,i,l))return;for(d=t._zTime,t._zTime=e||(i?we:0),i||(i=e&&!d),t.ratio=o,t._from&&(o=1-o),t._time=0,t._tTime=l,c=t._pt;c;)c.r(o,c.d),c=c._next;e<0&&ju(t,e,i,!0),t._onUpdate&&!i&&ln(t,"onUpdate"),l&&t._repeat&&!i&&t.parent&&ln(t,"onRepeat"),(e>=t._tDur||e<0)&&t.ratio===o&&(o&&Hs(t,1),!i&&!_i&&(ln(t,o?"onComplete":"onReverseComplete",!0),t._prom&&t._prom()))}else t._zTime||(t._zTime=e)},j0=function(t,e,i){var n;if(i>e)for(n=t._first;n&&n._start<=i;){if(n.data==="isPause"&&n._start>e)return n;n=n._next}else for(n=t._last;n&&n._start>=i;){if(n.data==="isPause"&&n._start<e)return n;n=n._prev}},eo=function(t,e,i,n){var r=t._repeat,o=ze(e)||0,a=t._tTime/t._tDur;return a&&!n&&(t._time*=o/t._dur),t._dur=o,t._tDur=r?r<0?1e10:ze(o*(r+1)+t._rDelay*r):o,a>0&&!n&&rc(t,t._tTime=t._tDur*a),t.parent&&sc(t),i||gr(t.parent,t),t},Lp=function(t){return t instanceof Ri?gr(t):eo(t,t._dur)},tx={_start:0,endTime:ya,totalDuration:ya},Mn=function s(t,e,i){var n=t.labels,r=t._recent||tx,o=t.duration()>=bn?r.endTime(!1):t._dur,a,l,c;return si(e)&&(isNaN(e)||e in n)?(l=e.charAt(0),c=e.substr(-1)==="%",a=e.indexOf("="),l==="<"||l===">"?(a>=0&&(e=e.replace(/=/,"")),(l==="<"?r._start:r.endTime(r._repeat>=0))+(parseFloat(e.substr(1))||0)*(c?(a<0?r:i).totalDuration()/100:1)):a<0?(e in n||(n[e]=o),n[e]):(l=parseFloat(e.charAt(a-1)+e.substr(a+1)),c&&i&&(l=l/100*(Pi(i)?i[0]:i).totalDuration()),a>1?s(t,e.substr(0,a-1),i)+l:o+l)):e==null?o:+e},ga=function(t,e,i){var n=ds(e[1]),r=(n?2:1)+(t<2?0:1),o=e[r],a,l;if(n&&(o.duration=e[1]),o.parent=i,t){for(a=o,l=i;l&&!("immediateRender"in a);)a=l.vars.defaults||{},l=tn(l.vars.inherit)&&l.parent;o.immediateRender=tn(a.immediateRender),t<2?o.runBackwards=1:o.startAt=e[r-1]}return new Ze(e[0],o,e[r+1])},Gs=function(t,e){return t||t===0?e(t):e},Ta=function(t,e,i){return i<t?t:i>e?e:i},xi=function(t,e){return!si(t)||!(e=V0.exec(t))?"":e[1]},ex=function(t,e,i){return Gs(i,function(n){return Ta(t,e,n)})},tf=[].slice,$p=function(t,e){return t&&Jn(t)&&"length"in t&&(!e&&!t.length||t.length-1 in t&&Jn(t[0]))&&!t.nodeType&&t!==qn},ix=function(t,e,i){return i===void 0&&(i=[]),t.forEach(function(n){var r;return si(n)&&!e||$p(n,1)?(r=i).push.apply(r,Tn(n)):i.push(n)})||i},Tn=function(t,e,i){return Fe&&!e&&Fe.selector?Fe.selector(t):si(t)&&!i&&(Ku||!io())?tf.call((e||cf).querySelectorAll(t),0):Pi(t)?ix(t,i):$p(t)?tf.call(t,0):t?[t]:[]},ef=function(t){return t=Tn(t)[0]||va("Invalid scope")||{},function(e){var i=t.current||t.nativeElement||t;return Tn(e,i.querySelectorAll?i:i===t?va("Invalid scope")||cf.createElement("div"):t)}},Kp=function(t){return t.sort(function(){return .5-Math.random()})},Qp=function(t){if(We(t))return t;var e=Jn(t)?t:{each:t},i=_r(e.ease),n=e.from||0,r=parseFloat(e.base)||0,o={},a=n>0&&n<1,l=isNaN(n)||a,c=e.axis,h=n,d=n;return si(n)?h=d={center:.5,edges:.5,end:1}[n]||0:!a&&l&&(h=n[0],d=n[1]),function(f,u,m){var _=(m||e).length,p=o[_],g,y,w,v,T,E,x,S,L;if(!p){if(L=e.grid==="auto"?0:(e.grid||[1,bn])[1],!L){for(x=-bn;x<(x=m[L++].getBoundingClientRect().left)&&L<_;);L<_&&L--}for(p=o[_]=[],g=l?Math.min(L,_)*h-.5:n%L,y=L===bn?0:l?_*d/L-.5:n/L|0,x=0,S=bn,E=0;E<_;E++)w=E%L-g,v=y-(E/L|0),p[E]=T=c?Math.abs(c==="y"?v:w):Op(w*w+v*v),T>x&&(x=T),T<S&&(S=T);n==="random"&&Kp(p),p.max=x-S,p.min=S,p.v=_=(parseFloat(e.amount)||parseFloat(e.each)*(L>_?_-1:c?c==="y"?_/L:L:Math.max(L,_/L))||0)*(n==="edges"?-1:1),p.b=_<0?r-_:r,p.u=xi(e.amount||e.each)||0,i=i&&_<0?mx(i):i}return _=(p[f]-p.min)/p.max||0,ze(p.b+(i?i(_):_)*p.v)+p.u}},nf=function(t){var e=Math.pow(10,((t+"").split(".")[1]||"").length);return function(i){var n=ze(Math.round(parseFloat(i)/t)*t*e);return(n-n%1)/e+(ds(i)?0:xi(i))}},jp=function(t,e){var i=Pi(t),n,r;return!i&&Jn(t)&&(n=i=t.radius||bn,t.values?(t=Tn(t.values),(r=!ds(t[0]))&&(n*=n)):t=nf(t.increment)),Gs(e,i?We(t)?function(o){return r=t(o),Math.abs(r-o)<=n?r:o}:function(o){for(var a=parseFloat(r?o.x:o),l=parseFloat(r?o.y:0),c=bn,h=0,d=t.length,f,u;d--;)r?(f=t[d].x-a,u=t[d].y-l,f=f*f+u*u):f=Math.abs(t[d]-a),f<c&&(c=f,h=d);return h=!n||c<=n?t[h]:o,r||h===o||ds(o)?h:h+xi(o)}:nf(t))},tm=function(t,e,i,n){return Gs(Pi(t)?!e:i===!0?!!(i=0):!n,function(){return Pi(t)?t[~~(Math.random()*t.length)]:(i=i||1e-5)&&(n=i<1?Math.pow(10,(i+"").length-2):1)&&Math.floor(Math.round((t-i/2+Math.random()*(e-t+i*.99))/i)*i*n)/n})},nx=function(){for(var t=arguments.length,e=new Array(t),i=0;i<t;i++)e[i]=arguments[i];return function(n){return e.reduce(function(r,o){return o(r)},n)}},sx=function(t,e){return function(i){return t(parseFloat(i))+(e||xi(i))}},rx=function(t,e,i){return im(t,e,0,1,i)},em=function(t,e,i){return Gs(i,function(n){return t[~~e(n)]})},ox=function s(t,e,i){var n=e-t;return Pi(t)?em(t,s(0,t.length),e):Gs(i,function(r){return(n+(r-t)%n)%n+t})},ax=function s(t,e,i){var n=e-t,r=n*2;return Pi(t)?em(t,s(0,t.length-1),e):Gs(i,function(o){return o=(r+(o-t)%r)%r||0,t+(o>n?r-o:o)})},no=function(t){return t.replace(k0,function(e){var i=e.indexOf("[")+1,n=e.substring(i||7,i?e.indexOf("]"):e.length-1).split(H0);return tm(i?n:+n[0],i?0:+n[1],+n[2]||1e-5)})},im=function(t,e,i,n,r){var o=e-t,a=n-i;return Gs(r,function(l){return i+((l-t)/o*a||0)})},lx=function s(t,e,i,n){var r=isNaN(t+e)?0:function(u){return(1-u)*t+u*e};if(!r){var o=si(t),a={},l,c,h,d,f;if(i===!0&&(n=1)&&(i=null),o)t={p:t},e={p:e};else if(Pi(t)&&!Pi(e)){for(h=[],d=t.length,f=d-2,c=1;c<d;c++)h.push(s(t[c-1],t[c]));d--,r=function(m){m*=d;var _=Math.min(f,~~m);return h[_](m-_)},i=e}else n||(t=jr(Pi(t)?[]:{},t));if(!h){for(l in e)_f.call(a,t,l,"get",e[l]);r=function(m){return Mf(m,a)||(o?t.p:t)}}}return Gs(i,r)},Dp=function(t,e,i){var n=t.labels,r=bn,o,a,l;for(o in n)a=n[o]-e,a<0==!!i&&a&&r>(a=Math.abs(a))&&(l=o,r=a);return l},ln=function(t,e,i){var n=t.vars,r=n[e],o=Fe,a=t._ctx,l,c,h;if(r)return l=n[e+"Params"],c=n.callbackScope||t,i&&zs.length&&Jl(),a&&(Fe=a),h=l?r.apply(c,l):r.call(c),Fe=o,h},da=function(t){return Hs(t),t.scrollTrigger&&t.scrollTrigger.kill(!!_i),t.progress()<1&&ln(t,"onInterrupt"),t},Qr,nm=[],sm=function(t){if(t)if(t=!t.name&&t.default||t,of()||t.headless){var e=t.name,i=We(t),n=e&&!i&&t.init?function(){this._props=[]}:t,r={init:ya,render:Mf,add:_f,kill:wx,modifier:Tx,rawVars:0},o={targetTest:0,get:0,getSetter:oc,aliases:{},register:0};if(io(),t!==n){if(Qi[e])return;hn(n,hn($l(t,r),o)),jr(n.prototype,jr(r,$l(t,o))),Qi[n.prop=e]=n,t.targetTest&&(Yl.push(n),hf[e]=1),e=(e==="css"?"CSS":e.charAt(0).toUpperCase()+e.substr(1))+"Plugin"}Hp(e,n),t.register&&t.register(Ii,n,Vi)}else nm.push(t)},Pe=255,pa={aqua:[0,Pe,Pe],lime:[0,Pe,0],silver:[192,192,192],black:[0,0,0],maroon:[128,0,0],teal:[0,128,128],blue:[0,0,Pe],navy:[0,0,128],white:[Pe,Pe,Pe],olive:[128,128,0],yellow:[Pe,Pe,0],orange:[Pe,165,0],gray:[128,128,128],purple:[128,0,128],green:[0,128,0],red:[Pe,0,0],pink:[Pe,192,203],cyan:[0,Pe,Pe],transparent:[Pe,Pe,Pe,0]},Xu=function(t,e,i){return t+=t<0?1:t>1?-1:0,(t*6<1?e+(i-e)*t*6:t<.5?i:t*3<2?e+(i-e)*(2/3-t)*6:e)*Pe+.5|0},rm=function(t,e,i){var n=t?ds(t)?[t>>16,t>>8&Pe,t&Pe]:0:pa.black,r,o,a,l,c,h,d,f,u,m;if(!n){if(t.substr(-1)===","&&(t=t.substr(0,t.length-1)),pa[t])n=pa[t];else if(t.charAt(0)==="#"){if(t.length<6&&(r=t.charAt(1),o=t.charAt(2),a=t.charAt(3),t="#"+r+r+o+o+a+a+(t.length===5?t.charAt(4)+t.charAt(4):"")),t.length===9)return n=parseInt(t.substr(1,6),16),[n>>16,n>>8&Pe,n&Pe,parseInt(t.substr(7),16)/255];t=parseInt(t.substr(1),16),n=[t>>16,t>>8&Pe,t&Pe]}else if(t.substr(0,3)==="hsl"){if(n=m=t.match(Cp),!e)l=+n[0]%360/360,c=+n[1]/100,h=+n[2]/100,o=h<=.5?h*(c+1):h+c-h*c,r=h*2-o,n.length>3&&(n[3]*=1),n[0]=Xu(l+1/3,r,o),n[1]=Xu(l,r,o),n[2]=Xu(l-1/3,r,o);else if(~t.indexOf("="))return n=t.match(af),i&&n.length<4&&(n[3]=1),n}else n=t.match(Cp)||pa.transparent;n=n.map(Number)}return e&&!m&&(r=n[0]/Pe,o=n[1]/Pe,a=n[2]/Pe,d=Math.max(r,o,a),f=Math.min(r,o,a),h=(d+f)/2,d===f?l=c=0:(u=d-f,c=h>.5?u/(2-d-f):u/(d+f),l=d===r?(o-a)/u+(o<a?6:0):d===o?(a-r)/u+2:(r-o)/u+4,l*=60),n[0]=~~(l+.5),n[1]=~~(c*100+.5),n[2]=~~(h*100+.5)),i&&n.length<4&&(n[3]=1),n},om=function(t){var e=[],i=[],n=-1;return t.split(fs).forEach(function(r){var o=r.match(vr)||[];e.push.apply(e,o),i.push(n+=o.length+1)}),e.c=i,e},Np=function(t,e,i){var n="",r=(t+n).match(fs),o=e?"hsla(":"rgba(",a=0,l,c,h,d;if(!r)return t;if(r=r.map(function(f){return(f=rm(f,e,1))&&o+(e?f[0]+","+f[1]+"%,"+f[2]+"%,"+f[3]:f.join(","))+")"}),i&&(h=om(t),l=i.c,l.join(n)!==h.c.join(n)))for(c=t.replace(fs,"1").split(vr),d=c.length-1;a<d;a++)n+=c[a]+(~l.indexOf(a)?r.shift()||o+"0,0,0,0)":(h.length?h:r.length?r:i).shift());if(!c)for(c=t.split(fs),d=c.length-1;a<d;a++)n+=c[a]+r[a];return n+c[d]},fs=function(){var s="(?:\\b(?:(?:rgb|rgba|hsl|hsla)\\(.+?\\))|\\B#(?:[0-9a-f]{3,4}){1,2}\\b",t;for(t in pa)s+="|"+t+"\\b";return new RegExp(s+")","gi")}(),cx=/hsl[a]?\(/,mf=function(t){var e=t.join(" "),i;if(fs.lastIndex=0,fs.test(e))return i=cx.test(e),t[1]=Np(t[1],i),t[0]=Np(t[0],i,om(t[1])),!0},Sa,ji=function(){var s=Date.now,t=500,e=33,i=s(),n=i,r=1e3/240,o=r,a=[],l,c,h,d,f,u,m=function _(p){var g=s()-n,y=p===!0,w,v,T,E;if((g>t||g<0)&&(i+=g-e),n+=g,T=n-i,w=T-o,(w>0||y)&&(E=++d.frame,f=T-d.time*1e3,d.time=T=T/1e3,o+=w+(w>=r?0:r-w),v=1),y||(l=c(_)),v)for(u=0;u<a.length;u++)a[u](T,f,E,p)};return d={time:0,frame:0,tick:function(){m(!0)},deltaRatio:function(p){return f/(1e3/(p||60))},wake:function(){zp&&(!Ku&&of()&&(qn=Ku=window,cf=qn.document||{},cn.gsap=Ii,(qn.gsapVersions||(qn.gsapVersions=[])).push(Ii.version),kp(Zl||qn.GreenSockGlobals||!qn.gsap&&qn||{}),nm.forEach(sm)),h=typeof requestAnimationFrame<"u"&&requestAnimationFrame,l&&d.sleep(),c=h||function(p){return setTimeout(p,o-d.time*1e3+1|0)},Sa=1,m(2))},sleep:function(){(h?cancelAnimationFrame:clearTimeout)(l),Sa=0,c=ya},lagSmoothing:function(p,g){t=p||1/0,e=Math.min(g||33,t)},fps:function(p){r=1e3/(p||240),o=d.time*1e3+r},add:function(p,g,y){var w=g?function(v,T,E,x){p(v,T,E,x),d.remove(w)}:p;return d.remove(p),a[y?"unshift":"push"](w),io(),w},remove:function(p,g){~(g=a.indexOf(p))&&a.splice(g,1)&&u>=g&&u--},_listeners:a},d}(),io=function(){return!Sa&&ji.wake()},de={},hx=/^[\d.\-M][\d.\-,\s]/,ux=/["']/g,fx=function(t){for(var e={},i=t.substr(1,t.length-3).split(":"),n=i[0],r=1,o=i.length,a,l,c;r<o;r++)l=i[r],a=r!==o-1?l.lastIndexOf(","):l.length,c=l.substr(0,a),e[n]=isNaN(c)?c.replace(ux,"").trim():+c,n=l.substr(a+1).trim();return e},dx=function(t){var e=t.indexOf("(")+1,i=t.indexOf(")"),n=t.indexOf("(",e);return t.substring(e,~n&&n<i?t.indexOf(")",i+1):i)},px=function(t){var e=(t+"").split("("),i=de[e[0]];return i&&e.length>1&&i.config?i.config.apply(null,~t.indexOf("{")?[fx(e[1])]:dx(t).split(",").map(Wp)):de._CE&&hx.test(t)?de._CE("",t):i},mx=function(t){return function(e){return 1-t(1-e)}},_r=function(t,e){return t&&(We(t)?t:de[t]||px(t))||e},Sr=function(t,e,i,n){i===void 0&&(i=function(l){return 1-e(1-l)}),n===void 0&&(n=function(l){return l<.5?e(l*2)/2:1-e((1-l)*2)/2});var r={easeIn:e,easeOut:i,easeInOut:n},o;return Gi(t,function(a){de[a]=cn[a]=r,de[o=a.toLowerCase()]=i;for(var l in r)de[o+(l==="easeIn"?".in":l==="easeOut"?".out":".inOut")]=de[a+"."+l]=r[l]}),r},am=function(t){return function(e){return e<.5?(1-t(1-e*2))/2:.5+t((e-.5)*2)/2}},Yu=function s(t,e,i){var n=e>=1?e:1,r=(i||(t?.3:.45))/(e<1?e:1),o=r/$u*(Math.asin(1/n)||0),a=function(h){return h===1?1:n*Math.pow(2,-10*h)*z0((h-o)*r)+1},l=t==="out"?a:t==="in"?function(c){return 1-a(1-c)}:am(a);return r=$u/r,l.config=function(c,h){return s(t,c,h)},l},qu=function s(t,e){e===void 0&&(e=1.70158);var i=function(o){return o?--o*o*((e+1)*o+e)+1:0},n=t==="out"?i:t==="in"?function(r){return 1-i(1-r)}:am(i);return n.config=function(r){return s(t,r)},n};Gi("Linear,Quad,Cubic,Quart,Quint,Strong",function(s,t){var e=t<5?t+1:t;Sr(s+",Power"+(e-1),t?function(i){return Math.pow(i,e)}:function(i){return i},function(i){return 1-Math.pow(1-i,e)},function(i){return i<.5?Math.pow(i*2,e)/2:1-Math.pow((1-i)*2,e)/2})});de.Linear.easeNone=de.none=de.Linear.easeIn;Sr("Elastic",Yu("in"),Yu("out"),Yu());(function(s,t){var e=1/t,i=2*e,n=2.5*e,r=function(a){return a<e?s*a*a:a<i?s*Math.pow(a-1.5/t,2)+.75:a<n?s*(a-=2.25/t)*a+.9375:s*Math.pow(a-2.625/t,2)+.984375};Sr("Bounce",function(o){return 1-r(1-o)},r)})(7.5625,2.75);Sr("Expo",function(s){return Math.pow(2,10*(s-1))*s+s*s*s*s*s*s*(1-s)});Sr("Circ",function(s){return-(Op(1-s*s)-1)});Sr("Sine",function(s){return s===1?1:-B0(s*F0)+1});Sr("Back",qu("in"),qu("out"),qu());de.SteppedEase=de.steps=cn.SteppedEase={config:function(t,e){t===void 0&&(t=1);var i=1/t,n=t+(e?0:1),r=e?1:0,o=1-we;return function(a){return((n*Ta(0,o,a)|0)+r)*i}}};xa.ease=de["quad.out"];Gi("onComplete,onUpdate,onStart,onRepeat,onReverseComplete,onInterrupt",function(s){return uf+=s+","+s+"Params,"});var gf=function(t,e){this.id=O0++,t._gsap=this,this.target=t,this.harness=e,this.get=e?e.get:df,this.set=e?e.getSetter:oc},Ma=function(){function s(e){this.vars=e,this._delay=+e.delay||0,(this._repeat=e.repeat===1/0?-2:e.repeat||0)&&(this._rDelay=e.repeatDelay||0,this._yoyo=!!e.yoyo||!!e.yoyoEase),this._ts=1,eo(this,+e.duration,1,1),this.data=e.data,Fe&&(this._ctx=Fe,Fe.data.push(this)),Sa||ji.wake()}var t=s.prototype;return t.delay=function(i){return i||i===0?(this.parent&&this.parent.smoothChildTiming&&this.startTime(this._start+i-this._delay),this._delay=i,this):this._delay},t.duration=function(i){return arguments.length?this.totalDuration(this._repeat>0?i+(i+this._rDelay)*this._repeat:i):this.totalDuration()&&this._dur},t.totalDuration=function(i){return arguments.length?(this._dirty=0,eo(this,this._repeat<0?i:(i-this._repeat*this._rDelay)/(this._repeat+1))):this._tDur},t.totalTime=function(i,n){if(io(),!arguments.length)return this._tTime;var r=this._dp;if(r&&r.smoothChildTiming&&this._ts){for(rc(this,i),!r._dp||r.parent||qp(r,this);r&&r.parent;)r.parent._time!==r._start+(r._ts>=0?r._tTime/r._ts:(r.totalDuration()-r._tTime)/-r._ts)&&r.totalTime(r._tTime,!0),r=r.parent;!this.parent&&this._dp.autoRemoveChildren&&(this._ts>0&&i<this._tDur||this._ts<0&&i>0||!this._tDur&&!i)&&Zn(this._dp,this,this._start-this._delay)}return(this._tTime!==i||!this._dur&&!n||this._initted&&Math.abs(this._zTime)===we||!this._initted&&this._dur&&i||!i&&!this._initted&&(this.add||this._ptLookup))&&(this._ts||(this._pTime=i),Vp(this,i,n)),this},t.time=function(i,n){return arguments.length?this.totalTime(Math.min(this.totalDuration(),i+Ip(this))%(this._dur+this._rDelay)||(i?this._dur:0),n):this._time},t.totalProgress=function(i,n){return arguments.length?this.totalTime(this.totalDuration()*i,n):this.totalDuration()?Math.min(1,this._tTime/this._tDur):this.rawTime()>=0&&this._initted?1:0},t.progress=function(i,n){return arguments.length?this.totalTime(this.duration()*(this._yoyo&&!(this.iteration()&1)?1-i:i)+Ip(this),n):this.duration()?Math.min(1,this._time/this._dur):this.rawTime()>0?1:0},t.iteration=function(i,n){var r=this.duration()+this._rDelay;return arguments.length?this.totalTime(this._time+(i-1)*r,n):this._repeat?to(this._tTime,r)+1:1},t.timeScale=function(i,n){if(!arguments.length)return this._rts===-we?0:this._rts;if(this._rts===i)return this;var r=this.parent&&this._ts?Kl(this.parent._time,this):this._tTime,o=this._rts<0;this._rts=+i||0,this._ts=this._ps||i===-we?0:this._rts;var a=this.totalDuration();return(o!==this._rts<0||r>0&&r<a)&&this.totalTime(Ta(-Math.abs(this._delay),a,r),n!==!1),sc(this),J0(this)},t.paused=function(i){if(!arguments.length)return this._ps;if(this._ps!==i)if(this._ps=i,i)this._pTime=this._tTime||Math.max(-this._delay,this.rawTime()),this._ts=this._act=0;else{io(),this._ts=this._rts;var n=this.parent&&!this.parent.smoothChildTiming?this.rawTime():this._tTime||this._pTime,r=this.progress()===1&&Math.abs(this._zTime)!==we,o;if(r)for(this._tTime-=we,o=this._first;o;){if(!o._dur&&o._zTime<0&&o._ts&&o._start<=n+we){r=!1;break}o=o._next}this.totalTime(n,r)}return this},t.startTime=function(i){if(arguments.length){this._start=ze(i);var n=this.parent||this._dp;return n&&(n._sort||!this.parent)&&Zn(n,this,this._start-this._delay),this}return this._start},t.endTime=function(i){return this._start+(tn(i)?this.totalDuration():this.duration())/Math.abs(this._ts||1)},t.rawTime=function(i){var n=this.parent||this._dp;return n?i&&(!this._ts||this._repeat&&this._time&&this.totalProgress()<1)?this._tTime%(this._dur+this._rDelay):this._ts?Kl(n.rawTime(i),this):this._tTime:this._tTime},t.revert=function(i){i===void 0&&(i=X0);var n=_i;return _i=i,pf(this)&&(this.timeline&&this.timeline.revert(i),this.totalTime(-.01,i.suppressEvents)),this.data!=="nested"&&i.kill!==!1&&this.kill(),_i=n,this},t.globalTime=function(i){for(var n=this,r=arguments.length?i:n.rawTime();n;)r=n._start+r/(Math.abs(n._ts)||1),n=n._dp;return!this.parent&&this._sat?this._sat.globalTime(i):r},t.repeat=function(i){return arguments.length?(this._repeat=i===1/0?-2:i,Lp(this)):this._repeat===-2?1/0:this._repeat},t.repeatDelay=function(i){if(arguments.length){var n=this._time;return this._rDelay=i,Lp(this),n?this.time(n):this}return this._rDelay},t.yoyo=function(i){return arguments.length?(this._yoyo=i,this):this._yoyo},t.seek=function(i,n){return this.totalTime(Mn(this,i),tn(n))},t.restart=function(i,n){return this.play().totalTime(i?-this._delay:0,tn(n)),this._dur||(this._zTime=-we),this},t.play=function(i,n){return i!=null&&this.seek(i,n),this.reversed(!1).paused(!1)},t.reverse=function(i,n){return i!=null&&this.seek(i||this.totalDuration(),n),this.reversed(!0).paused(!1)},t.pause=function(i,n){return i!=null&&this.seek(i,n),this.paused(!0)},t.resume=function(){return this.paused(!1)},t.reversed=function(i){return arguments.length?(!!i!==this.reversed()&&this.timeScale(-this._rts||(i?-we:0)),this):this._rts<0},t.invalidate=function(){return this._initted=this._act=0,this._zTime=-we,this},t.isActive=function(){var i=this.parent||this._dp,n=this._start,r;return!!(!i||this._ts&&this._initted&&i.isActive()&&(r=i.rawTime(!0))>=n&&r<this.endTime(!0)-we)},t.eventCallback=function(i,n,r){var o=this.vars;return arguments.length>1?(n?(o[i]=n,r&&(o[i+"Params"]=r),i==="onUpdate"&&(this._onUpdate=n)):delete o[i],this):o[i]},t.then=function(i){var n=this,r=n._prom;return new Promise(function(o){var a=We(i)?i:Xp,l=function(){var h=n.then;n.then=null,r&&r(),We(a)&&(a=a(n))&&(a.then||a===n)&&(n.then=h),o(a),n.then=h};n._initted&&n.totalProgress()===1&&n._ts>=0||!n._tTime&&n._ts<0?l():n._prom=l})},t.kill=function(){da(this)},s}();hn(Ma.prototype,{_time:0,_start:0,_end:0,_tTime:0,_tDur:0,_dirty:0,_repeat:0,_yoyo:!1,parent:null,_initted:!1,_rDelay:0,_ts:1,_dp:0,ratio:0,_zTime:-we,_prom:0,_ps:!1,_rts:1});var Ri=function(s){Fp(t,s);function t(i,n){var r;return i===void 0&&(i={}),r=s.call(this,i)||this,r.labels={},r.smoothChildTiming=!!i.smoothChildTiming,r.autoRemoveChildren=!!i.autoRemoveChildren,r._sort=tn(i.sortChildren),ke&&Zn(i.parent||ke,us(r),n),i.reversed&&r.reverse(),i.paused&&r.paused(!0),i.scrollTrigger&&Zp(us(r),i.scrollTrigger),r}var e=t.prototype;return e.to=function(n,r,o){return ga(0,arguments,this),this},e.from=function(n,r,o){return ga(1,arguments,this),this},e.fromTo=function(n,r,o,a){return ga(2,arguments,this),this},e.set=function(n,r,o){return r.duration=0,r.parent=this,ma(r).repeatDelay||(r.repeat=0),r.immediateRender=!!r.immediateRender,new Ze(n,r,Mn(this,o),1),this},e.call=function(n,r,o){return Zn(this,Ze.delayedCall(0,n,r),o)},e.staggerTo=function(n,r,o,a,l,c,h){return o.duration=r,o.stagger=o.stagger||a,o.onComplete=c,o.onCompleteParams=h,o.parent=this,new Ze(n,o,Mn(this,l)),this},e.staggerFrom=function(n,r,o,a,l,c,h){return o.runBackwards=1,ma(o).immediateRender=tn(o.immediateRender),this.staggerTo(n,r,o,a,l,c,h)},e.staggerFromTo=function(n,r,o,a,l,c,h,d){return a.startAt=o,ma(a).immediateRender=tn(a.immediateRender),this.staggerTo(n,r,a,l,c,h,d)},e.render=function(n,r,o){var a=this._time,l=this._dirty?this.totalDuration():this._tDur,c=this._dur,h=n<=0?0:ze(n),d=this._zTime<0!=n<0&&(this._initted||!c),f,u,m,_,p,g,y,w,v,T,E,x;if(this!==ke&&h>l&&n>=0&&(h=l),h!==this._tTime||o||d){if(a!==this._time&&c&&(h+=this._time-a,n+=this._time-a),f=h,v=this._start,w=this._ts,g=!w,d&&(c||(a=this._zTime),(n||!r)&&(this._zTime=n)),this._repeat){if(E=this._yoyo,p=c+this._rDelay,this._repeat<-1&&n<0)return this.totalTime(p*100+n,r,o);if(f=ze(h%p),h===l?(_=this._repeat,f=c):(T=ze(h/p),_=~~T,_&&_===T&&(f=c,_--),f>c&&(f=c)),T=to(this._tTime,p),!a&&this._tTime&&T!==_&&this._tTime-T*p-this._dur<=0&&(T=_),E&&_&1&&(f=c-f,x=1),_!==T&&!this._lock){var S=E&&T&1,L=S===(E&&_&1);if(_<T&&(S=!S),a=S?0:h%c?c:h,this._lock=1,this.render(a||(x?0:ze(_*p)),r,!c)._lock=0,this._tTime=h,!r&&this.parent&&ln(this,"onRepeat"),this.vars.repeatRefresh&&!x&&(this.invalidate()._lock=1,T=_),a&&a!==this._time||g!==!this._ts||this.vars.onRepeat&&!this.parent&&!this._act)return this;if(c=this._dur,l=this._tDur,L&&(this._lock=2,a=S?c:-1e-4,this.render(a,!0),this.vars.repeatRefresh&&!x&&this.invalidate()),this._lock=0,!this._ts&&!g)return this}}if(this._hasPause&&!this._forcing&&this._lock<2&&(y=j0(this,ze(a),ze(f)),y&&(h-=f-(f=y._start))),this._tTime=h,this._time=f,this._act=!!w,this._initted||(this._onUpdate=this.vars.onUpdate,this._initted=1,this._zTime=n,a=0),!a&&h&&c&&!r&&!T&&(ln(this,"onStart"),this._tTime!==h))return this;if(f>=a&&n>=0)for(u=this._first;u;){if(m=u._next,(u._act||f>=u._start)&&u._ts&&y!==u){if(u.parent!==this)return this.render(n,r,o);if(u.render(u._ts>0?(f-u._start)*u._ts:(u._dirty?u.totalDuration():u._tDur)+(f-u._start)*u._ts,r,o),f!==this._time||!this._ts&&!g){y=0,m&&(h+=this._zTime=-we);break}}u=m}else{u=this._last;for(var A=n<0?n:f;u;){if(m=u._prev,(u._act||A<=u._end)&&u._ts&&y!==u){if(u.parent!==this)return this.render(n,r,o);if(u.render(u._ts>0?(A-u._start)*u._ts:(u._dirty?u.totalDuration():u._tDur)+(A-u._start)*u._ts,r,o||_i&&pf(u)),f!==this._time||!this._ts&&!g){y=0,m&&(h+=this._zTime=A?-we:we);break}}u=m}}if(y&&!r&&(this.pause(),y.render(f>=a?0:-we)._zTime=f>=a?1:-1,this._ts))return this._start=v,sc(this),this.render(n,r,o);this._onUpdate&&!r&&ln(this,"onUpdate",!0),(h===l&&this._tTime>=this.totalDuration()||!h&&a)&&(v===this._start||Math.abs(w)!==Math.abs(this._ts))&&(this._lock||((n||!c)&&(h===l&&this._ts>0||!h&&this._ts<0)&&Hs(this,1),!r&&!(n<0&&!a)&&(h||a||!l)&&(ln(this,h===l&&n>=0?"onComplete":"onReverseComplete",!0),this._prom&&!(h<l&&this.timeScale()>0)&&this._prom())))}return this},e.add=function(n,r){var o=this;if(ds(r)||(r=Mn(this,r,n)),!(n instanceof Ma)){if(Pi(n))return n.forEach(function(a){return o.add(a,r)}),this;if(si(n))return this.addLabel(n,r);if(We(n))n=Ze.delayedCall(0,n);else return this}return this!==n?Zn(this,n,r):this},e.getChildren=function(n,r,o,a){n===void 0&&(n=!0),r===void 0&&(r=!0),o===void 0&&(o=!0),a===void 0&&(a=-bn);for(var l=[],c=this._first;c;)c._start>=a&&(c instanceof Ze?r&&l.push(c):(o&&l.push(c),n&&l.push.apply(l,c.getChildren(!0,r,o)))),c=c._next;return l},e.getById=function(n){for(var r=this.getChildren(1,1,1),o=r.length;o--;)if(r[o].vars.id===n)return r[o]},e.remove=function(n){return si(n)?this.removeLabel(n):We(n)?this.killTweensOf(n):(n.parent===this&&nc(this,n),n===this._recent&&(this._recent=this._last),gr(this))},e.totalTime=function(n,r){return arguments.length?(this._forcing=1,!this._dp&&this._ts&&(this._start=ze(ji.time-(this._ts>0?n/this._ts:(this.totalDuration()-n)/-this._ts))),s.prototype.totalTime.call(this,n,r),this._forcing=0,this):this._tTime},e.addLabel=function(n,r){return this.labels[n]=Mn(this,r),this},e.removeLabel=function(n){return delete this.labels[n],this},e.addPause=function(n,r,o){var a=Ze.delayedCall(0,r||ya,o);return a.data="isPause",this._hasPause=1,Zn(this,a,Mn(this,n))},e.removePause=function(n){var r=this._first;for(n=Mn(this,n);r;)r._start===n&&r.data==="isPause"&&Hs(r),r=r._next},e.killTweensOf=function(n,r,o){for(var a=this.getTweensOf(n,o),l=a.length;l--;)Bs!==a[l]&&a[l].kill(n,r);return this},e.getTweensOf=function(n,r){for(var o=[],a=Tn(n),l=this._first,c=ds(r),h;l;)l instanceof Ze?Y0(l._targets,a)&&(c?(!Bs||l._initted&&l._ts)&&l.globalTime(0)<=r&&l.globalTime(l.totalDuration())>r:!r||l.isActive())&&o.push(l):(h=l.getTweensOf(a,r)).length&&o.push.apply(o,h),l=l._next;return o},e.tweenTo=function(n,r){r=r||{};var o=this,a=Mn(o,n),l=r,c=l.startAt,h=l.onStart,d=l.onStartParams,f=l.immediateRender,u,m=Ze.to(o,hn({ease:r.ease||"none",lazy:!1,immediateRender:!1,time:a,overwrite:"auto",duration:r.duration||Math.abs((a-(c&&"time"in c?c.time:o._time))/o.timeScale())||we,onStart:function(){if(o.pause(),!u){var p=r.duration||Math.abs((a-(c&&"time"in c?c.time:o._time))/o.timeScale());m._dur!==p&&eo(m,p,0,1).render(m._time,!0,!0),u=1}h&&h.apply(m,d||[])}},r));return f?m.render(0):m},e.tweenFromTo=function(n,r,o){return this.tweenTo(r,hn({startAt:{time:Mn(this,n)}},o))},e.recent=function(){return this._recent},e.nextLabel=function(n){return n===void 0&&(n=this._time),Dp(this,Mn(this,n))},e.previousLabel=function(n){return n===void 0&&(n=this._time),Dp(this,Mn(this,n),1)},e.currentLabel=function(n){return arguments.length?this.seek(n,!0):this.previousLabel(this._time+we)},e.shiftChildren=function(n,r,o){o===void 0&&(o=0);var a=this._first,l=this.labels,c;for(n=ze(n);a;)a._start>=o&&(a._start+=n,a._end+=n),a=a._next;if(r)for(c in l)l[c]>=o&&(l[c]+=n);return gr(this)},e.invalidate=function(n){var r=this._first;for(this._lock=0;r;)r.invalidate(n),r=r._next;return s.prototype.invalidate.call(this,n)},e.clear=function(n){n===void 0&&(n=!0);for(var r=this._first,o;r;)o=r._next,this.remove(r),r=o;return this._dp&&(this._time=this._tTime=this._pTime=0),n&&(this.labels={}),gr(this)},e.totalDuration=function(n){var r=0,o=this,a=o._last,l=bn,c,h,d;if(arguments.length)return o.timeScale((o._repeat<0?o.duration():o.totalDuration())/(o.reversed()?-n:n));if(o._dirty){for(d=o.parent;a;)c=a._prev,a._dirty&&a.totalDuration(),h=a._start,h>l&&o._sort&&a._ts&&!o._lock?(o._lock=1,Zn(o,a,h-a._delay,1)._lock=0):l=h,h<0&&a._ts&&(r-=h,(!d&&!o._dp||d&&d.smoothChildTiming)&&(o._start+=ze(h/o._ts),o._time-=h,o._tTime-=h),o.shiftChildren(-h,!1,-1/0),l=0),a._end>r&&a._ts&&(r=a._end),a=c;eo(o,o===ke&&o._time>r?o._time:r,1,1),o._dirty=0}return o._tDur},t.updateRoot=function(n){if(ke._ts&&(Vp(ke,Kl(n,ke)),Gp=ji.frame),ji.frame>=Rp){Rp+=en.autoSleep||120;var r=ke._first;if((!r||!r._ts)&&en.autoSleep&&ji._listeners.length<2){for(;r&&!r._ts;)r=r._next;r||ji.sleep()}}},t}(Ma);hn(Ri.prototype,{_lock:0,_hasPause:0,_forcing:0});var gx=function(t,e,i,n,r,o,a){var l=new Vi(this._pt,t,e,0,1,Sf,null,r),c=0,h=0,d,f,u,m,_,p,g,y;for(l.b=i,l.e=n,i+="",n+="",(g=~n.indexOf("random("))&&(n=no(n)),o&&(y=[i,n],o(y,t,e),i=y[0],n=y[1]),f=i.match(Vu)||[];d=Vu.exec(n);)m=d[0],_=n.substring(c,d.index),u?u=(u+1)%5:_.substr(-5)==="rgba("&&(u=1),m!==f[h++]&&(p=parseFloat(f[h-1])||0,l._pt={_next:l._pt,p:_||h===1?_:",",s:p,c:m.charAt(1)==="="?yr(p,m)-p:parseFloat(m)-p,m:u&&u<4?Math.round:0},c=Vu.lastIndex);return l.c=c<n.length?n.substring(c,n.length):"",l.fp=a,(lf.test(n)||g)&&(l.e=0),this._pt=l,l},_f=function(t,e,i,n,r,o,a,l,c,h){We(n)&&(n=n(r||0,t,o));var d=t[e],f=i!=="get"?i:We(d)?c?t[e.indexOf("set")||!We(t["get"+e.substr(3)])?e:"get"+e.substr(3)](c):t[e]():d,u=We(d)?c?Sx:cm:yf,m;if(si(n)&&(~n.indexOf("random(")&&(n=no(n)),n.charAt(1)==="="&&(m=yr(f,n)+(xi(f)||0),(m||m===0)&&(n=m))),!h||f!==n||sf)return!isNaN(f*n)&&n!==""?(m=new Vi(this._pt,t,e,+f||0,n-(f||0),typeof d=="boolean"?bx:hm,0,u),c&&(m.fp=c),a&&m.modifier(a,this,t),this._pt=m):(!d&&!(e in t)&&ic(e,n),gx.call(this,t,e,f,n,u,l||en.stringFilter,c))},_x=function(t,e,i,n,r){if(We(t)&&(t=_a(t,r,e,i,n)),!Jn(t)||t.style&&t.nodeType||Pi(t)||Bp(t))return si(t)?_a(t,r,e,i,n):t;var o={},a;for(a in t)o[a]=_a(t[a],r,e,i,n);return o},xf=function(t,e,i,n,r,o){var a,l,c,h;if(Qi[t]&&(a=new Qi[t]).init(r,a.rawVars?e[t]:_x(e[t],n,r,o,i),i,n,o)!==!1&&(i._pt=l=new Vi(i._pt,r,t,0,1,a.render,a,0,a.priority),i!==Qr))for(c=i._ptLookup[i._targets.indexOf(r)],h=a._props.length;h--;)c[a._props[h]]=l;return a},Bs,sf,vf=function s(t,e,i){var n=t.vars,r=n.ease,o=n.startAt,a=n.immediateRender,l=n.lazy,c=n.onUpdate,h=n.runBackwards,d=n.yoyoEase,f=n.keyframes,u=n.autoRevert,m=t._dur,_=t._startAt,p=t._targets,g=t.parent,y=g&&g.data==="nested"?g.vars.targets:p,w=t._overwrite==="auto"&&!rf,v=t.timeline,T=n.easeReverse||d,E,x,S,L,A,U,D,W,I,G,B,N,V;if(v&&(!f||!r)&&(r="none"),t._ease=_r(r,xa.ease),t._rEase=T&&(_r(T)||t._ease),t._from=!v&&!!n.runBackwards,t._from&&(t.ratio=1),!v||f&&!n.stagger){if(W=p[0]?ks(p[0]).harness:0,N=W&&n[W.prop],E=$l(n,hf),_&&(_._zTime<0&&_.progress(1),e<0&&h&&a&&!u?_.render(-1,!0):_.revert(h&&m?Xl:W0),_._lazy=0),o){if(Hs(t._startAt=Ze.set(p,hn({data:"isStart",overwrite:!1,parent:g,immediateRender:!0,lazy:!_&&tn(l),startAt:null,delay:0,onUpdate:c&&function(){return ln(t,"onUpdate")},stagger:0},o))),t._startAt._dp=0,t._startAt._sat=t,e<0&&(_i||!a&&!u)&&t._startAt.revert(Xl),a&&m&&e<=0&&i<=0){e&&(t._zTime=e);return}}else if(h&&m&&!_){if(e&&(a=!1),S=hn({overwrite:!1,data:"isFromStart",lazy:a&&!_&&tn(l),immediateRender:a,stagger:0,parent:g},E),N&&(S[W.prop]=N),Hs(t._startAt=Ze.set(p,S)),t._startAt._dp=0,t._startAt._sat=t,e<0&&(_i?t._startAt.revert(Xl):t._startAt.render(-1,!0)),t._zTime=e,!a)s(t._startAt,we,we);else if(!e)return}for(t._pt=t._ptCache=0,l=m&&tn(l)||l&&!m,x=0;x<p.length;x++){if(A=p[x],D=A._gsap||ff(p)[x]._gsap,t._ptLookup[x]=G={},Qu[D.id]&&zs.length&&Jl(),B=y===p?x:y.indexOf(A),W&&(I=new W).init(A,N||E,t,B,y)!==!1&&(t._pt=L=new Vi(t._pt,A,I.name,0,1,I.render,I,0,I.priority),I._props.forEach(function(F){G[F]=L}),I.priority&&(U=1)),!W||N)for(S in E)Qi[S]&&(I=xf(S,E,t,B,A,y))?I.priority&&(U=1):G[S]=L=_f.call(t,A,S,"get",E[S],B,y,0,n.stringFilter);t._op&&t._op[x]&&t.kill(A,t._op[x]),w&&t._pt&&(Bs=t,ke.killTweensOf(A,G,t.globalTime(e)),V=!t.parent,Bs=0),t._pt&&l&&(Qu[D.id]=1)}U&&bf(t),t._onInit&&t._onInit(t)}t._onUpdate=c,t._initted=(!t._op||t._pt)&&!V,f&&e<=0&&v.render(bn,!0,!0)},xx=function(t,e,i,n,r,o,a,l){var c=(t._pt&&t._ptCache||(t._ptCache={}))[e],h,d,f,u;if(!c)for(c=t._ptCache[e]=[],f=t._ptLookup,u=t._targets.length;u--;){if(h=f[u][e],h&&h.d&&h.d._pt)for(h=h.d._pt;h&&h.p!==e&&h.fp!==e;)h=h._next;if(!h)return sf=1,t.vars[e]="+=0",vf(t,a),sf=0,l?va(e+" not eligible for reset. Try splitting into individual properties"):1;c.push(h)}for(u=c.length;u--;)d=c[u],h=d._pt||d,h.s=(n||n===0)&&!r?n:h.s+(n||0)+o*h.c,h.c=i-h.s,d.e&&(d.e=Xe(i)+xi(d.e)),d.b&&(d.b=h.s+xi(d.b))},vx=function(t,e){var i=t[0]?ks(t[0]).harness:0,n=i&&i.aliases,r,o,a,l;if(!n)return e;r=jr({},e);for(o in n)if(o in r)for(l=n[o].split(","),a=l.length;a--;)r[l[a]]=r[o];return r},yx=function(t,e,i,n){var r=e.ease||n||"power1.inOut",o,a;if(Pi(e))a=i[t]||(i[t]=[]),e.forEach(function(l,c){return a.push({t:c/(e.length-1)*100,v:l,e:r})});else for(o in e)a=i[o]||(i[o]=[]),o==="ease"||a.push({t:parseFloat(t),v:e[o],e:r})},_a=function(t,e,i,n,r){return We(t)?t.call(e,i,n,r):si(t)&&~t.indexOf("random(")?no(t):t},jl=uf+"repeat,repeatDelay,yoyo,repeatRefresh,yoyoEase,easeReverse,autoRevert",lm={};Gi(jl+",id,stagger,delay,duration,paused,scrollTrigger",function(s){return lm[s]=1});jl=jl.split(",");var Ze=function(s){Fp(t,s);function t(i,n,r,o){var a;typeof n=="number"&&(r.duration=n,n=r,r=null),a=s.call(this,o?n:ma(n))||this;var l=a.vars,c=l.duration,h=l.delay,d=l.immediateRender,f=l.stagger,u=l.overwrite,m=l.keyframes,_=l.defaults,p=l.scrollTrigger,g=n.parent||ke,y=(Pi(i)||Bp(i)?ds(i[0]):"length"in n)?[i]:Tn(i),w,v,T,E,x,S,L,A;if(a._targets=y.length?ff(y):va("GSAP target "+i+" not found. https://gsap.com",!en.nullTargetWarn)||[],a._ptLookup=[],a._overwrite=u,m||f||Wl(c)||Wl(h)){n=a.vars;var U=n.easeReverse||n.yoyoEase;if(w=a.timeline=new Ri({data:"nested",defaults:_||{},targets:g&&g.data==="nested"?g.vars.targets:y}),w.kill(),w.parent=w._dp=us(a),w._start=0,f||Wl(c)||Wl(h)){if(E=y.length,L=f&&Qp(f),Jn(f))for(x in f)~jl.indexOf(x)&&(A||(A={}),A[x]=f[x]);for(v=0;v<E;v++)T=$l(n,lm),T.stagger=0,U&&(T.easeReverse=U),A&&jr(T,A),S=y[v],T.duration=+_a(c,us(a),v,S,y),T.delay=(+_a(h,us(a),v,S,y)||0)-a._delay,!f&&E===1&&T.delay&&(a._delay=h=T.delay,a._start+=h,T.delay=0),w.to(S,T,L?L(v,S,y):0),w._ease=de.none;w.duration()?c=h=0:a.timeline=0}else if(m){ma(hn(w.vars.defaults,{ease:"none"})),w._ease=_r(m.ease||n.ease||"none");var D=0,W,I,G;if(Pi(m))m.forEach(function(B){return w.to(y,B,">")}),w.duration();else{T={};for(x in m)x==="ease"||x==="easeEach"||yx(x,m[x],T,m.easeEach);for(x in T)for(W=T[x].sort(function(B,N){return B.t-N.t}),D=0,v=0;v<W.length;v++)I=W[v],G={ease:I.e,duration:(I.t-(v?W[v-1].t:0))/100*c},G[x]=I.v,w.to(y,G,D),D+=G.duration;w.duration()<c&&w.to({},{duration:c-w.duration()})}}c||a.duration(c=w.duration())}else a.timeline=0;return u===!0&&!rf&&(Bs=us(a),ke.killTweensOf(y),Bs=0),Zn(g,us(a),r),n.reversed&&a.reverse(),n.paused&&a.paused(!0),(d||!c&&!m&&a._start===ze(g._time)&&tn(d)&&$0(us(a))&&g.data!=="nested")&&(a._tTime=-we,a.render(Math.max(0,-h)||0)),p&&Zp(us(a),p),a}var e=t.prototype;return e.render=function(n,r,o){var a=this._time,l=this._tDur,c=this._dur,h=n<0,d=n>l-we&&!h?l:n<we?0:n,f,u,m,_,p,g,y,w;if(!c)Q0(this,n,r,o);else if(d!==this._tTime||!n||o||!this._initted&&this._tTime||this._startAt&&this._zTime<0!==h||this._lazy){if(f=d,w=this.timeline,this._repeat){if(_=c+this._rDelay,this._repeat<-1&&h)return this.totalTime(_*100+n,r,o);if(f=ze(d%_),d===l?(m=this._repeat,f=c):(p=ze(d/_),m=~~p,m&&m===p?(f=c,m--):f>c&&(f=c)),g=this._yoyo&&m&1,g&&(f=c-f),p=to(this._tTime,_),f===a&&!o&&this._initted&&m===p)return this._tTime=d,this;m!==p&&this.vars.repeatRefresh&&!g&&!this._lock&&f!==_&&this._initted&&(this._lock=o=1,this.render(ze(_*m),!0).invalidate()._lock=0)}if(!this._initted){if(Jp(this,h?n:f,o,r,d))return this._tTime=0,this;if(a!==this._time&&!(o&&this.vars.repeatRefresh&&m!==p))return this;if(c!==this._dur)return this.render(n,r,o)}if(this._rEase){var v=f<a;if(v!==this._inv){var T=v?a:c-a;this._inv=v,this._from&&(this.ratio=1-this.ratio),this._invRatio=this.ratio,this._invTime=a,this._invRecip=T?(v?-1:1)/T:0,this._invScale=v?-this.ratio:1-this.ratio,this._invEase=v?this._rEase:this._ease}this.ratio=y=this._invRatio+this._invScale*this._invEase((f-this._invTime)*this._invRecip)}else this.ratio=y=this._ease(f/c);if(this._from&&(this.ratio=y=1-y),this._tTime=d,this._time=f,!this._act&&this._ts&&(this._act=1,this._lazy=0),!a&&d&&!r&&!p&&(ln(this,"onStart"),this._tTime!==d))return this;for(u=this._pt;u;)u.r(y,u.d),u=u._next;w&&w.render(n<0?n:w._dur*w._ease(f/this._dur),r,o)||this._startAt&&(this._zTime=n),this._onUpdate&&!r&&(h&&ju(this,n,r,o),ln(this,"onUpdate")),this._repeat&&m!==p&&this.vars.onRepeat&&!r&&this.parent&&ln(this,"onRepeat"),(d===this._tDur||!d)&&this._tTime===d&&(h&&!this._onUpdate&&ju(this,n,!0,!0),(n||!c)&&(d===this._tDur&&this._ts>0||!d&&this._ts<0)&&Hs(this,1),!r&&!(h&&!a)&&(d||a||g)&&(ln(this,d===l?"onComplete":"onReverseComplete",!0),this._prom&&!(d<l&&this.timeScale()>0)&&this._prom()))}return this},e.targets=function(){return this._targets},e.invalidate=function(n){return(!n||!this.vars.runBackwards)&&(this._startAt=0),this._pt=this._op=this._onUpdate=this._lazy=this.ratio=0,this._ptLookup=[],this.timeline&&this.timeline.invalidate(n),s.prototype.invalidate.call(this,n)},e.resetTo=function(n,r,o,a,l){Sa||ji.wake(),this._ts||this.play();var c=Math.min(this._dur,(this._dp._time-this._start)*this._ts),h;return this._initted||vf(this,c),h=this._ease(c/this._dur),xx(this,n,r,o,a,h,c,l)?this.resetTo(n,r,o,a,1):(rc(this,0),this.parent||Yp(this._dp,this,"_first","_last",this._dp._sort?"_start":0),this.render(0))},e.kill=function(n,r){if(r===void 0&&(r="all"),!n&&(!r||r==="all"))return this._lazy=this._pt=0,this.parent?da(this):this.scrollTrigger&&this.scrollTrigger.kill(!!_i),this;if(this.timeline){var o=this.timeline.totalDuration();return this.timeline.killTweensOf(n,r,Bs&&Bs.vars.overwrite!==!0)._first||da(this),this.parent&&o!==this.timeline.totalDuration()&&eo(this,this._dur*this.timeline._tDur/o,0,1),this}var a=this._targets,l=n?Tn(n):a,c=this._ptLookup,h=this._pt,d,f,u,m,_,p,g;if((!r||r==="all")&&Z0(a,l))return r==="all"&&(this._pt=0),da(this);for(d=this._op=this._op||[],r!=="all"&&(si(r)&&(_={},Gi(r,function(y){return _[y]=1}),r=_),r=vx(a,r)),g=a.length;g--;)if(~l.indexOf(a[g])){f=c[g],r==="all"?(d[g]=r,m=f,u={}):(u=d[g]=d[g]||{},m=r);for(_ in m)p=f&&f[_],p&&((!("kill"in p.d)||p.d.kill(_)===!0)&&nc(this,p,"_pt"),delete f[_]),u!=="all"&&(u[_]=1)}return this._initted&&!this._pt&&h&&da(this),this},t.to=function(n,r){return new t(n,r,arguments[2])},t.from=function(n,r){return ga(1,arguments)},t.delayedCall=function(n,r,o,a){return new t(r,0,{immediateRender:!1,lazy:!1,overwrite:!1,delay:n,onComplete:r,onReverseComplete:r,onCompleteParams:o,onReverseCompleteParams:o,callbackScope:a})},t.fromTo=function(n,r,o){return ga(2,arguments)},t.set=function(n,r){return r.duration=0,r.repeatDelay||(r.repeat=0),new t(n,r)},t.killTweensOf=function(n,r,o){return ke.killTweensOf(n,r,o)},t}(Ma);hn(Ze.prototype,{_targets:[],_lazy:0,_startAt:0,_op:0,_onInit:0});Gi("staggerTo,staggerFrom,staggerFromTo",function(s){Ze[s]=function(){var t=new Ri,e=tf.call(arguments,0);return e.splice(s==="staggerFromTo"?5:4,0,0),t[s].apply(t,e)}});var yf=function(t,e,i){return t[e]=i},cm=function(t,e,i){return t[e](i)},Sx=function(t,e,i,n){return t[e](n.fp,i)},Mx=function(t,e,i){return t.setAttribute(e,i)},oc=function(t,e){return We(t[e])?cm:ec(t[e])&&t.setAttribute?Mx:yf},hm=function(t,e){return e.set(e.t,e.p,Math.round((e.s+e.c*t)*1e6)/1e6,e)},bx=function(t,e){return e.set(e.t,e.p,!!(e.s+e.c*t),e)},Sf=function(t,e){var i=e._pt,n="";if(!t&&e.b)n=e.b;else if(t===1&&e.e)n=e.e;else{for(;i;)n=i.p+(i.m?i.m(i.s+i.c*t):Math.round((i.s+i.c*t)*1e4)/1e4)+n,i=i._next;n+=e.c}e.set(e.t,e.p,n,e)},Mf=function(t,e){for(var i=e._pt;i;)i.r(t,i.d),i=i._next},Tx=function(t,e,i,n){for(var r=this._pt,o;r;)o=r._next,r.p===n&&r.modifier(t,e,i),r=o},wx=function(t){for(var e=this._pt,i,n;e;)n=e._next,e.p===t&&!e.op||e.op===t?nc(this,e,"_pt"):e.dep||(i=1),e=n;return!i},Ex=function(t,e,i,n){n.mSet(t,e,n.m.call(n.tween,i,n.mt),n)},bf=function(t){for(var e=t._pt,i,n,r,o;e;){for(i=e._next,n=r;n&&n.pr>e.pr;)n=n._next;(e._prev=n?n._prev:o)?e._prev._next=e:r=e,(e._next=n)?n._prev=e:o=e,e=i}t._pt=r},Vi=function(){function s(e,i,n,r,o,a,l,c,h){this.t=i,this.s=r,this.c=o,this.p=n,this.r=a||hm,this.d=l||this,this.set=c||yf,this.pr=h||0,this._next=e,e&&(e._prev=this)}var t=s.prototype;return t.modifier=function(i,n,r){this.mSet=this.mSet||this.set,this.set=Ex,this.m=i,this.mt=r,this.tween=n},s}();Gi(uf+"parent,duration,ease,delay,overwrite,runBackwards,startAt,yoyo,immediateRender,repeat,repeatDelay,data,paused,reversed,lazy,callbackScope,stringFilter,id,yoyoEase,stagger,inherit,repeatRefresh,keyframes,autoRevert,scrollTrigger,easeReverse",function(s){return hf[s]=1});cn.TweenMax=cn.TweenLite=Ze;cn.TimelineLite=cn.TimelineMax=Ri;ke=new Ri({sortChildren:!1,defaults:xa,autoRemoveChildren:!0,id:"root",smoothChildTiming:!0});en.stringFilter=mf;var xr=[],ql={},Ax=[],Up=0,Cx=0,Zu=function(t){return(ql[t]||Ax).map(function(e){return e()})},ba=function(){var t=Date.now(),e=[];t-Up>2&&(Zu("matchMediaInit"),xr.forEach(function(i){var n=i.queries,r=i.conditions,o,a,l,c;for(a in n)o=qn.matchMedia(n[a]).matches,o&&(l=1),o!==r[a]&&(r[a]=o,c=1);c&&(i.revert(),l&&e.push(i))}),Zu("matchMediaRevert"),e.forEach(function(i){return i.onMatch(i,function(n){return i.add(null,n)})}),Up=t,Zu("matchMedia"))},um=function(){function s(e,i){this.selector=i&&ef(i),this.data=[],this._r=[],this.isReverted=!1,this.id=Cx++,e&&this.add(e)}var t=s.prototype;return t.add=function(i,n,r){We(i)&&(r=n,n=i,i=We);var o=this,a=function(){var c=Fe,h=o.selector,d;return c&&c!==o&&c.data.push(o),r&&(o.selector=ef(r)),Fe=o,d=n.apply(o,arguments),We(d)&&o._r.push(d),Fe=c,o.selector=h,o.isReverted=!1,d};return o.last=a,i===We?a(o,function(l){return o.add(null,l)}):i?o[i]=a:a},t.ignore=function(i){var n=Fe;Fe=null,i(this),Fe=n},t.getTweens=function(){var i=[];return this.data.forEach(function(n){return n instanceof s?i.push.apply(i,n.getTweens()):n instanceof Ze&&!(n.parent&&n.parent.data==="nested")&&i.push(n)}),i},t.clear=function(){this._r.length=this.data.length=0},t.kill=function(i,n){var r=this;if(i?function(){for(var a=r.getTweens(),l=r.data.length,c;l--;)c=r.data[l],c.data==="isFlip"&&(c.revert(),c.getChildren(!0,!0,!1).forEach(function(h){return a.splice(a.indexOf(h),1)}));for(a.map(function(h){return{g:h._dur||h._delay||h._sat&&!h._sat.vars.immediateRender?h.globalTime(0):-1/0,t:h}}).sort(function(h,d){return d.g-h.g||-1/0}).forEach(function(h){return h.t.revert(i)}),l=r.data.length;l--;)c=r.data[l],c instanceof Ri?c.data!=="nested"&&(c.scrollTrigger&&c.scrollTrigger.revert(),c.kill()):!(c instanceof Ze)&&c.revert&&c.revert(i);r._r.forEach(function(h){return h(i,r)}),r.isReverted=!0}():this.data.forEach(function(a){return a.kill&&a.kill()}),this.clear(),n){for(var o=xr.length;o--;)xr[o].id===this.id&&xr.splice(o,1);this._mqs&&this._mqs.forEach(function(a){return a.removeListener?a.removeListener(ba):a.removeEventListener("change",ba)}),this._mqs=null}},t.revert=function(i){this.kill(i||{})},s}(),Rx=function(){function s(e){this.contexts=[],this.scope=e,Fe&&Fe.data.push(this)}var t=s.prototype;return t.add=function(i,n,r){Jn(i)||(i={matches:i});var o=new um(0,r||this.scope),a=o.conditions={},l,c,h;Fe&&!o.selector&&(o.selector=Fe.selector),this.contexts.push(o),n=o.add("onMatch",n),o.queries=i;for(c in i)c==="all"?h=1:(l=qn.matchMedia(i[c]),l&&(xr.indexOf(o)<0&&xr.push(o),(a[c]=l.matches)&&(h=1),l.addListener?l.addListener(ba):l.addEventListener("change",ba),(o._mqs||(o._mqs=[])).push(l)));return h&&n(o,function(d){return o.add(null,d)}),this},t.revert=function(i){this.kill(i||{})},t.kill=function(i){this.contexts.forEach(function(n){return n.kill(i,!0)})},s}(),tc={registerPlugin:function(){for(var t=arguments.length,e=new Array(t),i=0;i<t;i++)e[i]=arguments[i];e.forEach(function(n){return sm(n)})},timeline:function(t){return new Ri(t)},getTweensOf:function(t,e){return ke.getTweensOf(t,e)},getProperty:function(t,e,i,n){si(t)&&(t=Tn(t)[0]);var r=ks(t||{}).get,o=i?Xp:Wp;return i==="native"&&(i=""),t&&(e?o((Qi[e]&&Qi[e].get||r)(t,e,i,n)):function(a,l,c){return o((Qi[a]&&Qi[a].get||r)(t,a,l,c))})},quickSetter:function(t,e,i){if(t=Tn(t),t.length>1){var n=t.map(function(h){return Ii.quickSetter(h,e,i)}),r=n.length;return function(h){for(var d=r;d--;)n[d](h)}}t=t[0]||{};var o=Qi[e],a=ks(t),l=a.harness&&(a.harness.aliases||{})[e]||e,c=o?function(h){var d=new o;Qr._pt=0,d.init(t,i?h+i:h,Qr,0,[t]),d.render(1,d),Qr._pt&&Mf(1,Qr)}:a.set(t,l);return o?c:function(h){return c(t,l,i?h+i:h,a,1)}},quickTo:function(t,e,i){var n,r=Ii.to(t,hn((n={},n[e]="+=0.1",n.paused=!0,n.stagger=0,n),i||{})),o=function(l,c,h){return r.resetTo(e,l,c,h)};return o.tween=r,o},isTweening:function(t){return ke.getTweensOf(t,!0).length>0},defaults:function(t){return t&&t.ease&&(t.ease=_r(t.ease,xa.ease)),Pp(xa,t||{})},config:function(t){return Pp(en,t||{})},registerEffect:function(t){var e=t.name,i=t.effect,n=t.plugins,r=t.defaults,o=t.extendTimeline;(n||"").split(",").forEach(function(a){return a&&!Qi[a]&&!cn[a]&&va(e+" effect requires "+a+" plugin.")}),Wu[e]=function(a,l,c){return i(Tn(a),hn(l||{},r),c)},o&&(Ri.prototype[e]=function(a,l,c){return this.add(Wu[e](a,Jn(l)?l:(c=l)&&{},this),c)})},registerEase:function(t,e){de[t]=_r(e)},parseEase:function(t,e){return arguments.length?_r(t,e):de},getById:function(t){return ke.getById(t)},exportRoot:function(t,e){t===void 0&&(t={});var i=new Ri(t),n,r;for(i.smoothChildTiming=tn(t.smoothChildTiming),ke.remove(i),i._dp=0,i._time=i._tTime=ke._time,n=ke._first;n;)r=n._next,(e||!(!n._dur&&n instanceof Ze&&n.vars.onComplete===n._targets[0]))&&Zn(i,n,n._start-n._delay),n=r;return Zn(ke,i,0),i},context:function(t,e){return t?new um(t,e):Fe},matchMedia:function(t){return new Rx(t)},matchMediaRefresh:function(){return xr.forEach(function(t){var e=t.conditions,i,n;for(n in e)e[n]&&(e[n]=!1,i=1);i&&t.revert()})||ba()},addEventListener:function(t,e){var i=ql[t]||(ql[t]=[]);~i.indexOf(e)||i.push(e)},removeEventListener:function(t,e){var i=ql[t],n=i&&i.indexOf(e);n>=0&&i.splice(n,1)},utils:{wrap:ox,wrapYoyo:ax,distribute:Qp,random:tm,snap:jp,normalize:rx,getUnit:xi,clamp:ex,splitColor:rm,toArray:Tn,selector:ef,mapRange:im,pipe:nx,unitize:sx,interpolate:lx,shuffle:Kp},install:kp,effects:Wu,ticker:ji,updateRoot:Ri.updateRoot,plugins:Qi,globalTimeline:ke,core:{PropTween:Vi,globals:Hp,Tween:Ze,Timeline:Ri,Animation:Ma,getCache:ks,_removeLinkedListItem:nc,reverting:function(){return _i},context:function(t){return t&&Fe&&(Fe.data.push(t),t._ctx=Fe),Fe},suppressOverwrites:function(t){return rf=t}}};Gi("to,from,fromTo,delayedCall,set,killTweensOf",function(s){return tc[s]=Ze[s]});ji.add(Ri.updateRoot);Qr=tc.to({},{duration:0});var Px=function(t,e){for(var i=t._pt;i&&i.p!==e&&i.op!==e&&i.fp!==e;)i=i._next;return i},Ix=function(t,e){var i=t._targets,n,r,o;for(n in e)for(r=i.length;r--;)o=t._ptLookup[r][n],o&&(o=o.d)&&(o._pt&&(o=Px(o,n)),o&&o.modifier&&o.modifier(e[n],t,i[r],n))},Ju=function(t,e){return{name:t,headless:1,rawVars:1,init:function(n,r,o){o._onInit=function(a){var l,c;if(si(r)&&(l={},Gi(r,function(h){return l[h]=1}),r=l),e){l={};for(c in r)l[c]=e(r[c]);r=l}Ix(a,r)}}}},Ii=tc.registerPlugin({name:"attr",init:function(t,e,i,n,r){var o,a,l;this.tween=i;for(o in e)l=t.getAttribute(o)||"",a=this.add(t,"setAttribute",(l||0)+"",e[o],n,r,0,0,o),a.op=o,a.b=l,this._props.push(o)},render:function(t,e){for(var i=e._pt;i;)_i?i.set(i.t,i.p,i.b,i):i.r(t,i.d),i=i._next}},{name:"endArray",headless:1,init:function(t,e){for(var i=e.length;i--;)this.add(t,i,t[i]||0,e[i],0,0,0,0,0,1)}},Ju("roundProps",nf),Ju("modifiers"),Ju("snap",jp))||tc;Ze.version=Ri.version=Ii.version="3.15.1";zp=1;of()&&io();var Lx=de.Power0,Dx=de.Power1,Nx=de.Power2,Ux=de.Power3,Fx=de.Power4,Ox=de.Linear,Bx=de.Quad,zx=de.Cubic,kx=de.Quart,Hx=de.Quint,Gx=de.Strong,Vx=de.Elastic,Wx=de.Back,Xx=de.SteppedEase,Yx=de.Bounce,qx=de.Sine,Zx=de.Expo,Jx=de.Circ;var fm,Vs,ro,Rf,wr,$x,dm,Pf,Kx=function(){return typeof window<"u"},ms={},Tr=180/Math.PI,oo=Math.PI/180,so=Math.atan2,pm=1e8,If=/([A-Z])/g,Qx=/(left|right|width|margin|padding|x)/i,jx=/[\s,\(]\S/,$n={autoAlpha:"opacity,visibility",scale:"scaleX,scaleY",alpha:"opacity"},wf=function(t,e){return e.set(e.t,e.p,Math.round((e.s+e.c*t)*1e4)/1e4+e.u,e)},tv=function(t,e){return e.set(e.t,e.p,t===1?e.e:Math.round((e.s+e.c*t)*1e4)/1e4+e.u,e)},ev=function(t,e){return e.set(e.t,e.p,t?Math.round((e.s+e.c*t)*1e4)/1e4+e.u:e.b,e)},iv=function(t,e){return e.set(e.t,e.p,t===1?e.e:t?Math.round((e.s+e.c*t)*1e4)/1e4+e.u:e.b,e)},nv=function(t,e){var i=e.s+e.c*t;e.set(e.t,e.p,~~(i+(i<0?-.5:.5))+e.u,e)},Mm=function(t,e){return e.set(e.t,e.p,t?e.e:e.b,e)},bm=function(t,e){return e.set(e.t,e.p,t!==1?e.b:e.e,e)},sv=function(t,e,i){return t.style[e]=i},rv=function(t,e,i){return t.style.setProperty(e,i)},ov=function(t,e,i){return t._gsap[e]=i},av=function(t,e,i){return t._gsap.scaleX=t._gsap.scaleY=i},lv=function(t,e,i,n,r){var o=t._gsap;o.scaleX=o.scaleY=i,o.renderTransform(r,o)},cv=function(t,e,i,n,r){var o=t._gsap;o[e]=i,o.renderTransform(r,o)},He="transform",nn=He+"Origin",hv=function s(t,e){var i=this,n=this.target,r=n.style,o=n._gsap;if(t in ms&&r){if(this.tfm=this.tfm||{},t!=="transform")t=$n[t]||t,~t.indexOf(",")?t.split(",").forEach(function(a){return i.tfm[a]=ps(n,a)}):this.tfm[t]=o.x?o[t]:ps(n,t),t===nn&&(this.tfm.zOrigin=o.zOrigin);else return $n.transform.split(",").forEach(function(a){return s.call(i,a,e)});if(this.props.indexOf(He)>=0)return;o.svg&&(this.svgo=n.getAttribute("data-svg-origin"),this.props.push(nn,e,"")),t=He}(r||e)&&this.props.push(t,e,r[t])},Tm=function(t){t.translate&&(t.removeProperty("translate"),t.removeProperty("scale"),t.removeProperty("rotate"))},uv=function(){var t=this.props,e=this.target,i=e.style,n=e._gsap,r,o;for(r=0;r<t.length;r+=3)t[r+1]?t[r+1]===2?e[t[r]](t[r+2]):e[t[r]]=t[r+2]:t[r+2]?i[t[r]]=t[r+2]:i.removeProperty(t[r].substr(0,2)==="--"?t[r]:t[r].replace(If,"-$1").toLowerCase());if(this.tfm){for(o in this.tfm)n[o]=this.tfm[o];n.svg&&(n.renderTransform(),e.setAttribute("data-svg-origin",this.svgo||"")),r=Pf(),(!r||!r.isStart)&&!i[He]&&(Tm(i),n.zOrigin&&i[nn]&&(i[nn]+=" "+n.zOrigin+"px",n.zOrigin=0,n.renderTransform()),n.uncache=1)}},wm=function(t,e){var i={target:t,props:[],revert:uv,save:hv};return t._gsap||Ii.core.getCache(t),e&&t.style&&t.nodeType&&e.split(",").forEach(function(n){return i.save(n)}),i},Em,Ef=function(t,e){var i=Vs.createElementNS?Vs.createElementNS((e||"http://www.w3.org/1999/xhtml").replace(/^https/,"http"),t):Vs.createElement(t);return i&&i.style?i:Vs.createElement(t)},un=function s(t,e,i){var n=getComputedStyle(t);return n[e]||n.getPropertyValue(e.replace(If,"-$1").toLowerCase())||n.getPropertyValue(e)||!i&&s(t,ao(e)||e,1)||""},mm="O,Moz,ms,Ms,Webkit".split(","),ao=function(t,e,i){var n=e||wr,r=n.style,o=5;if(t in r&&!i)return t;for(t=t.charAt(0).toUpperCase()+t.substr(1);o--&&!(mm[o]+t in r););return o<0?null:(o===3?"ms":o>=0?mm[o]:"")+t},Af=function(){Kx()&&window.document&&(fm=window,Vs=fm.document,ro=Vs.documentElement,wr=Ef("div")||{style:{}},$x=Ef("div"),He=ao(He),nn=He+"Origin",wr.style.cssText="border-width:0;line-height:0;position:absolute;padding:0",Em=!!ao("perspective"),Pf=Ii.core.reverting,Rf=1)},gm=function(t){var e=t.ownerSVGElement,i=Ef("svg",e&&e.getAttribute("xmlns")||"http://www.w3.org/2000/svg"),n=t.cloneNode(!0),r;n.style.display="block",i.appendChild(n),ro.appendChild(i);try{r=n.getBBox()}catch{}return i.removeChild(n),ro.removeChild(i),r},_m=function(t,e){for(var i=e.length;i--;)if(t.hasAttribute(e[i]))return t.getAttribute(e[i])},Am=function(t){var e,i;try{e=t.getBBox()}catch{e=gm(t),i=1}return e&&(e.width||e.height)||i||(e=gm(t)),e&&!e.width&&!e.x&&!e.y?{x:+_m(t,["x","cx","x1"])||0,y:+_m(t,["y","cy","y1"])||0,width:0,height:0}:e},Cm=function(t){return!!(t.getCTM&&(!t.parentNode||t.ownerSVGElement)&&Am(t))},Xs=function(t,e){if(e){var i=t.style,n;e in ms&&e!==nn&&(e=He),i.removeProperty?(n=e.substr(0,2),(n==="ms"||e.substr(0,6)==="webkit")&&(e="-"+e),i.removeProperty(n==="--"?e:e.replace(If,"-$1").toLowerCase())):i.removeAttribute(e)}},Ws=function(t,e,i,n,r,o){var a=new Vi(t._pt,e,i,0,1,o?bm:Mm);return t._pt=a,a.b=n,a.e=r,t._props.push(i),a},xm={deg:1,rad:1,turn:1},fv={grid:1,flex:1},Ys=function s(t,e,i,n){var r=parseFloat(i)||0,o=(i+"").trim().substr((r+"").length)||"px",a=wr.style,l=Qx.test(e),c=t.tagName.toLowerCase()==="svg",h=(c?"client":"offset")+(l?"Width":"Height"),d=100,f=n==="px",u=n==="%",m,_,p,g;if(n===o||!r||xm[n]||xm[o])return r;if(o!=="px"&&!f&&(r=s(t,e,i,"px")),g=t.getCTM&&Cm(t),(u||o==="%")&&(ms[e]||~e.indexOf("adius")))return m=g?t.getBBox()[l?"width":"height"]:t[h],Xe(u?r/m*d:r/100*m);if(a[l?"width":"height"]=d+(f?o:n),_=n!=="rem"&&~e.indexOf("adius")||n==="em"&&t.appendChild&&!c?t:t.parentNode,g&&(_=(t.ownerSVGElement||{}).parentNode),(!_||_===Vs||!_.appendChild)&&(_=Vs.body),p=_._gsap,p&&u&&p.width&&l&&p.time===ji.time&&!p.uncache)return Xe(r/p.width*d);if(u&&(e==="height"||e==="width")){var y=t.style[e];t.style[e]=d+n,m=t[h],y?t.style[e]=y:Xs(t,e)}else(u||o==="%")&&!fv[un(_,"display")]&&(a.position=un(t,"position")),_===t&&(a.position="static"),_.appendChild(wr),m=wr[h],_.removeChild(wr),a.position="absolute";return l&&u&&(p=ks(_),p.time=ji.time,p.width=_[h]),Xe(f?m*r/d:m&&r?d/m*r:0)},ps=function(t,e,i,n){var r;return Rf||Af(),e in $n&&e!=="transform"&&(e=$n[e],~e.indexOf(",")&&(e=e.split(",")[0])),ms[e]&&e!=="transform"?(r=Aa(t,n),r=e!=="transformOrigin"?r[e]:r.svg?r.origin:lc(un(t,nn))+" "+r.zOrigin+"px"):(r=t.style[e],(!r||r==="auto"||n||~(r+"").indexOf("calc("))&&(r=ac[e]&&ac[e](t,e,i)||un(t,e)||df(t,e)||(e==="opacity"?1:0))),i&&!~(r+"").trim().indexOf(" ")?Ys(t,e,r,i)+i:r},dv=function(t,e,i,n){if(!i||i==="none"){var r=ao(e,t,1),o=r&&un(t,r,1);o&&o!==i?(e=r,i=o):e==="borderColor"&&(i=un(t,"borderTopColor"))}var a=new Vi(this._pt,t.style,e,0,1,Sf),l=0,c=0,h,d,f,u,m,_,p,g,y,w,v,T;if(a.b=i,a.e=n,i+="",n+="",n.substring(0,6)==="var(--"&&(n=un(t,n.substring(4,n.indexOf(")")))),n==="auto"&&(_=t.style[e],t.style[e]=n,n=un(t,e)||n,_?t.style[e]=_:Xs(t,e)),h=[i,n],mf(h),i=h[0],n=h[1],f=i.match(vr)||[],T=n.match(vr)||[],T.length){for(;d=vr.exec(n);)p=d[0],y=n.substring(l,d.index),m?m=(m+1)%5:(y.substr(-5)==="rgba("||y.substr(-5)==="hsla(")&&(m=1),p!==(_=f[c++]||"")&&(u=parseFloat(_)||0,v=_.substr((u+"").length),p.charAt(1)==="="&&(p=yr(u,p)+v),g=parseFloat(p),w=p.substr((g+"").length),l=vr.lastIndex-w.length,w||(w=w||en.units[e]||v,l===n.length&&(n+=w,a.e+=w)),v!==w&&(u=Ys(t,e,_,w)||0),a._pt={_next:a._pt,p:y||c===1?y:",",s:u,c:g-u,m:m&&m<4||e==="zIndex"?Math.round:0});a.c=l<n.length?n.substring(l,n.length):""}else a.r=e==="display"&&n==="none"?bm:Mm;return lf.test(n)&&(a.e=0),this._pt=a,a},vm={top:"0%",bottom:"100%",left:"0%",right:"100%",center:"50%"},pv=function(t){var e=t.split(" "),i=e[0],n=e[1]||"50%";return(i==="top"||i==="bottom"||n==="left"||n==="right")&&(t=i,i=n,n=t),e[0]=vm[i]||i,e[1]=vm[n]||n,e.join(" ")},mv=function(t,e){if(e.tween&&e.tween._time===e.tween._dur){var i=e.t,n=i.style,r=e.u,o=i._gsap,a,l,c;if(r==="all"||r===!0)n.cssText="",l=1;else for(r=r.split(","),c=r.length;--c>-1;)a=r[c],ms[a]&&(l=1,a=a==="transformOrigin"?nn:He),Xs(i,a);l&&(Xs(i,He),o&&(o.svg&&i.removeAttribute("transform"),n.scale=n.rotate=n.translate="none",Aa(i,1),o.uncache=1,Tm(n)))}},ac={clearProps:function(t,e,i,n,r){if(r.data!=="isFromStart"){var o=t._pt=new Vi(t._pt,e,i,0,0,mv);return o.u=n,o.pr=-10,o.tween=r,t._props.push(i),1}}},Ea=[1,0,0,1,0,0],Rm={},Pm=function(t){return t==="matrix(1, 0, 0, 1, 0, 0)"||t==="none"||!t},ym=function(t){var e=un(t,He);return Pm(e)?Ea:e.substr(7).match(af).map(Xe)},Lf=function(t,e){var i=t._gsap||ks(t),n=t.style,r=ym(t),o,a,l,c;return i.svg&&t.getAttribute("transform")?(l=t.transform.baseVal.consolidate().matrix,r=[l.a,l.b,l.c,l.d,l.e,l.f],r.join(",")==="1,0,0,1,0,0"?Ea:r):(r===Ea&&!t.offsetParent&&t!==ro&&!i.svg&&(l=n.display,n.display="block",o=t.parentNode,(!o||!t.offsetParent&&!t.getBoundingClientRect().width)&&(c=1,a=t.nextElementSibling,ro.appendChild(t)),r=ym(t),l?n.display=l:Xs(t,"display"),c&&(a?o.insertBefore(t,a):o?o.appendChild(t):ro.removeChild(t))),e&&r.length>6?[r[0],r[1],r[4],r[5],r[12],r[13]]:r)},Cf=function(t,e,i,n,r,o){var a=t._gsap,l=r||Lf(t,!0),c=a.xOrigin||0,h=a.yOrigin||0,d=a.xOffset||0,f=a.yOffset||0,u=l[0],m=l[1],_=l[2],p=l[3],g=l[4],y=l[5],w=e.split(" "),v=parseFloat(w[0])||0,T=parseFloat(w[1])||0,E,x,S,L;i?l!==Ea&&(x=u*p-m*_)&&(S=v*(p/x)+T*(-_/x)+(_*y-p*g)/x,L=v*(-m/x)+T*(u/x)-(u*y-m*g)/x,v=S,T=L):(E=Am(t),v=E.x+(~w[0].indexOf("%")?v/100*E.width:v),T=E.y+(~(w[1]||w[0]).indexOf("%")?T/100*E.height:T)),n||n!==!1&&a.smooth?(g=v-c,y=T-h,a.xOffset=d+(g*u+y*_)-g,a.yOffset=f+(g*m+y*p)-y):a.xOffset=a.yOffset=0,a.xOrigin=v,a.yOrigin=T,a.smooth=!!n,a.origin=e,a.originIsAbsolute=!!i,t.style[nn]="0px 0px",o&&(Ws(o,a,"xOrigin",c,v),Ws(o,a,"yOrigin",h,T),Ws(o,a,"xOffset",d,a.xOffset),Ws(o,a,"yOffset",f,a.yOffset)),t.setAttribute("data-svg-origin",v+" "+T)},Aa=function(t,e){var i=t._gsap||new gf(t);if("x"in i&&!e&&!i.uncache)return i;var n=t.style,r=i.scaleX<0,o="px",a="deg",l=getComputedStyle(t),c=un(t,nn)||"0",h,d,f,u,m,_,p,g,y,w,v,T,E,x,S,L,A,U,D,W,I,G,B,N,V,F,C,Z,lt,vt,k,at;return h=d=f=_=p=g=y=w=v=0,u=m=1,i.svg=!!(t.getCTM&&Cm(t)),l.translate&&((l.translate!=="none"||l.scale!=="none"||l.rotate!=="none")&&(n[He]=(l.translate!=="none"?"translate3d("+(l.translate+" 0 0").split(" ").slice(0,3).join(", ")+") ":"")+(l.rotate!=="none"?"rotate("+l.rotate+") ":"")+(l.scale!=="none"?"scale("+l.scale.split(" ").join(",")+") ":"")+(l[He]!=="none"?l[He]:"")),n.scale=n.rotate=n.translate="none"),x=Lf(t,i.svg),i.svg&&(i.uncache?(V=t.getBBox(),c=i.xOrigin-V.x+"px "+(i.yOrigin-V.y)+"px",N=""):N=!e&&t.getAttribute("data-svg-origin"),Cf(t,N||c,!!N||i.originIsAbsolute,i.smooth!==!1,x)),T=i.xOrigin||0,E=i.yOrigin||0,x!==Ea&&(U=x[0],D=x[1],W=x[2],I=x[3],h=G=x[4],d=B=x[5],x.length===6?(u=Math.sqrt(U*U+D*D),m=Math.sqrt(I*I+W*W),_=U||D?so(D,U)*Tr:0,y=W||I?so(W,I)*Tr+_:0,y&&(m*=Math.abs(Math.cos(y*oo))),i.svg&&(h-=T-(T*U+E*W),d-=E-(T*D+E*I))):(at=x[6],vt=x[7],C=x[8],Z=x[9],lt=x[10],k=x[11],h=x[12],d=x[13],f=x[14],S=so(at,lt),p=S*Tr,S&&(L=Math.cos(-S),A=Math.sin(-S),N=G*L+C*A,V=B*L+Z*A,F=at*L+lt*A,C=G*-A+C*L,Z=B*-A+Z*L,lt=at*-A+lt*L,k=vt*-A+k*L,G=N,B=V,at=F),S=so(-W,lt),g=S*Tr,S&&(L=Math.cos(-S),A=Math.sin(-S),N=U*L-C*A,V=D*L-Z*A,F=W*L-lt*A,k=I*A+k*L,U=N,D=V,W=F),S=so(D,U),_=S*Tr,S&&(L=Math.cos(S),A=Math.sin(S),N=U*L+D*A,V=G*L+B*A,D=D*L-U*A,B=B*L-G*A,U=N,G=V),p&&Math.abs(p)+Math.abs(_)>359.9&&(p=_=0,g=180-g),u=Xe(Math.sqrt(U*U+D*D+W*W)),m=Xe(Math.sqrt(B*B+at*at)),S=so(G,B),y=Math.abs(S)>2e-4?S*Tr:0,v=k?1/(k<0?-k:k):0),i.svg&&(N=t.getAttribute("transform"),i.forceCSS=t.setAttribute("transform","")||!Pm(un(t,He)),N&&t.setAttribute("transform",N))),Math.abs(y)>90&&Math.abs(y)<270&&(r?(u*=-1,y+=_<=0?180:-180,_+=_<=0?180:-180):(m*=-1,y+=y<=0?180:-180)),e=e||i.uncache,i.x=h-((i.xPercent=h&&(!e&&i.xPercent||(Math.round(t.offsetWidth/2)===Math.round(-h)?-50:0)))?t.offsetWidth*i.xPercent/100:0)+o,i.y=d-((i.yPercent=d&&(!e&&i.yPercent||(Math.round(t.offsetHeight/2)===Math.round(-d)?-50:0)))?t.offsetHeight*i.yPercent/100:0)+o,i.z=f+o,i.scaleX=Xe(u),i.scaleY=Xe(m),i.rotation=Xe(_)+a,i.rotationX=Xe(p)+a,i.rotationY=Xe(g)+a,i.skewX=y+a,i.skewY=w+a,i.transformPerspective=v+o,(i.zOrigin=parseFloat(c.split(" ")[2])||!e&&i.zOrigin||0)&&(n[nn]=lc(c)),i.xOffset=i.yOffset=0,i.force3D=en.force3D,i.renderTransform=i.svg?_v:Em?Im:gv,i.uncache=0,i},lc=function(t){return(t=t.split(" "))[0]+" "+t[1]},Tf=function(t,e,i){var n=xi(e);return Xe(parseFloat(e)+parseFloat(Ys(t,"x",i+"px",n)))+n},gv=function(t,e){e.z="0px",e.rotationY=e.rotationX="0deg",e.force3D=0,Im(t,e)},Mr="0deg",wa="0px",br=") ",Im=function(t,e){var i=e||this,n=i.xPercent,r=i.yPercent,o=i.x,a=i.y,l=i.z,c=i.rotation,h=i.rotationY,d=i.rotationX,f=i.skewX,u=i.skewY,m=i.scaleX,_=i.scaleY,p=i.transformPerspective,g=i.force3D,y=i.target,w=i.zOrigin,v="",T=g==="auto"&&t&&t!==1||g===!0;if(w&&(d!==Mr||h!==Mr)){var E=parseFloat(h)*oo,x=Math.sin(E),S=Math.cos(E),L;E=parseFloat(d)*oo,L=Math.cos(E),o=Tf(y,o,x*L*-w),a=Tf(y,a,-Math.sin(E)*-w),l=Tf(y,l,S*L*-w+w)}p!==wa&&(v+="perspective("+p+br),(n||r)&&(v+="translate("+n+"%, "+r+"%) "),(T||o!==wa||a!==wa||l!==wa)&&(v+=l!==wa||T?"translate3d("+o+", "+a+", "+l+") ":"translate("+o+", "+a+br),c!==Mr&&(v+="rotate("+c+br),h!==Mr&&(v+="rotateY("+h+br),d!==Mr&&(v+="rotateX("+d+br),(f!==Mr||u!==Mr)&&(v+="skew("+f+", "+u+br),(m!==1||_!==1)&&(v+="scale("+m+", "+_+br),y.style[He]=v||"translate(0, 0)"},_v=function(t,e){var i=e||this,n=i.xPercent,r=i.yPercent,o=i.x,a=i.y,l=i.rotation,c=i.skewX,h=i.skewY,d=i.scaleX,f=i.scaleY,u=i.target,m=i.xOrigin,_=i.yOrigin,p=i.xOffset,g=i.yOffset,y=i.forceCSS,w=parseFloat(o),v=parseFloat(a),T,E,x,S,L;l=parseFloat(l),c=parseFloat(c),h=parseFloat(h),h&&(h=parseFloat(h),c+=h,l+=h),l||c?(l*=oo,c*=oo,T=Math.cos(l)*d,E=Math.sin(l)*d,x=Math.sin(l-c)*-f,S=Math.cos(l-c)*f,c&&(h*=oo,L=Math.tan(c-h),L=Math.sqrt(1+L*L),x*=L,S*=L,h&&(L=Math.tan(h),L=Math.sqrt(1+L*L),T*=L,E*=L)),T=Xe(T),E=Xe(E),x=Xe(x),S=Xe(S)):(T=d,S=f,E=x=0),(w&&!~(o+"").indexOf("px")||v&&!~(a+"").indexOf("px"))&&(w=Ys(u,"x",o,"px"),v=Ys(u,"y",a,"px")),(m||_||p||g)&&(w=Xe(w+m-(m*T+_*x)+p),v=Xe(v+_-(m*E+_*S)+g)),(n||r)&&(L=u.getBBox(),w=Xe(w+n/100*L.width),v=Xe(v+r/100*L.height)),L="matrix("+T+","+E+","+x+","+S+","+w+","+v+")",u.setAttribute("transform",L),y&&(u.style[He]=L)},xv=function(t,e,i,n,r){var o=360,a=si(r),l=parseFloat(r)*(a&&~r.indexOf("rad")?Tr:1),c=l-n,h=n+c+"deg",d,f;return a&&(d=r.split("_")[1],d==="short"&&(c%=o,c!==c%(o/2)&&(c+=c<0?o:-o)),d==="cw"&&c<0?c=(c+o*pm)%o-~~(c/o)*o:d==="ccw"&&c>0&&(c=(c-o*pm)%o-~~(c/o)*o)),t._pt=f=new Vi(t._pt,e,i,n,c,tv),f.e=h,f.u="deg",t._props.push(i),f},Sm=function(t,e){for(var i in e)t[i]=e[i];return t},vv=function(t,e,i){var n=Sm({},i._gsap),r="perspective,force3D,transformOrigin,svgOrigin",o=i.style,a,l,c,h,d,f,u,m;n.svg?(c=i.getAttribute("transform"),i.setAttribute("transform",""),o[He]=e,a=Aa(i,1),Xs(i,He),i.setAttribute("transform",c)):(c=getComputedStyle(i)[He],o[He]=e,a=Aa(i,1),o[He]=c);for(l in ms)c=n[l],h=a[l],c!==h&&r.indexOf(l)<0&&(u=xi(c),m=xi(h),d=u!==m?Ys(i,l,c,m):parseFloat(c),f=parseFloat(h),t._pt=new Vi(t._pt,a,l,d,f-d,wf),t._pt.u=m||0,t._props.push(l));Sm(a,n)};Gi("padding,margin,Width,Radius",function(s,t){var e="Top",i="Right",n="Bottom",r="Left",o=(t<3?[e,i,n,r]:[e+r,e+i,n+i,n+r]).map(function(a){return t<2?s+a:"border"+a+s});ac[t>1?"border"+s:s]=function(a,l,c,h,d){var f,u;if(arguments.length<4)return f=o.map(function(m){return ps(a,m,c)}),u=f.join(" "),u.split(f[0]).length===5?f[0]:u;f=(h+"").split(" "),u={},o.forEach(function(m,_){return u[m]=f[_]=f[_]||f[(_-1)/2|0]}),a.init(l,u,d)}});var Df={name:"css",register:Af,targetTest:function(t){return t.style&&t.nodeType},init:function(t,e,i,n,r){var o=this._props,a=t.style,l=i.vars.startAt,c,h,d,f,u,m,_,p,g,y,w,v,T,E,x,S,L;Rf||Af(),this.styles=this.styles||wm(t),S=this.styles.props,this.tween=i;for(_ in e)if(_!=="autoRound"&&(h=e[_],!(Qi[_]&&xf(_,e,i,n,t,r)))){if(u=typeof h,m=ac[_],u==="function"&&(h=h.call(i,n,t,r),u=typeof h),u==="string"&&~h.indexOf("random(")&&(h=no(h)),m)m(this,t,_,h,i)&&(x=1);else if(_.substr(0,2)==="--")c=(getComputedStyle(t).getPropertyValue(_)+"").trim(),h+="",fs.lastIndex=0,fs.test(c)||(p=xi(c),g=xi(h),g?p!==g&&(c=Ys(t,_,c,g)+g):p&&(h+=p)),this.add(a,"setProperty",c,h,n,r,0,0,_),o.push(_),S.push(_,0,a[_]);else if(u!=="undefined"){if(l&&_ in l?(c=typeof l[_]=="function"?l[_].call(i,n,t,r):l[_],si(c)&&~c.indexOf("random(")&&(c=no(c)),xi(c+"")||c==="auto"||(c+=en.units[_]||xi(ps(t,_))||""),(c+"").charAt(1)==="="&&(c=ps(t,_))):c=ps(t,_),f=parseFloat(c),y=u==="string"&&h.charAt(1)==="="&&h.substr(0,2),y&&(h=h.substr(2)),d=parseFloat(h),_ in $n&&(_==="autoAlpha"&&(f===1&&ps(t,"visibility")==="hidden"&&d&&(f=0),S.push("visibility",0,a.visibility),Ws(this,a,"visibility",f?"inherit":"hidden",d?"inherit":"hidden",!d)),_!=="scale"&&_!=="transform"&&(_=$n[_],~_.indexOf(",")&&(_=_.split(",")[0]))),w=_ in ms,w){if(this.styles.save(_),L=h,u==="string"&&h.substring(0,6)==="var(--"){if(h=un(t,h.substring(4,h.indexOf(")"))),h.substring(0,5)==="calc("){var A=t.style.perspective;t.style.perspective=h,h=un(t,"perspective"),A?t.style.perspective=A:Xs(t,"perspective")}d=parseFloat(h)}if(v||(T=t._gsap,T.renderTransform&&!e.parseTransform||Aa(t,e.parseTransform),E=e.smoothOrigin!==!1&&T.smooth,v=this._pt=new Vi(this._pt,a,He,0,1,T.renderTransform,T,0,-1),v.dep=1),_==="scale")this._pt=new Vi(this._pt,T,"scaleY",T.scaleY,(y?yr(T.scaleY,y+d):d)-T.scaleY||0,wf),this._pt.u=0,o.push("scaleY",_),_+="X";else if(_==="transformOrigin"){S.push(nn,0,a[nn]),h=pv(h),T.svg?Cf(t,h,0,E,0,this):(g=parseFloat(h.split(" ")[2])||0,g!==T.zOrigin&&Ws(this,T,"zOrigin",T.zOrigin,g),Ws(this,a,_,lc(c),lc(h)));continue}else if(_==="svgOrigin"){Cf(t,h,1,E,0,this);continue}else if(_ in Rm){xv(this,T,_,f,y?yr(f,y+h):h);continue}else if(_==="smoothOrigin"){Ws(this,T,"smooth",T.smooth,h);continue}else if(_==="force3D"){T[_]=h;continue}else if(_==="transform"){vv(this,h,t);continue}}else _ in a||(_=ao(_)||_);if(w||(d||d===0)&&(f||f===0)&&!jx.test(h)&&_ in a)p=(c+"").substr((f+"").length),d||(d=0),g=xi(h)||(_ in en.units?en.units[_]:p),p!==g&&(f=Ys(t,_,c,g)),this._pt=new Vi(this._pt,w?T:a,_,f,(y?yr(f,y+d):d)-f,!w&&(g==="px"||_==="zIndex")&&e.autoRound!==!1?nv:wf),this._pt.u=g||0,w&&L!==h?(this._pt.b=c,this._pt.e=L,this._pt.r=iv):p!==g&&g!=="%"&&(this._pt.b=c,this._pt.r=ev);else if(_ in a)dv.call(this,t,_,c,y?y+h:h);else if(_ in t)this.add(t,_,c||t[_],y?y+h:h,n,r);else if(_!=="parseTransform"){ic(_,h);continue}w||(_ in a?S.push(_,0,a[_]):typeof t[_]=="function"?S.push(_,2,t[_]()):S.push(_,1,c||t[_])),o.push(_)}}x&&bf(this)},render:function(t,e){if(e.tween._time||!Pf())for(var i=e._pt;i;)i.r(t,i.d),i=i._next;else e.styles.revert()},get:ps,aliases:$n,getSetter:function(t,e,i){var n=$n[e];return n&&n.indexOf(",")<0&&(e=n),e in ms&&e!==nn&&(t._gsap.x||ps(t,"x"))?i&&dm===i?e==="scale"?av:ov:(dm=i||{})&&(e==="scale"?lv:cv):t.style&&!ec(t.style[e])?sv:~e.indexOf("-")?rv:oc(t,e)},core:{_removeProperty:Xs,_getMatrix:Lf}};Ii.utils.checkPrefix=ao;Ii.core.getStyleSaver=wm;(function(s,t,e,i){var n=Gi(s+","+t+","+e,function(r){ms[r]=1});Gi(t,function(r){en.units[r]="deg",Rm[r]=1}),$n[n[13]]=s+","+t,Gi(i,function(r){var o=r.split(":");$n[o[1]]=n[o[0]]})})("x,y,z,scale,scaleX,scaleY,xPercent,yPercent","rotation,rotationX,rotationY,skewX,skewY","transform,transformOrigin,svgOrigin,force3D,smoothOrigin,transformPerspective","0:translateX,1:translateY,2:translateZ,8:rotate,8:rotationZ,8:rotateZ,9:rotateX,10:rotateY");Gi("x,y,z,top,right,bottom,left,width,height,fontSize,padding,margin,perspective",function(s){en.units[s]="px"});Ii.registerPlugin(Df);var Dn=Ii.registerPlugin(Df)||Ii,Iw=Dn.core.Tween;function Lm(s,t){for(var e=0;e<t.length;e++){var i=t[e];i.enumerable=i.enumerable||!1,i.configurable=!0,"value"in i&&(i.writable=!0),Object.defineProperty(s,i.key,i)}}function yv(s,t,e){return t&&Lm(s.prototype,t),e&&Lm(s,e),s}var vi,uc,Sv,sn,qs,Zs,co,Nm,Er,ho,Um,gs,Nn,Fm,Om=function(){return vi||typeof window<"u"&&(vi=window.gsap)&&vi.registerPlugin&&vi},Bm=1,lo=[],re=[],Un=[],Ra=Date.now,Nf=function(t,e){return e},Mv=function(){var t=ho.core,e=t.bridge||{},i=t._scrollers,n=t._proxies;i.push.apply(i,re),n.push.apply(n,Un),re=i,Un=n,Nf=function(o,a){return e[o](a)}},xs=function(t,e){return~Un.indexOf(t)&&Un[Un.indexOf(t)+1][e]},Pa=function(t){return!!~Um.indexOf(t)},Xi=function(t,e,i,n,r){return t.addEventListener(e,i,{passive:n!==!1,capture:!!r})},Wi=function(t,e,i,n){return t.removeEventListener(e,i,!!n)},cc="scrollLeft",hc="scrollTop",Uf=function(){return gs&&gs.isPressed||re.cache++},fc=function(t,e){var i=function n(r){if(r||r===0){Bm&&sn.history.scrollRestoration!=="manual"&&(sn.history.scrollRestoration="manual");var o=gs&&gs.isPressed;r=n.v=Math.round(r)||(gs&&gs.iOS?1:0),t(r),n.cacheID=re.cache,o&&Nf("ss",r)}else(e||re.cache!==n.cacheID||Nf("ref"))&&(n.cacheID=re.cache,n.v=t());return n.v+n.offset};return i.offset=0,t&&i},Li={s:cc,p:"left",p2:"Left",os:"right",os2:"Right",d:"width",d2:"Width",a:"x",sc:fc(function(s){return arguments.length?sn.scrollTo(s,Qe.sc()):sn.pageXOffset||qs[cc]||Zs[cc]||co[cc]||0})},Qe={s:hc,p:"top",p2:"Top",os:"bottom",os2:"Bottom",d:"height",d2:"Height",a:"y",op:Li,sc:fc(function(s){return arguments.length?sn.scrollTo(Li.sc(),s):sn.pageYOffset||qs[hc]||Zs[hc]||co[hc]||0})},Yi=function(t,e){return(e&&e._ctx&&e._ctx.selector||vi.utils.toArray)(t)[0]||(typeof t=="string"&&vi.config().nullTargetWarn!==!1?console.warn("Element not found:",t):null)},bv=function(t,e){for(var i=e.length;i--;)if(e[i]===t||e[i].contains(t))return!0;return!1},_s=function(t,e){var i=e.s,n=e.sc;Pa(t)&&(t=qs.scrollingElement||Zs);var r=re.indexOf(t),o=n===Qe.sc?1:2;!~r&&(r=re.push(t)-1),re[r+o]||Xi(t,"scroll",Uf);var a=re[r+o],l=a||(re[r+o]=fc(xs(t,i),!0)||(Pa(t)?n:fc(function(c){return arguments.length?t[i]=c:t[i]})));return l.target=t,a||(l.smooth=vi.getProperty(t,"scrollBehavior")==="smooth"),l},dc=function(t,e,i){var n=t,r=t,o=Ra(),a=o,l=e||50,c=Math.max(500,l*3),h=function(m,_){var p=Ra();_||p-o>l?(r=n,n=m,a=o,o=p):i?n+=m:n=r+(m-r)/(p-a)*(o-a)},d=function(){r=n=i?0:n,a=o=0},f=function(m){var _=a,p=r,g=Ra();return(m||m===0)&&m!==n&&h(m),o===a||g-a>c?0:(n+(i?p:-p))/((i?g:o)-_)*1e3};return{update:h,reset:d,getVelocity:f}},Ca=function(t,e){return e&&!t._gsapAllow&&t.cancelable!==!1&&t.preventDefault(),t.changedTouches?t.changedTouches[0]:t},Dm=function(t){var e=Math.max.apply(Math,t),i=Math.min.apply(Math,t);return Math.abs(e)>=Math.abs(i)?e:i},zm=function(){ho=vi.core.globals().ScrollTrigger,ho&&ho.core&&Mv()},km=function(t){return vi=t||Om(),!uc&&vi&&typeof document<"u"&&document.body&&(sn=window,qs=document,Zs=qs.documentElement,co=qs.body,Um=[sn,qs,Zs,co],Sv=vi.utils.clamp,Fm=vi.core.context||function(){},Er="onpointerenter"in co?"pointer":"mouse",Nm=Ye.isTouch=sn.matchMedia&&sn.matchMedia("(hover: none), (pointer: coarse)").matches?1:"ontouchstart"in sn||navigator.maxTouchPoints>0||navigator.msMaxTouchPoints>0?2:0,Nn=Ye.eventTypes=("ontouchstart"in Zs?"touchstart,touchmove,touchcancel,touchend":"onpointerdown"in Zs?"pointerdown,pointermove,pointercancel,pointerup":"mousedown,mousemove,mouseup,mouseup").split(","),setTimeout(function(){return Bm=0},500),uc=1),ho||zm(),uc};Li.op=Qe;re.cache=0;var Ye=function(){function s(e){this.init(e)}var t=s.prototype;return t.init=function(i){uc||km(vi)||console.warn("Please gsap.registerPlugin(Observer)"),ho||zm();var n=i.tolerance,r=i.dragMinimum,o=i.type,a=i.target,l=i.lineHeight,c=i.debounce,h=i.preventDefault,d=i.onStop,f=i.onStopDelay,u=i.ignore,m=i.wheelSpeed,_=i.event,p=i.onDragStart,g=i.onDragEnd,y=i.onDrag,w=i.onPress,v=i.onRelease,T=i.onRight,E=i.onLeft,x=i.onUp,S=i.onDown,L=i.onChangeX,A=i.onChangeY,U=i.onChange,D=i.onToggleX,W=i.onToggleY,I=i.onHover,G=i.onHoverEnd,B=i.onMove,N=i.ignoreCheck,V=i.isNormalizer,F=i.onGestureStart,C=i.onGestureEnd,Z=i.onWheel,lt=i.onEnable,vt=i.onDisable,k=i.onClick,at=i.scrollSpeed,gt=i.capture,yt=i.allowClicks,dt=i.lockAxis,At=i.onLockAxis;this.target=a=Yi(a)||Zs,this.vars=i,u&&(u=vi.utils.toArray(u)),n=n||1e-9,r=r||0,m=m||1,at=at||1,o=o||"wheel,touch,pointer",c=c!==!1,l||(l=parseFloat(sn.getComputedStyle(co).lineHeight)||22);var Gt,Et,Pt,Rt,bt,Vt,Jt,it=this,$t=0,ge=0,se=i.passive||!h&&i.passive!==!1,qt=_s(a,Li),ne=_s(a,Qe),be=qt(),H=ne(),ae=~o.indexOf("touch")&&!~o.indexOf("pointer")&&Nn[0]==="pointerdown",ee=Pa(a),Nt=a.ownerDocument||qs,_t=[0,0,0],ie=[0,0,0],Lt=0,zt=function(){return Lt=Ra()},P=function(ft,Q){return(it.event=ft)&&u&&bv(ft.target,u)||Q&&ae&&ft.pointerType!=="touch"||N&&N(ft,Q)},M=function(){it._vx.reset(),it._vy.reset(),Et.pause(),d&&d(it)},q=function(){var ft=it.deltaX=Dm(_t),Q=it.deltaY=Dm(ie),$=Math.abs(ft)>=n,mt=Math.abs(Q)>=n;U&&($||mt)&&U(it,ft,Q,_t,ie),$&&(T&&it.deltaX>0&&T(it),E&&it.deltaX<0&&E(it),L&&L(it),D&&it.deltaX<0!=$t<0&&D(it),$t=it.deltaX,_t[0]=_t[1]=_t[2]=0),mt&&(S&&it.deltaY>0&&S(it),x&&it.deltaY<0&&x(it),A&&A(it),W&&it.deltaY<0!=ge<0&&W(it),ge=it.deltaY,ie[0]=ie[1]=ie[2]=0),(Rt||Pt)&&(B&&B(it),Pt&&(p&&Pt===1&&p(it),y&&y(it),Pt=0),Rt=!1),Vt&&!(Vt=!1)&&At&&At(it),bt&&(Z(it),bt=!1),Gt=0},ut=function(ft,Q,$){_t[$]+=ft,ie[$]+=Q,it._vx.update(ft),it._vy.update(Q),c?Gt||(Gt=requestAnimationFrame(q)):q()},rt=function(ft,Q){dt&&!Jt&&(it.axis=Jt=Math.abs(ft)>Math.abs(Q)?"x":"y",Vt=!0),Jt!=="y"&&(_t[2]+=ft,it._vx.update(ft,!0)),Jt!=="x"&&(ie[2]+=Q,it._vy.update(Q,!0)),c?Gt||(Gt=requestAnimationFrame(q)):q()},xt=function(ft){if(!P(ft,1)){ft=Ca(ft,h);var Q=ft.clientX,$=ft.clientY,mt=Q-it.x,st=$-it.y,Mt=it.isDragging;it.x=Q,it.y=$,(Mt||(mt||st)&&(Math.abs(it.startX-Q)>=r||Math.abs(it.startY-$)>=r))&&(Pt||(Pt=Mt?2:1),Mt||(it.isDragging=!0),rt(mt,st))}},St=it.onPress=function(ot){P(ot,1)||ot&&ot.button||(it.axis=Jt=null,Et.pause(),it.isPressed=!0,ot=Ca(ot),$t=ge=0,it.startX=it.x=ot.clientX,it.startY=it.y=ot.clientY,it._vx.reset(),it._vy.reset(),Xi(V?a:Nt,Nn[1],xt,se,!0),it.deltaX=it.deltaY=0,w&&w(it))},J=it.onRelease=function(ot){if(!P(ot,1)){Wi(V?a:Nt,Nn[1],xt,!0);var ft=!isNaN(it.y-it.startY),Q=it.isDragging,$=Q&&(Math.abs(it.x-it.startX)>3||Math.abs(it.y-it.startY)>3),mt=Ca(ot);!$&&ft&&(it._vx.reset(),it._vy.reset(),h&&yt&&vi.delayedCall(.08,function(){if(Ra()-Lt>300&&!ot.defaultPrevented){if(ot.target.click)ot.target.click();else if(Nt.createEvent){var st=Nt.createEvent("MouseEvents");st.initMouseEvent("click",!0,!0,sn,1,mt.screenX,mt.screenY,mt.clientX,mt.clientY,!1,!1,!1,!1,0,null),ot.target.dispatchEvent(st)}}})),it.isDragging=it.isGesturing=it.isPressed=!1,d&&Q&&!V&&Et.restart(!0),Pt&&q(),g&&Q&&g(it),v&&v(it,$)}},O=function(ft){return ft.touches&&ft.touches.length>1&&(it.isGesturing=!0)&&F(ft,it.isDragging)},j=function(){return(it.isGesturing=!1)||C(it)},R=function(ft){if(!P(ft)){var Q=qt(),$=ne();ut((Q-be)*at,($-H)*at,1),be=Q,H=$,d&&Et.restart(!0)}},X=function(ft){if(!P(ft)){ft=Ca(ft,h),Z&&(bt=!0);var Q=(ft.deltaMode===1?l:ft.deltaMode===2?sn.innerHeight:1)*m;ut(ft.deltaX*Q,ft.deltaY*Q,0),d&&!V&&Et.restart(!0)}},Y=function(ft){if(!P(ft)){var Q=ft.clientX,$=ft.clientY,mt=Q-it.x,st=$-it.y;it.x=Q,it.y=$,Rt=!0,d&&Et.restart(!0),(mt||st)&&rt(mt,st)}},ht=function(ft){it.event=ft,I(it)},ct=function(ft){it.event=ft,G(it)},pt=function(ft){return P(ft)||Ca(ft,h)&&k(it)};Et=it._dc=vi.delayedCall(f||.25,M).pause(),it.deltaX=it.deltaY=0,it._vx=dc(0,50,!0),it._vy=dc(0,50,!0),it.scrollX=qt,it.scrollY=ne,it.isDragging=it.isGesturing=it.isPressed=!1,Fm(this),it.enable=function(ot){return it.isEnabled||(Xi(ee?Nt:a,"scroll",Uf),o.indexOf("scroll")>=0&&Xi(ee?Nt:a,"scroll",R,se,gt),o.indexOf("wheel")>=0&&Xi(a,"wheel",X,se,gt),(o.indexOf("touch")>=0&&Nm||o.indexOf("pointer")>=0)&&(Xi(a,Nn[0],St,se,gt),Xi(Nt,Nn[2],J),Xi(Nt,Nn[3],J),yt&&Xi(a,"click",zt,!0,!0),k&&Xi(a,"click",pt),F&&Xi(Nt,"gesturestart",O),C&&Xi(Nt,"gestureend",j),I&&Xi(a,Er+"enter",ht),G&&Xi(a,Er+"leave",ct),B&&Xi(a,Er+"move",Y)),it.isEnabled=!0,it.isDragging=it.isGesturing=it.isPressed=Rt=Pt=!1,it._vx.reset(),it._vy.reset(),be=qt(),H=ne(),ot&&ot.type&&St(ot),lt&&lt(it)),it},it.disable=function(){it.isEnabled&&(lo.filter(function(ot){return ot!==it&&Pa(ot.target)}).length||Wi(ee?Nt:a,"scroll",Uf),it.isPressed&&(it._vx.reset(),it._vy.reset(),Wi(V?a:Nt,Nn[1],xt,!0)),Wi(ee?Nt:a,"scroll",R,gt),Wi(a,"wheel",X,gt),Wi(a,Nn[0],St,gt),Wi(Nt,Nn[2],J),Wi(Nt,Nn[3],J),Wi(a,"click",zt,!0),Wi(a,"click",pt),Wi(Nt,"gesturestart",O),Wi(Nt,"gestureend",j),Wi(a,Er+"enter",ht),Wi(a,Er+"leave",ct),Wi(a,Er+"move",Y),it.isEnabled=it.isPressed=it.isDragging=!1,vt&&vt(it))},it.kill=it.revert=function(){it.disable();var ot=lo.indexOf(it);ot>=0&&lo.splice(ot,1),gs===it&&(gs=0)},lo.push(it),V&&Pa(a)&&(gs=it),it.enable(_)},yv(s,[{key:"velocityX",get:function(){return this._vx.getVelocity()}},{key:"velocityY",get:function(){return this._vy.getVelocity()}}]),s}();Ye.version="3.15.1";Ye.create=function(s){return new Ye(s)};Ye.register=km;Ye.getAll=function(){return lo.slice()};Ye.getById=function(s){return lo.filter(function(t){return t.vars.id===s})[0]};Om()&&vi.registerPlugin(Ye);var Ut,mo,ce,Te,pn,Me,Jf,Rc,Va,Oa,La,pc,Di,Lc,Gf,Zi,Hm,Gm,go,sg,Ff,rg,qi,Vf,og,ag,Js,Wf,$f,_o,Kf,$s,Xf,Of,mc=1,Ni=Date.now,Bf=Ni(),An=0,Da=0,Vm=function(t,e,i){var n=dn(t)&&(t.substr(0,6)==="clamp("||t.indexOf("max")>-1);return i["_"+e+"Clamp"]=n,n?t.substr(6,t.length-7):t},Wm=function(t,e){return e&&(!dn(t)||t.substr(0,6)!=="clamp(")?"clamp("+t+")":t},Tv=function s(){return Da&&requestAnimationFrame(s)},Xm=function(){return Lc=1},Ym=function(){return Lc=0},Kn=function(t){return t},Na=function(t){return Math.round(t*1e5)/1e5||0},lg=function(){return typeof window<"u"},cg=function(){return Ut||lg()&&(Ut=window.gsap)&&Ut.registerPlugin&&Ut},Lr=function(t){return!!~Jf.indexOf(t)},hg=function(t){return(t==="Height"?Kf:ce["inner"+t])||pn["client"+t]||Me["client"+t]},ug=function(t){return xs(t,"getBoundingClientRect")||(Lr(t)?function(){return Cc.width=ce.innerWidth,Cc.height=Kf,Cc}:function(){return vs(t)})},wv=function(t,e,i){var n=i.d,r=i.d2,o=i.a;return(o=xs(t,"getBoundingClientRect"))?function(){return o()[n]}:function(){return(e?hg(r):t["client"+r])||0}},Ev=function(t,e){return!e||~Un.indexOf(t)?ug(t):function(){return Cc}},Qn=function(t,e){var i=e.s,n=e.d2,r=e.d,o=e.a;return Math.max(0,(i="scroll"+n)&&(o=xs(t,i))?o()-ug(t)()[r]:Lr(t)?(pn[i]||Me[i])-hg(n):t[i]-t["offset"+n])},gc=function(t,e){for(var i=0;i<go.length;i+=3)(!e||~e.indexOf(go[i+1]))&&t(go[i],go[i+1],go[i+2])},dn=function(t){return typeof t=="string"},Ui=function(t){return typeof t=="function"},Ua=function(t){return typeof t=="number"},Ar=function(t){return typeof t=="object"},Ia=function(t,e,i){return t&&t.progress(e?0:1)&&i&&t.pause()},uo=function(t,e,i){if(t.enabled){var n=t._ctx?t._ctx.add(function(){return e(t,i)}):e(t,i);n&&n.totalTime&&(t.callbackAnimation=n)}},fo=Math.abs,fg="left",dg="top",Qf="right",jf="bottom",Rr="width",Pr="height",Ba="Right",za="Left",ka="Top",Ha="Bottom",je="padding",wn="margin",vo="Width",td="Height",ri="px",En=function(t){return ce.getComputedStyle(t.nodeType===Node.DOCUMENT_NODE?t.scrollingElement:t)},Av=function(t){var e=En(t).position;t.style.position=e==="absolute"||e==="fixed"?e:"relative"},qm=function(t,e){for(var i in e)i in t||(t[i]=e[i]);return t},vs=function(t,e){var i=e&&En(t)[Gf]!=="matrix(1, 0, 0, 1, 0, 0)"&&Ut.to(t,{x:0,y:0,xPercent:0,yPercent:0,rotation:0,rotationX:0,rotationY:0,scale:1,skewX:0,skewY:0}).progress(1),n=t.getBoundingClientRect?t.getBoundingClientRect():t.scrollingElement.getBoundingClientRect();return i&&i.progress(0).kill(),n},Pc=function(t,e){var i=e.d2;return t["offset"+i]||t["client"+i]||0},pg=function(t){var e=[],i=t.labels,n=t.duration(),r;for(r in i)e.push(i[r]/n);return e},Cv=function(t){return function(e){return Ut.utils.snap(pg(t),e)}},ed=function(t){var e=Ut.utils.snap(t),i=Array.isArray(t)&&t.slice(0).sort(function(n,r){return n-r});return i?function(n,r,o){o===void 0&&(o=.001);var a;if(!r)return e(n);if(r>0){for(n-=o,a=0;a<i.length;a++)if(i[a]>=n)return i[a];return i[a-1]}else for(a=i.length,n+=o;a--;)if(i[a]<=n)return i[a];return i[0]}:function(n,r,o){o===void 0&&(o=.001);var a=e(n);return!r||Math.abs(a-n)<o||a-n<0==r<0?a:e(r<0?n-t:n+t)}},Rv=function(t){return function(e,i){return ed(pg(t))(e,i.direction)}},_c=function(t,e,i,n){return i.split(",").forEach(function(r){return t(e,r,n)})},ui=function(t,e,i,n,r){return t.addEventListener(e,i,{passive:!n,capture:!!r})},hi=function(t,e,i,n){return t.removeEventListener(e,i,!!n)},xc=function(t,e,i){i=i&&i.wheelHandler,i&&(t(e,"wheel",i),t(e,"touchmove",i))},Zm={startColor:"green",endColor:"red",indent:0,fontSize:"16px",fontWeight:"normal"},vc={toggleActions:"play",anticipatePin:0},Ic={top:0,left:0,center:.5,bottom:1,right:1},Tc=function(t,e){if(dn(t)){var i=t.indexOf("="),n=~i?+(t.charAt(i-1)+1)*parseFloat(t.substr(i+1)):0;~i&&(t.indexOf("%")>i&&(n*=e/100),t=t.substr(0,i-1)),t=n+(t in Ic?Ic[t]*e:~t.indexOf("%")?parseFloat(t)*e/100:parseFloat(t)||0)}return t},yc=function(t,e,i,n,r,o,a,l){var c=r.startColor,h=r.endColor,d=r.fontSize,f=r.indent,u=r.fontWeight,m=Te.createElement("div"),_=Lr(i)||xs(i,"pinType")==="fixed",p=t.indexOf("scroller")!==-1,g=_?Me:i.tagName==="IFRAME"?i.contentDocument.body:i,y=t.indexOf("start")!==-1,w=y?c:h,v="border-color:"+w+";font-size:"+d+";color:"+w+";font-weight:"+u+";pointer-events:none;white-space:nowrap;font-family:sans-serif,Arial;z-index:1000;padding:4px 8px;border-width:0;border-style:solid;";return v+="position:"+((p||l)&&_?"fixed;":"absolute;"),(p||l||!_)&&(v+=(n===Qe?Qf:jf)+":"+(o+parseFloat(f))+"px;"),a&&(v+="box-sizing:border-box;text-align:left;width:"+a.offsetWidth+"px;"),m._isStart=y,m.setAttribute("class","gsap-marker-"+t+(e?" marker-"+e:"")),m.style.cssText=v,m.innerText=e||e===0?t+"-"+e:t,g.children[0]?g.insertBefore(m,g.children[0]):g.appendChild(m),m._offset=m["offset"+n.op.d2],wc(m,0,n,y),m},wc=function(t,e,i,n){var r={display:"block"},o=i[n?"os2":"p2"],a=i[n?"p2":"os2"];t._isFlipped=n,r[i.a+"Percent"]=n?-100:0,r[i.a]=n?"1px":0,r["border"+o+vo]=1,r["border"+a+vo]=0,r[i.p]=e+"px",Ut.set(t,r)},le=[],Yf={},Wa,Jm=function(){return Ni()-An>34&&(Wa||(Wa=requestAnimationFrame(ys)))},po=function(){(!qi||!qi.isPressed||qi.startX>Me.clientWidth)&&(re.cache++,qi?Wa||(Wa=requestAnimationFrame(ys)):ys(),An||Nr("scrollStart"),An=Ni())},zf=function(){ag=ce.innerWidth,og=ce.innerHeight},Fa=function(t){re.cache++,(t===!0||!Di&&!rg&&!Te.fullscreenElement&&!Te.webkitFullscreenElement&&(!Vf||ag!==ce.innerWidth||Math.abs(ce.innerHeight-og)>ce.innerHeight*.25))&&Rc.restart(!0)},Dr={},Pv=[],mg=function s(){return hi(te,"scrollEnd",s)||Cr(!0)},Nr=function(t){return Dr[t]&&Dr[t].map(function(e){return e()})||Pv},fn=[],gg=function(t){for(var e=0;e<fn.length;e+=5)(!t||fn[e+4]&&fn[e+4].query===t)&&(fn[e].style.cssText=fn[e+1],fn[e].getBBox&&fn[e].setAttribute("transform",fn[e+2]||""),fn[e+3].uncache=1)},_g=function(){re.cache++,re.forEach(function(t){return Ui(t)&&(t.rec=t())})},id=function(t,e){var i;for(Zi=0;Zi<le.length;Zi++)i=le[Zi],i&&(!e||i._ctx===e)&&(t?i.kill(1):i.revert(!0,!0));$s=!0,e&&gg(e),e||Nr("revert")},xg=function(t,e){re.cache++,(e||!Ji)&&re.forEach(function(i){return Ui(i)&&i.cacheID++&&(i.rec=0)}),dn(t)&&($f=t,ce.history.scrollRestoration!==t&&(ce.history.scrollRestoration=t))},Ji,Ir=0,$m,Iv=function(){if($m!==Ir){var t=$m=Ir;requestAnimationFrame(function(){return t===Ir&&Cr(!0)})}},vg=function(){Me.appendChild(_o),Kf=!qi&&_o.offsetHeight||ce.innerHeight,Me.removeChild(_o)},Km=function(t){return Va(".gsap-marker-start, .gsap-marker-end, .gsap-marker-scroller-start, .gsap-marker-scroller-end").forEach(function(e){return e.style.display=t?"none":"block"})},Cr=function(t,e){if(pn=Te.documentElement,Me=Te.body,Jf=[ce,Te,pn,Me],An&&!t&&!$s){ui(te,"scrollEnd",mg);return}vg(),Ji=te.isRefreshing=!0,$s||_g();var i=Nr("refreshInit");sg&&te.sort(),e||id(),re.forEach(function(n){Ui(n)&&(n.smooth&&(n.target.style.scrollBehavior="auto"),n(0))}),le.slice(0).forEach(function(n){return n.refresh()}),$s=!1,le.forEach(function(n){if(n._subPinOffset&&n.pin){var r=n.vars.horizontal?"offsetWidth":"offsetHeight",o=n.pin[r];n.revert(!0,1),n.adjustPinSpacing(n.pin[r]-o),n.refresh()}}),Xf=1,Km(!0),le.forEach(function(n){var r=Qn(n.scroller,n._dir),o=n.vars.end==="max"||n._endClamp&&n.end>r,a=n._startClamp&&n.start>=r;(o||a)&&n.setPositions(a?r-1:n.start,o?Math.max(a?r:n.start+1,r):n.end,!0)}),Km(!1),Xf=0,i.forEach(function(n){return n&&n.render&&n.render(-1)}),re.forEach(function(n){Ui(n)&&(n.smooth&&requestAnimationFrame(function(){return n.target.style.scrollBehavior="smooth"}),n.rec&&n(n.rec))}),xg($f,1),Rc.pause(),Ir++,Ji=2,ys(2),le.forEach(function(n){return Ui(n.vars.onRefresh)&&n.vars.onRefresh(n)}),Ji=te.isRefreshing=!1,Nr("refresh")},qf=0,Ec=1,Ga,ys=function(t){if(t===2||!Ji&&!$s){te.isUpdating=!0,Ga&&Ga.update(0);var e=le.length,i=Ni(),n=i-Bf>=50,r=e&&le[0].scroll();if(Ec=qf>r?-1:1,Ji||(qf=r),n&&(An&&!Lc&&i-An>200&&(An=0,Nr("scrollEnd")),La=Bf,Bf=i),Ec<0){for(Zi=e;Zi-- >0;)le[Zi]&&le[Zi].update(0,n);Ec=1}else for(Zi=0;Zi<e;Zi++)le[Zi]&&le[Zi].update(0,n);te.isUpdating=!1}Wa=0},Zf=[fg,dg,jf,Qf,wn+Ha,wn+Ba,wn+ka,wn+za,"display","flexShrink","float","zIndex","gridColumnStart","gridColumnEnd","gridRowStart","gridRowEnd","gridArea","justifySelf","alignSelf","placeSelf","order"],Ac=Zf.concat([Rr,Pr,"boxSizing","max"+vo,"max"+td,"position",wn,je,je+ka,je+Ba,je+Ha,je+za]),Lv=function(t,e,i){xo(i);var n=t._gsap;if(n.spacerIsNative)xo(n.spacerState);else if(t._gsap.swappedIn){var r=e.parentNode;r&&(r.insertBefore(t,e),r.removeChild(e))}t._gsap.swappedIn=!1},kf=function(t,e,i,n){if(!t._gsap.swappedIn){for(var r=Zf.length,o=e.style,a=t.style,l;r--;)l=Zf[r],o[l]=i[l];o.position=i.position==="absolute"?"absolute":"relative",i.display==="inline"&&(o.display="inline-block"),a[jf]=a[Qf]="auto",o.flexBasis=i.flexBasis||"auto",o.overflow="visible",o.boxSizing="border-box",o[Rr]=Pc(t,Li)+ri,o[Pr]=Pc(t,Qe)+ri,o[je]=a[wn]=a[dg]=a[fg]="0",xo(n),a[Rr]=a["max"+vo]=i[Rr],a[Pr]=a["max"+td]=i[Pr],a[je]=i[je],t.parentNode!==e&&(t.parentNode.insertBefore(e,t),e.appendChild(t)),t._gsap.swappedIn=!0}},Dv=/([A-Z])/g,xo=function(t){if(t){var e=t.t.style,i=t.length,n=0,r,o;for((t.t._gsap||Ut.core.getCache(t.t)).uncache=1;n<i;n+=2)o=t[n+1],r=t[n],o?e[r]=o:e[r]&&e.removeProperty(r.replace(Dv,"-$1").toLowerCase())}},Sc=function(t){for(var e=Ac.length,i=t.style,n=[],r=0;r<e;r++)n.push(Ac[r],i[Ac[r]]);return n.t=t,n},Nv=function(t,e,i){for(var n=[],r=t.length,o=i?8:0,a;o<r;o+=2)a=t[o],n.push(a,a in e?e[a]:t[o+1]);return n.t=t.t,n},Cc={left:0,top:0},Qm=function(t,e,i,n,r,o,a,l,c,h,d,f,u,m){Ui(t)&&(t=t(l)),dn(t)&&t.substr(0,3)==="max"&&(t=f+(t.charAt(4)==="="?Tc("0"+t.substr(3),i):0));var _=u?u.time():0,p,g,y;if(u&&u.seek(0),isNaN(t)||(t=+t),Ua(t))u&&(t=Ut.utils.mapRange(u.scrollTrigger.start,u.scrollTrigger.end,0,f,t)),a&&wc(a,i,n,!0);else{Ui(e)&&(e=e(l));var w=(t||"0").split(" "),v,T,E,x;y=Yi(e,l)||Me,v=vs(y)||{},(!v||!v.left&&!v.top)&&En(y).display==="none"&&(x=y.style.display,y.style.display="block",v=vs(y),x?y.style.display=x:y.style.removeProperty("display")),T=Tc(w[0],v[n.d]),E=Tc(w[1]||"0",i),t=v[n.p]-c[n.p]-h+T+r-E,a&&wc(a,E,n,i-E<20||a._isStart&&E>20),i-=i-E}if(m&&(l[m]=t||-.001,t<0&&(t=0)),o){var S=t+i,L=o._isStart;p="scroll"+n.d2,wc(o,S,n,L&&S>20||!L&&(d?Math.max(Me[p],pn[p]):o.parentNode[p])<=S+1),d&&(c=vs(a),d&&(o.style[n.op.p]=c[n.op.p]-n.op.m-o._offset+ri))}return u&&y&&(p=vs(y),u.seek(f),g=vs(y),u._caScrollDist=p[n.p]-g[n.p],t=t/u._caScrollDist*f),u&&u.seek(_),u?t:Math.round(t)},Uv=/(webkit|moz|length|cssText|inset)/i,jm=function(t,e,i,n){if(t.parentNode!==e){var r=t.style,o,a;if(e===Me){t._stOrig=r.cssText,a=En(t);for(o in a)!+o&&!Uv.test(o)&&a[o]&&typeof r[o]=="string"&&o!=="0"&&(r[o]=a[o]);r.top=i,r.left=n}else r.cssText=t._stOrig;Ut.core.getCache(t).uncache=1,e.appendChild(t)}},yg=function(t,e,i){var n=e,r=n;return function(o){var a=Math.round(t());return a!==n&&a!==r&&Math.abs(a-n)>3&&Math.abs(a-r)>3&&(o=a,i&&i()),r=n,n=Math.round(o),n}},Mc=function(t,e,i){var n={};n[e.p]="+="+i,Ut.set(t,n)},tg=function(t,e){var i=_s(t,e),n="_scroll"+e.p2,r=function o(a,l,c,h,d){var f=o.tween,u=l.onComplete,m={};c=c||i();var _=yg(i,c,function(){f.kill(),o.tween=0});return d=h&&d||0,h=h||a-c,f&&f.kill(),l[n]=a,l.inherit=!1,l.modifiers=m,m[n]=function(){return _(c+h*f.ratio+d*f.ratio*f.ratio)},l.onUpdate=function(){re.cache++,o.tween&&ys()},l.onComplete=function(){o.tween=0,u&&u.call(f)},f=o.tween=Ut.to(t,l),f};return t[n]=i,i.wheelHandler=function(){return r.tween&&r.tween.kill()&&(r.tween=0)},ui(t,"wheel",i.wheelHandler),te.isTouch&&ui(t,"touchmove",i.wheelHandler),r},te=function(){function s(e,i){mo||s.register(Ut)||console.warn("Please gsap.registerPlugin(ScrollTrigger)"),Wf(this),this.init(e,i)}var t=s.prototype;return t.init=function(i,n){if(this.progress=this.start=0,this.vars&&this.kill(!0,!0),!Da){this.update=this.refresh=this.kill=Kn;return}i=qm(dn(i)||Ua(i)||i.nodeType?{trigger:i}:i,vc);var r=i,o=r.onUpdate,a=r.toggleClass,l=r.id,c=r.onToggle,h=r.onRefresh,d=r.scrub,f=r.trigger,u=r.pin,m=r.pinSpacing,_=r.invalidateOnRefresh,p=r.anticipatePin,g=r.onScrubComplete,y=r.onSnapComplete,w=r.once,v=r.snap,T=r.pinReparent,E=r.pinSpacer,x=r.containerAnimation,S=r.fastScrollEnd,L=r.preventOverlaps,A=i.horizontal||i.containerAnimation&&i.horizontal!==!1?Li:Qe,U=!d&&d!==0,D=Yi(i.scroller||ce),W=Ut.core.getCache(D),I=Lr(D),G=("pinType"in i?i.pinType:xs(D,"pinType")||I&&"fixed")==="fixed",B=[i.onEnter,i.onLeave,i.onEnterBack,i.onLeaveBack],N=U&&i.toggleActions.split(" "),V="markers"in i?i.markers:vc.markers,F=I?0:parseFloat(En(D)["border"+A.p2+vo])||0,C=this,Z=i.onRefreshInit&&function(){return i.onRefreshInit(C)},lt=wv(D,I,A),vt=Ev(D,I),k=0,at=0,gt=0,yt=_s(D,A),dt,At,Gt,Et,Pt,Rt,bt,Vt,Jt,it,$t,ge,se,qt,ne,be,H,ae,ee,Nt,_t,ie,Lt,zt,P,M,q,ut,rt,xt,St,J,O,j,R,X,Y,ht,ct;if(C._startClamp=C._endClamp=!1,C._dir=A,p*=45,C.scroller=D,C.scroll=x?x.time.bind(x):yt,Et=yt(),$s&&yt.rec==null&&(yt.rec=Et),C.vars=i,n=n||i.animation,"refreshPriority"in i&&(sg=1,i.refreshPriority===-9999&&(Ga=C)),W.tweenScroll=W.tweenScroll||{top:tg(D,Qe),left:tg(D,Li)},C.tweenTo=dt=W.tweenScroll[A.p],C.scrubDuration=function($){O=Ua($)&&$,O?J?J.duration($):J=Ut.to(n,{ease:"expo",totalProgress:"+=0",inherit:!1,duration:O,paused:!0,onComplete:function(){return g&&g(C)}}):(J&&J.progress(1).kill(),J=0)},n&&(n.vars.lazy=!1,n._initted&&!C.isReverted||n.vars.immediateRender!==!1&&i.immediateRender!==!1&&n.duration()&&n.render(0,!0,!0),C.animation=n.pause(),n.scrollTrigger=C,C.scrubDuration(d),xt=0,l||(l=n.vars.id)),v&&((!Ar(v)||v.push)&&(v={snapTo:v}),"scrollBehavior"in Me.style&&Ut.set(I?[Me,pn]:D,{scrollBehavior:"auto"}),re.forEach(function($){return Ui($)&&$.target===(I?Te.scrollingElement||pn:D)&&($.smooth=!1)}),Gt=Ui(v.snapTo)?v.snapTo:v.snapTo==="labels"?Cv(n):v.snapTo==="labelsDirectional"?Rv(n):v.directional!==!1?function($,mt){return ed(v.snapTo)($,Ni()-at<500?0:mt.direction)}:Ut.utils.snap(v.snapTo),j=v.duration||{min:.1,max:2},j=Ar(j)?Oa(j.min,j.max):Oa(j,j),R=Ut.delayedCall(v.delay||O/2||.1,function(){var $=yt(),mt=Ni()-at<500,st=dt.tween;if((mt||Math.abs(C.getVelocity())<10)&&!st&&!Lc&&k!==$){var Mt=($-Rt)/qt,Qt=n&&!U?n.totalProgress():Mt,Wt=mt?0:(Qt-St)/(Ni()-La)*1e3||0,ye=Ut.utils.clamp(-Mt,1-Mt,fo(Wt/2)*Wt/.185),Ne=Mt+(v.inertia===!1?0:ye),Ee,Ae,Se=v,ei=Se.onStart,Ce=Se.onInterrupt,Ei=Se.onComplete;if(Ee=Gt(Ne,C),Ua(Ee)||(Ee=Ne),Ae=Math.max(0,Math.round(Rt+Ee*qt)),$<=bt&&$>=Rt&&Ae!==$){if(st&&!st._initted&&st.data<=fo(Ae-$))return;v.inertia===!1&&(ye=Ee-Mt),dt(Ae,{duration:j(fo(Math.max(fo(Ne-Qt),fo(Ee-Qt))*.185/Wt/.05||0)),ease:v.ease||"power3",data:fo(Ae-$),onInterrupt:function(){return R.restart(!0)&&Ce&&uo(C,Ce)},onComplete:function(){C.update(),k=yt(),n&&!U&&(J?J.resetTo("totalProgress",Ee,n._tTime/n._tDur):n.progress(Ee)),xt=St=n&&!U?n.totalProgress():C.progress,y&&y(C),Ei&&uo(C,Ei)}},$,ye*qt,Ae-$-ye*qt),ei&&uo(C,ei,dt.tween)}}else C.isActive&&k!==$&&R.restart(!0)}).pause()),l&&(Yf[l]=C),f=C.trigger=Yi(f||u!==!0&&u),ct=f&&f._gsap&&f._gsap.stRevert,ct&&(ct=ct(C)),u=u===!0?f:Yi(u),dn(a)&&(a={targets:f,className:a}),u&&(m===!1||m===wn||(m=!m&&u.parentNode&&u.parentNode.style&&En(u.parentNode).display==="flex"?!1:je),C.pin=u,At=Ut.core.getCache(u),At.spacer?ne=At.pinState:(E&&(E=Yi(E),E&&!E.nodeType&&(E=E.current||E.nativeElement),At.spacerIsNative=!!E,E&&(At.spacerState=Sc(E))),At.spacer=ae=E||Te.createElement("div"),ae.classList.add("pin-spacer"),l&&ae.classList.add("pin-spacer-"+l),At.pinState=ne=Sc(u)),i.force3D!==!1&&Ut.set(u,{force3D:!0}),C.spacer=ae=At.spacer,rt=En(u),zt=rt[m+A.os2],Nt=Ut.getProperty(u),_t=Ut.quickSetter(u,A.a,ri),kf(u,ae,rt),H=Sc(u)),V){ge=Ar(V)?qm(V,Zm):Zm,it=yc("scroller-start",l,D,A,ge,0),$t=yc("scroller-end",l,D,A,ge,0,it),ee=it["offset"+A.op.d2];var pt=Yi(xs(D,"content")||D);Vt=this.markerStart=yc("start",l,pt,A,ge,ee,0,x),Jt=this.markerEnd=yc("end",l,pt,A,ge,ee,0,x),x&&(ht=Ut.quickSetter([Vt,Jt],A.a,ri)),!G&&!(Un.length&&xs(D,"fixedMarkers")===!0)&&(Av(I?Me:D),Ut.set([it,$t],{force3D:!0}),M=Ut.quickSetter(it,A.a,ri),ut=Ut.quickSetter($t,A.a,ri))}if(x){var ot=x.vars.onUpdate,ft=x.vars.onUpdateParams;x.eventCallback("onUpdate",function(){C.update(0,0,1),ot&&ot.apply(x,ft||[])})}if(C.previous=function(){return le[le.indexOf(C)-1]},C.next=function(){return le[le.indexOf(C)+1]},C.revert=function($,mt){if(!mt)return C.kill(!0);var st=$!==!1||!C.enabled,Mt=Di;st!==C.isReverted&&(st&&(X=Math.max(yt(),C.scroll.rec||0),gt=C.progress,Y=n&&n.progress()),Vt&&[Vt,Jt,it,$t].forEach(function(Qt){return Qt.style.display=st?"none":"block"}),st&&(Di=C,C.update(st)),u&&(!T||!C.isActive)&&(st?Lv(u,ae,ne):kf(u,ae,En(u),P)),st||C.update(st),Di=Mt,C.isReverted=st)},C.refresh=function($,mt,st,Mt){if(!((Di||!C.enabled)&&!mt)){if(u&&$&&An){ui(s,"scrollEnd",mg);return}!Ji&&Z&&Z(C),Di=C,dt.tween&&!st&&(dt.tween.kill(),dt.tween=0),J&&J.pause(),_&&n&&(n.revert({kill:!1}).invalidate(),n.getChildren?n.getChildren(!0,!0,!1).forEach(function(K){return K.vars.immediateRender&&K.render(0,!0,!0)}):n.vars.immediateRender&&n.render(0,!0,!0)),C.isReverted||C.revert(!0,!0),C._subPinOffset=!1;var Qt=lt(),Wt=vt(),ye=x?x.duration():Qn(D,A),Ne=qt<=.01||!qt,Ee=0,Ae=Mt||0,Se=Ar(st)?st.end:i.end,ei=i.endTrigger||f,Ce=Ar(st)?st.start:i.start||(i.start===0||!f?0:u?"0 0":"0 100%"),Ei=C.pinnedContainer=i.pinnedContainer&&Yi(i.pinnedContainer,C),on=f&&Math.max(0,le.indexOf(C))||0,Ge=on,$e,ii,an,Kr,ni,Ve,Sn,fa,Gl,Fs,b,z,nt;for(V&&Ar(st)&&(z=Ut.getProperty(it,A.p),nt=Ut.getProperty($t,A.p));Ge-- >0;)Ve=le[Ge],Ve.end||Ve.refresh(0,1)||(Di=C),Sn=Ve.pin,Sn&&(Sn===f||Sn===u||Sn===Ei)&&!Ve.isReverted&&(Fs||(Fs=[]),Fs.unshift(Ve),Ve.revert(!0,!0)),Ve!==le[Ge]&&(on--,Ge--);for(Ui(Ce)&&(Ce=Ce(C)),Ce=Vm(Ce,"start",C),Rt=Qm(Ce,f,Qt,A,yt(),Vt,it,C,Wt,F,G,ye,x,C._startClamp&&"_startClamp")||(u?-.001:0),Ui(Se)&&(Se=Se(C)),dn(Se)&&!Se.indexOf("+=")&&(~Se.indexOf(" ")?Se=(dn(Ce)?Ce.split(" ")[0]:"")+Se:(Ee=Tc(Se.substr(2),Qt),Se=dn(Ce)?Ce:(x?Ut.utils.mapRange(0,x.duration(),x.scrollTrigger.start,x.scrollTrigger.end,Rt):Rt)+Ee,ei=f)),Se=Vm(Se,"end",C),bt=Math.max(Rt,Qm(Se||(ei?"100% 0":ye),ei,Qt,A,yt()+Ee,Jt,$t,C,Wt,F,G,ye,x,C._endClamp&&"_endClamp"))||-.001,Ee=0,Ge=on;Ge--;)Ve=le[Ge]||{},Sn=Ve.pin,Sn&&Ve.start-Ve._pinPush<=Rt&&!x&&Ve.end>0&&($e=Ve.end-(C._startClamp?Math.max(0,Ve.start):Ve.start),(Sn===f&&Ve.start-Ve._pinPush<Rt||Sn===Ei)&&isNaN(Ce)&&(Ee+=$e*(1-Ve.progress)),Sn===u&&(Ae+=$e));if(Rt+=Ee,bt+=Ee,C._startClamp&&(C._startClamp+=Ee),C._endClamp&&!Ji&&(C._endClamp=bt||-.001,bt=Math.min(bt,Qn(D,A))),qt=bt-Rt||(Rt-=.01)&&.001,Ne&&(gt=Ut.utils.clamp(0,1,Ut.utils.normalize(Rt,bt,X))),C._pinPush=Ae,Vt&&Ee&&($e={},$e[A.a]="+="+Ee,Ei&&($e[A.p]="-="+yt()),Ut.set([Vt,Jt],$e)),u&&!(Xf&&C.end>=Qn(D,A)))$e=En(u),Kr=A===Qe,an=yt(),ie=parseFloat(Nt(A.a))+Ae,!ye&&bt>1&&(b=(I?Te.scrollingElement||pn:D).style,b={style:b,value:b["overflow"+A.a.toUpperCase()]},I&&En(Me)["overflow"+A.a.toUpperCase()]!=="scroll"&&(b.style["overflow"+A.a.toUpperCase()]="scroll")),kf(u,ae,$e),H=Sc(u),ii=vs(u,!0),fa=G&&_s(D,Kr?Li:Qe)(),m?(P=[m+A.os2,qt+Ae+ri],P.t=ae,Ge=m===je?Pc(u,A)+qt+Ae:0,Ge&&(P.push(A.d,Ge+ri),ae.style.flexBasis!=="auto"&&(ae.style.flexBasis=Ge+ri)),xo(P),Ei&&le.forEach(function(K){K.pin===Ei&&K.vars.pinSpacing!==!1&&(K._subPinOffset=!0)}),G&&yt(X)):(Ge=Pc(u,A),Ge&&ae.style.flexBasis!=="auto"&&(ae.style.flexBasis=Ge+ri)),G&&(ni={top:ii.top+(Kr?an-Rt:fa)+ri,left:ii.left+(Kr?fa:an-Rt)+ri,boxSizing:"border-box",position:"fixed"},ni[Rr]=ni["max"+vo]=Math.ceil(ii.width)+ri,ni[Pr]=ni["max"+td]=Math.ceil(ii.height)+ri,ni[wn]=ni[wn+ka]=ni[wn+Ba]=ni[wn+Ha]=ni[wn+za]="0",ni[je]=$e[je],ni[je+ka]=$e[je+ka],ni[je+Ba]=$e[je+Ba],ni[je+Ha]=$e[je+Ha],ni[je+za]=$e[je+za],be=Nv(ne,ni,T),Ji&&yt(0)),n?(Gl=n._initted,Ff(1),n.render(n.duration(),!0,!0),Lt=Nt(A.a)-ie+qt+Ae,q=Math.abs(qt-Lt)>1,G&&q&&be.splice(be.length-2,2),n.render(0,!0,!0),Gl||n.invalidate(!0),n.parent||n.totalTime(n.totalTime()),Ff(0)):Lt=qt,b&&(b.value?b.style["overflow"+A.a.toUpperCase()]=b.value:b.style.removeProperty("overflow-"+A.a));else if(f&&yt()&&!x)for(ii=f.parentNode;ii&&ii!==Me;)ii._pinOffset&&(Rt-=ii._pinOffset,bt-=ii._pinOffset),ii=ii.parentNode;Fs&&Fs.forEach(function(K){return K.revert(!1,!0)}),C.start=Rt,C.end=bt,Et=Pt=Ji?X:yt(),!x&&!Ji&&!$s&&(Et<X&&yt(X),C.scroll.rec=0),C.revert(!1,!0),at=Ni(),R&&(k=-1,R.restart(!0)),Di=0,n&&U&&(n._initted||Y)&&n.progress()!==Y&&n.progress(Y||0,!0).render(n.time(),!0,!0),(Ne||gt!==C.progress||x||_||n&&!n._initted)&&(n&&!U&&(n._initted||gt||n.vars.immediateRender!==!1)&&n.totalProgress(x&&Rt<-.001&&!gt?Ut.utils.normalize(Rt,bt,0):gt,!0),C.progress=Ne||(Et-Rt)/qt===gt?0:gt),u&&m&&(ae._pinOffset=Math.round(C.progress*Lt)),J&&J.invalidate(),isNaN(z)||(z-=Ut.getProperty(it,A.p),nt-=Ut.getProperty($t,A.p),Mc(it,A,z),Mc(Vt,A,z-(Mt||0)),Mc($t,A,nt),Mc(Jt,A,nt-(Mt||0))),Ne&&!Ji&&C.update(),h&&!Ji&&!se&&(se=!0,h(C),se=!1)}},C.getVelocity=function(){return(yt()-Pt)/(Ni()-La)*1e3||0},C.endAnimation=function(){Ia(C.callbackAnimation),n&&(J?J.progress(1):n.paused()?U||Ia(n,C.direction<0,1):Ia(n,n.reversed()))},C.labelToScroll=function($){return n&&n.labels&&(Rt||C.refresh()||Rt)+n.labels[$]/n.duration()*qt||0},C.getTrailing=function($){var mt=le.indexOf(C),st=C.direction>0?le.slice(0,mt).reverse():le.slice(mt+1);return(dn($)?st.filter(function(Mt){return Mt.vars.preventOverlaps===$}):st).filter(function(Mt){return C.direction>0?Mt.end<=Rt:Mt.start>=bt})},C.update=function($,mt,st){if(!(x&&!st&&!$)){var Mt=Ji===!0?X:C.scroll(),Qt=$?0:(Mt-Rt)/qt,Wt=Qt<0?0:Qt>1?1:Qt||0,ye=C.progress,Ne,Ee,Ae,Se,ei,Ce,Ei,on;if(mt&&(Pt=Et,Et=x?yt():Mt,v&&(St=xt,xt=n&&!U?n.totalProgress():Wt)),p&&u&&!Di&&!mc&&An&&(!Wt&&Rt<Mt+(Mt-Pt)/(Ni()-La)*p?Wt=1e-4:Wt===1&&bt>Mt+(Mt-Pt)/(Ni()-La)*p&&(Wt=.9999)),Wt!==ye&&C.enabled){if(Ne=C.isActive=!!Wt&&Wt<1,Ee=!!ye&&ye<1,Ce=Ne!==Ee,ei=Ce||!!Wt!=!!ye,C.direction=Wt>ye?1:-1,C.progress=Wt,ei&&!Di&&(Ae=Wt&&!ye?0:Wt===1?1:ye===1?2:3,U&&(Se=!Ce&&N[Ae+1]!=="none"&&N[Ae+1]||N[Ae],on=n&&(Se==="complete"||Se==="reset"||Se in n))),L&&(Ce||on)&&(on||d||!n)&&(Ui(L)?L(C):C.getTrailing(L).forEach(function(an){return an.endAnimation()})),U||(J&&!Di&&!mc?(J._dp._time-J._start!==J._time&&J.render(J._dp._time-J._start),J.resetTo?J.resetTo("totalProgress",Wt,n._tTime/n._tDur):(J.vars.totalProgress=Wt,J.invalidate().restart())):n&&n.totalProgress(Wt,!!(Di&&(at||$)))),u){if($&&m&&(ae.style[m+A.os2]=zt),!G)_t(Na(ie+Lt*Wt));else if(ei){if(Ei=!$&&Wt>ye&&bt+1>Mt&&Mt+1>=Qn(D,A),T)if(!$&&(Ne||Ei)){var Ge=vs(u,!0),$e=Mt-Rt;jm(u,Me,Ge.top+(A===Qe?$e:0)+ri,Ge.left+(A===Qe?0:$e)+ri)}else jm(u,ae);xo(Ne||Ei?be:H),q&&Wt<1&&Ne||_t(ie+(Wt===1&&!Ei?Lt:0))}}v&&!dt.tween&&!Di&&!mc&&R.restart(!0),a&&(Ce||w&&Wt&&(Wt<1||!Of))&&Va(a.targets).forEach(function(an){return an.classList[Ne||w?"add":"remove"](a.className)}),o&&!U&&!$&&o(C),ei&&!Di?(U&&(on&&(Se==="complete"?n.pause().totalProgress(1):Se==="reset"?n.restart(!0).pause():Se==="restart"?n.restart(!0):n[Se]()),o&&o(C)),(Ce||!Of)&&(c&&Ce&&uo(C,c),B[Ae]&&uo(C,B[Ae]),w&&(Wt===1?C.kill(!1,1):B[Ae]=0),Ce||(Ae=Wt===1?1:3,B[Ae]&&uo(C,B[Ae]))),S&&!Ne&&Math.abs(C.getVelocity())>(Ua(S)?S:2500)&&(Ia(C.callbackAnimation),J?J.progress(1):Ia(n,Se==="reverse"?1:!Wt,1))):U&&o&&!Di&&o(C)}if(ut){var ii=x?Mt/x.duration()*(x._caScrollDist||0):Mt;M(ii+(it._isFlipped?1:0)),ut(ii)}ht&&ht(-Mt/x.duration()*(x._caScrollDist||0))}},C.enable=function($,mt){C.enabled||(C.enabled=!0,ui(D,"resize",Fa),I||ui(D,"scroll",po),Z&&ui(s,"refreshInit",Z),$!==!1&&(C.progress=gt=0,Et=Pt=k=yt()),mt!==!1&&C.refresh())},C.getTween=function($){return $&&dt?dt.tween:J},C.setPositions=function($,mt,st,Mt){if(x){var Qt=x.scrollTrigger,Wt=x.duration(),ye=Qt.end-Qt.start;$=Qt.start+ye*$/Wt,mt=Qt.start+ye*mt/Wt}C.refresh(!1,!1,{start:Wm($,st&&!!C._startClamp),end:Wm(mt,st&&!!C._endClamp)},Mt),C.update()},C.adjustPinSpacing=function($){if(P&&$){var mt=P.indexOf(A.d)+1;P[mt]=parseFloat(P[mt])+$+ri,P[1]=parseFloat(P[1])+$+ri,xo(P)}},C.disable=function($,mt){if($!==!1&&C.revert(!0,!0),C.enabled&&(C.enabled=C.isActive=!1,mt||J&&J.pause(),X=0,At&&(At.uncache=1),Z&&hi(s,"refreshInit",Z),R&&(R.pause(),dt.tween&&dt.tween.kill()&&(dt.tween=0)),!I)){for(var st=le.length;st--;)if(le[st].scroller===D&&le[st]!==C)return;hi(D,"resize",Fa),I||hi(D,"scroll",po)}},C.kill=function($,mt){C.disable($,mt),J&&!mt&&J.kill(),l&&delete Yf[l];var st=le.indexOf(C);st>=0&&le.splice(st,1),st===Zi&&Ec>0&&Zi--,st=0,le.forEach(function(Mt){return Mt.scroller===C.scroller&&(st=1)}),st||Ji||$s||(C.scroll.rec=0),n&&(n.scrollTrigger=null,$&&n.revert({kill:!1}),mt||n.kill()),Vt&&[Vt,Jt,it,$t].forEach(function(Mt){return Mt.parentNode&&Mt.parentNode.removeChild(Mt)}),Ga===C&&(Ga=0),u&&(At&&(At.uncache=1),st=0,le.forEach(function(Mt){return Mt.pin===u&&st++}),st||(At.spacer=0)),i.onKill&&i.onKill(C)},le.push(C),C.enable(!1,!1),ct&&ct(C),n&&n.add&&!qt){var Q=C.update;C.update=function(){C.update=Q,re.cache++,Rt||bt||C.refresh()},Ut.delayedCall(.01,C.update),qt=.01,Rt=bt=0}else C.refresh();u&&Iv()},s.register=function(i){return mo||(Ut=i||cg(),lg()&&window.document&&s.enable(),mo=Da),mo},s.defaults=function(i){if(i)for(var n in i)vc[n]=i[n];return vc},s.disable=function(i,n){Da=0,le.forEach(function(o){return o[n?"kill":"disable"](i)}),hi(ce,"wheel",po),hi(Te,"scroll",po),clearInterval(pc),hi(Te,"touchcancel",Kn),hi(Me,"touchstart",Kn),_c(hi,Te,"pointerdown,touchstart,mousedown",Xm),_c(hi,Te,"pointerup,touchend,mouseup",Ym),Rc.kill(),gc(hi);for(var r=0;r<re.length;r+=3)xc(hi,re[r],re[r+1]),xc(hi,re[r],re[r+2])},s.enable=function(){if(ce=window,Te=document,pn=Te.documentElement,Me=Te.body,Ut){if(Va=Ut.utils.toArray,Oa=Ut.utils.clamp,Wf=Ut.core.context||Kn,Ff=Ut.core.suppressOverwrites||Kn,$f=ce.history.scrollRestoration||"auto",qf=ce.pageYOffset||0,Ut.core.globals("ScrollTrigger",s),Me){Da=1,_o=document.createElement("div"),_o.style.height="100vh",_o.style.position="absolute",vg(),Tv(),Ye.register(Ut),s.isTouch=Ye.isTouch,Js=Ye.isTouch&&/(iPad|iPhone|iPod|Mac)/g.test(navigator.userAgent),Vf=Ye.isTouch===1,ui(ce,"wheel",po),Jf=[ce,Te,pn,Me],Ut.matchMedia?(s.matchMedia=function(h){var d=Ut.matchMedia(),f;for(f in h)d.add(f,h[f]);return d},Ut.addEventListener("matchMediaInit",function(){_g(),id()}),Ut.addEventListener("matchMediaRevert",function(){return gg()}),Ut.addEventListener("matchMedia",function(){Cr(0,1),Nr("matchMedia")}),Ut.matchMedia().add("(orientation: portrait)",function(){return zf(),zf})):console.warn("Requires GSAP 3.11.0 or later"),zf(),ui(Te,"scroll",po);var i=Me.hasAttribute("style"),n=Me.style,r=n.borderTopStyle,o=Ut.core.Animation.prototype,a,l;for(o.revert||Object.defineProperty(o,"revert",{value:function(){return this.time(-.01,!0)}}),n.borderTopStyle="solid",a=vs(Me),Qe.m=Math.round(a.top+Qe.sc())||0,Li.m=Math.round(a.left+Li.sc())||0,r?n.borderTopStyle=r:n.removeProperty("border-top-style"),i||(Me.setAttribute("style",""),Me.removeAttribute("style")),pc=setInterval(Jm,250),Ut.delayedCall(.5,function(){return mc=0}),ui(Te,"touchcancel",Kn),ui(Me,"touchstart",Kn),_c(ui,Te,"pointerdown,touchstart,mousedown",Xm),_c(ui,Te,"pointerup,touchend,mouseup",Ym),Gf=Ut.utils.checkPrefix("transform"),Ac.push(Gf),mo=Ni(),Rc=Ut.delayedCall(.2,Cr).pause(),go=[Te,"visibilitychange",function(){var h=ce.innerWidth,d=ce.innerHeight;Te.hidden?(Hm=h,Gm=d):(Hm!==h||Gm!==d)&&Fa()},Te,"DOMContentLoaded",Cr,ce,"load",Cr,ce,"resize",Fa],gc(ui),le.forEach(function(h){return h.enable(0,1)}),l=0;l<re.length;l+=3)xc(hi,re[l],re[l+1]),xc(hi,re[l],re[l+2])}else if(Te){var c=function h(){s.enable(),Te.removeEventListener("DOMContentLoaded",h)};Te.addEventListener("DOMContentLoaded",c)}}},s.config=function(i){"limitCallbacks"in i&&(Of=!!i.limitCallbacks);var n=i.syncInterval;n&&clearInterval(pc)||(pc=n)&&setInterval(Jm,n),"ignoreMobileResize"in i&&(Vf=s.isTouch===1&&i.ignoreMobileResize),"autoRefreshEvents"in i&&(gc(hi)||gc(ui,i.autoRefreshEvents||"none"),rg=(i.autoRefreshEvents+"").indexOf("resize")===-1)},s.scrollerProxy=function(i,n){var r=Yi(i),o=re.indexOf(r),a=Lr(r);~o&&re.splice(o,a?6:2),n&&(a?Un.unshift(ce,n,Me,n,pn,n):Un.unshift(r,n))},s.clearMatchMedia=function(i){le.forEach(function(n){return n._ctx&&n._ctx.query===i&&n._ctx.kill(!0,!0)})},s.isInViewport=function(i,n,r){var o=(dn(i)?Yi(i):i).getBoundingClientRect(),a=o[r?Rr:Pr]*n||0;return r?o.right-a>0&&o.left+a<ce.innerWidth:o.bottom-a>0&&o.top+a<ce.innerHeight},s.positionInViewport=function(i,n,r){dn(i)&&(i=Yi(i));var o=i.getBoundingClientRect(),a=o[r?Rr:Pr],l=n==null?a/2:n in Ic?Ic[n]*a:~n.indexOf("%")?parseFloat(n)*a/100:parseFloat(n)||0;return r?(o.left+l)/ce.innerWidth:(o.top+l)/ce.innerHeight},s.killAll=function(i){if(le.slice(0).forEach(function(r){return r.vars.id!=="ScrollSmoother"&&r.kill()}),i!==!0){var n=Dr.killAll||[];Dr={},n.forEach(function(r){return r()})}},s}();te.version="3.15.1";te.saveStyles=function(s){return s?Va(s).forEach(function(t){if(t&&t.style){var e=fn.indexOf(t);e>=0&&fn.splice(e,5),fn.push(t,t.style.cssText,t.getBBox&&t.getAttribute("transform"),Ut.core.getCache(t),Wf())}}):fn};te.revert=function(s,t){return id(!s,t)};te.create=function(s,t){return new te(s,t)};te.refresh=function(s){return s?Fa(!0):(mo||te.register())&&Cr(!0)};te.update=function(s){return++re.cache&&ys(s===!0?2:0)};te.clearScrollMemory=xg;te.maxScroll=function(s,t){return Qn(s,t?Li:Qe)};te.getScrollFunc=function(s,t){return _s(Yi(s),t?Li:Qe)};te.getById=function(s){return Yf[s]};te.getAll=function(){return le.filter(function(s){return s.vars.id!=="ScrollSmoother"})};te.isScrolling=function(){return!!An};te.snapDirectional=ed;te.addEventListener=function(s,t){var e=Dr[s]||(Dr[s]=[]);~e.indexOf(t)||e.push(t)};te.removeEventListener=function(s,t){var e=Dr[s],i=e&&e.indexOf(t);i>=0&&e.splice(i,1)};te.batch=function(s,t){var e=[],i={},n=t.interval||.016,r=t.batchMax||1e9,o=function(c,h){var d=[],f=[],u=Ut.delayedCall(n,function(){h(d,f),d=[],f=[]}).pause();return function(m){d.length||u.restart(!0),d.push(m.trigger),f.push(m),r<=d.length&&u.progress(1)}},a;for(a in t)i[a]=a.substr(0,2)==="on"&&Ui(t[a])&&a!=="onRefreshInit"?o(a,t[a]):t[a];return Ui(r)&&(r=r(),ui(te,"refresh",function(){return r=t.batchMax()})),Va(s).forEach(function(l){var c={};for(a in i)c[a]=i[a];c.trigger=l,e.push(te.create(c))}),e};var eg=function(t,e,i,n){return e>n?t(n):e<0&&t(0),i>n?(n-e)/(i-e):i<0?e/(e-i):1},Hf=function s(t,e){e===!0?t.style.removeProperty("touch-action"):t.style.touchAction=e===!0?"auto":e?"pan-"+e+(Ye.isTouch?" pinch-zoom":""):"none",t===pn&&s(Me,e)},bc={auto:1,scroll:1},Fv=function(t){var e=t.event,i=t.target,n=t.axis,r=(e.changedTouches?e.changedTouches[0]:e).target,o=r._gsap||Ut.core.getCache(r),a=Ni(),l;if(!o._isScrollT||a-o._isScrollT>2e3){for(;r&&r!==Me&&(r.scrollHeight<=r.clientHeight&&r.scrollWidth<=r.clientWidth||!(bc[(l=En(r)).overflowY]||bc[l.overflowX]));)r=r.parentNode;o._isScroll=r&&r!==i&&!Lr(r)&&(bc[(l=En(r)).overflowY]||bc[l.overflowX]),o._isScrollT=a}(o._isScroll||n==="x")&&(e.stopPropagation(),e._gsapAllow=!0)},Sg=function(t,e,i,n){return Ye.create({target:t,capture:!0,debounce:!1,lockAxis:!0,type:e,onWheel:n=n&&Fv,onPress:n,onDrag:n,onScroll:n,onEnable:function(){return i&&ui(Te,Ye.eventTypes[0],ng,!1,!0)},onDisable:function(){return hi(Te,Ye.eventTypes[0],ng,!0)}})},Ov=/(input|label|select|textarea)/i,ig,ng=function(t){var e=Ov.test(t.target.tagName);(e||ig)&&(t._gsapAllow=!0,ig=e)},Bv=function(t){Ar(t)||(t={}),t.preventDefault=t.isNormalizer=t.allowClicks=!0,t.type||(t.type="wheel,touch"),t.debounce=!!t.debounce,t.id=t.id||"normalizer";var e=t,i=e.normalizeScrollX,n=e.momentum,r=e.allowNestedScroll,o=e.onRelease,a,l,c=Yi(t.target)||pn,h=Ut.core.globals().ScrollSmoother,d=h&&h.get(),f=Js&&(t.content&&Yi(t.content)||d&&t.content!==!1&&!d.smooth()&&d.content()),u=_s(c,Qe),m=_s(c,Li),_=1,p=(Ye.isTouch&&ce.visualViewport?ce.visualViewport.scale*ce.visualViewport.width:ce.outerWidth)/ce.innerWidth,g=0,y=Ui(n)?function(){return n(a)}:function(){return n||2.8},w,v,T=Sg(c,t.type,!0,r),E=function(){return v=!1},x=Kn,S=Kn,L=function(){l=Qn(c,Qe),S=Oa(Js?1:0,l),i&&(x=Oa(0,Qn(c,Li))),w=Ir},A=function(){f._gsap.y=Na(parseFloat(f._gsap.y)+u.offset)+"px",f.style.transform="matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, "+parseFloat(f._gsap.y)+", 0, 1)",u.offset=u.cacheID=0},U=function(){if(v){requestAnimationFrame(E);var V=Na(a.deltaY/2),F=S(u.v-V);if(f&&F!==u.v+u.offset){u.offset=F-u.v;var C=Na((parseFloat(f&&f._gsap.y)||0)-u.offset);f.style.transform="matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, "+C+", 0, 1)",f._gsap.y=C+"px",u.cacheID=re.cache,ys()}return!0}u.offset&&A(),v=!0},D,W,I,G,B=function(){L(),D.isActive()&&D.vars.scrollY>l&&(u()>l?D.progress(1)&&u(l):D.resetTo("scrollY",l))};return f&&Ut.set(f,{y:"+=0"}),t.ignoreCheck=function(N){return Js&&N.type==="touchmove"&&U(N)||_>1.05&&N.type!=="touchstart"||a.isGesturing||N.touches&&N.touches.length>1},t.onPress=function(){v=!1;var N=_;_=Na((ce.visualViewport&&ce.visualViewport.scale||1)/p),D.pause(),N!==_&&Hf(c,_>1.01?!0:i?!1:"x"),W=m(),I=u(),L(),w=Ir},t.onRelease=t.onGestureStart=function(N,V){if(u.offset&&A(),!V)G.restart(!0);else{re.cache++;var F=y(),C,Z;i&&(C=m(),Z=C+F*.05*-N.velocityX/.227,F*=eg(m,C,Z,Qn(c,Li)),D.vars.scrollX=x(Z)),C=u(),Z=C+F*.05*-N.velocityY/.227,F*=eg(u,C,Z,Qn(c,Qe)),D.vars.scrollY=S(Z),D.invalidate().duration(F).play(.01),(Js&&D.vars.scrollY>=l||C>=l-1)&&Ut.to({},{onUpdate:B,duration:F})}o&&o(N)},t.onWheel=function(){D._ts&&D.pause(),Ni()-g>1e3&&(w=0,g=Ni())},t.onChange=function(N,V,F,C,Z){if(Ir!==w&&L(),V&&i&&m(x(C[2]===V?W+(N.startX-N.x):m()+V-C[1])),F){u.offset&&A();var lt=Z[2]===F,vt=lt?I+N.startY-N.y:u()+F-Z[1],k=S(vt);lt&&vt!==k&&(I+=k-vt),u(k)}(F||V)&&ys()},t.onEnable=function(){Hf(c,i?!1:"x"),te.addEventListener("refresh",B),ui(ce,"resize",B),u.smooth&&(u.target.style.scrollBehavior="auto",u.smooth=m.smooth=!1),T.enable()},t.onDisable=function(){Hf(c,!0),hi(ce,"resize",B),te.removeEventListener("refresh",B),T.kill()},t.lockAxis=t.lockAxis!==!1,a=new Ye(t),a.iOS=Js,Js&&!u()&&u(1),Js&&Ut.ticker.add(Kn),G=a._dc,D=Ut.to(a,{ease:"power4",paused:!0,inherit:!1,scrollX:i?"+=0.1":"+=0",scrollY:"+=0.1",modifiers:{scrollY:yg(u,u(),function(){return D.pause()})},onUpdate:ys,onComplete:G.vars.onComplete}),a};te.sort=function(s){if(Ui(s))return le.sort(s);var t=ce.pageYOffset||0;return te.getAll().forEach(function(e){return e._sortY=e.trigger?t+e.trigger.getBoundingClientRect().top:e.start+ce.innerHeight}),le.sort(s||function(e,i){return(e.vars.refreshPriority||0)*-1e6+(e.vars.containerAnimation?1e6:e._sortY)-((i.vars.containerAnimation?1e6:i._sortY)+(i.vars.refreshPriority||0)*-1e6)})};te.observe=function(s){return new Ye(s)};te.normalizeScroll=function(s){if(typeof s>"u")return qi;if(s===!0&&qi)return qi.enable();if(s===!1){qi&&qi.kill(),qi=s;return}var t=s instanceof Ye?s:Bv(s);return qi&&qi.target===t.target&&qi.kill(),Lr(t.target)&&(qi=t),t};te.core={_getVelocityProp:dc,_inputObserver:Sg,_scrollers:re,_proxies:Un,bridge:{ss:function(){An||Nr("scrollStart"),An=Ni()},ref:function(){return Di}}};cg()&&Ut.registerPlugin(te);var Mg="1.3.30";function wg(s,t,e){return Math.max(s,Math.min(t,e))}function zv(s,t,e){return(1-e)*s+e*t}function kv(s,t,e,i){return zv(s,t,1-Math.exp(-e*i))}function Hv(s,t){return(s%t+t)%t}var Gv=.05,Vv=class{constructor(){Dt(this,"isRunning",!1);Dt(this,"value",0);Dt(this,"from",0);Dt(this,"to",0);Dt(this,"currentTime",0);Dt(this,"lerp");Dt(this,"duration");Dt(this,"easing");Dt(this,"onUpdate")}advance(s){if(!this.isRunning)return;let t=!1;if(this.duration&&this.easing){this.currentTime+=s;let e=wg(0,this.currentTime/this.duration,1);t=e>=1;let i=t?1:this.easing(e);this.value=this.from+(this.to-this.from)*i}else this.lerp?(this.value=kv(this.value,this.to,this.lerp*60,s),Math.abs(this.to-this.value)<Gv&&(this.value=this.to,t=!0)):(this.value=this.to,t=!0);t&&this.stop(),this.onUpdate?.(this.value,t)}stop(){this.isRunning=!1}fromTo(s,t,{lerp:e,duration:i,easing:n,onStart:r,onUpdate:o}){this.from=this.value=s,this.to=t,this.lerp=e,this.duration=i,this.easing=n,this.currentTime=0,this.isRunning=!0,r?.(),this.onUpdate=o}};function Wv(s,t){let e;return function(...i){clearTimeout(e),e=setTimeout(()=>{e=void 0,s.apply(this,i)},t)}}var Xv=class{constructor(s,t,{autoResize:e=!0,debounce:i=250}={}){Dt(this,"wrapper");Dt(this,"content");Dt(this,"width",0);Dt(this,"height",0);Dt(this,"scrollHeight",0);Dt(this,"scrollWidth",0);Dt(this,"debouncedResize");Dt(this,"wrapperResizeObserver");Dt(this,"contentResizeObserver");Dt(this,"resize",()=>{this.onWrapperResize(),this.onContentResize()});Dt(this,"onWrapperResize",()=>{this.wrapper instanceof Window?(this.width=window.innerWidth,this.height=window.innerHeight):(this.width=this.wrapper.clientWidth,this.height=this.wrapper.clientHeight)});Dt(this,"onContentResize",()=>{this.wrapper instanceof Window?(this.scrollHeight=this.content.scrollHeight,this.scrollWidth=this.content.scrollWidth):(this.scrollHeight=this.wrapper.scrollHeight,this.scrollWidth=this.wrapper.scrollWidth)});this.wrapper=s,this.content=t,e&&(this.debouncedResize=Wv(this.resize,i),this.wrapper instanceof Window?window.addEventListener("resize",this.debouncedResize):(this.wrapperResizeObserver=new ResizeObserver(this.debouncedResize),this.wrapperResizeObserver.observe(this.wrapper)),this.contentResizeObserver=new ResizeObserver(this.debouncedResize),this.contentResizeObserver.observe(this.content)),this.resize()}destroy(){this.wrapperResizeObserver?.disconnect(),this.contentResizeObserver?.disconnect(),this.wrapper===window&&this.debouncedResize&&window.removeEventListener("resize",this.debouncedResize)}get limit(){return{x:this.scrollWidth-this.width,y:this.scrollHeight-this.height}}},Eg=class{constructor(){Dt(this,"events",{})}emit(s,...t){let e=this.events[s]||[];for(let i=0,n=e.length;i<n;i++)e[i]?.(...t)}on(s,t){return this.events[s]?this.events[s].push(t):this.events[s]=[t],()=>{this.events[s]=this.events[s]?.filter(e=>t!==e)}}off(s,t){this.events[s]=this.events[s]?.filter(e=>t!==e)}destroy(){this.events={}}},Yv=100/6,Ks={passive:!1};function bg(s,t){return s===1?Yv:s===2?t:1}var qv=class{constructor(s,t={wheelMultiplier:1,touchMultiplier:1}){Dt(this,"element");Dt(this,"options");Dt(this,"touchStart",{x:0,y:0});Dt(this,"lastDelta",{x:0,y:0});Dt(this,"window",{width:0,height:0});Dt(this,"emitter",new Eg);Dt(this,"onTouchStart",s=>{let{clientX:t,clientY:e}=s.targetTouches?s.targetTouches[0]:s;this.touchStart.x=t,this.touchStart.y=e,this.lastDelta={x:0,y:0},this.emitter.emit("scroll",{deltaX:0,deltaY:0,event:s})});Dt(this,"onTouchMove",s=>{let{clientX:t,clientY:e}=s.targetTouches?s.targetTouches[0]:s,i=-(t-this.touchStart.x)*this.options.touchMultiplier,n=-(e-this.touchStart.y)*this.options.touchMultiplier;this.touchStart.x=t,this.touchStart.y=e,this.lastDelta={x:i,y:n},this.emitter.emit("scroll",{deltaX:i,deltaY:n,event:s})});Dt(this,"onTouchEnd",s=>{this.emitter.emit("scroll",{deltaX:this.lastDelta.x,deltaY:this.lastDelta.y,event:s})});Dt(this,"onWheel",s=>{let{deltaX:t,deltaY:e,deltaMode:i}=s,n=bg(i,this.window.width),r=bg(i,this.window.height);t*=n,e*=r,t*=this.options.wheelMultiplier,e*=this.options.wheelMultiplier,this.emitter.emit("scroll",{deltaX:t,deltaY:e,event:s})});Dt(this,"onWindowResize",()=>{this.window={width:window.innerWidth,height:window.innerHeight}});this.element=s,this.options=t,window.addEventListener("resize",this.onWindowResize),this.onWindowResize(),this.element.addEventListener("wheel",this.onWheel,Ks),this.element.addEventListener("touchstart",this.onTouchStart,Ks),this.element.addEventListener("touchmove",this.onTouchMove,Ks),this.element.addEventListener("touchend",this.onTouchEnd,Ks)}on(s,t){return this.emitter.on(s,t)}destroy(){this.emitter.destroy(),window.removeEventListener("resize",this.onWindowResize),this.element.removeEventListener("wheel",this.onWheel,Ks),this.element.removeEventListener("touchstart",this.onTouchStart,Ks),this.element.removeEventListener("touchmove",this.onTouchMove,Ks),this.element.removeEventListener("touchend",this.onTouchEnd,Ks)}},Tg=s=>Math.min(1,1.001-2**(-10*s)),Xa=new WeakMap,Ag=class Cg{constructor({wrapper:t=window,content:e=document.documentElement,eventsTarget:i=t,smoothWheel:n=!0,syncTouch:r=!1,syncTouchLerp:o=.075,touchInertiaExponent:a=1.7,duration:l,easing:c,lerp:h=.1,infinite:d=!1,orientation:f="vertical",gestureOrientation:u=f==="horizontal"?"both":"vertical",touchMultiplier:m=1,wheelMultiplier:_=1,autoResize:p=!0,prevent:g,virtualScroll:y,overscroll:w=!0,autoRaf:v=!1,anchors:T=!1,autoToggle:E=!1,allowNestedScroll:x=!1,__experimental__naiveDimensions:S=!1,naiveDimensions:L=S,stopInertiaOnNavigate:A=!1,respectReducedMotion:U=!0}={}){Dt(this,"_isScrolling",!1);Dt(this,"_isStopped",!1);Dt(this,"_isLocked",!1);Dt(this,"_isManuallyLocked",!1);Dt(this,"_preventNextNativeScrollEvent",!1);Dt(this,"_resetVelocityTimeout",null);Dt(this,"_rafId",null);Dt(this,"_isDraggingSelection",!1);Dt(this,"nestedInstances",new Set);Dt(this,"_nestedSweepFrame",0);Dt(this,"_adopter",null);Dt(this,"reducedMotionMediaQuery",window.matchMedia("(prefers-reduced-motion: reduce)"));Dt(this,"isTouching");Dt(this,"isIos");Dt(this,"time",0);Dt(this,"userData",{});Dt(this,"lastVelocity",0);Dt(this,"velocity",0);Dt(this,"direction",0);Dt(this,"options");Dt(this,"targetScroll");Dt(this,"animatedScroll");Dt(this,"animate",new Vv);Dt(this,"emitter",new Eg);Dt(this,"dimensions");Dt(this,"virtualScroll");Dt(this,"onScrollEnd",t=>{t instanceof CustomEvent||(this.isScrolling==="smooth"||this.isScrolling===!1)&&t.stopPropagation()});Dt(this,"dispatchScrollendEvent",()=>{this.options.wrapper.dispatchEvent(new CustomEvent("scrollend",{bubbles:this.options.wrapper===window,detail:{lenisScrollEnd:!0}}))});Dt(this,"onTransitionEnd",t=>{t.propertyName?.includes("overflow")&&t.target===this.rootElement&&this.checkOverflow()});Dt(this,"onClick",t=>{let e=t.composedPath().filter(n=>n instanceof HTMLAnchorElement&&n.href).map(n=>new URL(n.href)),i=new URL(window.location.href);if(this.options.anchors){let n=e.find(r=>i.host===r.host&&i.pathname===r.pathname&&r.hash);if(n){let r=typeof this.options.anchors=="object"&&this.options.anchors?this.options.anchors:void 0,o=decodeURIComponent(n.hash);this.scrollTo(o,r);return}}if(this.options.stopInertiaOnNavigate&&e.some(n=>i.host===n.host&&i.pathname!==n.pathname)){this.internalReset();return}});Dt(this,"onPointerDown",t=>{t.button===1&&this.internalReset()});Dt(this,"onVirtualScroll",t=>{if(typeof this.options.virtualScroll=="function"&&this.options.virtualScroll(t)===!1)return;let{deltaX:e,deltaY:i,event:n}=t;if(this.emitter.emit("virtual-scroll",{deltaX:e,deltaY:i,event:n}),n.ctrlKey||n.lenisStopPropagation)return;let r=n.type.includes("touch"),o=n.type.includes("wheel");if(r&&this.isIos&&(n.type==="touchstart"&&(this._isDraggingSelection=this.isTouchOnSelectionHandle(n)),this._isDraggingSelection)){n.type==="touchend"&&(this._isDraggingSelection=!1);return}this.isTouching=n.type==="touchstart"||n.type==="touchmove";let a=e===0&&i===0;if(this.options.syncTouch&&r&&n.type==="touchstart"&&a&&!this.isStopped&&!this.isLocked){this.internalReset();return}let l=this.options.gestureOrientation==="vertical"&&i===0||this.options.gestureOrientation==="horizontal"&&e===0,c=this.options.allowNestedScroll==="smooth";if(a||l&&!c)return;let h=Math.abs(e)>=Math.abs(i)?"horizontal":"vertical";if(this._adopter&&h!==(this.isHorizontal?"horizontal":"vertical"))return;let d=n.composedPath();d=d.slice(0,d.indexOf(this.rootElement));let f=this.options.prevent,u=v=>typeof f=="function"&&f?.(v)||v.hasAttribute?.("data-lenis-prevent")||h==="vertical"&&v.hasAttribute?.("data-lenis-prevent-vertical")||h==="horizontal"&&v.hasAttribute?.("data-lenis-prevent-horizontal")||r&&v.hasAttribute?.("data-lenis-prevent-touch")||o&&v.hasAttribute?.("data-lenis-prevent-wheel"),m=d.find(v=>v instanceof HTMLElement&&(u(v)||this.options.allowNestedScroll&&this.hasNestedScroll(v,{deltaX:e,deltaY:i})));if(m){c&&(o&&this.options.smoothWheel||r&&this.options.syncTouch)&&!d.slice(d.indexOf(m)).some(v=>v instanceof HTMLElement&&u(v))&&this.isNestedAdoptable(m)&&this.adoptNestedScroller(m,t);return}if(l)return;let _=this.options.syncTouch&&r||this.options.smoothWheel&&o,p=!_&&n.type==="touchmove"&&!n.cancelable;if(this.isStopped||this.isLocked&&!p){n.cancelable&&n.preventDefault();return}if(!_){this.isScrolling="native",this.isLocked=!1,this.animate.stop(),this.settleNativeScrollLater(),n.lenisStopPropagation=!0;return}let g=i;this.options.gestureOrientation==="both"?g=Math.abs(i)>Math.abs(e)?i:e:this.options.gestureOrientation==="horizontal"&&(g=e),(!this.options.overscroll||this.options.infinite||this.options.wrapper!==window&&this.limit>0&&(this.animatedScroll>0&&this.animatedScroll<this.limit||this.animatedScroll===0&&(this._adopter?g:i)>0||this.animatedScroll===this.limit&&(this._adopter?g:i)<0))&&(n.lenisStopPropagation=!0),n.cancelable&&n.preventDefault();let y=r&&this.options.syncTouch,w=r&&n.type==="touchend";w&&(g=Math.sign(g)*Math.abs(this.velocity)**this.options.touchInertiaExponent),this.scrollTo(this.targetScroll+g,{programmatic:!1,...y?{lerp:w?this.options.syncTouchLerp:1}:{lerp:this.options.lerp,duration:this.options.duration,easing:this.options.easing}})});Dt(this,"onNativeScroll",()=>{if(this._resetVelocityTimeout!==null&&(clearTimeout(this._resetVelocityTimeout),this._resetVelocityTimeout=null),this._preventNextNativeScrollEvent){this._preventNextNativeScrollEvent=!1;return}if(this.isScrolling===!1||this.isScrolling==="native"){let t=this.animatedScroll;this.animatedScroll=this.targetScroll=this.actualScroll,this.lastVelocity=this.velocity,this.velocity=this.animatedScroll-t,this.direction=Math.sign(this.animatedScroll-t),this.isStopped||(this.isScrolling="native"),this.emit(),this.settleNativeScrollLater()}});Dt(this,"raf",t=>{let e=this.time||t;if(this.time=t,this.animate.advance((t-e)*.001),this.nestedInstances.size>0){for(let i of this.nestedInstances)i.time=e,i.raf(t);++this._nestedSweepFrame>=60&&(this._nestedSweepFrame=0,this.sweepNestedInstances())}this.options.autoRaf&&(this._rafId=this.isAnimating?requestAnimationFrame(this.raf):null)});window.lenisVersion=Mg,window.lenis||(window.lenis={}),window.lenis.version=Mg,f==="horizontal"&&(window.lenis.horizontal=!0),r===!0&&(window.lenis.touch=!0),this.isIos=/(iPad|iPhone|iPod)/g.test(navigator.userAgent),(!t||t===document.documentElement)&&(t=window),typeof l=="number"&&typeof c!="function"?c=Tg:typeof c=="function"&&typeof l!="number"&&(l=1),this.options={wrapper:t,content:e,eventsTarget:i,smoothWheel:n,syncTouch:r,syncTouchLerp:o,touchInertiaExponent:a,duration:l,easing:c,lerp:h,infinite:d,gestureOrientation:u,orientation:f,touchMultiplier:m,wheelMultiplier:_,autoResize:p,prevent:g,virtualScroll:y,overscroll:w,autoRaf:v,anchors:T,autoToggle:E,allowNestedScroll:x,naiveDimensions:L,stopInertiaOnNavigate:A,respectReducedMotion:U},this.dimensions=new Xv(t,e,{autoResize:p}),this.updateClassName(),this.targetScroll=this.animatedScroll=this.actualScroll,this.options.wrapper.addEventListener("scroll",this.onNativeScroll),this.options.wrapper.addEventListener("scrollend",this.onScrollEnd,{capture:!0}),(this.options.anchors||this.options.stopInertiaOnNavigate)&&this.options.wrapper.addEventListener("click",this.onClick),this.options.wrapper.addEventListener("pointerdown",this.onPointerDown),this.virtualScroll=new qv(i,{touchMultiplier:m,wheelMultiplier:_}),this.virtualScroll.on("scroll",this.onVirtualScroll),this.options.autoToggle&&(this.checkOverflow(),this.rootElement.addEventListener("transitionend",this.onTransitionEnd)),Xa.set(this.rootElement,this)}static get(t){return Xa.get(t)}destroy(){for(let t of this.nestedInstances)t.destroy();this.nestedInstances.clear(),Xa.get(this.rootElement)===this&&Xa.delete(this.rootElement),this.emitter.destroy(),this._resetVelocityTimeout!==null&&(clearTimeout(this._resetVelocityTimeout),this._resetVelocityTimeout=null),this.options.wrapper.removeEventListener("scroll",this.onNativeScroll),this.options.wrapper.removeEventListener("scrollend",this.onScrollEnd,{capture:!0}),this.options.wrapper.removeEventListener("pointerdown",this.onPointerDown),(this.options.anchors||this.options.stopInertiaOnNavigate)&&this.options.wrapper.removeEventListener("click",this.onClick),this.options.autoToggle&&this.rootElement.removeEventListener("transitionend",this.onTransitionEnd),this.virtualScroll.destroy(),this.dimensions.destroy(),this.cleanUpClassName(),this._rafId&&cancelAnimationFrame(this._rafId)}on(t,e){return this.emitter.on(t,e)}off(t,e){return this.emitter.off(t,e)}get overflow(){let t=this.isHorizontal?"overflow-x":"overflow-y";return getComputedStyle(this.rootElement)[t]}checkOverflow(){["hidden","clip"].includes(this.overflow)?this.internalStop():this.internalStart()}setScroll(t){this.isHorizontal?this.options.wrapper.scrollTo({left:t,behavior:"instant"}):this.options.wrapper.scrollTo({top:t,behavior:"instant"})}isTouchOnSelectionHandle(t){let e=window.getSelection();if(!e||e.isCollapsed||e.rangeCount===0)return!1;let i=t.targetTouches[0]??t.changedTouches[0];if(!i)return!1;let n=e.getRangeAt(0).getClientRects();if(n.length===0)return!1;let r=n[0],o=n[n.length-1],a=40,l=Math.hypot(i.clientX-r.left,i.clientY-r.top)<=a,c=Math.hypot(i.clientX-o.right,i.clientY-o.bottom)<=a;return l||c}resize(){this.sweepNestedInstances(),this.dimensions.resize(),this.animatedScroll=this.targetScroll=this.actualScroll,this.emit()}emit(){this.emitter.emit("scroll",this)}settleNativeScrollLater(){this._resetVelocityTimeout!==null&&clearTimeout(this._resetVelocityTimeout),this._resetVelocityTimeout=setTimeout(()=>{this._resetVelocityTimeout=null,this.isScrolling!=="smooth"&&(this.isScrolling===!1&&this.velocity===0||(this.lastVelocity=this.velocity,this.velocity=0,this.isScrolling=!1,this.emit()))},400)}internalReset(){this.isLocked=!1,this.isScrolling=!1,this.animatedScroll=this.targetScroll=this.actualScroll,this.lastVelocity=this.velocity=0,this.animate.stop()}reset(){this.internalReset(),this.emit()}start(){if(this.isStopped){if(this.options.autoToggle){this.rootElement.style.removeProperty("overflow");return}this.internalStart()}}internalStart(){this.isStopped&&(this.internalReset(),this.isStopped=!1,this.emit())}stop(){if(!this.isStopped){if(this.options.autoToggle){this.rootElement.style.setProperty("overflow","clip");return}this.internalStop()}}internalStop(){this.isStopped||(this.internalReset(),this.isStopped=!0,this.emit())}lock(){this._isManuallyLocked=!0,this.updateClassName()}unlock(){this._isManuallyLocked=!1,this._isLocked=!1,this.updateClassName()}get isAnimating(){if(this.animate.isRunning)return!0;for(let t of this.nestedInstances)if(t.isAnimating)return!0;return!1}startRaf(){if(this._adopter)return this._adopter.startRaf();!this.options.autoRaf||this._rafId!==null||(this._rafId=requestAnimationFrame(t=>{this.time=t-1e3/60,this.raf(t)}))}scrollTo(t,{offset:e=0,immediate:i=!1,lock:n=!1,programmatic:r=!0,lerp:o=r?this.options.lerp:void 0,duration:a=r?this.options.duration:void 0,easing:l=r?this.options.easing:void 0,onStart:c,onComplete:h,force:d=!1,userData:f}={}){if(this.prefersReducedMotion&&(r?i=!0:(o=1,a=void 0,l=void 0)),(this.isStopped||this._isLocked)&&!d)return;let u=t,m=e;if(typeof u=="string"&&["top","left","start","#"].includes(u))u=0;else if(typeof u=="string"&&["bottom","right","end"].includes(u))u=this.limit;else{let _=null;if(typeof u=="string"?(_=u.startsWith("#")?document.getElementById(u.slice(1)):document.querySelector(u),_||(u==="#top"?u=0:console.warn("Lenis: Target not found",u))):u instanceof Element&&(_=u),_){if(this.options.wrapper!==window){let T=this.rootElement.getBoundingClientRect();m-=this.isHorizontal?T.left:T.top}let p=_.getBoundingClientRect(),g=getComputedStyle(_),y=this.isHorizontal?Number.parseFloat(g.scrollMarginLeft):Number.parseFloat(g.scrollMarginTop),w=getComputedStyle(this.rootElement),v=this.isHorizontal?Number.parseFloat(w.scrollPaddingLeft):Number.parseFloat(w.scrollPaddingTop);u=(this.isHorizontal?p.left:p.top)+this.animatedScroll-(Number.isNaN(y)?0:y)-(Number.isNaN(v)?0:v)}}if(typeof u=="number"){if(u+=m,this.options.infinite){if(r){this.targetScroll=this.animatedScroll=this.scroll;let _=u-this.animatedScroll;_>this.limit/2?u-=this.limit:_<-this.limit/2&&(u+=this.limit)}}else u=wg(0,u,this.limit);if(u===this.targetScroll){c?.(this),h?.(this);return}if(this.userData=f??{},i){this.animatedScroll=this.targetScroll=u,this.setScroll(this.scroll),this.internalReset(),this.preventNextNativeScrollEvent(),this.emit(),h?.(this),this.userData={},requestAnimationFrame(()=>{this.dispatchScrollendEvent()});return}r||(this.targetScroll=u),typeof a=="number"&&typeof l!="function"?l=Tg:typeof l=="function"&&typeof a!="number"&&(a=1),this.animate.fromTo(this.animatedScroll,u,{duration:a,easing:l,lerp:o,onStart:()=>{n&&(this.isLocked=!0),this.isScrolling="smooth",c?.(this)},onUpdate:(_,p)=>{this.isScrolling="smooth",this.lastVelocity=this.velocity,this.velocity=_-this.animatedScroll,this.direction=Math.sign(this.velocity),this.animatedScroll=_,this.setScroll(this.scroll),r&&(this.targetScroll=_),p||this.emit(),p&&(this.internalReset(),this.emit(),h?.(this),this.userData={},requestAnimationFrame(()=>{this.dispatchScrollendEvent()}),this.preventNextNativeScrollEvent())}}),this.startRaf()}}preventNextNativeScrollEvent(){this._preventNextNativeScrollEvent=!0,requestAnimationFrame(()=>{this._preventNextNativeScrollEvent=!1})}sweepNestedInstances(){for(let t of this.nestedInstances)t.rootElement.isConnected||(this.nestedInstances.delete(t),t.destroy())}isNestedAdoptable(t){return!(Xa.has(t)||t instanceof HTMLInputElement||t instanceof HTMLTextAreaElement||t instanceof HTMLSelectElement||t.isContentEditable)}adoptNestedScroller(t,e){let i=getComputedStyle(t),n=["auto","overlay","scroll"].includes(i.overflowX)&&t.scrollWidth>t.clientWidth,r=["auto","overlay","scroll"].includes(i.overflowY)&&t.scrollHeight>t.clientHeight,o=n&&!r?"horizontal":"vertical",a=window.lenis?.horizontal,l=new Cg({wrapper:t,content:t.firstElementChild??t,eventsTarget:t,orientation:o,gestureOrientation:o,smoothWheel:this.options.smoothWheel,syncTouch:this.options.syncTouch,syncTouchLerp:this.options.syncTouchLerp,touchInertiaExponent:this.options.touchInertiaExponent,duration:this.options.duration,easing:this.options.easing,lerp:this.options.lerp,touchMultiplier:this.options.touchMultiplier,wheelMultiplier:this.options.wheelMultiplier,autoResize:this.options.autoResize,prevent:this.options.prevent,overscroll:this.options.overscroll,allowNestedScroll:this.options.allowNestedScroll,naiveDimensions:this.options.naiveDimensions,respectReducedMotion:this.options.respectReducedMotion,infinite:!1,anchors:!1,autoToggle:!1,stopInertiaOnNavigate:!1,autoRaf:!1});l._adopter=this,window.lenis&&(window.lenis.horizontal=a),this.nestedInstances.add(l),e.event.type.includes("touch")&&(l.virtualScroll.touchStart.x=this.virtualScroll.touchStart.x,l.virtualScroll.touchStart.y=this.virtualScroll.touchStart.y,l.virtualScroll.lastDelta.x=this.virtualScroll.lastDelta.x,l.virtualScroll.lastDelta.y=this.virtualScroll.lastDelta.y),l.onVirtualScroll(e)}hasNestedScroll(t,{deltaX:e,deltaY:i}){let n=Date.now();t._lenis||(t._lenis={});let r=t._lenis,o,a,l,c,h,d,f,u,m,_;if(n-(r.time??0)>2e3){r.time=Date.now();let x=window.getComputedStyle(t);if(r.computedStyle=x,o=["auto","overlay","scroll"].includes(x.overflowX),a=["auto","overlay","scroll"].includes(x.overflowY),h=["auto"].includes(x.overscrollBehaviorX),d=["auto"].includes(x.overscrollBehaviorY),r.hasOverflowX=o,r.hasOverflowY=a,!(o||a))return!1;f=t.scrollWidth,u=t.scrollHeight,m=t.clientWidth,_=t.clientHeight,l=f>m,c=u>_,r.isScrollableX=l,r.isScrollableY=c,r.scrollWidth=f,r.scrollHeight=u,r.clientWidth=m,r.clientHeight=_,r.hasOverscrollBehaviorX=h,r.hasOverscrollBehaviorY=d}else l=r.isScrollableX,c=r.isScrollableY,o=r.hasOverflowX,a=r.hasOverflowY,f=r.scrollWidth,u=r.scrollHeight,m=r.clientWidth,_=r.clientHeight,h=r.hasOverscrollBehaviorX,d=r.hasOverscrollBehaviorY;if(!(o&&l||a&&c))return!1;let p=Math.abs(e)>=Math.abs(i)?"horizontal":"vertical",g,y,w,v,T,E;if(p==="horizontal")g=Math.round(t.scrollLeft),y=f-m,w=e,v=o,T=l,E=h;else if(p==="vertical")g=Math.round(t.scrollTop),y=u-_,w=i,v=a,T=c,E=d;else return!1;return!E&&(g>=y||g<=0)?!0:(w>0?g<y:g>0)&&v&&T}get rootElement(){return this.options.wrapper===window?document.documentElement:this.options.wrapper}get limit(){return this.options.naiveDimensions?this.isHorizontal?this.rootElement.scrollWidth-this.rootElement.clientWidth:this.rootElement.scrollHeight-this.rootElement.clientHeight:this.dimensions.limit[this.isHorizontal?"x":"y"]}get isHorizontal(){return this.options.orientation==="horizontal"}get actualScroll(){let t=this.options.wrapper;return this.isHorizontal?t.scrollX??t.scrollLeft:t.scrollY??t.scrollTop}get scroll(){return this.options.infinite?Hv(this.animatedScroll,this.limit):this.animatedScroll}get progress(){return this.limit===0?1:this.scroll/this.limit}get isScrolling(){return this._isScrolling}set isScrolling(t){this._isScrolling!==t&&(this._isScrolling=t,this.updateClassName())}get isStopped(){return this._isStopped}set isStopped(t){this._isStopped!==t&&(this._isStopped=t,this.updateClassName())}get isLocked(){return this._isLocked||this._isManuallyLocked}set isLocked(t){this._isLocked!==t&&(this._isLocked=t,this.updateClassName())}get isSmooth(){return this.isScrolling==="smooth"}get prefersReducedMotion(){return this.options.respectReducedMotion&&this.reducedMotionMediaQuery.matches}get className(){let t="lenis";return this.options.autoToggle&&(t+=" lenis-autoToggle"),this.isStopped&&(t+=" lenis-stopped"),this.isLocked&&(t+=" lenis-locked"),this.isScrolling&&(t+=" lenis-scrolling"),this.isScrolling==="smooth"&&(t+=" lenis-smooth"),t}updateClassName(){this.cleanUpClassName(),this.className.split(" ").forEach(t=>{this.rootElement.classList.add(t)})}cleanUpClassName(){for(let t of Array.from(this.rootElement.classList))(t==="lenis"||t.startsWith("lenis-"))&&this.rootElement.classList.remove(t)}};var Oh="187";var o_=0,Ud=1,a_=2;var Xr=1,l_=2,ta=3,lr=0,Ki=1,os=2,Is=0,ea=1,cr=2,Fd=3,Od=4,c_=5;var Yr=100,h_=101,u_=102,f_=103,d_=104,p_=200,m_=201,g_=202,__=203,Bd=204,zd=205,x_=206,v_=207,y_=208,S_=209,M_=210,b_=211,T_=212,w_=213,E_=214,ah=0,lh=1,ch=2,zo=3,hh=4,uh=5,fh=6,dh=7,kd=0,A_=1,C_=2,as=0,xl=1,vl=2,yl=3,Ls=4,Sl=5,Ml=6,bl=7;var Hd=300,qr=301,ia=302,Bh=303,zh=304,zr=1e3,ts=1001,ph=1002,pi=1003,R_=1004;var Tl=1005;var Si=1006,kh=1007;var Ds=1008;var rn=1009,Gd=1010,Vd=1011,na=1012,Hh=1013,Vn=1014,Wn=1015,bi=1016,Gh=1017,Vh=1018,Zr=1020,Wd=35902,Xd=35899,Yd=1021,qd=1022,Xn=1023,Cs=1026,Ns=1027,Zd=1028,Wh=1029,hr=1030,Xh=1031;var Yh=1033,wl=33776,El=33777,Al=33778,Cl=33779,qh=35840,Zh=35841,Jh=35842,$h=35843,Kh=36196,Qh=37492,jh=37496,tu=37488,eu=37489,Rl=37490,iu=37491,nu=37808,su=37809,ru=37810,ou=37811,au=37812,lu=37813,cu=37814,hu=37815,uu=37816,fu=37817,du=37818,pu=37819,mu=37820,gu=37821,_u=36492,xu=36494,vu=36495,yu=36283,Su=36284,Pl=36285,Mu=36286;var tl=2300,mh=2301,sh=2302,Ed=2303,Ad=2400,Cd=2401,Rd=2402;var P_=3200,Jd=3201;var bu=0,I_=1,vn="",qe="srgb",el="srgb-linear",il="linear",xe="srgb";var rh=7680;var L_=519,D_=512,N_=513,U_=514,$d=515,F_=516,O_=517,Kd=518,Qd=519,jd=35044;var tp="300 es",Rn=2e3,ko=2001;function Zv(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function Jv(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function Ho(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function B_(){let s=Ho("canvas");return s.style.display="block",s}var Rg={},Go=null;function nl(...s){let t="THREE."+s.shift();Go?Go("log",t,...s):console.log(t,...s)}function z_(s){let t=s[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=s[1];e&&e.isStackTrace?s[0]+=" "+e.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function Yt(...s){s=z_(s);let t="THREE."+s.shift();if(Go)Go("warn",t,...s);else{let e=s[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...s)}}function Xt(...s){s=z_(s);let t="THREE."+s.shift();if(Go)Go("error",t,...s);else{let e=s[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...s)}}function ja(...s){let t=s.join(" ");t in Rg||(Rg[t]=!0,Yt(...s))}function k_(s,t,e){return new Promise(function(i,n){function r(){switch(s.clientWaitSync(t,s.SYNC_FLUSH_COMMANDS_BIT,0)){case s.WAIT_FAILED:n();break;case s.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:i()}}setTimeout(r,e)})}var H_={[ah]:ah,[ch]:fh,[hh]:hh,[zo]:uh,[lh]:lh,[fh]:ch,[dh]:dh,[uh]:zo},is=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){let i=this._listeners;return i===void 0?!1:i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){let i=this._listeners;if(i===void 0)return;let n=i[t];if(n!==void 0){let r=n.indexOf(e);r!==-1&&n.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let i=e[t.type];if(i!==void 0){t.target=this;let n=i.slice(0);for(let r=0,o=n.length;r<o;r++)n[r].call(this,t);t.target=null}}},Fi=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var nd=Math.PI/180,gh=180/Math.PI;function Jr(){let s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Fi[s&255]+Fi[s>>8&255]+Fi[s>>16&255]+Fi[s>>24&255]+"-"+Fi[t&255]+Fi[t>>8&255]+"-"+Fi[t>>16&15|64]+Fi[t>>24&255]+"-"+Fi[e&63|128]+Fi[e>>8&255]+"-"+Fi[e>>16&255]+Fi[e>>24&255]+Fi[i&255]+Fi[i>>8&255]+Fi[i>>16&255]+Fi[i>>24&255]).toLowerCase()}function pe(s,t,e){return Math.max(t,Math.min(e,s))}function $v(s,t){return(s%t+t)%t}function sd(s,t,e){return(1-e)*s+e*t}function G_(s){return Math.pow(2,Math.floor(Math.log(s)/Math.LN2))}function Tu(s){switch(s.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function V_(s,t){if(t.constructor===Float32Array)return s;let e=Tu(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(s/e,-1)}function W_(s,t){if(t.constructor===Float32Array)return s;let e=Tu(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(s*e)}var rp=class rp{constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,i=this.y,n=t.elements;return this.x=n[0]*e+n[3]*i+n[6],this.y=n[1]*e+n[4]*i+n[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=pe(this.x,t.x,e.x),this.y=pe(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=pe(this.x,t,e),this.y=pe(this.y,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(pe(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(pe(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let i=Math.cos(e),n=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*i-o*n+t.x,this.y=r*n+o*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};rp.prototype.isVector2=!0;var Ht=rp,ns=class{constructor(t=0,e=0,i=0,n=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=n}static slerpFlat(t,e,i,n,r,o,a){let l=i[n+0],c=i[n+1],h=i[n+2],d=i[n+3],f=r[o+0],u=r[o+1],m=r[o+2],_=r[o+3];if(d!==_||l!==f||c!==u||h!==m){let p=l*f+c*u+h*m+d*_;p<0&&(f=-f,u=-u,m=-m,_=-_,p=-p);let g=1-a;if(p<.9995){let y=Math.acos(p),w=Math.sin(y);g=Math.sin(g*y)/w,a=Math.sin(a*y)/w,l=l*g+f*a,c=c*g+u*a,h=h*g+m*a,d=d*g+_*a}else{l=l*g+f*a,c=c*g+u*a,h=h*g+m*a,d=d*g+_*a;let y=1/Math.sqrt(l*l+c*c+h*h+d*d);l*=y,c*=y,h*=y,d*=y}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=d}static multiplyQuaternionsFlat(t,e,i,n,r,o){let a=i[n],l=i[n+1],c=i[n+2],h=i[n+3],d=r[o],f=r[o+1],u=r[o+2],m=r[o+3];return t[e]=a*m+h*d+l*u-c*f,t[e+1]=l*m+h*f+c*d-a*u,t[e+2]=c*m+h*u+a*f-l*d,t[e+3]=h*m-a*d-l*f-c*u,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,n){return this._x=t,this._y=e,this._z=i,this._w=n,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let i=t._x,n=t._y,r=t._z,o=t._order,a=Math.cos,l=Math.sin,c=a(i/2),h=a(n/2),d=a(r/2),f=l(i/2),u=l(n/2),m=l(r/2);switch(o){case"XYZ":this._x=f*h*d+c*u*m,this._y=c*u*d-f*h*m,this._z=c*h*m+f*u*d,this._w=c*h*d-f*u*m;break;case"YXZ":this._x=f*h*d+c*u*m,this._y=c*u*d-f*h*m,this._z=c*h*m-f*u*d,this._w=c*h*d+f*u*m;break;case"ZXY":this._x=f*h*d-c*u*m,this._y=c*u*d+f*h*m,this._z=c*h*m+f*u*d,this._w=c*h*d-f*u*m;break;case"ZYX":this._x=f*h*d-c*u*m,this._y=c*u*d+f*h*m,this._z=c*h*m-f*u*d,this._w=c*h*d+f*u*m;break;case"YZX":this._x=f*h*d+c*u*m,this._y=c*u*d+f*h*m,this._z=c*h*m-f*u*d,this._w=c*h*d-f*u*m;break;case"XZY":this._x=f*h*d-c*u*m,this._y=c*u*d-f*h*m,this._z=c*h*m+f*u*d,this._w=c*h*d+f*u*m;break;default:Yt("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let i=e/2,n=Math.sin(i);return this._x=t.x*n,this._y=t.y*n,this._z=t.z*n,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,i=e[0],n=e[4],r=e[8],o=e[1],a=e[5],l=e[9],c=e[2],h=e[6],d=e[10],f=i+a+d;if(f>0){let u=.5/Math.sqrt(f+1);this._w=.25/u,this._x=(h-l)*u,this._y=(r-c)*u,this._z=(o-n)*u}else if(i>a&&i>d){let u=2*Math.sqrt(1+i-a-d);this._w=(h-l)/u,this._x=.25*u,this._y=(n+o)/u,this._z=(r+c)/u}else if(a>d){let u=2*Math.sqrt(1+a-i-d);this._w=(r-c)/u,this._x=(n+o)/u,this._y=.25*u,this._z=(l+h)/u}else{let u=2*Math.sqrt(1+d-i-a);this._w=(o-n)/u,this._x=(r+c)/u,this._y=(l+h)/u,this._z=.25*u}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<1e-8?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(pe(this.dot(t),-1,1)))}rotateTowards(t,e){let i=this.angleTo(t);if(i===0)return this;let n=Math.min(1,e/i);return this.slerp(t,n),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let i=t._x,n=t._y,r=t._z,o=t._w,a=e._x,l=e._y,c=e._z,h=e._w;return this._x=i*h+o*a+n*c-r*l,this._y=n*h+o*l+r*a-i*c,this._z=r*h+o*c+i*l-n*a,this._w=o*h-i*a-n*l-r*c,this._onChangeCallback(),this}slerp(t,e){let i=t._x,n=t._y,r=t._z,o=t._w,a=this.dot(t);a<0&&(i=-i,n=-n,r=-r,o=-o,a=-a);let l=1-e;if(a<.9995){let c=Math.acos(a),h=Math.sin(c);l=Math.sin(l*c)/h,e=Math.sin(e*c)/h,this._x=this._x*l+i*e,this._y=this._y*l+n*e,this._z=this._z*l+r*e,this._w=this._w*l+o*e,this._onChangeCallback()}else this._x=this._x*l+i*e,this._y=this._y*l+n*e,this._z=this._z*l+r*e,this._w=this._w*l+o*e,this.normalize();return this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),n=Math.sqrt(1-i),r=Math.sqrt(i);return this.set(n*Math.sin(t),n*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},op=class op{constructor(t=0,e=0,i=0){this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Pg.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Pg.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,i=this.y,n=this.z,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6]*n,this.y=r[1]*e+r[4]*i+r[7]*n,this.z=r[2]*e+r[5]*i+r[8]*n,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,i=this.y,n=this.z,r=t.elements,o=1/(r[3]*e+r[7]*i+r[11]*n+r[15]);return this.x=(r[0]*e+r[4]*i+r[8]*n+r[12])*o,this.y=(r[1]*e+r[5]*i+r[9]*n+r[13])*o,this.z=(r[2]*e+r[6]*i+r[10]*n+r[14])*o,this}applyQuaternion(t){let e=this.x,i=this.y,n=this.z,r=t.x,o=t.y,a=t.z,l=t.w,c=2*(o*n-a*i),h=2*(a*e-r*n),d=2*(r*i-o*e);return this.x=e+l*c+o*d-a*h,this.y=i+l*h+a*c-r*d,this.z=n+l*d+r*h-o*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,i=this.y,n=this.z,r=t.elements;return this.x=r[0]*e+r[4]*i+r[8]*n,this.y=r[1]*e+r[5]*i+r[9]*n,this.z=r[2]*e+r[6]*i+r[10]*n,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=pe(this.x,t.x,e.x),this.y=pe(this.y,t.y,e.y),this.z=pe(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=pe(this.x,t,e),this.y=pe(this.y,t,e),this.z=pe(this.z,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(pe(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let i=t.x,n=t.y,r=t.z,o=e.x,a=e.y,l=e.z;return this.x=n*l-r*a,this.y=r*o-i*l,this.z=i*a-n*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return rd.copy(this).projectOnVector(t),this.sub(rd)}reflect(t){return this.sub(rd.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(pe(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y,n=this.z-t.z;return e*e+i*i+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){let n=Math.sin(e)*t;return this.x=n*Math.sin(i),this.y=Math.cos(e)*t,this.z=n*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),n=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=n,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};op.prototype.isVector3=!0;var tt=op,rd=new tt,Pg=new ns,ap=class ap{constructor(t,e,i,n,r,o,a,l,c){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,n,r,o,a,l,c)}set(t,e,i,n,r,o,a,l,c){let h=this.elements;return h[0]=t,h[1]=n,h[2]=a,h[3]=e,h[4]=r,h[5]=l,h[6]=i,h[7]=o,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,n=e.elements,r=this.elements,o=i[0],a=i[3],l=i[6],c=i[1],h=i[4],d=i[7],f=i[2],u=i[5],m=i[8],_=n[0],p=n[3],g=n[6],y=n[1],w=n[4],v=n[7],T=n[2],E=n[5],x=n[8];return r[0]=o*_+a*y+l*T,r[3]=o*p+a*w+l*E,r[6]=o*g+a*v+l*x,r[1]=c*_+h*y+d*T,r[4]=c*p+h*w+d*E,r[7]=c*g+h*v+d*x,r[2]=f*_+u*y+m*T,r[5]=f*p+u*w+m*E,r[8]=f*g+u*v+m*x,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[1],n=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8];return e*o*h-e*a*c-i*r*h+i*a*l+n*r*c-n*o*l}invert(){let t=this.elements,e=t[0],i=t[1],n=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8],d=h*o-a*c,f=a*l-h*r,u=c*r-o*l,m=e*d+i*f+n*u;if(m===0)return this.set(0,0,0,0,0,0,0,0,0);let _=1/m;return t[0]=d*_,t[1]=(n*c-h*i)*_,t[2]=(a*i-n*o)*_,t[3]=f*_,t[4]=(h*e-n*l)*_,t[5]=(n*r-a*e)*_,t[6]=u*_,t[7]=(i*l-c*e)*_,t[8]=(o*e-i*r)*_,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,n,r,o,a){let l=Math.cos(r),c=Math.sin(r);return this.set(i*l,i*c,-i*(l*o+c*a)+o+t,-n*c,n*l,-n*(-c*o+l*a)+a+e,0,0,1),this}scale(t,e){return ja("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(od.makeScale(t,e)),this}rotate(t){return ja("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(od.makeRotation(-t)),this}translate(t,e){return ja("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(od.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,i=t.elements;for(let n=0;n<9;n++)if(e[n]!==i[n])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}};ap.prototype.isMatrix3=!0;var Kt=ap,od=new Kt,Ig=new Kt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Lg=new Kt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Kv(){let s={enabled:!0,workingColorSpace:el,spaces:{},convert:function(n,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===xe&&(n.r=As(n.r),n.g=As(n.g),n.b=As(n.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(n.applyMatrix3(this.spaces[r].toXYZ),n.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===xe&&(n.r=Bo(n.r),n.g=Bo(n.g),n.b=Bo(n.b))),n},workingToColorSpace:function(n,r){return this.convert(n,this.workingColorSpace,r)},colorSpaceToWorking:function(n,r){return this.convert(n,r,this.workingColorSpace)},getPrimaries:function(n){return this.spaces[n].primaries},getTransfer:function(n){return n===vn?il:this.spaces[n].transfer},getToneMappingMode:function(n){return this.spaces[n].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(n,r=this.workingColorSpace){return n.fromArray(this.spaces[r].luminanceCoefficients)},define:function(n){Object.assign(this.spaces,n)},_getMatrix:function(n,r,o){return n.copy(this.spaces[o].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(n){return this.spaces[n].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(n=this.workingColorSpace){return this.spaces[n].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],i=[.3127,.329];return s.define({[el]:{primaries:t,whitePoint:i,transfer:il,toXYZ:Ig,fromXYZ:Lg,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:qe},outputColorSpaceConfig:{drawingBufferColorSpace:qe}},[qe]:{primaries:t,whitePoint:i,transfer:xe,toXYZ:Ig,fromXYZ:Lg,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:qe}}}),s}var he=Kv();function As(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Bo(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}var yo,_h=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let i;if(t instanceof HTMLCanvasElement)i=t;else{yo===void 0&&(yo=Ho("canvas")),yo.width=t.width,yo.height=t.height;let n=yo.getContext("2d");t instanceof ImageData?n.putImageData(t,0,0):n.drawImage(t,0,0,t.width,t.height),i=yo}return i.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Ho("canvas");e.width=t.width,e.height=t.height;let i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);let n=i.getImageData(0,0,t.width,t.height),r=n.data;for(let o=0;o<r.length;o++)r[o]=As(r[o]/255)*255;return i.putImageData(n,0,0),e}else if(t.data){let e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(As(e[i]/255)*255):e[i]=As(e[i]);return{data:e,width:t.width,height:t.height}}else return Yt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Qv=0,Vo=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Qv++}),this.uuid=Jr(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let i={uuid:this.uuid,url:""},n=this.data;if(n!==null){let r;if(Array.isArray(n)){r=[];for(let o=0,a=n.length;o<a;o++)n[o].isDataTexture?r.push(ad(n[o].image)):r.push(ad(n[o]))}else r=ad(n);i.url=r}return e||(t.images[this.uuid]=i),i}};function ad(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?_h.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(Yt("Texture: Unable to serialize Texture."),{})}var jv=0,ld=new tt,zi=class s extends is{constructor(t=s.DEFAULT_IMAGE,e=s.DEFAULT_MAPPING,i=ts,n=ts,r=Si,o=Ds,a=Xn,l=rn,c=s.DEFAULT_ANISOTROPY,h=vn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:jv++}),this.uuid=Jr(),this.name="",this.source=new Vo(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=n,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new Ht(0,0),this.repeat=new Ht(1,1),this.center=new Ht(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Kt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(ld).x}get height(){return this.source.getSize(ld).y}get depth(){return this.source.getSize(ld).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let i=t[e];if(i===void 0){Yt(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let n=this[e];if(n===void 0){Yt(`Texture.setValues(): property '${e}' does not exist.`);continue}n&&i&&n.isVector2&&i.isVector2||n&&i&&n.isVector3&&i.isVector3||n&&i&&n.isMatrix3&&i.isMatrix3?n.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Hd)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case zr:t.x=t.x-Math.floor(t.x);break;case ts:t.x=t.x<0?0:1;break;case ph:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case zr:t.y=t.y-Math.floor(t.y);break;case ts:t.y=t.y<0?0:1;break;case ph:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};zi.DEFAULT_IMAGE=null;zi.DEFAULT_MAPPING=Hd;zi.DEFAULT_ANISOTROPY=1;var lp=class lp{constructor(t=0,e=0,i=0,n=1){this.x=t,this.y=e,this.z=i,this.w=n}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,n){return this.x=t,this.y=e,this.z=i,this.w=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,i=this.y,n=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*i+o[8]*n+o[12]*r,this.y=o[1]*e+o[5]*i+o[9]*n+o[13]*r,this.z=o[2]*e+o[6]*i+o[10]*n+o[14]*r,this.w=o[3]*e+o[7]*i+o[11]*n+o[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,n,r,l=t.elements,c=l[0],h=l[4],d=l[8],f=l[1],u=l[5],m=l[9],_=l[2],p=l[6],g=l[10];if(Math.abs(h-f)<.01&&Math.abs(d-_)<.01&&Math.abs(m-p)<.01){if(Math.abs(h+f)<.1&&Math.abs(d+_)<.1&&Math.abs(m+p)<.1&&Math.abs(c+u+g-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let w=(c+1)/2,v=(u+1)/2,T=(g+1)/2,E=(h+f)/4,x=(d+_)/4,S=(m+p)/4;return w>v&&w>T?w<.01?(i=0,n=.707106781,r=.707106781):(i=Math.sqrt(w),n=E/i,r=x/i):v>T?v<.01?(i=.707106781,n=0,r=.707106781):(n=Math.sqrt(v),i=E/n,r=S/n):T<.01?(i=.707106781,n=.707106781,r=0):(r=Math.sqrt(T),i=x/r,n=S/r),this.set(i,n,r,e),this}let y=Math.sqrt((p-m)*(p-m)+(d-_)*(d-_)+(f-h)*(f-h));return Math.abs(y)<.001&&(y=1),this.x=(p-m)/y,this.y=(d-_)/y,this.z=(f-h)/y,this.w=Math.acos((c+u+g-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=pe(this.x,t.x,e.x),this.y=pe(this.y,t.y,e.y),this.z=pe(this.z,t.z,e.z),this.w=pe(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=pe(this.x,t,e),this.y=pe(this.y,t,e),this.z=pe(this.z,t,e),this.w=pe(this.w,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(pe(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};lp.prototype.isVector4=!0;var Oe=lp,xh=class extends is{constructor(t=1,e=1,i={}){super(),i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Si,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},i),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=i.depth,this.scissor=new Oe(0,0,t,e),this.scissorTest=!1,this.viewport=new Oe(0,0,t,e),this.textures=[];let n=i.count;for(let r=0;r<n;r++)this.textures[r]=new zi({width:t,height:e,depth:i.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(i),this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveColorBuffer=i.resolveColorBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.storeMultisampledColorBuffer=i.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=i.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=i.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=i.depthTexture,this.samples=i.samples,this.multiview=i.multiview,this.useArrayDepthTexture=i.useArrayDepthTexture}_setTextureOptions(t={}){let e={minFilter:Si,generateMipmaps:!1,flipY:!1,internalFormat:null};t.mapping!==void 0&&(e.mapping=t.mapping),t.wrapS!==void 0&&(e.wrapS=t.wrapS),t.wrapT!==void 0&&(e.wrapT=t.wrapT),t.wrapR!==void 0&&(e.wrapR=t.wrapR),t.magFilter!==void 0&&(e.magFilter=t.magFilter),t.minFilter!==void 0&&(e.minFilter=t.minFilter),t.format!==void 0&&(e.format=t.format),t.type!==void 0&&(e.type=t.type),t.anisotropy!==void 0&&(e.anisotropy=t.anisotropy),t.colorSpace!==void 0&&(e.colorSpace=t.colorSpace),t.flipY!==void 0&&(e.flipY=t.flipY),t.generateMipmaps!==void 0&&(e.generateMipmaps=t.generateMipmaps),t.mipmapsAutoUpdate!==void 0&&(e.mipmapsAutoUpdate=t.mipmapsAutoUpdate),t.internalFormat!==void 0&&(e.internalFormat=t.internalFormat);for(let i=0;i<this.textures.length;i++)this.textures[i].setValues(e)}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}set depthTexture(t){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),t!==null&&t.renderTarget===null&&(t.renderTarget=this),this._depthTexture=t}get depthTexture(){return this._depthTexture}setSize(t,e,i=1){if(this.width!==t||this.height!==e||this.depth!==i){this.width=t,this.height=e,this.depth=i;for(let n=0,r=this.textures.length;n<r;n++)this.textures[n].image.width=t,this.textures[n].image.height=e,this.textures[n].image.depth=i,this.textures[n].isData3DTexture!==!0&&(this.textures[n].isArrayTexture=this.textures[n].image.depth>1);this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let e=0,i=t.textures.length;e<i;e++){this.textures[e]=t.textures[e].clone(),this.textures[e].isRenderTargetTexture=!0,this.textures[e].renderTarget=this;let n=Object.assign({},t.textures[e].image);this.textures[e].source=new Vo(n)}if(this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveColorBuffer=t.resolveColorBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,this.storeMultisampledColorBuffer=t.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=t.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=t.storeMultisampledStencilBuffer,t.depthTexture!==null)if(t.depthTexture.renderTarget===t){let e=t.depthTexture.clone();e.renderTarget=null,this.depthTexture=e}else this.depthTexture=t.depthTexture;else this.depthTexture=null;return this.samples=t.samples,this.multiview=t.multiview,this.useArrayDepthTexture=t.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},oi=class extends xh{constructor(t=1,e=1,i={}){super(t,e,i),this.isWebGLRenderTarget=!0}},sl=class extends zi{constructor(t=null,e=1,i=1,n=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:i,depth:n},this.magFilter=pi,this.minFilter=pi,this.wrapR=ts,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var vh=class extends zi{constructor(t=null,e=1,i=1,n=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:i,depth:n},this.magFilter=pi,this.minFilter=pi,this.wrapR=ts,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(t){return super.copy(t),this.wrapR=t.wrapR,this}};var Fh=class Fh{constructor(t,e,i,n,r,o,a,l,c,h,d,f,u,m,_,p){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,n,r,o,a,l,c,h,d,f,u,m,_,p)}set(t,e,i,n,r,o,a,l,c,h,d,f,u,m,_,p){let g=this.elements;return g[0]=t,g[4]=e,g[8]=i,g[12]=n,g[1]=r,g[5]=o,g[9]=a,g[13]=l,g[2]=c,g[6]=h,g[10]=d,g[14]=f,g[3]=u,g[7]=m,g[11]=_,g[15]=p,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new Fh().fromArray(this.elements)}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){let e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),i.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,i=t.elements,n=1/So.setFromMatrixColumn(t,0).length(),r=1/So.setFromMatrixColumn(t,1).length(),o=1/So.setFromMatrixColumn(t,2).length();return e[0]=i[0]*n,e[1]=i[1]*n,e[2]=i[2]*n,e[3]=0,e[4]=i[4]*r,e[5]=i[5]*r,e[6]=i[6]*r,e[7]=0,e[8]=i[8]*o,e[9]=i[9]*o,e[10]=i[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,i=t.x,n=t.y,r=t.z,o=Math.cos(i),a=Math.sin(i),l=Math.cos(n),c=Math.sin(n),h=Math.cos(r),d=Math.sin(r);if(t.order==="XYZ"){let f=o*h,u=o*d,m=a*h,_=a*d;e[0]=l*h,e[4]=-l*d,e[8]=c,e[1]=u+m*c,e[5]=f-_*c,e[9]=-a*l,e[2]=_-f*c,e[6]=m+u*c,e[10]=o*l}else if(t.order==="YXZ"){let f=l*h,u=l*d,m=c*h,_=c*d;e[0]=f+_*a,e[4]=m*a-u,e[8]=o*c,e[1]=o*d,e[5]=o*h,e[9]=-a,e[2]=u*a-m,e[6]=_+f*a,e[10]=o*l}else if(t.order==="ZXY"){let f=l*h,u=l*d,m=c*h,_=c*d;e[0]=f-_*a,e[4]=-o*d,e[8]=m+u*a,e[1]=u+m*a,e[5]=o*h,e[9]=_-f*a,e[2]=-o*c,e[6]=a,e[10]=o*l}else if(t.order==="ZYX"){let f=o*h,u=o*d,m=a*h,_=a*d;e[0]=l*h,e[4]=m*c-u,e[8]=f*c+_,e[1]=l*d,e[5]=_*c+f,e[9]=u*c-m,e[2]=-c,e[6]=a*l,e[10]=o*l}else if(t.order==="YZX"){let f=o*l,u=o*c,m=a*l,_=a*c;e[0]=l*h,e[4]=_-f*d,e[8]=m*d+u,e[1]=d,e[5]=o*h,e[9]=-a*h,e[2]=-c*h,e[6]=u*d+m,e[10]=f-_*d}else if(t.order==="XZY"){let f=o*l,u=o*c,m=a*l,_=a*c;e[0]=l*h,e[4]=-d,e[8]=c*h,e[1]=f*d+_,e[5]=o*h,e[9]=u*d-m,e[2]=m*d-u,e[6]=a*h,e[10]=_*d+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(ty,t,ey)}lookAt(t,e,i){let n=this.elements;return mn.subVectors(t,e),mn.lengthSq()===0&&(mn.z=1),mn.normalize(),Qs.crossVectors(i,mn),Qs.lengthSq()===0&&(Math.abs(i.z)===1?mn.x+=1e-4:mn.z+=1e-4,mn.normalize(),Qs.crossVectors(i,mn)),Qs.normalize(),Dc.crossVectors(mn,Qs),n[0]=Qs.x,n[4]=Dc.x,n[8]=mn.x,n[1]=Qs.y,n[5]=Dc.y,n[9]=mn.y,n[2]=Qs.z,n[6]=Dc.z,n[10]=mn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,n=e.elements,r=this.elements,o=i[0],a=i[4],l=i[8],c=i[12],h=i[1],d=i[5],f=i[9],u=i[13],m=i[2],_=i[6],p=i[10],g=i[14],y=i[3],w=i[7],v=i[11],T=i[15],E=n[0],x=n[4],S=n[8],L=n[12],A=n[1],U=n[5],D=n[9],W=n[13],I=n[2],G=n[6],B=n[10],N=n[14],V=n[3],F=n[7],C=n[11],Z=n[15];return r[0]=o*E+a*A+l*I+c*V,r[4]=o*x+a*U+l*G+c*F,r[8]=o*S+a*D+l*B+c*C,r[12]=o*L+a*W+l*N+c*Z,r[1]=h*E+d*A+f*I+u*V,r[5]=h*x+d*U+f*G+u*F,r[9]=h*S+d*D+f*B+u*C,r[13]=h*L+d*W+f*N+u*Z,r[2]=m*E+_*A+p*I+g*V,r[6]=m*x+_*U+p*G+g*F,r[10]=m*S+_*D+p*B+g*C,r[14]=m*L+_*W+p*N+g*Z,r[3]=y*E+w*A+v*I+T*V,r[7]=y*x+w*U+v*G+T*F,r[11]=y*S+w*D+v*B+T*C,r[15]=y*L+w*W+v*N+T*Z,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[4],n=t[8],r=t[12],o=t[1],a=t[5],l=t[9],c=t[13],h=t[2],d=t[6],f=t[10],u=t[14],m=t[3],_=t[7],p=t[11],g=t[15],y=l*u-c*f,w=a*u-c*d,v=a*f-l*d,T=o*u-c*h,E=o*f-l*h,x=o*d-a*h;return e*(_*y-p*w+g*v)-i*(m*y-p*T+g*E)+n*(m*w-_*T+g*x)-r*(m*v-_*E+p*x)}determinantAffine(){let t=this.elements,e=t[0],i=t[4],n=t[8],r=t[1],o=t[5],a=t[9],l=t[2],c=t[6],h=t[10];return e*(o*h-a*c)-i*(r*h-a*l)+n*(r*c-o*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){let n=this.elements;return t.isVector3?(n[12]=t.x,n[13]=t.y,n[14]=t.z):(n[12]=t,n[13]=e,n[14]=i),this}invert(){let t=this.elements,e=t[0],i=t[1],n=t[2],r=t[3],o=t[4],a=t[5],l=t[6],c=t[7],h=t[8],d=t[9],f=t[10],u=t[11],m=t[12],_=t[13],p=t[14],g=t[15],y=e*a-i*o,w=e*l-n*o,v=e*c-r*o,T=i*l-n*a,E=i*c-r*a,x=n*c-r*l,S=h*_-d*m,L=h*p-f*m,A=h*g-u*m,U=d*p-f*_,D=d*g-u*_,W=f*g-u*p,I=y*W-w*D+v*U+T*A-E*L+x*S;if(I===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let G=1/I;return t[0]=(a*W-l*D+c*U)*G,t[1]=(n*D-i*W-r*U)*G,t[2]=(_*x-p*E+g*T)*G,t[3]=(f*E-d*x-u*T)*G,t[4]=(l*A-o*W-c*L)*G,t[5]=(e*W-n*A+r*L)*G,t[6]=(p*v-m*x-g*w)*G,t[7]=(h*x-f*v+u*w)*G,t[8]=(o*D-a*A+c*S)*G,t[9]=(i*A-e*D-r*S)*G,t[10]=(m*E-_*v+g*y)*G,t[11]=(d*v-h*E-u*y)*G,t[12]=(a*L-o*U-l*S)*G,t[13]=(e*U-i*L+n*S)*G,t[14]=(_*w-m*T-p*y)*G,t[15]=(h*T-d*w+f*y)*G,this}scale(t){let e=this.elements,i=t.x,n=t.y,r=t.z;return e[0]*=i,e[4]*=n,e[8]*=r,e[1]*=i,e[5]*=n,e[9]*=r,e[2]*=i,e[6]*=n,e[10]*=r,e[3]*=i,e[7]*=n,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],n=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,n))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let i=Math.cos(e),n=Math.sin(e),r=1-i,o=t.x,a=t.y,l=t.z,c=r*o,h=r*a;return this.set(c*o+i,c*a-n*l,c*l+n*a,0,c*a+n*l,h*a+i,h*l-n*o,0,c*l-n*a,h*l+n*o,r*l*l+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,n,r,o){return this.set(1,i,r,0,t,1,o,0,e,n,1,0,0,0,0,1),this}compose(t,e,i){let n=this.elements,r=e._x,o=e._y,a=e._z,l=e._w,c=r+r,h=o+o,d=a+a,f=r*c,u=r*h,m=r*d,_=o*h,p=o*d,g=a*d,y=l*c,w=l*h,v=l*d,T=i.x,E=i.y,x=i.z;return n[0]=(1-(_+g))*T,n[1]=(u+v)*T,n[2]=(m-w)*T,n[3]=0,n[4]=(u-v)*E,n[5]=(1-(f+g))*E,n[6]=(p+y)*E,n[7]=0,n[8]=(m+w)*x,n[9]=(p-y)*x,n[10]=(1-(f+_))*x,n[11]=0,n[12]=t.x,n[13]=t.y,n[14]=t.z,n[15]=1,this}decompose(t,e,i){let n=this.elements;t.x=n[12],t.y=n[13],t.z=n[14];let r=this.determinantAffine();if(r===0)return i.set(1,1,1),e.identity(),this;let o=So.set(n[0],n[1],n[2]).length(),a=So.set(n[4],n[5],n[6]).length(),l=So.set(n[8],n[9],n[10]).length();r<0&&(o=-o),Fn.copy(this);let c=1/o,h=1/a,d=1/l;return Fn.elements[0]*=c,Fn.elements[1]*=c,Fn.elements[2]*=c,Fn.elements[4]*=h,Fn.elements[5]*=h,Fn.elements[6]*=h,Fn.elements[8]*=d,Fn.elements[9]*=d,Fn.elements[10]*=d,e.setFromRotationMatrix(Fn),i.x=o,i.y=a,i.z=l,this}makePerspective(t,e,i,n,r,o,a=Rn,l=!1){let c=this.elements,h=2*r/(e-t),d=2*r/(i-n),f=(e+t)/(e-t),u=(i+n)/(i-n),m,_;if(l)m=r/(o-r),_=o*r/(o-r);else if(a===Rn)m=-(o+r)/(o-r),_=-2*o*r/(o-r);else if(a===ko)m=-o/(o-r),_=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=f,c[12]=0,c[1]=0,c[5]=d,c[9]=u,c[13]=0,c[2]=0,c[6]=0,c[10]=m,c[14]=_,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,i,n,r,o,a=Rn,l=!1){let c=this.elements,h=2/(e-t),d=2/(i-n),f=-(e+t)/(e-t),u=-(i+n)/(i-n),m,_;if(l)m=1/(o-r),_=o/(o-r);else if(a===Rn)m=-2/(o-r),_=-(o+r)/(o-r);else if(a===ko)m=-1/(o-r),_=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=h,c[4]=0,c[8]=0,c[12]=f,c[1]=0,c[5]=d,c[9]=0,c[13]=u,c[2]=0,c[6]=0,c[10]=m,c[14]=_,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){let e=this.elements,i=t.elements;for(let n=0;n<16;n++)if(e[n]!==i[n])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}};Fh.prototype.isMatrix4=!0;var Ie=Fh,So=new tt,Fn=new Ie,ty=new tt(0,0,0),ey=new tt(1,1,1),Qs=new tt,Dc=new tt,mn=new tt,Dg=new Ie,Ng=new ns,Rs=class s{constructor(t=0,e=0,i=0,n=s.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=n}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,n=this._order){return this._x=t,this._y=e,this._z=i,this._order=n,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){let n=t.elements,r=n[0],o=n[4],a=n[8],l=n[1],c=n[5],h=n[9],d=n[2],f=n[6],u=n[10];switch(e){case"XYZ":this._y=Math.asin(pe(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,u),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(f,c),this._z=0);break;case"YXZ":this._x=Math.asin(-pe(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,u),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(pe(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-d,u),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-pe(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(f,u),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(pe(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(a,u));break;case"XZY":this._z=Math.asin(-pe(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(f,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,u),this._y=0);break;default:Yt("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return Dg.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Dg,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Ng.setFromEuler(this),this.setFromQuaternion(Ng,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Rs.DEFAULT_ORDER="XYZ";var Wo=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},iy=0,Ug=new tt,Mo=new ns,Ss=new Ie,Nc=new tt,Ya=new tt,ny=new tt,sy=new ns,Fg=new tt(1,0,0),Og=new tt(0,1,0),Bg=new tt(0,0,1),zg={type:"added"},ry={type:"removed"},bo={type:"childadded",child:null},cd={type:"childremoved",child:null},mi=class s extends is{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:iy++}),this.uuid=Jr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=s.DEFAULT_UP.clone();let t=new tt,e=new Rs,i=new ns,n=new tt(1,1,1);function r(){i.setFromEuler(e,!1)}function o(){e.setFromQuaternion(i,void 0,!1)}e._onChange(r),i._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:n},modelViewMatrix:{value:new Ie},normalMatrix:{value:new Kt}}),this.matrix=new Ie,this.matrixWorld=new Ie,this.matrixAutoUpdate=s.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=s.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Wo,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Mo.setFromAxisAngle(t,e),this.quaternion.multiply(Mo),this}rotateOnWorldAxis(t,e){return Mo.setFromAxisAngle(t,e),this.quaternion.premultiply(Mo),this}rotateX(t){return this.rotateOnAxis(Fg,t)}rotateY(t){return this.rotateOnAxis(Og,t)}rotateZ(t){return this.rotateOnAxis(Bg,t)}translateOnAxis(t,e){return Ug.copy(t).applyQuaternion(this.quaternion),this.position.add(Ug.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Fg,t)}translateY(t){return this.translateOnAxis(Og,t)}translateZ(t){return this.translateOnAxis(Bg,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(Ss.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?Nc.copy(t):Nc.set(t,e,i);let n=this.parent;this.updateWorldMatrix(!0,!1),Ya.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Ss.lookAt(Ya,Nc,this.up):Ss.lookAt(Nc,Ya,this.up),this.quaternion.setFromRotationMatrix(Ss),n&&(Ss.extractRotation(n.matrixWorld),Mo.setFromRotationMatrix(Ss),this.quaternion.premultiply(Mo.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(Xt("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(zg),bo.child=t,this.dispatchEvent(bo),bo.child=null):Xt("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(ry),cd.child=t,this.dispatchEvent(cd),cd.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),Ss.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),Ss.multiply(t.parent.matrixWorld)),t.applyMatrix4(Ss),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(zg),bo.child=t,this.dispatchEvent(bo),bo.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,n=this.children.length;i<n;i++){let o=this.children[i].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);let n=this.children;for(let r=0,o=n.length;r<o;r++)n[r].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ya,t,ny),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ya,sy,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let i=0,n=e.length;i<n;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let i=0,n=e.length;i<n;i++)e[i].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,i=t.y,n=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*i-r[8]*n,r[13]+=i-r[1]*e-r[5]*i-r[9]*n,r[14]+=n-r[2]*e-r[6]*i-r[10]*n}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let i=0,n=e.length;i<n;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e,i=!1){let n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),e===!0){let r=this.children;for(let o=0,a=r.length;o<a;o++)r[o].updateWorldMatrix(!1,!0,i)}}toJSON(t){let e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let n={};n.uuid=this.uuid,n.type=this.type,n.name=this.name,n.castShadow=this.castShadow,n.receiveShadow=this.receiveShadow,n.visible=this.visible,n.frustumCulled=this.frustumCulled,n.renderOrder=this.renderOrder,n.static=this.static,n.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(n.userData=this.userData),n.layers=this.layers.mask,n.matrix=this.matrix.toArray(),n.up=this.up.toArray(),this.pivot!==null&&(n.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(n.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(n.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(n.type="InstancedMesh",n.count=this.count,n.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(n.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(n.type="BatchedMesh",n.perObjectFrustumCulled=this.perObjectFrustumCulled,n.sortObjects=this.sortObjects,n.drawRanges=this._drawRanges,n.reservedRanges=this._reservedRanges,n.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),n.instanceInfo=this._instanceInfo.map(a=>({...a})),n.availableInstanceIds=this._availableInstanceIds.slice(),n.availableGeometryIds=this._availableGeometryIds.slice(),n.nextIndexStart=this._nextIndexStart,n.nextVertexStart=this._nextVertexStart,n.geometryCount=this._geometryCount,n.maxInstanceCount=this._maxInstanceCount,n.maxVertexCount=this._maxVertexCount,n.maxIndexCount=this._maxIndexCount,n.geometryInitialized=this._geometryInitialized,n.matricesTexture=this._matricesTexture.toJSON(t),n.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(n.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(n.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(n.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?n.background=this.background.toJSON():this.background.isTexture&&(n.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(n.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){n.geometry=r(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let d=l[c];r(t.shapes,d)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(n.bindMode=this.bindMode,n.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),n.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(t.materials,this.material[l]));n.material=a}else n.material=r(t.materials,this.material);if(this.children.length>0){n.children=[];for(let a=0;a<this.children.length;a++)n.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){n.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];n.animations.push(r(t.animations,l))}}if(e){let a=o(t.geometries),l=o(t.materials),c=o(t.textures),h=o(t.images),d=o(t.shapes),f=o(t.skeletons),u=o(t.animations),m=o(t.nodes);a.length>0&&(i.geometries=a),l.length>0&&(i.materials=l),c.length>0&&(i.textures=c),h.length>0&&(i.images=h),d.length>0&&(i.shapes=d),f.length>0&&(i.skeletons=f),u.length>0&&(i.animations=u),m.length>0&&(i.nodes=m)}return i.object=n,i;function o(a){let l=[];for(let c in a){let h=a[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){let n=t.children[i];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};mi.DEFAULT_UP=new tt(0,1,0);mi.DEFAULT_MATRIX_AUTO_UPDATE=!0;mi.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var es=class extends mi{constructor(){super(),this.isGroup=!0,this.type="Group"}},oy={type:"move"},Xo=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new es,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new es,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new tt,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new tt),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new es,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new tt,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new tt,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let i of t.hand.values())this._getHandJoint(e,i)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,i){let n=null,r=null,o=null,a=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){o=!0;for(let _ of t.hand.values()){let p=e.getJointPose(_,i),g=this._getHandJoint(c,_);p!==null&&(g.matrix.fromArray(p.transform.matrix),g.matrix.decompose(g.position,g.quaternion,g.scale),g.matrixWorldNeedsUpdate=!0,g.jointRadius=p.radius),g.visible=p!==null}let h=c.joints["index-finger-tip"],d=c.joints["thumb-tip"],f=h.position.distanceTo(d.position),u=.02,m=.005;c.inputState.pinching&&f>u+m?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&f<=u-m&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,i),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:t,target:this})));a!==null&&(n=e.getPose(t.targetRaySpace,i),n===null&&r!==null&&(n=r),n!==null&&(a.matrix.fromArray(n.transform.matrix),a.matrix.decompose(a.position,a.quaternion,a.scale),a.matrixWorldNeedsUpdate=!0,n.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(n.linearVelocity)):a.hasLinearVelocity=!1,n.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(n.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(oy)))}return a!==null&&(a.visible=n!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let i=new es;i.matrixAutoUpdate=!1,i.visible=!1,t.joints[e.jointName]=i,t.add(i)}return t.joints[e.jointName]}},X_={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},js={h:0,s:0,l:0},Uc={h:0,s:0,l:0};function hd(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}var Zt=class{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){let n=t;n&&n.isColor?this.copy(n):typeof n=="number"?this.setHex(n):typeof n=="string"&&this.setStyle(n)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=qe){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,he.colorSpaceToWorking(this,e),this}setRGB(t,e,i,n=he.workingColorSpace){return this.r=t,this.g=e,this.b=i,he.colorSpaceToWorking(this,n),this}setHSL(t,e,i,n=he.workingColorSpace){if(t=$v(t,1),e=pe(e,0,1),i=pe(i,0,1),e===0)this.r=this.g=this.b=i;else{let r=i<=.5?i*(1+e):i+e-i*e,o=2*i-r;this.r=hd(o,r,t+1/3),this.g=hd(o,r,t),this.b=hd(o,r,t-1/3)}return he.colorSpaceToWorking(this,n),this}setStyle(t,e=qe){function i(r){r!==void 0&&parseFloat(r)<1&&Yt("Color: Alpha component of "+t+" will be ignored.")}let n;if(n=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,o=n[1],a=n[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return i(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return i(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return i(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:Yt("Color: Unknown color model "+t)}}else if(n=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=n[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);Yt("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=qe){let i=X_[t.toLowerCase()];return i!==void 0?this.setHex(i,e):Yt("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=As(t.r),this.g=As(t.g),this.b=As(t.b),this}copyLinearToSRGB(t){return this.r=Bo(t.r),this.g=Bo(t.g),this.b=Bo(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=qe){return he.workingToColorSpace(Oi.copy(this),t),Math.round(pe(Oi.r*255,0,255))*65536+Math.round(pe(Oi.g*255,0,255))*256+Math.round(pe(Oi.b*255,0,255))}getHexString(t=qe){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=he.workingColorSpace){he.workingToColorSpace(Oi.copy(this),e);let i=Oi.r,n=Oi.g,r=Oi.b,o=Math.max(i,n,r),a=Math.min(i,n,r),l,c,h=(a+o)/2;if(a===o)l=0,c=0;else{let d=o-a;switch(c=h<=.5?d/(o+a):d/(2-o-a),o){case i:l=(n-r)/d+(n<r?6:0);break;case n:l=(r-i)/d+2;break;case r:l=(i-n)/d+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=he.workingColorSpace){return he.workingToColorSpace(Oi.copy(this),e),t.r=Oi.r,t.g=Oi.g,t.b=Oi.b,t}getStyle(t=qe){he.workingToColorSpace(Oi.copy(this),t);let e=Oi.r,i=Oi.g,n=Oi.b;return t!==qe?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${n.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(n*255)})`}offsetHSL(t,e,i){return this.getHSL(js),this.setHSL(js.h+t,js.s+e,js.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(js),t.getHSL(Uc);let i=sd(js.h,Uc.h,e),n=sd(js.s,Uc.s,e),r=sd(js.l,Uc.l,e);return this.setHSL(i,n,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,i=this.g,n=this.b,r=t.elements;return this.r=r[0]*e+r[3]*i+r[6]*n,this.g=r[1]*e+r[4]*i+r[7]*n,this.b=r[2]*e+r[5]*i+r[8]*n,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Oi=new Zt;Zt.NAMES=X_;var kr=class extends mi{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new Rs,this.environmentIntensity=1,this.environmentRotation=new Rs,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),this.background=t.background!==null?t.background.clone():null,this.environment=t.environment!==null?t.environment.clone():null,this.fog=t.fog!==null?t.fog.clone():null,this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),this.overrideMaterial=t.overrideMaterial!==null?t.overrideMaterial.clone():null,this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),e.object.backgroundBlurriness=this.backgroundBlurriness,e.object.backgroundIntensity=this.backgroundIntensity,e.object.backgroundRotation=this.backgroundRotation.toArray(),e.object.environmentIntensity=this.environmentIntensity,e.object.environmentRotation=this.environmentRotation.toArray(),e}},On=new tt,Ms=new tt,ud=new tt,bs=new tt,To=new tt,wo=new tt,kg=new tt,fd=new tt,dd=new tt,pd=new tt,md=new Oe,gd=new Oe,_d=new Oe,Es=class s{constructor(t=new tt,e=new tt,i=new tt){this.a=t,this.b=e,this.c=i}static getNormal(t,e,i,n){n.subVectors(i,e),On.subVectors(t,e),n.cross(On);let r=n.lengthSq();return r>0?n.multiplyScalar(1/Math.sqrt(r)):n.set(0,0,0)}static getBarycoord(t,e,i,n,r){On.subVectors(n,e),Ms.subVectors(i,e),ud.subVectors(t,e);let o=On.dot(On),a=On.dot(Ms),l=On.dot(ud),c=Ms.dot(Ms),h=Ms.dot(ud),d=o*c-a*a;if(d===0)return r.set(0,0,0),null;let f=1/d,u=(c*l-a*h)*f,m=(o*h-a*l)*f;return r.set(1-u-m,m,u)}static containsPoint(t,e,i,n){return this.getBarycoord(t,e,i,n,bs)===null?!1:bs.x>=0&&bs.y>=0&&bs.x+bs.y<=1}static getInterpolation(t,e,i,n,r,o,a,l){return this.getBarycoord(t,e,i,n,bs)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,bs.x),l.addScaledVector(o,bs.y),l.addScaledVector(a,bs.z),l)}static getInterpolatedAttribute(t,e,i,n,r,o){return md.setScalar(0),gd.setScalar(0),_d.setScalar(0),md.fromBufferAttribute(t,e),gd.fromBufferAttribute(t,i),_d.fromBufferAttribute(t,n),o.setScalar(0),o.addScaledVector(md,r.x),o.addScaledVector(gd,r.y),o.addScaledVector(_d,r.z),o}static isFrontFacing(t,e,i,n){return On.subVectors(i,e),Ms.subVectors(t,e),On.cross(Ms).dot(n)<0}set(t,e,i){return this.a.copy(t),this.b.copy(e),this.c.copy(i),this}setFromPointsAndIndices(t,e,i,n){return this.a.copy(t[e]),this.b.copy(t[i]),this.c.copy(t[n]),this}setFromAttributeAndIndices(t,e,i,n){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,n),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return On.subVectors(this.c,this.b),Ms.subVectors(this.a,this.b),On.cross(Ms).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return s.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return s.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,i,n,r){return s.getInterpolation(t,this.a,this.b,this.c,e,i,n,r)}containsPoint(t){return s.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return s.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let i=this.a,n=this.b,r=this.c,o,a;To.subVectors(n,i),wo.subVectors(r,i),fd.subVectors(t,i);let l=To.dot(fd),c=wo.dot(fd);if(l<=0&&c<=0)return e.copy(i);dd.subVectors(t,n);let h=To.dot(dd),d=wo.dot(dd);if(h>=0&&d<=h)return e.copy(n);let f=l*d-h*c;if(f<=0&&l>=0&&h<=0&&l-h>0)return o=l/(l-h),e.copy(i).addScaledVector(To,o);pd.subVectors(t,r);let u=To.dot(pd),m=wo.dot(pd);if(m>=0&&u<=m)return e.copy(r);let _=u*c-l*m;if(_<=0&&c>=0&&m<=0)return a=c/(c-m),e.copy(i).addScaledVector(wo,a);let p=h*m-u*d;if(p<=0&&d-h>=0&&u-m>=0)return kg.subVectors(r,n),a=(d-h)/(d-h+(u-m)),e.copy(n).addScaledVector(kg,a);let g=1/(p+_+f);return o=_*g,a=f*g,e.copy(i).addScaledVector(To,o).addScaledVector(wo,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},nr=class{constructor(t=new tt(1/0,1/0,1/0),e=new tt(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(Bn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(Bn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let i=Bn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let i=t.geometry;if(i!==void 0){let r=i.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,Bn):Bn.fromBufferAttribute(r,o),Bn.applyMatrix4(t.matrixWorld),this.expandByPoint(Bn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Fc.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Fc.copy(i.boundingBox)),Fc.applyMatrix4(t.matrixWorld),this.union(Fc)}let n=t.children;for(let r=0,o=n.length;r<o;r++)this.expandByObject(n[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Bn),Bn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(qa),Oc.subVectors(this.max,qa),Eo.subVectors(t.a,qa),Ao.subVectors(t.b,qa),Co.subVectors(t.c,qa),tr.subVectors(Ao,Eo),er.subVectors(Co,Ao),Ur.subVectors(Eo,Co);let e=[0,-tr.z,tr.y,0,-er.z,er.y,0,-Ur.z,Ur.y,tr.z,0,-tr.x,er.z,0,-er.x,Ur.z,0,-Ur.x,-tr.y,tr.x,0,-er.y,er.x,0,-Ur.y,Ur.x,0];return!xd(e,Eo,Ao,Co,Oc)||(e=[1,0,0,0,1,0,0,0,1],!xd(e,Eo,Ao,Co,Oc))?!1:(Bc.crossVectors(tr,er),e=[Bc.x,Bc.y,Bc.z],xd(e,Eo,Ao,Co,Oc))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Bn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Bn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Ts[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Ts[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Ts[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Ts[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Ts[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Ts[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Ts[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Ts[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Ts),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},Ts=[new tt,new tt,new tt,new tt,new tt,new tt,new tt,new tt],Bn=new tt,Fc=new nr,Eo=new tt,Ao=new tt,Co=new tt,tr=new tt,er=new tt,Ur=new tt,qa=new tt,Oc=new tt,Bc=new tt,Fr=new tt;function xd(s,t,e,i,n){for(let r=0,o=s.length-3;r<=o;r+=3){Fr.fromArray(s,r);let a=n.x*Math.abs(Fr.x)+n.y*Math.abs(Fr.y)+n.z*Math.abs(Fr.z),l=t.dot(Fr),c=e.dot(Fr),h=i.dot(Fr);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>a)return!1}return!0}var ti=new tt,zc=new Ht,ay=0,Bi=class extends is{constructor(t,e,i=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:ay++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=jd,this.updateRanges=[],this.gpuType=Wn,this.version=0,this._normalizationScale=t!==void 0?Tu(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let n=0,r=this.itemSize;n<r;n++)this.array[t+n]=e.array[i+n];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)zc.fromBufferAttribute(this,e),zc.applyMatrix3(t),this.setXY(e,zc.x,zc.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)ti.fromBufferAttribute(this,e),ti.applyMatrix3(t),this.setXYZ(e,ti.x,ti.y,ti.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)ti.fromBufferAttribute(this,e),ti.applyMatrix4(t),this.setXYZ(e,ti.x,ti.y,ti.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)ti.fromBufferAttribute(this,e),ti.applyNormalMatrix(t),this.setXYZ(e,ti.x,ti.y,ti.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)ti.fromBufferAttribute(this,e),ti.transformDirection(t),this.setXYZ(e,ti.x,ti.y,ti.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=this._denormalize(i)),i}setComponent(t,e,i){return this.normalized&&(i=this._normalize(i)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=n,this}setXYZW(t,e,i,n,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),n=this._normalize(n),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=n,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):V_(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):W_(t,this.array)}};var rl=class extends Bi{constructor(t,e,i){super(new Uint16Array(t),e,i)}};var ol=class extends Bi{constructor(t,e,i){super(new Uint32Array(t),e,i)}};var di=class extends Bi{constructor(t,e,i){super(new Float32Array(t),e,i)}},ly=new nr,Za=new tt,vd=new tt,Hr=class{constructor(t=new tt,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let i=this.center;e!==void 0?i.copy(e):ly.setFromPoints(t).getCenter(i);let n=0;for(let r=0,o=t.length;r<o;r++)n=Math.max(n,i.distanceToSquared(t[r]));return this.radius=Math.sqrt(n),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Za.subVectors(t,this.center);let e=Za.lengthSq();if(e>this.radius*this.radius){let i=Math.sqrt(e),n=(i-this.radius)*.5;this.center.addScaledVector(Za,n/i),this.radius+=n}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(vd.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Za.copy(t.center).add(vd)),this.expandByPoint(Za.copy(t.center).sub(vd))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},cy=0,Cn=new Ie,yd=new mi,Ro=new tt,gn=new nr,Ja=new nr,fi=new tt,Mi=class s extends is{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:cy++}),this.uuid=Jr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Zv(t)?ol:rl)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let r=new Kt().getNormalMatrix(t);i.applyNormalMatrix(r),i.needsUpdate=!0}let n=this.attributes.tangent;return n!==void 0&&(n.transformDirection(t),n.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Cn.makeRotationFromQuaternion(t),this.applyMatrix4(Cn),this}rotateX(t){return Cn.makeRotationX(t),this.applyMatrix4(Cn),this}rotateY(t){return Cn.makeRotationY(t),this.applyMatrix4(Cn),this}rotateZ(t){return Cn.makeRotationZ(t),this.applyMatrix4(Cn),this}translate(t,e,i){return Cn.makeTranslation(t,e,i),this.applyMatrix4(Cn),this}scale(t,e,i){return Cn.makeScale(t,e,i),this.applyMatrix4(Cn),this}lookAt(t){return yd.lookAt(t),yd.updateMatrix(),this.applyMatrix4(yd.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ro).negate(),this.translate(Ro.x,Ro.y,Ro.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let i=[];for(let n=0,r=t.length;n<r;n++){let o=t[n];i.push(o.x,o.y,o.z||0)}this.setAttribute("position",new di(i,3))}else{let i=Math.min(t.length,e.count);for(let n=0;n<i;n++){let r=t[n];e.setXYZ(n,r.x,r.y,r.z||0)}t.length>e.count&&Yt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new nr);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Xt("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new tt(-1/0,-1/0,-1/0),new tt(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,n=e.length;i<n;i++){let r=e[i];gn.setFromBufferAttribute(r),this.morphTargetsRelative?(fi.addVectors(this.boundingBox.min,gn.min),this.boundingBox.expandByPoint(fi),fi.addVectors(this.boundingBox.max,gn.max),this.boundingBox.expandByPoint(fi)):(this.boundingBox.expandByPoint(gn.min),this.boundingBox.expandByPoint(gn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Xt('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Hr);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Xt("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new tt,1/0);return}if(t){let i=this.boundingSphere.center;if(gn.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){let a=e[r];Ja.setFromBufferAttribute(a),this.morphTargetsRelative?(fi.addVectors(gn.min,Ja.min),gn.expandByPoint(fi),fi.addVectors(gn.max,Ja.max),gn.expandByPoint(fi)):(gn.expandByPoint(Ja.min),gn.expandByPoint(Ja.max))}gn.getCenter(i);let n=0;for(let r=0,o=t.count;r<o;r++)fi.fromBufferAttribute(t,r),n=Math.max(n,i.distanceToSquared(fi));if(e)for(let r=0,o=e.length;r<o;r++){let a=e[r],l=this.morphTargetsRelative;for(let c=0,h=a.count;c<h;c++)fi.fromBufferAttribute(a,c),l&&(Ro.fromBufferAttribute(t,c),fi.add(Ro)),n=Math.max(n,i.distanceToSquared(fi))}this.boundingSphere.radius=Math.sqrt(n),isNaN(this.boundingSphere.radius)&&Xt('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){Xt("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=e.position,n=e.normal,r=e.uv,o=this.getAttribute("tangent");(o===void 0||o.count!==i.count)&&(o=new Bi(new Float32Array(4*i.count),4),this.setAttribute("tangent",o));let a=[],l=[],c=new Uint8Array(i.count);for(let L=0;L<i.count;L++)a[L]=new tt,l[L]=new tt;let h=new tt,d=new tt,f=new tt,u=new Ht,m=new Ht,_=new Ht,p=new tt,g=new tt;function y(L,A,U){c[L]=c[A]=c[U]=1,h.fromBufferAttribute(i,L),d.fromBufferAttribute(i,A),f.fromBufferAttribute(i,U),u.fromBufferAttribute(r,L),m.fromBufferAttribute(r,A),_.fromBufferAttribute(r,U),d.sub(h),f.sub(h),m.sub(u),_.sub(u);let D=1/(m.x*_.y-_.x*m.y);isFinite(D)&&(p.copy(d).multiplyScalar(_.y).addScaledVector(f,-m.y).multiplyScalar(D),g.copy(f).multiplyScalar(m.x).addScaledVector(d,-_.x).multiplyScalar(D),a[L].add(p),a[A].add(p),a[U].add(p),l[L].add(g),l[A].add(g),l[U].add(g))}let w=this.groups;w.length===0&&(w=[{start:0,count:t.count}]);for(let L=0,A=w.length;L<A;++L){let U=w[L],D=U.start,W=U.count;for(let I=D,G=D+W;I<G;I+=3)y(t.getX(I+0),t.getX(I+1),t.getX(I+2))}let v=new tt,T=new tt,E=new tt,x=new tt;function S(L){E.fromBufferAttribute(n,L),x.copy(E);let A=a[L];v.copy(A),v.sub(E.multiplyScalar(E.dot(A))).normalize(),T.crossVectors(x,A);let D=T.dot(l[L])<0?-1:1;o.setXYZW(L,v.x,v.y,v.z,D)}for(let L=0,A=i.count;L<A;++L)c[L]&&S(L);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==e.count)i=new Bi(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let f=0,u=i.count;f<u;f++)i.setXYZ(f,0,0,0);let n=new tt,r=new tt,o=new tt,a=new tt,l=new tt,c=new tt,h=new tt,d=new tt;if(t)for(let f=0,u=t.count;f<u;f+=3){let m=t.getX(f+0),_=t.getX(f+1),p=t.getX(f+2);n.fromBufferAttribute(e,m),r.fromBufferAttribute(e,_),o.fromBufferAttribute(e,p),h.subVectors(o,r),d.subVectors(n,r),h.cross(d),a.fromBufferAttribute(i,m),l.fromBufferAttribute(i,_),c.fromBufferAttribute(i,p),a.add(h),l.add(h),c.add(h),i.setXYZ(m,a.x,a.y,a.z),i.setXYZ(_,l.x,l.y,l.z),i.setXYZ(p,c.x,c.y,c.z)}else for(let f=0,u=e.count;f<u;f+=3)n.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),o.fromBufferAttribute(e,f+2),h.subVectors(o,r),d.subVectors(n,r),h.cross(d),i.setXYZ(f+0,h.x,h.y,h.z),i.setXYZ(f+1,h.x,h.y,h.z),i.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)fi.fromBufferAttribute(t,e),fi.normalize(),t.setXYZ(e,fi.x,fi.y,fi.z)}toNonIndexed(){function t(a,l){let c=a.array,h=a.itemSize,d=a.normalized,f=new c.constructor(l.length*h),u=0,m=0;for(let _=0,p=l.length;_<p;_++){a.isInterleavedBufferAttribute?u=l[_]*a.data.stride+a.offset:u=l[_]*h;for(let g=0;g<h;g++)f[m++]=c[u++]}return new Bi(f,h,d)}if(this.index===null)return Yt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new s,i=this.index.array,n=this.attributes;for(let a in n){let l=n[a],c=t(l,i);e.setAttribute(a,c)}let r=this.morphAttributes;for(let a in r){let l=[],c=r[a];for(let h=0,d=c.length;h<d;h++){let f=c[h],u=t(f,i);l.push(u)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,l=o.length;a<l;a++){let c=o[a];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let i=this.attributes;for(let l in i){let c=i[l];t.data.attributes[l]=c.toJSON(t.data)}let n={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let d=0,f=c.length;d<f;d++){let u=c[d];h.push(u.toJSON(t.data))}h.length>0&&(n[l]=h,r=!0)}r&&(t.data.morphAttributes=n,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let i=t.index;i!==null&&this.setIndex(i.clone());let n=t.attributes;for(let c in n){let h=n[c];this.setAttribute(c,h.clone(e))}let r=t.morphAttributes;for(let c in r){let h=[],d=r[c];for(let f=0,u=d.length;f<u;f++)h.push(d[f].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let c=0,h=o.length;c<h;c++){let d=o[c];this.addGroup(d.start,d.count,d.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}},yh=class{constructor(t,e){this.isInterleavedBuffer=!0,this.array=t,this.stride=e,this.count=t!==void 0?t.length/e:0,this.usage=jd,this.updateRanges=[],this.version=0,this.uuid=Jr()}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.array=new t.array.constructor(t.array),this.count=t.count,this.stride=t.stride,this.usage=t.usage,this}copyAt(t,e,i){t*=this.stride,i*=e.stride;for(let n=0,r=this.stride;n<r;n++)this.array[t+n]=e.array[i+n];return this}set(t,e=0){return this.array.set(t,e),this}clone(t){t.arrayBuffers===void 0&&(t.arrayBuffers={});let e=Hg(this.array);t.arrayBuffers[e]===void 0&&(t.arrayBuffers[e]=this.array.slice(0).buffer);let i=new this.array.constructor(t.arrayBuffers[e]),n=new this.constructor(i,this.stride);return n.setUsage(this.usage),n}onUpload(t){return this.onUploadCallback=t,this}toJSON(t){t.arrayBuffers===void 0&&(t.arrayBuffers={});let e=Hg(this.array);t.arrayBuffers[e]===void 0&&(t.arrayBuffers[e]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let i={uuid:this.uuid,buffer:e,type:this.array.constructor.name,stride:this.stride};return i.usage=this.usage,i}};function Hg(s){return s.buffer._uuid===void 0&&(s.buffer._uuid=Jr()),s.byteOffset===0&&s.byteLength===s.buffer.byteLength?s.buffer._uuid:s.buffer._uuid+":"+s.byteOffset+":"+s.byteLength}var $i=new tt,al=class s{constructor(t,e,i,n=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=t,this.itemSize=e,this.offset=i,this.normalized=n,this._normalizationScale=t!==void 0?Tu(t.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(t){this.data.needsUpdate=t}applyMatrix4(t){for(let e=0,i=this.data.count;e<i;e++)$i.fromBufferAttribute(this,e),$i.applyMatrix4(t),this.setXYZ(e,$i.x,$i.y,$i.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)$i.fromBufferAttribute(this,e),$i.applyNormalMatrix(t),this.setXYZ(e,$i.x,$i.y,$i.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)$i.fromBufferAttribute(this,e),$i.transformDirection(t),this.setXYZ(e,$i.x,$i.y,$i.z);return this}getComponent(t,e){let i=this.array[t*this.data.stride+this.offset+e];return this.normalized&&(i=this._denormalize(i)),i}setComponent(t,e,i){return this.normalized&&(i=this._normalize(i)),this.data.array[t*this.data.stride+this.offset+e]=i,this}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.data.array[t*this.data.stride+this.offset]=e,this}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.data.array[t*this.data.stride+this.offset+1]=e,this}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.data.array[t*this.data.stride+this.offset+2]=e,this}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.data.array[t*this.data.stride+this.offset+3]=e,this}getX(t){let e=this.data.array[t*this.data.stride+this.offset];return this.normalized&&(e=this._denormalize(e)),e}getY(t){let e=this.data.array[t*this.data.stride+this.offset+1];return this.normalized&&(e=this._denormalize(e)),e}getZ(t){let e=this.data.array[t*this.data.stride+this.offset+2];return this.normalized&&(e=this._denormalize(e)),e}getW(t){let e=this.data.array[t*this.data.stride+this.offset+3];return this.normalized&&(e=this._denormalize(e)),e}setXY(t,e,i){return t=t*this.data.stride+this.offset,this.normalized&&(e=this._normalize(e),i=this._normalize(i)),this.data.array[t+0]=e,this.data.array[t+1]=i,this}setXYZ(t,e,i,n){return t=t*this.data.stride+this.offset,this.normalized&&(e=this._normalize(e),i=this._normalize(i),n=this._normalize(n)),this.data.array[t+0]=e,this.data.array[t+1]=i,this.data.array[t+2]=n,this}setXYZW(t,e,i,n,r){return t=t*this.data.stride+this.offset,this.normalized&&(e=this._normalize(e),i=this._normalize(i),n=this._normalize(n),r=this._normalize(r)),this.data.array[t+0]=e,this.data.array[t+1]=i,this.data.array[t+2]=n,this.data.array[t+3]=r,this}clone(t){if(t===void 0){nl("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let i=0;i<this.count;i++){let n=i*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[n+r])}return new Bi(new this.array.constructor(e),this.itemSize,this.normalized)}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new s(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(t){if(t===void 0){nl("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");let e=[];for(let i=0;i<this.count;i++){let n=i*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)e.push(this.data.array[n+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}else return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.toJSON(t)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):V_(t,this.data.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):W_(t,this.data.array)}},Sd=new tt,hy=new tt,uy=new Kt,zn=class{constructor(t=new tt(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,i,n){return this.normal.set(t,e,i),this.constant=n,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,i){let n=Sd.subVectors(i,e).cross(hy.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(n,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e,i=!0){let n=t.delta(Sd),r=this.normal.dot(n);if(r===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let o=-(t.start.dot(this.normal)+this.constant)/r;return i===!0&&(o<0||o>1)?null:e.copy(t.start).addScaledVector(n,o)}intersectsLine(t){let e=this.distanceToPoint(t.start),i=this.distanceToPoint(t.end);return e<0&&i>0||i<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let i=e||uy.getNormalMatrix(t),n=this.coplanarPoint(Sd).applyMatrix4(t),r=this.normal.applyMatrix3(i).normalize();return this.constant=-n.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(t){return this.normal.fromArray(t.normal),this.constant=t.constant,this}},fy=0,ss=class extends is{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:fy++}),this.uuid=Jr(),this.name="",this.type="Material",this.blending=ea,this.side=lr,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Bd,this.blendDst=zd,this.blendEquation=Yr,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Zt(0,0,0),this.blendAlpha=0,this.depthFunc=zo,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=L_,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=rh,this.stencilZFail=rh,this.stencilZPass=rh,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let i=t[e];if(i===void 0){Yt(`Material: parameter '${e}' has value of undefined.`);continue}let n=this[e];if(n===void 0){Yt(`Material: '${e}' is not a property of THREE.${this.type}.`);continue}n&&n.isColor?n.set(i):n&&n.isVector2&&i&&i.isVector2||n&&n.isEuler&&i&&i.isEuler||n&&n.isVector3&&i&&i.isVector3?n.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let i={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,i.blending=this.blending,i.side=this.side,i.shadowSide=this.shadowSide,i.vertexColors=this.vertexColors,i.opacity=this.opacity,i.transparent=this.transparent,i.blendSrc=this.blendSrc,i.blendDst=this.blendDst,i.blendEquation=this.blendEquation,i.blendSrcAlpha=this.blendSrcAlpha,i.blendDstAlpha=this.blendDstAlpha,i.blendEquationAlpha=this.blendEquationAlpha,i.blendColor=this.blendColor.getHex(),i.blendAlpha=this.blendAlpha,i.depthFunc=this.depthFunc,i.depthTest=this.depthTest,i.depthWrite=this.depthWrite,i.colorWrite=this.colorWrite,i.clipIntersection=this.clipIntersection,i.clipShadows=this.clipShadows,i.stencilWriteMask=this.stencilWriteMask,i.stencilFunc=this.stencilFunc,i.stencilRef=this.stencilRef,i.stencilFuncMask=this.stencilFuncMask,i.stencilFail=this.stencilFail,i.stencilZFail=this.stencilZFail,i.stencilZPass=this.stencilZPass,i.stencilWrite=this.stencilWrite,i.polygonOffset=this.polygonOffset,i.polygonOffsetFactor=this.polygonOffsetFactor,i.polygonOffsetUnits=this.polygonOffsetUnits,i.dithering=this.dithering,i.alphaTest=this.alphaTest,i.alphaHash=this.alphaHash,i.alphaToCoverage=this.alphaToCoverage,i.premultipliedAlpha=this.premultipliedAlpha,i.forceSinglePass=this.forceSinglePass,i.allowOverride=this.allowOverride,i.visible=this.visible,i.toneMapped=this.toneMapped,i.name=this.name,this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(i.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(i.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(t).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(i.sheenColorMap=this.sheenColorMap.toJSON(t).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(i.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(t).uuid),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(i.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(i.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(i.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(t).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(t).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(t).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(t).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(t).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(i.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(i.rotation=this.rotation),this.depthPacking!==void 0&&(i.depthPacking=this.depthPacking),this.linewidth!==void 0&&(i.linewidth=this.linewidth),this.linecap!==void 0&&(i.linecap=this.linecap),this.linejoin!==void 0&&(i.linejoin=this.linejoin),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.wireframe!==void 0&&(i.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(i.flatShading=this.flatShading),this.fog!==void 0&&(i.fog=this.fog),Object.keys(this.userData).length>0&&(i.userData=this.userData);function n(r){let o=[];for(let a in r){let l=r[a];delete l.metadata,o.push(l)}return o}if(e){let r=n(t.textures),o=n(t.images);r.length>0&&(i.textures=r),o.length>0&&(i.images=o)}return i}fromJSON(t,e){if(t.uuid!==void 0&&(this.uuid=t.uuid),t.name!==void 0&&(this.name=t.name),t.color!==void 0&&this.color!==void 0&&this.color.setHex(t.color),t.roughness!==void 0&&(this.roughness=t.roughness),t.metalness!==void 0&&(this.metalness=t.metalness),t.sheen!==void 0&&(this.sheen=t.sheen),t.sheenColor!==void 0&&(this.sheenColor=new Zt().setHex(t.sheenColor)),t.sheenRoughness!==void 0&&(this.sheenRoughness=t.sheenRoughness),t.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(t.emissive),t.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(t.specular),t.specularIntensity!==void 0&&(this.specularIntensity=t.specularIntensity),t.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(t.specularColor),t.shininess!==void 0&&(this.shininess=t.shininess),t.clearcoat!==void 0&&(this.clearcoat=t.clearcoat),t.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=t.clearcoatRoughness),t.diffuseRoughness!==void 0&&(this.diffuseRoughness=t.diffuseRoughness),t.dispersion!==void 0&&(this.dispersion=t.dispersion),t.retroreflectivity!==void 0&&(this.retroreflectivity=t.retroreflectivity),t.iridescence!==void 0&&(this.iridescence=t.iridescence),t.iridescenceIOR!==void 0&&(this.iridescenceIOR=t.iridescenceIOR),t.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessMinimum),t.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=t.iridescenceThicknessMaximum),t.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=t.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=t.iridescenceThicknessRange[1]),t.transmission!==void 0&&(this.transmission=t.transmission),t.thickness!==void 0&&(this.thickness=t.thickness),t.attenuationDistance!==void 0&&(this.attenuationDistance=t.attenuationDistance),t.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(t.attenuationColor),t.anisotropy!==void 0&&(this.anisotropy=t.anisotropy),t.anisotropyRotation!==void 0&&(this.anisotropyRotation=t.anisotropyRotation),t.fog!==void 0&&(this.fog=t.fog),t.flatShading!==void 0&&(this.flatShading=t.flatShading),t.blending!==void 0&&(this.blending=t.blending),t.combine!==void 0&&(this.combine=t.combine),t.side!==void 0&&(this.side=t.side),t.shadowSide!==void 0&&(this.shadowSide=t.shadowSide),t.opacity!==void 0&&(this.opacity=t.opacity),t.transparent!==void 0&&(this.transparent=t.transparent),t.alphaTest!==void 0&&(this.alphaTest=t.alphaTest),t.alphaHash!==void 0&&(this.alphaHash=t.alphaHash),t.depthFunc!==void 0&&(this.depthFunc=t.depthFunc),t.depthTest!==void 0&&(this.depthTest=t.depthTest),t.depthWrite!==void 0&&(this.depthWrite=t.depthWrite),t.colorWrite!==void 0&&(this.colorWrite=t.colorWrite),t.clippingPlanes!==void 0&&(this.clippingPlanes=t.clippingPlanes.map(i=>new zn().fromJSON(i))),t.clipIntersection!==void 0&&(this.clipIntersection=t.clipIntersection),t.clipShadows!==void 0&&(this.clipShadows=t.clipShadows),t.depthPacking!==void 0&&(this.depthPacking=t.depthPacking),t.blendSrc!==void 0&&(this.blendSrc=t.blendSrc),t.blendDst!==void 0&&(this.blendDst=t.blendDst),t.blendEquation!==void 0&&(this.blendEquation=t.blendEquation),t.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=t.blendSrcAlpha),t.blendDstAlpha!==void 0&&(this.blendDstAlpha=t.blendDstAlpha),t.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=t.blendEquationAlpha),t.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(t.blendColor),t.blendAlpha!==void 0&&(this.blendAlpha=t.blendAlpha),t.stencilWriteMask!==void 0&&(this.stencilWriteMask=t.stencilWriteMask),t.stencilFunc!==void 0&&(this.stencilFunc=t.stencilFunc),t.stencilRef!==void 0&&(this.stencilRef=t.stencilRef),t.stencilFuncMask!==void 0&&(this.stencilFuncMask=t.stencilFuncMask),t.stencilFail!==void 0&&(this.stencilFail=t.stencilFail),t.stencilZFail!==void 0&&(this.stencilZFail=t.stencilZFail),t.stencilZPass!==void 0&&(this.stencilZPass=t.stencilZPass),t.stencilWrite!==void 0&&(this.stencilWrite=t.stencilWrite),t.wireframe!==void 0&&(this.wireframe=t.wireframe),t.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=t.wireframeLinewidth),t.wireframeLinecap!==void 0&&(this.wireframeLinecap=t.wireframeLinecap),t.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=t.wireframeLinejoin),t.rotation!==void 0&&(this.rotation=t.rotation),t.linewidth!==void 0&&(this.linewidth=t.linewidth),t.linecap!==void 0&&(this.linecap=t.linecap),t.linejoin!==void 0&&(this.linejoin=t.linejoin),t.dashSize!==void 0&&(this.dashSize=t.dashSize),t.gapSize!==void 0&&(this.gapSize=t.gapSize),t.scale!==void 0&&(this.scale=t.scale),t.polygonOffset!==void 0&&(this.polygonOffset=t.polygonOffset),t.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=t.polygonOffsetFactor),t.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=t.polygonOffsetUnits),t.dithering!==void 0&&(this.dithering=t.dithering),t.alphaToCoverage!==void 0&&(this.alphaToCoverage=t.alphaToCoverage),t.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=t.premultipliedAlpha),t.forceSinglePass!==void 0&&(this.forceSinglePass=t.forceSinglePass),t.allowOverride!==void 0&&(this.allowOverride=t.allowOverride),t.visible!==void 0&&(this.visible=t.visible),t.toneMapped!==void 0&&(this.toneMapped=t.toneMapped),t.userData!==void 0&&(this.userData=t.userData),t.vertexColors!==void 0&&(typeof t.vertexColors=="number"?this.vertexColors=t.vertexColors>0:this.vertexColors=t.vertexColors),t.size!==void 0&&(this.size=t.size),t.sizeAttenuation!==void 0&&(this.sizeAttenuation=t.sizeAttenuation),t.map!==void 0&&(this.map=e[t.map]||null),t.matcap!==void 0&&(this.matcap=e[t.matcap]||null),t.alphaMap!==void 0&&(this.alphaMap=e[t.alphaMap]||null),t.bumpMap!==void 0&&(this.bumpMap=e[t.bumpMap]||null),t.bumpScale!==void 0&&(this.bumpScale=t.bumpScale),t.normalMap!==void 0&&(this.normalMap=e[t.normalMap]||null),t.normalMapType!==void 0&&(this.normalMapType=t.normalMapType),t.normalScale!==void 0){let i=t.normalScale;Array.isArray(i)===!1&&(i=[i,i]),this.normalScale=new Ht().fromArray(i)}return t.displacementMap!==void 0&&(this.displacementMap=e[t.displacementMap]||null),t.displacementScale!==void 0&&(this.displacementScale=t.displacementScale),t.displacementBias!==void 0&&(this.displacementBias=t.displacementBias),t.roughnessMap!==void 0&&(this.roughnessMap=e[t.roughnessMap]||null),t.metalnessMap!==void 0&&(this.metalnessMap=e[t.metalnessMap]||null),t.emissiveMap!==void 0&&(this.emissiveMap=e[t.emissiveMap]||null),t.emissiveIntensity!==void 0&&(this.emissiveIntensity=t.emissiveIntensity),t.specularMap!==void 0&&(this.specularMap=e[t.specularMap]||null),t.specularIntensityMap!==void 0&&(this.specularIntensityMap=e[t.specularIntensityMap]||null),t.specularColorMap!==void 0&&(this.specularColorMap=e[t.specularColorMap]||null),t.envMap!==void 0&&(this.envMap=e[t.envMap]||null),t.envMapRotation!==void 0&&this.envMapRotation.fromArray(t.envMapRotation),t.envMapIntensity!==void 0&&(this.envMapIntensity=t.envMapIntensity),t.reflectivity!==void 0&&(this.reflectivity=t.reflectivity),t.refractionRatio!==void 0&&(this.refractionRatio=t.refractionRatio),t.lightMap!==void 0&&(this.lightMap=e[t.lightMap]||null),t.lightMapIntensity!==void 0&&(this.lightMapIntensity=t.lightMapIntensity),t.aoMap!==void 0&&(this.aoMap=e[t.aoMap]||null),t.aoMapIntensity!==void 0&&(this.aoMapIntensity=t.aoMapIntensity),t.gradientMap!==void 0&&(this.gradientMap=e[t.gradientMap]||null),t.clearcoatMap!==void 0&&(this.clearcoatMap=e[t.clearcoatMap]||null),t.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=e[t.clearcoatRoughnessMap]||null),t.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=e[t.clearcoatNormalMap]||null),t.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new Ht().fromArray(t.clearcoatNormalScale)),t.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=e[t.diffuseRoughnessMap]||null),t.iridescenceMap!==void 0&&(this.iridescenceMap=e[t.iridescenceMap]||null),t.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=e[t.iridescenceThicknessMap]||null),t.transmissionMap!==void 0&&(this.transmissionMap=e[t.transmissionMap]||null),t.thicknessMap!==void 0&&(this.thicknessMap=e[t.thicknessMap]||null),t.anisotropyMap!==void 0&&(this.anisotropyMap=e[t.anisotropyMap]||null),t.sheenColorMap!==void 0&&(this.sheenColorMap=e[t.sheenColorMap]||null),t.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=e[t.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,i=null;if(e!==null){let n=e.length;i=new Array(n);for(let r=0;r!==n;++r)i[r]=e[r].clone()}return this.clippingPlanes=i,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.allowOverride=t.allowOverride,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}},Yo=class extends ss{constructor(t){super(),this.isSpriteMaterial=!0,this.type="SpriteMaterial",this.color=new Zt(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.rotation=t.rotation,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}},Po,$a=new tt,Io=new tt,Lo=new tt,Do=new Ht,Ka=new Ht,Y_=new Ie,kc=new tt,Qa=new tt,Hc=new tt,Gg=new Ht,Md=new Ht,Vg=new Ht,ll=class extends mi{constructor(t=new Yo){if(super(),this.isSprite=!0,this.type="Sprite",Po===void 0){Po=new Mi;let e=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),i=new yh(e,5);Po.setIndex([0,1,2,0,2,3]),Po.setAttribute("position",new al(i,3,0,!1)),Po.setAttribute("uv",new al(i,2,3,!1))}this.geometry=Po,this.material=t,this.center=new Ht(.5,.5),this.count=1}intersectsFrustum(t){return t.intersectsSprite(this)}raycast(t,e){t.camera===null&&Xt('Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),Io.setFromMatrixScale(this.matrixWorld),Y_.copy(t.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(t.camera.matrixWorldInverse,this.matrixWorld),Lo.setFromMatrixPosition(this.modelViewMatrix),t.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&Io.multiplyScalar(-Lo.z);let i=this.material.rotation,n,r;i!==0&&(r=Math.cos(i),n=Math.sin(i));let o=this.center;Gc(kc.set(-.5,-.5,0),Lo,o,Io,n,r),Gc(Qa.set(.5,-.5,0),Lo,o,Io,n,r),Gc(Hc.set(.5,.5,0),Lo,o,Io,n,r),Gg.set(0,0),Md.set(1,0),Vg.set(1,1);let a=t.ray.intersectTriangle(kc,Qa,Hc,!1,$a);if(a===null&&(Gc(Qa.set(-.5,.5,0),Lo,o,Io,n,r),Md.set(0,1),a=t.ray.intersectTriangle(kc,Hc,Qa,!1,$a),a===null))return;let l=t.ray.origin.distanceTo($a);l<t.near||l>t.far||e.push({distance:l,point:$a.clone(),uv:Es.getInterpolation($a,kc,Qa,Hc,Gg,Md,Vg,new Ht),face:null,object:this})}copy(t,e){return super.copy(t,e),t.center!==void 0&&this.center.copy(t.center),this.material=t.material,this}toJSON(t){let e=super.toJSON(t);return e.object.center=this.center.toArray(),e}};function Gc(s,t,e,i,n,r){Do.subVectors(s,e).addScalar(.5).multiply(i),n!==void 0?(Ka.x=r*Do.x-n*Do.y,Ka.y=n*Do.x+r*Do.y):Ka.copy(Do),s.copy(t),s.x+=Ka.x,s.y+=Ka.y,s.applyMatrix4(Y_)}var ws=new tt,bd=new tt,Vc=new tt,Wc=new tt,qo=class{constructor(t=new tt,e=new tt(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,ws)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let i=e.dot(this.direction);return i<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=ws.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(ws.copy(this.origin).addScaledVector(this.direction,e),ws.distanceToSquared(t))}distanceSqToSegment(t,e,i,n){bd.copy(t).add(e).multiplyScalar(.5),Vc.copy(e).sub(t).normalize(),Wc.copy(this.origin).sub(bd);let r=t.distanceTo(e)*.5,o=-this.direction.dot(Vc),a=Wc.dot(this.direction),l=-Wc.dot(Vc),c=Wc.lengthSq(),h=Math.abs(1-o*o),d,f,u,m;if(h>0)if(d=o*l-a,f=o*a-l,m=r*h,d>=0)if(f>=-m)if(f<=m){let _=1/h;d*=_,f*=_,u=d*(d+o*f+2*a)+f*(o*d+f+2*l)+c}else f=r,d=Math.max(0,-(o*f+a)),u=-d*d+f*(f+2*l)+c;else f=-r,d=Math.max(0,-(o*f+a)),u=-d*d+f*(f+2*l)+c;else f<=-m?(d=Math.max(0,-(-o*r+a)),f=d>0?-r:Math.min(Math.max(-r,-l),r),u=-d*d+f*(f+2*l)+c):f<=m?(d=0,f=Math.min(Math.max(-r,-l),r),u=f*(f+2*l)+c):(d=Math.max(0,-(o*r+a)),f=d>0?r:Math.min(Math.max(-r,-l),r),u=-d*d+f*(f+2*l)+c);else f=o>0?-r:r,d=Math.max(0,-(o*f+a)),u=-d*d+f*(f+2*l)+c;return i&&i.copy(this.origin).addScaledVector(this.direction,d),n&&n.copy(bd).addScaledVector(Vc,f),u}intersectSphere(t,e){if(t.radius<0)return null;ws.subVectors(t.center,this.origin);let i=ws.dot(this.direction),n=ws.dot(ws)-i*i,r=t.radius*t.radius;if(n>r)return null;let o=Math.sqrt(r-n),a=i-o,l=i+o;return l<0?null:a<0?this.at(l,e):this.at(a,e)}intersectsSphere(t){return t.radius<0?!1:this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(t.normal)+t.constant)/e;return i>=0?i:null}intersectPlane(t,e){let i=this.distanceToPlane(t);return i===null?null:this.at(i,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let i,n,r,o,a,l,c=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,f=this.origin;return c>=0?(i=(t.min.x-f.x)*c,n=(t.max.x-f.x)*c):(i=(t.max.x-f.x)*c,n=(t.min.x-f.x)*c),h>=0?(r=(t.min.y-f.y)*h,o=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,o=(t.min.y-f.y)*h),i>o||r>n||((r>i||isNaN(i))&&(i=r),(o<n||isNaN(n))&&(n=o),d>=0?(a=(t.min.z-f.z)*d,l=(t.max.z-f.z)*d):(a=(t.max.z-f.z)*d,l=(t.min.z-f.z)*d),i>l||a>n)||((a>i||i!==i)&&(i=a),(l<n||n!==n)&&(n=l),n<0)?null:this.at(i>=0?i:n,e)}intersectsBox(t){return this.intersectBox(t,ws)!==null}intersectTriangle(t,e,i,n,r){let o=this.origin,a=this.direction,l=a.x,c=a.y,h=a.z,d=t.x-o.x,f=t.y-o.y,u=t.z-o.z,m=e.x-o.x,_=e.y-o.y,p=e.z-o.z,g=i.x-o.x,y=i.y-o.y,w=i.z-o.z,v=Math.abs(l),T=Math.abs(c),E=Math.abs(h),x,S,L,A,U,D,W,I,G,B,N,V;if(v>=T&&v>=E?(L=l,D=d,G=m,V=g,l>=0?(x=c,S=h,A=f,U=u,W=_,I=p,B=y,N=w):(x=h,S=c,A=u,U=f,W=p,I=_,B=w,N=y)):T>=E?(L=c,D=f,G=_,V=y,c>=0?(x=h,S=l,A=u,U=d,W=p,I=m,B=w,N=g):(x=l,S=h,A=d,U=u,W=m,I=p,B=g,N=w)):(L=h,D=u,G=p,V=w,h>=0?(x=l,S=c,A=d,U=f,W=m,I=_,B=g,N=y):(x=c,S=l,A=f,U=d,W=_,I=m,B=y,N=g)),L===0)return null;let F=x/L,C=S/L,Z=1/L,lt=A-F*D,vt=U-C*D,k=W-F*G,at=I-C*G,gt=B-F*V,yt=N-C*V,dt=gt*at-yt*k,At=lt*yt-vt*gt,Gt=k*vt-at*lt;if(n){if(dt<0||At<0||Gt<0)return null}else if((dt<0||At<0||Gt<0)&&(dt>0||At>0||Gt>0))return null;let Et=dt+At+Gt;if(Et===0)return null;let Pt=Z*(dt*D+At*G+Gt*V);return(Et>0?Pt<0:Pt>0)?null:this.at(Pt/Et,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},kn=class extends ss{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Zt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Rs,this.combine=kd,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}},Wg=new Ie,Or=new qo,Xc=new Hr,Xg=new tt,Yc=new tt,qc=new tt,Zc=new tt,Td=new tt,Jc=new tt,Yg=new tt,$c=new tt,De=class extends mi{constructor(t=new Mi,e=new kn){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){let n=e[i[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=n.length;r<o;r++){let a=n[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){let i=this.geometry,n=i.attributes.position,r=i.morphAttributes.position,o=i.morphTargetsRelative;e.fromBufferAttribute(n,t);let a=this.morphTargetInfluences;if(r&&a){Jc.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=a[l],d=r[l];h!==0&&(Td.fromBufferAttribute(d,t),o?Jc.addScaledVector(Td,h):Jc.addScaledVector(Td.sub(e),h))}e.add(Jc)}return e}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let i=this.geometry,n=this.material,r=this.matrixWorld;n!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),Xc.copy(i.boundingSphere),Xc.applyMatrix4(r),Or.copy(t.ray).recast(t.near),!(Xc.containsPoint(Or.origin)===!1&&(Or.intersectSphere(Xc,Xg)===null||Or.origin.distanceToSquared(Xg)>(t.far-t.near)**2))&&(Wg.copy(r).invert(),Or.copy(t.ray).applyMatrix4(Wg),!(i.boundingBox!==null&&Or.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(t,e,Or)))}_computeIntersections(t,e,i){let n,r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,d=r.attributes.normal,f=r.groups,u=r.drawRange;if(a!==null)if(Array.isArray(o))for(let m=0,_=f.length;m<_;m++){let p=f[m],g=o[p.materialIndex],y=Math.max(p.start,u.start),w=Math.min(a.count,Math.min(p.start+p.count,u.start+u.count));for(let v=y,T=w;v<T;v+=3){let E=a.getX(v),x=a.getX(v+1),S=a.getX(v+2);n=Kc(this,g,t,i,c,h,d,E,x,S),n&&(n.faceIndex=Math.floor(v/3),n.face.materialIndex=p.materialIndex,e.push(n))}}else{let m=Math.max(0,u.start),_=Math.min(a.count,u.start+u.count);for(let p=m,g=_;p<g;p+=3){let y=a.getX(p),w=a.getX(p+1),v=a.getX(p+2);n=Kc(this,o,t,i,c,h,d,y,w,v),n&&(n.faceIndex=Math.floor(p/3),e.push(n))}}else if(l!==void 0)if(Array.isArray(o))for(let m=0,_=f.length;m<_;m++){let p=f[m],g=o[p.materialIndex],y=Math.max(p.start,u.start),w=Math.min(l.count,Math.min(p.start+p.count,u.start+u.count));for(let v=y,T=w;v<T;v+=3){let E=v,x=v+1,S=v+2;n=Kc(this,g,t,i,c,h,d,E,x,S),n&&(n.faceIndex=Math.floor(v/3),n.face.materialIndex=p.materialIndex,e.push(n))}}else{let m=Math.max(0,u.start),_=Math.min(l.count,u.start+u.count);for(let p=m,g=_;p<g;p+=3){let y=p,w=p+1,v=p+2;n=Kc(this,o,t,i,c,h,d,y,w,v),n&&(n.faceIndex=Math.floor(p/3),e.push(n))}}}};function dy(s,t,e,i,n,r,o,a){let l;if(t.side===Ki?l=i.intersectTriangle(o,r,n,!0,a):l=i.intersectTriangle(n,r,o,t.side===lr,a),l===null)return null;$c.copy(a),$c.applyMatrix4(s.matrixWorld);let c=e.ray.origin.distanceTo($c);return c<e.near||c>e.far?null:{distance:c,point:$c.clone(),object:s}}function Kc(s,t,e,i,n,r,o,a,l,c){s.getVertexPosition(a,Yc),s.getVertexPosition(l,qc),s.getVertexPosition(c,Zc);let h=dy(s,t,e,i,Yc,qc,Zc,Yg);if(h){let d=new tt;Es.getBarycoord(Yg,Yc,qc,Zc,d),n&&(h.uv=Es.getInterpolatedAttribute(n,a,l,c,d,new Ht)),r&&(h.uv1=Es.getInterpolatedAttribute(r,a,l,c,d,new Ht)),o&&(h.normal=Es.getInterpolatedAttribute(o,a,l,c,d,new tt),h.normal.dot(i.direction)>0&&h.normal.multiplyScalar(-1));let f={a,b:l,c,normal:new tt,materialIndex:0};Es.getNormal(Yc,qc,Zc,f.normal),h.face=f,h.barycoord=d}return h}var Sh=class extends zi{constructor(t=null,e=1,i=1,n,r,o,a,l,c=pi,h=pi,d,f){super(null,o,a,l,c,h,n,r,d,f),this.isDataTexture=!0,this.image={data:t,width:e,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Br=new Hr,py=new Ht(.5,.5),Qc=new tt,sr=class{constructor(t=new zn,e=new zn,i=new zn,n=new zn,r=new zn,o=new zn){this.planes=[t,e,i,n,r,o]}set(t,e,i,n,r,o){let a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(i),a[3].copy(n),a[4].copy(r),a[5].copy(o),this}copy(t){let e=this.planes;for(let i=0;i<6;i++)e[i].copy(t.planes[i]);return this}setFromProjectionMatrix(t,e=Rn,i=!1){let n=this.planes,r=t.elements,o=r[0],a=r[1],l=r[2],c=r[3],h=r[4],d=r[5],f=r[6],u=r[7],m=r[8],_=r[9],p=r[10],g=r[11],y=r[12],w=r[13],v=r[14],T=r[15];if(n[0].setComponents(c-o,u-h,g-m,T-y).normalize(),n[1].setComponents(c+o,u+h,g+m,T+y).normalize(),n[2].setComponents(c+a,u+d,g+_,T+w).normalize(),n[3].setComponents(c-a,u-d,g-_,T-w).normalize(),i)n[4].setComponents(l,f,p,v).normalize(),n[5].setComponents(c-l,u-f,g-p,T-v).normalize();else if(n[4].setComponents(c-l,u-f,g-p,T-v).normalize(),e===Rn)n[5].setComponents(c+l,u+f,g+p,T+v).normalize();else if(e===ko)n[5].setComponents(l,f,p,v).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),Br.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),Br.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(Br)}intersectsSprite(t){Br.center.set(0,0,0);let e=py.distanceTo(t.center);return Br.radius=.7071067811865476+e,Br.applyMatrix4(t.matrixWorld),this.intersectsSphere(Br)}intersectsSphere(t){let e=this.planes,i=t.center,n=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(i)<n)return!1;return!0}intersectsBox(t){let e=this.planes;for(let i=0;i<6;i++){let n=e[i];if(Qc.x=n.normal.x>0?t.max.x:t.min.x,Qc.y=n.normal.y>0?t.max.y:t.min.y,Qc.z=n.normal.z>0?t.max.z:t.min.z,n.distanceToPoint(Qc)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let i=0;i<6;i++)if(e[i].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},qg=new Ie,Mh=class s{constructor(){this.coordinateSystem=Rn,this._frustums=[],this._count=0}setFromArrayCamera(t){let e=t.cameras,i=this._frustums;for(let n=0;n<e.length;n++){let r=e[n];qg.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),i[n]===void 0&&(i[n]=new sr),i[n].setFromProjectionMatrix(qg,r.coordinateSystem,r.reversedDepth)}return this._count=e.length,this}getFrustum(t){return this._frustums[t]}intersectsObject(t){let e=this._frustums;for(let i=0;i<this._count;i++)if(e[i].intersectsObject(t))return!0;return!1}intersectsSprite(t){let e=this._frustums;for(let i=0;i<this._count;i++)if(e[i].intersectsSprite(t))return!0;return!1}intersectsSphere(t){let e=this._frustums;for(let i=0;i<this._count;i++)if(e[i].intersectsSphere(t))return!0;return!1}intersectsBox(t){let e=this._frustums;for(let i=0;i<this._count;i++)if(e[i].intersectsBox(t))return!0;return!1}containsPoint(t){let e=this._frustums;for(let i=0;i<this._count;i++)if(e[i].containsPoint(t))return!0;return!1}copy(t){this.coordinateSystem=t.coordinateSystem;let e=this._frustums,i=t._frustums;for(let n=0;n<t._count;n++)e[n]===void 0&&(e[n]=new sr),e[n].copy(i[n]);return this._count=t._count,this}clone(){return new s().copy(this)}};var Zo=class extends ss{constructor(t){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new Zt(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}},Zg=new Ie,Pd=new qo,jc=new Hr,th=new tt,Gr=class extends mi{constructor(t=new Mi,e=new Zo){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=e,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0?this.morphTargetInfluences=t.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,t.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}intersectsFrustum(t){return t.intersectsObject(this)}raycast(t,e){let i=this.geometry,n=this.matrixWorld,r=t.params.Points.threshold,o=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),jc.copy(i.boundingSphere),jc.applyMatrix4(n),jc.radius+=r,t.ray.intersectsSphere(jc)===!1)return;Zg.copy(n).invert(),Pd.copy(t.ray).applyMatrix4(Zg);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=i.index,d=i.attributes.position;if(c!==null){let f=Math.max(0,o.start),u=Math.min(c.count,o.start+o.count);for(let m=f,_=u;m<_;m++){let p=c.getX(m);th.fromBufferAttribute(d,p),Jg(th,p,l,n,t,e,this)}}else{let f=Math.max(0,o.start),u=Math.min(d.count,o.start+o.count);for(let m=f,_=u;m<_;m++)th.fromBufferAttribute(d,m),Jg(th,m,l,n,t,e,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,i=Object.keys(e);if(i.length>0){let n=e[i[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=n.length;r<o;r++){let a=n[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function Jg(s,t,e,i,n,r,o){let a=Pd.distanceSqToPoint(s);if(a<e){let l=new tt;Pd.closestPointToPoint(s,l),l.applyMatrix4(i);let c=n.ray.origin.distanceTo(l);if(c<n.near||c>n.far)return;r.push({distance:c,distanceToRay:Math.sqrt(a),point:l,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}var cl=class extends zi{constructor(t=[],e=qr,i,n,r,o,a,l,c,h){super(t,e,i,n,r,o,a,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},_n=class extends zi{constructor(t,e,i,n,r,o,a,l,c){super(t,e,i,n,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}};var Ps=class extends zi{constructor(t,e,i=Vn,n,r,o,a=pi,l=pi,c,h=Cs,d=1){if(h!==Cs&&h!==Ns)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let f={width:t,height:e,depth:d};super(f,n,r,o,a,l,h,i,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.source=new Vo(Object.assign({},t.image)),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return e.compareFunction=this.compareFunction,e}},hl=class extends Ps{constructor(t,e=Vn,i=qr,n,r,o=pi,a=pi,l,c=Cs){let h={width:t,height:t,depth:1},d=[h,h,h,h,h,h];super(t,t,e,i,n,r,o,a,l,c),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(t){this.image=t}},ul=class extends zi{constructor(t=null){super(),this.sourceTexture=t,this.isExternalTexture=!0}copy(t){return super.copy(t),this.sourceTexture=t.sourceTexture,this}},rs=class s extends Mi{constructor(t=1,e=1,i=1,n=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:i,widthSegments:n,heightSegments:r,depthSegments:o};let a=this;n=Math.floor(n),r=Math.floor(r),o=Math.floor(o);let l=[],c=[],h=[],d=[],f=0,u=0;m("z","y","x",-1,-1,i,e,t,o,r,0),m("z","y","x",1,-1,i,e,-t,o,r,1),m("x","z","y",1,1,t,i,e,n,o,2),m("x","z","y",1,-1,t,i,-e,n,o,3),m("x","y","z",1,-1,t,e,i,n,r,4),m("x","y","z",-1,-1,t,e,-i,n,r,5),this.setIndex(l),this.setAttribute("position",new di(c,3)),this.setAttribute("normal",new di(h,3)),this.setAttribute("uv",new di(d,2));function m(_,p,g,y,w,v,T,E,x,S,L){let A=v/x,U=T/S,D=v/2,W=T/2,I=E/2,G=x+1,B=S+1,N=0,V=0,F=new tt;for(let C=0;C<B;C++){let Z=C*U-W;for(let lt=0;lt<G;lt++){let vt=lt*A-D;F[_]=vt*y,F[p]=Z*w,F[g]=I,c.push(F.x,F.y,F.z),F[_]=0,F[p]=0,F[g]=E>0?1:-1,h.push(F.x,F.y,F.z),d.push(lt/x),d.push(1-C/S),N+=1}}for(let C=0;C<S;C++)for(let Z=0;Z<x;Z++){let lt=f+Z+G*C,vt=f+Z+G*(C+1),k=f+(Z+1)+G*(C+1),at=f+(Z+1)+G*C;l.push(lt,vt,at),l.push(vt,k,at),V+=6}a.addGroup(u,V,L),u+=V,f+=N}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};var Hn=class s extends Mi{constructor(t=1,e=1,i=1,n=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:i,radialSegments:n,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};let c=this;n=Math.floor(n),r=Math.floor(r);let h=[],d=[],f=[],u=[],m=0,_=[],p=i/2,g=0;y(),o===!1&&(t>0&&w(!0),e>0&&w(!1)),this.setIndex(h),this.setAttribute("position",new di(d,3)),this.setAttribute("normal",new di(f,3)),this.setAttribute("uv",new di(u,2));function y(){let v=new tt,T=new tt,E=0,x=(e-t)/i;for(let S=0;S<=r;S++){let L=[],A=S/r,U=A*(e-t)+t;for(let D=0;D<=n;D++){let W=D/n,I=W*l+a,G=Math.sin(I),B=Math.cos(I);T.x=U*G,T.y=-A*i+p,T.z=U*B,d.push(T.x,T.y,T.z),v.set(G,x,B).normalize(),f.push(v.x,v.y,v.z),u.push(W,1-A),L.push(m++)}_.push(L)}for(let S=0;S<n;S++)for(let L=0;L<r;L++){let A=_[L][S],U=_[L+1][S],D=_[L+1][S+1],W=_[L][S+1];(t>0||L!==0)&&(h.push(A,U,W),E+=3),(e>0||L!==r-1)&&(h.push(U,D,W),E+=3)}c.addGroup(g,E,0),g+=E}function w(v){let T=m,E=new Ht,x=new tt,S=0,L=v===!0?t:e,A=v===!0?1:-1;for(let D=1;D<=n;D++)d.push(0,p*A,0),f.push(0,A,0),u.push(.5,.5),m++;let U=m;for(let D=0;D<=n;D++){let I=D/n*l+a,G=Math.cos(I),B=Math.sin(I);x.x=L*B,x.y=p*A,x.z=L*G,d.push(x.x,x.y,x.z),f.push(0,A,0),E.x=G*.5+.5,E.y=B*.5*A+.5,u.push(E.x,E.y),m++}for(let D=0;D<n;D++){let W=T+D,I=U+D;v===!0?h.push(I,I+1,W):h.push(I+1,I,W),S+=3}c.addGroup(g,S,v===!0?1:2),g+=S}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}};var Gn=class s extends Mi{constructor(t=1,e=1,i=1,n=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:i,heightSegments:n};let r=t/2,o=e/2,a=Math.floor(i),l=Math.floor(n),c=a+1,h=l+1,d=t/a,f=e/l,u=[],m=[],_=[],p=[];for(let g=0;g<h;g++){let y=g*f-o;for(let w=0;w<c;w++){let v=w*d-r;m.push(v,-y,0),_.push(0,0,1),p.push(w/a),p.push(1-g/l)}}for(let g=0;g<l;g++)for(let y=0;y<a;y++){let w=y+c*g,v=y+c*(g+1),T=y+1+c*(g+1),E=y+1+c*g;u.push(w,v,E),u.push(v,T,E)}this.setIndex(u),this.setAttribute("position",new di(m,3)),this.setAttribute("normal",new di(_,3)),this.setAttribute("uv",new di(p,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.width,t.height,t.widthSegments,t.heightSegments)}};function $r(s){let t={};for(let e in s){t[e]={};for(let i in s[e]){let n=s[e][i];if($g(n))n.isRenderTargetTexture?(Yt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=n.clone();else if(Array.isArray(n))if($g(n[0])){let r=[];for(let o=0,a=n.length;o<a;o++)r[o]=n[o].clone();t[e][i]=r}else t[e][i]=n.slice();else t[e][i]=n}}return t}function ki(s){let t={};for(let e=0;e<s.length;e++){let i=$r(s[e]);for(let n in i)t[n]=i[n]}return t}function $g(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function my(s){let t=[];for(let e=0;e<s.length;e++)t.push(s[e].clone());return t}function ep(s){let t=s.getRenderTarget();return t===null?s.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:he.workingColorSpace}var Us={clone:$r,merge:ki},gy=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,_y=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,Je=class extends ss{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=gy,this.fragmentShader=_y,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=$r(t.uniforms),this.uniformsGroups=my(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this.defaultAttributeValues=Object.assign({},t.defaultAttributeValues),this.index0AttributeName=t.index0AttributeName,this.uniformsNeedUpdate=t.uniformsNeedUpdate,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let n in this.uniforms){let o=this.uniforms[n].value;o&&o.isTexture?e.uniforms[n]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[n]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[n]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[n]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[n]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[n]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[n]={type:"m4",value:o.toArray()}:e.uniforms[n]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let i={};for(let n in this.extensions)this.extensions[n]===!0&&(i[n]=!0);return Object.keys(i).length>0&&(e.extensions=i),e}fromJSON(t,e){if(super.fromJSON(t,e),t.uniforms!==void 0)for(let i in t.uniforms){let n=t.uniforms[i];switch(this.uniforms[i]={},n.type){case"t":this.uniforms[i].value=e[n.value]||null;break;case"c":this.uniforms[i].value=new Zt().setHex(n.value);break;case"v2":this.uniforms[i].value=new Ht().fromArray(n.value);break;case"v3":this.uniforms[i].value=new tt().fromArray(n.value);break;case"v4":this.uniforms[i].value=new Oe().fromArray(n.value);break;case"m3":this.uniforms[i].value=new Kt().fromArray(n.value);break;case"m4":this.uniforms[i].value=new Ie().fromArray(n.value);break;default:this.uniforms[i].value=n.value}}if(t.defines!==void 0&&(this.defines=t.defines),t.vertexShader!==void 0&&(this.vertexShader=t.vertexShader),t.fragmentShader!==void 0&&(this.fragmentShader=t.fragmentShader),t.glslVersion!==void 0&&(this.glslVersion=t.glslVersion),t.extensions!==void 0)for(let i in t.extensions)this.extensions[i]=t.extensions[i];return t.lights!==void 0&&(this.lights=t.lights),t.clipping!==void 0&&(this.clipping=t.clipping),this}},Jo=class extends Je{constructor(t){super(t),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},Pn=class extends ss{constructor(t){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Zt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Zt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=bu,this.normalScale=new Ht(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new Rs,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};var $o=class extends ss{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=P_,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},bh=class extends ss{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}};function No(s,t){return!s||s.constructor===t?s:typeof t.BYTES_PER_ELEMENT=="number"?new t(s):Array.prototype.slice.call(s)}function eh(s){return s!==void 0&&s.inTangents!==void 0&&s.outTangents!==void 0}var rr=class{constructor(t,e,i,n){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=n!==void 0?n:new e.constructor(i),this.sampleValues=e,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,i=this._cachedIndex,n=e[i],r=e[i-1];i:{t:{let o;e:{n:if(!(t<n)){for(let a=i+2;;){if(n===void 0){if(t<r)break n;return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===a)break;if(r=n,n=e[++i],t<n)break t}o=e.length;break e}if(!(t>=r)){let a=e[1];t<a&&(i=2,r=a);for(let l=i-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(n=r,r=e[--i-1],t>=r)break t}o=i,i=0;break e}break i}for(;i<o;){let a=i+o>>>1;t<e[a]?o=a:i=a+1}if(n=e[i],r=e[i-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===void 0)return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,r,n)}return this.interpolate_(i,r,t,n)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,i=this.sampleValues,n=this.valueSize,r=t*n;for(let o=0;o!==n;++o)e[o]=i[r+o];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Th=class extends rr{constructor(t,e,i,n){super(t,e,i,n),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Ad,endingEnd:Ad}}intervalChanged_(t,e,i){let n=this.parameterPositions,r=t-2,o=t+1,a=n[r],l=n[o];if(a===void 0)switch(this.getSettings_().endingStart){case Cd:r=t,a=2*e-i;break;case Rd:r=n.length-2,a=e+n[r]-n[r+1];break;default:r=t,a=i}if(l===void 0)switch(this.getSettings_().endingEnd){case Cd:o=t,l=2*i-e;break;case Rd:o=1,l=i+n[1]-n[0];break;default:o=t-1,l=e}let c=(i-e)*.5,h=this.valueSize;this._weightPrev=c/(e-a),this._weightNext=c/(l-i),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(t,e,i,n){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,h=this._offsetPrev,d=this._offsetNext,f=this._weightPrev,u=this._weightNext,m=(i-e)/(n-e),_=m*m,p=_*m,g=-f*p+2*f*_-f*m,y=(1+f)*p+(-1.5-2*f)*_+(-.5+f)*m+1,w=(-1-u)*p+(1.5+u)*_+.5*m,v=u*p-u*_;for(let T=0;T!==a;++T)r[T]=g*o[h+T]+y*o[c+T]+w*o[l+T]+v*o[d+T];return r}},wh=class extends rr{constructor(t,e,i,n){super(t,e,i,n)}interpolate_(t,e,i,n){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,h=(i-e)/(n-e),d=1-h;for(let f=0;f!==a;++f)r[f]=o[c+f]*d+o[l+f]*h;return r}},Eh=class extends rr{constructor(t,e,i,n){super(t,e,i,n)}interpolate_(t){return this.copySampleValue_(t-1)}},Ah=class extends rr{interpolate_(t,e,i,n){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=t*a,c=l-a,h=this.inTangents,d=this.outTangents;if(!h||!d){let m=(i-e)/(n-e),_=1-m;for(let p=0;p!==a;++p)r[p]=o[c+p]*_+o[l+p]*m;return r}let f=a*2,u=t-1;for(let m=0;m!==a;++m){let _=o[c+m],p=o[l+m],g=u*f+m*2,y=d[g],w=d[g+1],v=t*f+m*2,T=h[v],E=h[v+1],x=vy(i,e,y,T,n);r[m]=q_(x,_,w,E,p)}return r}};function q_(s,t,e,i,n){let r=1-s;return r*r*r*t+3*r*r*s*e+3*r*s*s*i+s*s*s*n}function xy(s,t,e,i,n){let r=1-s;return 3*r*r*(e-t)+6*r*s*(i-e)+3*s*s*(n-i)}function vy(s,t,e,i,n){let r=(s-t)/(n-t);for(let o=0;o<8;o++){let a=q_(r,t,e,i,n)-s;if(Math.abs(a)<1e-10)break;let l=xy(r,t,e,i,n);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-a/l))}return r}var xn=class{constructor(t,e,i,n){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=No(e,this.TimeBufferType),this.values=No(i,this.ValueBufferType),this.setInterpolation(n||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,i;if(e.toJSON!==this.toJSON)i=e.toJSON(t);else{i={name:t.name,times:No(t.times,Array),values:No(t.values,Array)};let n=t.getInterpolation();n!==t.DefaultInterpolation&&(i.interpolation=n),eh(t.settings)&&(i.settings={inTangents:No(t.settings.inTangents,Array),outTangents:No(t.settings.outTangents,Array)})}return i.type=t.ValueTypeName,i}InterpolantFactoryMethodDiscrete(t){return new Eh(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new wh(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Th(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new Ah(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case tl:e=this.InterpolantFactoryMethodDiscrete;break;case mh:e=this.InterpolantFactoryMethodLinear;break;case sh:e=this.InterpolantFactoryMethodSmooth;break;case Ed:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return Yt("KeyframeTrack:",i),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return tl;case this.InterpolantFactoryMethodLinear:return mh;case this.InterpolantFactoryMethodSmooth:return sh;case this.InterpolantFactoryMethodBezier:return Ed}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let i=0,n=e.length;i!==n;++i)e[i]+=t;eh(this.settings)&&(Kg(this.settings.inTangents,t),Kg(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let i=0,n=e.length;i!==n;++i)e[i]*=t;eh(this.settings)&&(Qg(this.settings.inTangents,t),Qg(this.settings.outTangents,t))}return this}trim(t,e){let i=this.times,n=i.length,r=0,o=n-1;for(;r!==n&&i[r]<t;)++r;for(;o!==-1&&i[o]>e;)--o;if(++o,r!==0||o!==n){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=i.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(Xt("KeyframeTrack: Invalid value size in track.",this),t=!1);let i=this.times,n=this.values,r=i.length;r===0&&(Xt("KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==r;a++){let l=i[a];if(typeof l=="number"&&isNaN(l)){Xt("KeyframeTrack: Time is not a valid number.",this,a,l),t=!1;break}if(o!==null&&o>l){Xt("KeyframeTrack: Out of order keys.",this,a,l,o),t=!1;break}o=l}if(n!==void 0&&Jv(n))for(let a=0,l=n.length;a!==l;++a){let c=n[a];if(isNaN(c)){Xt("KeyframeTrack: Value is not a valid number.",this,a,c),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),i=this.getValueSize(),n=this.getInterpolation()===sh,r=t.length-1,o=1;for(let a=1;a<r;++a){let l=!1,c=t[a],h=t[a+1];if(c!==h&&(a!==1||c!==t[0]))if(n)l=!0;else{let d=a*i,f=d-i,u=d+i;for(let m=0;m!==i;++m){let _=e[d+m];if(_!==e[f+m]||_!==e[u+m]){l=!0;break}}}if(l){if(a!==o){t[o]=t[a];let d=a*i,f=o*i;for(let u=0;u!==i;++u)e[f+u]=e[d+u]}++o}}if(r>0){t[o]=t[r];for(let a=r*i,l=o*i,c=0;c!==i;++c)e[l+c]=e[a+c];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*i)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),i=this.constructor,n=new i(this.name,t,e);return n.createInterpolant=this.createInterpolant,eh(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function Kg(s,t){for(let e=0,i=s.length;e!==i;e+=2)s[e]+=t}function Qg(s,t){for(let e=0,i=s.length;e!==i;e+=2)s[e]*=t}xn.prototype.ValueTypeName="";xn.prototype.TimeBufferType=Float32Array;xn.prototype.ValueBufferType=Float32Array;xn.prototype.DefaultInterpolation=mh;var or=class extends xn{constructor(t,e,i){super(t,e,i)}};or.prototype.ValueTypeName="bool";or.prototype.ValueBufferType=Array;or.prototype.DefaultInterpolation=tl;or.prototype.InterpolantFactoryMethodLinear=void 0;or.prototype.InterpolantFactoryMethodSmooth=void 0;var Ch=class extends xn{constructor(t,e,i,n){super(t,e,i,n)}};Ch.prototype.ValueTypeName="color";var Rh=class extends xn{constructor(t,e,i,n){super(t,e,i,n)}};Rh.prototype.ValueTypeName="number";var Ph=class extends rr{constructor(t,e,i,n){super(t,e,i,n)}interpolate_(t,e,i,n){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(i-e)/(n-e),c=t*a;for(let h=c+a;c!==h;c+=4)ns.slerpFlat(r,0,o,c-a,o,c,l);return r}},fl=class extends xn{constructor(t,e,i,n){super(t,e,i,n)}InterpolantFactoryMethodLinear(t){return new Ph(this.times,this.values,this.getValueSize(),t)}};fl.prototype.ValueTypeName="quaternion";fl.prototype.InterpolantFactoryMethodSmooth=void 0;var ar=class extends xn{constructor(t,e,i){super(t,e,i)}};ar.prototype.ValueTypeName="string";ar.prototype.ValueBufferType=Array;ar.prototype.DefaultInterpolation=tl;ar.prototype.InterpolantFactoryMethodLinear=void 0;ar.prototype.InterpolantFactoryMethodSmooth=void 0;var Ih=class extends xn{constructor(t,e,i,n){super(t,e,i,n)}};Ih.prototype.ValueTypeName="vector";var oh={enabled:!1,files:{},add:function(s,t){this.enabled!==!1&&(jg(s)||(this.files[s]=t))},get:function(s){if(this.enabled!==!1&&!jg(s))return this.files[s]},remove:function(s){delete this.files[s]},clear:function(){this.files={}}};function jg(s){try{let t=s.slice(s.indexOf(":")+1);return new URL(t).protocol==="blob:"}catch{return!1}}var Lh=class{constructor(t,e,i){let n=this,r=!1,o=0,a=0,l,c=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=i,this._abortController=null,this.itemStart=function(h){a++,r===!1&&n.onStart!==void 0&&n.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,n.onProgress!==void 0&&n.onProgress(h,o,a),o===a&&(r=!1,n.onLoad!==void 0&&n.onLoad())},this.itemError=function(h){n.onError!==void 0&&n.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,d){return c.push(h,d),this},this.removeHandler=function(h){let d=c.indexOf(h);return d!==-1&&c.splice(d,2),this},this.getHandler=function(h){for(let d=0,f=c.length;d<f;d+=2){let u=c[d],m=c[d+1];if(u.global&&(u.lastIndex=0),u.test(h))return m}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Z_=new Lh,Ko=class{constructor(t){this.manager=t!==void 0?t:Z_,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let i=this;return new Promise(function(n,r){i.load(t,n,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};Ko.DEFAULT_MATERIAL_NAME="__DEFAULT";var Uo=new WeakMap,Dh=class extends Ko{constructor(t){super(t)}load(t,e,i,n){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);let r=this,o=oh.get(`image:${t}`);if(o!==void 0){if(o.complete===!0)r.manager.itemStart(t),setTimeout(function(){e&&e(o),r.manager.itemEnd(t)},0);else{let d=Uo.get(o);d===void 0&&(d=[],Uo.set(o,d)),d.push({onLoad:e,onError:n})}return o}let a=Ho("img");function l(){h(),e&&e(this);let d=Uo.get(this)||[];for(let f=0;f<d.length;f++){let u=d[f];u.onLoad&&u.onLoad(this)}Uo.delete(this),r.manager.itemEnd(t)}function c(d){h(),n&&n(d),oh.remove(`image:${t}`);let f=Uo.get(this)||[];for(let u=0;u<f.length;u++){let m=f[u];m.onError&&m.onError(d)}Uo.delete(this),r.manager.itemError(t),r.manager.itemEnd(t)}function h(){a.removeEventListener("load",l,!1),a.removeEventListener("error",c,!1)}return a.addEventListener("load",l,!1),a.addEventListener("error",c,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),oh.add(`image:${t}`,a),r.manager.itemStart(t),a.fetchPriority=this.priority,a.src=t,a}};var Vr=class extends Ko{constructor(t){super(t)}load(t,e,i,n){let r=new zi,o=new Dh(this.manager);return o.setPriority(this.priority),o.setCache(this.cache),o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(t,function(a){r.image=a,r.needsUpdate=!0,e!==void 0&&e(r)},i,n),r}},dl=class extends mi{static registerNode(t){this.prototype._lightNode=t}constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Zt(t),this.intensity=e}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,e}},pl=class extends dl{constructor(t,e,i){super(t,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(mi.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Zt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}toJSON(t){let e=super.toJSON(t);return e.object.groundColor=this.groundColor.getHex(),e}},wd=new Ie,t_=new tt,e_=new tt,Nh=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ht(512,512),this.mapType=rn,this.map=null,this.mapPass=null,this.matrix=new Ie,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new sr,this._frameExtents=new Ht(1,1),this._viewportCount=1,this._viewports=[new Oe(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera;t_.setFromMatrixPosition(t.matrixWorld),e.position.copy(t_),e_.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(e_),e.updateMatrixWorld(),this._updateMatrix(e,this.matrix,this._frustum)}_updateMatrix(t,e,i,n){wd.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),i.setFromProjectionMatrix(wd,t.coordinateSystem,t.reversedDepth);let r=this._frameExtents,o=n?n.z/r.x:1,a=n?n.w/r.y:1,l=n?n.x/r.x:0,c=n?n.y/r.y:0;t.coordinateSystem===ko||t.reversedDepth?e.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,1,0,0,0,0,1):e.set(.5*o,0,0,.5*o+l,0,.5*a,0,.5*a+c,0,0,.5,.5,0,0,0,1),e.multiply(wd)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.autoUpdate=t.autoUpdate,this.needsUpdate=t.needsUpdate,this.normalBias=t.normalBias,this.blurSamples=t.blurSamples,this.mapSize.copy(t.mapSize),this.mapType=t.mapType,this.biasNode=t.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return t.intensity=this.intensity,t.bias=this.bias,t.normalBias=this.normalBias,t.radius=this.radius,t.blurSamples=this.blurSamples,t.mapSize=this.mapSize.toArray(),t.mapType=this.mapType,t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}},ih=new tt,nh=new ns,jn=new tt,ml=class extends mi{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Ie,this.projectionMatrix=new Ie,this.projectionMatrixInverse=new Ie,this.coordinateSystem=Rn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorld.decompose(ih,nh,jn),jn.x===1&&jn.y===1&&jn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(ih,nh,jn.set(1,1,1)).invert()}updateWorldMatrix(t,e,i=!1){super.updateWorldMatrix(t,e,i),this.matrixWorld.decompose(ih,nh,jn),jn.x===1&&jn.y===1&&jn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(ih,nh,jn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},ir=new tt,i_=new Ht,n_=new Ht,yi=class extends ml{constructor(t=50,e=1,i=.1,n=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=i,this.far=n,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=gh*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(nd*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return gh*2*Math.atan(Math.tan(nd*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,i){ir.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(ir.x,ir.y).multiplyScalar(-t/ir.z),ir.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(ir.x,ir.y).multiplyScalar(-t/ir.z)}getViewSize(t,e){return this.getViewBounds(t,i_,n_),e.subVectors(n_,i_)}setViewOffset(t,e,i,n,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=n,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(nd*.5*this.fov)/this.zoom,i=2*e,n=this.aspect*i,r=-.5*n,o=this.view;if(this.view!==null&&this.view.enabled){let l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*n/l,e-=o.offsetY*i/c,n*=o.width/l,i*=o.height/c}let a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+n,e,e-i,t,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}};var Wr=class extends ml{constructor(t=-1,e=1,i=1,n=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=i,this.bottom=n,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,i,n,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=i,this.view.offsetY=n,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,n=(this.top+this.bottom)/2,r=i-t,o=i+t,a=n+e,l=n-e;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=h*this.view.offsetY,l=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},Id=class extends Nh{constructor(){super(new Wr(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Qo=class extends dl{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(mi.DEFAULT_UP),this.updateMatrix(),this.target=new mi,this.shadow=new Id}dispose(){super.dispose(),this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}toJSON(t){let e=super.toJSON(t);return e.object.shadow=this.shadow.toJSON(),e.object.target=this.target.uuid,e}};var Fo=-90,Oo=1,jo=class extends mi{constructor(t,e,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let n=new yi(Fo,Oo,t,e);n.layers=this.layers,this.add(n);let r=new yi(Fo,Oo,t,e);r.layers=this.layers,this.add(r);let o=new yi(Fo,Oo,t,e);o.layers=this.layers,this.add(o);let a=new yi(Fo,Oo,t,e);a.layers=this.layers,this.add(a);let l=new yi(Fo,Oo,t,e);l.layers=this.layers,this.add(l);let c=new yi(Fo,Oo,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[i,n,r,o,a,l]=e;for(let c of e)this.remove(c);if(t===Rn)i.up.set(0,1,0),i.lookAt(1,0,0),n.up.set(0,1,0),n.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===ko)i.up.set(0,-1,0),i.lookAt(-1,0,0),n.up.set(0,-1,0),n.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:n}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,l,c,h]=this.children,d=t.getRenderTarget(),f=t.getActiveCubeFace(),u=t.getActiveMipmapLevel(),m=t.xr.enabled;t.xr.enabled=!1;let _=i.texture.mipmapsAutoUpdate;i.texture.mipmapsAutoUpdate=!1;let p=!1;t.isWebGLRenderer===!0?p=t.state.buffers.depth.getReversed():p=t.reversedDepthBuffer,t.setRenderTarget(i,0,n),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,r),t.setRenderTarget(i,1,n),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,o),t.setRenderTarget(i,2,n),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,a),t.setRenderTarget(i,3,n),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,l),t.setRenderTarget(i,4,n),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,c),i.texture.mipmapsAutoUpdate=_,t.setRenderTarget(i,5,n),p&&t.autoClear===!1&&t.clearDepth(),t.render(e,h),t.setRenderTarget(d,f,u),t.xr.enabled=m,i.texture.needsPMREMUpdate=!0}},Uh=class extends yi{constructor(t=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=t,this.perCameraFrustumCulled=!1}},gl=class{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(t){this._document=t,t.hidden!==void 0&&(this._pageVisibilityHandler=yy.bind(this),t.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(t){return this._timescale=t,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(t){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(t!==void 0?t:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}};function yy(){this._document.hidden===!1&&this.reset()}var ip="\\[\\]\\.:\\/",Sy=new RegExp("["+ip+"]","g"),np="[^"+ip+"]",My="[^"+ip.replace("\\.","")+"]",by=/((?:WC+[\/:])*)/.source.replace("WC",np),Ty=/(WCOD+)?/.source.replace("WCOD",My),wy=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",np),Ey=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",np),Ay=new RegExp("^"+by+Ty+wy+Ey+"$"),Cy=["material","materials","bones","map"],Ld=class{constructor(t,e,i){let n=i||Ue.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,n)}getValue(t,e){this.bind();let i=this._targetGroup.nCachedObjects_,n=this._bindings[i];n!==void 0&&n.getValue(t,e)}setValue(t,e){let i=this._bindings;for(let n=this._targetGroup.nCachedObjects_,r=i.length;n!==r;++n)i[n].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].unbind()}},Ue=class s{constructor(t,e,i){this.path=e,this.parsedPath=i||s.parseTrackName(e),this.node=s.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,i){return t&&t.isAnimationObjectGroup?new s.Composite(t,e,i):new s(t,e,i)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Sy,"")}static parseTrackName(t){let e=Ay.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let i={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},n=i.nodeName&&i.nodeName.lastIndexOf(".");if(n!==void 0&&n!==-1){let r=i.nodeName.substring(n+1);Cy.indexOf(r)!==-1&&(i.nodeName=i.nodeName.substring(0,n),i.objectName=r)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return i}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let i=t.skeleton.getBoneByName(e);if(i!==void 0)return i}if(t.children){let i=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===e||a.uuid===e)return a;let l=i(a.children);if(l)return l}return null},n=i(t.children);if(n)return n}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let i=this.resolvedProperty;for(let n=0,r=i.length;n!==r;++n)t[e++]=i[n]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let i=this.resolvedProperty;for(let n=0,r=i.length;n!==r;++n)i[n]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let i=this.resolvedProperty;for(let n=0,r=i.length;n!==r;++n)i[n]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let i=this.resolvedProperty;for(let n=0,r=i.length;n!==r;++n)i[n]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,i=e.objectName,n=e.propertyName,r=e.propertyIndex;if(t||(t=s.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Yt("PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let c=e.objectIndex;switch(i){case"materials":if(!t.material){Xt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){Xt("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){Xt("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===c){c=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){Xt("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){Xt("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[i]===void 0){Xt("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[i]}if(c!==void 0){if(t[c]===void 0){Xt("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[c]}}let o=t[n];if(o===void 0){let c=e.nodeName;Xt("PropertyBinding: Trying to update property for track: "+c+"."+n+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(n==="morphTargetInfluences"){if(!t.geometry){Xt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){Xt("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=n;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Ue.Composite=Ld;Ue.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Ue.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Ue.prototype.GetterByBindingType=[Ue.prototype._getValue_direct,Ue.prototype._getValue_array,Ue.prototype._getValue_arrayElement,Ue.prototype._getValue_toArray];Ue.prototype.SetterByBindingTypeAndVersioning=[[Ue.prototype._setValue_direct,Ue.prototype._setValue_direct_setNeedsUpdate,Ue.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Ue.prototype._setValue_array,Ue.prototype._setValue_array_setNeedsUpdate,Ue.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Ue.prototype._setValue_arrayElement,Ue.prototype._setValue_arrayElement_setNeedsUpdate,Ue.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Ue.prototype._setValue_fromArray,Ue.prototype._setValue_fromArray_setNeedsUpdate,Ue.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Gw=new Float32Array(1);var s_=new Ie,_l=class{constructor(t,e,i=0,n=1/0){this.ray=new qo(t,e),this.near=i,this.far=n,this.camera=null,this.layers=new Wo,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(t,e){this.ray.set(t,e)}setFromCamera(t,e){e.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(t.x,t.y,.5).unproject(e).sub(this.ray.origin).normalize(),this.camera=e):e.isOrthographicCamera?(this.ray.origin.set(t.x,t.y,e.projectionMatrix.elements[14]).unproject(e),this.ray.direction.set(0,0,-1).transformDirection(e.matrixWorld),this.camera=e):Xt("Raycaster: Unsupported camera type: "+e.type)}setFromXRController(t){return s_.identity().extractRotation(t.matrixWorld),this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(s_),this}intersectObject(t,e=!0,i=[]){return Dd(t,this,i,e),i.sort(r_),i}intersectObjects(t,e=!0,i=[]){for(let n=0,r=t.length;n<r;n++)Dd(t[n],this,i,e);return i.sort(r_),i}};function r_(s,t){return s.distance-t.distance}function Dd(s,t,e,i){let n=!0;if(s.layers.test(t.layers)&&s.raycast(t,e)===!1&&(n=!1),n===!0&&i===!0){let r=s.children;for(let o=0,a=r.length;o<a;o++)Dd(r[o],t,e,!0)}}var cp=class cp{constructor(t,e,i,n){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,i,n)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let i=0;i<4;i++)this.elements[i]=t[i+e];return this}set(t,e,i,n){let r=this.elements;return r[0]=t,r[2]=e,r[1]=i,r[3]=n,this}};cp.prototype.isMatrix2=!0;var Nd=cp;function sp(s,t,e,i){let n=Ry(i);switch(e){case Yd:return s*t;case Zd:return s*t/n.components*n.byteLength;case Wh:return s*t/n.components*n.byteLength;case hr:return s*t*2/n.components*n.byteLength;case Xh:return s*t*2/n.components*n.byteLength;case qd:return s*t*3/n.components*n.byteLength;case Xn:return s*t*4/n.components*n.byteLength;case Yh:return s*t*4/n.components*n.byteLength;case wl:case El:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case Al:case Cl:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case Zh:case $h:return Math.max(s,16)*Math.max(t,8)/4;case qh:case Jh:return Math.max(s,8)*Math.max(t,8)/2;case Kh:case Qh:case tu:case eu:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*8;case jh:case Rl:case iu:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case nu:return Math.floor((s+3)/4)*Math.floor((t+3)/4)*16;case su:return Math.floor((s+4)/5)*Math.floor((t+3)/4)*16;case ru:return Math.floor((s+4)/5)*Math.floor((t+4)/5)*16;case ou:return Math.floor((s+5)/6)*Math.floor((t+4)/5)*16;case au:return Math.floor((s+5)/6)*Math.floor((t+5)/6)*16;case lu:return Math.floor((s+7)/8)*Math.floor((t+4)/5)*16;case cu:return Math.floor((s+7)/8)*Math.floor((t+5)/6)*16;case hu:return Math.floor((s+7)/8)*Math.floor((t+7)/8)*16;case uu:return Math.floor((s+9)/10)*Math.floor((t+4)/5)*16;case fu:return Math.floor((s+9)/10)*Math.floor((t+5)/6)*16;case du:return Math.floor((s+9)/10)*Math.floor((t+7)/8)*16;case pu:return Math.floor((s+9)/10)*Math.floor((t+9)/10)*16;case mu:return Math.floor((s+11)/12)*Math.floor((t+9)/10)*16;case gu:return Math.floor((s+11)/12)*Math.floor((t+11)/12)*16;case _u:case xu:case vu:return Math.ceil(s/4)*Math.ceil(t/4)*16;case yu:case Su:return Math.ceil(s/4)*Math.ceil(t/4)*8;case Pl:case Mu:return Math.ceil(s/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function Ry(s){switch(s){case rn:case Gd:return{byteLength:1,components:1};case na:case Vd:case bi:return{byteLength:2,components:1};case Gh:case Vh:return{byteLength:2,components:4};case Vn:case Hh:case Wn:return{byteLength:4,components:1};case Wd:case Xd:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${s}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Oh}}));typeof window<"u"&&(window.__THREE__?Yt("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Oh);function g0(){let s=null,t=!1,e=null,i=null;function n(r,o){i=s.requestAnimationFrame(n),e(r,o)}return{start:function(){t!==!0&&e!==null&&s!==null&&(i=s.requestAnimationFrame(n),t=!0)},stop:function(){s!==null&&s.cancelAnimationFrame(i),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){s=r}}}function Py(s){let t=new WeakMap;function e(a,l){let c=a.array,h=a.usage,d=c.byteLength,f=s.createBuffer();s.bindBuffer(l,f),s.bufferData(l,c,h),a.onUploadCallback();let u;if(c instanceof Float32Array)u=s.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)u=s.HALF_FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?u=s.HALF_FLOAT:u=s.UNSIGNED_SHORT;else if(c instanceof Int16Array)u=s.SHORT;else if(c instanceof Uint32Array)u=s.UNSIGNED_INT;else if(c instanceof Int32Array)u=s.INT;else if(c instanceof Int8Array)u=s.BYTE;else if(c instanceof Uint8Array)u=s.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)u=s.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:f,type:u,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:d}}function i(a,l,c){let h=l.array,d=l.updateRanges;if(s.bindBuffer(c,a),d.length===0)s.bufferSubData(c,0,h);else{d.sort((u,m)=>u.start-m.start);let f=0;for(let u=1;u<d.length;u++){let m=d[f],_=d[u];_.start<=m.start+m.count+1?m.count=Math.max(m.count,_.start+_.count-m.start):(++f,d[f]=_)}d.length=f+1;for(let u=0,m=d.length;u<m;u++){let _=d[u];s.bufferSubData(c,_.start*h.BYTES_PER_ELEMENT,h,_.start,_.count)}l.clearUpdateRanges()}l.onUploadCallback()}function n(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let l=t.get(a);l&&(s.deleteBuffer(l.buffer),t.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=t.get(a);(!h||h.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let c=t.get(a);if(c===void 0)t.set(a,e(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(c.buffer,a,l),c.version=a.version}}return{get:n,remove:r,update:o}}var Iy=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Ly=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Dy=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Ny=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Uy=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Fy=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Oy=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,By=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,zy=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,ky=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Hy=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Gy=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Vy=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Wy=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Xy=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Yy=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,qy=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Zy=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Jy=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,$y=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Ky=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Qy=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,jy=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,tS=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,eS=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,iS=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,nS=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,sS=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,rS=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,oS="gl_FragColor = linearToOutputTexel( gl_FragColor );",aS=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,lS=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,cS=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,hS=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,uS=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,fS=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,dS=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,pS=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,mS=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,gS=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,_S=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,xS=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,vS=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,yS=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,SS=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,MS=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,bS=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,TS=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,wS=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,ES=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,AS=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,CS=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,RS=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,PS=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,IS=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,LS=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,DS=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,NS=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,US=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,FS=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,OS=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,BS=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,zS=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,kS=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,HS=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,GS=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,VS=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,WS=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,XS=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,YS=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,qS=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ZS=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,JS=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,$S=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,KS=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,QS=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,jS=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,tM=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,eM=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,iM=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,nM=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,sM=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,rM=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,oM=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,aM=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,lM=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,cM=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,hM=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,uM=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,fM=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,dM=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,pM=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,mM=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,gM=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,_M=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,xM=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,vM=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,yM=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,SM=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,MM=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,bM=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,TM=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,wM=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,EM=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,AM=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,CM=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,RM=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,PM=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,IM=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,LM=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,DM=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,NM=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,UM=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,FM=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,OM=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,BM=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,zM=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,kM=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,HM=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,GM=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,VM=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,WM=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,XM=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,YM=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,qM=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ZM=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,JM=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,$M=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,KM=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,QM=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,jM=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,tb=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,eb=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ib=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,nb=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,sb=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,rb=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,ob=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,ab=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,lb=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,cb=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,oe={alphahash_fragment:Iy,alphahash_pars_fragment:Ly,alphamap_fragment:Dy,alphamap_pars_fragment:Ny,alphatest_fragment:Uy,alphatest_pars_fragment:Fy,aomap_fragment:Oy,aomap_pars_fragment:By,batching_pars_vertex:zy,batching_vertex:ky,begin_vertex:Hy,beginnormal_vertex:Gy,bsdfs:Vy,iridescence_fragment:Wy,bumpmap_pars_fragment:Xy,clipping_planes_fragment:Yy,clipping_planes_pars_fragment:qy,clipping_planes_pars_vertex:Zy,clipping_planes_vertex:Jy,color_fragment:$y,color_pars_fragment:Ky,color_pars_vertex:Qy,color_vertex:jy,common:tS,defaultnormal_vertex:eS,displacementmap_pars_vertex:iS,displacementmap_vertex:nS,emissivemap_fragment:sS,emissivemap_pars_fragment:rS,colorspace_fragment:oS,colorspace_pars_fragment:aS,envmap_fragment:lS,envmap_common_pars_fragment:cS,envmap_pars_fragment:hS,envmap_pars_vertex:uS,envmap_physical_pars_fragment:MS,envmap_vertex:fS,fog_vertex:dS,fog_pars_vertex:pS,fog_fragment:mS,fog_pars_fragment:gS,gradientmap_pars_fragment:_S,lightmap_pars_fragment:xS,lights_lambert_fragment:vS,lights_lambert_pars_fragment:yS,lights_pars_begin:SS,lights_toon_fragment:bS,lights_toon_pars_fragment:TS,lights_phong_fragment:wS,lights_phong_pars_fragment:ES,lights_physical_fragment:AS,lights_physical_pars_fragment:CS,lights_fragment_begin:RS,lights_fragment_maps:PS,lights_fragment_end:IS,lightprobes_pars_fragment:LS,logdepthbuf_fragment:DS,logdepthbuf_pars_fragment:NS,logdepthbuf_pars_vertex:US,logdepthbuf_vertex:FS,map_fragment:OS,map_pars_fragment:BS,map_particle_fragment:zS,map_particle_pars_fragment:kS,metalnessmap_fragment:HS,metalnessmap_pars_fragment:GS,morphinstance_vertex:VS,morphcolor_vertex:WS,morphnormal_vertex:XS,morphtarget_pars_vertex:YS,morphtarget_vertex:qS,normal_fragment_begin:ZS,normal_fragment_maps:JS,normal_pars_fragment:$S,normal_pars_vertex:KS,normal_vertex:QS,normalmap_pars_fragment:jS,clearcoat_normal_fragment_begin:tM,clearcoat_normal_fragment_maps:eM,clearcoat_pars_fragment:iM,iridescence_pars_fragment:nM,opaque_fragment:sM,packing:rM,premultiplied_alpha_fragment:oM,project_vertex:aM,dithering_fragment:lM,dithering_pars_fragment:cM,roughnessmap_fragment:hM,roughnessmap_pars_fragment:uM,shadowmap_pars_fragment:fM,shadowmap_pars_vertex:dM,shadowmap_vertex:pM,shadowmask_pars_fragment:mM,skinbase_vertex:gM,skinning_pars_vertex:_M,skinning_vertex:xM,skinnormal_vertex:vM,specularmap_fragment:yM,specularmap_pars_fragment:SM,tonemapping_fragment:MM,tonemapping_pars_fragment:bM,transmission_fragment:TM,transmission_pars_fragment:wM,uv_pars_fragment:EM,uv_pars_vertex:AM,uv_vertex:CM,worldpos_vertex:RM,background_vert:PM,background_frag:IM,backgroundCube_vert:LM,backgroundCube_frag:DM,cube_vert:NM,cube_frag:UM,depth_vert:FM,depth_frag:OM,distance_vert:BM,distance_frag:zM,equirect_vert:kM,equirect_frag:HM,linedashed_vert:GM,linedashed_frag:VM,meshbasic_vert:WM,meshbasic_frag:XM,meshlambert_vert:YM,meshlambert_frag:qM,meshmatcap_vert:ZM,meshmatcap_frag:JM,meshnormal_vert:$M,meshnormal_frag:KM,meshphong_vert:QM,meshphong_frag:jM,meshphysical_vert:tb,meshphysical_frag:eb,meshtoon_vert:ib,meshtoon_frag:nb,points_vert:sb,points_frag:rb,shadow_vert:ob,shadow_frag:ab,sprite_vert:lb,sprite_frag:cb},Ct={common:{diffuse:{value:new Zt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Kt},alphaMap:{value:null},alphaMapTransform:{value:new Kt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Kt}},envmap:{envMap:{value:null},envMapRotation:{value:new Kt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Kt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Kt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Kt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Kt},normalScale:{value:new Ht(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Kt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Kt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Kt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Kt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Zt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Zt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Kt},alphaTest:{value:0},uvTransform:{value:new Kt}},sprite:{diffuse:{value:new Zt(16777215)},opacity:{value:1},center:{value:new Ht(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Kt},alphaMap:{value:null},alphaMapTransform:{value:new Kt},alphaTest:{value:0}}},cs={basic:{uniforms:ki([Ct.common,Ct.specularmap,Ct.envmap,Ct.aomap,Ct.lightmap,Ct.fog]),vertexShader:oe.meshbasic_vert,fragmentShader:oe.meshbasic_frag},lambert:{uniforms:ki([Ct.common,Ct.specularmap,Ct.envmap,Ct.aomap,Ct.lightmap,Ct.emissivemap,Ct.bumpmap,Ct.normalmap,Ct.displacementmap,Ct.fog,Ct.lights,{emissive:{value:new Zt(0)},envMapIntensity:{value:1}}]),vertexShader:oe.meshlambert_vert,fragmentShader:oe.meshlambert_frag},phong:{uniforms:ki([Ct.common,Ct.specularmap,Ct.envmap,Ct.aomap,Ct.lightmap,Ct.emissivemap,Ct.bumpmap,Ct.normalmap,Ct.displacementmap,Ct.fog,Ct.lights,{emissive:{value:new Zt(0)},specular:{value:new Zt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:oe.meshphong_vert,fragmentShader:oe.meshphong_frag},standard:{uniforms:ki([Ct.common,Ct.envmap,Ct.aomap,Ct.lightmap,Ct.emissivemap,Ct.bumpmap,Ct.normalmap,Ct.displacementmap,Ct.roughnessmap,Ct.metalnessmap,Ct.fog,Ct.lights,{emissive:{value:new Zt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:oe.meshphysical_vert,fragmentShader:oe.meshphysical_frag},toon:{uniforms:ki([Ct.common,Ct.aomap,Ct.lightmap,Ct.emissivemap,Ct.bumpmap,Ct.normalmap,Ct.displacementmap,Ct.gradientmap,Ct.fog,Ct.lights,{emissive:{value:new Zt(0)}}]),vertexShader:oe.meshtoon_vert,fragmentShader:oe.meshtoon_frag},matcap:{uniforms:ki([Ct.common,Ct.bumpmap,Ct.normalmap,Ct.displacementmap,Ct.fog,{matcap:{value:null}}]),vertexShader:oe.meshmatcap_vert,fragmentShader:oe.meshmatcap_frag},points:{uniforms:ki([Ct.points,Ct.fog]),vertexShader:oe.points_vert,fragmentShader:oe.points_frag},dashed:{uniforms:ki([Ct.common,Ct.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:oe.linedashed_vert,fragmentShader:oe.linedashed_frag},depth:{uniforms:ki([Ct.common,Ct.displacementmap]),vertexShader:oe.depth_vert,fragmentShader:oe.depth_frag},normal:{uniforms:ki([Ct.common,Ct.bumpmap,Ct.normalmap,Ct.displacementmap,{opacity:{value:1}}]),vertexShader:oe.meshnormal_vert,fragmentShader:oe.meshnormal_frag},sprite:{uniforms:ki([Ct.sprite,Ct.fog]),vertexShader:oe.sprite_vert,fragmentShader:oe.sprite_frag},background:{uniforms:{uvTransform:{value:new Kt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:oe.background_vert,fragmentShader:oe.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Kt}},vertexShader:oe.backgroundCube_vert,fragmentShader:oe.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:oe.cube_vert,fragmentShader:oe.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:oe.equirect_vert,fragmentShader:oe.equirect_frag},distance:{uniforms:ki([Ct.common,Ct.displacementmap,{referencePosition:{value:new tt},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:oe.distance_vert,fragmentShader:oe.distance_frag},shadow:{uniforms:ki([Ct.lights,Ct.fog,{color:{value:new Zt(0)},opacity:{value:1}}]),vertexShader:oe.shadow_vert,fragmentShader:oe.shadow_frag}};cs.physical={uniforms:ki([cs.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Kt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Kt},clearcoatNormalScale:{value:new Ht(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Kt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Kt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Kt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Kt},sheen:{value:0},sheenColor:{value:new Zt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Kt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Kt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Kt},transmissionSamplerSize:{value:new Ht},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Kt},attenuationDistance:{value:0},attenuationColor:{value:new Zt(0)},specularColor:{value:new Zt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Kt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Kt},anisotropyVector:{value:new Ht},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Kt}}]),vertexShader:oe.meshphysical_vert,fragmentShader:oe.meshphysical_frag};var wu={r:0,b:0,g:0},hb=new Ie,_0=new Kt;_0.set(-1,0,0,0,1,0,0,0,1);function ub(s,t,e,i,n,r){let o=new Zt(0),a=n===!0?0:1,l,c,h=null,d=0,f=null;function u(y){let w=y.isScene===!0?y.background:null;if(w&&w.isTexture){let v=y.backgroundBlurriness>0;w=t.get(w,v)}return w}function m(y){let w=!1,v=u(y);v===null?p(o,a):v&&v.isColor&&(p(v,1),w=!0);let T=s.xr.getEnvironmentBlendMode();T==="additive"?e.buffers.color.setClear(0,0,0,1,r):T==="alpha-blend"&&e.buffers.color.setClear(0,0,0,0,r),(s.autoClear||w)&&(e.buffers.depth.setTest(!0),e.buffers.depth.setMask(!0),e.buffers.color.setMask(!0),s.clear(s.autoClearColor,s.autoClearDepth,s.autoClearStencil))}function _(y,w){let v=u(w);v&&v.isCubeTexture?(c===void 0&&(c=new De(new rs(1,1,1),new Je({name:"BackgroundCubeMaterial",uniforms:$r(cs.backgroundCube.uniforms),vertexShader:cs.backgroundCube.vertexShader,fragmentShader:cs.backgroundCube.fragmentShader,side:Ki,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(T,E,x){this.matrixWorld.copyPosition(x.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(c)),c.material.uniforms.envMap.value=v,c.material.uniforms.backgroundBlurriness.value=w.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=w.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(hb.makeRotationFromEuler(w.backgroundRotation)).transpose(),v.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(_0),c.material.toneMapped=he.getTransfer(v.colorSpace)!==xe,(h!==v||d!==v.version||f!==s.toneMapping)&&(c.material.needsUpdate=!0,h=v,d=v.version,f=s.toneMapping),c.layers.enableAll(),y.unshift(c,c.geometry,c.material,0,0,null)):v&&v.isTexture&&(l===void 0&&(l=new De(new Gn(2,2),new Je({name:"BackgroundMaterial",uniforms:$r(cs.background.uniforms),vertexShader:cs.background.vertexShader,fragmentShader:cs.background.fragmentShader,side:lr,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(l)),l.material.uniforms.t2D.value=v,l.material.uniforms.backgroundIntensity.value=w.backgroundIntensity,l.material.toneMapped=he.getTransfer(v.colorSpace)!==xe,v.matrixAutoUpdate===!0&&v.updateMatrix(),l.material.uniforms.uvTransform.value.copy(v.matrix),(h!==v||d!==v.version||f!==s.toneMapping)&&(l.material.needsUpdate=!0,h=v,d=v.version,f=s.toneMapping),l.layers.enableAll(),y.unshift(l,l.geometry,l.material,0,0,null))}function p(y,w){y.getRGB(wu,ep(s)),e.buffers.color.setClear(wu.r,wu.g,wu.b,w,r)}function g(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return o},setClearColor:function(y,w=1){o.set(y),a=w,p(o,a)},getClearAlpha:function(){return a},setClearAlpha:function(y){a=y,p(o,a)},render:m,addToRenderList:_,dispose:g}}function fb(s,t){let e=s.getParameter(s.MAX_VERTEX_ATTRIBS),i={},n=f(null),r=n,o=!1;function a(U,D,W,I,G){let B=!1,N=d(U,I,W,D);r!==N&&(r=N,c(r.object)),B=u(U,I,W,G),B&&m(U,I,W,G),G!==null&&t.update(G,s.ELEMENT_ARRAY_BUFFER),(B||o)&&(o=!1,v(U,D,W,I),G!==null&&s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,t.get(G).buffer))}function l(){return s.createVertexArray()}function c(U){return s.bindVertexArray(U)}function h(U){return s.deleteVertexArray(U)}function d(U,D,W,I){let G=I.wireframe===!0,B=i[D.id];B===void 0&&(B={},i[D.id]=B);let N=U.isInstancedMesh===!0?U.id:0,V=B[N];V===void 0&&(V={},B[N]=V);let F=V[W.id];F===void 0&&(F={},V[W.id]=F);let C=F[G];return C===void 0&&(C=f(l()),F[G]=C),C}function f(U){let D=[],W=[],I=[];for(let G=0;G<e;G++)D[G]=0,W[G]=0,I[G]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:D,enabledAttributes:W,attributeDivisors:I,object:U,attributes:{},index:null}}function u(U,D,W,I){let G=r.attributes,B=D.attributes,N=0,V=W.getAttributes();for(let F in V)if(V[F].location>=0){let Z=G[F],lt=B[F];if(lt===void 0&&(F==="instanceMatrix"&&U.instanceMatrix&&(lt=U.instanceMatrix),F==="instanceColor"&&U.instanceColor&&(lt=U.instanceColor)),Z===void 0||Z.attribute!==lt||lt&&Z.data!==lt.data)return!0;N++}return r.attributesNum!==N||r.index!==I}function m(U,D,W,I){let G={},B=D.attributes,N=0,V=W.getAttributes();for(let F in V)if(V[F].location>=0){let Z=B[F];Z===void 0&&(F==="instanceMatrix"&&U.instanceMatrix&&(Z=U.instanceMatrix),F==="instanceColor"&&U.instanceColor&&(Z=U.instanceColor));let lt={};lt.attribute=Z,Z&&Z.data&&(lt.data=Z.data),G[F]=lt,N++}r.attributes=G,r.attributesNum=N,r.index=I}function _(){let U=r.newAttributes;for(let D=0,W=U.length;D<W;D++)U[D]=0}function p(U){g(U,0)}function g(U,D){let W=r.newAttributes,I=r.enabledAttributes,G=r.attributeDivisors;W[U]=1,I[U]===0&&(s.enableVertexAttribArray(U),I[U]=1),G[U]!==D&&(s.vertexAttribDivisor(U,D),G[U]=D)}function y(){let U=r.newAttributes,D=r.enabledAttributes;for(let W=0,I=D.length;W<I;W++)D[W]!==U[W]&&(s.disableVertexAttribArray(W),D[W]=0)}function w(U,D,W,I,G,B,N){N===!0?s.vertexAttribIPointer(U,D,W,G,B):s.vertexAttribPointer(U,D,W,I,G,B)}function v(U,D,W,I){_();let G=I.attributes,B=W.getAttributes(),N=D.defaultAttributeValues;for(let V in B){let F=B[V];if(F.location>=0){let C=G[V];if(C===void 0&&(V==="instanceMatrix"&&U.instanceMatrix&&(C=U.instanceMatrix),V==="instanceColor"&&U.instanceColor&&(C=U.instanceColor)),C!==void 0){let Z=C.normalized,lt=C.itemSize,vt=t.get(C);if(vt===void 0)continue;let k=vt.buffer,at=vt.type,gt=vt.bytesPerElement,yt=at===s.INT||at===s.UNSIGNED_INT||C.gpuType===Hh;if(C.isInterleavedBufferAttribute){let dt=C.data,At=dt.isInterleavedBuffer===!0?dt.stride:dt.itemSize,Gt=C.offset;if(dt.isInstancedInterleavedBuffer||dt.isInstancedBufferAttribute){for(let Et=0;Et<F.locationSize;Et++)g(F.location+Et,dt.meshPerAttribute);U.isInstancedMesh!==!0&&I._maxInstanceCount===void 0&&(I._maxInstanceCount=dt.meshPerAttribute*dt.count)}else for(let Et=0;Et<F.locationSize;Et++)p(F.location+Et);s.bindBuffer(s.ARRAY_BUFFER,k);for(let Et=0;Et<F.locationSize;Et++)w(F.location+Et,lt/F.locationSize,at,Z,At*gt,(Gt+lt/F.locationSize*Et)*gt,yt)}else{if(C.isInstancedBufferAttribute){for(let dt=0;dt<F.locationSize;dt++)g(F.location+dt,C.meshPerAttribute);U.isInstancedMesh!==!0&&I._maxInstanceCount===void 0&&(I._maxInstanceCount=C.meshPerAttribute*C.count)}else for(let dt=0;dt<F.locationSize;dt++)p(F.location+dt);s.bindBuffer(s.ARRAY_BUFFER,k);for(let dt=0;dt<F.locationSize;dt++)w(F.location+dt,lt/F.locationSize,at,Z,lt*gt,lt/F.locationSize*dt*gt,yt)}}else if(N!==void 0){let Z=N[V];if(Z!==void 0)switch(Z.length){case 2:s.vertexAttrib2fv(F.location,Z);break;case 3:s.vertexAttrib3fv(F.location,Z);break;case 4:s.vertexAttrib4fv(F.location,Z);break;default:s.vertexAttrib1fv(F.location,Z)}}}}y()}function T(){L();for(let U in i){let D=i[U];for(let W in D){let I=D[W];for(let G in I){let B=I[G];for(let N in B)h(B[N].object),delete B[N];delete I[G]}}delete i[U]}}function E(U){if(i[U.id]===void 0)return;let D=i[U.id];for(let W in D){let I=D[W];for(let G in I){let B=I[G];for(let N in B)h(B[N].object),delete B[N];delete I[G]}}delete i[U.id]}function x(U){for(let D in i){let W=i[D];for(let I in W){let G=W[I];if(G[U.id]===void 0)continue;let B=G[U.id];for(let N in B)h(B[N].object),delete B[N];delete G[U.id]}}}function S(U){for(let D in i){let W=i[D],I=U.isInstancedMesh===!0?U.id:0,G=W[I];if(G!==void 0){for(let B in G){let N=G[B];for(let V in N)h(N[V].object),delete N[V];delete G[B]}delete W[I],Object.keys(W).length===0&&delete i[D]}}}function L(){A(),o=!0,r!==n&&(r=n,c(r.object))}function A(){n.geometry=null,n.program=null,n.wireframe=!1}return{setup:a,reset:L,resetDefaultState:A,dispose:T,releaseStatesOfGeometry:E,releaseStatesOfObject:S,releaseStatesOfProgram:x,initAttributes:_,enableAttribute:p,disableUnusedAttributes:y}}function db(s,t,e){let i;function n(l){i=l}function r(l,c){s.drawArrays(i,l,c),e.update(c,i,1)}function o(l,c,h){h!==0&&(s.drawArraysInstanced(i,l,c,h),e.update(c,i,h))}function a(l,c,h){if(h===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,l,0,c,0,h);let f=0;for(let u=0;u<h;u++)f+=c[u];e.update(f,i,1)}this.setMode=n,this.render=r,this.renderInstances=o,this.renderMultiDraw=a}function pb(s,t,e,i){let n;function r(){if(n!==void 0)return n;if(t.has("EXT_texture_filter_anisotropic")===!0){let x=t.get("EXT_texture_filter_anisotropic");n=s.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else n=0;return n}function o(x){return!(x!==Xn&&i.convert(x)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(x){let S=x===bi&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(x!==rn&&x!==Wn&&!S&&i.convert(x)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_TYPE))}function l(x){if(x==="highp"){if(s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.HIGH_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.HIGH_FLOAT).precision>0)return"highp";x="mediump"}return x==="mediump"&&s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.MEDIUM_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp",h=l(c);h!==c&&(Yt("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let d=e.reversedDepthBuffer===!0&&t.has("EXT_clip_control"),f=e.logarithmicDepthBuffer===!0&&d===!1;e.reversedDepthBuffer===!0&&d===!1&&Yt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),e.logarithmicDepthBuffer===!0&&d===!0&&Yt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let u=s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS),m=s.getParameter(s.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=s.getParameter(s.MAX_TEXTURE_SIZE),p=s.getParameter(s.MAX_CUBE_MAP_TEXTURE_SIZE),g=s.getParameter(s.MAX_VERTEX_ATTRIBS),y=s.getParameter(s.MAX_VERTEX_UNIFORM_VECTORS),w=s.getParameter(s.MAX_VARYING_VECTORS),v=s.getParameter(s.MAX_FRAGMENT_UNIFORM_VECTORS),T=s.getParameter(s.MAX_SAMPLES),E=s.getParameter(s.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:f,reversedDepthBuffer:d,maxTextures:u,maxVertexTextures:m,maxTextureSize:_,maxCubemapSize:p,maxAttributes:g,maxVertexUniforms:y,maxVaryings:w,maxFragmentUniforms:v,maxSamples:T,samples:E}}function mb(s){let t=this,e=null,i=0,n=!1,r=!1,o=new zn,a=new Kt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(d,f){let u=d.length!==0||f||i!==0||n;return n=f,i=d.length,u},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(d,f){e=h(d,f,0)},this.setState=function(d,f,u){let m=d.clippingPlanes,_=d.clipIntersection,p=d.clipShadows,g=s.get(d);if(!n||m===null||m.length===0||r&&!p)r?h(null):c();else{let y=r?0:i,w=y*4,v=g.clippingState||null;l.value=v,v=h(m,f,w,u);for(let T=0;T!==w;++T)v[T]=e[T];g.clippingState=v,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=y}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=i>0),t.numPlanes=i,t.numIntersection=0}function h(d,f,u,m){let _=d!==null?d.length:0,p=null;if(_!==0){if(p=l.value,m!==!0||p===null){let g=u+_*4,y=f.matrixWorldInverse;a.getNormalMatrix(y),(p===null||p.length<g)&&(p=new Float32Array(g));for(let w=0,v=u;w!==_;++w,v+=4)o.copy(d[w]).applyMatrix4(y,a),o.normal.toArray(p,v),p[v+3]=o.constant}l.value=p,l.needsUpdate=!0}return t.numPlanes=_,t.numIntersection=0,p}}var Dl=class extends oi{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let i={width:t,height:t,depth:1},n=[i,i,i,i,i,i];this.texture=new cl(n),this._setTextureOptions(e),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},n=new rs(5,5,5),r=new Je({name:"CubemapFromEquirect",uniforms:$r(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:Ki,blending:Is});r.uniforms.tEquirect.value=e;let o=new De(n,r),a=e.minFilter;return e.minFilter===Ds&&(e.minFilter=Si),new jo(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e=!0,i=!0,n=!0){let r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,i,n);t.setRenderTarget(r)}},J_=256,gb=3,_b=20,x0=256,v0=16,xb=3,vb=new tt,yb=new Zt,Au=class s{constructor(t){this._renderer=t,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new jo(1,10,null),this._boxMesh=new De(new rs(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(t,e=0,i=.1,n=100,r={}){let{size:o=256,position:a=vb}=r,l=this._renderer;this._setSize(o);let c=this._allocateTarget(),h=this._getSourceTarget(!0);e>0&&(h.texture.mipmapsAutoUpdate=!1);let d=l.autoClear,f=l.autoClearColor,u=l.autoClearDepth,m=l.autoClearStencil,_=t.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,_===null&&(t.background=l.getClearColor(yb));let p=new jo(i,n,h);return p.position.copy(a),p.update(l,t),l.autoClear=d,l.autoClearColor=f,l.autoClearDepth=u,l.autoClearStencil=m,t.background=_,e>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,e)),this._applyPMREM(c),c}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Q_(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=K_(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(t,e){return e>0?1-Math.sqrt(1-t/e):0}_setSize(t){this._cubeSize=Math.max(J_,G_(t))}_fromTexture(t,e){t.mapping===qr||t.mapping===ia?this._setSize(t.image.length===0?J_:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4);let i=e||this._allocateTarget();return this._textureToCubemap(t),this._applyPMREM(i),i}_allocateTarget(){let t=this._cubeSize,e=$_(t,!1,!1),i=Math.log2(t)-gb;for(let n=0;n<=i;n++)e.texture.mipmaps.push({width:t>>n,height:t>>n});return e.texture.name="PMREM",e.texture.isPMREMTexture=!0,e}_getSourceTarget(t=!1){let e=this._cubeSize,i=this._sourceTarget;return(i===null||i.width!==e||t&&i.depthBuffer===!1)&&(i!==null&&i.dispose(),this._sourceTarget=$_(e,!0,t)),this._sourceTarget}_compileMaterial(t){this._boxMesh.material=t,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(t,e,i){let n=this._boxMesh,r=this._cubeCamera;n.material=i,r.renderTarget=t,r.activeMipmapLevel=e;let o=t.width>>e;t.viewport.set(0,0,o,o),r.update(this._renderer,n),t.viewport.set(0,0,t.width,t.height)}_textureToCubemap(t){let e;t.mapping===qr||t.mapping===ia?(this._cubemapMaterial===null&&(this._cubemapMaterial=Q_()),e=this._cubemapMaterial,e.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=K_()),e=this._equirectMaterial),e.uniforms.envMap.value=t,this._renderCube(this._getSourceTarget(),0,e)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=Sb(),this._integrationMaterial=Mb());let e=this._cubeSize,i=t.texture.mipmaps.length-1,n=this._ggxMaterial.uniforms;n.envMap.value=this._sourceTarget.texture;let r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(e/v0);for(let o=0;o<=i;o++){let a=s.lodToRoughness(o,i);if(o>i-xb)r.roughness.value=a,this._renderCube(t,o,this._integrationMaterial);else{let l=a>0?Math.log2(e)+.5*Math.log2(6/(x0*Math.pow(a,4)))+.5:0;n.roughness.value=a,n.lodBias.value=l,this._renderCube(t,o,this._ggxMaterial)}}}_blur(t,e){this._blurMaterial===null&&(this._blurMaterial=bb());let i=this._blurMaterial,n=i.uniforms,r=this._sourceTarget;n.sigma.value=Math.min(e,Math.PI)/Math.SQRT2,n.envMap.value=r.texture,this._renderCube(t,0,i),n.envMap.value=t.texture,this._renderCube(r,0,i)}};function $_(s,t,e){return new Dl(s,{minFilter:Ds,generateMipmaps:t,type:bi,colorSpace:el,depthBuffer:e})}function Nl(s,t,e){return new Je({name:s,uniforms:t,vertexShader:oe.cube_vert,fragmentShader:e,side:Ki,blending:Is,depthTest:!1,depthWrite:!1})}function Sb(){return Nl("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${x0}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Mb(){return Nl("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:v0}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function bb(){return Nl("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${_b}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function K_(){return Nl("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function Q_(){return Nl("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function Tb(s){let t=new WeakMap,e=new WeakMap,i=null;function n(f,u=!1){return f==null?null:u?o(f):r(f)}function r(f){if(f&&f.isTexture){let u=f.mapping;if(u===Bh||u===zh)if(t.has(f)){let m=t.get(f).texture;return a(m,f.mapping)}else{let m=f.image;if(m&&m.height>0){let _=new Dl(m.height);return _.fromEquirectangularTexture(s,f),t.set(f,_),f.addEventListener("dispose",c),a(_.texture,f.mapping)}else return null}}return f}function o(f){if(f&&f.isTexture&&f.isPMREMTexture!==!0){let u=f.mapping,m=u===Bh||u===zh,_=u===qr||u===ia;if(m||_){let p=e.get(f),g=p!==void 0?p.texture.pmremVersion:0;if(f.isRenderTargetTexture&&f.pmremVersion!==g)return i===null&&(i=new Au(s)),p=m?i.fromEquirectangular(f,p):i.fromCubemap(f,p),p.texture.pmremVersion=f.pmremVersion,e.set(f,p),p.texture;if(p!==void 0)return p.texture;{let y=f.image;return m&&y&&y.height>0||_&&y&&l(y)?(i===null&&(i=new Au(s)),p=m?i.fromEquirectangular(f):i.fromCubemap(f),p.texture.pmremVersion=f.pmremVersion,e.set(f,p),f.addEventListener("dispose",h),p.texture):null}}}return f}function a(f,u){return u===Bh?f.mapping=qr:u===zh&&(f.mapping=ia),f}function l(f){let u=0,m=6;for(let _=0;_<m;_++)f[_]!==void 0&&u++;return u===m}function c(f){let u=f.target;u.removeEventListener("dispose",c);let m=t.get(u);m!==void 0&&(t.delete(u),m.dispose())}function h(f){let u=f.target;u.removeEventListener("dispose",h);let m=e.get(u);m!==void 0&&(e.delete(u),m.dispose())}function d(){t=new WeakMap,e=new WeakMap,i!==null&&(i.dispose(),i=null)}return{get:n,dispose:d}}function wb(s){let t={};function e(i){if(t[i]!==void 0)return t[i];let n=s.getExtension(i);return t[i]=n,n}return{has:function(i){return e(i)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(i){let n=e(i);return n===null&&ja("WebGLRenderer: "+i+" extension not supported."),n}}}function Eb(s,t,e,i){let n={},r=new WeakMap,o=new FinalizationRegistry(m=>delete n[m]);function a(m){l(m.target)}function l(m){m.index!==null&&t.remove(m.index);for(let p in m.attributes)t.remove(m.attributes[p]);m.removeEventListener("dispose",a),delete n[m.id],o.unregister(m);let _=r.get(m);_&&(t.remove(_),r.delete(m)),i.releaseStatesOfGeometry(m),m.isInstancedBufferGeometry===!0&&delete m._maxInstanceCount,e.memory.geometries--}function c(m,_){return n[_.id]!==void 0||(_.addEventListener("dispose",a),n[_.id]=new WeakRef(_),o.register(_,_.id,_),e.memory.geometries++),_}function h(m){let _=m.attributes;for(let p in _)t.update(_[p],s.ARRAY_BUFFER)}function d(m){let _=m.index,p=m.attributes.position,g=0;if(p===void 0)return;let y=_!==null?_.array.length:p.array.length/3-1,w=p.count>=65535?ol:rl,v=new w(Math.ceil(y/3)*6,1),T=v.array;if(_!==null){let x=_.array;g=_.version;for(let S=0,L=0;S<y;S+=3){let A=x[S+0],U=x[S+1],D=x[S+2];T[L++]=A,T[L++]=U,T[L++]=U,T[L++]=D,T[L++]=D,T[L++]=A}}else{g=p.version;for(let x=0,S=0;x<y;x+=3){let L=x+0,A=x+1,U=x+2;T[S++]=L,T[S++]=A,T[S++]=A,T[S++]=U,T[S++]=U,T[S++]=L}}v.version=g;let E=r.get(m);E&&t.remove(E),r.set(m,v)}function f(m){let _=r.get(m);if(_){let p=m.index;p!==null&&_.version<p.version&&d(m)}else d(m);return r.get(m)}function u(){for(let m in n){let _=n[m].deref();_!==void 0&&l(_)}}return{get:c,update:h,getWireframeAttribute:f,dispose:u}}function Ab(s,t,e){let i;function n(d){i=d}let r,o;function a(d){r=d.type,o=d.bytesPerElement}function l(d,f){s.drawElements(i,f,r,d*o),e.update(f,i,1)}function c(d,f,u){u!==0&&(s.drawElementsInstanced(i,f,r,d*o,u),e.update(f,i,u))}function h(d,f,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,f,0,r,d,0,u);let _=0;for(let p=0;p<u;p++)_+=f[p];e.update(_,i,1)}this.setMode=n,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function Cb(s){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function i(r,o,a){switch(e.calls++,o){case s.TRIANGLES:e.triangles+=a*(r/3);break;case s.LINES:e.lines+=a*(r/2);break;case s.LINE_STRIP:e.lines+=a*(r-1);break;case s.LINE_LOOP:e.lines+=a*r;break;case s.POINTS:e.points+=a*r;break;default:Xt("WebGLInfo: Unknown draw mode:",o);break}}function n(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:n,update:i}}function Rb(s,t,e){let i=new WeakMap,n=new Oe;function r(o,a,l){let c=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,d=h!==void 0?h.length:0,f=i.get(a);if(f===void 0||f.count!==d){let L=function(){x.dispose(),i.delete(a),a.removeEventListener("dispose",L)};f!==void 0&&f.texture.dispose();let u=a.morphAttributes.position!==void 0,m=a.morphAttributes.normal!==void 0,_=a.morphAttributes.color!==void 0,p=a.morphAttributes.position||[],g=a.morphAttributes.normal||[],y=a.morphAttributes.color||[],w=0;u===!0&&(w=1),m===!0&&(w=2),_===!0&&(w=3);let v=a.attributes.position.count*w,T=1;v>t.maxTextureSize&&(T=Math.ceil(v/t.maxTextureSize),v=t.maxTextureSize);let E=new Float32Array(v*T*4*d),x=new sl(E,v,T,d);x.type=Wn,x.needsUpdate=!0;let S=w*4;for(let A=0;A<d;A++){let U=p[A],D=g[A],W=y[A],I=v*T*4*A;for(let G=0;G<U.count;G++){let B=G*S;u===!0&&(n.fromBufferAttribute(U,G),E[I+B+0]=n.x,E[I+B+1]=n.y,E[I+B+2]=n.z,E[I+B+3]=0),m===!0&&(n.fromBufferAttribute(D,G),E[I+B+4]=n.x,E[I+B+5]=n.y,E[I+B+6]=n.z,E[I+B+7]=0),_===!0&&(n.fromBufferAttribute(W,G),E[I+B+8]=n.x,E[I+B+9]=n.y,E[I+B+10]=n.z,E[I+B+11]=W.itemSize===4?n.w:1)}}f={count:d,texture:x,size:new Ht(v,T)},i.set(a,f),a.addEventListener("dispose",L)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(s,"morphTexture",o.morphTexture,e);else{let u=0;for(let _=0;_<c.length;_++)u+=c[_];let m=a.morphTargetsRelative?1:1-u;l.getUniforms().setValue(s,"morphTargetBaseInfluence",m),l.getUniforms().setValue(s,"morphTargetInfluences",c)}l.getUniforms().setValue(s,"morphTargetsTexture",f.texture,e),l.getUniforms().setValue(s,"morphTargetsTextureSize",f.size)}return{update:r}}function Pb(s,t,e,i,n){let r=new WeakMap;function o(c){let h=n.render.frame,d=c.geometry,f=t.get(c,d);if(r.get(f)!==h&&(t.update(f),r.set(f,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(e.update(c.instanceMatrix,s.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,s.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){let u=c.skeleton;r.get(u)!==h&&(u.update(),r.set(u,h))}return f}function a(){r=new WeakMap}function l(c){let h=c.target;h.removeEventListener("dispose",l),i.releaseStatesOfObject(h),e.remove(h.instanceMatrix),h.instanceColor!==null&&e.remove(h.instanceColor)}return{update:o,dispose:a}}var Ib={[xl]:"LINEAR_TONE_MAPPING",[vl]:"REINHARD_TONE_MAPPING",[yl]:"CINEON_TONE_MAPPING",[Ls]:"ACES_FILMIC_TONE_MAPPING",[Ml]:"AGX_TONE_MAPPING",[bl]:"NEUTRAL_TONE_MAPPING",[Sl]:"CUSTOM_TONE_MAPPING"};function Lb(s,t,e,i,n,r){let o=new oi(t,e,{type:s,depthBuffer:n,stencilBuffer:r,samples:i?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),a=null,l=null,c=null,h=new Mi;h.setAttribute("position",new di([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new di([0,2,0,0,2,0],2));let d=new Jo({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new De(h,d),u=new Wr(-1,1,1,-1,0,1),m=null,_=null,p=!1,g,y=null,w=[],v=!1;this.setSize=function(T,E){o.setSize(T,E),a!==null&&a.setSize(T,E),l!==null&&l.setSize(T,E);for(let x=0;x<w.length;x++){let S=w[x];S.setSize&&S.setSize(T,E)}},this.setEffects=function(T){w=T,v=w.length>0&&w[0].isRenderPass===!0;let E=o.width,x=o.height;w.length>0&&a===null&&(a=new oi(E,x,{type:bi,depthBuffer:!1,stencilBuffer:!1}),l=new oi(E,x,{type:bi,depthBuffer:!1,stencilBuffer:!1}));let S=n===!0&&w.some(L=>L.needsDepthTexture===!0);S!==(o.depthTexture!==null)&&(S===!0&&c===null&&(c=new Ps(E,x),r===!0&&(c.format=Ns,c.type=Zr)),o.dispose(),o.depthTexture=S?c:null,o.resolveDepthBuffer=S,o.storeMultisampledDepthBuffer=S);for(let L=0;L<w.length;L++){let A=w[L];A.setSize&&A.setSize(E,x),S&&A.needsDepthTexture===!0&&A.setDepthTexture&&A.setDepthTexture(c)}},this.begin=function(T,E){if(p||T.toneMapping===as&&w.length===0)return!1;if(y=E,E!==null){let x=E.width,S=E.height;(o.width!==x||o.height!==S)&&this.setSize(x,S)}return v===!1&&T.setRenderTarget(o),g=T.toneMapping,T.toneMapping=as,!0},this.hasRenderPass=function(){return v},this.end=function(T,E){T.toneMapping=g,p=!0;let x=o,S=a;for(let L=0;L<w.length;L++){let A=w[L];A.enabled!==!1&&(A.render(T,S,x,E),A.needsSwap!==!1&&(x=S,S=S===a?l:a))}if(m!==T.outputColorSpace||_!==T.toneMapping){m=T.outputColorSpace,_=T.toneMapping,d.defines={},he.getTransfer(m)===xe&&(d.defines.SRGB_TRANSFER="");let L=Ib[_];L&&(d.defines[L]=""),d.needsUpdate=!0}d.uniforms.tDiffuse.value=x.texture,T.setRenderTarget(y),T.render(f,u),y=null,p=!1},this.isCompositing=function(){return p},this.dispose=function(){o.dispose(),a!==null&&a.dispose(),l!==null&&l.dispose(),h.dispose(),d.dispose()}}var y0=new zi,S0=new Ps(1,1),M0=new hl(1),b0=new sl,T0=new vh,w0=new cl,j_=[],t0=[],e0=new Float32Array(16),i0=new Float32Array(9),n0=new Float32Array(4);function oa(s,t,e){let i=s[0];if(i<=0||i>0)return s;let n=t*e,r=j_[n];if(r===void 0&&(r=new Float32Array(n),j_[n]=r),t!==0){i.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,s[o].toArray(r,a)}return r}function ai(s,t){if(s.length!==t.length)return!1;for(let e=0,i=s.length;e<i;e++)if(s[e]!==t[e])return!1;return!0}function li(s,t){for(let e=0,i=t.length;e<i;e++)s[e]=t[e]}function Cu(s,t){let e=t0[t];e===void 0&&(e=new Int32Array(t),t0[t]=e);for(let i=0;i!==t;++i)e[i]=s.allocateTextureUnit();return e}function Db(s,t){let e=this.cache;e[0]!==t&&(s.uniform1f(this.addr,t),e[0]=t)}function Nb(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(ai(e,t))return;s.uniform2fv(this.addr,t),li(e,t)}}function Ub(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(s.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(ai(e,t))return;s.uniform3fv(this.addr,t),li(e,t)}}function Fb(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(ai(e,t))return;s.uniform4fv(this.addr,t),li(e,t)}}function Ob(s,t){let e=this.cache,i=t.elements;if(i===void 0){if(ai(e,t))return;s.uniformMatrix2fv(this.addr,!1,t),li(e,t)}else{if(ai(e,i))return;n0.set(i),s.uniformMatrix2fv(this.addr,!1,n0),li(e,i)}}function Bb(s,t){let e=this.cache,i=t.elements;if(i===void 0){if(ai(e,t))return;s.uniformMatrix3fv(this.addr,!1,t),li(e,t)}else{if(ai(e,i))return;i0.set(i),s.uniformMatrix3fv(this.addr,!1,i0),li(e,i)}}function zb(s,t){let e=this.cache,i=t.elements;if(i===void 0){if(ai(e,t))return;s.uniformMatrix4fv(this.addr,!1,t),li(e,t)}else{if(ai(e,i))return;e0.set(i),s.uniformMatrix4fv(this.addr,!1,e0),li(e,i)}}function kb(s,t){let e=this.cache;e[0]!==t&&(s.uniform1i(this.addr,t),e[0]=t)}function Hb(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(ai(e,t))return;s.uniform2iv(this.addr,t),li(e,t)}}function Gb(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(ai(e,t))return;s.uniform3iv(this.addr,t),li(e,t)}}function Vb(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(ai(e,t))return;s.uniform4iv(this.addr,t),li(e,t)}}function Wb(s,t){let e=this.cache;e[0]!==t&&(s.uniform1ui(this.addr,t),e[0]=t)}function Xb(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(s.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(ai(e,t))return;s.uniform2uiv(this.addr,t),li(e,t)}}function Yb(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(s.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(ai(e,t))return;s.uniform3uiv(this.addr,t),li(e,t)}}function qb(s,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(s.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(ai(e,t))return;s.uniform4uiv(this.addr,t),li(e,t)}}function Ru(s){return s.version===0&&(s.compareFunction=Qd,s.needsUpdate=!0),s}function Zb(s,t,e){let i=this.cache,n=e.allocateTextureUnit();i[0]!==n&&(s.uniform1i(this.addr,n),i[0]=n);let r;this.type===s.SAMPLER_2D_SHADOW?r=Ru(S0):r=y0,e.setTexture2D(t||r,n)}function Jb(s,t,e){let i=this.cache,n=e.allocateTextureUnit();i[0]!==n&&(s.uniform1i(this.addr,n),i[0]=n),e.setTexture3D(t||T0,n)}function $b(s,t,e){let i=this.cache,n=e.allocateTextureUnit();i[0]!==n&&(s.uniform1i(this.addr,n),i[0]=n);let r;this.type===s.SAMPLER_CUBE_SHADOW?r=Ru(M0):r=w0,e.setTextureCube(t||r,n)}function Kb(s,t,e){let i=this.cache,n=e.allocateTextureUnit();i[0]!==n&&(s.uniform1i(this.addr,n),i[0]=n),e.setTexture2DArray(t||b0,n)}function Qb(s){switch(s){case 5126:return Db;case 35664:return Nb;case 35665:return Ub;case 35666:return Fb;case 35674:return Ob;case 35675:return Bb;case 35676:return zb;case 5124:case 35670:return kb;case 35667:case 35671:return Hb;case 35668:case 35672:return Gb;case 35669:case 35673:return Vb;case 5125:return Wb;case 36294:return Xb;case 36295:return Yb;case 36296:return qb;case 35678:case 36198:case 36298:case 36306:case 35682:return Zb;case 35679:case 36299:case 36307:return Jb;case 35680:case 36300:case 36308:case 36293:return $b;case 36289:case 36303:case 36311:case 36292:return Kb}}function jb(s,t){s.uniform1fv(this.addr,t)}function tT(s,t){let e=oa(t,this.size,2);s.uniform2fv(this.addr,e)}function eT(s,t){let e=oa(t,this.size,3);s.uniform3fv(this.addr,e)}function iT(s,t){let e=oa(t,this.size,4);s.uniform4fv(this.addr,e)}function nT(s,t){let e=oa(t,this.size,4);s.uniformMatrix2fv(this.addr,!1,e)}function sT(s,t){let e=oa(t,this.size,9);s.uniformMatrix3fv(this.addr,!1,e)}function rT(s,t){let e=oa(t,this.size,16);s.uniformMatrix4fv(this.addr,!1,e)}function oT(s,t){s.uniform1iv(this.addr,t)}function aT(s,t){s.uniform2iv(this.addr,t)}function lT(s,t){s.uniform3iv(this.addr,t)}function cT(s,t){s.uniform4iv(this.addr,t)}function hT(s,t){s.uniform1uiv(this.addr,t)}function uT(s,t){s.uniform2uiv(this.addr,t)}function fT(s,t){s.uniform3uiv(this.addr,t)}function dT(s,t){s.uniform4uiv(this.addr,t)}function pT(s,t,e){let i=this.cache,n=t.length,r=Cu(e,n);ai(i,r)||(s.uniform1iv(this.addr,r),li(i,r));let o;this.type===s.SAMPLER_2D_SHADOW?o=Ru(S0):o=y0;for(let a=0;a!==n;++a)e.setTexture2D(t[a]||o,r[a])}function mT(s,t,e){let i=this.cache,n=t.length,r=Cu(e,n);ai(i,r)||(s.uniform1iv(this.addr,r),li(i,r));for(let o=0;o!==n;++o)e.setTexture3D(t[o]||T0,r[o])}function gT(s,t,e){let i=this.cache,n=t.length,r=Cu(e,n);ai(i,r)||(s.uniform1iv(this.addr,r),li(i,r));let o;this.type===s.SAMPLER_CUBE_SHADOW?o=Ru(M0):o=w0;for(let a=0;a!==n;++a)e.setTextureCube(t[a]||o,r[a])}function _T(s,t,e){let i=this.cache,n=t.length,r=Cu(e,n);ai(i,r)||(s.uniform1iv(this.addr,r),li(i,r));for(let o=0;o!==n;++o)e.setTexture2DArray(t[o]||b0,r[o])}function xT(s){switch(s){case 5126:return jb;case 35664:return tT;case 35665:return eT;case 35666:return iT;case 35674:return nT;case 35675:return sT;case 35676:return rT;case 5124:case 35670:return oT;case 35667:case 35671:return aT;case 35668:case 35672:return lT;case 35669:case 35673:return cT;case 5125:return hT;case 36294:return uT;case 36295:return fT;case 36296:return dT;case 35678:case 36198:case 36298:case 36306:case 35682:return pT;case 35679:case 36299:case 36307:return mT;case 35680:case 36300:case 36308:case 36293:return gT;case 36289:case 36303:case 36311:case 36292:return _T}}var fp=class{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.setValue=Qb(e.type)}},dp=class{constructor(t,e,i){this.id=t,this.addr=i,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=xT(e.type)}},pp=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,i){let n=this.seq;for(let r=0,o=n.length;r!==o;++r){let a=n[r];a.setValue(t,e[a.id],i)}}},hp=/(\w+)(\])?(\[|\.)?/g;function s0(s,t){s.seq.push(t),s.map[t.id]=t}function vT(s,t,e){let i=s.name,n=i.length;for(hp.lastIndex=0;;){let r=hp.exec(i),o=hp.lastIndex,a=r[1],l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===n){s0(e,c===void 0?new fp(a,s,t):new dp(a,s,t));break}else{let d=e.map[a];d===void 0&&(d=new pp(a),s0(e,d)),e=d}}}var sa=class{constructor(t,e){this.seq=[],this.map={};let i=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let o=0;o<i;++o){let a=t.getActiveUniform(e,o),l=t.getUniformLocation(e,a.name);vT(a,l,this)}let n=[],r=[];for(let o of this.seq)o.type===t.SAMPLER_2D_SHADOW||o.type===t.SAMPLER_CUBE_SHADOW||o.type===t.SAMPLER_2D_ARRAY_SHADOW?n.push(o):r.push(o);n.length>0&&(this.seq=n.concat(r))}setValue(t,e,i,n){let r=this.map[e];r!==void 0&&r.setValue(t,i,n)}setOptional(t,e,i){let n=e[i];n!==void 0&&this.setValue(t,i,n)}static upload(t,e,i,n){for(let r=0,o=e.length;r!==o;++r){let a=e[r],l=i[a.id];l.needsUpdate!==!1&&a.setValue(t,l.value,n)}}static seqWithValue(t,e){let i=[];for(let n=0,r=t.length;n!==r;++n){let o=t[n];o.id in e&&i.push(o)}return i}};function r0(s,t,e){let i=s.createShader(t);return s.shaderSource(i,e),s.compileShader(i),i}var yT=37297,ST=0;function MT(s,t){let e=s.split(`
`),i=[],n=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=n;o<r;o++){let a=o+1;i.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return i.join(`
`)}var o0=new Kt;function bT(s){he._getMatrix(o0,he.workingColorSpace,s);let t=`mat3( ${o0.elements.map(e=>e.toFixed(4))} )`;switch(he.getTransfer(s)){case il:return[t,"LinearTransferOETF"];case xe:return[t,"sRGBTransferOETF"];default:return Yt("WebGLProgram: Unsupported color space: ",s),[t,"LinearTransferOETF"]}}function a0(s,t,e){let i=s.getShaderParameter(t,s.COMPILE_STATUS),r=(s.getShaderInfoLog(t)||"").trim();if(i&&r==="")return"";let o=/ERROR: 0:(\d+)/.exec(r);if(o){let a=parseInt(o[1]);return e.toUpperCase()+`

`+r+`

`+MT(s.getShaderSource(t),a)}else return r}function TT(s,t){let e=bT(t);return[`vec4 ${s}( vec4 value ) {`,`	return ${e[1]}( vec4( ${e[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var wT={[xl]:"Linear",[vl]:"Reinhard",[yl]:"Cineon",[Ls]:"ACESFilmic",[Ml]:"AgX",[bl]:"Neutral",[Sl]:"Custom"};function ET(s,t){let e=wT[t];return e===void 0?(Yt("WebGLProgram: Unsupported toneMapping:",t),"vec3 "+s+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+s+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var Eu=new tt;function AT(){he.getLuminanceCoefficients(Eu);let s=Eu.x.toFixed(4),t=Eu.y.toFixed(4),e=Eu.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${s}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function CT(s){return[s.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",s.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Ll).join(`
`)}function RT(s){let t=[];for(let e in s){let i=s[e];i!==!1&&t.push("#define "+e+" "+i)}return t.join(`
`)}function PT(s,t){let e={},i=s.getProgramParameter(t,s.ACTIVE_ATTRIBUTES);for(let n=0;n<i;n++){let r=s.getActiveAttrib(t,n),o=r.name,a=1;r.type===s.FLOAT_MAT2&&(a=2),r.type===s.FLOAT_MAT3&&(a=3),r.type===s.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:s.getAttribLocation(t,o),locationSize:a}}return e}function Ll(s){return s!==""}function l0(s,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return s.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function c0(s,t){return s.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var IT=/^[ \t]*#include +<([\w\d./]+)>/gm;function mp(s){return s.replace(IT,LT)}function LT(s,t){let e=oe[t];if(e===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+t+">");return mp(e)}var DT=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function h0(s){return s.replace(DT,NT)}function NT(s,t,e,i){let n="";for(let r=parseInt(t);r<parseInt(e);r++)n+=i.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return n}function u0(s){let t=`precision ${s.precision} float;
	precision ${s.precision} int;
	precision ${s.precision} sampler2D;
	precision ${s.precision} samplerCube;
	precision ${s.precision} sampler3D;
	precision ${s.precision} sampler2DArray;
	precision ${s.precision} sampler2DShadow;
	precision ${s.precision} samplerCubeShadow;
	precision ${s.precision} sampler2DArrayShadow;
	precision ${s.precision} isampler2D;
	precision ${s.precision} isampler3D;
	precision ${s.precision} isamplerCube;
	precision ${s.precision} isampler2DArray;
	precision ${s.precision} usampler2D;
	precision ${s.precision} usampler3D;
	precision ${s.precision} usamplerCube;
	precision ${s.precision} usampler2DArray;
	`;return s.precision==="highp"?t+=`
#define HIGH_PRECISION`:s.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:s.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}var UT={[Xr]:"SHADOWMAP_TYPE_PCF",[ta]:"SHADOWMAP_TYPE_VSM"};function FT(s){return UT[s.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var OT={[ia]:"ENVMAP_MODE_REFRACTION"};function BT(s){return s.envMap===!1?"ENVMAP_MODE_REFLECTION":OT[s.envMapMode]||"ENVMAP_MODE_REFLECTION"}var zT={[kd]:"ENVMAP_BLENDING_MULTIPLY",[A_]:"ENVMAP_BLENDING_MIX",[C_]:"ENVMAP_BLENDING_ADD"};function kT(s){return s.envMap===!1?"ENVMAP_BLENDING_NONE":zT[s.combine]||"ENVMAP_BLENDING_NONE"}function HT(s,t,e,i){let n=s.getContext(),r=e.defines,o=e.vertexShader,a=e.fragmentShader,l=FT(e),c=e.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=BT(e),d=kT(e),f=CT(e),u=RT(r),m=n.createProgram(),_,p,g=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(_=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,u].filter(Ll).join(`
`),_.length>0&&(_+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,u].filter(Ll).join(`
`),p.length>0&&(p+=`
`)):(_=[u0(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,u,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+e.diffuseRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexNormals?"#define HAS_NORMAL":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Ll).join(`
`),p=[u0(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,u,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+d:"",e.envMapPMREM?"#define ENVMAP_MAX_LOD "+e.envMapMaxLod+".0":"",e.envMapPMREM?"#define ENVMAP_SIZE "+e.envMapSize+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",e.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.retroreflection?"#define USE_RETROREFLECTION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor?"#define USE_COLOR":"",e.vertexAlphas||e.batchingColor?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",e.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==as?"#define TONE_MAPPING":"",e.toneMapping!==as?oe.tonemapping_pars_fragment:"",e.toneMapping!==as?ET("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",oe.colorspace_pars_fragment,TT("linearToOutputTexel",e.outputColorSpace),AT(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Ll).join(`
`)),o=mp(o),o=l0(o,e),o=c0(o,e),a=mp(a),a=l0(a,e),a=c0(a,e),o=h0(o),a=h0(a),e.isRawShaderMaterial!==!0&&(g=`#version 300 es
`,_=[f,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+_,p=["#define varying in",e.glslVersion===tp?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===tp?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);let y=g+_+o,w=g+p+a,v=r0(n,n.VERTEX_SHADER,y),T=r0(n,n.FRAGMENT_SHADER,w);n.attachShader(m,v),n.attachShader(m,T),e.index0AttributeName!==void 0?n.bindAttribLocation(m,0,e.index0AttributeName):e.hasPositionAttribute===!0&&n.bindAttribLocation(m,0,"position"),n.linkProgram(m);function E(A){if(s.debug.checkShaderErrors){let U=n.getProgramInfoLog(m)||"",D=n.getShaderInfoLog(v)||"",W=n.getShaderInfoLog(T)||"",I=U.trim(),G=D.trim(),B=W.trim(),N=!0,V=!0;if(n.getProgramParameter(m,n.LINK_STATUS)===!1)if(N=!1,typeof s.debug.onShaderError=="function")s.debug.onShaderError(n,m,v,T);else{let F=a0(n,v,"vertex"),C=a0(n,T,"fragment");Xt("WebGLProgram: Shader Error "+n.getError()+" - VALIDATE_STATUS "+n.getProgramParameter(m,n.VALIDATE_STATUS)+`

Material Name: `+A.name+`
Material Type: `+A.type+`

Program Info Log: `+I+`
`+F+`
`+C)}else I!==""?Yt("WebGLProgram: Program Info Log:",I):(G===""||B==="")&&(V=!1);V&&(A.diagnostics={runnable:N,programLog:I,vertexShader:{log:G,prefix:_},fragmentShader:{log:B,prefix:p}})}n.deleteShader(v),n.deleteShader(T),x=new sa(n,m),S=PT(n,m)}let x;this.getUniforms=function(){return x===void 0&&E(this),x};let S;this.getAttributes=function(){return S===void 0&&E(this),S};let L=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return L===!1&&(L=n.getProgramParameter(m,yT)),L},this.destroy=function(){i.releaseStatesOfProgram(this),n.deleteProgram(m),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=ST++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=v,this.fragmentShader=T,this}var GT=0,gp=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t,e,i){let n=this._getShaderCacheForMaterial(t);return n.has(e)===!1&&(n.add(e),e.usedTimes++),n.has(i)===!1&&(n.add(i),i.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let i of e)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(t),this}getVertexShaderStage(t){return this._getShaderStage(t.vertexShader)}getFragmentShaderStage(t){return this._getShaderStage(t.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,i=e.get(t);return i===void 0&&(i=new Set,e.set(t,i)),i}_getShaderStage(t){let e=this.shaderCache,i=e.get(t);return i===void 0&&(i=new _p(t),e.set(t,i)),i}},_p=class{constructor(t){this.id=GT++,this.code=t,this.usedTimes=0}};function VT(s){return s===hr||s===Rl||s===Pl}function WT(s,t,e,i,n,r){let o=new Wo,a=new gp,l=new Set,c=[],h=new Map,d=i.logarithmicDepthBuffer,f={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function u(x){return l.add(x),x===0?"uv":`uv${x}`}function m(x,S,L,A,U,D){let W=A.fog,I=U.geometry,G=x.isMeshStandardMaterial||x.isMeshLambertMaterial||x.isMeshPhongMaterial?A.environment:null,B=x.isMeshStandardMaterial||x.isMeshLambertMaterial&&!x.envMap||x.isMeshPhongMaterial&&!x.envMap,N=t.get(x.envMap||G,B),V=f[x.type],F=i.precision;x.precision!==null&&(F=i.getMaxPrecision(x.precision),F!==x.precision&&Yt("WebGLProgram.getParameters:",x.precision,"not supported, using",F,"instead."));let C=I.morphAttributes.position||I.morphAttributes.normal||I.morphAttributes.color,Z=C!==void 0?C.length:0,lt=0;I.morphAttributes.position!==void 0&&(lt=1),I.morphAttributes.normal!==void 0&&(lt=2),I.morphAttributes.color!==void 0&&(lt=3);let vt,k,at,gt;if(V){let st=cs[V];vt=st.vertexShader,k=st.fragmentShader}else{vt=x.vertexShader,k=x.fragmentShader;let st=a.getVertexShaderStage(x),Mt=a.getFragmentShaderStage(x);a.update(x,st,Mt),at=st.id,gt=Mt.id}let yt=s.getRenderTarget(),dt=s.state.buffers.depth.getReversed(),At=U.isInstancedMesh===!0,Gt=U.isBatchedMesh===!0,Et=!!x.map,Pt=!!x.matcap,Rt=!!N,bt=Rt&&N.isPMREMTexture===!0,Vt=!!x.aoMap,Jt=!!x.lightMap,it=!!x.bumpMap&&x.wireframe===!1,$t=!!x.normalMap,ge=!!x.displacementMap,se=!!x.emissiveMap,qt=!!x.metalnessMap,ne=!!x.roughnessMap,be=x.anisotropy>0,H=x.clearcoat>0,ae=x.diffuseRoughness>0,ee=x.dispersion>0,Nt=x.retroreflectivity>0,_t=x.iridescence>0,ie=x.sheen>0,Lt=x.transmission>0,zt=be&&!!x.anisotropyMap,P=H&&!!x.clearcoatMap,M=H&&!!x.clearcoatNormalMap,q=H&&!!x.clearcoatRoughnessMap,ut=ae&&!!x.diffuseRoughnessMap,rt=_t&&!!x.iridescenceMap,xt=_t&&!!x.iridescenceThicknessMap,St=ie&&!!x.sheenColorMap,J=ie&&!!x.sheenRoughnessMap,O=!!x.specularMap,j=!!x.specularColorMap,R=!!x.specularIntensityMap,X=Lt&&!!x.transmissionMap,Y=Lt&&!!x.thicknessMap,ht=!!x.gradientMap,ct=!!x.alphaMap,pt=x.alphaTest>0,ot=!!x.alphaHash,ft=!!x.extensions,Q=as;x.toneMapped&&(yt===null||yt.isXRRenderTarget===!0)&&(Q=s.toneMapping);let $=bt?N.isCompressedCubeTexture?N.image[0].mipmaps:N.mipmaps:null,mt={shaderID:V,shaderType:x.type,shaderName:x.name,vertexShader:vt,fragmentShader:k,defines:x.defines,customVertexShaderID:at,customFragmentShaderID:gt,isRawShaderMaterial:x.isRawShaderMaterial===!0,glslVersion:x.glslVersion,precision:F,batching:Gt,batchingColor:Gt&&U._colorsTexture!==null,instancing:At,instancingColor:At&&U.instanceColor!==null,instancingMorph:At&&U.morphTexture!==null,outputColorSpace:yt===null?s.outputColorSpace:yt.isXRRenderTarget===!0?yt.texture.colorSpace:he.workingColorSpace,alphaToCoverage:!!x.alphaToCoverage,map:Et,matcap:Pt,envMap:Rt,envMapMode:Rt&&N.mapping,envMapPMREM:bt,envMapMaxLod:bt?$.length-1:null,envMapSize:bt?$[0].width:null,aoMap:Vt,lightMap:Jt,bumpMap:it,normalMap:$t,displacementMap:ge,emissiveMap:se,normalMapObjectSpace:$t&&x.normalMapType===I_,normalMapTangentSpace:$t&&x.normalMapType===bu,packedNormalMap:$t&&x.normalMapType===bu&&VT(x.normalMap.format),metalnessMap:qt,roughnessMap:ne,anisotropy:be,anisotropyMap:zt,clearcoat:H,clearcoatMap:P,clearcoatNormalMap:M,clearcoatRoughnessMap:q,diffuseRoughness:ae,diffuseRoughnessMap:ut,dispersion:ee,retroreflection:Nt,iridescence:_t,iridescenceMap:rt,iridescenceThicknessMap:xt,sheen:ie,sheenColorMap:St,sheenRoughnessMap:J,specularMap:O,specularColorMap:j,specularIntensityMap:R,transmission:Lt,transmissionMap:X,thicknessMap:Y,gradientMap:ht,opaque:x.transparent===!1&&x.blending===ea&&x.alphaToCoverage===!1,alphaMap:ct,alphaTest:pt,alphaHash:ot,combine:x.combine,mapUv:Et&&u(x.map.channel),aoMapUv:Vt&&u(x.aoMap.channel),lightMapUv:Jt&&u(x.lightMap.channel),bumpMapUv:it&&u(x.bumpMap.channel),normalMapUv:$t&&u(x.normalMap.channel),displacementMapUv:ge&&u(x.displacementMap.channel),emissiveMapUv:se&&u(x.emissiveMap.channel),metalnessMapUv:qt&&u(x.metalnessMap.channel),roughnessMapUv:ne&&u(x.roughnessMap.channel),anisotropyMapUv:zt&&u(x.anisotropyMap.channel),clearcoatMapUv:P&&u(x.clearcoatMap.channel),clearcoatNormalMapUv:M&&u(x.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:q&&u(x.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:ut&&u(x.diffuseRoughnessMap.channel),iridescenceMapUv:rt&&u(x.iridescenceMap.channel),iridescenceThicknessMapUv:xt&&u(x.iridescenceThicknessMap.channel),sheenColorMapUv:St&&u(x.sheenColorMap.channel),sheenRoughnessMapUv:J&&u(x.sheenRoughnessMap.channel),specularMapUv:O&&u(x.specularMap.channel),specularColorMapUv:j&&u(x.specularColorMap.channel),specularIntensityMapUv:R&&u(x.specularIntensityMap.channel),transmissionMapUv:X&&u(x.transmissionMap.channel),thicknessMapUv:Y&&u(x.thicknessMap.channel),alphaMapUv:ct&&u(x.alphaMap.channel),vertexTangents:!!I.attributes.tangent&&($t||be),vertexNormals:!!I.attributes.normal,vertexColors:x.vertexColors,vertexAlphas:x.vertexColors===!0&&!!I.attributes.color&&I.attributes.color.itemSize===4,pointsUvs:U.isPoints===!0&&!!I.attributes.uv&&(Et||ct),fog:!!W,useFog:x.fog===!0,fogExp2:!!W&&W.isFogExp2,flatShading:x.wireframe===!1&&(x.flatShading===!0||I.attributes.normal===void 0&&$t===!1&&(x.isMeshLambertMaterial||x.isMeshPhongMaterial||x.isMeshStandardMaterial||x.isMeshPhysicalMaterial)),sizeAttenuation:x.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:dt,skinning:U.isSkinnedMesh===!0,hasPositionAttribute:I.attributes.position!==void 0,morphTargets:I.morphAttributes.position!==void 0,morphNormals:I.morphAttributes.normal!==void 0,morphColors:I.morphAttributes.color!==void 0,morphTargetsCount:Z,morphTextureStride:lt,numSunLights:S.sun.length,numDirLights:S.directional.length,numPointLights:S.point.length,numSpotLights:S.spot.length,numSpotLightMaps:S.spotLightMap.length,numRectAreaLights:S.rectArea.length,numHemiLights:S.hemi.length,numSunLightShadows:S.sunShadowMap.length,numDirLightShadows:S.directionalShadowMap.length,numPointLightShadows:S.pointShadowMap.length,numSpotLightShadows:S.spotShadowMap.length,numSpotLightShadowsWithMaps:S.numSpotLightShadowsWithMaps,numLightProbes:S.numLightProbes,numLightProbeGrids:D.filter(st=>st.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:x.dithering,shadowMapEnabled:s.shadowMap.enabled&&L.length>0,shadowMapType:s.shadowMap.type,toneMapping:Q,decodeVideoTexture:Et&&x.map.isVideoTexture===!0&&he.getTransfer(x.map.colorSpace)===xe,decodeVideoTextureEmissive:se&&x.emissiveMap.isVideoTexture===!0&&he.getTransfer(x.emissiveMap.colorSpace)===xe,premultipliedAlpha:x.premultipliedAlpha,doubleSided:x.side===os,flipSided:x.side===Ki,useDepthPacking:x.depthPacking>=0,depthPacking:x.depthPacking||0,index0AttributeName:x.index0AttributeName,extensionClipCullDistance:ft&&x.extensions.clipCullDistance===!0&&e.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(ft&&x.extensions.multiDraw===!0||Gt)&&e.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:e.has("KHR_parallel_shader_compile"),customProgramCacheKey:x.customProgramCacheKey()};return mt.vertexUv1s=l.has(1),mt.vertexUv2s=l.has(2),mt.vertexUv3s=l.has(3),l.clear(),mt}function _(x){let S=[];if(x.shaderID?S.push(x.shaderID):(S.push(x.customVertexShaderID),S.push(x.customFragmentShaderID)),x.defines!==void 0)for(let L in x.defines)S.push(L),S.push(x.defines[L]);return x.isRawShaderMaterial===!1&&(p(S,x),g(S,x),S.push(s.outputColorSpace)),S.push(x.customProgramCacheKey),S.join()}function p(x,S){x.push(S.precision),x.push(S.outputColorSpace),x.push(S.envMapMode),x.push(S.envMapPMREM),x.push(S.envMapMaxLod),x.push(S.envMapSize),x.push(S.mapUv),x.push(S.alphaMapUv),x.push(S.lightMapUv),x.push(S.aoMapUv),x.push(S.bumpMapUv),x.push(S.normalMapUv),x.push(S.displacementMapUv),x.push(S.emissiveMapUv),x.push(S.metalnessMapUv),x.push(S.roughnessMapUv),x.push(S.anisotropyMapUv),x.push(S.clearcoatMapUv),x.push(S.clearcoatNormalMapUv),x.push(S.clearcoatRoughnessMapUv),x.push(S.diffuseRoughnessMapUv),x.push(S.iridescenceMapUv),x.push(S.iridescenceThicknessMapUv),x.push(S.sheenColorMapUv),x.push(S.sheenRoughnessMapUv),x.push(S.specularMapUv),x.push(S.specularColorMapUv),x.push(S.specularIntensityMapUv),x.push(S.transmissionMapUv),x.push(S.thicknessMapUv),x.push(S.combine),x.push(S.fogExp2),x.push(S.sizeAttenuation),x.push(S.morphTargetsCount),x.push(S.numSunLights),x.push(S.numDirLights),x.push(S.numPointLights),x.push(S.numSpotLights),x.push(S.numSpotLightMaps),x.push(S.numHemiLights),x.push(S.numRectAreaLights),x.push(S.numSunLightShadows),x.push(S.numDirLightShadows),x.push(S.numPointLightShadows),x.push(S.numSpotLightShadows),x.push(S.numSpotLightShadowsWithMaps),x.push(S.numLightProbes),x.push(S.numLightProbeGrids),x.push(S.shadowMapType),x.push(S.toneMapping),x.push(S.numClippingPlanes),x.push(S.numClipIntersection),x.push(S.depthPacking)}function g(x,S){o.disableAll(),S.instancing&&o.enable(0),S.instancingColor&&o.enable(1),S.instancingMorph&&o.enable(2),S.matcap&&o.enable(3),S.envMap&&o.enable(4),S.normalMapObjectSpace&&o.enable(5),S.normalMapTangentSpace&&o.enable(6),S.clearcoat&&o.enable(7),S.iridescence&&o.enable(8),S.alphaTest&&o.enable(9),S.vertexColors&&o.enable(10),S.vertexAlphas&&o.enable(11),S.vertexUv1s&&o.enable(12),S.vertexUv2s&&o.enable(13),S.vertexUv3s&&o.enable(14),S.vertexTangents&&o.enable(15),S.anisotropy&&o.enable(16),S.alphaHash&&o.enable(17),S.batching&&o.enable(18),S.dispersion&&o.enable(19),S.retroreflection&&o.enable(24),S.diffuseRoughness&&o.enable(25),S.batchingColor&&o.enable(20),S.gradientMap&&o.enable(21),S.packedNormalMap&&o.enable(22),S.vertexNormals&&o.enable(23),x.push(o.mask),o.disableAll(),S.fog&&o.enable(0),S.useFog&&o.enable(1),S.flatShading&&o.enable(2),S.logarithmicDepthBuffer&&o.enable(3),S.reversedDepthBuffer&&o.enable(4),S.skinning&&o.enable(5),S.morphTargets&&o.enable(6),S.morphNormals&&o.enable(7),S.morphColors&&o.enable(8),S.premultipliedAlpha&&o.enable(9),S.shadowMapEnabled&&o.enable(10),S.doubleSided&&o.enable(11),S.flipSided&&o.enable(12),S.useDepthPacking&&o.enable(13),S.dithering&&o.enable(14),S.transmission&&o.enable(15),S.sheen&&o.enable(16),S.opaque&&o.enable(17),S.pointsUvs&&o.enable(18),S.decodeVideoTexture&&o.enable(19),S.decodeVideoTextureEmissive&&o.enable(20),S.alphaToCoverage&&o.enable(21),S.numLightProbeGrids>0&&o.enable(22),S.hasPositionAttribute&&o.enable(23),x.push(o.mask)}function y(x){let S=f[x.type],L;if(S){let A=cs[S];L=Us.clone(A.uniforms)}else L=x.uniforms;return L}function w(x,S){let L=h.get(S);return L!==void 0?++L.usedTimes:(L=new HT(s,S,x,n),c.push(L),h.set(S,L)),L}function v(x){if(--x.usedTimes===0){let S=c.indexOf(x);c[S]=c[c.length-1],c.pop(),h.delete(x.cacheKey),x.destroy()}}function T(x){a.remove(x)}function E(){a.dispose()}return{getParameters:m,getProgramCacheKey:_,getUniforms:y,acquireProgram:w,releaseProgram:v,releaseShaderCache:T,programs:c,dispose:E}}function XT(){let s=new WeakMap;function t(o){return s.has(o)}function e(o){let a=s.get(o);return a===void 0&&(a={},s.set(o,a)),a}function i(o){s.delete(o)}function n(o,a,l){s.get(o)[a]=l}function r(){s=new WeakMap}return{has:t,get:e,remove:i,update:n,dispose:r}}function YT(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.material.id!==t.material.id?s.material.id-t.material.id:s.materialVariant!==t.materialVariant?s.materialVariant-t.materialVariant:s.z!==t.z?s.z-t.z:s.id-t.id}function f0(s,t){return s.groupOrder!==t.groupOrder?s.groupOrder-t.groupOrder:s.renderOrder!==t.renderOrder?s.renderOrder-t.renderOrder:s.z!==t.z?t.z-s.z:s.id-t.id}function d0(){let s=[],t=0,e=[],i=[],n=[];function r(){t=0,e.length=0,i.length=0,n.length=0}function o(f){let u=0;return f.isInstancedMesh&&(u+=2),f.isSkinnedMesh&&(u+=1),u}function a(f,u,m,_,p,g){let y=s[t];return y===void 0?(y={id:f.id,object:f,geometry:u,material:m,materialVariant:o(f),groupOrder:_,renderOrder:f.renderOrder,z:p,group:g},s[t]=y):(y.id=f.id,y.object=f,y.geometry=u,y.material=m,y.materialVariant=o(f),y.groupOrder=_,y.renderOrder=f.renderOrder,y.z=p,y.group=g),t++,y}function l(f,u,m,_,p,g,y){y.reversedDepth===!0&&(p=-p);let w=a(f,u,m,_,p,g);m.transmission>0?i.push(w):m.transparent===!0?n.push(w):e.push(w)}function c(f,u,m,_,p,g){let y=a(f,u,m,_,p,g);m.transmission>0?i.unshift(y):m.transparent===!0?n.unshift(y):e.unshift(y)}function h(f,u){e.length>1&&e.sort(f||YT),i.length>1&&i.sort(u||f0),n.length>1&&n.sort(u||f0)}function d(){for(let f=t,u=s.length;f<u;f++){let m=s[f];if(m.id===null)break;m.id=null,m.object=null,m.geometry=null,m.material=null,m.group=null}}return{opaque:e,transmissive:i,transparent:n,init:r,push:l,unshift:c,finish:d,sort:h}}function qT(){let s=new WeakMap;function t(i,n){let r=s.get(i),o;return r===void 0?(o=new d0,s.set(i,[o])):n>=r.length?(o=new d0,r.push(o)):o=r[n],o}function e(){s=new WeakMap}return{get:t,dispose:e}}function ZT(){let s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={direction:new tt,color:new Zt};break;case"SpotLight":e={position:new tt,direction:new tt,color:new Zt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new tt,color:new Zt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new tt,skyColor:new Zt,groundColor:new Zt};break;case"RectAreaLight":e={color:new Zt,position:new tt,halfWidth:new tt,halfHeight:new tt};break}return s[t.id]=e,e}}}function JT(){let s={};return{get:function(t){if(s[t.id]!==void 0)return s[t.id];let e;switch(t.type){case"SunLight":case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ht};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ht};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ht,shadowCameraNear:1,shadowCameraFar:1e3};break}return s[t.id]=e,e}}}var $T=0;function KT(s,t){return(t.castShadow?2:0)-(s.castShadow?2:0)+(t.map?1:0)-(s.map?1:0)}function QT(s){let t=new ZT,e=JT(),i={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)i.probe.push(new tt);let n=new tt,r=new Ie,o=new Ie;function a(c){let h=0,d=0,f=0;for(let D=0;D<9;D++)i.probe[D].set(0,0,0);let u=0,m=0,_=0,p=0,g=0,y=0,w=0,v=0,T=0,E=0,x=0,S=0,L=0,A=0;c.sort(KT);for(let D=0,W=c.length;D<W;D++){let I=c[D],G=I.color,B=I.intensity,N=I.distance,V=null;if(I.shadow&&I.shadow.map&&(I.shadow.map.texture.format===hr?V=I.shadow.map.texture:V=I.shadow.map.depthTexture||I.shadow.map.texture),I.isAmbientLight)h+=G.r*B,d+=G.g*B,f+=G.b*B;else if(I.isLightProbe){for(let F=0;F<9;F++)i.probe[F].addScaledVector(I.sh.coefficients[F],B);A++}else if(I.isSunLight){let F=t.get(I);if(F.color.copy(I.color).multiplyScalar(I.intensity),I.castShadow){let C=I.shadow,Z=e.get(I);Z.shadowIntensity=C.intensity,Z.shadowBias=C.bias,Z.shadowNormalBias=C.normalBias,Z.shadowRadius=C.radius,Z.shadowMapSize.copy(C.mapSize).multiply(C.getFrameExtents()),i.sunShadow[m]=Z,i.sunShadowMap[m]=V;let lt=C.getViewportCount();for(let vt=0;vt<lt;vt++)i.sunShadowMatrix[_+vt]=C.getMatrix(vt),i.sunShadowCascade[_+vt]=C._cascadeData[vt];_+=lt,m++}i.sun[u]=F,u++}else if(I.isDirectionalLight){let F=t.get(I);if(F.color.copy(I.color).multiplyScalar(I.intensity),I.castShadow){let C=I.shadow,Z=e.get(I);Z.shadowIntensity=C.intensity,Z.shadowBias=C.bias,Z.shadowNormalBias=C.normalBias,Z.shadowRadius=C.radius,Z.shadowMapSize=C.mapSize,i.directionalShadow[p]=Z,i.directionalShadowMap[p]=V,i.directionalShadowMatrix[p]=I.shadow.matrix,T++}i.directional[p]=F,p++}else if(I.isSpotLight){let F=t.get(I);F.position.setFromMatrixPosition(I.matrixWorld),F.color.copy(G).multiplyScalar(B),F.distance=N,F.coneCos=Math.cos(I.angle),F.penumbraCos=Math.cos(I.angle*(1-I.penumbra)),F.decay=I.decay,i.spot[y]=F;let C=I.shadow;if(I.map&&(i.spotLightMap[S]=I.map,S++,C.updateMatrices(I),I.castShadow&&L++),i.spotLightMatrix[y]=C.matrix,I.castShadow){let Z=e.get(I);Z.shadowIntensity=C.intensity,Z.shadowBias=C.bias,Z.shadowNormalBias=C.normalBias,Z.shadowRadius=C.radius,Z.shadowMapSize=C.mapSize,i.spotShadow[y]=Z,i.spotShadowMap[y]=V,x++}y++}else if(I.isRectAreaLight){let F=t.get(I);F.color.copy(G).multiplyScalar(B),F.halfWidth.set(I.width*.5,0,0),F.halfHeight.set(0,I.height*.5,0),i.rectArea[w]=F,w++}else if(I.isPointLight){let F=t.get(I);if(F.color.copy(I.color).multiplyScalar(I.intensity),F.distance=I.distance,F.decay=I.decay,I.castShadow){let C=I.shadow,Z=e.get(I);Z.shadowIntensity=C.intensity,Z.shadowBias=C.bias,Z.shadowNormalBias=C.normalBias,Z.shadowRadius=C.radius,Z.shadowMapSize=C.mapSize,Z.shadowCameraNear=C.camera.near,Z.shadowCameraFar=C.camera.far,i.pointShadow[g]=Z,i.pointShadowMap[g]=V,i.pointShadowMatrix[g]=I.shadow.matrix,E++}i.point[g]=F,g++}else if(I.isHemisphereLight){let F=t.get(I);F.skyColor.copy(I.color).multiplyScalar(B),F.groundColor.copy(I.groundColor).multiplyScalar(B),i.hemi[v]=F,v++}}w>0&&(s.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=Ct.LTC_FLOAT_1,i.rectAreaLTC2=Ct.LTC_FLOAT_2):(i.rectAreaLTC1=Ct.LTC_HALF_1,i.rectAreaLTC2=Ct.LTC_HALF_2)),i.ambient[0]=h,i.ambient[1]=d,i.ambient[2]=f;let U=i.hash;(U.sunLength!==u||U.directionalLength!==p||U.pointLength!==g||U.spotLength!==y||U.rectAreaLength!==w||U.hemiLength!==v||U.numSunShadows!==m||U.numDirectionalShadows!==T||U.numPointShadows!==E||U.numSpotShadows!==x||U.numSpotMaps!==S||U.numLightProbes!==A)&&(i.sun.length=u,i.directional.length=p,i.spot.length=y,i.rectArea.length=w,i.point.length=g,i.hemi.length=v,i.sunShadow.length=m,i.sunShadowMap.length=m,i.sunShadowMatrix.length=_,i.sunShadowCascade.length=_,i.directionalShadow.length=T,i.directionalShadowMap.length=T,i.directionalShadowMatrix.length=T,i.pointShadow.length=E,i.pointShadowMap.length=E,i.pointShadowMatrix.length=E,i.spotShadow.length=x,i.spotShadowMap.length=x,i.spotLightMatrix.length=x+S-L,i.spotLightMap.length=S,i.numSpotLightShadowsWithMaps=L,i.numLightProbes=A,U.sunLength=u,U.directionalLength=p,U.pointLength=g,U.spotLength=y,U.rectAreaLength=w,U.hemiLength=v,U.numSunShadows=m,U.numDirectionalShadows=T,U.numPointShadows=E,U.numSpotShadows=x,U.numSpotMaps=S,U.numLightProbes=A,i.version=$T++)}function l(c,h){let d=0,f=0,u=0,m=0,_=0,p=0,g=h.matrixWorldInverse;for(let y=0,w=c.length;y<w;y++){let v=c[y];if(v.isSunLight){let T=i.sun[d];T.direction.setFromMatrixPosition(v.matrixWorld),T.direction.transformDirection(g),d++}else if(v.isDirectionalLight){let T=i.directional[f];T.direction.setFromMatrixPosition(v.matrixWorld),n.setFromMatrixPosition(v.target.matrixWorld),T.direction.sub(n),T.direction.transformDirection(g),f++}else if(v.isSpotLight){let T=i.spot[m];T.position.setFromMatrixPosition(v.matrixWorld),T.position.applyMatrix4(g),T.direction.setFromMatrixPosition(v.matrixWorld),n.setFromMatrixPosition(v.target.matrixWorld),T.direction.sub(n),T.direction.transformDirection(g),m++}else if(v.isRectAreaLight){let T=i.rectArea[_];T.position.setFromMatrixPosition(v.matrixWorld),T.position.applyMatrix4(g),o.identity(),r.copy(v.matrixWorld),r.premultiply(g),o.extractRotation(r),T.halfWidth.set(v.width*.5,0,0),T.halfHeight.set(0,v.height*.5,0),T.halfWidth.applyMatrix4(o),T.halfHeight.applyMatrix4(o),_++}else if(v.isPointLight){let T=i.point[u];T.position.setFromMatrixPosition(v.matrixWorld),T.position.applyMatrix4(g),u++}else if(v.isHemisphereLight){let T=i.hemi[p];T.direction.setFromMatrixPosition(v.matrixWorld),T.direction.transformDirection(g),p++}}}return{setup:a,setupView:l,state:i}}function p0(s){let t=new QT(s),e=[],i=[],n=[];function r(d){h.camera=d,e.length=0,i.length=0,n.length=0}function o(d){d.isLightProbeGrid?n.push(d):e.push(d)}function a(d){i.push(d)}function l(){t.setup(e),n.sort((d,f)=>d.priority-f.priority||d.id-f.id)}function c(d){t.setupView(e,d)}let h={lightsArray:e,shadowsArray:i,lightProbeGridArray:n,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:o,pushShadow:a}}function jT(s){let t=new WeakMap;function e(n,r=0){let o=t.get(n),a;return o===void 0?(a=new p0(s),t.set(n,[a])):r>=o.length?(a=new p0(s),o.push(a)):a=o[r],a}function i(){t=new WeakMap}return{get:e,dispose:i}}var tw=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,ew=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,iw=[new tt(1,0,0),new tt(-1,0,0),new tt(0,1,0),new tt(0,-1,0),new tt(0,0,1),new tt(0,0,-1)],nw=[new tt(0,-1,0),new tt(0,-1,0),new tt(0,0,1),new tt(0,0,-1),new tt(0,-1,0),new tt(0,-1,0)],m0=new Ie,Il=new tt,up=new tt;function sw(s,t,e){let i=new sr,n=new Ht,r=new Ht,o=new Oe,a=new $o,l=new bh,c={},h=e.maxTextureSize,d={[lr]:Ki,[Ki]:lr,[os]:os},f=new Je({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ht},radius:{value:4}},vertexShader:tw,fragmentShader:ew}),u=f.clone();u.defines.HORIZONTAL_PASS=1;let m=new Mi;m.setAttribute("position",new Bi(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let _=new De(m,f),p=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Xr;let g=this.type;this.render=function(E,x,S){if(p.enabled===!1||p.autoUpdate===!1&&p.needsUpdate===!1||E.length===0)return;this.type===l_&&(Yt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Xr);let L=s.getRenderTarget(),A=s.getActiveCubeFace(),U=s.getActiveMipmapLevel(),D=s.state;D.setBlending(Is),D.buffers.depth.getReversed()===!0?D.buffers.color.setClear(0,0,0,0):D.buffers.color.setClear(1,1,1,1),D.buffers.depth.setTest(!0),D.setScissorTest(!1);let W=g!==this.type;W&&x.traverse(function(I){I.material&&(Array.isArray(I.material)?I.material.forEach(G=>G.needsUpdate=!0):I.material.needsUpdate=!0)});for(let I=0,G=E.length;I<G;I++){let B=E[I],N=B.shadow;if(N===void 0){Yt("WebGLShadowMap:",B,"has no shadow.");continue}if(N.autoUpdate===!1&&N.needsUpdate===!1)continue;n.copy(N.mapSize);let V=N.getFrameExtents();n.multiply(V),r.copy(N.mapSize),(n.x>h||n.y>h)&&(n.x>h&&(r.x=Math.floor(h/V.x),n.x=r.x*V.x,N.mapSize.x=r.x),n.y>h&&(r.y=Math.floor(h/V.y),n.y=r.y*V.y,N.mapSize.y=r.y));let F=s.state.buffers.depth.getReversed();if(N.camera._reversedDepth=F,N.map===null||W===!0){if(N.map!==null&&(N.map.depthTexture!==null&&(N.map.depthTexture.dispose(),N.map.depthTexture=null),N.map.dispose()),this.type===ta){if(B.isPointLight){Yt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}N.map=new oi(n.x,n.y,{format:hr,type:bi,minFilter:Si,magFilter:Si,generateMipmaps:!1}),N.map.texture.name=B.name+".shadowMap",N.map.depthTexture=new Ps(n.x,n.y,Wn),N.map.depthTexture.name=B.name+".shadowMapDepth",N.map.depthTexture.format=Cs,N.map.depthTexture.compareFunction=null,N.map.depthTexture.minFilter=pi,N.map.depthTexture.magFilter=pi}else B.isPointLight?(N.map=new Dl(n.x),N.map.depthTexture=new hl(n.x,Vn)):(N.map=new oi(n.x,n.y),N.map.depthTexture=new Ps(n.x,n.y,Vn)),N.map.depthTexture.name=B.name+".shadowMap",N.map.depthTexture.format=Cs,this.type===Xr?(N.map.depthTexture.compareFunction=F?Kd:$d,N.map.depthTexture.minFilter=Si,N.map.depthTexture.magFilter=Si):(N.map.depthTexture.compareFunction=null,N.map.depthTexture.minFilter=pi,N.map.depthTexture.magFilter=pi);N.camera.updateProjectionMatrix()}N.map.isWebGLCubeRenderTarget!==!0&&(N.map.width!==n.x||N.map.height!==n.y)&&N.map.setSize(n.x,n.y);let C=N.map.isWebGLCubeRenderTarget?6:N.getViewportCount();B.isPointLight!==!0&&N.updateMatrices(B,S);let Z=N.camera.layers.mask&4294967294?N.camera.layers:S.layers;for(let lt=0;lt<C;lt++){let vt=N.getCamera(lt);if(B.isPointLight){let k=N.camera,at=N.matrix,gt=B.distance||k.far;gt!==k.far&&(k.far=gt,k.updateProjectionMatrix()),Il.setFromMatrixPosition(B.matrixWorld),k.position.copy(Il),up.copy(k.position),up.add(iw[lt]),k.up.copy(nw[lt]),k.lookAt(up),k.updateMatrixWorld(),at.makeTranslation(-Il.x,-Il.y,-Il.z),m0.multiplyMatrices(k.projectionMatrix,k.matrixWorldInverse),N._frustum.setFromProjectionMatrix(m0,k.coordinateSystem,k.reversedDepth)}if(N.map.isWebGLCubeRenderTarget)s.setRenderTarget(N.map,lt),s.clear();else{lt===0&&(s.setRenderTarget(N.map),s.clear());let k=N.getViewport(lt);o.set(r.x*k.x,r.y*k.y,r.x*k.z,r.y*k.w),D.viewport(o)}i=N.getFrustum(lt),v(x,S,vt,B,Z,this.type)}N.isPointLightShadow!==!0&&this.type===ta&&y(N,S),N.needsUpdate=!1}g=this.type,p.needsUpdate=!1,s.setRenderTarget(L,A,U)};function y(E,x){let S=t.update(_);f.defines.VSM_SAMPLES!==E.blurSamples&&(f.defines.VSM_SAMPLES=E.blurSamples,u.defines.VSM_SAMPLES=E.blurSamples,f.needsUpdate=!0,u.needsUpdate=!0),E.mapPass===null?E.mapPass=new oi(n.x,n.y,{format:hr,type:bi}):(E.mapPass.width!==E.map.width||E.mapPass.height!==E.map.height)&&E.mapPass.setSize(E.map.width,E.map.height),f.uniforms.shadow_pass.value=E.map.depthTexture,f.uniforms.resolution.value.set(E.map.width,E.map.height),f.uniforms.radius.value=E.radius,s.setRenderTarget(E.mapPass),s.clear(),s.renderBufferDirect(x,null,S,f,_,null),u.uniforms.shadow_pass.value=E.mapPass.texture,u.uniforms.resolution.value.set(E.map.width,E.map.height),u.uniforms.radius.value=E.radius,s.setRenderTarget(E.map),s.clear(),s.renderBufferDirect(x,null,S,u,_,null)}function w(E,x,S,L){let A=null,U=S.isPointLight===!0?E.customDistanceMaterial:E.customDepthMaterial;if(U!==void 0)A=U;else if(A=S.isPointLight===!0?l:a,s.localClippingEnabled&&x.clipShadows===!0&&Array.isArray(x.clippingPlanes)&&x.clippingPlanes.length!==0||x.displacementMap&&x.displacementScale!==0||x.alphaMap&&x.alphaTest>0||x.map&&x.alphaTest>0||x.alphaToCoverage===!0){let D=A.uuid,W=x.uuid,I=c[D];I===void 0&&(I={},c[D]=I);let G=I[W];G===void 0&&(G=A.clone(),I[W]=G,x.addEventListener("dispose",T)),A=G}if(A.visible=x.visible,A.wireframe=x.wireframe,L===ta?A.side=x.shadowSide!==null?x.shadowSide:x.side:A.side=x.shadowSide!==null?x.shadowSide:d[x.side],A.alphaMap=x.alphaMap,A.alphaTest=x.alphaToCoverage===!0?.5:x.alphaTest,A.map=x.map,A.clipShadows=x.clipShadows,A.clippingPlanes=x.clippingPlanes,A.clipIntersection=x.clipIntersection,A.displacementMap=x.displacementMap,A.displacementScale=x.displacementScale,A.displacementBias=x.displacementBias,A.wireframeLinewidth=x.wireframeLinewidth,A.linewidth=x.linewidth,S.isPointLight===!0&&A.isMeshDistanceMaterial===!0){let D=s.properties.get(A);D.light=S}return A}function v(E,x,S,L,A,U){if(E.visible===!1)return;if(E.layers.test(A)&&(E.isMesh||E.isLine||E.isPoints)&&(E.castShadow||E.receiveShadow&&U===ta)&&(!E.frustumCulled||E.intersectsFrustum(i))){E.modelViewMatrix.multiplyMatrices(S.matrixWorldInverse,E.matrixWorld);let I=t.update(E),G=E.material;if(Array.isArray(G)){let B=I.groups;for(let N=0,V=B.length;N<V;N++){let F=B[N],C=G[F.materialIndex];if(C&&C.visible){let Z=w(E,C,L,U);E.onBeforeShadow(s,E,x,S,I,Z,F),s.renderBufferDirect(S,null,I,Z,E,F),E.onAfterShadow(s,E,x,S,I,Z,F)}}}else if(G.visible){let B=w(E,G,L,U);E.onBeforeShadow(s,E,x,S,I,B,null),s.renderBufferDirect(S,null,I,B,E,null),E.onAfterShadow(s,E,x,S,I,B,null)}}let W=E.children;for(let I=0,G=W.length;I<G;I++)v(W[I],x,S,L,A,U)}function T(E){E.target.removeEventListener("dispose",T);for(let S in c){let L=c[S],A=E.target.uuid;A in L&&(L[A].dispose(),delete L[A])}}}function rw(s,t){function e(){let R=!1,X=new Oe,Y=null,ht=new Oe(0,0,0,0);return{setMask:function(ct){Y!==ct&&!R&&(s.colorMask(ct,ct,ct,ct),Y=ct)},setLocked:function(ct){R=ct},setClear:function(ct,pt,ot,ft,Q){Q===!0&&(ct*=ft,pt*=ft,ot*=ft),X.set(ct,pt,ot,ft),ht.equals(X)===!1&&(s.clearColor(ct,pt,ot,ft),ht.copy(X))},reset:function(){R=!1,Y=null,ht.set(-1,0,0,0)}}}function i(){let R=!1,X=!1,Y=null,ht=null,ct=null;return{setReversed:function(pt){if(X!==pt){let ot=t.get("EXT_clip_control");pt?ot.clipControlEXT(ot.LOWER_LEFT_EXT,ot.ZERO_TO_ONE_EXT):ot.clipControlEXT(ot.LOWER_LEFT_EXT,ot.NEGATIVE_ONE_TO_ONE_EXT),X=pt;let ft=ct;ct=null,this.setClear(ft)}},getReversed:function(){return X},setTest:function(pt){pt?dt(s.DEPTH_TEST):At(s.DEPTH_TEST)},setMask:function(pt){Y!==pt&&!R&&(s.depthMask(pt),Y=pt)},setFunc:function(pt){if(X&&(pt=H_[pt]),ht!==pt){switch(pt){case ah:s.depthFunc(s.NEVER);break;case lh:s.depthFunc(s.ALWAYS);break;case ch:s.depthFunc(s.LESS);break;case zo:s.depthFunc(s.LEQUAL);break;case hh:s.depthFunc(s.EQUAL);break;case uh:s.depthFunc(s.GEQUAL);break;case fh:s.depthFunc(s.GREATER);break;case dh:s.depthFunc(s.NOTEQUAL);break;default:s.depthFunc(s.LEQUAL)}ht=pt}},setLocked:function(pt){R=pt},setClear:function(pt){ct!==pt&&(ct=pt,X&&(pt=1-pt),s.clearDepth(pt))},reset:function(){R=!1,Y=null,ht=null,ct=null,X=!1}}}function n(){let R=!1,X=null,Y=null,ht=null,ct=null,pt=null,ot=null,ft=null,Q=null;return{setTest:function($){R||($?dt(s.STENCIL_TEST):At(s.STENCIL_TEST))},setMask:function($){X!==$&&!R&&(s.stencilMask($),X=$)},setFunc:function($,mt,st){(Y!==$||ht!==mt||ct!==st)&&(s.stencilFunc($,mt,st),Y=$,ht=mt,ct=st)},setOp:function($,mt,st){(pt!==$||ot!==mt||ft!==st)&&(s.stencilOp($,mt,st),pt=$,ot=mt,ft=st)},setLocked:function($){R=$},setClear:function($){Q!==$&&(s.clearStencil($),Q=$)},reset:function(){R=!1,X=null,Y=null,ht=null,ct=null,pt=null,ot=null,ft=null,Q=null}}}let r=new e,o=new i,a=new n,l={},c=new WeakMap,h={},d={},f={},u=new WeakMap,m=[],_=null,p=!1,g=null,y=null,w=null,v=null,T=null,E=null,x=null,S=new Zt(0,0,0),L=0,A=!1,U=null,D=null,W=null,I=null,G=null,B=s.getParameter(s.MAX_COMBINED_TEXTURE_IMAGE_UNITS),N=!1,V=0,F=s.getParameter(s.VERSION);F.indexOf("WebGL")!==-1?(V=parseFloat(/^WebGL (\d)/.exec(F)[1]),N=V>=1):F.indexOf("OpenGL ES")!==-1&&(V=parseFloat(/^OpenGL ES (\d)/.exec(F)[1]),N=V>=2);let C=null,Z={},lt=s.getParameter(s.SCISSOR_BOX),vt=s.getParameter(s.VIEWPORT),k=new Oe().fromArray(lt),at=new Oe().fromArray(vt);function gt(R,X,Y,ht){let ct=new Uint8Array(4),pt=s.createTexture();s.bindTexture(R,pt),s.texParameteri(R,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(R,s.TEXTURE_MAG_FILTER,s.NEAREST);for(let ot=0;ot<Y;ot++)R===s.TEXTURE_3D||R===s.TEXTURE_2D_ARRAY?s.texImage3D(X,0,s.RGBA,1,1,ht,0,s.RGBA,s.UNSIGNED_BYTE,ct):s.texImage2D(X+ot,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,ct);return pt}let yt={};yt[s.TEXTURE_2D]=gt(s.TEXTURE_2D,s.TEXTURE_2D,1),yt[s.TEXTURE_CUBE_MAP]=gt(s.TEXTURE_CUBE_MAP,s.TEXTURE_CUBE_MAP_POSITIVE_X,6),yt[s.TEXTURE_2D_ARRAY]=gt(s.TEXTURE_2D_ARRAY,s.TEXTURE_2D_ARRAY,1,1),yt[s.TEXTURE_3D]=gt(s.TEXTURE_3D,s.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),dt(s.DEPTH_TEST),o.setFunc(zo),it(!1),$t(Ud),dt(s.CULL_FACE),Vt(Is);function dt(R){h[R]!==!0&&(s.enable(R),h[R]=!0)}function At(R){h[R]!==!1&&(s.disable(R),h[R]=!1)}function Gt(R,X){return f[R]!==X?(s.bindFramebuffer(R,X),f[R]=X,R===s.DRAW_FRAMEBUFFER&&(f[s.FRAMEBUFFER]=X),R===s.FRAMEBUFFER&&(f[s.DRAW_FRAMEBUFFER]=X),!0):!1}function Et(R,X){let Y=m,ht=!1;if(R){Y=u.get(X),Y===void 0&&(Y=[],u.set(X,Y));let ct=R.textures;if(Y.length!==ct.length||Y[0]!==s.COLOR_ATTACHMENT0){for(let pt=0,ot=ct.length;pt<ot;pt++)Y[pt]=s.COLOR_ATTACHMENT0+pt;Y.length=ct.length,ht=!0}}else Y[0]!==s.BACK&&(Y[0]=s.BACK,ht=!0);ht&&s.drawBuffers(Y)}function Pt(R){return _!==R?(s.useProgram(R),_=R,!0):!1}let Rt={[Yr]:s.FUNC_ADD,[h_]:s.FUNC_SUBTRACT,[u_]:s.FUNC_REVERSE_SUBTRACT};Rt[f_]=s.MIN,Rt[d_]=s.MAX;let bt={[p_]:s.ZERO,[m_]:s.ONE,[g_]:s.SRC_COLOR,[Bd]:s.SRC_ALPHA,[M_]:s.SRC_ALPHA_SATURATE,[y_]:s.DST_COLOR,[x_]:s.DST_ALPHA,[__]:s.ONE_MINUS_SRC_COLOR,[zd]:s.ONE_MINUS_SRC_ALPHA,[S_]:s.ONE_MINUS_DST_COLOR,[v_]:s.ONE_MINUS_DST_ALPHA,[b_]:s.CONSTANT_COLOR,[T_]:s.ONE_MINUS_CONSTANT_COLOR,[w_]:s.CONSTANT_ALPHA,[E_]:s.ONE_MINUS_CONSTANT_ALPHA};function Vt(R,X,Y,ht,ct,pt,ot,ft,Q,$){if(R===Is){p===!0&&(At(s.BLEND),p=!1);return}if(p===!1&&(dt(s.BLEND),p=!0),R!==c_){if(R!==g||$!==A){if((y!==Yr||T!==Yr)&&(s.blendEquation(s.FUNC_ADD),y=Yr,T=Yr),$)switch(R){case ea:s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case cr:s.blendFunc(s.ONE,s.ONE);break;case Fd:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case Od:s.blendFuncSeparate(s.DST_COLOR,s.ONE_MINUS_SRC_ALPHA,s.ZERO,s.ONE);break;default:Xt("WebGLState: Invalid blending: ",R);break}else switch(R){case ea:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case cr:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE,s.ONE,s.ONE);break;case Fd:Xt("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Od:Xt("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Xt("WebGLState: Invalid blending: ",R);break}w=null,v=null,E=null,x=null,S.set(0,0,0),L=0,g=R,A=$}return}ct=ct||X,pt=pt||Y,ot=ot||ht,(X!==y||ct!==T)&&(s.blendEquationSeparate(Rt[X],Rt[ct]),y=X,T=ct),(Y!==w||ht!==v||pt!==E||ot!==x)&&(s.blendFuncSeparate(bt[Y],bt[ht],bt[pt],bt[ot]),w=Y,v=ht,E=pt,x=ot),(ft.equals(S)===!1||Q!==L)&&(s.blendColor(ft.r,ft.g,ft.b,Q),S.copy(ft),L=Q),g=R,A=!1}function Jt(R,X){R.side===os?At(s.CULL_FACE):dt(s.CULL_FACE);let Y=R.side===Ki;X&&(Y=!Y),it(Y),R.blending===ea&&R.transparent===!1?Vt(Is):Vt(R.blending,R.blendEquation,R.blendSrc,R.blendDst,R.blendEquationAlpha,R.blendSrcAlpha,R.blendDstAlpha,R.blendColor,R.blendAlpha,R.premultipliedAlpha),o.setFunc(R.depthFunc),o.setTest(R.depthTest),o.setMask(R.depthWrite),r.setMask(R.colorWrite);let ht=R.stencilWrite;a.setTest(ht),ht&&(a.setMask(R.stencilWriteMask),a.setFunc(R.stencilFunc,R.stencilRef,R.stencilFuncMask),a.setOp(R.stencilFail,R.stencilZFail,R.stencilZPass)),se(R.polygonOffset,R.polygonOffsetFactor,R.polygonOffsetUnits),R.alphaToCoverage===!0?dt(s.SAMPLE_ALPHA_TO_COVERAGE):At(s.SAMPLE_ALPHA_TO_COVERAGE)}function it(R){U!==R&&(R?s.frontFace(s.CW):s.frontFace(s.CCW),U=R)}function $t(R){R!==o_?(dt(s.CULL_FACE),R!==D&&(R===Ud?s.cullFace(s.BACK):R===a_?s.cullFace(s.FRONT):s.cullFace(s.FRONT_AND_BACK))):At(s.CULL_FACE),D=R}function ge(R){R!==W&&(N&&s.lineWidth(R),W=R)}function se(R,X,Y){R?(dt(s.POLYGON_OFFSET_FILL),(I!==X||G!==Y)&&(I=X,G=Y,o.getReversed()&&(X=-X,Y=-Y),s.polygonOffset(X,Y))):At(s.POLYGON_OFFSET_FILL)}function qt(R){R?dt(s.SCISSOR_TEST):At(s.SCISSOR_TEST)}function ne(R){R===void 0&&(R=s.TEXTURE0+B-1),C!==R&&(s.activeTexture(R),C=R)}function be(R,X,Y){Y===void 0&&(C===null?Y=s.TEXTURE0+B-1:Y=C);let ht=Z[Y];ht===void 0&&(ht={type:void 0,texture:void 0},Z[Y]=ht),(ht.type!==R||ht.texture!==X)&&(C!==Y&&(s.activeTexture(Y),C=Y),s.bindTexture(R,X||yt[R]),ht.type=R,ht.texture=X)}function H(){let R=Z[C];R!==void 0&&R.type!==void 0&&(s.bindTexture(R.type,null),R.type=void 0,R.texture=void 0)}function ae(){try{s.compressedTexImage2D(...arguments)}catch(R){Xt("WebGLState:",R)}}function ee(){try{s.compressedTexImage3D(...arguments)}catch(R){Xt("WebGLState:",R)}}function Nt(){try{s.texSubImage2D(...arguments)}catch(R){Xt("WebGLState:",R)}}function _t(){try{s.texSubImage3D(...arguments)}catch(R){Xt("WebGLState:",R)}}function ie(){try{s.compressedTexSubImage2D(...arguments)}catch(R){Xt("WebGLState:",R)}}function Lt(){try{s.compressedTexSubImage3D(...arguments)}catch(R){Xt("WebGLState:",R)}}function zt(){try{s.texStorage2D(...arguments)}catch(R){Xt("WebGLState:",R)}}function P(){try{s.texStorage3D(...arguments)}catch(R){Xt("WebGLState:",R)}}function M(){try{s.texImage2D(...arguments)}catch(R){Xt("WebGLState:",R)}}function q(){try{s.texImage3D(...arguments)}catch(R){Xt("WebGLState:",R)}}function ut(R){return d[R]!==void 0?d[R]:s.getParameter(R)}function rt(R,X){d[R]!==X&&(s.pixelStorei(R,X),d[R]=X)}function xt(R){k.equals(R)===!1&&(s.scissor(R.x,R.y,R.z,R.w),k.copy(R))}function St(R){at.equals(R)===!1&&(s.viewport(R.x,R.y,R.z,R.w),at.copy(R))}function J(R,X){let Y=c.get(X);Y===void 0&&(Y=new WeakMap,c.set(X,Y));let ht=Y.get(R);ht===void 0&&(ht=s.getUniformBlockIndex(X,R.name),s.uniformBlockBinding(X,ht,ht),Y.set(R,ht))}function O(R,X,Y){let ct=c.get(X).get(R);l[ct]!==Y&&(s.bindBufferBase(s.UNIFORM_BUFFER,ct,Y),l[ct]=Y)}function j(){s.disable(s.BLEND),s.disable(s.CULL_FACE),s.disable(s.DEPTH_TEST),s.disable(s.POLYGON_OFFSET_FILL),s.disable(s.SCISSOR_TEST),s.disable(s.STENCIL_TEST),s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),s.blendEquation(s.FUNC_ADD),s.blendFunc(s.ONE,s.ZERO),s.blendFuncSeparate(s.ONE,s.ZERO,s.ONE,s.ZERO),s.blendColor(0,0,0,0),s.colorMask(!0,!0,!0,!0),s.clearColor(0,0,0,0),s.depthMask(!0),s.depthFunc(s.LESS),o.setReversed(!1),s.clearDepth(1),s.stencilMask(4294967295),s.stencilFunc(s.ALWAYS,0,4294967295),s.stencilOp(s.KEEP,s.KEEP,s.KEEP),s.clearStencil(0),s.cullFace(s.BACK),s.frontFace(s.CCW),s.polygonOffset(0,0),s.activeTexture(s.TEXTURE0),s.bindFramebuffer(s.FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.useProgram(null),s.lineWidth(1),s.scissor(0,0,s.canvas.width,s.canvas.height),s.viewport(0,0,s.canvas.width,s.canvas.height),s.pixelStorei(s.PACK_ALIGNMENT,4),s.pixelStorei(s.UNPACK_ALIGNMENT,4),s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,!1),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,s.BROWSER_DEFAULT_WEBGL),s.pixelStorei(s.PACK_ROW_LENGTH,0),s.pixelStorei(s.PACK_SKIP_PIXELS,0),s.pixelStorei(s.PACK_SKIP_ROWS,0),s.pixelStorei(s.UNPACK_ROW_LENGTH,0),s.pixelStorei(s.UNPACK_IMAGE_HEIGHT,0),s.pixelStorei(s.UNPACK_SKIP_PIXELS,0),s.pixelStorei(s.UNPACK_SKIP_ROWS,0),s.pixelStorei(s.UNPACK_SKIP_IMAGES,0),h={},d={},C=null,Z={},f={},l={},u=new WeakMap,m=[],_=null,p=!1,g=null,y=null,w=null,v=null,T=null,E=null,x=null,S=new Zt(0,0,0),L=0,A=!1,U=null,D=null,W=null,I=null,G=null,k.set(0,0,s.canvas.width,s.canvas.height),at.set(0,0,s.canvas.width,s.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:dt,disable:At,bindFramebuffer:Gt,drawBuffers:Et,useProgram:Pt,setBlending:Vt,setMaterial:Jt,setFlipSided:it,setCullFace:$t,setLineWidth:ge,setPolygonOffset:se,setScissorTest:qt,activeTexture:ne,bindTexture:be,unbindTexture:H,compressedTexImage2D:ae,compressedTexImage3D:ee,texImage2D:M,texImage3D:q,pixelStorei:rt,getParameter:ut,updateUBOMapping:J,uniformBlockBinding:O,texStorage2D:zt,texStorage3D:P,texSubImage2D:Nt,texSubImage3D:_t,compressedTexSubImage2D:ie,compressedTexSubImage3D:Lt,scissor:xt,viewport:St,reset:j}}function ow(s,t,e,i,n,r,o){let a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Ht,h=new WeakMap,d=new Set,f,u=new WeakMap,m=new Set,_=new FinalizationRegistry(P=>m.delete(P)),p=!1;try{p=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(P,M){return p?new OffscreenCanvas(P,M):Ho("canvas")}function y(P,M,q){let ut=1,rt=zt(P);if((rt.width>q||rt.height>q)&&(ut=q/Math.max(rt.width,rt.height)),ut<1)if(typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&P instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&P instanceof ImageBitmap||typeof VideoFrame<"u"&&P instanceof VideoFrame){let xt=Math.floor(ut*rt.width),St=Math.floor(ut*rt.height);f===void 0&&(f=g(xt,St));let J=M?g(xt,St):f;return J.width=xt,J.height=St,J.getContext("2d").drawImage(P,0,0,xt,St),Yt("WebGLRenderer: Texture has been resized from ("+rt.width+"x"+rt.height+") to ("+xt+"x"+St+")."),J}else return"data"in P&&Yt("WebGLRenderer: Image in DataTexture is too big ("+rt.width+"x"+rt.height+")."),P;return P}function w(P){return P.generateMipmaps}function v(P){s.generateMipmap(P)}function T(P){return P.isWebGLCubeRenderTarget?s.TEXTURE_CUBE_MAP:P.isWebGL3DRenderTarget?s.TEXTURE_3D:P.isWebGLArrayRenderTarget||P.isCompressedArrayTexture?s.TEXTURE_2D_ARRAY:s.TEXTURE_2D}function E(P,M,q,ut,rt,xt=!1){if(P!==null){if(s[P]!==void 0)return s[P];Yt("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+P+"'")}let St;ut&&(St=t.get("EXT_texture_norm16"),St||Yt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let J=M;if(M===s.RED&&(q===s.FLOAT&&(J=s.R32F),q===s.HALF_FLOAT&&(J=s.R16F),q===s.UNSIGNED_BYTE&&(J=s.R8),q===s.UNSIGNED_SHORT&&St&&(J=St.R16_EXT),q===s.SHORT&&St&&(J=St.R16_SNORM_EXT)),M===s.RED_INTEGER&&(q===s.UNSIGNED_BYTE&&(J=s.R8UI),q===s.UNSIGNED_SHORT&&(J=s.R16UI),q===s.UNSIGNED_INT&&(J=s.R32UI),q===s.BYTE&&(J=s.R8I),q===s.SHORT&&(J=s.R16I),q===s.INT&&(J=s.R32I)),M===s.RG&&(q===s.FLOAT&&(J=s.RG32F),q===s.HALF_FLOAT&&(J=s.RG16F),q===s.UNSIGNED_BYTE&&(J=s.RG8),q===s.UNSIGNED_SHORT&&St&&(J=St.RG16_EXT),q===s.SHORT&&St&&(J=St.RG16_SNORM_EXT)),M===s.RG_INTEGER&&(q===s.UNSIGNED_BYTE&&(J=s.RG8UI),q===s.UNSIGNED_SHORT&&(J=s.RG16UI),q===s.UNSIGNED_INT&&(J=s.RG32UI),q===s.BYTE&&(J=s.RG8I),q===s.SHORT&&(J=s.RG16I),q===s.INT&&(J=s.RG32I)),M===s.RGB_INTEGER&&(q===s.UNSIGNED_BYTE&&(J=s.RGB8UI),q===s.UNSIGNED_SHORT&&(J=s.RGB16UI),q===s.UNSIGNED_INT&&(J=s.RGB32UI),q===s.BYTE&&(J=s.RGB8I),q===s.SHORT&&(J=s.RGB16I),q===s.INT&&(J=s.RGB32I)),M===s.RGBA_INTEGER&&(q===s.UNSIGNED_BYTE&&(J=s.RGBA8UI),q===s.UNSIGNED_SHORT&&(J=s.RGBA16UI),q===s.UNSIGNED_INT&&(J=s.RGBA32UI),q===s.BYTE&&(J=s.RGBA8I),q===s.SHORT&&(J=s.RGBA16I),q===s.INT&&(J=s.RGBA32I)),M===s.RGB&&(q===s.UNSIGNED_SHORT&&St&&(J=St.RGB16_EXT),q===s.SHORT&&St&&(J=St.RGB16_SNORM_EXT),q===s.UNSIGNED_INT_5_9_9_9_REV&&(J=s.RGB9_E5),q===s.UNSIGNED_INT_10F_11F_11F_REV&&(J=s.R11F_G11F_B10F)),M===s.RGBA){let O=xt?il:he.getTransfer(rt);q===s.FLOAT&&(J=s.RGBA32F),q===s.HALF_FLOAT&&(J=s.RGBA16F),q===s.UNSIGNED_BYTE&&(J=O===xe?s.SRGB8_ALPHA8:s.RGBA8),q===s.UNSIGNED_SHORT&&St&&(J=St.RGBA16_EXT),q===s.SHORT&&St&&(J=St.RGBA16_SNORM_EXT),q===s.UNSIGNED_SHORT_4_4_4_4&&(J=s.RGBA4),q===s.UNSIGNED_SHORT_5_5_5_1&&(J=s.RGB5_A1)}return(J===s.R16F||J===s.R32F||J===s.RG16F||J===s.RG32F||J===s.RGBA16F||J===s.RGBA32F)&&t.get("EXT_color_buffer_float"),J}function x(P,M){let q;return P?M===null||M===Vn||M===Zr?q=s.DEPTH24_STENCIL8:M===Wn?q=s.DEPTH32F_STENCIL8:M===na&&(q=s.DEPTH24_STENCIL8,Yt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):M===null||M===Vn||M===Zr?q=s.DEPTH_COMPONENT24:M===Wn?q=s.DEPTH_COMPONENT32F:M===na&&(q=s.DEPTH_COMPONENT16),q}function S(P,M){return w(P)===!0||P.isFramebufferTexture&&P.minFilter!==pi&&P.minFilter!==Si?Math.log2(Math.max(M.width,M.height))+1:P.mipmaps.length>0?P.mipmaps.length:P.isCompressedTexture&&Array.isArray(P.image)?M.mipmaps.length:1}function L(P){let M=new WeakRef(P);i.get(P).__ref=M,m.add(M),_.register(P,M,M)}function A(P){let M=i.get(P).__ref;M!==void 0&&(m.delete(M),_.unregister(M))}function U(P){W(P.target)}function D(P){I(P.target)}function W(P){P.removeEventListener("dispose",U),A(P),B(P),P.isVideoTexture&&h.delete(P),P.isHTMLTexture&&d.delete(P)}function I(P){P.removeEventListener("dispose",D),A(P),V(P)}function G(){for(let P of m){let M=P.deref();M!==void 0&&(M.isRenderTarget===!0?I(M):W(M))}m.clear(),d.clear()}function B(P){let M=i.get(P);if(M.__webglInit===void 0)return;let q=P.source,ut=u.get(q);if(ut){let rt=ut[M.__cacheKey];rt.usedTimes--,rt.usedTimes===0&&N(P),Object.keys(ut).length===0&&u.delete(q)}i.remove(P)}function N(P){let M=i.get(P);s.deleteTexture(M.__webglTexture);let q=P.source,ut=u.get(q);delete ut[M.__cacheKey],o.memory.textures--}function V(P){let M=i.get(P);M.__depthDisposeCallback&&M.__depthDisposeCallback();let q=P.depthTexture;if(q&&q.renderTarget===P&&W(q),P.isWebGLCubeRenderTarget)for(let rt=0;rt<6;rt++){if(Array.isArray(M.__webglFramebuffer[rt]))for(let xt=0;xt<M.__webglFramebuffer[rt].length;xt++)s.deleteFramebuffer(M.__webglFramebuffer[rt][xt]);else s.deleteFramebuffer(M.__webglFramebuffer[rt]);M.__webglDepthbuffer&&s.deleteRenderbuffer(M.__webglDepthbuffer[rt])}else{if(Array.isArray(M.__webglFramebuffer))for(let rt=0;rt<M.__webglFramebuffer.length;rt++)s.deleteFramebuffer(M.__webglFramebuffer[rt]);else s.deleteFramebuffer(M.__webglFramebuffer);if(M.__webglDepthbuffer&&s.deleteRenderbuffer(M.__webglDepthbuffer),M.__webglMultisampledFramebuffer&&s.deleteFramebuffer(M.__webglMultisampledFramebuffer),M.__webglColorRenderbuffer)for(let rt=0;rt<M.__webglColorRenderbuffer.length;rt++)M.__webglColorRenderbuffer[rt]&&s.deleteRenderbuffer(M.__webglColorRenderbuffer[rt]);M.__webglDepthRenderbuffer&&s.deleteRenderbuffer(M.__webglDepthRenderbuffer)}let ut=P.textures;for(let rt=0,xt=ut.length;rt<xt;rt++){let St=i.get(ut[rt]);St.__webglTexture&&(s.deleteTexture(St.__webglTexture),o.memory.textures--),i.remove(ut[rt])}i.remove(P)}let F=0;function C(){F=0}function Z(){return F}function lt(P){F=P}function vt(){let P=F;return P>=n.maxTextures&&Yt("WebGLTextures: Trying to use "+(P+1)+" texture units while this GPU supports only "+n.maxTextures),F+=1,P}function k(P){let M=[];return M.push(P.wrapS),M.push(P.wrapT),M.push(P.wrapR||0),M.push(P.magFilter),M.push(P.minFilter),M.push(P.anisotropy),M.push(P.internalFormat),M.push(P.format),M.push(P.type),M.push(P.generateMipmaps),M.push(P.mipmapsAutoUpdate),M.push(P.premultiplyAlpha),M.push(P.flipY),M.push(P.unpackAlignment),M.push(P.colorSpace),M.join()}function at(P,M){let q=i.get(P);if(P.isVideoTexture&&ie(P),P.isRenderTargetTexture===!1&&P.isExternalTexture!==!0&&P.version>0&&q.__version!==P.version){let ut=P.image;if(ut===null)Yt("WebGLRenderer: Texture marked for update but no image data found.");else if(ut.complete===!1)Yt("WebGLRenderer: Texture marked for update but image is incomplete");else{Jt(q,P,M);return}}else P.isExternalTexture&&(q.__webglTexture=P.sourceTexture?P.sourceTexture:null);e.bindTexture(s.TEXTURE_2D,q.__webglTexture,s.TEXTURE0+M)}function gt(P,M){let q=i.get(P);if(P.isRenderTargetTexture===!1&&P.version>0&&q.__version!==P.version){Jt(q,P,M);return}else P.isExternalTexture&&(q.__webglTexture=P.sourceTexture?P.sourceTexture:null);e.bindTexture(s.TEXTURE_2D_ARRAY,q.__webglTexture,s.TEXTURE0+M)}function yt(P,M){let q=i.get(P);if(P.isRenderTargetTexture===!1&&P.version>0&&q.__version!==P.version){Jt(q,P,M);return}e.bindTexture(s.TEXTURE_3D,q.__webglTexture,s.TEXTURE0+M)}function dt(P,M){let q=i.get(P);if(P.version>0&&q.__version!==P.version){it(q,P,M);return}e.bindTexture(s.TEXTURE_CUBE_MAP,q.__webglTexture,s.TEXTURE0+M)}let At={[zr]:s.REPEAT,[ts]:s.CLAMP_TO_EDGE,[ph]:s.MIRRORED_REPEAT},Gt={[pi]:s.NEAREST,[R_]:s.NEAREST_MIPMAP_NEAREST,[Tl]:s.NEAREST_MIPMAP_LINEAR,[Si]:s.LINEAR,[kh]:s.LINEAR_MIPMAP_NEAREST,[Ds]:s.LINEAR_MIPMAP_LINEAR},Et={[D_]:s.NEVER,[Qd]:s.ALWAYS,[N_]:s.LESS,[$d]:s.LEQUAL,[U_]:s.EQUAL,[Kd]:s.GEQUAL,[F_]:s.GREATER,[O_]:s.NOTEQUAL};function Pt(P,M){if(M.type===Wn&&t.has("OES_texture_float_linear")===!1&&(M.magFilter===Si||M.magFilter===kh||M.magFilter===Tl||M.magFilter===Ds||M.minFilter===Si||M.minFilter===kh||M.minFilter===Tl||M.minFilter===Ds)&&Yt("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),s.texParameteri(P,s.TEXTURE_WRAP_S,At[M.wrapS]),s.texParameteri(P,s.TEXTURE_WRAP_T,At[M.wrapT]),(P===s.TEXTURE_3D||P===s.TEXTURE_2D_ARRAY)&&s.texParameteri(P,s.TEXTURE_WRAP_R,At[M.wrapR]),s.texParameteri(P,s.TEXTURE_MAG_FILTER,Gt[M.magFilter]),s.texParameteri(P,s.TEXTURE_MIN_FILTER,Gt[M.minFilter]),M.compareFunction&&(s.texParameteri(P,s.TEXTURE_COMPARE_MODE,s.COMPARE_REF_TO_TEXTURE),s.texParameteri(P,s.TEXTURE_COMPARE_FUNC,Et[M.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(M.magFilter===pi||M.minFilter!==Tl&&M.minFilter!==Ds||M.type===Wn&&t.has("OES_texture_float_linear")===!1)return;if(M.anisotropy>1||i.get(M).__currentAnisotropy){let q=t.get("EXT_texture_filter_anisotropic");s.texParameterf(P,q.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(M.anisotropy,n.getMaxAnisotropy())),i.get(M).__currentAnisotropy=M.anisotropy}}}function Rt(P,M){let q=!1;P.__webglInit===void 0&&(P.__webglInit=!0,M.addEventListener("dispose",U),L(M));let ut=M.source,rt=u.get(ut);rt===void 0&&(rt={},u.set(ut,rt));let xt=k(M);if(xt!==P.__cacheKey){rt[xt]===void 0&&(rt[xt]={texture:s.createTexture(),usedTimes:0},o.memory.textures++,q=!0),rt[xt].usedTimes++;let St=rt[P.__cacheKey];St!==void 0&&(rt[P.__cacheKey].usedTimes--,St.usedTimes===0&&N(M)),P.__cacheKey=xt,P.__webglTexture=rt[xt].texture}return q}function bt(P,M,q){return Math.floor(Math.floor(P/q)/M)}function Vt(P,M,q,ut){let xt=P.updateRanges;if(xt.length===0)e.texSubImage2D(s.TEXTURE_2D,0,0,0,M.width,M.height,q,ut,M.data);else{xt.sort((R,X)=>R.start-X.start);let St=0;for(let R=1;R<xt.length;R++){let X=xt[St],Y=xt[R],ht=X.start+X.count,ct=bt(Y.start,M.width,4),pt=bt(X.start,M.width,4);Y.start<=ht+1&&ct===pt&&bt(Y.start+Y.count-1,M.width,4)===ct?X.count=Math.max(X.count,Y.start+Y.count-X.start):(++St,xt[St]=Y)}xt.length=St+1;let J=e.getParameter(s.UNPACK_ROW_LENGTH),O=e.getParameter(s.UNPACK_SKIP_PIXELS),j=e.getParameter(s.UNPACK_SKIP_ROWS);e.pixelStorei(s.UNPACK_ROW_LENGTH,M.width);for(let R=0,X=xt.length;R<X;R++){let Y=xt[R],ht=Math.floor(Y.start/4),ct=Math.ceil(Y.count/4),pt=ht%M.width,ot=Math.floor(ht/M.width),ft=ct,Q=1;e.pixelStorei(s.UNPACK_SKIP_PIXELS,pt),e.pixelStorei(s.UNPACK_SKIP_ROWS,ot),e.texSubImage2D(s.TEXTURE_2D,0,pt,ot,ft,Q,q,ut,M.data)}P.clearUpdateRanges(),e.pixelStorei(s.UNPACK_ROW_LENGTH,J),e.pixelStorei(s.UNPACK_SKIP_PIXELS,O),e.pixelStorei(s.UNPACK_SKIP_ROWS,j)}}function Jt(P,M,q){let ut=s.TEXTURE_2D;(M.isDataArrayTexture||M.isCompressedArrayTexture)&&(ut=s.TEXTURE_2D_ARRAY),M.isData3DTexture&&(ut=s.TEXTURE_3D);let rt=Rt(P,M),xt=M.source;e.bindTexture(ut,P.__webglTexture,s.TEXTURE0+q);let St=i.get(xt);if(xt.version!==St.__version||rt===!0){if(e.activeTexture(s.TEXTURE0+q),(typeof ImageBitmap<"u"&&M.image instanceof ImageBitmap)===!1){let Q=he.getPrimaries(he.workingColorSpace),$=M.colorSpace===vn?null:he.getPrimaries(M.colorSpace),mt=M.colorSpace===vn||Q===$?s.NONE:s.BROWSER_DEFAULT_WEBGL;e.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,M.flipY),e.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),e.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,mt)}e.pixelStorei(s.UNPACK_ALIGNMENT,M.unpackAlignment);let O=y(M.image,!1,n.maxTextureSize);O=Lt(M,O);let j=r.convert(M.format,M.colorSpace),R=r.convert(M.type),X=E(M.internalFormat,j,R,M.normalized,M.colorSpace,M.isVideoTexture);Pt(ut,M);let Y,ht=M.mipmaps,ct=M.isVideoTexture!==!0,pt=St.__version===void 0||rt===!0,ot=xt.dataReady,ft=S(M,O);if(M.isDepthTexture)X=x(M.format===Ns,M.type),pt&&(ct?e.texStorage2D(s.TEXTURE_2D,1,X,O.width,O.height):e.texImage2D(s.TEXTURE_2D,0,X,O.width,O.height,0,j,R,null));else if(M.isDataTexture)if(ht.length>0){ct&&pt&&e.texStorage2D(s.TEXTURE_2D,ft,X,ht[0].width,ht[0].height);for(let Q=0,$=ht.length;Q<$;Q++)Y=ht[Q],ct?ot&&e.texSubImage2D(s.TEXTURE_2D,Q,0,0,Y.width,Y.height,j,R,Y.data):e.texImage2D(s.TEXTURE_2D,Q,X,Y.width,Y.height,0,j,R,Y.data);M.generateMipmaps=!1}else ct?(pt&&e.texStorage2D(s.TEXTURE_2D,ft,X,O.width,O.height),ot&&Vt(M,O,j,R)):e.texImage2D(s.TEXTURE_2D,0,X,O.width,O.height,0,j,R,O.data);else if(M.isCompressedTexture)if(M.isCompressedArrayTexture){ct&&pt&&e.texStorage3D(s.TEXTURE_2D_ARRAY,ft,X,ht[0].width,ht[0].height,O.depth);for(let Q=0,$=ht.length;Q<$;Q++)if(Y=ht[Q],M.format!==Xn)if(j!==null)if(ct){if(ot)if(M.layerUpdates.size>0){let mt=sp(Y.width,Y.height,M.format,M.type);for(let st of M.layerUpdates){let Mt=Y.data.subarray(st*mt/Y.data.BYTES_PER_ELEMENT,(st+1)*mt/Y.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,Q,0,0,st,Y.width,Y.height,1,j,Mt)}}else e.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,Q,0,0,0,Y.width,Y.height,O.depth,j,Y.data)}else e.compressedTexImage3D(s.TEXTURE_2D_ARRAY,Q,X,Y.width,Y.height,O.depth,0,Y.data,0,0);else Yt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else ct?ot&&e.texSubImage3D(s.TEXTURE_2D_ARRAY,Q,0,0,0,Y.width,Y.height,O.depth,j,R,Y.data):e.texImage3D(s.TEXTURE_2D_ARRAY,Q,X,Y.width,Y.height,O.depth,0,j,R,Y.data);M.layerUpdates.size>0&&M.clearLayerUpdates()}else{ct&&pt&&e.texStorage2D(s.TEXTURE_2D,ft,X,ht[0].width,ht[0].height);for(let Q=0,$=ht.length;Q<$;Q++)Y=ht[Q],M.format!==Xn?j!==null?ct?ot&&e.compressedTexSubImage2D(s.TEXTURE_2D,Q,0,0,Y.width,Y.height,j,Y.data):e.compressedTexImage2D(s.TEXTURE_2D,Q,X,Y.width,Y.height,0,Y.data):Yt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):ct?ot&&e.texSubImage2D(s.TEXTURE_2D,Q,0,0,Y.width,Y.height,j,R,Y.data):e.texImage2D(s.TEXTURE_2D,Q,X,Y.width,Y.height,0,j,R,Y.data)}else if(M.isDataArrayTexture)if(ct){if(pt&&e.texStorage3D(s.TEXTURE_2D_ARRAY,ft,X,O.width,O.height,O.depth),ot)if(M.layerUpdates.size>0){let Q=sp(O.width,O.height,M.format,M.type);for(let $ of M.layerUpdates){let mt=O.data.subarray($*Q/O.data.BYTES_PER_ELEMENT,($+1)*Q/O.data.BYTES_PER_ELEMENT);e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,$,O.width,O.height,1,j,R,mt)}M.clearLayerUpdates()}else e.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,0,O.width,O.height,O.depth,j,R,O.data)}else e.texImage3D(s.TEXTURE_2D_ARRAY,0,X,O.width,O.height,O.depth,0,j,R,O.data);else if(M.isData3DTexture)ct?(pt&&e.texStorage3D(s.TEXTURE_3D,ft,X,O.width,O.height,O.depth),ot&&e.texSubImage3D(s.TEXTURE_3D,0,0,0,0,O.width,O.height,O.depth,j,R,O.data)):e.texImage3D(s.TEXTURE_3D,0,X,O.width,O.height,O.depth,0,j,R,O.data);else if(M.isFramebufferTexture){if(pt)if(ct)e.texStorage2D(s.TEXTURE_2D,ft,X,O.width,O.height);else{let Q=O.width,$=O.height;for(let mt=0;mt<ft;mt++)e.texImage2D(s.TEXTURE_2D,mt,X,Q,$,0,j,R,null),Q>>=1,$>>=1}}else if(M.isHTMLTexture){if("texElementImage2D"in s){let Q=s.canvas;if(Q.hasAttribute("layoutsubtree")||Q.setAttribute("layoutsubtree","true"),O.parentNode!==Q){Q.appendChild(O),d.add(M),Q.onpaint=$=>{let mt=$.changedElements;for(let st of d)mt.includes(st.image)&&(st.needsUpdate=!0)},Q.requestPaint();return}if(s.texElementImage2D.length===3)s.texElementImage2D(s.TEXTURE_2D,s.RGBA8,O);else{let mt=s.RGBA,st=s.RGBA,Mt=s.UNSIGNED_BYTE;s.texElementImage2D(s.TEXTURE_2D,0,mt,st,Mt,O)}s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE)}}else if(ht.length>0){if(ct&&pt){let Q=zt(ht[0]);e.texStorage2D(s.TEXTURE_2D,ft,X,Q.width,Q.height)}for(let Q=0,$=ht.length;Q<$;Q++)Y=ht[Q],ct?ot&&e.texSubImage2D(s.TEXTURE_2D,Q,0,0,j,R,Y):e.texImage2D(s.TEXTURE_2D,Q,X,j,R,Y);M.generateMipmaps=!1}else if(ct){if(pt){let Q=zt(O);e.texStorage2D(s.TEXTURE_2D,ft,X,Q.width,Q.height)}ot&&e.texSubImage2D(s.TEXTURE_2D,0,0,0,j,R,O)}else e.texImage2D(s.TEXTURE_2D,0,X,j,R,O);w(M)&&M.mipmapsAutoUpdate===!0&&v(ut),St.__version=xt.version,M.onUpdate&&M.onUpdate(M)}P.__version=M.version}function it(P,M,q){if(M.image.length!==6)return;let ut=Rt(P,M),rt=M.source;e.bindTexture(s.TEXTURE_CUBE_MAP,P.__webglTexture,s.TEXTURE0+q);let xt=i.get(rt);if(rt.version!==xt.__version||ut===!0){e.activeTexture(s.TEXTURE0+q);let St=he.getPrimaries(he.workingColorSpace),J=M.colorSpace===vn?null:he.getPrimaries(M.colorSpace),O=M.colorSpace===vn||St===J?s.NONE:s.BROWSER_DEFAULT_WEBGL;e.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,M.flipY),e.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),e.pixelStorei(s.UNPACK_ALIGNMENT,M.unpackAlignment),e.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,O);let j=M.isCompressedTexture||M.image[0].isCompressedTexture,R=M.image[0]&&M.image[0].isDataTexture,X=[];for(let st=0;st<6;st++)!j&&!R?X[st]=y(M.image[st],!0,n.maxCubemapSize):X[st]=R?M.image[st].image:M.image[st],X[st]=Lt(M,X[st]);let Y=X[0],ht=r.convert(M.format,M.colorSpace),ct=r.convert(M.type),pt=E(M.internalFormat,ht,ct,M.normalized,M.colorSpace),ot=M.isVideoTexture!==!0,ft=xt.__version===void 0||ut===!0,Q=rt.dataReady,$=S(M,Y);Pt(s.TEXTURE_CUBE_MAP,M);let mt;if(M.isDepthTexture){if(pt=x(M.format===Ns,M.type),ft)if(ot)e.texStorage2D(s.TEXTURE_CUBE_MAP,1,pt,Y.width,Y.height);else for(let st=0;st<6;st++)e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,0,pt,Y.width,Y.height,0,ht,ct,null)}else if(j){ot&&ft&&e.texStorage2D(s.TEXTURE_CUBE_MAP,$,pt,Y.width,Y.height);for(let st=0;st<6;st++){mt=X[st].mipmaps;for(let Mt=0;Mt<mt.length;Mt++){let Qt=mt[Mt];M.format!==Xn?ht!==null?ot?Q&&e.compressedTexSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,Mt,0,0,Qt.width,Qt.height,ht,Qt.data):e.compressedTexImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,Mt,pt,Qt.width,Qt.height,0,Qt.data):Yt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):ot?Q&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,Mt,0,0,Qt.width,Qt.height,ht,ct,Qt.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,Mt,pt,Qt.width,Qt.height,0,ht,ct,Qt.data)}}}else{if(mt=M.mipmaps,ot&&ft){mt.length>0&&$++;let st=zt(X[0]);e.texStorage2D(s.TEXTURE_CUBE_MAP,$,pt,st.width,st.height)}for(let st=0;st<6;st++)if(R){ot?Q&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,0,0,0,X[st].width,X[st].height,ht,ct,X[st].data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,0,pt,X[st].width,X[st].height,0,ht,ct,X[st].data);for(let Mt=0;Mt<mt.length;Mt++){let Wt=mt[Mt].image[st].image;ot?Q&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,Mt+1,0,0,Wt.width,Wt.height,ht,ct,Wt.data):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,Mt+1,pt,Wt.width,Wt.height,0,ht,ct,Wt.data)}}else{ot?Q&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,0,0,0,ht,ct,X[st]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,0,pt,ht,ct,X[st]);for(let Mt=0;Mt<mt.length;Mt++){let Qt=mt[Mt];ot?Q&&e.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,Mt+1,0,0,ht,ct,Qt.image[st]):e.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+st,Mt+1,pt,ht,ct,Qt.image[st])}}}w(M)&&M.mipmapsAutoUpdate===!0&&v(s.TEXTURE_CUBE_MAP),xt.__version=rt.version,M.onUpdate&&M.onUpdate(M)}P.__version=M.version}function $t(P,M,q,ut,rt,xt){let St=r.convert(q.format,q.colorSpace),J=r.convert(q.type),O=E(q.internalFormat,St,J,q.normalized,q.colorSpace),j=i.get(M),R=i.get(q);if(R.__renderTarget=M,!j.__hasExternalTextures){let X=Math.max(1,M.width>>xt),Y=Math.max(1,M.height>>xt);rt===s.TEXTURE_3D||rt===s.TEXTURE_2D_ARRAY?e.texImage3D(rt,xt,O,X,Y,M.depth,0,St,J,null):e.texImage2D(rt,xt,O,X,Y,0,St,J,null)}e.bindFramebuffer(s.FRAMEBUFFER,P),_t(M)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,ut,rt,R.__webglTexture,0,Nt(M)):(rt===s.TEXTURE_2D||rt>=s.TEXTURE_CUBE_MAP_POSITIVE_X&&rt<=s.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&s.framebufferTexture2D(s.FRAMEBUFFER,ut,rt,R.__webglTexture,xt),e.bindFramebuffer(s.FRAMEBUFFER,null)}function ge(P,M,q){if(s.bindRenderbuffer(s.RENDERBUFFER,P),M.depthBuffer){let ut=M.depthTexture,rt=ut&&ut.isDepthTexture?ut.type:null,xt=x(M.stencilBuffer,rt),St=M.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;_t(M)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Nt(M),xt,M.width,M.height):q?s.renderbufferStorageMultisample(s.RENDERBUFFER,Nt(M),xt,M.width,M.height):s.renderbufferStorage(s.RENDERBUFFER,xt,M.width,M.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,St,s.RENDERBUFFER,P)}else{let ut=M.textures;for(let rt=0;rt<ut.length;rt++){let xt=ut[rt],St=r.convert(xt.format,xt.colorSpace),J=r.convert(xt.type),O=E(xt.internalFormat,St,J,xt.normalized,xt.colorSpace);_t(M)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Nt(M),O,M.width,M.height):q?s.renderbufferStorageMultisample(s.RENDERBUFFER,Nt(M),O,M.width,M.height):s.renderbufferStorage(s.RENDERBUFFER,O,M.width,M.height)}}s.bindRenderbuffer(s.RENDERBUFFER,null)}function se(P,M,q){let ut=M.isWebGLCubeRenderTarget===!0;if(e.bindFramebuffer(s.FRAMEBUFFER,P),!(M.depthTexture&&M.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let rt=i.get(M.depthTexture);rt.__renderTarget=M;let xt=ut?M.depthTexture.image[0]:M.depthTexture.image;(!rt.__webglTexture||xt.width!==M.width||xt.height!==M.height)&&(xt.width=M.width,xt.height=M.height,M.depthTexture.needsUpdate=!0),ut?dt(M.depthTexture,0):at(M.depthTexture,0);let St=rt.__webglTexture,J=Nt(M),O=ut?s.TEXTURE_CUBE_MAP_POSITIVE_X+q:s.TEXTURE_2D,j=M.depthTexture.format===Ns?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;if(M.depthTexture.format===Cs)_t(M)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,j,O,St,0,J):s.framebufferTexture2D(s.FRAMEBUFFER,j,O,St,0);else if(M.depthTexture.format===Ns)_t(M)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,j,O,St,0,J):s.framebufferTexture2D(s.FRAMEBUFFER,j,O,St,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function qt(P){let M=i.get(P),q=P.isWebGLCubeRenderTarget===!0;if(M.__boundDepthTexture!==P.depthTexture){let ut=P.depthTexture;if(M.__depthDisposeCallback&&M.__depthDisposeCallback(),ut){let rt=()=>{delete M.__boundDepthTexture,delete M.__depthDisposeCallback,ut.removeEventListener("dispose",rt)};ut.addEventListener("dispose",rt),M.__depthDisposeCallback=rt}M.__boundDepthTexture=ut}if(P.depthTexture&&!M.__autoAllocateDepthBuffer)if(q)for(let ut=0;ut<6;ut++)se(M.__webglFramebuffer[ut],P,ut);else P.texture.mipmaps.length>0?se(M.__webglFramebuffer[0],P,0):se(M.__webglFramebuffer,P,0);else if(q){M.__webglDepthbuffer=[];for(let ut=0;ut<6;ut++)if(e.bindFramebuffer(s.FRAMEBUFFER,M.__webglFramebuffer[ut]),M.__webglDepthbuffer[ut]===void 0)M.__webglDepthbuffer[ut]=s.createRenderbuffer(),ge(M.__webglDepthbuffer[ut],P,!1);else{let rt=P.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,xt=M.__webglDepthbuffer[ut];s.bindRenderbuffer(s.RENDERBUFFER,xt),s.framebufferRenderbuffer(s.FRAMEBUFFER,rt,s.RENDERBUFFER,xt)}}else if(P.texture.mipmaps.length>0?e.bindFramebuffer(s.FRAMEBUFFER,M.__webglFramebuffer[0]):e.bindFramebuffer(s.FRAMEBUFFER,M.__webglFramebuffer),M.__webglDepthbuffer===void 0)M.__webglDepthbuffer=s.createRenderbuffer(),ge(M.__webglDepthbuffer,P,!1);else{let rt=P.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,xt=M.__webglDepthbuffer;s.bindRenderbuffer(s.RENDERBUFFER,xt),s.framebufferRenderbuffer(s.FRAMEBUFFER,rt,s.RENDERBUFFER,xt)}e.bindFramebuffer(s.FRAMEBUFFER,null)}function ne(P,M,q){let ut=i.get(P);M!==void 0&&$t(ut.__webglFramebuffer,P,P.texture,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,0),q!==void 0&&qt(P)}function be(P){let M=P.texture,q=i.get(P),ut=i.get(M);P.addEventListener("dispose",D),L(P);let rt=P.textures,xt=P.isWebGLCubeRenderTarget===!0,St=rt.length>1;if(St||(ut.__webglTexture===void 0&&(ut.__webglTexture=s.createTexture()),ut.__version=M.version,o.memory.textures++),xt){q.__webglFramebuffer=[];for(let J=0;J<6;J++)if(M.mipmaps.length>0){q.__webglFramebuffer[J]=[];for(let O=0;O<M.mipmaps.length;O++)q.__webglFramebuffer[J][O]=s.createFramebuffer()}else q.__webglFramebuffer[J]=s.createFramebuffer()}else{if(M.mipmaps.length>0){q.__webglFramebuffer=[];for(let J=0;J<M.mipmaps.length;J++)q.__webglFramebuffer[J]=s.createFramebuffer()}else q.__webglFramebuffer=s.createFramebuffer();if(St)for(let J=0,O=rt.length;J<O;J++){let j=i.get(rt[J]);j.__webglTexture===void 0&&(j.__webglTexture=s.createTexture(),o.memory.textures++)}if(P.samples>0&&_t(P)===!1){q.__webglMultisampledFramebuffer=s.createFramebuffer(),q.__webglColorRenderbuffer=[],e.bindFramebuffer(s.FRAMEBUFFER,q.__webglMultisampledFramebuffer);for(let J=0;J<rt.length;J++){let O=rt[J];q.__webglColorRenderbuffer[J]=s.createRenderbuffer(),s.bindRenderbuffer(s.RENDERBUFFER,q.__webglColorRenderbuffer[J]);let j=r.convert(O.format,O.colorSpace),R=r.convert(O.type),X=E(O.internalFormat,j,R,O.normalized,O.colorSpace,P.isXRRenderTarget===!0),Y=Nt(P);s.renderbufferStorageMultisample(s.RENDERBUFFER,Y,X,P.width,P.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+J,s.RENDERBUFFER,q.__webglColorRenderbuffer[J])}s.bindRenderbuffer(s.RENDERBUFFER,null),P.depthBuffer&&(q.__webglDepthRenderbuffer=s.createRenderbuffer(),ge(q.__webglDepthRenderbuffer,P,!0)),e.bindFramebuffer(s.FRAMEBUFFER,null)}}if(xt){e.bindTexture(s.TEXTURE_CUBE_MAP,ut.__webglTexture),Pt(s.TEXTURE_CUBE_MAP,M);for(let J=0;J<6;J++)if(M.mipmaps.length>0)for(let O=0;O<M.mipmaps.length;O++)$t(q.__webglFramebuffer[J][O],P,M,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+J,O);else $t(q.__webglFramebuffer[J],P,M,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+J,0);w(M)?v(s.TEXTURE_CUBE_MAP):M.mipmaps.length>0&&s.texParameteri(s.TEXTURE_CUBE_MAP,s.TEXTURE_MAX_LEVEL,M.mipmaps.length-1),e.unbindTexture()}else if(St){for(let J=0,O=rt.length;J<O;J++){let j=rt[J],R=i.get(j),X=s.TEXTURE_2D;(P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(X=P.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(X,R.__webglTexture),Pt(X,j),$t(q.__webglFramebuffer,P,j,s.COLOR_ATTACHMENT0+J,X,0),w(j)&&v(X)}e.unbindTexture()}else{let J=s.TEXTURE_2D;if((P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(J=P.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),e.bindTexture(J,ut.__webglTexture),Pt(J,M),M.mipmaps.length>0)for(let O=0;O<M.mipmaps.length;O++)$t(q.__webglFramebuffer[O],P,M,s.COLOR_ATTACHMENT0,J,O);else $t(q.__webglFramebuffer,P,M,s.COLOR_ATTACHMENT0,J,0);w(M)?v(J):M.mipmaps.length>0&&s.texParameteri(J,s.TEXTURE_MAX_LEVEL,M.mipmaps.length-1),e.unbindTexture()}P.depthBuffer&&qt(P)}function H(P){let M=P.textures;for(let q=0,ut=M.length;q<ut;q++){let rt=M[q];if(w(rt)&&rt.mipmapsAutoUpdate===!0){let xt=T(P),St=i.get(rt).__webglTexture;e.bindTexture(xt,St),v(xt),e.unbindTexture()}}}let ae=[];function ee(P){if(P.samples>0){if(_t(P)===!1){let M=P.textures,q=P.width,ut=P.height,rt=s.COLOR_BUFFER_BIT,xt=P.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,St=i.get(P),J=M.length>1;if(J)for(let j=0;j<M.length;j++)e.bindFramebuffer(s.FRAMEBUFFER,St.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+j,s.RENDERBUFFER,null),e.bindFramebuffer(s.FRAMEBUFFER,St.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+j,s.TEXTURE_2D,null,0);e.bindFramebuffer(s.READ_FRAMEBUFFER,St.__webglMultisampledFramebuffer),P.texture.mipmaps.length>0?e.bindFramebuffer(s.DRAW_FRAMEBUFFER,St.__webglFramebuffer[0]):e.bindFramebuffer(s.DRAW_FRAMEBUFFER,St.__webglFramebuffer);for(let j=0;j<M.length;j++){if(P.resolveDepthBuffer&&(P.depthBuffer&&(rt|=s.DEPTH_BUFFER_BIT),P.stencilBuffer&&P.resolveStencilBuffer&&(rt|=s.STENCIL_BUFFER_BIT)),J){s.framebufferRenderbuffer(s.READ_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,St.__webglColorRenderbuffer[j]);let R=i.get(M[j]).__webglTexture;s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,R,0)}s.blitFramebuffer(0,0,q,ut,0,0,q,ut,rt,s.NEAREST),l===!0&&(ae.length=0,ae.push(s.COLOR_ATTACHMENT0+j),P.depthBuffer&&P.storeMultisampledDepthBuffer===!1&&ae.push(xt),s.invalidateFramebuffer(s.READ_FRAMEBUFFER,ae))}if(e.bindFramebuffer(s.READ_FRAMEBUFFER,null),e.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),J)for(let j=0;j<M.length;j++){e.bindFramebuffer(s.FRAMEBUFFER,St.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+j,s.RENDERBUFFER,St.__webglColorRenderbuffer[j]);let R=i.get(M[j]).__webglTexture;e.bindFramebuffer(s.FRAMEBUFFER,St.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+j,s.TEXTURE_2D,R,0)}e.bindFramebuffer(s.DRAW_FRAMEBUFFER,St.__webglMultisampledFramebuffer)}else if(P.depthBuffer&&P.storeMultisampledDepthBuffer===!1&&l){let M=P.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,[M])}}}function Nt(P){return Math.min(n.maxSamples,P.samples)}function _t(P){let M=i.get(P);return P.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&M.__useRenderToTexture!==!1}function ie(P){let M=o.render.frame;h.get(P)!==M&&(h.set(P,M),P.update())}function Lt(P,M){let q=P.colorSpace,ut=P.format,rt=P.type;return P.isCompressedTexture===!0||P.isVideoTexture===!0||q!==el&&q!==vn&&(he.getTransfer(q)===xe?(ut!==Xn||rt!==rn)&&Yt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Xt("WebGLTextures: Unsupported texture color space:",q)),M}function zt(P){return typeof HTMLImageElement<"u"&&P instanceof HTMLImageElement?(c.width=P.naturalWidth||P.width,c.height=P.naturalHeight||P.height):typeof VideoFrame<"u"&&P instanceof VideoFrame?(c.width=P.displayWidth,c.height=P.displayHeight):(c.width=P.width,c.height=P.height),c}this.allocateTextureUnit=vt,this.resetTextureUnits=C,this.getTextureUnits=Z,this.setTextureUnits=lt,this.setTexture2D=at,this.setTexture2DArray=gt,this.setTexture3D=yt,this.setTextureCube=dt,this.rebindTextures=ne,this.setupRenderTarget=be,this.updateRenderTargetMipmap=H,this.updateMultisampleRenderTarget=ee,this.setupDepthRenderbuffer=qt,this.setupFrameBufferTexture=$t,this.useMultisampledRTT=_t,this.dispose=G}function aw(s,t){function e(i,n=vn){let r,o=he.getTransfer(n);if(i===rn)return s.UNSIGNED_BYTE;if(i===Gh)return s.UNSIGNED_SHORT_4_4_4_4;if(i===Vh)return s.UNSIGNED_SHORT_5_5_5_1;if(i===Wd)return s.UNSIGNED_INT_5_9_9_9_REV;if(i===Xd)return s.UNSIGNED_INT_10F_11F_11F_REV;if(i===Gd)return s.BYTE;if(i===Vd)return s.SHORT;if(i===na)return s.UNSIGNED_SHORT;if(i===Hh)return s.INT;if(i===Vn)return s.UNSIGNED_INT;if(i===Wn)return s.FLOAT;if(i===bi)return s.HALF_FLOAT;if(i===Yd)return s.ALPHA;if(i===qd)return s.RGB;if(i===Xn)return s.RGBA;if(i===Cs)return s.DEPTH_COMPONENT;if(i===Ns)return s.DEPTH_STENCIL;if(i===Zd)return s.RED;if(i===Wh)return s.RED_INTEGER;if(i===hr)return s.RG;if(i===Xh)return s.RG_INTEGER;if(i===Yh)return s.RGBA_INTEGER;if(i===wl||i===El||i===Al||i===Cl)if(o===xe)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(i===wl)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===El)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===Al)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Cl)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(i===wl)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===El)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===Al)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Cl)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===qh||i===Zh||i===Jh||i===$h)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(i===qh)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===Zh)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===Jh)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===$h)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===Kh||i===Qh||i===jh||i===tu||i===eu||i===Rl||i===iu)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(i===Kh||i===Qh)return o===xe?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(i===jh)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(i===tu)return r.COMPRESSED_R11_EAC;if(i===eu)return r.COMPRESSED_SIGNED_R11_EAC;if(i===Rl)return r.COMPRESSED_RG11_EAC;if(i===iu)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(i===nu||i===su||i===ru||i===ou||i===au||i===lu||i===cu||i===hu||i===uu||i===fu||i===du||i===pu||i===mu||i===gu)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(i===nu)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===su)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===ru)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===ou)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===au)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===lu)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===cu)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===hu)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===uu)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===fu)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===du)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===pu)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===mu)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===gu)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===_u||i===xu||i===vu)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(i===_u)return o===xe?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===xu)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===vu)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===yu||i===Su||i===Pl||i===Mu)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(i===yu)return r.COMPRESSED_RED_RGTC1_EXT;if(i===Su)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===Pl)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Mu)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===Zr?s.UNSIGNED_INT_24_8:s[i]!==void 0?s[i]:null}return{convert:e}}var lw=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,cw=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,xp=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e){if(this.texture===null){let i=new ul(t.texture);(t.depthNear!==e.depthNear||t.depthFar!==e.depthFar)&&(this.depthNear=t.depthNear,this.depthFar=t.depthFar),this.texture=i}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,i=new Je({vertexShader:lw,fragmentShader:cw,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new De(new Gn(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},vp=class extends is{constructor(t,e){super();let i=this,n=null,r=1,o=null,a="local-floor",l=1,c=null,h=null,d=null,f=null,u=null,m=null,_=typeof XRWebGLBinding<"u",p=new xp,g={},y=e.getContextAttributes(),w=null,v=null,T=[],E=[],x=new Ht,S=null,L=null,A=new yi;A.viewport=new Oe;let U=new yi;U.viewport=new Oe;let D=[A,U],W=new Uh,I=null,G=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(k){let at=T[k];return at===void 0&&(at=new Xo,T[k]=at),at.getTargetRaySpace()},this.getControllerGrip=function(k){let at=T[k];return at===void 0&&(at=new Xo,T[k]=at),at.getGripSpace()},this.getHand=function(k){let at=T[k];return at===void 0&&(at=new Xo,T[k]=at),at.getHandSpace()};function B(k){let at=E.indexOf(k.inputSource);if(at===-1)return;let gt=T[at];gt!==void 0&&(gt.update(k.inputSource,k.frame,c||o),gt.dispatchEvent({type:k.type,data:k.inputSource}))}function N(){n.removeEventListener("select",B),n.removeEventListener("selectstart",B),n.removeEventListener("selectend",B),n.removeEventListener("squeeze",B),n.removeEventListener("squeezestart",B),n.removeEventListener("squeezeend",B),n.removeEventListener("end",N),n.removeEventListener("inputsourceschange",V);for(let k=0;k<T.length;k++){let at=E[k];at!==null&&(E[k]=null,T[k].disconnect(at))}I=null,G=null,p.reset();for(let k in g)delete g[k];if(t.setRenderTarget(w),u=null,f=null,d=null,n=null,v=null,vt.stop(),i.isPresenting=!1,t.setPixelRatio(S),t.setSize(x.width,x.height,!1),L!==null){let k=L.camera;k.fov=L.fov,k.zoom=L.zoom,k.updateProjectionMatrix(),L=null}i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(k){r=k,i.isPresenting===!0&&Yt("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(k){a=k,i.isPresenting===!0&&Yt("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(k){c=k},this.getBaseLayer=function(){return f!==null?f:u},this.getBinding=function(){return d===null&&_&&(d=new XRWebGLBinding(n,e)),d},this.getFrame=function(){return m},this.getSession=function(){return n},this.setSession=async function(k){if(n=k,n!==null){if(w=t.getRenderTarget(),n.addEventListener("select",B),n.addEventListener("selectstart",B),n.addEventListener("selectend",B),n.addEventListener("squeeze",B),n.addEventListener("squeezestart",B),n.addEventListener("squeezeend",B),n.addEventListener("end",N),n.addEventListener("inputsourceschange",V),y.xrCompatible!==!0&&await e.makeXRCompatible(),S=t.getPixelRatio(),t.getSize(x),_&&"createProjectionLayer"in XRWebGLBinding.prototype){let gt=null,yt=null,dt=null;y.depth&&(dt=y.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,gt=y.stencil?Ns:Cs,yt=y.stencil?Zr:Vn);let At={colorFormat:e.RGBA8,depthFormat:dt,scaleFactor:r};d=this.getBinding(),f=d.createProjectionLayer(At),n.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),v=new oi(f.textureWidth,f.textureHeight,{format:Xn,type:rn,depthTexture:new Ps(f.textureWidth,f.textureHeight,yt,void 0,void 0,void 0,void 0,void 0,void 0,gt),stencilBuffer:y.stencil,colorSpace:t.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{let gt={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:r};u=new XRWebGLLayer(n,e,gt),n.updateRenderState({baseLayer:u}),t.setPixelRatio(1),t.setSize(u.framebufferWidth,u.framebufferHeight,!1),v=new oi(u.framebufferWidth,u.framebufferHeight,{format:Xn,type:rn,colorSpace:t.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1,storeMultisampledDepthBuffer:u.ignoreDepthValues===!1,storeMultisampledStencilBuffer:u.ignoreDepthValues===!1})}v.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await n.requestReferenceSpace(a),vt.setContext(n),vt.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(n!==null)return n.environmentBlendMode},this.getDepthTexture=function(){return p.getDepthTexture()};function V(k){for(let at=0;at<k.removed.length;at++){let gt=k.removed[at],yt=E.indexOf(gt);yt>=0&&(E[yt]=null,T[yt].disconnect(gt))}for(let at=0;at<k.added.length;at++){let gt=k.added[at],yt=E.indexOf(gt);if(yt===-1){for(let At=0;At<T.length;At++)if(At>=E.length){E.push(gt),yt=At;break}else if(E[At]===null){E[At]=gt,yt=At;break}if(yt===-1)break}let dt=T[yt];dt&&dt.connect(gt)}}function F(k,at){at===null?k.matrixWorld.copy(k.matrix):k.matrixWorld.multiplyMatrices(at.matrixWorld,k.matrix),k.matrixWorldInverse.copy(k.matrixWorld).invert()}this.updateCamera=function(k){if(n===null)return;let at=k.near,gt=k.far;p.texture!==null&&(p.depthNear>0&&(at=p.depthNear),p.depthFar>0&&(gt=p.depthFar)),W.near=U.near=A.near=at,W.far=U.far=A.far=gt,(I!==W.near||G!==W.far)&&(n.updateRenderState({depthNear:W.near,depthFar:W.far}),I=W.near,G=W.far),W.layers.mask=k.layers.mask|6,A.layers.mask=W.layers.mask&-5,U.layers.mask=W.layers.mask&-3;let yt=k.parent,dt=W.cameras;F(W,yt);for(let At=0;At<dt.length;At++)F(dt[At],yt);W.projectionMatrix.copy(A.projectionMatrix),W.projectionMatrixInverse.copy(A.projectionMatrixInverse),L===null&&k.isPerspectiveCamera&&(L={camera:k,fov:k.fov,zoom:k.zoom}),C(k,W,yt)};function C(k,at,gt){gt===null?k.matrix.copy(at.matrixWorld):(k.matrix.copy(gt.matrixWorld),k.matrix.invert(),k.matrix.multiply(at.matrixWorld)),k.matrix.decompose(k.position,k.quaternion,k.scale),k.updateMatrixWorld(!0),k.projectionMatrix.copy(at.projectionMatrix),k.projectionMatrixInverse.copy(at.projectionMatrixInverse),k.isPerspectiveCamera&&(k.fov=gh*2*Math.atan(1/k.projectionMatrix.elements[5]),k.zoom=1)}this.getCamera=function(){return W},this.getFoveation=function(){if(!(f===null&&u===null))return l},this.setFoveation=function(k){l=k,f!==null&&(f.fixedFoveation=k),u!==null&&u.fixedFoveation!==void 0&&(u.fixedFoveation=k)},this.hasDepthSensing=function(){return p.texture!==null},this.getDepthSensingMesh=function(){return p.getMesh(W)},this.getCameraTexture=function(k){return g[k]};let Z=null;function lt(k,at){if(h=at.getViewerPose(c||o),m=at,h!==null){let gt=h.views;u!==null&&(t.setRenderTargetFramebuffer(v,u.framebuffer),t.setRenderTarget(v));let yt=!1;gt.length!==W.cameras.length&&(W.cameras.length=0,yt=!0);for(let Et=0;Et<gt.length;Et++){let Pt=gt[Et],Rt=null;if(u!==null)Rt=u.getViewport(Pt);else{let Vt=d.getViewSubImage(f,Pt);Rt=Vt.viewport,Et===0&&(t.setRenderTargetTextures(v,Vt.colorTexture,Vt.depthStencilTexture),t.setRenderTarget(v))}let bt=D[Et];bt===void 0&&(bt=new yi,bt.layers.enable(Et),bt.viewport=new Oe,D[Et]=bt),bt.matrix.fromArray(Pt.transform.matrix),bt.matrix.decompose(bt.position,bt.quaternion,bt.scale),bt.projectionMatrix.fromArray(Pt.projectionMatrix),bt.projectionMatrixInverse.copy(bt.projectionMatrix).invert(),bt.viewport.set(Rt.x,Rt.y,Rt.width,Rt.height),Et===0&&(W.matrix.copy(bt.matrix),W.matrix.decompose(W.position,W.quaternion,W.scale)),yt===!0&&W.cameras.push(bt)}let dt=n.enabledFeatures;if(dt&&dt.includes("depth-sensing")&&n.depthUsage=="gpu-optimized"&&_){d=i.getBinding();let Et=d.getDepthInformation(gt[0]);Et&&Et.isValid&&Et.texture&&p.init(Et,n.renderState)}if(dt&&dt.includes("camera-access")&&_){t.state.unbindTexture(),d=i.getBinding();for(let Et=0;Et<gt.length;Et++){let Pt=gt[Et].camera;if(Pt){let Rt=g[Pt];Rt||(Rt=new ul,g[Pt]=Rt);let bt=d.getCameraImage(Pt);Rt.sourceTexture=bt}}}}for(let gt=0;gt<T.length;gt++){let yt=E[gt],dt=T[gt];yt!==null&&dt!==void 0&&dt.update(yt,at,c||o)}Z&&Z(k,at),at.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:at}),m=null}let vt=new g0;vt.setAnimationLoop(lt),this.setAnimationLoop=function(k){Z=k},this.dispose=function(){}}},hw=new Ie,E0=new Kt;E0.set(-1,0,0,0,1,0,0,0,1);function uw(s,t){function e(p,g){p.matrixAutoUpdate===!0&&p.updateMatrix(),g.value.copy(p.matrix)}function i(p,g){g.color.getRGB(p.fogColor.value,ep(s)),g.isFog?(p.fogNear.value=g.near,p.fogFar.value=g.far):g.isFogExp2&&(p.fogDensity.value=g.density)}function n(p,g,y,w,v){g.isNodeMaterial?g.uniformsNeedUpdate=!1:g.isMeshBasicMaterial?r(p,g):g.isMeshLambertMaterial?(r(p,g),g.envMap&&(p.envMapIntensity.value=g.envMapIntensity)):g.isMeshToonMaterial?(r(p,g),d(p,g)):g.isMeshPhongMaterial?(r(p,g),h(p,g),g.envMap&&(p.envMapIntensity.value=g.envMapIntensity)):g.isMeshStandardMaterial?(r(p,g),f(p,g),g.isMeshPhysicalMaterial&&u(p,g,v)):g.isMeshMatcapMaterial?(r(p,g),m(p,g)):g.isMeshDepthMaterial?r(p,g):g.isMeshDistanceMaterial?(r(p,g),_(p,g)):g.isMeshNormalMaterial?r(p,g):g.isLineBasicMaterial?(o(p,g),g.isLineDashedMaterial&&a(p,g)):g.isPointsMaterial?l(p,g,y,w):g.isSpriteMaterial?c(p,g):g.isShadowMaterial?(p.color.value.copy(g.color),p.opacity.value=g.opacity):g.isShaderMaterial&&(g.uniformsNeedUpdate=!1)}function r(p,g){p.opacity.value=g.opacity,g.color&&p.diffuse.value.copy(g.color),g.emissive&&p.emissive.value.copy(g.emissive).multiplyScalar(g.emissiveIntensity),g.map&&(p.map.value=g.map,e(g.map,p.mapTransform)),g.alphaMap&&(p.alphaMap.value=g.alphaMap,e(g.alphaMap,p.alphaMapTransform)),g.bumpMap&&(p.bumpMap.value=g.bumpMap,e(g.bumpMap,p.bumpMapTransform),p.bumpScale.value=g.bumpScale,g.side===Ki&&(p.bumpScale.value*=-1)),g.normalMap&&(p.normalMap.value=g.normalMap,e(g.normalMap,p.normalMapTransform),p.normalScale.value.copy(g.normalScale),g.side===Ki&&p.normalScale.value.negate()),g.displacementMap&&(p.displacementMap.value=g.displacementMap,e(g.displacementMap,p.displacementMapTransform),p.displacementScale.value=g.displacementScale,p.displacementBias.value=g.displacementBias),g.emissiveMap&&(p.emissiveMap.value=g.emissiveMap,e(g.emissiveMap,p.emissiveMapTransform)),g.specularMap&&(p.specularMap.value=g.specularMap,e(g.specularMap,p.specularMapTransform)),g.alphaTest>0&&(p.alphaTest.value=g.alphaTest);let y=t.get(g),w=y.envMap,v=y.envMapRotation;w&&(p.envMap.value=w,p.envMapRotation.value.setFromMatrix4(hw.makeRotationFromEuler(v)).transpose(),w.isCubeTexture&&w.isRenderTargetTexture===!1&&p.envMapRotation.value.premultiply(E0),p.reflectivity.value=g.reflectivity,p.ior.value=g.ior,p.refractionRatio.value=g.refractionRatio),g.lightMap&&(p.lightMap.value=g.lightMap,p.lightMapIntensity.value=g.lightMapIntensity,e(g.lightMap,p.lightMapTransform)),g.aoMap&&(p.aoMap.value=g.aoMap,p.aoMapIntensity.value=g.aoMapIntensity,e(g.aoMap,p.aoMapTransform))}function o(p,g){p.diffuse.value.copy(g.color),p.opacity.value=g.opacity,g.map&&(p.map.value=g.map,e(g.map,p.mapTransform))}function a(p,g){p.dashSize.value=g.dashSize,p.totalSize.value=g.dashSize+g.gapSize,p.scale.value=g.scale}function l(p,g,y,w){p.diffuse.value.copy(g.color),p.opacity.value=g.opacity,p.size.value=g.size*y,p.scale.value=w*.5,g.map&&(p.map.value=g.map,e(g.map,p.uvTransform)),g.alphaMap&&(p.alphaMap.value=g.alphaMap,e(g.alphaMap,p.alphaMapTransform)),g.alphaTest>0&&(p.alphaTest.value=g.alphaTest)}function c(p,g){p.diffuse.value.copy(g.color),p.opacity.value=g.opacity,p.rotation.value=g.rotation,g.map&&(p.map.value=g.map,e(g.map,p.mapTransform)),g.alphaMap&&(p.alphaMap.value=g.alphaMap,e(g.alphaMap,p.alphaMapTransform)),g.alphaTest>0&&(p.alphaTest.value=g.alphaTest)}function h(p,g){p.specular.value.copy(g.specular),p.shininess.value=Math.max(g.shininess,1e-4)}function d(p,g){g.gradientMap&&(p.gradientMap.value=g.gradientMap)}function f(p,g){p.metalness.value=g.metalness,g.metalnessMap&&(p.metalnessMap.value=g.metalnessMap,e(g.metalnessMap,p.metalnessMapTransform)),p.roughness.value=g.roughness,g.roughnessMap&&(p.roughnessMap.value=g.roughnessMap,e(g.roughnessMap,p.roughnessMapTransform)),g.envMap&&(p.envMapIntensity.value=g.envMapIntensity)}function u(p,g,y){p.ior.value=g.ior,g.diffuseRoughness>0&&(p.diffuseRoughness.value=g.diffuseRoughness,g.diffuseRoughnessMap&&(p.diffuseRoughnessMap.value=g.diffuseRoughnessMap,e(g.diffuseRoughnessMap,p.diffuseRoughnessMapTransform))),g.sheen>0&&(p.sheenColor.value.copy(g.sheenColor).multiplyScalar(g.sheen),p.sheenRoughness.value=g.sheenRoughness,g.sheenColorMap&&(p.sheenColorMap.value=g.sheenColorMap,e(g.sheenColorMap,p.sheenColorMapTransform)),g.sheenRoughnessMap&&(p.sheenRoughnessMap.value=g.sheenRoughnessMap,e(g.sheenRoughnessMap,p.sheenRoughnessMapTransform))),g.clearcoat>0&&(p.clearcoat.value=g.clearcoat,p.clearcoatRoughness.value=g.clearcoatRoughness,g.clearcoatMap&&(p.clearcoatMap.value=g.clearcoatMap,e(g.clearcoatMap,p.clearcoatMapTransform)),g.clearcoatRoughnessMap&&(p.clearcoatRoughnessMap.value=g.clearcoatRoughnessMap,e(g.clearcoatRoughnessMap,p.clearcoatRoughnessMapTransform)),g.clearcoatNormalMap&&(p.clearcoatNormalMap.value=g.clearcoatNormalMap,e(g.clearcoatNormalMap,p.clearcoatNormalMapTransform),p.clearcoatNormalScale.value.copy(g.clearcoatNormalScale),g.side===Ki&&p.clearcoatNormalScale.value.negate())),g.dispersion>0&&(p.dispersion.value=g.dispersion),g.retroreflectivity>0&&(p.retroreflectivity.value=g.retroreflectivity),g.iridescence>0&&(p.iridescence.value=g.iridescence,p.iridescenceIOR.value=g.iridescenceIOR,p.iridescenceThicknessMinimum.value=g.iridescenceThicknessMinimum,p.iridescenceThicknessMaximum.value=g.iridescenceThicknessMaximum,g.iridescenceMap&&(p.iridescenceMap.value=g.iridescenceMap,e(g.iridescenceMap,p.iridescenceMapTransform)),g.iridescenceThicknessMap&&(p.iridescenceThicknessMap.value=g.iridescenceThicknessMap,e(g.iridescenceThicknessMap,p.iridescenceThicknessMapTransform))),g.transmission>0&&(p.transmission.value=g.transmission,p.transmissionSamplerMap.value=y.texture,p.transmissionSamplerSize.value.set(y.width,y.height),g.transmissionMap&&(p.transmissionMap.value=g.transmissionMap,e(g.transmissionMap,p.transmissionMapTransform)),p.thickness.value=g.thickness,g.thicknessMap&&(p.thicknessMap.value=g.thicknessMap,e(g.thicknessMap,p.thicknessMapTransform)),p.attenuationDistance.value=g.attenuationDistance,p.attenuationColor.value.copy(g.attenuationColor)),g.anisotropy>0&&(p.anisotropyVector.value.set(g.anisotropy*Math.cos(g.anisotropyRotation),g.anisotropy*Math.sin(g.anisotropyRotation)),g.anisotropyMap&&(p.anisotropyMap.value=g.anisotropyMap,e(g.anisotropyMap,p.anisotropyMapTransform))),p.specularIntensity.value=g.specularIntensity,p.specularColor.value.copy(g.specularColor),g.specularColorMap&&(p.specularColorMap.value=g.specularColorMap,e(g.specularColorMap,p.specularColorMapTransform)),g.specularIntensityMap&&(p.specularIntensityMap.value=g.specularIntensityMap,e(g.specularIntensityMap,p.specularIntensityMapTransform))}function m(p,g){g.matcap&&(p.matcap.value=g.matcap)}function _(p,g){let y=t.get(g).light;p.referencePosition.value.setFromMatrixPosition(y.matrixWorld),p.nearDistance.value=y.shadow.camera.near,p.farDistance.value=y.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:n}}function fw(s,t,e,i){let n={},r={};function o(y,w){let v=w.program;i.uniformBlockBinding(y,v,n[y.id])}function a(y,w){let v=n[y.id];v===void 0&&(m(y),v=l(y),n[y.id]=v,y.addEventListener("dispose",p));let T=w.program;i.updateUBOMapping(y,T);let E=t.render.frame;r[y.id]!==E&&(c(y),r[y.id]=E)}function l(y){let w=s.createBuffer(),v=y.__size,T=y.usage;return s.bindBuffer(s.UNIFORM_BUFFER,w),s.bufferData(s.UNIFORM_BUFFER,v,T),s.bindBuffer(s.UNIFORM_BUFFER,null),w}function c(y){let w=n[y.id],v=y.uniforms,T=y.__cache;s.bindBuffer(s.UNIFORM_BUFFER,w);for(let E=0,x=v.length;E<x;E++){let S=v[E];if(Array.isArray(S))for(let L=0,A=S.length;L<A;L++)h(S[L],E,L,T);else h(S,E,0,T)}s.bindBuffer(s.UNIFORM_BUFFER,null)}function h(y,w,v,T){if(f(y,w,v,T)===!0){let E=y.__offset,x=y.value;if(Array.isArray(x)){let S=0;for(let L=0;L<x.length;L++){let A=x[L],U=_(A,!0);d(A,y.__data,S),S+=U.storage/Float32Array.BYTES_PER_ELEMENT}}else d(x,y.__data,0);s.bufferSubData(s.UNIFORM_BUFFER,E,y.__data)}}function d(y,w,v){typeof y=="number"||typeof y=="boolean"?w[v]=y:y.isMatrix3?(w[v]=y.elements[0],w[v+1]=y.elements[1],w[v+2]=y.elements[2],w[v+3]=0,w[v+4]=y.elements[3],w[v+5]=y.elements[4],w[v+6]=y.elements[5],w[v+7]=0,w[v+8]=y.elements[6],w[v+9]=y.elements[7],w[v+10]=y.elements[8],w[v+11]=0):ArrayBuffer.isView(y)?w.set(y.subarray(0,w.length-v),v):y.toArray(w,v)}function f(y,w,v,T){let E=y.value,x=w+"_"+v;if(Array.isArray(E)){T[x]===void 0&&(T[x]=[]);let S=T[x],L=!1;for(let A=0;A<E.length;A++)u(E[A],S,A)===!0&&(L=!0);return L}return u(E,T,x)}function u(y,w,v){if(w[v]===void 0)return typeof y=="number"||typeof y=="boolean"?w[v]=y:ArrayBuffer.isView(y)?w[v]=y.slice():w[v]=y.clone(),!0;{let T=w[v];if(typeof y=="number"||typeof y=="boolean"){if(T!==y)return w[v]=y,!0}else{if(ArrayBuffer.isView(y))return!0;if(T.equals(y)===!1)return T.copy(y),!0}}return!1}function m(y){let w=y.uniforms,v=0,T=16;for(let x=0,S=w.length;x<S;x++){let L=Array.isArray(w[x])?w[x]:[w[x]];for(let A=0,U=L.length;A<U;A++){let D=L[A],W=Array.isArray(D.value)?D.value:[D.value],I=Array.isArray(w[x])||Array.isArray(D.value),G=v;for(let N=0,V=W.length;N<V;N++){let F=W[N],C=_(F,I),Z=v%T,lt=Z%C.boundary,vt=Z+lt;v+=lt,vt!==0&&T-vt<C.storage&&(v+=T-vt),N===0&&(G=v),v+=C.storage}let B=D.type==="int"?Int32Array:D.type==="uint"?Uint32Array:Float32Array;D.__data=new B((v-G)/Float32Array.BYTES_PER_ELEMENT),D.__offset=G}}let E=v%T;return E>0&&(v+=T-E),y.__size=v,y.__cache={},this}function _(y,w){let v={boundary:0,storage:0};return typeof y=="number"||typeof y=="boolean"?(v.boundary=4,v.storage=4):y.isVector2?(v.boundary=8,v.storage=8):y.isVector3||y.isColor?(v.boundary=16,v.storage=12):y.isVector4?(v.boundary=16,v.storage=16):y.isMatrix3?(v.boundary=16,v.storage=48):y.isMatrix4?(v.boundary=16,v.storage=64):y.isTexture?Yt("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(y)?(v.boundary=16,v.storage=y.byteLength):Yt("WebGLRenderer: Unsupported uniform value type.",y),w===!0&&(v.boundary=16,v.storage=Math.ceil(v.storage/16)*16),v}function p(y){let w=y.target;w.removeEventListener("dispose",p),s.deleteBuffer(n[w.id]),delete n[w.id],delete r[w.id]}function g(){for(let y in n)s.deleteBuffer(n[y]);n={},r={}}return{bind:o,update:a,dispose:g}}var dw=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),ls=null;function pw(){return ls===null&&(ls=new Sh(dw,16,16,hr,bi),ls.name="DFG_LUT",ls.minFilter=Si,ls.magFilter=Si,ls.wrapS=ts,ls.wrapT=ts,ls.generateMipmaps=!1,ls.needsUpdate=!0),ls}var ra=class{constructor(t={}){let{canvas:e=B_(),context:i=null,depth:n=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reversedDepthBuffer:f=!1,outputBufferType:u=rn}=t;this.isWebGLRenderer=!0;let m;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");m=i.getContextAttributes().alpha}else m=o;let _=u,p=new Set([Yh,Xh,Wh]),g=new Set([rn,Vn,na,Zr,Gh,Vh]),y=new Uint32Array(4),w=new Int32Array(4),v={textures:[],min:[],max:[],resolution:[]},T=null,E=null,x=[],S=[],L=null;this.domElement=e,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=as,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let A=this,U=!1,D=null,W=null,I=null,G=null;this._outputColorSpace=qe;let B=0,N=0,V=null,F=-1,C=null,Z=new Oe,lt=new Oe,vt=null,k=new Zt(0),at=0,gt=e.width,yt=e.height,dt=1,At=null,Gt=null,Et=new Oe(0,0,gt,yt),Pt=new Oe(0,0,gt,yt),Rt=!1,bt=new sr,Vt=new Mh,Jt=!1,it=!1,$t=new Ie,ge=new tt,se=new Oe,qt={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ne=!1;function be(){return V===null?dt:1}let H=i;function ae(b,z){return e.getContext(b,z)}let ee,Nt,_t,ie,Lt,zt,P,M,q,ut,rt,xt,St,J,O,j,R,X,Y,ht,ct,pt,ot;try{let b={alpha:!0,depth:n,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${Oh}`),e.addEventListener("webglcontextlost",$,!1),e.addEventListener("webglcontextrestored",mt,!1),e.addEventListener("webglcontextcreationerror",st,!1),H===null){let z="webgl2";if(H=ae(z,b),H===null)throw ae(z)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}ft()}catch(b){throw e.removeEventListener("webglcontextlost",$,!1),e.removeEventListener("webglcontextrestored",mt,!1),e.removeEventListener("webglcontextcreationerror",st,!1),Xt("WebGLRenderer: "+b.message),b}function ft(){ee=new wb(H),ee.init(),ct=new aw(H,ee),Nt=new pb(H,ee,t,ct),_t=new rw(H,ee),Nt.reversedDepthBuffer&&f&&_t.buffers.depth.setReversed(!0),W=H.createFramebuffer(),I=H.createFramebuffer(),G=H.createFramebuffer(),ie=new Cb(H),Lt=new XT,zt=new ow(H,ee,_t,Lt,Nt,ct,ie),P=new Tb(A),M=new Py(H),pt=new fb(H,M),q=new Eb(H,M,ie,pt),ut=new Pb(H,q,M,pt,ie),X=new Rb(H,Nt,zt),O=new mb(Lt),rt=new WT(A,P,ee,Nt,pt,O),xt=new uw(A,Lt),St=new qT,J=new jT(ee),R=new ub(A,P,_t,ut,m,l),j=new sw(A,ut,Nt),ot=new fw(H,ie,Nt,_t),Y=new db(H,ee,ie),ht=new Ab(H,ee,ie),ie.programs=rt.programs,A.capabilities=Nt,A.extensions=ee,A.properties=Lt,A.renderLists=St,A.shadowMap=j,A.state=_t,A.info=ie}_!==rn&&(L=new Lb(_,e.width,e.height,a,n,r));let Q=new vp(A,H);this.xr=Q,this.getContext=function(){return H},this.getContextAttributes=function(){return H.getContextAttributes()},this.forceContextLoss=function(){let b=ee.get("WEBGL_lose_context");b&&b.loseContext()},this.forceContextRestore=function(){let b=ee.get("WEBGL_lose_context");b&&b.restoreContext()},this.getPixelRatio=function(){return dt},this.setPixelRatio=function(b){b!==void 0&&(dt=b,this.setSize(gt,yt,!1))},this.getSize=function(b){return b.set(gt,yt)},this.setSize=function(b,z,nt=!0){if(Q.isPresenting){Yt("WebGLRenderer: Can't change size while VR device is presenting.");return}gt=b,yt=z,e.width=Math.floor(b*dt),e.height=Math.floor(z*dt),nt===!0&&(e.style.width=b+"px",e.style.height=z+"px"),L!==null&&L.setSize(e.width,e.height),this.setViewport(0,0,b,z)},this.getDrawingBufferSize=function(b){return b.set(gt*dt,yt*dt).floor()},this.setDrawingBufferSize=function(b,z,nt){gt=b,yt=z,dt=nt,e.width=Math.floor(b*nt),e.height=Math.floor(z*nt),this.setViewport(0,0,b,z)},this.setEffects=function(b){if(_===rn){Xt("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(b){for(let z=0;z<b.length;z++)if(b[z].isOutputPass===!0){Yt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}L.setEffects(b||[])},this.getCurrentViewport=function(b){return b.copy(Z)},this.getViewport=function(b){return b.copy(Et)},this.setViewport=function(b,z,nt,K){b.isVector4?Et.set(b.x,b.y,b.z,b.w):Et.set(b,z,nt,K),_t.viewport(Z.copy(Et).multiplyScalar(be()).round())},this.getScissor=function(b){return b.copy(Pt)},this.setScissor=function(b,z,nt,K){b.isVector4?Pt.set(b.x,b.y,b.z,b.w):Pt.set(b,z,nt,K),_t.scissor(lt.copy(Pt).multiplyScalar(be()).round())},this.getScissorTest=function(){return Rt},this.setScissorTest=function(b){_t.setScissorTest(Rt=b)},this.setOpaqueSort=function(b){At=b},this.setTransparentSort=function(b){Gt=b},this.getClearColor=function(b){return b.copy(R.getClearColor())},this.setClearColor=function(){R.setClearColor(...arguments)},this.getClearAlpha=function(){return R.getClearAlpha()},this.setClearAlpha=function(){R.setClearAlpha(...arguments)},this.clear=function(b=!0,z=!0,nt=!0){let K=0;if(b){let et=!1;if(V!==null){let wt=V.texture.format;et=p.has(wt)}if(et){let wt=V.texture.type,Ft=g.has(wt),Tt=R.getClearColor(),It=R.getClearAlpha(),kt=Tt.r,jt=Tt.g,ue=Tt.b;Ft?(y[0]=kt,y[1]=jt,y[2]=ue,y[3]=It,H.clearBufferuiv(H.COLOR,0,y)):(w[0]=kt,w[1]=jt,w[2]=ue,w[3]=It,H.clearBufferiv(H.COLOR,0,w))}else K|=H.COLOR_BUFFER_BIT}z&&(K|=H.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),nt&&(K|=H.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),K!==0&&H.clear(K)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(b){b.setRenderer(this),D=b},this.dispose=function(){e.removeEventListener("webglcontextlost",$,!1),e.removeEventListener("webglcontextrestored",mt,!1),e.removeEventListener("webglcontextcreationerror",st,!1),R.dispose(),St.dispose(),J.dispose(),zt.dispose(),Lt.dispose(),P.dispose(),ut.dispose(),q.dispose(),pt.dispose(),ot.dispose(),rt.dispose(),Q.dispose(),Q.removeEventListener("sessionstart",Ae),Q.removeEventListener("sessionend",Se),ei.stop()};function $(b){b.preventDefault(),nl("WebGLRenderer: Context Lost."),U=!0}function mt(){nl("WebGLRenderer: Context Restored."),U=!1;let b=ie.autoReset,z=j.enabled,nt=j.autoUpdate,K=j.needsUpdate,et=j.type;ft(),ie.autoReset=b,j.enabled=z,j.autoUpdate=nt,j.needsUpdate=K,j.type=et}function st(b){Xt("WebGLRenderer: A WebGL context could not be created. Reason: ",b.statusMessage)}function Mt(b){let z=b.target;z.removeEventListener("dispose",Mt),Qt(z)}function Qt(b){Wt(b),Lt.remove(b)}function Wt(b){let z=Lt.get(b).programs;z!==void 0&&(z.forEach(function(nt){rt.releaseProgram(nt)}),b.isShaderMaterial&&rt.releaseShaderCache(b))}this.renderBufferDirect=function(b,z,nt,K,et,wt){z===null&&(z=qt);let Ft=et.isMesh&&et.matrixWorld.determinantAffine()<0,Tt=Sn(b,z,nt,K,et);_t.setMaterial(K,Ft);let It=nt.index,kt=1;if(K.wireframe===!0){if(It=q.getWireframeAttribute(nt),It===void 0)return;kt=2}let jt=nt.drawRange,ue=nt.attributes.position,Ot=jt.start*kt,fe=(jt.start+jt.count)*kt;wt!==null&&(Ot=Math.max(Ot,wt.start*kt),fe=Math.min(fe,(wt.start+wt.count)*kt)),It!==null?(Ot=Math.max(Ot,0),fe=Math.min(fe,It.count)):ue!=null&&(Ot=Math.max(Ot,0),fe=Math.min(fe,ue.count));let Ke=fe-Ot;if(Ke<0||Ke===1/0)return;pt.setup(et,K,Tt,nt,It);let Le,Re=Y;if(It!==null&&(Le=M.get(It),Re=ht,Re.setIndex(Le)),et.isMesh)K.wireframe===!0?(_t.setLineWidth(K.wireframeLinewidth*be()),Re.setMode(H.LINES)):Re.setMode(H.TRIANGLES);else if(et.isLine){let Ai=K.linewidth;Ai===void 0&&(Ai=1),_t.setLineWidth(Ai*be()),et.isLineSegments?Re.setMode(H.LINES):et.isLineLoop?Re.setMode(H.LINE_LOOP):Re.setMode(H.LINE_STRIP)}else et.isPoints?Re.setMode(H.POINTS):et.isSprite&&Re.setMode(H.TRIANGLES);if(et.isBatchedMesh)if(ee.get("WEBGL_multi_draw"))Re.renderMultiDraw(et._multiDrawStarts,et._multiDrawCounts,et._multiDrawCount);else{let Ai=et._multiDrawStarts,Bt=et._multiDrawCounts,Hi=et._multiDrawCount,ve=It?M.get(It).bytesPerElement:1,pr=Lt.get(K).currentProgram.getUniforms();for(let Ci=0;Ci<Hi;Ci++)pr.setValue(H,"_gl_DrawID",Ci),Re.render(Ai[Ci]/ve,Bt[Ci])}else if(et.isInstancedMesh)Re.renderInstances(Ot,Ke,et.count);else if(nt.isInstancedBufferGeometry){let Ai=nt._maxInstanceCount!==void 0?nt._maxInstanceCount:1/0,Bt=Math.min(nt.instanceCount,Ai);Re.renderInstances(Ot,Ke,Bt)}else Re.render(Ot,Ke)};function ye(b,z,nt,K){D!==null&&b.isNodeMaterial&&D.setObject(K,b),Jt===!0&&O.setState(b,nt,!1),b.transparent===!0&&b.side===os&&b.forceSinglePass===!1?(b.side=Ki,b.needsUpdate=!0,an(b,z,K),b.side=lr,b.needsUpdate=!0,an(b,z,K),b.side=os):an(b,z,K)}this.compile=function(b,z,nt=null){nt===null&&(nt=b),D!==null&&D.renderStart(b,z,nt),E=J.get(nt),E.init(z),S.push(E),nt.traverseVisible(function(et){et.isLight&&et.layers.test(z.layers)&&(E.pushLight(et),et.castShadow&&E.pushShadow(et))}),b!==nt&&b.traverseVisible(function(et){et.isLight&&et.layers.test(z.layers)&&(E.pushLight(et),et.castShadow&&E.pushShadow(et))}),E.setupLights(),D!==null&&D.updateLights(E.state.lightsArray),it=this.localClippingEnabled,Jt=O.init(this.clippingPlanes,it),Jt===!0&&O.setGlobalState(this.clippingPlanes,z),D!==null&&j.render(E.state.shadowsArray,nt,z);let K=new Set;return b.traverse(function(et){if(!(et.isMesh||et.isPoints||et.isLine||et.isSprite))return;let wt=et.material;if(wt)if(Array.isArray(wt))for(let Ft=0;Ft<wt.length;Ft++){let Tt=wt[Ft];ye(Tt,nt,z,et),K.add(Tt)}else ye(wt,nt,z,et),K.add(wt)}),E=S.pop(),D!==null&&D.renderEnd(),K},this.compileAsync=function(b,z,nt=null){let K=this.compile(b,z,nt);return new Promise(et=>{function wt(){if(K.forEach(function(Ft){let It=Lt.get(Ft).currentProgram;(It===void 0||It.isReady())&&K.delete(Ft)}),K.size===0){et(b);return}setTimeout(wt,10)}ee.get("KHR_parallel_shader_compile")!==null?wt():setTimeout(wt,10)})};let Ne=null;function Ee(b){Ne&&Ne(b)}function Ae(){ei.stop()}function Se(){ei.start()}let ei=new g0;ei.setAnimationLoop(Ee),typeof self<"u"&&ei.setContext(self),this.setAnimationLoop=function(b){Ne=b,Q.setAnimationLoop(b),b===null?ei.stop():ei.start()},Q.addEventListener("sessionstart",Ae),Q.addEventListener("sessionend",Se),this.render=function(b,z){if(z!==void 0&&z.isCamera!==!0){Xt("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(U===!0)return;D!==null&&D.renderStart(b,z);let nt=Q.enabled===!0&&Q.isPresenting===!0,K=L!==null&&(V===null||nt)&&L.begin(A,V);if(b.matrixWorldAutoUpdate===!0&&b.updateMatrixWorld(),z.parent===null&&z.matrixWorldAutoUpdate===!0&&z.updateMatrixWorld(),Q.enabled===!0&&Q.isPresenting===!0&&(L===null||L.isCompositing()===!1)&&(Q.cameraAutoUpdate===!0&&Q.updateCamera(z),z=Q.getCamera()),b.isScene===!0&&b.onBeforeRender(A,b,z,V),E=J.get(b,S.length),E.init(z),E.state.textureUnits=zt.getTextureUnits(),S.push(E),$t.multiplyMatrices(z.projectionMatrix,z.matrixWorldInverse),z.isArrayCamera?Vt.setFromArrayCamera(z):bt.setFromProjectionMatrix($t,Rn,z.reversedDepth),it=this.localClippingEnabled,Jt=O.init(this.clippingPlanes,it),T=St.get(b,x.length),T.init(),x.push(T),this.info.render.frame++,Q.enabled===!0&&Q.isPresenting===!0){let Ft=A.xr.getDepthSensingMesh();Ft!==null&&Ce(Ft,z,-1/0,A.sortObjects)}Ce(b,z,0,A.sortObjects),T.finish(),D!==null&&D.updateLights(E.state.lightsArray),A.sortObjects===!0&&T.sort(At,Gt),ne=Q.enabled===!1||Q.isPresenting===!1||Q.hasDepthSensing()===!1,ne&&R.addToRenderList(T,b),this.info.autoReset===!0&&this.info.reset(),Jt===!0&&O.beginShadows();let et=E.state.shadowsArray;if(j.render(et,b,z),Jt===!0&&O.endShadows(),(K&&L.hasRenderPass())===!1){let Ft=T.opaque,Tt=T.transmissive;if(E.setupLights(),z.isArrayCamera){let It=z.cameras;if(Tt.length>0)for(let kt=0,jt=It.length;kt<jt;kt++){let ue=It[kt];on(Ft,Tt,b,ue)}ne&&R.render(b);for(let kt=0,jt=It.length;kt<jt;kt++){let ue=It[kt];Ei(T,b,ue,ue.viewport)}}else Tt.length>0&&on(Ft,Tt,b,z),ne&&R.render(b),Ei(T,b,z)}V!==null&&N===0&&(zt.updateMultisampleRenderTarget(V),zt.updateRenderTargetMipmap(V)),K&&L.end(A),b.isScene===!0&&b.onAfterRender(A,b,z),pt.resetDefaultState(),F=-1,C=null,S.pop(),S.length>0?(E=S[S.length-1],zt.setTextureUnits(E.state.textureUnits),Jt===!0&&O.setGlobalState(A.clippingPlanes,E.state.camera)):E=null,x.pop(),x.length>0?T=x[x.length-1]:T=null,D!==null&&D.renderEnd()};function Ce(b,z,nt,K){if(b.visible===!1)return;if(b.layers.test(z.layers)){if(b.isGroup)nt=b.renderOrder;else if(b.isLOD)b.autoUpdate===!0&&b.update(z);else if(b.isLight)E.pushLight(b),b.castShadow&&E.pushShadow(b);else if(b.isSprite){let Ft=z.isArrayCamera?Vt:bt;if(!b.frustumCulled||b.intersectsFrustum(Ft)){K&&se.setFromMatrixPosition(b.matrixWorld).applyMatrix4($t);let Tt=ut.update(b),It=b.material;It.visible&&T.push(b,Tt,It,nt,se.z,null,z)}}else if(b.isMesh||b.isLine||b.isPoints){let Ft=z.isArrayCamera?Vt:bt;if(!b.frustumCulled||b.intersectsFrustum(Ft)){let Tt=ut.update(b),It=b.material;if(K&&(b.boundingSphere!==void 0?(b.boundingSphere===null&&b.computeBoundingSphere(),se.copy(b.boundingSphere.center)):(Tt.boundingSphere===null&&Tt.computeBoundingSphere(),se.copy(Tt.boundingSphere.center)),se.applyMatrix4(b.matrixWorld).applyMatrix4($t)),Array.isArray(It)){let kt=Tt.groups;for(let jt=0,ue=kt.length;jt<ue;jt++){let Ot=kt[jt],fe=It[Ot.materialIndex];fe&&fe.visible&&T.push(b,Tt,fe,nt,se.z,Ot,z)}}else It.visible&&T.push(b,Tt,It,nt,se.z,null,z)}}}let wt=b.children;for(let Ft=0,Tt=wt.length;Ft<Tt;Ft++)Ce(wt[Ft],z,nt,K)}function Ei(b,z,nt,K){let{opaque:et,transmissive:wt,transparent:Ft}=b;E.setupLightsView(nt),Jt===!0&&O.setGlobalState(A.clippingPlanes,nt),K&&_t.viewport(Z.copy(K)),et.length>0&&Ge(et,z,nt),wt.length>0&&Ge(wt,z,nt),Ft.length>0&&Ge(Ft,z,nt),_t.buffers.depth.setTest(!0),_t.buffers.depth.setMask(!0),_t.buffers.color.setMask(!0),_t.setPolygonOffset(!1)}function on(b,z,nt,K){if((nt.isScene===!0?nt.overrideMaterial:null)!==null)return;if(E.state.transmissionRenderTarget[K.id]===void 0){let Ot=ee.has("EXT_color_buffer_half_float")||ee.has("EXT_color_buffer_float");E.state.transmissionRenderTarget[K.id]=new oi(1,1,{generateMipmaps:!0,type:Ot?bi:rn,minFilter:Ds,samples:Math.max(4,Nt.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:he.workingColorSpace})}let wt=E.state.transmissionRenderTarget[K.id],Ft=K.viewport||Z;wt.setSize(Ft.z*A.transmissionResolutionScale,Ft.w*A.transmissionResolutionScale);let Tt=A.getRenderTarget(),It=A.getActiveCubeFace(),kt=A.getActiveMipmapLevel();A.setRenderTarget(wt),A.getClearColor(k),at=A.getClearAlpha(),at<1&&A.setClearColor(16777215,.5),A.clear(),ne&&R.render(nt);let jt=A.toneMapping;A.toneMapping=as;let ue=K.viewport;if(K.viewport!==void 0&&(K.viewport=void 0),E.setupLightsView(K),Jt===!0&&O.setGlobalState(A.clippingPlanes,K),Ge(b,nt,K),zt.updateMultisampleRenderTarget(wt),zt.updateRenderTargetMipmap(wt),ee.has("WEBGL_multisampled_render_to_texture")===!1){let Ot=!1;for(let fe=0,Ke=z.length;fe<Ke;fe++){let Le=z[fe],{object:Re,geometry:Ai,material:Bt,group:Hi}=Le;if(Bt.side===os&&Re.layers.test(K.layers)){let ve=Bt.side;Bt.side=Ki,Bt.needsUpdate=!0,$e(Re,nt,K,Ai,Bt,Hi),Bt.side=ve,Bt.needsUpdate=!0,Ot=!0}}Ot===!0&&(zt.updateMultisampleRenderTarget(wt),zt.updateRenderTargetMipmap(wt))}A.setRenderTarget(Tt,It,kt),A.setClearColor(k,at),ue!==void 0&&(K.viewport=ue),A.toneMapping=jt}function Ge(b,z,nt){let K=z.isScene===!0?z.overrideMaterial:null;for(let et=0,wt=b.length;et<wt;et++){let Ft=b[et],{object:Tt,geometry:It,group:kt}=Ft,jt=Ft.material;jt.allowOverride===!0&&K!==null&&(jt=K),Tt.layers.test(nt.layers)&&$e(Tt,z,nt,It,jt,kt)}}function $e(b,z,nt,K,et,wt){D!==null&&et.isNodeMaterial&&D.setObject(b,et),b.onBeforeRender(A,z,nt,K,et,wt),b.modelViewMatrix.multiplyMatrices(nt.matrixWorldInverse,b.matrixWorld),b.normalMatrix.getNormalMatrix(b.modelViewMatrix),et.onBeforeRender(A,z,nt,K,b,wt),et.transparent===!0&&et.side===os&&et.forceSinglePass===!1?(et.side=Ki,et.needsUpdate=!0,A.renderBufferDirect(nt,z,K,et,b,wt),et.side=lr,et.needsUpdate=!0,A.renderBufferDirect(nt,z,K,et,b,wt),et.side=os):A.renderBufferDirect(nt,z,K,et,b,wt),b.onAfterRender(A,z,nt,K,et,wt)}function ii(b){let z=0;for(let nt of b)nt.texture!==null&&z++;return z}function an(b,z,nt){z.isScene!==!0&&(z=qt);let K=Lt.get(b),et=E.state.lights,wt=E.state.shadowsArray,Ft=et.state.version,Tt=rt.getParameters(b,et.state,wt,z,nt,E.state.lightProbeGridArray),It=rt.getProgramCacheKey(Tt),kt=K.programs;K.environment=b.isMeshStandardMaterial||b.isMeshLambertMaterial||b.isMeshPhongMaterial?z.environment:null,K.fog=z.fog;let jt=b.isMeshStandardMaterial||b.isMeshLambertMaterial&&!b.envMap||b.isMeshPhongMaterial&&!b.envMap;K.envMap=P.get(b.envMap||K.environment,jt),K.envMapRotation=K.environment!==null&&b.envMap===null?z.environmentRotation:b.envMapRotation,kt===void 0&&(b.addEventListener("dispose",Mt),kt=new Map,K.programs=kt,K.programVariants=new Map);let ue=kt.get(It);if(ue!==void 0){if(K.currentProgram===ue&&K.lightsStateVersion===Ft)return Ve(b,Tt),ue}else Tt.uniforms=rt.getUniforms(b),D!==null&&b.isNodeMaterial&&D.build(b,nt,Tt),b.onBeforeCompile(Tt,A),ue=rt.acquireProgram(Tt,It),kt.set(It,ue),K.uniforms=Tt.uniforms;let Ot=K.uniforms;return(!b.isShaderMaterial&&!b.isRawShaderMaterial||b.clipping===!0)&&(Ot.clippingPlanes=O.uniform),Ve(b,Tt),K.needsLights=Gl(b),K.lightsStateVersion=Ft,K.needsLights&&(Ot.ambientLightColor.value=et.state.ambient,Ot.lightProbe.value=et.state.probe,Ot.sunLights.value=et.state.sun,Ot.sunLightShadows.value=et.state.sunShadow,Ot.directionalLights.value=et.state.directional,Ot.directionalLightShadows.value=et.state.directionalShadow,Ot.spotLights.value=et.state.spot,Ot.spotLightShadows.value=et.state.spotShadow,Ot.rectAreaLights.value=et.state.rectArea,Ot.ltc_1.value=et.state.rectAreaLTC1,Ot.ltc_2.value=et.state.rectAreaLTC2,Ot.pointLights.value=et.state.point,Ot.pointLightShadows.value=et.state.pointShadow,Ot.hemisphereLights.value=et.state.hemi,Ot.sunShadowMatrix.value=et.state.sunShadowMatrix,Ot.sunShadowCascade.value=et.state.sunShadowCascade,Ot.directionalShadowMatrix.value=et.state.directionalShadowMatrix,Ot.spotLightMatrix.value=et.state.spotLightMatrix,Ot.spotLightMap.value=et.state.spotLightMap,Ot.pointShadowMatrix.value=et.state.pointShadowMatrix),K.numLightProbeGrids=ii(E.state.lightProbeGridArray),K.currentProgram=ue,K.uniformsList=null,ue}function Kr(b,z,nt,K,et){let wt=Lt.get(b),Ft=wt.currentProgram.id+","+K+","+et,Tt=wt.programVariants.get(Ft);return Tt===void 0?(Tt=an(b,z,nt),wt.programVariants.set(Ft,Tt)):(wt.currentProgram=Tt,wt.uniformsList=null,wt.outputColorSpace=K,wt.toneMapping=et),Tt}function ni(b){if(b.uniformsList===null){let z=b.currentProgram.getUniforms();b.uniformsList=sa.seqWithValue(z.seq,b.uniforms)}return b.uniformsList}function Ve(b,z){let nt=Lt.get(b);nt.outputColorSpace=z.outputColorSpace,nt.batching=z.batching,nt.batchingColor=z.batchingColor,nt.instancing=z.instancing,nt.instancingColor=z.instancingColor,nt.instancingMorph=z.instancingMorph,nt.skinning=z.skinning,nt.morphTargets=z.morphTargets,nt.morphNormals=z.morphNormals,nt.morphColors=z.morphColors,nt.morphTargetsCount=z.morphTargetsCount,nt.numClippingPlanes=z.numClippingPlanes,nt.numIntersection=z.numClipIntersection,nt.vertexAlphas=z.vertexAlphas,nt.vertexTangents=z.vertexTangents,nt.toneMapping=z.toneMapping}function Sn(b,z,nt,K,et){z.isScene!==!0&&(z=qt),zt.resetTextureUnits();let wt=z.fog,Ft=K.isMeshStandardMaterial||K.isMeshLambertMaterial||K.isMeshPhongMaterial?z.environment:null,Tt=V===null?A.outputColorSpace:V.isXRRenderTarget===!0?V.texture.colorSpace:he.workingColorSpace,It=K.isMeshStandardMaterial||K.isMeshLambertMaterial&&!K.envMap||K.isMeshPhongMaterial&&!K.envMap,kt=P.get(K.envMap||Ft,It),jt=K.vertexColors===!0&&!!nt.attributes.color&&nt.attributes.color.itemSize===4,ue=!!nt.attributes.tangent&&(!!K.normalMap||K.anisotropy>0),Ot=!!nt.morphAttributes.position,fe=!!nt.morphAttributes.normal,Ke=!!nt.morphAttributes.color,Le=as;K.toneMapped&&(V===null||V.isXRRenderTarget===!0)&&(Le=A.toneMapping);let Re=nt.morphAttributes.position||nt.morphAttributes.normal||nt.morphAttributes.color,Ai=Re!==void 0?Re.length:0,Bt=Lt.get(K),Hi=E.state.lights;if(Jt===!0&&(it===!0||b!==C)){let Be=b===C&&K.id===F;O.setState(K,b,Be)}let ve=!1,pr=!1;K.version===Bt.__version?Bt.needsLights&&Bt.lightsStateVersion!==Hi.state.version||et.isBatchedMesh&&Bt.batching===!1||!et.isBatchedMesh&&Bt.batching===!0||et.isBatchedMesh&&Bt.batchingColor===!0&&et._colorsTexture===null||et.isBatchedMesh&&Bt.batchingColor===!1&&et._colorsTexture!==null||et.isInstancedMesh&&Bt.instancing===!1||!et.isInstancedMesh&&Bt.instancing===!0||et.isSkinnedMesh&&Bt.skinning===!1||!et.isSkinnedMesh&&Bt.skinning===!0||et.isInstancedMesh&&Bt.instancingColor===!0&&et.instanceColor===null||et.isInstancedMesh&&Bt.instancingColor===!1&&et.instanceColor!==null||et.isInstancedMesh&&Bt.instancingMorph===!0&&et.morphTexture===null||et.isInstancedMesh&&Bt.instancingMorph===!1&&et.morphTexture!==null||Bt.envMap!==kt||K.fog===!0&&Bt.fog!==wt||Bt.numClippingPlanes!==void 0&&(Bt.numClippingPlanes!==O.numPlanes||Bt.numIntersection!==O.numIntersection)||Bt.vertexAlphas!==jt||Bt.vertexTangents!==ue||Bt.morphTargets!==Ot||Bt.morphNormals!==fe||Bt.morphColors!==Ke||Bt.morphTargetsCount!==Ai||Bt.numLightProbeGrids!==ii(E.state.lightProbeGridArray)?ve=!0:(Bt.outputColorSpace!==Tt||Bt.toneMapping!==Le)&&(pr=!0):(ve=!0,Bt.__version=K.version);let Ci=Bt.currentProgram;(ve===!0||pr===!0)&&(Ci=pr===!0?Kr(K,z,et,Tt,Le):an(K,z,et),D&&K.isNodeMaterial&&D.onUpdateProgram(K,Ci,Bt));let Vl=!1,Os=!1,mr=!1,_e=Ci.getUniforms(),gi=Bt.uniforms;if(_t.useProgram(Ci.program)&&(Vl=!0,Os=!0,mr=!0),K.id!==F&&(F=K.id,Os=!0),Vl||C!==b){_t.buffers.depth.getReversed()&&b.reversedDepth!==!0&&(b._reversedDepth=!0,b.updateProjectionMatrix()),_e.setValue(H,"projectionMatrix",b.projectionMatrix),_e.setValue(H,"viewMatrix",b.matrixWorldInverse);let ci=_e.map.cameraPosition;ci!==void 0&&ci.setValue(H,ge.setFromMatrixPosition(b.matrixWorld)),Nt.logarithmicDepthBuffer&&_e.setValue(H,"logDepthBufFC",2/(Math.log(b.far+1)/Math.LN2)),(K.isMeshPhongMaterial||K.isMeshToonMaterial||K.isMeshLambertMaterial||K.isMeshBasicMaterial||K.isMeshStandardMaterial||K.isShaderMaterial)&&_e.setValue(H,"isOrthographic",b.isOrthographicCamera===!0),C!==b&&(C=b,Os=!0,mr=!0)}if(Bt.needsLights&&(Hi.state.sunShadowMap.length>0&&_e.setValue(H,"sunShadowMap",Hi.state.sunShadowMap,zt),Hi.state.directionalShadowMap.length>0&&_e.setValue(H,"directionalShadowMap",Hi.state.directionalShadowMap,zt),Hi.state.spotShadowMap.length>0&&_e.setValue(H,"spotShadowMap",Hi.state.spotShadowMap,zt),Hi.state.pointShadowMap.length>0&&_e.setValue(H,"pointShadowMap",Hi.state.pointShadowMap,zt)),et.isSkinnedMesh){_e.setOptional(H,et,"bindMatrix"),_e.setOptional(H,et,"bindMatrixInverse");let Be=et.skeleton;Be&&(Be.boneTexture===null&&Be.computeBoneTexture(),_e.setValue(H,"boneTexture",Be.boneTexture,zt))}et.isBatchedMesh&&(_e.setOptional(H,et,"batchingTexture"),_e.setValue(H,"batchingTexture",et._matricesTexture,zt),_e.setOptional(H,et,"batchingIdTexture"),_e.setValue(H,"batchingIdTexture",et._indirectTexture,zt),_e.setOptional(H,et,"batchingColorTexture"),et._colorsTexture!==null&&_e.setValue(H,"batchingColorTexture",et._colorsTexture,zt));let Ln=nt.morphAttributes;if((Ln.position!==void 0||Ln.normal!==void 0||Ln.color!==void 0)&&X.update(et,nt,Ci),(Os||Bt.receiveShadow!==et.receiveShadow)&&(Bt.receiveShadow=et.receiveShadow,_e.setValue(H,"receiveShadow",et.receiveShadow)),(K.isMeshStandardMaterial||K.isMeshLambertMaterial||K.isMeshPhongMaterial)&&K.envMap===null&&z.environment!==null&&(gi.envMapIntensity.value=z.environmentIntensity),gi.dfgLUT!==void 0&&(gi.dfgLUT.value=pw()),Os){if(_e.setValue(H,"toneMappingExposure",A.toneMappingExposure),Bt.needsLights&&fa(gi,mr),wt&&K.fog===!0&&xt.refreshFogUniforms(gi,wt),xt.refreshMaterialUniforms(gi,K,dt,yt,E.state.transmissionRenderTarget[b.id]),Bt.needsLights&&Bt.numLightProbeGrids>0){let Be=v,ci=0;for(let hs of E.state.lightProbeGridArray)hs.texture!==null&&(Be.textures[ci]=hs.texture,Be.min[ci]=hs.boundingBox.min,Be.max[ci]=hs.boundingBox.max,Be.resolution[ci]=hs.resolution,ci++);for(let hs in Be)Be[hs].length=ci;gi.probesSH.value=Be.textures,gi.probesMin.value=Be.min,gi.probesMax.value=Be.max,gi.probesResolution.value=Be.resolution}sa.upload(H,ni(Bt),gi,zt)}if(K.isShaderMaterial&&K.uniformsNeedUpdate===!0&&(sa.upload(H,ni(Bt),gi,zt),K.uniformsNeedUpdate=!1),K.isSpriteMaterial&&_e.setValue(H,"center",et.center),_e.setValue(H,"modelViewMatrix",et.modelViewMatrix),_e.setValue(H,"normalMatrix",et.normalMatrix),_e.setValue(H,"modelMatrix",et.matrixWorld),K.uniformsGroups!==void 0){let Be=K.uniformsGroups;for(let ci=0,hs=Be.length;ci<hs;ci++){let Ap=Be[ci];ot.update(Ap,Ci),ot.bind(Ap,Ci)}}return Ci}function fa(b,z){b.ambientLightColor.needsUpdate=z,b.lightProbe.needsUpdate=z,b.sunLights.needsUpdate=z,b.sunLightShadows.needsUpdate=z,b.directionalLights.needsUpdate=z,b.directionalLightShadows.needsUpdate=z,b.pointLights.needsUpdate=z,b.pointLightShadows.needsUpdate=z,b.spotLights.needsUpdate=z,b.spotLightShadows.needsUpdate=z,b.rectAreaLights.needsUpdate=z,b.hemisphereLights.needsUpdate=z}function Gl(b){return b.isMeshLambertMaterial||b.isMeshToonMaterial||b.isMeshPhongMaterial||b.isMeshStandardMaterial||b.isShadowMaterial||b.isShaderMaterial&&b.lights===!0}this.getActiveCubeFace=function(){return B},this.getActiveMipmapLevel=function(){return N},this.getRenderTarget=function(){return V},this.setRenderTargetTextures=function(b,z,nt){let K=Lt.get(b);K.__autoAllocateDepthBuffer=b.resolveDepthBuffer===!1,K.__autoAllocateDepthBuffer===!1&&(K.__useRenderToTexture=!1),Lt.get(b.texture).__webglTexture=z,Lt.get(b.depthTexture).__webglTexture=K.__autoAllocateDepthBuffer?void 0:nt,K.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(b,z){let nt=Lt.get(b);nt.__webglFramebuffer=z,nt.__useDefaultFramebuffer=z===void 0},this.setRenderTarget=function(b,z=0,nt=0){V=b,B=z,N=nt;let K=null,et=!1,wt=!1;if(b){let Tt=Lt.get(b);if(Tt.__useDefaultFramebuffer!==void 0){_t.bindFramebuffer(H.FRAMEBUFFER,Tt.__webglFramebuffer),Z.copy(b.viewport),lt.copy(b.scissor),vt=b.scissorTest,_t.viewport(Z),_t.scissor(lt),_t.setScissorTest(vt),F=-1;return}else if(Tt.__webglFramebuffer===void 0)zt.setupRenderTarget(b);else if(Tt.__hasExternalTextures)zt.rebindTextures(b,Lt.get(b.texture).__webglTexture,Lt.get(b.depthTexture).__webglTexture);else if(b.depthBuffer){let jt=b.depthTexture;if(Tt.__boundDepthTexture!==jt){if(jt!==null&&Lt.has(jt)&&(b.width!==jt.image.width||b.height!==jt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");zt.setupDepthRenderbuffer(b)}}let It=b.texture;(It.isData3DTexture||It.isDataArrayTexture||It.isCompressedArrayTexture)&&(wt=!0);let kt=Lt.get(b).__webglFramebuffer;b.isWebGLCubeRenderTarget?(Array.isArray(kt[z])?K=kt[z][nt]:K=kt[z],et=!0):b.samples>0&&zt.useMultisampledRTT(b)===!1?K=Lt.get(b).__webglMultisampledFramebuffer:Array.isArray(kt)?K=kt[nt]:K=kt,Z.copy(b.viewport),lt.copy(b.scissor),vt=b.scissorTest}else Z.copy(Et).multiplyScalar(dt).floor(),lt.copy(Pt).multiplyScalar(dt).floor(),vt=Rt;if(nt!==0&&(K=W),_t.bindFramebuffer(H.FRAMEBUFFER,K)&&_t.drawBuffers(b,K),_t.viewport(Z),_t.scissor(lt),_t.setScissorTest(vt),et){let Tt=Lt.get(b.texture);H.framebufferTexture2D(H.FRAMEBUFFER,H.COLOR_ATTACHMENT0,H.TEXTURE_CUBE_MAP_POSITIVE_X+z,Tt.__webglTexture,nt)}else if(wt){let Tt=z;for(let It=0;It<b.textures.length;It++){let kt=Lt.get(b.textures[It]);H.framebufferTextureLayer(H.FRAMEBUFFER,H.COLOR_ATTACHMENT0+It,kt.__webglTexture,nt,Tt)}}else if(b!==null&&nt!==0){let Tt=Lt.get(b.texture);H.framebufferTexture2D(H.FRAMEBUFFER,H.COLOR_ATTACHMENT0,H.TEXTURE_2D,Tt.__webglTexture,nt)}F=-1};function Fs(b){let z=Lt.get(b);return(z.__readFormat!==b.format||z.__readType!==b.type)&&(z.__readFormat=b.format,z.__readType=b.type,z.__formatReadable=Nt.textureFormatReadable(b.format),z.__typeReadable=Nt.textureTypeReadable(b.type)),z}this.readRenderTargetPixels=function(b,z,nt,K,et,wt,Ft,Tt=0){if(!(b&&b.isWebGLRenderTarget)){Xt("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let It=Lt.get(b).__webglFramebuffer;if(b.isWebGLCubeRenderTarget&&Ft!==void 0&&(It=It[Ft],Array.isArray(It)&&(It=It[0])),It){_t.bindFramebuffer(H.FRAMEBUFFER,It);try{let kt=b.textures[Tt],jt=kt.format,ue=kt.type;b.textures.length>1&&H.readBuffer(H.COLOR_ATTACHMENT0+Tt);let Ot=Fs(kt);if(Ot.__formatReadable===!1){Xt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(Ot.__typeReadable===!1){Xt("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}z>=0&&z<=b.width-K&&nt>=0&&nt<=b.height-et&&H.readPixels(z,nt,K,et,ct.convert(jt),ct.convert(ue),wt)}finally{let kt=V!==null?Lt.get(V).__webglFramebuffer:null;_t.bindFramebuffer(H.FRAMEBUFFER,kt)}}},this.readRenderTargetPixelsAsync=async function(b,z,nt,K,et,wt,Ft,Tt=0){if(!(b&&b.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let It=Lt.get(b).__webglFramebuffer;if(b.isWebGLCubeRenderTarget&&Ft!==void 0&&(It=It[Ft],Array.isArray(It)&&(It=It[0])),It)if(z>=0&&z<=b.width-K&&nt>=0&&nt<=b.height-et){_t.bindFramebuffer(H.FRAMEBUFFER,It);let kt=b.textures[Tt],jt=kt.format,ue=kt.type;b.textures.length>1&&H.readBuffer(H.COLOR_ATTACHMENT0+Tt);let Ot=Fs(kt);if(Ot.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(Ot.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let fe=H.createBuffer();H.bindBuffer(H.PIXEL_PACK_BUFFER,fe),H.bufferData(H.PIXEL_PACK_BUFFER,wt.byteLength,H.STREAM_READ),H.readPixels(z,nt,K,et,ct.convert(jt),ct.convert(ue),0),H.bindBuffer(H.PIXEL_PACK_BUFFER,null);let Ke=V!==null?Lt.get(V).__webglFramebuffer:null;_t.bindFramebuffer(H.FRAMEBUFFER,Ke);let Le=H.fenceSync(H.SYNC_GPU_COMMANDS_COMPLETE,0);return H.flush(),await k_(H,Le,4),H.bindBuffer(H.PIXEL_PACK_BUFFER,fe),H.getBufferSubData(H.PIXEL_PACK_BUFFER,0,wt),H.bindBuffer(H.PIXEL_PACK_BUFFER,null),H.deleteBuffer(fe),H.deleteSync(Le),wt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(b,z=null,nt=0){let K=Math.pow(2,-nt),et=Math.floor(b.image.width*K),wt=Math.floor(b.image.height*K),Ft=z!==null?z.x:0,Tt=z!==null?z.y:0;zt.setTexture2D(b,0),H.copyTexSubImage2D(H.TEXTURE_2D,nt,0,0,Ft,Tt,et,wt),_t.unbindTexture()},this.copyTextureToTexture=function(b,z,nt=null,K=null,et=0,wt=0){let Ft,Tt,It,kt,jt,ue,Ot,fe,Ke,Le=b.isCompressedTexture?b.mipmaps[wt]:b.image;if(nt!==null)Ft=nt.max.x-nt.min.x,Tt=nt.max.y-nt.min.y,It=nt.isBox3?nt.max.z-nt.min.z:1,kt=nt.min.x,jt=nt.min.y,ue=nt.isBox3?nt.min.z:0;else{let _e=Math.pow(2,-et);Ft=Math.floor(Le.width*_e),Tt=Math.floor(Le.height*_e),b.isDataArrayTexture?It=Le.depth:b.isData3DTexture?It=Math.floor(Le.depth*_e):It=1,kt=0,jt=0,ue=0}K!==null?(Ot=K.x,fe=K.y,Ke=K.z):(Ot=0,fe=0,Ke=0);let Re=ct.convert(z.format),Ai=ct.convert(z.type),Bt;z.isData3DTexture?(zt.setTexture3D(z,0),Bt=H.TEXTURE_3D):z.isDataArrayTexture||z.isCompressedArrayTexture?(zt.setTexture2DArray(z,0),Bt=H.TEXTURE_2D_ARRAY):(zt.setTexture2D(z,0),Bt=H.TEXTURE_2D),_t.activeTexture(H.TEXTURE0),_t.pixelStorei(H.UNPACK_FLIP_Y_WEBGL,z.flipY),_t.pixelStorei(H.UNPACK_PREMULTIPLY_ALPHA_WEBGL,z.premultiplyAlpha),_t.pixelStorei(H.UNPACK_ALIGNMENT,z.unpackAlignment);let Hi=_t.getParameter(H.UNPACK_ROW_LENGTH),ve=_t.getParameter(H.UNPACK_IMAGE_HEIGHT),pr=_t.getParameter(H.UNPACK_SKIP_PIXELS),Ci=_t.getParameter(H.UNPACK_SKIP_ROWS),Vl=_t.getParameter(H.UNPACK_SKIP_IMAGES);_t.pixelStorei(H.UNPACK_ROW_LENGTH,Le.width),_t.pixelStorei(H.UNPACK_IMAGE_HEIGHT,Le.height),_t.pixelStorei(H.UNPACK_SKIP_PIXELS,kt),_t.pixelStorei(H.UNPACK_SKIP_ROWS,jt),_t.pixelStorei(H.UNPACK_SKIP_IMAGES,ue);let Os=b.isDataArrayTexture||b.isData3DTexture,mr=z.isDataArrayTexture||z.isData3DTexture;if(b.isDepthTexture){let _e=Lt.get(b),gi=Lt.get(z),Ln=Lt.get(_e.__renderTarget),Be=Lt.get(gi.__renderTarget);_t.bindFramebuffer(H.READ_FRAMEBUFFER,Ln.__webglFramebuffer),_t.bindFramebuffer(H.DRAW_FRAMEBUFFER,Be.__webglFramebuffer);for(let ci=0;ci<It;ci++)Os&&(H.framebufferTextureLayer(H.READ_FRAMEBUFFER,H.COLOR_ATTACHMENT0,Lt.get(b).__webglTexture,et,ue+ci),H.framebufferTextureLayer(H.DRAW_FRAMEBUFFER,H.COLOR_ATTACHMENT0,Lt.get(z).__webglTexture,wt,Ke+ci)),H.blitFramebuffer(kt,jt,kt+Ft,jt+Tt,Ot,fe,Ot+Ft,fe+Tt,H.DEPTH_BUFFER_BIT,H.NEAREST);_t.bindFramebuffer(H.READ_FRAMEBUFFER,null),_t.bindFramebuffer(H.DRAW_FRAMEBUFFER,null)}else if(et!==0||b.isRenderTargetTexture||Lt.has(b)){let _e=Lt.get(b),gi=Lt.get(z);_t.bindFramebuffer(H.READ_FRAMEBUFFER,I),_t.bindFramebuffer(H.DRAW_FRAMEBUFFER,G);for(let Ln=0;Ln<It;Ln++)Os?H.framebufferTextureLayer(H.READ_FRAMEBUFFER,H.COLOR_ATTACHMENT0,_e.__webglTexture,et,ue+Ln):H.framebufferTexture2D(H.READ_FRAMEBUFFER,H.COLOR_ATTACHMENT0,H.TEXTURE_2D,_e.__webglTexture,et),mr?H.framebufferTextureLayer(H.DRAW_FRAMEBUFFER,H.COLOR_ATTACHMENT0,gi.__webglTexture,wt,Ke+Ln):H.framebufferTexture2D(H.DRAW_FRAMEBUFFER,H.COLOR_ATTACHMENT0,H.TEXTURE_2D,gi.__webglTexture,wt),et!==0?H.blitFramebuffer(kt,jt,kt+Ft,jt+Tt,Ot,fe,Ot+Ft,fe+Tt,H.COLOR_BUFFER_BIT,H.NEAREST):mr?H.copyTexSubImage3D(Bt,wt,Ot,fe,Ke+Ln,kt,jt,Ft,Tt):H.copyTexSubImage2D(Bt,wt,Ot,fe,kt,jt,Ft,Tt);_t.bindFramebuffer(H.READ_FRAMEBUFFER,null),_t.bindFramebuffer(H.DRAW_FRAMEBUFFER,null)}else mr?b.isDataTexture||b.isData3DTexture?H.texSubImage3D(Bt,wt,Ot,fe,Ke,Ft,Tt,It,Re,Ai,Le.data):z.isCompressedArrayTexture?H.compressedTexSubImage3D(Bt,wt,Ot,fe,Ke,Ft,Tt,It,Re,Le.data):H.texSubImage3D(Bt,wt,Ot,fe,Ke,Ft,Tt,It,Re,Ai,Le):b.isDataTexture?H.texSubImage2D(H.TEXTURE_2D,wt,Ot,fe,Ft,Tt,Re,Ai,Le.data):b.isCompressedTexture?H.compressedTexSubImage2D(H.TEXTURE_2D,wt,Ot,fe,Le.width,Le.height,Re,Le.data):H.texSubImage2D(H.TEXTURE_2D,wt,Ot,fe,Ft,Tt,Re,Ai,Le);_t.pixelStorei(H.UNPACK_ROW_LENGTH,Hi),_t.pixelStorei(H.UNPACK_IMAGE_HEIGHT,ve),_t.pixelStorei(H.UNPACK_SKIP_PIXELS,pr),_t.pixelStorei(H.UNPACK_SKIP_ROWS,Ci),_t.pixelStorei(H.UNPACK_SKIP_IMAGES,Vl),wt===0&&z.generateMipmaps===!0&&z.mipmapsAutoUpdate===!0&&H.generateMipmap(Bt),_t.unbindTexture()},this.initRenderTarget=function(b){Lt.get(b).__webglFramebuffer===void 0&&zt.setupRenderTarget(b)},this.initTexture=function(b){b.isCubeTexture?zt.setTextureCube(b,0):b.isData3DTexture?zt.setTexture3D(b,0):b.isDataArrayTexture||b.isCompressedArrayTexture?zt.setTexture2DArray(b,0):zt.setTexture2D(b,0),_t.unbindTexture()},this.resetState=function(){B=0,N=0,V=null,_t.reset(),pt.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Rn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=he._getDrawingBufferColorSpace(t),e.unpackColorSpace=he._getUnpackColorSpace()}};var aa={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};var yn=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}},mw=new Wr(-1,1,1,-1,0,1),yp=class extends Mi{constructor(){super(),this.setAttribute("position",new di([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new di([0,2,0,0,2,0],2))}},gw=new yp,ur=class{constructor(t){this._mesh=new De(gw,t)}dispose(){this._mesh.geometry.dispose()}render(t){t.render(this._mesh,mw)}get material(){return this._mesh.material}set material(t){this._mesh.material=t}};var Pu=class extends yn{constructor(t,e="tDiffuse"){super(),this.textureID=e,this.uniforms=null,this.material=null,t instanceof Je?(this.uniforms=t.uniforms,this.material=t):t&&(this.uniforms=Us.clone(t.uniforms),this.material=new Je({name:t.name!==void 0?t.name:"unspecified",defines:Object.assign({},t.defines),uniforms:this.uniforms,vertexShader:t.vertexShader,fragmentShader:t.fragmentShader})),this._fsQuad=new ur(this.material)}render(t,e,i){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=i.texture),this._fsQuad.material=this.material,this.renderToScreen?(t.setRenderTarget(null),this._fsQuad.render(t)):(t.setRenderTarget(e),this.clear&&t.clear(t.autoClearColor,t.autoClearDepth,t.autoClearStencil),this._fsQuad.render(t))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var Ul=class extends yn{constructor(t,e){super(),this.scene=t,this.camera=e,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(t,e,i){let n=t.getContext(),r=t.state;r.buffers.color.setMask(!1),r.buffers.depth.setMask(!1),r.buffers.color.setLocked(!0),r.buffers.depth.setLocked(!0);let o,a;this.inverse?(o=0,a=1):(o=1,a=0),r.buffers.stencil.setTest(!0),r.buffers.stencil.setOp(n.REPLACE,n.REPLACE,n.REPLACE),r.buffers.stencil.setFunc(n.ALWAYS,o,4294967295),r.buffers.stencil.setClear(a),r.buffers.stencil.setLocked(!0),t.setRenderTarget(i),this.clear&&t.clear(),t.render(this.scene,this.camera),t.setRenderTarget(e),this.clear&&t.clear(),t.render(this.scene,this.camera),r.buffers.color.setLocked(!1),r.buffers.depth.setLocked(!1),r.buffers.color.setMask(!0),r.buffers.depth.setMask(!0),r.buffers.stencil.setLocked(!1),r.buffers.stencil.setFunc(n.EQUAL,1,4294967295),r.buffers.stencil.setOp(n.KEEP,n.KEEP,n.KEEP),r.buffers.stencil.setLocked(!0)}},Iu=class extends yn{constructor(){super(),this.needsSwap=!1}render(t){t.state.buffers.stencil.setLocked(!1),t.state.buffers.stencil.setTest(!1)}};var Lu=class{constructor(t,e){if(this.renderer=t,this._pixelRatio=t.getPixelRatio(),e===void 0){let i=t.getSize(new Ht);this._width=i.width,this._height=i.height,e=new oi(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:bi}),e.texture.name="EffectComposer.rt1"}else this._width=e.width,this._height=e.height;this.renderTarget1=e,this.renderTarget2=e.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new Pu(aa),this.copyPass.material.blending=Is,this.timer=new gl}swapBuffers(){let t=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=t}addPass(t){this.passes.push(t),t.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(t,e){this.passes.splice(e,0,t),t.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(t){let e=this.passes.indexOf(t);e!==-1&&this.passes.splice(e,1)}isLastEnabledPass(t){for(let e=t+1;e<this.passes.length;e++)if(this.passes[e].enabled)return!1;return!0}render(t){this.timer.update(),t===void 0&&(t=this.timer.getDelta());let e=this.renderer.getRenderTarget(),i=!1;for(let n=0,r=this.passes.length;n<r;n++){let o=this.passes[n];if(o.enabled!==!1){if(o.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(n),o.render(this.renderer,this.writeBuffer,this.readBuffer,t,i),o.needsSwap){if(i){let a=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(a.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,t),l.setFunc(a.EQUAL,1,4294967295)}this.swapBuffers()}Ul!==void 0&&(o instanceof Ul?i=!0:o instanceof Iu&&(i=!1))}}this.renderer.setRenderTarget(e)}reset(t){if(t===void 0){let e=this.renderer.getSize(new Ht);this._pixelRatio=this.renderer.getPixelRatio(),this._width=e.width,this._height=e.height,t=this.renderTarget1.clone(),t.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=t,this.renderTarget2=t.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(t,e){this._width=t,this._height=e;let i=this._width*this._pixelRatio,n=this._height*this._pixelRatio;this.renderTarget1.setSize(i,n),this.renderTarget2.setSize(i,n);for(let r=0;r<this.passes.length;r++)this.passes[r].setSize(i,n)}setPixelRatio(t){this._pixelRatio=t,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}};var Du=class extends yn{constructor(t,e,i=null,n=null,r=null){super(),this.scene=t,this.camera=e,this.overrideMaterial=i,this.clearColor=n,this.clearAlpha=r,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new Zt}render(t,e,i){let n=t.autoClear;t.autoClear=!1;let r,o;this.overrideMaterial!==null&&(o=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(t.getClearColor(this._oldClearColor),t.setClearColor(this.clearColor,t.getClearAlpha())),this.clearAlpha!==null&&(r=t.getClearAlpha(),t.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&t.clearDepth(),t.setRenderTarget(this.renderToScreen?null:i),this.clear===!0&&t.clear(t.autoClearColor,t.autoClearDepth,t.autoClearStencil),t.render(this.scene,this.camera),this.clearColor!==null&&t.setClearColor(this._oldClearColor),this.clearAlpha!==null&&t.setClearAlpha(r),this.overrideMaterial!==null&&(this.scene.overrideMaterial=o),t.autoClear=n}};var C0={name:"LuminosityHighPassShader",uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new Zt(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};var la=class s extends yn{constructor(t,e=1,i,n){super(),this.strength=e,this.radius=i,this.threshold=n,this.resolution=t!==void 0?new Ht(t.x,t.y):new Ht(256,256),this.clearColor=new Zt(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);this.renderTargetBright=new oi(r,o,{type:bi,depthBuffer:!1}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){let d=new oi(r,o,{type:bi,depthBuffer:!1});d.texture.name="UnrealBloomPass.h"+h,d.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(d);let f=new oi(r,o,{type:bi,depthBuffer:!1});f.texture.name="UnrealBloomPass.v"+h,f.texture.generateMipmaps=!1,this.renderTargetsVertical.push(f),r=Math.round(r/2),o=Math.round(o/2)}let a=C0;this.highPassUniforms=Us.clone(a.uniforms),this.highPassUniforms.luminosityThreshold.value=n,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new Je({uniforms:this.highPassUniforms,vertexShader:a.vertexShader,fragmentShader:a.fragmentShader}),this.separableBlurMaterials=[];let l=[6,10,14,18,22];r=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new Ht(1/r,1/o),r=Math.round(r/2),o=Math.round(o/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=e,this.compositeMaterial.uniforms.bloomRadius.value=.1;let c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new tt(1,1,1),new tt(1,1,1),new tt(1,1,1),new tt(1,1,1),new tt(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=Us.clone(aa.uniforms),this.blendMaterial=new Je({uniforms:this.copyUniforms,vertexShader:aa.vertexShader,fragmentShader:aa.fragmentShader,premultipliedAlpha:!0,blending:cr,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new Zt,this._oldClearAlpha=1,this._basic=new kn,this._fsQuad=new ur(null)}dispose(){for(let t=0;t<this.renderTargetsHorizontal.length;t++)this.renderTargetsHorizontal[t].dispose();for(let t=0;t<this.renderTargetsVertical.length;t++)this.renderTargetsVertical[t].dispose();this.renderTargetBright.dispose();for(let t=0;t<this.separableBlurMaterials.length;t++)this.separableBlurMaterials[t].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(t,e){let i=Math.round(t/2),n=Math.round(e/2);this.renderTargetBright.setSize(i,n);for(let r=0;r<this.nMips;r++)this.renderTargetsHorizontal[r].setSize(i,n),this.renderTargetsVertical[r].setSize(i,n),this.separableBlurMaterials[r].uniforms.invSize.value=new Ht(1/i,1/n),i=Math.round(i/2),n=Math.round(n/2)}render(t,e,i,n,r){t.getClearColor(this._oldClearColor),this._oldClearAlpha=t.getClearAlpha();let o=t.autoClear;t.autoClear=!1,t.setClearColor(this.clearColor,0),r&&t.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=i.texture,t.setRenderTarget(null),t.clear(),this._fsQuad.render(t)),this.highPassUniforms.tDiffuse.value=i.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,t.setRenderTarget(this.renderTargetBright),t.clear(),this._fsQuad.render(t);let a=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=a.texture,this.separableBlurMaterials[l].uniforms.direction.value=s.BlurDirectionX,t.setRenderTarget(this.renderTargetsHorizontal[l]),t.clear(),this._fsQuad.render(t),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=s.BlurDirectionY,t.setRenderTarget(this.renderTargetsVertical[l]),t.clear(),this._fsQuad.render(t),a=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,t.setRenderTarget(this.renderTargetsHorizontal[0]),t.clear(),this._fsQuad.render(t),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,r&&t.state.buffers.stencil.setTest(!0),this.renderToScreen?(t.setRenderTarget(null),this._fsQuad.render(t)):(t.setRenderTarget(i),this._fsQuad.render(t)),t.setClearColor(this._oldClearColor,this._oldClearAlpha),t.autoClear=o}_getSeparableBlurMaterial(t){let e=[],i=t/3;for(let o=0;o<t;o++)e.push(.39894*Math.exp(-.5*o*o/(i*i))/i);let n=[],r=[];for(let o=1;o<t;o+=2){let a=e[o],l=o+1<t?e[o+1]:0,c=a+l;n.push((o*a+(o+1)*l)/c),r.push(c)}return new Je({defines:{KERNEL_PAIRS:n.length},uniforms:{colorTexture:{value:null},invSize:{value:new Ht(.5,.5)},direction:{value:new Ht(.5,.5)},centerWeight:{value:e[0]},gaussianOffsets:{value:n},gaussianWeights:{value:r}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				#include <common>

				varying vec2 vUv;

				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float centerWeight;
				uniform float gaussianOffsets[KERNEL_PAIRS];
				uniform float gaussianWeights[KERNEL_PAIRS];

				void main() {

					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * centerWeight;

					for ( int i = 0; i < KERNEL_PAIRS; i ++ ) {

						vec2 uvOffset = direction * invSize * gaussianOffsets[ i ];
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += ( sample1 + sample2 ) * gaussianWeights[ i ];

					}

					gl_FragColor = vec4( diffuseSum, 1.0 );

				}`})}_getCompositeMaterial(t){return new Je({defines:{NUM_MIPS:t},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				varying vec2 vUv;

				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor( const in float factor ) {

					float mirrorFactor = 1.2 - factor;
					return mix( factor, mirrorFactor, bloomRadius );

				}

				void main() {

					// 3.0 for backwards compatibility with previous alpha-based intensity
					vec3 bloom = 3.0 * bloomStrength * (
						lerpBloomFactor( bloomFactors[ 0 ] ) * bloomTintColors[ 0 ] * texture2D( blurTexture1, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 1 ] ) * bloomTintColors[ 1 ] * texture2D( blurTexture2, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 2 ] ) * bloomTintColors[ 2 ] * texture2D( blurTexture3, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 3 ] ) * bloomTintColors[ 3 ] * texture2D( blurTexture4, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 4 ] ) * bloomTintColors[ 4 ] * texture2D( blurTexture5, vUv ).rgb
					);

					float bloomAlpha = max( bloom.r, max( bloom.g, bloom.b ) );
					gl_FragColor = vec4( bloom, bloomAlpha );

				}`})}};la.BlurDirectionX=new Ht(1,0);la.BlurDirectionY=new Ht(0,1);var Fl={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#elif defined( CUSTOM_TONE_MAPPING )

				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};var Nu=class extends yn{constructor(){super(),this.isOutputPass=!0,this.uniforms=Us.clone(Fl.uniforms),this.material=new Jo({name:Fl.name,uniforms:this.uniforms,vertexShader:Fl.vertexShader,fragmentShader:Fl.fragmentShader}),this._fsQuad=new ur(this.material),this._outputColorSpace=null,this._toneMapping=null}render(t,e,i){this.uniforms.tDiffuse.value=i.texture,this.uniforms.toneMappingExposure.value=t.toneMappingExposure,(this._outputColorSpace!==t.outputColorSpace||this._toneMapping!==t.toneMapping)&&(this._outputColorSpace=t.outputColorSpace,this._toneMapping=t.toneMapping,this.material.defines={},he.getTransfer(this._outputColorSpace)===xe&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===xl?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===vl?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===yl?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Ls?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Ml?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===bl?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===Sl&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(t.setRenderTarget(null),this._fsQuad.render(t)):(t.setRenderTarget(e),this.clear&&t.clear(t.autoClearColor,t.autoClearDepth,t.autoClearStencil),this._fsQuad.render(t))}dispose(){this.material.dispose(),this._fsQuad.dispose()}};var ca=2048,Ol=1024,Bl=2e3,Uu=1e3;function R0({root:s,canvas:t,pathsUrl:e,woodUrl:i,reduced:n,hud:r}){let o;try{o=new ra({canvas:t,antialias:!0,powerPreference:"high-performance"})}catch{return null}let a=matchMedia("(max-width: 760px)").matches;o.setPixelRatio(Math.min(devicePixelRatio,a?1.25:1.5)),o.outputColorSpace=qe,o.toneMapping=Ls,o.toneMappingExposure=.95;let l=new kr;l.background=new Zt(723981);let c=new yi(30,2,1,100),h=document.createElement("canvas");h.width=ca,h.height=Ol;let d=h.getContext("2d");d.fillStyle="#000",d.fillRect(0,0,ca,Ol);let f=document.createElement("canvas");f.width=ca/2,f.height=Ol/2;let u=f.getContext("2d");u.fillStyle="#000",u.fillRect(0,0,ca/2,Ol/2);let m=new _n(h),_=new _n(f);[m,_].forEach(O=>{O.colorSpace=vn,O.generateMipmaps=!1,O.minFilter=Si});let p=new Vr().load(i,()=>{_t=2});p.colorSpace=qe,p.anisotropy=o.capabilities.getMaxAnisotropy();let g=new Je({uniforms:{wood:{value:p},burnT:{value:m},heatT:{value:_},head:{value:new Ht(-1,-1)},power:{value:0},time:{value:0}},vertexShader:"varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",fragmentShader:`
      uniform sampler2D wood, burnT, heatT; uniform vec2 head; uniform float power, time; varying vec2 vUv;
      void main(){
        vec2 uv = vUv; vec2 tuv = uv;
        vec3 w = texture2D(wood, uv).rgb;
        float b = texture2D(burnT, tuv).r;
        float h = texture2D(heatT, tuv).r;
        // Rand der Platte etwas dunkler (Holzkante), leichte Licht-Kuppel
        float edge = smoothstep(0., .012, uv.x)*smoothstep(0., .012, 1.-uv.x)*smoothstep(0., .024, uv.y)*smoothstep(0., .024, 1.-uv.y);
        float dome = .86 - .3*length((uv-vec2(.45,.6))*vec2(1.,.8));
        vec3 col = w * mix(.55, 1., edge) * dome;
        // verkohlt: dunkelbraun mit schwarzem Kern
        vec3 charC = mix(vec3(.36,.2,.1), vec3(.07,.035,.02), smoothstep(.35, .95, b));
        col = mix(col, charC, smoothstep(.02, .6, b));
        // Hitze: Glut
        vec3 glow = vec3(1.,.32,.06)*h*1.5 + vec3(1.,.8,.5)*pow(h,4.)*2.5;
        // Brennfleck unter dem Kopf
        vec2 d = (uv-head)*vec2(2.,1.);
        float spot = exp(-dot(d,d)*90000.)*power;
        col += glow + vec3(1.,.9,.75)*spot*7. + vec3(1.,.4,.1)*exp(-dot(d,d)*4000.)*power*.5;
        gl_FragColor = vec4(col, 1.);
      }`}),y=new De(new Gn(2,1,1,1),g);l.add(y);let w=new kn({color:7031340}),v=new De(new rs(2,1,.03),[w,w,w,w,new kn({color:0}),w]);v.position.z=-.0155,l.add(v);let T=document.createElement("canvas");T.width=T.height=128;let E=T.getContext("2d"),x=E.createRadialGradient(64,64,10,64,64,64);x.addColorStop(0,"rgba(0,0,0,.85)"),x.addColorStop(1,"rgba(0,0,0,0)"),E.fillStyle=x,E.fillRect(0,0,128,128);let S=new De(new Gn(2.7,1.6),new kn({map:new _n(T),transparent:!0,depthWrite:!1}));S.position.z=-.06,l.add(S);let L=new De(new Hn(.0016,.0016,1,6,1,!0),new kn({color:16742954,transparent:!0,opacity:0,blending:cr,depthWrite:!1}));L.rotation.x=Math.PI/2,l.add(L);let A=500,U=new Float32Array(A*3),D=new Float32Array(A*3),W=new Float32Array(A),I=new Mi;I.setAttribute("position",new Bi(U,3)),I.setAttribute("life",new Bi(W,1));let G=new Je({transparent:!0,depthWrite:!1,blending:cr,uniforms:{px:{value:o.getPixelRatio()}},vertexShader:`attribute float life; varying float vL; uniform float px;
      void main(){ vL=life; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=(2.+life*5.)*px*(2.2/-mv.z); gl_Position=projectionMatrix*mv; }`,fragmentShader:`varying float vL; void main(){ if(vL<=0.) discard; vec2 c=gl_PointCoord-.5; float a=smoothstep(.5,.0,length(c));
      gl_FragColor=vec4(vec3(1.,.55+vL*.4,.2+vL*.5)*a*vL*1.8, a*vL); }`});l.add(new Gr(I,G));let B=0;function N(O,j,R){for(let X=0;X<R;X++){let Y=B=(B+1)%A;U[Y*3]=O,U[Y*3+1]=j,U[Y*3+2]=.002;let ht=Math.random()*Math.PI*2,ct=.15+Math.random()*.5;D[Y*3]=Math.cos(ht)*ct,D[Y*3+1]=Math.sin(ht)*ct,D[Y*3+2]=.3+Math.random()*.8,W[Y]=.6+Math.random()*.4}}let V=document.createElement("canvas");V.width=V.height=64;let F=V.getContext("2d"),C=F.createRadialGradient(32,32,0,32,32,32);C.addColorStop(0,"rgba(200,190,180,.5)"),C.addColorStop(1,"rgba(200,190,180,0)"),F.fillStyle=C,F.fillRect(0,0,64,64);let Z=new _n(V),lt=[];for(let O=0;O<40;O++){let j=new ll(new Yo({map:Z,transparent:!0,opacity:0,depthWrite:!1}));j.userData={life:0},l.add(j),lt.push(j)}let vt=0;function k(O,j){let R=lt[vt=(vt+1)%lt.length];R.position.set(O,j,.01),R.scale.setScalar(.03),R.userData.life=1,R.userData.v=new tt((Math.random()-.5)*.03,(Math.random()-.2)*.03,.12+Math.random()*.08)}let at=new Lu(o);at.addPass(new Du(l,c));let gt=new la(new Ht(512,256),.9,.5,.9);at.addPass(gt),at.addPass(new Nu);let yt=0,dt=0,At=2.25;function Gt(){let O=s.getBoundingClientRect();yt=O.width,dt=O.height,o.setSize(yt,dt,!1),at.setSize(yt,dt),c.aspect=yt/dt;let j=yt/dt<1.1;At=j?2.1:2.6;let R=c.fov*Math.PI/180,X=At/2/Math.tan(R/2)/c.aspect,Y=(j?1.25:1.4)/2/Math.tan(R/2);Et=j?X:Math.max(X,Y);let ht=j?dt*.14:dt*.085;c.setViewOffset(yt,dt,0,ht,yt,dt),c.updateProjectionMatrix(),_t=2}let Et=4,Pt=[],Rt=0,bt=0,Vt=0,Jt=0,it=a?11e3:15e3;fetch(e).then(O=>O.json()).then(O=>{for(let j of O.l){for(let R of j.o)for(let X=2;X<R.length;X+=2)Pt.push($t(R[X-2],R[X-1],R[X],R[X+1],2.6,1));for(let R of j.h)Pt.push($t(R[0],R[1],R[2],R[3],6.4,0))}for(let j of O.k||[])for(let R=2;R<j.length;R+=2)Pt.push($t(j[R-2],j[R-1],j[R],j[R+1],16,1));if(Rt=Pt.reduce((j,R)=>j+R.len,0),n){for(;Vt<Pt.length;)se(Pt[Vt++],0,1,!1);m.needsUpdate=!0,qt=!1,_t=2,r&&r(1)}});function $t(O,j,R,X,Y,ht){return{x0:O,y0:j,x1:R,y1:X,w:Y,o:ht,len:Math.hypot(R-O,X-j)}}let ge=ca/Bl;function se(O,j,R,X){let Y=O.x0+(O.x1-O.x0)*j,ht=O.y0+(O.y1-O.y0)*j,ct=O.x0+(O.x1-O.x0)*R,pt=O.y0+(O.y1-O.y0)*R;return d.strokeStyle=O.o?"rgba(255,0,0,.95)":"rgba(235,0,0,.82)",d.lineWidth=O.w*ge,d.lineCap="round",d.beginPath(),d.moveTo(Y*ge,ht*ge),d.lineTo(ct*ge,pt*ge),d.stroke(),X&&(u.strokeStyle="#f00",u.lineWidth=O.w*ge*.9,u.lineCap="round",u.beginPath(),u.moveTo(Y*ge/2,ht*ge/2),u.lineTo(ct*ge/2,pt*ge/2),u.stroke()),[ct,pt]}let qt=!n,ne=null,be=null,H=0,ae=new _l,ee=new Ht;function Nt(O,j){let R=t.getBoundingClientRect();ee.set((O-R.left)/R.width*2-1,-((j-R.top)/R.height)*2+1),ae.setFromCamera(ee,c);let X=ae.intersectObject(y)[0];return X?{x:X.uv.x*Bl,y:(1-X.uv.y)*Uu}:null}s.addEventListener("pointermove",O=>{O.pointerType==="touch"&&!O.isPrimary||(ne=Nt(O.clientX,O.clientY),P=performance.now(),Lt&&!q()&&(ie=performance.now(),J()),qt&&ne&&O.pointerType)},{passive:!0}),s.addEventListener("pointerleave",()=>{ne=null,be=null});let _t=2,ie=performance.now(),Lt=!0,zt=0,P=performance.now(),M=!1,q=()=>M,ut={x:Bl/2,y:Uu/2},rt={x:0,y:0};new IntersectionObserver(([O])=>{Lt=O.isIntersecting,Lt&&(ie=performance.now(),J())},{threshold:0}).observe(s),addEventListener("resize",Gt),Gt();let St=0;function J(){if(cancelAnimationFrame(St),M=!1,!Lt||document.hidden)return;St=requestAnimationFrame(J),M=!0;let O=performance.now(),j=Math.min(.05,(O-ie)/1e3);ie=O,zt+=j;let R=!1;if(qt&&Pt.length){let Q=it*j;for(;Q>0&&Vt<Pt.length;){let $=Pt[Vt],mt=$.len*(1-Jt),st=Math.min(mt,Q),Mt=Jt,Qt=$.len?Jt+st/$.len:1,Wt=se($,Mt,Qt,!0);ut.x=Wt[0],ut.y=Wt[1],Q-=st,bt+=st,Qt>=1?(Vt++,Jt=0):Jt=Qt}R=!0,r&&r(bt/Rt,ut),Vt>=Pt.length&&(qt=!1,r&&r(1,ut),s.classList.add("free"))}else if(!qt&&ne){if(be){let Q=$t(be.x,be.y,ne.x,ne.y,4.5,1);Q.len>.5&&(se(Q,0,1,!0),R=!0)}ut.x+=(ne.x-ut.x)*.6,ut.y+=(ne.y-ut.y)*.6,be={...ne},r&&r(1,ut)}R&&(m.needsUpdate=!0),u.globalCompositeOperation="source-over",u.fillStyle="rgba(0,0,0,.075)",u.fillRect(0,0,ca/2,Ol/2),_.needsUpdate=!0,H+=((R?1:ne&&!qt?.35:0)-H)*.25;let X=ut.x/Bl,Y=1-ut.y/Uu;g.uniforms.head.value.set(X,Y),g.uniforms.power.value=H,g.uniforms.time.value=zt;let ht=(X-.5)*2,ct=(Y-.5)*1;L.position.set(ht,ct,.04),L.scale.y=.08,L.material.opacity=H*.9,R&&Math.random()<.9&&N(ht,ct,a?2:4),R&&Math.random()<.25&&k(ht,ct);for(let Q=0;Q<A;Q++)W[Q]<=0||(D[Q*3+2]-=2.6*j,U[Q*3]+=D[Q*3]*j,U[Q*3+1]+=D[Q*3+1]*j,U[Q*3+2]+=D[Q*3+2]*j*.3,U[Q*3+2]<0&&(U[Q*3+2]=0,D[Q*3+2]*=-.3,D[Q*3]*=.5,D[Q*3+1]*=.5),W[Q]-=j*1.6);I.attributes.position.needsUpdate=!0,I.attributes.life.needsUpdate=!0;for(let Q of lt){let $=Q.userData;if($.life<=0){Q.material.opacity=0;continue}$.life-=j*.5,Q.position.addScaledVector($.v,j),Q.scale.setScalar(.03+(1-$.life)*.22),Q.material.opacity=Math.max(0,$.life)*.22}let pt=ne?ne.x/Bl-.5:0,ot=ne?ne.y/Uu-.5:0;rt.x+=(pt-rt.x)*.04,rt.y+=(ot-rt.y)*.04;let ft=-.32+rt.y*.06;if(c.position.set(rt.x*.22,Math.sin(ft)*Et,Math.cos(ft)*Et),c.lookAt(rt.x*.05,-.02,0),c.up.set(0,1,0),at.render(),!qt&&!ne&&H<.01&&!R&&O-P>2500){let Q=!1;for(let $=0;$<A;$++)if(W[$]>0){Q=!0;break}!Q&&!lt.some($=>$.userData.life>0)&&(cancelAnimationFrame(St),M=!1)}}return J(),{burnAll(){qt=!1}}}function P0({canvas:s,dataUrl:t,fabricUrl:e,onProgress:i}){let n=s.getContext("2d"),r=document.createElement("canvas"),o=r.getContext("2d"),a=null,l=null,c=0,h=0,d=0,f=0,u=1,m=0,_=0,p=[],g=new Image;g.src=e;let y=Promise.all([fetch(t).then(B=>B.json()),new Promise(B=>{g.onload=B,g.onerror=B})]).then(([B])=>{a=B,l=g,c=B.p.length/3;let N=-1;for(let V=0;V<c;V++){let F=B.p[V*3+2]&3;F!==N&&(p.push({at:V,c:F}),N=F)}T()});function w(B,N){let V=parseInt(B.slice(1),16),F=V>>16,C=V>>8&255,Z=V&255;return N>0?(F+=(255-F)*N,C+=(255-C)*N,Z+=(255-Z)*N):(F*=1+N,C*=1+N,Z*=1+N),`rgb(${F|0},${C|0},${Z|0})`}let v=[];function T(){let B=s.getBoundingClientRect(),N=Math.min(devicePixelRatio||1,2);if(f=Math.min(1600,Math.round((B.width||600)*N)),s.width=s.height=f,r.width=r.height=f,!a)return;u=f*.56/Math.max(a.w,a.h),m=(f-a.w*u)/2,_=(f-a.h*u)/2,v=a.pal.map(F=>({base:F[0],hi:w(F[0],.45),lo:w(F[0],-.45),name:F[1]})),h=0,S.clear(),o.clearRect(0,0,f,f),W()}function E(B,N){let V=a.p,F=Math.max(1.2,4.2*u);o.lineCap="round",o.lineJoin="round";let C=[[F+1.1,null,.6,.9],[F,"lo",0,0],[F*.62,"base",-.2,-.25],[F*.2,"hi",-.45,-.55]],Z=Math.max(1,B);for(;Z<N;){let lt=V[Z*3+2]&3,vt=Math.min(N,Z+60),k=Z;for(;k<vt&&(V[k*3+2]&3)===lt;)k++;for(let[at,gt,yt,dt]of C){o.lineWidth=at,o.strokeStyle=gt?v[lt][gt]:"rgba(0,0,0,.28)",o.beginPath();for(let At=Z;At<k;At++)V[At*3+2]&4||(o.moveTo(m+V[At*3-3]*u+yt,_+V[At*3-2]*u+dt),o.lineTo(m+V[At*3]*u+yt,_+V[At*3+1]*u+dt));o.stroke()}Z=k}}let x=2500,S=new Map;function L(B){if(B<h){let N=Math.floor(B/x)*x;for(;N>0&&!S.has(N);)N-=x;o.clearRect(0,0,f,f),N>0&&o.drawImage(S.get(N),0,0),h=N}for(;h<B;){let N=Math.min(B,(Math.floor(h/x)+1)*x);if(E(h,N),h=N,h%x===0&&!S.has(h)){let V=document.createElement("canvas");V.width=V.height=f,V.getContext("2d").drawImage(r,0,0),S.set(h,V)}}}let A=null,U=!1,D=null;function W(){if(!a)return;let B=Math.round(d*c),N=B;B>h&&(N=Math.min(B,h+Math.max(120,Math.ceil((B-h)*.25)),h+700)),L(N),N!==B&&(cancelAnimationFrame(G),G=requestAnimationFrame(W)),n.clearRect(0,0,f,f);let V=f*.39,F=f/2,C=!!(l&&l.width);if(!A||A.width!==f||U!==C){A=A||document.createElement("canvas"),A.width=A.height=f,U=C;let lt=A.getContext("2d");lt.save(),lt.beginPath(),lt.arc(F,F,V,0,Math.PI*2),lt.clip(),C?lt.fillStyle=lt.createPattern(l,"repeat"):lt.fillStyle="#e2dbcc",lt.fillRect(0,0,f,f);let vt=lt.createRadialGradient(F*.8,F*.7,V*.1,F,F,V);vt.addColorStop(0,"rgba(255,255,255,.12)"),vt.addColorStop(.8,"rgba(0,0,0,0)"),vt.addColorStop(1,"rgba(0,0,0,.35)"),lt.fillStyle=vt,lt.fillRect(0,0,f,f),lt.restore(),D=null}n.drawImage(A,0,0),n.save(),n.beginPath(),n.arc(F,F,V,0,Math.PI*2),n.clip(),n.drawImage(r,0,0);let Z=Math.min(c-1,Math.max(0,N-1));if(N>0&&N<c){let lt=m+a.p[Z*3]*u,vt=_+a.p[Z*3+1]*u,k=v[a.p[Z*3+2]&3];n.strokeStyle="rgba(30,32,34,.55)",n.lineWidth=f*.004,n.beginPath(),n.arc(lt,vt,f*.028,0,Math.PI*2),n.stroke(),n.fillStyle="rgba(30,32,34,.12)",n.fill();let at=n.createRadialGradient(lt,vt,0,lt,vt,f*.02);at.addColorStop(0,"rgba(255,255,255,.95)"),at.addColorStop(.3,k.base),at.addColorStop(1,"rgba(255,255,255,0)"),n.fillStyle=at,n.beginPath(),n.arc(lt,vt,f*.02,0,Math.PI*2),n.fill()}if(n.restore(),!D||D.width!==f){D=document.createElement("canvas"),D.width=D.height=f;let lt=n;n=D.getContext("2d"),I(F,V,f),n=lt}n.drawImage(D,0,0),i&&i(N,c,v[p.reduce((lt,vt)=>vt.at<=Math.max(0,N-1)?vt.c:lt,p[0]?p[0].c:0)],p,a.pal)}function I(B,N,V){let F=V*.045;n.save(),n.shadowColor="rgba(0,0,0,.55)",n.shadowBlur=V*.04,n.shadowOffsetY=V*.012;let C=n.createLinearGradient(0,B-N,0,B+N);C.addColorStop(0,"#e9c79b"),C.addColorStop(.5,"#c89462"),C.addColorStop(1,"#9a6a3e"),n.strokeStyle=C,n.lineWidth=F,n.beginPath(),n.arc(B,B,N+F/2,0,Math.PI*2),n.stroke(),n.restore(),n.strokeStyle="rgba(255,240,220,.35)",n.lineWidth=1.5,n.beginPath(),n.arc(B,B,N+F*.82,Math.PI*1.05,Math.PI*1.7),n.stroke(),n.strokeStyle="rgba(60,35,15,.45)",n.lineWidth=1.5,n.beginPath(),n.arc(B,B,N+1,0,Math.PI*2),n.stroke();let Z=B,lt=B-N-F;n.fillStyle="#8f949a",n.fillRect(Z-F*.55,lt-F*.9,F*1.1,F*1.1),n.fillStyle="#c9cdd1",n.fillRect(Z-F*.55,lt-F*.9,F*1.1,F*.3),n.fillStyle="#5b5f63",n.beginPath(),n.arc(Z,lt-F*1.35,F*.5,0,Math.PI*2),n.fill()}let G=0;return{ready:y,set(B){d=Math.max(0,Math.min(1,B)),cancelAnimationFrame(G),G=requestAnimationFrame(W)},resize(){a&&T()}}}var Ti=640,wi=320,Fu=2.2,Ou=1.1,Sp=.22,zl=.07;function I0({root:s,canvas:t,woodUrl:e,word:i,onProgress:n}){let r;try{r=new ra({canvas:t,antialias:!0,alpha:!0})}catch{return null}let o=matchMedia("(max-width: 760px)").matches;r.setPixelRatio(Math.min(devicePixelRatio,o?1.25:1.5)),r.outputColorSpace=qe,r.toneMapping=Ls,r.shadowMap.enabled=!0,r.shadowMap.type=Xr;let a=new kr,l=new yi(32,1,.1,50);a.add(new pl(16774118,2761760,1.1));let c=new Qo(16777215,2.6);c.position.set(-1.6,2.2,2.4),c.castShadow=!0,c.shadow.mapSize.set(1024,1024),Object.assign(c.shadow.camera,{left:-1.6,right:1.6,top:1.2,bottom:-1.2,near:.5,far:8}),c.shadow.bias=-4e-4,c.shadow.normalBias=.01,a.add(c);let h=new Qo(16757370,.8);h.position.set(2,-1,1.2),a.add(h);let d=document.createElement("canvas");d.width=Ti,d.height=wi;let f=d.getContext("2d");f.fillStyle="#fff",f.fillRect(0,0,Ti,wi);let u=f.getImageData(0,0,Ti,wi),m=document.createElement("canvas");m.width=Ti,m.height=wi;let _=m.getContext("2d"),p=new _n(d);p.colorSpace=vn;let g=new _n(m);g.colorSpace=qe,g.anisotropy=r.capabilities.getMaxAnisotropy();let y=new Gn(Fu,Ou,o?240:400,o?120:200),w=new Pn({map:g,displacementMap:p,displacementScale:zl,displacementBias:-zl,roughness:.72,metalness:0,flatShading:!0}),v=new De(y,w);v.position.z=0,v.castShadow=!1,v.receiveShadow=!0,v.customDepthMaterial=new $o({depthPacking:Jd,displacementMap:p,displacementScale:zl,displacementBias:-zl});let T=new es;T.add(v);let E=new Vr().load(e,O=>{ge(O.image)});E.colorSpace=qe;let x=new Pn({map:E,roughness:.8,color:14201994}),S=new De(new rs(Fu,Ou,Sp),x);S.position.z=-Sp/2-5e-4,S.castShadow=!0,S.receiveShadow=!0,T.add(S),T.rotation.x=-Math.PI/2,a.add(T);let L=document.createElement("canvas");L.width=256,L.height=256;let A=L.getContext("2d");A.fillStyle="#2b2f33",A.fillRect(0,0,256,256);for(let O=0;O<256;O+=32)A.fillStyle="#16181a",A.fillRect(0,O+12,256,8),A.fillStyle="#3a3f44",A.fillRect(0,O+11,256,1);let U=new _n(L);U.wrapS=U.wrapT=zr,U.repeat.set(4,6),U.colorSpace=qe;let D=new De(new Gn(8,8),new Pn({map:U,metalness:.6,roughness:.45}));D.rotation.x=-Math.PI/2,D.position.y=-Sp,D.receiveShadow=!0,a.add(D);let W=new es,I=document.createElement("canvas");I.width=64,I.height=256;let G=I.getContext("2d"),B=G.createLinearGradient(0,0,64,0);B.addColorStop(0,"#6c7177"),B.addColorStop(.5,"#e6e9ec"),B.addColorStop(1,"#55595e"),G.fillStyle=B,G.fillRect(0,0,64,256),G.strokeStyle="rgba(20,22,25,.75)",G.lineWidth=7;for(let O=-256;O<512;O+=40)G.beginPath(),G.moveTo(0,O),G.lineTo(64,O+64),G.stroke();let N=new _n(I);N.wrapS=N.wrapT=zr,N.colorSpace=qe;let V=new De(new Hn(.018,.018,.16,24),new Pn({map:N,metalness:.9,roughness:.25}));V.position.y=.08,V.castShadow=!0;let F=new De(new Hn(.02,.02,.14,24),new Pn({color:12172996,metalness:.95,roughness:.2}));F.position.y=.23,F.castShadow=!0;let C=new De(new Hn(.06,.05,.08,6),new Pn({color:10396584,metalness:.9,roughness:.3}));C.position.y=.32,C.castShadow=!0;let Z=new De(new Hn(.11,.11,.7,40),new Pn({color:1908771,metalness:.5,roughness:.35}));Z.position.y=.71,Z.castShadow=!0;let lt=new De(new Hn(.112,.112,.04,40),new Pn({color:13132847,metalness:.3,roughness:.4,emissive:3805696}));lt.position.y=.5,W.add(V,F,C,Z,lt),a.add(W);let vt=380,k=new Float32Array(vt*3),at=new Float32Array(vt*3),gt=new Float32Array(vt),yt=new Mi;yt.setAttribute("position",new Bi(k,3));let dt=new Gr(yt,new Zo({color:14925967,size:o?.012:.009,sizeAttenuation:!0}));a.add(dt);let At=0;function Gt(O,j){for(let R=0;R<3;R++){let X=At=(At+1)%vt,Y=Math.random()*Math.PI*2,ht=.3+Math.random()*.9;k[X*3]=O,k[X*3+1]=-.02,k[X*3+2]=j,at[X*3]=Math.cos(Y)*ht,at[X*3+1]=.4+Math.random()*1.1,at[X*3+2]=Math.sin(Y)*ht,gt[X]=1}}let Et=document.createElement("canvas");Et.width=Ti,Et.height=wi;let Pt=Et.getContext("2d"),Rt=null,bt=[],Vt=0,Jt=0;function it(){Pt.fillStyle="#000",Pt.fillRect(0,0,Ti,wi),Pt.fillStyle="#fff",Pt.textAlign="center",Pt.textBaseline="middle";let O=wi*.62;for(Pt.font=`${O}px Anton, Impact, sans-serif`;Pt.measureText(i).width>Ti*.84&&O>20;)O-=4,Pt.font=`${O}px Anton, Impact, sans-serif`;Pt.fillText(i,Ti/2,wi*.53),Pt.strokeStyle="#fff",Pt.lineWidth=wi*.035,Pt.strokeRect(Ti*.035,wi*.07,Ti*.93,wi*.86);let j=Pt.getImageData(0,0,Ti,wi).data,R=4,X=[];bt=[],Vt=0;let Y=1;for(let ot=0;ot<wi;ot+=R){let ft=[],Q=-1;for(let mt=0;mt<Ti;mt++){let st=!1;for(let Mt=0;Mt<R&&ot+Mt<wi;Mt++)if(j[((ot+Mt)*Ti+mt)*4]>127){st=!0;break}st&&Q<0&&(Q=mt),(!st||mt===Ti-1)&&Q>=0&&(ft.push([Q,st?mt:mt-1]),Q=-1)}if(!ft.length)continue;let $=Y>0?ft:ft.map(([mt,st])=>[st,mt]).reverse();for(let[mt,st]of $){let Mt=Math.abs(st-mt)+1;bt.push({y:ot+R/2,a:mt,b:st,t0:Vt,len:Mt});let Qt=Math.min(mt,st),Wt=Math.max(mt,st);for(let ye=Qt;ye<=Wt;ye++)for(let Ne=0;Ne<R&&ot+Ne<wi;Ne++){let Ee=(ot+Ne)*Ti+ye;j[Ee*4]>127&&X.push(Ee,Vt+(Y>0?ye-Qt:Wt-ye))}Vt+=Mt}Y=-Y}let ht=X.length/2,ct=new Uint32Array(ht);for(let ot=0;ot<ht;ot++)ct[ot]=ot;ct.sort((ot,ft)=>X[ot*2+1]-X[ft*2+1]),Rt=new Uint32Array(ht);let pt=new Float32Array(ht);for(let ot=0;ot<ht;ot++)Rt[ot]=X[ct[ot]*2],pt[ot]=X[ct[ot]*2+1];Rt.times=pt,Jt=ht}let $t=null;function ge(O){$t=O,_.drawImage(O,0,0,m.width,m.height),g.needsUpdate=!0,se=0,ne(qt)}let se=0,qt=0;function ne(O){if(!Rt)return;let j=O*Vt,R=se,X=Rt.times;if(X.length&&j>=X[X.length-1])R=Jt;else{for(;R<Jt&&X[R]<=j;)R++;for(;R>0&&X[R-1]>j;)R--}if(R===se)return;let Y=u.data,ht=Math.min(R,se),ct=Math.max(R,se),pt=R>se?0:255;for(let ot=ht;ot<ct;ot++){let ft=Rt[ot]*4;Y[ft]=Y[ft+1]=Y[ft+2]=pt}f.putImageData(u,0,0),_.save(),$t&&_.drawImage($t,0,0,m.width,m.height),_.globalCompositeOperation="multiply",_.globalAlpha=.42,_.drawImage(d,0,0,m.width,m.height),_.restore(),g.needsUpdate=!0,p.needsUpdate=!0,se=R}function be(O){let j=O*Vt,R=0,X=bt.length-1;for(;R<X;){let ct=R+X+1>>1;bt[ct].t0<=j?R=ct:X=ct-1}let Y=bt[R];if(!Y)return{x:0,y:0};let ht=Math.min(1,Math.max(0,(j-Y.t0)/Y.len));return{x:Y.a+(Y.b-Y.a)*ht,y:Y.y}}function H(){let O=s.getBoundingClientRect();r.setSize(O.width,O.height,!1),l.aspect=O.width/O.height,l.updateProjectionMatrix(),ae=l.aspect<1.1?5.2/Math.max(.6,l.aspect):3.1}let ae=3.1;addEventListener("resize",H),H();let ee=0,Nt=0,_t=0,ie=!1,Lt=performance.now(),zt=0;new IntersectionObserver(([O])=>{ie=O.isIntersecting,ie&&(Lt=performance.now(),J())}).observe(s);let M=()=>{it(),se=0,ne(qt)};document.fonts?document.fonts.load("80px Anton").then(M,M):Promise.resolve().then(M);let q=0,ut=0,rt=0;s.addEventListener("pointermove",O=>{let j=s.getBoundingClientRect();q=(O.clientX-j.left)/j.width-.5,ut=(O.clientY-j.top)/j.height-.5,rt=performance.now(),ie&&J()},{passive:!0});let xt=0,St=0;function J(){if(cancelAnimationFrame(xt),!ie)return;xt=requestAnimationFrame(J);let O=performance.now(),j=Math.min(.05,(O-Lt)/1e3);Lt=O;let R=Nt;Nt+=(ee-Nt)*Math.min(1,j*8),Math.abs(ee-Nt)<1e-4&&(Nt=ee),qt=Nt,(!(++St&1)||Nt===ee)&&ne(Nt);let X=Math.abs(Nt-R)>1e-5&&Nt>0&&Nt<1,Y=bt.length?be(Nt):{x:Ti/2,y:wi/2},ht=(Y.x/Ti-.5)*Fu,ct=(Y.y/wi-.5)*Ou,pt=Nt>.001&&Nt<.999;zt+=((pt?1:0)-zt)*.1,W.position.set(ht,-zl*zt+(1-zt)*.25,ct),_t+=j*(pt?60:4),V.rotation.y=_t,N.offset.y=-_t*.15,X&&Gt(ht,ct);for(let $=0;$<vt;$++)gt[$]<=0||(at[$*3+1]-=4.5*j,k[$*3]+=at[$*3]*j*.4,k[$*3+1]+=at[$*3+1]*j*.4,k[$*3+2]+=at[$*3+2]*j*.4,k[$*3+1]<-.03&&Math.abs(k[$*3])<Fu/2&&Math.abs(k[$*3+2])<Ou/2&&(k[$*3+1]=-0,at[$*3]=at[$*3+1]=at[$*3+2]=0),gt[$]-=j*.35,gt[$]<=0&&(k[$*3+1]=-99));yt.attributes.position.needsUpdate=!0;let ot=-.5+Nt*.9+q*.25,ft=.78-ut*.12;l.position.set(Math.sin(ot)*ae*Math.cos(ft),Math.sin(ft)*ae,Math.cos(ot)*ae*Math.cos(ft)),l.lookAt(0,-.08,0),r.render(a,l),n&&n(Nt,Y,bt.length);let Q=!1;for(let $=0;$<vt;$++)if(gt[$]>0){Q=!0;break}Nt===ee&&!Q&&Math.abs(zt-(pt?1:0))<.01&&O-rt>600&&cancelAnimationFrame(xt)}return{set(O){ee=Math.max(0,Math.min(1,O)),rt=performance.now(),ie&&J()},resize:H}}function L0({canvas:s,motifUrl:t,woodUrl:e,onProgress:i}){let n=s.getContext("2d"),r=document.createElement("canvas"),o=r.getContext("2d"),a=document.createElement("canvas"),l=a.getContext("2d"),c=null,h=null,d=0,f=0,u={w:0,h:0},m=0,_=0,p=1,g=0,y=0,w=0,v=0,T=0,E=0,x=0,S=V=>new Promise(F=>{let C=new Image;C.onload=()=>F(C),C.onerror=()=>F(null),C.src=V}),L=Promise.all([S(t),S(e)]).then(([V,F])=>{c=V,h=F,V&&U()});function A(){let V=document.createElement("canvas");V.width=d,V.height=f;let F=V.getContext("2d");F.drawImage(c,0,0,d,f);let C=F.getImageData(0,0,d,f).data,Z=new Float32Array(d*f);for(let k=0;k<d*f;k++){let at=C[k*4]/255;Z[k]=at>.85?1:Math.pow(at/.85,1.3)}let lt=o.createImageData(d,f),vt=lt.data;for(let k=0;k<f;k++){let at=k*d,gt=at+d,yt=gt+d,dt=k+1<f,At=k+2<f;for(let Gt=0;Gt<d;Gt++){let Et=at+Gt,Pt=Z[Et],Rt=Pt<.5,bt=(Pt-(Rt?0:1))/48;if(Rt){let Vt=Et*4,Jt=Math.random()*18;vt[Vt]=54+Jt,vt[Vt+1]=27+Jt*.5,vt[Vt+2]=10,vt[Vt+3]=228}Gt+1<d&&(Z[Et+1]+=bt*7),Gt+2<d&&(Z[Et+2]+=bt*5),dt&&(Gt>1&&(Z[gt+Gt-2]+=bt*3),Gt>0&&(Z[gt+Gt-1]+=bt*5),Z[gt+Gt]+=bt*7,Gt+1<d&&(Z[gt+Gt+1]+=bt*5),Gt+2<d&&(Z[gt+Gt+2]+=bt*3)),At&&(Gt>1&&(Z[yt+Gt-2]+=bt),Gt>0&&(Z[yt+Gt-1]+=bt*3),Z[yt+Gt]+=bt*5,Gt+1<d&&(Z[yt+Gt+1]+=bt*3),Gt+2<d&&(Z[yt+Gt+2]+=bt))}}r.width=d,r.height=f,o.putImageData(lt,0,0)}function U(){let V=s.getBoundingClientRect(),F=Math.min(devicePixelRatio||1,2);if(u={w:Math.min(2400,Math.round(V.width*F)||800),h:Math.min(1800,Math.round(V.height*F)||600)},s.width=u.w,s.height=u.h,!c)return;let C=c.height/c.width,Z=Math.min(u.w*.86,u.h*.84/C);d=Math.max(200,Math.min(1500,Math.round(Z))),f=Math.round(d*C),p=Z/d;let lt=d*p,vt=f*p;m=(u.w-lt)/2,_=(u.h-vt)/2;let k=Math.round(Math.min(lt,vt)*.06);if(E=lt+k*2,x=vt+k*2,v=m-k,T=_-k,g=f,A(),a.width=u.w,a.height=u.h,l.save(),l.shadowColor="rgba(0,0,0,.6)",l.shadowBlur=40,l.shadowOffsetY=18,h){let at=Math.min(h.height,h.width*x/E),gt=at*E/x;l.drawImage(h,0,0,gt,at,v,T,E,x)}else l.fillStyle="#d8b88c",l.fillRect(v,T,E,x);l.restore(),l.fillStyle="rgba(120,70,30,.06)",l.fillRect(m,_,lt,vt),B()}function D(V,F,C=0,Z=d){F<=V||Z<=C||n.drawImage(r,C,V,Z-C,F-V,m+C*p,_+V*p,(Z-C)*p,(F-V)*p)}let W=0,I=0,G=[];function B(){if(!c||!d)return;w+=(y-w)*.22,Math.abs(y-w)<8e-4&&(w=y);let V=w*g,F=Math.floor(V);n.clearRect(0,0,u.w,u.h),n.drawImage(a,0,0),n.save(),n.globalCompositeOperation="multiply",D(0,Math.min(g,F));let C=Math.min(g-1,F),Z=V-F,lt=C%2?-1:1,vt=Math.round(Z*d);if(w>0&&w<1&&D(C,C+1,lt>0?0:d-vt,lt>0?vt:d),n.restore(),w>0&&w<1){W=m+(lt>0?vt:d-vt)*p,I=_+(C+.5)*p,n.fillStyle="rgba(20,22,24,.78)",n.fillRect(v-30,I-26,E+60,16),n.fillStyle="rgba(255,255,255,.08)",n.fillRect(v-30,I-26,E+60,2),n.fillStyle="#1b1d20",n.fillRect(W-22,I-40,44,32),n.fillStyle="#ff6a1a",n.fillRect(W-22,I-12,44,3);let k=n.createRadialGradient(W,I,0,W,I,46);k.addColorStop(0,"rgba(255,255,235,1)"),k.addColorStop(.12,"rgba(255,170,80,.9)"),k.addColorStop(.5,"rgba(255,90,20,.25)"),k.addColorStop(1,"rgba(255,60,0,0)"),n.globalCompositeOperation="lighter",n.fillStyle=k,n.beginPath(),n.arc(W,I,46,0,Math.PI*2),n.fill(),n.globalCompositeOperation="source-over",Math.random()<.5&&G.push({x:W,y:I,r:8,a:.25})}G=G.filter(k=>(k.a-=.012)>0);for(let k of G){k.y-=2.2,k.x+=(Math.random()-.5)*3,k.r+=1.3;let at=n.createRadialGradient(k.x,k.y,0,k.x,k.y,k.r);at.addColorStop(0,`rgba(210,205,200,${k.a})`),at.addColorStop(1,"rgba(210,205,200,0)"),n.fillStyle=at,n.beginPath(),n.arc(k.x,k.y,k.r,0,Math.PI*2),n.fill()}i&&i(w,Math.min(g,Math.max(0,F+1)),g),(G.length||w!==y)&&(cancelAnimationFrame(N),N=requestAnimationFrame(B))}let N=0;return{ready:L,set(V){y=Math.max(0,Math.min(1,V)),cancelAnimationFrame(N),N=requestAnimationFrame(B)},resize(){c&&U()}}}Dn.registerPlugin(te);var Hl=window.WF||{lang:"de",base:""},dr=Hl.base||"",me=(s,t=document)=>t.querySelector(s),Yn=(s,t=document)=>[...t.querySelectorAll(s)],In=matchMedia("(prefers-reduced-motion: reduce)").matches,Tp=matchMedia("(pointer: fine)").matches,Gu=new Intl.NumberFormat(Hl.lang==="en"?"en-GB":Hl.lang==="da"?"da-DK":"de-DE"),bp=document.documentElement,Bu=me(".loader"),wp=!1;try{wp=sessionStorage.getItem("wf-homed")==="1",sessionStorage.setItem("wf-homed","1")}catch{}Bu&&(wp||In?Bu.remove():(bp.classList.add("loading"),setTimeout(()=>{Bu.classList.add("out"),bp.classList.remove("loading")},1250),setTimeout(()=>Bu.remove(),2100)));var zu=null;In||(zu=new Ag({lerp:.11,wheelMultiplier:1,touchMultiplier:1.4}),zu.on("scroll",te.update),Dn.ticker.add(s=>zu.raf(s*1e3)),Dn.ticker.lagSmoothing(0),Yn('a[href^="#"]').forEach(s=>s.addEventListener("click",t=>{let e=s.getAttribute("href");if(e.length<2)return;let i=document.getElementById(e.slice(1));i&&(t.preventDefault(),zu.scrollTo(i,{offset:0,duration:1.4}),history.replaceState(null,"",e))})));var _w=me(".top");te.create({start:80,end:"max",onToggle:s=>_w.classList.toggle("solid",s.isActive)});var fr=me(".cursor");if(fr&&Tp&&!In){bp.classList.add("has-cursor");let s=me("span",fr),t=innerWidth/2,e=innerHeight/2,i=t,n=e;addEventListener("pointermove",a=>{t=a.clientX,e=a.clientY,fr.classList.add("on")},{passive:!0}),document.addEventListener("pointerleave",()=>fr.classList.remove("on")),document.addEventListener("pointerover",a=>fr.classList.toggle("hot",!!a.target.closest("a,button,summary,[data-tilt]")));let r="",o=0;Dn.ticker.add(()=>{if(Math.abs(t-i)<.1&&Math.abs(e-n)<.1&&o++%10)return;i+=(t-i)*.35,n+=(e-n)*.35,fr.style.transform=`translate3d(${i}px,${n}px,0)`;let a=`X ${(i/innerWidth*600).toFixed(1).padStart(5,"0")}  Y ${((window.scrollY+n)/10).toFixed(1).padStart(5,"0")}`;a!==r&&(s.textContent=a,r=a)})}else fr&&fr.remove();var ha=me(".hero"),xw=me(".hud-p"),vw=me(".hud-x"),yw=me(".hud-y"),Sw=me(".hud-s"),D0=null;ha&&((()=>{try{let t=document.createElement("canvas");return!!(t.getContext("webgl2")||t.getContext("webgl"))}catch{return!1}})()&&(D0=R0({root:ha,canvas:me(".hero-gl"),reduced:In,pathsUrl:`${dr}media/hero-${Hl.lang}.json`,woodUrl:`${dr}media/wood.jpg`,hud:(t,e)=>{xw.textContent=String(Math.round(t*100)).padStart(3,"0")+"%",e&&(vw.textContent=(e.x/5).toFixed(1).padStart(5,"0"),yw.textContent=(e.y/5).toFixed(1).padStart(5,"0")),t>=1&&!ha.classList.contains("done")&&(ha.classList.add("done"),Sw.textContent=Hl.done)}})),D0||ha.classList.add("no-gl","done"),Dn.from(".hero-bottom > *",{y:30,opacity:0,duration:1,stagger:.1,delay:wp||In?.1:1.3,ease:"power3.out"}),Dn.to(".hero-ui",{yPercent:-12,opacity:0,ease:"none",scrollTrigger:{trigger:ha,start:"top top",end:"bottom top",scrub:!0}}));function Ep(s,t,e={}){let i=Yn(".feats li",s);te.create({trigger:s,start:"top top",end:"bottom bottom",scrub:!In,onUpdate:n=>{let r=In?1:Math.min(1,n.progress/(e.until||.9));t(r),i.forEach((o,a)=>o.classList.toggle("lit",r>=a/i.length*.9))}}),In&&(t(1),i.forEach(n=>n.classList.add("lit")))}var ku=me(".c-stick");if(ku){let s=me('[data-meter="stick"]',ku),t=me(".m-n",s),e=me(".m-t",s),i=me(".sw",s),n=me(".tn",s),r=me(".segs",s),o=!1,a=P0({canvas:me(".cv-stitch",ku),dataUrl:`${dr}media/stitches.json`,fabricUrl:`${dr}media/fabric.jpg`,onProgress:(l,c,h,d)=>{t.textContent=Gu.format(l),e.textContent=Gu.format(c),h&&(i.style.background=h.base,n.textContent=h.name.replace("Madeira Polyneon ","Polyneon ")),!o&&d.length&&(o=!0,r.innerHTML=d.map((f,u)=>`<i style="flex:${(u+1<d.length?d[u+1].at:c)-f.at}"><b></b></i>`).join(""),fetch(`${dr}media/stitches.json`).then(f=>f.json()).then(f=>Yn("i",r).forEach((u,m)=>u.style.setProperty("--c",f.pal[d[m].c][0])))),Yn("i",r).forEach((f,u)=>{let m=d[u].at,_=u+1<d.length?d[u+1].at:c;f.firstChild.style.transform=`scaleX(${Math.max(0,Math.min(1,(l-m)/(_-m)))})`})}});Ep(ku,l=>a.set(l)),addEventListener("resize",()=>a.resize())}var ua=me(".c-fraes");if(ua){let s=me(".cv-mill",ua),t=me('[data-meter="fraes"]',ua),e=me(".m-n",t),i=me(".gx",t),n=me(".gy",t),r=me(".gz",t),o=I0({root:me(".stage",ua),canvas:s,woodUrl:`${dr}media/wood.jpg`,word:s.dataset.word||"WERKSTATT",onProgress:(a,l)=>{e.textContent=Math.round(a*100),i.textContent=(l.x/640*220).toFixed(1),n.textContent=((320-l.y)/320*110).toFixed(1),r.textContent=a>.001&&a<.999?"-7.0":"5.0"}});o?Ep(ua,a=>o.set(a)):ua.classList.add("no-gl")}var Hu=me(".c-laser");if(Hu){let s=me('[data-meter="laser"]',Hu),t=me(".m-n",s),e=me(".m-t",s),i=me(".bar i",s),n=L0({canvas:me(".cv-laser",Hu),motifUrl:`${dr}media/motif.png`,woodUrl:`${dr}media/wood.jpg`,onProgress:(r,o,a)=>{t.textContent=Gu.format(o),e.textContent=Gu.format(a),i.style.transform=`scaleX(${r})`}});Ep(Hu,r=>n.set(r)),addEventListener("resize",()=>n.resize())}var Mp=me(".proof");if(Mp){let s=me(".reels",Mp),t=Yn("video",Mp),e=new IntersectionObserver(i=>i.forEach(n=>{let r=n.target;n.isIntersecting&&!In?(r.preload==="none"&&(r.preload="auto"),r.play().catch(()=>{})):r.pause()}),{threshold:.35});t.forEach(i=>e.observe(i))}Yn(".split").forEach(s=>{let t=s.textContent.split(" ");s.innerHTML=t.map(e=>`<span class="w"><span>${e}</span></span>`).join(" "),!In&&Dn.from(Yn(".w > span",s),{yPercent:110,rotate:4,duration:1,ease:"power4.out",stagger:.06,scrollTrigger:{trigger:s,start:"top 85%"}})});In||(Yn(".cgrid li, .track li, .spec, .faq details, .proof-head > *, .reel-row, .sec-head .sub, .final p, .final .cta").forEach(s=>{Dn.from(s,{y:40,opacity:0,duration:.9,ease:"power3.out",scrollTrigger:{trigger:s,start:"top 90%"}})}),Yn(".plate-p").forEach((s,t)=>Dn.from(s,{y:70,opacity:0,duration:1,ease:"power3.out",delay:matchMedia("(min-width: 901px)").matches?t*.12:0,clearProps:"transform,opacity",scrollTrigger:{trigger:s,start:"top 88%"}})));Tp&&!In&&Yn("[data-tilt]").forEach(s=>{s.addEventListener("pointermove",t=>{let e=s.getBoundingClientRect(),i=(t.clientX-e.left)/e.width-.5,n=(t.clientY-e.top)/e.height-.5;s.style.setProperty("--rx",`${-n*10}deg`),s.style.setProperty("--ry",`${i*12}deg`),s.style.setProperty("--gx",`${(i+.5)*100}%`),s.style.setProperty("--gy",`${(n+.5)*100}%`)}),s.addEventListener("pointerleave",()=>{s.style.setProperty("--rx","0deg"),s.style.setProperty("--ry","0deg")})});var kl=me(".final");kl&&Tp&&kl.addEventListener("pointermove",s=>{let t=kl.getBoundingClientRect();kl.style.setProperty("--mx",`${s.clientX-t.left}px`),kl.style.setProperty("--my",`${s.clientY-t.top}px`)});var Mw=Yn(".nav a");Mw.forEach(s=>{let t=document.getElementById(s.getAttribute("href").slice(1));t&&te.create({trigger:t,start:"top 50%",end:"bottom 50%",onToggle:e=>s.classList.toggle("on",e.isActive)})});addEventListener("load",()=>te.refresh());document.fonts&&document.fonts.ready.then(()=>te.refresh());
/*! For license information please see app.js.LEGAL.txt */
