/* Şakül çizim araçları: DXF okuma ve ölçme, IFC okuma, WebGL görüntüleyici. Dosyalar yalnız cihazda işlenir. */
window.Cad=(()=>{
const decode=async file=>{const b=new Uint8Array(await file.arrayBuffer());try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{return new TextDecoder('windows-1254').decode(b)}};

/* ---------- DXF ---------- */
const ACI=['#fff','#ff5b4d','#ffe14d','#5be36b','#5fe0e8','#7f9bff','#f07cf0','#fff','#9aa3b5','#c7cddb'];
function dxf(txt){
 if(txt.startsWith('AutoCAD Binary DXF'))throw Error('Bu DXF ikili biçimde. ASCII DXF olarak kaydedin.');
 const ln=txt.split(/\r\n|\r|\n/),G=[];for(let i=0;i+1<ln.length;i+=2)G.push([+ln[i],ln[i+1].trim()]);
 let i=0,unit=0;const layers={},blocks={},ents=[];
 for(let k=0;k<G.length&&k<4000;k++)if(G[k][0]==9&&G[k][1]=='$INSUNITS')unit=+G[k+1][1];
 const read=stop=>{const out=[];while(i<G.length){const [c,v]=G[i];if(c!==0){i++;continue}if(stop.includes(v))break;const e={t:v,g:[]};i++;while(i<G.length&&G[i][0]!==0){e.g.push(G[i]);i++}
   if(v=='POLYLINE'){e.vs=[];while(i<G.length&&G[i][1]=='VERTEX'&&G[i][0]===0){i++;const x={};while(i<G.length&&G[i][0]!==0){x[G[i][0]]??=+G[i][1];i++}if(!((x[70]||0)&128)||x[10]||x[20])e.vs.push([x[10]||0,x[20]||0,x[42]||0])}if(G[i]?.[1]=='SEQEND'){i++;while(i<G.length&&G[i][0]!==0)i++}}
   out.push(e)}return out};
 while(i<G.length){if(G[i][0]===0&&G[i][1]=='SECTION'){const n=G[i+1]?.[1];i+=2;
   if(n=='TABLES'){while(i<G.length&&!(G[i][0]===0&&G[i][1]=='ENDSEC')){if(G[i][0]===0&&G[i][1]=='LAYER'){i++;let nm='',cl=7;while(i<G.length&&G[i][0]!==0){if(G[i][0]==2)nm=G[i][1];if(G[i][0]==62)cl=+G[i][1];i++}if(nm)layers[nm]={c:Math.abs(cl),on:cl>=0}}else i++}}
   else if(n=='BLOCKS'){while(i<G.length&&!(G[i][0]===0&&G[i][1]=='ENDSEC')){if(G[i][0]===0&&G[i][1]=='BLOCK'){i++;const b={x:0,y:0};while(i<G.length&&G[i][0]!==0){if(G[i][0]==2)b.n??=G[i][1];if(G[i][0]==10)b.x=+G[i][1];if(G[i][0]==20)b.y=+G[i][1];i++}b.e=read(['ENDBLK','ENDSEC']);if(b.n)blocks[b.n]=b}else i++}}
   else if(n=='ENTITIES')ents.push(...read(['ENDSEC','EOF']))}else i++}
 const S=[];let bad=0,cnt=0;
 const one=(e,c)=>{const g=e.g.find(x=>x[0]===c);return g?+g[1]:0},str=(e,c)=>e.g.find(x=>x[0]===c)?.[1]||'';
 const arc=(cx,cy,r,a,b)=>{const p=[],n=Math.max(6,Math.ceil((b-a)/(Math.PI/18)));for(let k=0;k<=n;k++){const t=a+(b-a)*k/n;p.push([cx+r*Math.cos(t),cy+r*Math.sin(t)])}return p};
 const bulge=(vs,cl)=>{const p=[];for(let k=0;k<vs.length;k++){const a=vs[k],b=vs[(k+1)%vs.length];p.push([a[0],a[1]]);if(a[2]&&(cl||k<vs.length-1)){const th=4*Math.atan(a[2]),dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(!d)continue;const r=d/2/Math.sin(th/2),m=d/2/Math.tan(th/2),cx=(a[0]+b[0])/2-dy/d*m,cy=(a[1]+b[1])/2+dx/d*m,s=Math.atan2(a[1]-cy,a[0]-cx),n=Math.max(2,Math.ceil(Math.abs(th)/.2));for(let q=1;q<n;q++)p.push([cx+Math.abs(r)*Math.cos(s+th*q/n),cy+Math.abs(r)*Math.sin(s+th*q/n)])}}return p};
 const go=(list,M,dep,pl)=>{for(const e of list){if(++cnt>400000)return;let ly=str(e,8)||'0';if(ly=='0'&&pl)ly=pl;layers[ly]??={c:7,on:true};const cc=one(e,62),col=cc&&cc!=256?cc:layers[ly].c,T=p=>[M[0]*p[0]+M[2]*p[1]+M[4],M[1]*p[0]+M[3]*p[1]+M[5]],put=(p,cl)=>{if(p.length>1)S.push({l:ly,c:col,p:p.map(T),cl})};
   switch(e.t){case'LINE':put([[one(e,10),one(e,20)],[one(e,11),one(e,21)]]);break;
   case'LWPOLYLINE':{const v=[];for(const [c,x] of e.g){if(c==10)v.push([+x,0,0]);else if(c==20&&v.length)v[v.length-1][1]=+x;else if(c==42&&v.length)v[v.length-1][2]=+x}const cl=!!(one(e,70)&1);put(bulge(v,cl),cl);break}
   case'POLYLINE':{const cl=!!(one(e,70)&1);put(bulge(e.vs,cl),cl);break}
   case'CIRCLE':put(arc(one(e,10),one(e,20),one(e,40),0,2*Math.PI),true);break;
   case'ARC':{let a=one(e,50)*Math.PI/180,b=one(e,51)*Math.PI/180;if(b<=a)b+=2*Math.PI;put(arc(one(e,10),one(e,20),one(e,40),a,b));break}
   case'ELLIPSE':{const cx=one(e,10),cy=one(e,20),mx=one(e,11),my=one(e,21),q=one(e,40),a=one(e,41),b=one(e,42)||2*Math.PI;put(arc(0,0,1,a,b<=a?b+2*Math.PI:b).map(([x,y])=>[cx+mx*x-my*q*y,cy+my*x+mx*q*y]));break}
   case'SPLINE':{const v=[],w=[];for(const [c,x] of e.g){if(c==11)v.push([+x,0]);else if(c==21&&v.length)v[v.length-1][1]=+x;else if(c==10)w.push([+x,0]);else if(c==20&&w.length)w[w.length-1][1]=+x}put(v.length>1?v:w);break}
   case'SOLID':case'3DFACE':put([[one(e,10),one(e,20)],[one(e,11),one(e,21)],[one(e,13),one(e,23)],[one(e,12),one(e,22)]],true);break;
   case'TEXT':case'MTEXT':case'ATTRIB':{const h=one(e,40)*Math.hypot(M[0],M[1]),s=(e.g.filter(x=>x[0]==3).map(x=>x[1]).join('')+str(e,1)).replace(/\\P/g,' ').replace(/\\[A-Za-z][^;\\]*;/g,'').replace(/[{}]/g,'').replace(/%%[cC]/g,'Ø').replace(/%%[dD]/g,'°').replace(/\\U\+([0-9A-F]{4})/gi,(_,x)=>String.fromCharCode(parseInt(x,16)));if(s)S.push({l:ly,c:col,tx:s.slice(0,120),h,p:[T([one(e,10),one(e,20)])],r:(one(e,50)*Math.PI/180)+Math.atan2(M[1],M[0])});break}
   case'INSERT':case'DIMENSION':{const b=blocks[str(e,2)];if(!b||dep>8)break;if(e.t=='DIMENSION'){go(b.e,M,dep+1,ly);break}const sx=one(e,41)||1,sy=one(e,42)||1,a=one(e,50)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),nx=Math.min(50,one(e,70)||1),ny=Math.min(50,one(e,71)||1);
     for(let q=0;q<nx;q++)for(let w=0;w<ny;w++){const L=[c*sx,s*sx,-s*sy,c*sy,0,0],ox=one(e,10)+q*one(e,44)*c-w*one(e,45)*s,oy=one(e,20)+q*one(e,44)*s+w*one(e,45)*c;L[4]=ox-(L[0]*b.x+L[2]*b.y);L[5]=oy-(L[1]*b.x+L[3]*b.y);
      go(b.e,[M[0]*L[0]+M[2]*L[1],M[1]*L[0]+M[3]*L[1],M[0]*L[2]+M[2]*L[3],M[1]*L[2]+M[3]*L[3],M[0]*L[4]+M[2]*L[5]+M[4],M[1]*L[4]+M[3]*L[5]+M[5]],dep+1,ly)}break}
   default:bad++}}};
 go(ents,[1,0,0,1,0,0],0,'');
 if(!S.length)throw Error('Dosyada okunabilen çizgi bulunamadı.');
 const used={};for(const s of S)used[s.l]=(used[s.l]||0)+1;for(const k in layers)if(!used[k])delete layers[k];else layers[k].n=used[k];
 const xs=[],ys=[];for(const s of S)for(const p of s.p){xs.push(p[0]);ys.push(p[1])}xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);const q=(a,t)=>a[xs.length<800?(t<.5?0:a.length-1):Math.floor((a.length-1)*t)];
 return{S,layers,unit,box:[q(xs,.002),q(ys,.002),q(xs,.998),q(ys,.998)],full:[xs[0],ys[0],xs[xs.length-1],ys[ys.length-1]],bad}}
const area=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return Math.abs(a/2)},len=(p,cl)=>{let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);if(cl&&p.length>2)l+=Math.hypot(p[0][0]-p[p.length-1][0],p[0][1]-p[p.length-1][1]);return l};
const inside=(p,x,y)=>{let r=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!=(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])r=!r;return r};
/* parmak hareketleri: tek parmak sürükle, iki parmak yakınlaştır, dokun */
function touch(cv,{drag,zoom,tap}){const P=new Map();let mv=0,d0=0,m0=null;cv.style.touchAction='none';const at=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,at(e));if(P.size==1)mv=0;d0=0};
 cv.onpointermove=e=>{const o=P.get(e.pointerId);if(!o)return;const n=at(e);if(P.size==1){const dx=n[0]-o[0],dy=n[1]-o[1];mv+=Math.abs(dx)+Math.abs(dy);if(mv>7)drag(dx,dy,e.shiftKey?2:1)}P.set(e.pointerId,n);if(P.size==2){mv=99;const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(d0){zoom(d/d0,m[0],m[1]);drag(m[0]-m0[0],m[1]-m0[1],2)}d0=d;m0=m}};
 cv.onpointerup=cv.onpointercancel=e=>{const o=P.get(e.pointerId);P.delete(e.pointerId);d0=0;if(o&&mv<=7&&e.type=='pointerup'&&!P.size)tap?.(o[0],o[1])};
 cv.onwheel=e=>{e.preventDefault();const p=at(e);zoom(Math.exp(-e.deltaY*.0015),p[0],p[1])}}
function plan(cv,D,onChange){let k=1,ox=0,oy=0,tool='gez',pts=[],sel=null,raf=0;const x=cv.getContext('2d');
 const fit=()=>{const [a,b,c,d]=D.box,W=cv.clientWidth,H=cv.clientHeight;k=Math.min(W/((c-a)||1),H/((d-b)||1))*.92;ox=W/2-(a+c)/2*k;oy=H/2+(b+d)/2*k;req()},sc=p=>[p[0]*k+ox,oy-p[1]*k],inv=(X,Y)=>[(X-ox)/k,(oy-Y)/k];
 const draw=()=>{raf=0;const r=Math.min(devicePixelRatio||1,2),W=cv.clientWidth,H=cv.clientHeight;if(cv.width!=W*r||cv.height!=H*r){cv.width=W*r;cv.height=H*r}x.setTransform(r,0,0,r,0,0);x.fillStyle='#0a0e24';x.fillRect(0,0,W,H);x.lineWidth=1;
  let lc=null;for(const s of D.S){if(!D.layers[s.l].on)continue;const col=ACI[s.c]||'#b9c3e6';
   if(s.tx){const h=s.h*k;if(h<5||h>200)continue;const p=sc(s.p[0]);if(p[0]<-300||p[0]>W+20||p[1]<-20||p[1]>H+20)continue;x.save();x.translate(p[0],p[1]);x.rotate(-s.r);x.fillStyle=col;x.font=h+'px sans-serif';x.fillText(s.tx,0,0);x.restore();continue}
   if(col!==lc){if(lc)x.stroke();x.beginPath();x.strokeStyle=col;lc=col}
   let p=sc(s.p[0]);x.moveTo(p[0],p[1]);for(let i=1;i<s.p.length;i++){p=sc(s.p[i]);x.lineTo(p[0],p[1])}if(s.cl){p=sc(s.p[0]);x.lineTo(p[0],p[1])}}
  if(lc)x.stroke();const pl=sel||pts;if(pl.length){x.beginPath();pl.forEach((q,i)=>{const p=sc(q);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});if(sel||tool=='alan'){x.closePath();x.fillStyle='#ff6a4d55';x.fill()}x.strokeStyle='#ff6a4d';x.lineWidth=3;x.stroke();if(!sel)for(const q of pts){const p=sc(q);x.beginPath();x.arc(p[0],p[1],6,0,7);x.fillStyle='#ff6a4d';x.fill()}}};
 const req=()=>{raf||=requestAnimationFrame(draw)};
 const snap=(X,Y)=>{let b=16,r=inv(X,Y);for(const s of D.S){if(s.tx||!D.layers[s.l].on)continue;for(const q of s.p){const p=sc(q),d=Math.hypot(p[0]-X,p[1]-Y);if(d<b){b=d;r=q}}}return r};
 const say=()=>{const q=sel||pts;onChange({tool,n:q.length,len:len(q,!!sel||tool=='alan'),area:sel||tool=='alan'?area(q):0})};
 touch(cv,{drag:(dx,dy)=>{ox+=dx;oy+=dy;req()},zoom:(f,X,Y)=>{ox=X-(X-ox)*f;oy=Y-(Y-oy)*f;k*=f;req()},tap:(X,Y)=>{if(tool=='gez')return;if(tool=='sec'){const w=inv(X,Y);let b=null,a=1/0;for(const s of D.S)if(D.layers[s.l].on&&s.p.length>2&&(s.cl||Math.hypot(s.p[0][0]-s.p[s.p.length-1][0],s.p[0][1]-s.p[s.p.length-1][1])<1e-6*(1+Math.abs(s.p[0][0])))&&inside(s.p,...w)){const q=area(s.p);if(q<a&&q>0){a=q;b=s.p}}sel=b}else{sel=null;if(tool=='olc'&&pts.length>=2&&0)pts=[];pts.push(snap(X,Y))}say();req()}});
 const ro=new ResizeObserver(req);ro.observe(cv);fit();
 return{fit,req,tool(t){tool=t;pts=[];sel=null;say();req()},undo(){sel=null;pts.pop();say();req()},screen:p=>sc(p)}}

/* ---------- 3B görüntüleyici ---------- */
const mul=(a,b)=>{const r=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];r[i*4+j]=s}return r};
function view(cv,groups,opt={}){const gl=cv.getContext('webgl',{antialias:true,preserveDrawingBuffer:true});if(!gl)throw Error('Bu cihaz 3B görüntülemeyi desteklemiyor.');
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o},pr=gl.createProgram();
 gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec3 n;uniform mat4 m;varying vec3 N;varying float Z;void main(){N=n;Z=p.z;gl_Position=m*vec4(p,1.);}'));
 gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 N;varying float Z;uniform vec4 c;uniform float cut;void main(){if(Z>cut)discard;vec3 q=normalize(N);float l=.55+.3*abs(dot(q,normalize(vec3(.45,.3,.85))))+.15*abs(q.x);gl_FragColor=vec4(c.rgb*l,c.a);}'));
 gl.linkProgram(pr);gl.useProgram(pr);const U=n=>gl.getUniformLocation(pr,n),um=U('m'),uc=U('c'),ut=U('cut'),ap=gl.getAttribLocation(pr,'p'),an=gl.getAttribLocation(pr,'n');
 let lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0];for(const g of groups){const a=g.v;for(let i=0;i<a.length;i+=6)for(let j=0;j<3;j++){if(a[i+j]<lo[j])lo[j]=a[i+j];if(a[i+j]>hi[j])hi[j]=a[i+j]}}
 const C=[0,1,2].map(j=>(lo[j]+hi[j])/2),R=Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/2||1;for(const g of groups){const v=new Float32Array(g.v);for(let i=0;i<v.length;i+=6)for(let j=0;j<3;j++)v[i+j]-=C[j];g.b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,g.b);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);g.n=v.length/6;g.on=true}
 let yaw=-.75,pit=.55,z=1,px=0,py=0,cut=1e9,raf=0;gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.enableVertexAttribArray(ap);gl.enableVertexAttribArray(an);
 const draw=()=>{raf=0;const r=Math.min(devicePixelRatio||1,2),W=cv.clientWidth*r,H=cv.clientHeight*r;if(!W||!H)return;if(cv.width!=W||cv.height!=H){cv.width=W;cv.height=H}gl.viewport(0,0,W,H);const bg=opt.bg||[.04,.055,.14,1];gl.clearColor(...bg);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const s=z/R*.95,as=W/H,sx=as>1?s/as:s,sy=as>1?s:s*as,cy=Math.cos(yaw),sn=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit);
  const V=new Float32Array([cy,sn*sp,-sn*cp,0, -sn,cy*sp,-cy*cp,0, 0,cp,sp,0, 0,0,0,1]),P=new Float32Array([sx,0,0,0,0,sy,0,0,0,0,-.4/R,0,px,py,0,1]);gl.uniformMatrix4fv(um,false,mul(P,V));gl.uniform1f(ut,cut);
  for(const ps of [0,1])for(const g of groups){if(!g.on||(g.c[3]<1)!=!!ps)continue;gl.bindBuffer(gl.ARRAY_BUFFER,g.b);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(an,3,gl.FLOAT,false,24,12);gl.uniform4fv(uc,g.c);gl.drawArrays(gl.TRIANGLES,0,g.n)}};
 const req=()=>{raf||=requestAnimationFrame(draw)};
 touch(cv,{drag:(dx,dy,n)=>{if(n==2){px+=dx*2/cv.clientWidth;py-=dy*2/cv.clientHeight}else{yaw+=dx*.009;pit=Math.max(-1.57,Math.min(1.57,pit+dy*.009))}req()},zoom:f=>{z=Math.max(.2,Math.min(60,z*f));req()}});
 const ro=new ResizeObserver(req);ro.observe(cv);req();
 return{req,kill(){ro.disconnect();gl.getExtension('WEBGL_lose_context')?.loseContext()},cut(t){cut=t>=1?1e9:(lo[2]+(hi[2]-lo[2])*t)-C[2];req()},look(n){[yaw,pit]={ust:[0,1.57],on:[0,0],yan:[-1.57,0],serbest:[-.75,.55]}[n];px=py=0;z=1;req()}}}
/* çokgen üçgenleme */
function ear(P){const n=P.length;if(n<3)return[];let a=0;for(let i=0;i<n;i++){const q=P[(i+1)%n];a+=P[i][0]*q[1]-q[0]*P[i][1]}const I=[...Array(n).keys()];if(a<0)I.reverse();const T=[],cr=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);let g=0;
 while(I.length>3&&g++<n*n){let ok=false;for(let i=0;i<I.length;i++){const A=I[(i+I.length-1)%I.length],B=I[i],C=I[(i+1)%I.length],p=P[A],q=P[B],r=P[C];if(cr(p,q,r)<=1e-14)continue;let c=true;for(const k of I){if(k==A||k==B||k==C)continue;const w=P[k];if(cr(p,q,w)>=0&&cr(q,r,w)>=0&&cr(r,p,w)>=0&&(w[0]!=p[0]||w[1]!=p[1])&&(w[0]!=r[0]||w[1]!=r[1])){c=false;break}}if(c){T.push([A,B,C]);I.splice(i,1);ok=true;break}}if(!ok)I.splice(0,1)}
 if(I.length==3)T.push(I.slice());return T}
const tri=(o,a,b,c)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);if(!(l>0))return;for(const p of [a,b,c])o.push(p[0],p[1],p[2],n[0]/l,n[1]/l,n[2]/l)};
const face=(o,p)=>{if(p.length<3)return;if(p.length==3)return tri(o,...p);let n=[0,0,0];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])}const m=n.map(Math.abs),d=m[0]>m[1]&&m[0]>m[2]?0:m[1]>m[2]?1:2,U=[1,2,0][d],V=[2,0,1][d],q=p.map(v=>[v[U],v[V]]),fl=n[d]<0;for(const [a,b,c] of ear(q))fl?tri(o,p[a],p[c],p[b]):tri(o,p[a],p[b],p[c])};
const box=(o,x,y,z,a,b,c)=>{const P=(i,j,k)=>[x+i*a,y+j*b,z+k*c];face(o,[P(0,0,0),P(0,1,0),P(1,1,0),P(1,0,0)]);face(o,[P(0,0,1),P(1,0,1),P(1,1,1),P(0,1,1)]);face(o,[P(0,0,0),P(1,0,0),P(1,0,1),P(0,0,1)]);face(o,[P(1,0,0),P(1,1,0),P(1,1,1),P(1,0,1)]);face(o,[P(1,1,0),P(0,1,0),P(0,1,1),P(1,1,1)]);face(o,[P(0,1,0),P(0,0,0),P(0,0,1),P(0,1,1)])};

/* ---------- IFC ---------- */
const TR={WALL:'Duvar',WALLSTANDARDCASE:'Duvar',SLAB:'Döşeme',ROOF:'Çatı',COLUMN:'Kolon',BEAM:'Kiriş',FOOTING:'Temel',PILE:'Kazık',DOOR:'Kapı',WINDOW:'Pencere',STAIR:'Merdiven',STAIRFLIGHT:'Merdiven',RAILING:'Korkuluk',COVERING:'Kaplama',CURTAINWALL:'Cam cephe',PLATE:'Levha',MEMBER:'Profil',FURNISHINGELEMENT:'Mobilya',FURNITURE:'Mobilya',BUILDINGELEMENTPROXY:'Diğer eleman',SITE:'Arazi',REINFORCINGBAR:'Donatı'};
const CL={'Duvar':[.93,.94,.98,1],'Döşeme':[.66,.71,.86,1],'Çatı':[1,.42,.3,1],'Kolon':[.42,.52,1,1],'Kiriş':[.55,.63,1,1],'Temel':[.5,.54,.68,1],'Kapı':[1,.62,.5,1],'Pencere':[.55,.8,1,.55],'Cam cephe':[.55,.8,1,.55],'Merdiven':[.8,.83,.93,1],'Arazi':[.35,.5,.42,1]};
async function ifc(txt,prog){if(!/ISO-10303-21/.test(txt.slice(0,2000)))throw Error('Bu dosya geçerli bir IFC değil.');
 const E=new Map(),rx=/#(\d+)\s*=\s*([A-Z0-9_]+)\s*\(((?:[^';]|'(?:[^']|'')*')*)\)\s*;/gi;let m,n=0;while(m=rx.exec(txt)){E.set(+m[1],[m[2].toUpperCase(),m[3]]);if(++n%40000==0){prog?.(m.index/txt.length*.4);await new Promise(r=>setTimeout(r))}}
 const args=s=>{let i=0;const val=()=>{while(s[i]==' '||s[i]=='\n'||s[i]=='\r'||s[i]=='\t')i++;const c=s[i];if(c=='('){i++;const a=[];while(i<s.length){while(/[\s,]/.test(s[i]))i++;if(s[i]==')'){i++;break}a.push(val())}return a}if(c=="'"){let r='';i++;while(i<s.length){if(s[i]=="'"){if(s[i+1]=="'"){r+="'";i+=2;continue}i++;break}r+=s[i++]}return r}let j=i;while(j<s.length&&!/[,()]/.test(s[j]))j++;const t=s.slice(i,j).trim();i=j;if(s[i]=='('){const a=val();return{f:t,a}}if(t[0]=='#')return{r:+t.slice(1)};if(t=='$'||t=='*')return null;const q=+t;return t!==''&&!isNaN(q)?q:t},o=[];while(i<s.length){while(i<s.length&&/[\s,]/.test(s[i]))i++;if(i>=s.length)break;o.push(val())}return o};
 const K=new Map(),A=r=>{if(!r||r.r==null)return null;if(K.has(r.r))return K.get(r.r);const e=E.get(r.r);if(!e)return null;const v={t:e[0].replace(/^IFC/,''),a:args(e[1]),id:r.r};K.set(r.r,v);return v};
 let S=1;for(const [,e] of E)if(e[0]=='IFCSIUNIT'&&/\.LENGTHUNIT\./.test(e[1])){S=/\.MILLI\./.test(e[1])?.001:/\.CENTI\./.test(e[1])?.01:1;break}
 const pt=r=>{const a=A(r)?.a?.[0]||[0,0,0];return[+a[0]||0,+a[1]||0,+a[2]||0]},nz=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],ID=[1,0,0,0,1,0,0,0,1,0,0,0],ap=(m,p)=>[m[0]*p[0]+m[3]*p[1]+m[6]*p[2]+m[9],m[1]*p[0]+m[4]*p[1]+m[7]*p[2]+m[10],m[2]*p[0]+m[5]*p[1]+m[8]*p[2]+m[11]],mm=(a,b)=>{const r=[],z=[a[9],a[10],a[11]];for(let i=0;i<4;i++){const q=ap(a,[b[i*3],b[i*3+1],b[i*3+2]]);r.push(...(i<3?q.map((v,k)=>v-z[k]):q))}return r};
 const ax3=r=>{const e=A(r);if(!e)return ID;const o=pt(e.a[0]);if(e.t=='AXIS2PLACEMENT2D'){const x=e.a[1]?nz(pt(e.a[1])):[1,0,0];return[x[0],x[1],0,-x[1],x[0],0,0,0,1,...o]}const z=e.a[1]?nz(pt(e.a[1])):[0,0,1];let x=e.a[2]?pt(e.a[2]):Math.abs(z[0])>.9?[0,1,0]:[1,0,0];const y=nz(X(z,x));x=X(y,z);return[...x,...y,...z,...o]};
 const PM=new Map(),place=r=>{if(!r)return ID;if(PM.has(r.r))return PM.get(r.r);const e=A(r);const v=e?.t=='LOCALPLACEMENT'?mm(place(e.a[0]),ax3(e.a[1])):ID;PM.set(r.r,v);return v};
 const curve=r=>{const e=A(r);if(!e)return[];if(e.t=='POLYLINE')return e.a[0].map(pt);if(e.t=='INDEXEDPOLYCURVE')return(A(e.a[0])?.a[0]||[]).map(q=>[q[0],q[1],q[2]||0]);if(e.t=='COMPOSITECURVE')return e.a[0].flatMap(q=>{const s=A(q),c=curve(s?.a[2]);return s?.a[1]=='.F.'?c.reverse():c});if(e.t=='TRIMMEDCURVE'){const b=A(e.a[0]),g=x=>x?.find?.(q=>q?.r!=null),v=x=>x?.find?.(q=>q?.f)?.a?.[0];if(b?.t=='CIRCLE'){const M=ax3(b.a[0]),R=b.a[1];let s=v(e.a[1]),t=v(e.a[2]);if(s!=null&&t!=null){if(Math.max(Math.abs(s),Math.abs(t))>6.3){s*=Math.PI/180;t*=Math.PI/180}if(t<s)t+=2*Math.PI;const o=[];for(let i=0;i<=12;i++){const w=s+(t-s)*i/12;o.push(ap(M,[R*Math.cos(w),R*Math.sin(w),0]))}return o}}return[g(e.a[1]),g(e.a[2])].filter(Boolean).map(pt)}if(e.t=='CIRCLE'){const M=ax3(e.a[0]);return[...Array(24)].map((_,i)=>ap(M,[e.a[1]*Math.cos(i*Math.PI/12),e.a[1]*Math.sin(i*Math.PI/12),0]))}return[]};
 const prof=r=>{const e=A(r);if(!e)return[];const a=e.a;if(/^ARBITRARYCLOSED|^ARBITRARYPROFILEDEFWITHVOIDS/.test(e.t))return curve(a[2]);const M=a[2]?ax3(a[2]):ID,R=p=>p.map(q=>ap(M,[...q,0]));if(/CIRCLE/.test(e.t))return R([...Array(24)].map((_,i)=>[a[3]*Math.cos(i*Math.PI/12),a[3]*Math.sin(i*Math.PI/12)]));if(/^ISHAPE|^ASYMMETRICI/.test(e.t)){const w=a[3]/2,h=a[4]/2,t=a[5]/2,f=a[6];return R([[-w,-h],[w,-h],[w,-h+f],[t,-h+f],[t,h-f],[w,h-f],[w,h],[-w,h],[-w,h-f],[-t,h-f],[-t,-h+f],[-w,-h+f]])}if(/^LSHAPE/.test(e.t)){const h=a[3]/2,w=(a[4]||a[3])/2,t=a[5];return R([[-w,-h],[w,-h],[w,-h+t],[-w+t,-h+t],[-w+t,h],[-w,h]])}if(typeof a[3]=='number'&&typeof a[4]=='number'){const x=/RECTANGLE/.test(e.t)?a[3]/2:a[4]/2,y=/RECTANGLE/.test(e.t)?a[4]/2:a[3]/2;return R([[-x,-y],[x,-y],[x,y],[-x,y]])}return[]};
 let skip=0;const item=(r,M,o,d=0)=>{const e=A(r);if(!e||d>12)return;const a=e.a,w=p=>ap(M,p);switch(e.t){
  case'EXTRUDEDAREASOLID':case'EXTRUDEDAREASOLIDTAPERED':{let p=prof(a[0]);p=p.filter((q,i)=>{const b=p[(i+1)%p.length];return Math.hypot(q[0]-b[0],q[1]-b[1])>1e-7});if(p.length<3){skip++;return}const Q=mm(M,a[1]?ax3(a[1]):ID),v=nz(pt(a[2])),h=a[3];let s=0;for(let i=0;i<p.length;i++){const b=p[(i+1)%p.length];s+=p[i][0]*b[1]-b[0]*p[i][1]}if(s<0)p.reverse();const B=p.map(q=>ap(Q,[q[0],q[1],0])),T=p.map(q=>ap(Q,[q[0]+v[0]*h,q[1]+v[1]*h,v[2]*h]));for(const [i,j,k] of ear(p)){tri(o,B[i],B[k],B[j]);tri(o,T[i],T[j],T[k])}for(let i=0;i<p.length;i++){const j=(i+1)%p.length;tri(o,B[i],B[j],T[j]);tri(o,B[i],T[j],T[i])}return}
  case'FACETEDBREP':case'FACETEDBREPWITHVOIDS':case'MANIFOLDSOLIDBREP':case'ADVANCEDBREP':return item(a[0],M,o,d+1);
  case'CLOSEDSHELL':case'OPENSHELL':case'CONNECTEDFACESET':for(const f of a[0]){const F=A(f),bs=(F?.a[0]||[]).map(A),b=bs.find(q=>q?.t=='FACEOUTERBOUND')||bs[0],lp=A(b?.a[0]);if(lp?.t=='POLYLOOP')face(o,lp.a[0].map(q=>w(pt(q))));else skip++}return;
  case'FACEBASEDSURFACEMODEL':case'SHELLBASEDSURFACEMODEL':for(const q of a[0])item(q,M,o,d+1);return;
  case'TRIANGULATEDFACESET':case'TRIANGULATEDIRREGULARNETWORK':{const c=A(a[0]).a[0];for(const t of a[3])tri(o,...t.map(i=>w(c[i-1])));return}
  case'POLYGONALFACESET':{const c=A(a[0]).a[0];for(const f of a[2]){const F=A(f);if(F)face(o,F.a[0].map(i=>w(c[i-1])))}return}
  case'BOOLEANCLIPPINGRESULT':case'BOOLEANRESULT':return item(a[1],M,o,d+1);
  case'MAPPEDITEM':{const s=A(a[0]),t=A(a[1]),q=A(s?.a[1]);if(!q)return;const x=t?.a[0]?nz(pt(t.a[0])):[1,0,0],y=t?.a[1]?nz(pt(t.a[1])):[0,1,0],z=t?.a[4]?nz(pt(t.a[4])):X(x,y),k=t?.a[3]||1,T=[...x.map(v=>v*k),...y.map(v=>v*k),...z.map(v=>v*k),...pt(t?.a[2])];const O=ax3(s.a[0]);const N=mm(M,T);for(const i of q.a[3])item(i,mm(N,O),o,d+1);return}
  default:skip++}};
 const LV={};for(const [id,e] of E)if(e[0]=='IFCRELCONTAINEDINSPATIALSTRUCTURE'){const a=args(e[1]),s=A(a[5]);if(s?.t=='BUILDINGSTOREY')for(const q of a[4]||[])LV[q.r]=s.a[2]||'Kat'}
 const G={},cnt={},vol={};let c=0,off=null;for(const [id,e] of E){if(++c%4000==0){prog?.(.4+c/E.size*.6);await new Promise(r=>setTimeout(r))}const ty=e[0].slice(3);if(/OPENING|SPACE|GRID|ANNOTATION|VIRTUAL|PRODUCTDEF|SHAPE|^REL|PLACEMENT|POINT|DIRECTION/.test(ty)||!/^\s*'/.test(e[1]))continue;const a=args(e[1]);if(A(a[6])?.t!='PRODUCTDEFINITIONSHAPE')continue;
  const M=place(a[5]).map((v,i)=>v),nm=TR[ty]||'Diğer eleman',lv=LV[id]||'Kat bilgisi yok',o=[];for(const r of A(a[6]).a[2]||[]){const R=A(r);if(!R||/^(Axis|FootPrint|Box|Annotation|Plan)$/i.test(R.a[1]||'')||/Curve|Bounding/i.test(R.a[2]||''))continue;for(const i of R.a[3]||[])try{item(i,M,o)}catch{skip++}}
  if(!o.length)continue;let v=0;const b0=o.slice(0,3);for(let i=0;i<o.length;i+=18){const w=k=>[o[i+k]-b0[0],o[i+k+1]-b0[1],o[i+k+2]-b0[2]],p=w(0),q=w(6),r=w(12);v+=(p[0]*(q[1]*r[2]-q[2]*r[1])-p[1]*(q[0]*r[2]-q[2]*r[0])+p[2]*(q[0]*r[1]-q[1]*r[0]))/6}
  cnt[nm]=(cnt[nm]||0)+1;vol[nm]=(vol[nm]||0)+Math.abs(v)*S**3;off??=[o[0],o[1],0];const g=G[nm+'|'+lv]??={ty:nm,lv,p:[]};for(let i=0;i<o.length;i++)g.p.push(i%6<3?(o[i]-off[i%6])*S:o[i])}
 const gr=Object.values(G).map(g=>({ty:g.ty,lv:g.lv,c:CL[g.ty]||[.78,.82,.92,1],v:new Float32Array(g.p)}));if(!gr.length)throw Error('Modelde görüntülenebilen eleman bulunamadı.');
 /* büyük koordinatlarda doğruluk için merkez view() içinde çıkarılır */
 return{gr,cnt,vol,skip}}
return{decode,dxf,plan,view,ifc,box,area,len}})();
