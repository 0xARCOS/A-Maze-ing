/* Maqueta 3D del laberinto (WebGL sin librerías), para la página y el vídeo. */
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ez=x=>{x=cl(x);return x*x*(3-2*x)};
const DIR={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]},NEVER=1e6;
/* Convierte la grabación en datos por celda. */
function maze(m){
  const {w,h}=m,at=(x,y)=>y*w+x,open=Array.from({length:w*h},()=>[NEVER,NEVER,NEVER,NEVER]),hex=m.rows.map(r=>[...r].map(c=>parseInt(c,16)));
  for(const [s,x,y,d] of m.opened){const i="NESW".indexOf(d),[a,b]=DIR[d];open[at(x,y)][i]=Math.min(open[at(x,y)][i],s);const o=open[at(x+a,y+b)],j=(i+2)%4;o[j]=Math.min(o[j],s)}
  const dist=new Array(w*h).fill(NEVER);dist[0]=0;for(const [x,y,d] of m.reached)if(d<dist[at(x,y)])dist[at(x,y)]=d;
  const path=[[0,0]];for(const c of m.path){const [x,y]=path.at(-1),[a,b]=DIR[c];path.push([x+a,y+b])}
  const order=new Array(w*h).fill(NEVER);path.forEach(([x,y],i)=>order[at(x,y)]=i);
  return {...m,open,hex,dist,path,order,at,far:Math.max(...m.reached.map(r=>r[2])),free:(x,y,d)=>!(hex[y][x]>>"NESW".indexOf(d)&1)};
}
/* matrices */
const mul=(a,b)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o};
function camera(eye,to,fov,asp,shift=0){
  const n=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},x3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],d3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const f=n(to.map((v,i)=>v-eye[i])),s=n(x3(f,Math.abs(f[1])>.9995?[0,0,-1]:[0,1,0])),u=x3(s,f),t=1/Math.tan(fov/2),a=.04,z=200;
  return {eye,m:mul(new Float32Array([t/asp,0,0,0,0,t,0,0,0,-shift,(z+a)/(a-z),-1,0,0,2*z*a/(a-z),0]),new Float32Array([s[0],u[0],-f[0],0,s[1],u[1],-f[1],0,s[2],u[2],-f[2],0,-d3(s,eye),-d3(u,eye),d3(f,eye),1]))};
}
const project=(cam,p)=>{const m=cam.m,q=[0,1,3].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]);return [q[0]/q[2],q[1]/q[2],q[2]]};
/* Cámara que orbita y se aleja lo justo para que quepa todo. */
function orbit(m,yaw,pitch,asp,o={}){
  const fov=o.fov||.6,c=o.at||[0,0,0],lim=o.fit||.94,dir=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],mk=D=>camera(dir.map((v,i)=>c[i]+v*D),c,fov,asp,o.shift||0);
  let a=2,b=190;const X=m.w/2+.3,Z=m.h/2+.3,ok=k=>[[-X,-Z],[X,-Z],[-X,Z],[X,Z]].every(([x,z])=>[-1.3,.6].every(y=>{const p=project(k,[x,y,z]);return p[2]>0&&Math.abs(p[0])<lim&&Math.abs(p[1]-(o.shift||0))<(o.fitY||lim)}));
  for(let i=0;i<22;i++){const q=(a+b)/2;ok(mk(q))?b=q:a=q}return mk(b/(o.zoom||1));
}
const VS=`precision highp float;attribute vec3 p;attribute vec4 a,b,c;uniform mat4 M;uniform vec3 off,scl;uniform float build,flood,wh,drain,r42;varying vec3 P;varying vec2 uv;varying vec4 A,O;varying float K,hh;
void main(){vec3 q=p;K=a.x;uv=b.xy;A=vec4(a.yzw,b.z);O=c;hh=p.y;
if(K<.5){float k=1.-smoothstep(0.,7.,build-c.x);q.y=q.y*wh*k-.04*(1.-k);}
else if(K<1.5){}
else if(K<2.5){float l=smoothstep(0.,1.6,flood-a.z);if(a.w>90000.)l*=1.-drain;q.y=l*.17-.03;}
else if(K<3.5){q.y=q.y*(wh+.05+r42*.75);}
else if(K>4.5)q=q*scl+off;
P=q;gl_Position=M*vec4(q,1.);}`;
const FS=`precision highp float;uniform vec3 eye,fogc,tint;uniform float build,flood,wh,drain,r42,time,fog,gold,glow;varying vec3 P;varying vec2 uv;varying vec4 A,O;varying float K,hh;
float ns(vec2 p){return sin(p.x*3.1+time*1.7)*sin(p.y*2.7-time*1.3)+.5*sin((p.x+p.y)*5.3+time*2.3);}
float up(float o){return 1.-smoothstep(0.,7.,build-o);}
void main(){vec3 c;float n=A.x;vec3 top=vec3(1.,.945,.86),sx=vec3(.945,.51,.42),sz=vec3(.52,.235,.42);
if(K<.5){c=n<.5?top:n<1.5?sx:sz;if(n>.5)c=mix(c*vec3(.72,.62,.82),c,smoothstep(0.,.75,hh));}
else if(K<1.5){c=mix(vec3(.985,.80,.62),vec3(.965,.755,.58),mod(floor(A.y+.5),2.));float s=0.,L=.62*wh;
 s=max(s,up(O.w)*(1.-smoothstep(L*.9,L,uv.x)));s=max(s,up(O.x)*(1.-smoothstep(L*.62,L*.72,uv.y)));
 float ao=0.;ao+=up(O.w)*exp(-uv.x*9.)+up(O.y)*exp(-(1.-uv.x)*9.)+up(O.x)*exp(-uv.y*9.)+up(O.z)*exp(-(1.-uv.y)*9.);
 c=mix(c,vec3(.74,.45,.52),s*.62);c*=1.-.22*min(ao,1.);
 if(A.w<90000.&&gold>A.w){float d=max(abs(uv.x-.5),abs(uv.y-.5));c=mix(c,vec3(1.,.80,.16),.9*(1.-smoothstep(.40,.5,d)));}}
else if(K<2.5){float l=flood-A.y;if(l<.02||(A.z>90000.&&drain>.97))discard;float r=ns(P.xz*2.);float f=1.-smoothstep(0.,2.6,l);
 c=mix(vec3(.02,.47,.55),vec3(.07,.70,.70),.5+.35*r);c+=.35*smoothstep(1.05,1.35,r);c=mix(c,vec3(.93,1.,.97),f*.85);
 vec3 v=normalize(eye-P);c=mix(c,fogc,.55*pow(1.-max(v.y,0.),4.));if(A.z<90000.&&gold>A.z)c=mix(c,vec3(1.,.77,.12)+.025*r,.94);}
else if(K<3.5){vec3 t=mix(vec3(.24,.20,.42),vec3(1.,.80,.18),glow);c=n<.5?t*1.12:n<1.5?t*.78:t*.52;}
else if(K<4.5){c=n<.5?vec3(.90,.60,.50):n<1.5?vec3(.80,.42,.42):vec3(.42,.19,.36);c=mix(c*.55,c,smoothstep(-1.7,0.,P.y));}
else{c=tint*(n<.5?1.15:n<1.5?.85:.62);}
float d=length(eye-P);c=mix(c,fogc,1.-exp(-d*d*fog*fog));gl_FragColor=vec4(c,1.);}`;
function scene(canvas){
  const g=canvas.getContext("webgl",{antialias:true,alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true}),pr=g.createProgram();
  for(const [t,s] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));g.attachShader(pr,o)}
  g.linkProgram(pr);g.useProgram(pr);const U={};for(let i=0;i<g.getProgramParameter(pr,g.ACTIVE_UNIFORMS);i++){const n=g.getActiveUniform(pr,i).name;U[n]=g.getUniformLocation(pr,n)}
  const mesh=f=>{const v=[];f(v);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);return {b,n:v.length/14}};
  /* vértice: posición, (tipo, cara, dato, orden), (u, v, orden), abertura */
  const quad=(v,P,uv,a,b,c)=>{for(const i of [0,1,2,0,2,3])v.push(...P[i],...a,...uv[i],b,...c)},UV=[[0,0],[1,0],[1,1],[0,1]];
  const box=(v,x0,y0,z0,x1,y1,z1,k,d,o,c)=>{const q=(n,P)=>quad(v,P,UV,[k,n,d,o],o,c);q(0,[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]]);q(1,[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]]);q(1,[[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]]);q(2,[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]]);q(2,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]])};
  const cube=mesh(v=>box(v,-.5,0,-.5,.5,1,.5,5,0,0,[0,0,0,0]));let cur,solid,water;
  function load(m){
    cur=m;const X=-m.w/2,Z=-m.h/2,T=.09;for(const x of [solid,water])if(x)g.deleteBuffer(x.b);
    solid=mesh(v=>{
      box(v,X-.35,-1.7,Z-.35,-X+.35,-.08,-Z+.35,4,0,0,[0,0,0,0]);
      for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const i=m.at(x,y),o=m.open[i],a=X+x,b=Z+y;
        if(m.hex[y][x]===15)box(v,a+.02,0,b+.02,a+.98,1,b+.98,3,0,0,[0,0,0,0]);
        else quad(v,[[a,0,b],[a+1,0,b],[a+1,0,b+1],[a,0,b+1]],UV,[1,0,x+y,m.order[i]],m.order[i],o);
        const wall=(d,x0,z0,x1,z1)=>box(v,x0,0,z0,x1,1,z1,0,0,0,[o[d],0,0,0]);
        wall(0,a+T,b-T,a+1-T,b+T);wall(3,a-T,b+T,a+T,b+1-T);if(y===m.h-1)wall(2,a+T,b+1-T,a+1-T,b+1+T);if(x===m.w-1)wall(1,a+1-T,b+T,a+1+T,b+1-T)}
      for(let y=0;y<=m.h;y++)for(let x=0;x<=m.w;x++){const c=(q,r,d)=>q>=0&&r>=0&&q<m.w&&r<m.h?m.open[m.at(q,r)][d]:-1;const s=Math.max(c(x-1,y-1,1),c(x,y-1,3),c(x-1,y,1),c(x,y,3),c(x-1,y-1,2),c(x-1,y,0),c(x,y-1,2),c(x,y,0));box(v,X+x-T,0,Z+y-T,X+x+T,1,Z+y+T,0,0,0,[s,0,0,0])}
    });
    water=mesh(v=>{for(const [x,y,d0] of [[0,0,0],...m.reached]){const i=m.at(x,y);if(d0!==m.dist[i])continue;const a=X+x,b=Z+y;quad(v,[[a,0,b],[a+1,0,b],[a+1,0,b+1],[a,0,b+1]],UV,[2,0,d0,m.order[i]],m.order[i],[0,0,0,0])}});
  }
  const L=["p","a","b","c"].map(n=>g.getAttribLocation(pr,n));
  const put=x=>{g.bindBuffer(g.ARRAY_BUFFER,x.b);let o=0;L.forEach((l,i)=>{const n=i?4:3;if(l>=0){g.enableVertexAttribArray(l);g.vertexAttribPointer(l,i===2?3:n,g.FLOAT,false,56,o)}o+=(i===2?3:n)*4});g.drawArrays(g.TRIANGLES,0,x.n)};
  /* cubos: [[x, altura, y, ancho, alto, [r,g,b]], …] en coordenadas de celda */
  function render(cam,s={},cubes=[]){
    g.viewport(0,0,canvas.width,canvas.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.enable(g.DEPTH_TEST);
    g.uniformMatrix4fv(U.M,false,cam.m);g.uniform3f(U.eye,...cam.eye);g.uniform3f(U.fogc,...(s.fogc||[.99,.80,.70]));
    const d={build:NEVER/2,flood:-1,wh:.55,drain:0,r42:0,time:0,fog:0,gold:-1,glow:0};for(const k in d)if(U[k])g.uniform1f(U[k],s[k]??d[k]);
    put(solid);put(water);for(const [x,y,z,w,h,c] of cubes){g.uniform3f(U.off,x+.5-cur.w/2,y,z+.5-cur.h/2);g.uniform3f(U.scl,w,h,w);g.uniform3f(U.tint,...c);put(cube)}
  }
  return {load,render,get m(){return cur}};
}
const RED=[.90,.22,.25],GOLD=[1,.80,.16],INK=[.24,.20,.42],TEAL=[.05,.62,.64];
/* Entrada y salida: dos postes. */
const gates=(m,t,k=1)=>[[0,0,0,.42,(1.5+.12*Math.sin(t*4))*k,TEAL],[m.w-1,0,m.h-1,.42,(1.9+.16*Math.sin(t*4+1))*k,RED]];
