// RAVON IMPERIAL: семь форм макарон, витрина с физикой и матрица с ножом.
// Размеры в сантиметрах. Геометрия строится кодом: сечение едет по кривой постоянного изгиба и кручения.
import * as T from './three.slim.js';

const TAU=Math.PI*2,{sin,cos,sqrt,abs,min,max,floor,PI}=Math;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);

/* ---------- формы ----------
   k изгиб, t кручение, w собственный поворот сечения (рад/см), L длина, cut наклон среза,
   tube: r внешний радиус, i внутренний, n рёбра, e высота ребра; star: спираль; rod: сплошной пруток */
// zoom: во сколько раз ближе камера, чтобы мелкие формы были видны; fill: поправка на рыхлость кучи
export const SHAPES={
  penne:   {kind:'tube',r:.45,i:.30,n:20,e:.034,L:3.9,k:0,t:0,w:0,cut:1,rings:2,ball:.42,fill:1.05,zoom:1},
  elbow:   {kind:'tube',r:.36,i:.225,n:14,e:.05,L:2.5,k:1.18,t:.05,w:0,cut:0,rings:13,ball:.33,fill:1.26,zoom:.84},
  twist:   {kind:'tube',r:.32,i:.19,n:12,e:.07,L:3.3,k:1.5,t:.42,w:0,cut:0,rings:18,ball:.29,fill:1.12,zoom:.8},
  long:    {kind:'tube',r:.32,i:.19,n:0,e:0,L:4.1,k:.30,t:.62,w:0,cut:0,rings:14,ball:.32,fill:.8,zoom:.97},
  fusilli: {kind:'star',r:.46,i:.10,L:3.1,k:0,t:0,w:4.6,cut:0,rings:40,ball:.37,fill:1.55,zoom:.88},
  vermicelli:{kind:'rod',r:.078,n:6,L:2.7,k:.16,t:.1,w:0,cut:0,rings:6,ball:.25,fill:1.07,bundle:8,zoom:.68},
  curls:   {kind:'rod',r:.125,n:9,L:4.6,k:1.75,t:.30,w:0,cut:0,rings:30,ball:.20,fill:.84,zoom:.7}
};

// точка и оси кривой с постоянными k и t
function frame(s,S,o){
  const {k,t}=S;
  if(k<1e-4){o.p.set(0,s,0);o.t.set(0,1,0);o.n.set(1,0,0);o.b.set(0,0,-1);}
  else{
    const d=k*k+t*t,a=k/d,b=t/d,c=1/sqrt(d),u=s/c;
    o.p.set(a*cos(u)-a,b*u,a*sin(u));
    o.t.set(-a*sin(u)/c,b/c,a*cos(u)/c);
    o.n.set(-cos(u),0,-sin(u));
    o.b.crossVectors(o.t,o.n);
  }
  if(S.w){const q=S.w*s,cs=cos(q),sn=sin(q),n=o.n.clone();o.n.multiplyScalar(cs).addScaledVector(o.b,sn);o.b.multiplyScalar(cs).addScaledVector(n,-sn);}
  return o;
}
const F=()=>({p:V(),t:V(),n:V(),b:V()});

function section(S){
  const out=[],inn=[];
  if(S.kind==='tube'){
    const N=S.n?S.n*3:22;
    for(let i=0;i<N;i++){const a=i/N*TAU,r=S.r*(1+(S.n?S.e*(cos(a*S.n)):0));out.push([cos(a)*r,sin(a)*r]);}
    for(let i=0;i<N;i++){const a=i/N*TAU;inn.push([cos(a)*S.i,sin(a)*S.i]);}
  }else if(S.kind==='star'){
    const w=.105;                                    // полутолщина лопасти
    for(let b=0;b<3;b++){
      const a=b*TAU/3,A=[cos(a),sin(a)],P=[-sin(a),cos(a)],q=(u,v)=>out.push([A[0]*u+P[0]*v,A[1]*u+P[1]*v]);
      q(.17,-w*1.15);q(S.r*.62,-w*.9);q(S.r*.93,-w*.86);q(S.r,-w*.35);q(S.r,w*.35);q(S.r*.93,w*.86);q(S.r*.62,w*.9);q(.17,w*1.15);
    }
  }else for(let i=0;i<S.n;i++){const a=i/S.n*TAU;out.push([cos(a)*S.r,sin(a)*S.r]);}
  return{out,inn};
}

// сборка: стенка, внутренняя стенка, торцы. len можно задать длиннее для матрицы
export function geometry(id,{center=true,len,hi=false}={}){
  const S0=SHAPES[id],S=hi?{...S0,rings:S0.rings>2?S0.rings*3:2,...(S0.kind==='rod'?{n:22}:{})}:S0,L=len||S.L,{out,inn}=section(S),pos=[],nor=[],ins=[],idx=[],f=F(),R=S.rings;
  const c=V();if(center){for(let i=0;i<=8;i++)c.add(frame(L*i/8,S,f).p);c.multiplyScalar(1/9);}
  const pt=(s,q)=>{const sh=S.cut?q[0]*S.cut:0;frame(s+sh,S,f);return V().copy(f.p).addScaledVector(f.n,q[0]).addScaledVector(f.b,q[1]).sub(c);};
  const wall=(sec,flip)=>{
    const N=sec.length,b0=pos.length/3,P=[];
    for(let j=0;j<R;j++)for(let i=0;i<N;i++)P.push(pt(L*j/(R-1),sec[i]));
    for(let j=0;j<R;j++)for(let i=0;i<N;i++){
      const u=P[j*N+(i+1)%N].clone().sub(P[j*N+(i+N-1)%N]),v=P[min(R-1,j+1)*N+i].clone().sub(P[max(0,j-1)*N+i]),n=u.cross(v).normalize();if(flip)n.negate();
      const p=P[j*N+i];pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);ins.push(flip?1:0);
      if(j<R-1){const a=b0+j*N+i,b=b0+j*N+(i+1)%N,d=a+N,e=b+N;flip?idx.push(a,d,b,b,d,e):idx.push(a,b,d,b,e,d);}
    }
    return P;
  };
  wall(out,false);if(inn.length)wall(inn,true);
  for(const end of[0,1]){                             // торцы
    const s=end*L,b0=pos.length/3,N=out.length;frame(s,S,f);
    const n=f.t.clone();if(S.cut)n.addScaledVector(f.n,-S.cut).normalize();if(!end)n.negate();
    const add=(p,q)=>{pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);ins.push(.25);};
    if(inn.length){
      for(let i=0;i<N;i++){add(pt(s,out[i]));add(pt(s,inn[i]));}
      for(let i=0;i<N;i++){const a=b0+i*2,b=b0+((i+1)%N)*2;end?idx.push(a,b,a+1,b,b+1,a+1):idx.push(a,a+1,b,b,a+1,b+1);}
    }else{
      add(pt(s,[0,0]));for(let i=0;i<N;i++)add(pt(s,out[i]));
      for(let i=0;i<N;i++){const a=b0+1+i,b=b0+1+(i+1)%N;end?idx.push(b0,a,b):idx.push(b0,b,a);}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('aIn',new T.Float32BufferAttribute(ins,1));g.setIndex(idx);
  return g;
}

/* ---------- материал: сухая паста твёрдых сортов, янтарная и чуть просвечивает ---------- */
const AO={value:new T.Vector3(1,0,0)};           // глубина кучи, сила затемнения
export function pastaMaterial({ao=false,...opt}={}){
  const m=new T.MeshStandardMaterial({color:0xf6bb2c,roughness:.42,metalness:0,envMapIntensity:.40,...opt});
  m.onBeforeCompile=s=>{
    s.uniforms.uAO=ao?AO:{value:new T.Vector3(1,0,0)};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aIn;varying float vIn;varying vec3 vWp;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvIn=aIn;vec4 wp0=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp0=instanceMatrix*wp0;\n#endif\nvWp=(modelMatrix*wp0).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vIn;varying vec3 vWp;uniform vec3 uAO;\nfloat hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}')
      .replace('#include <color_fragment>',`#include <color_fragment>
        diffuseColor.rgb*=mix(vec3(1.),vec3(.88,.56,.26),smoothstep(.3,1.,vIn));
        float gr=hs(floor(vWp*46.));diffuseColor.rgb*=.965+.07*gr;
        float dp=smoothstep(-.52,.36,vWp.z/uAO.x);diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.40,.235,.10),vec3(1.),dp),uAO.y);`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float fr=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
        totalEmissiveRadiance+=vec3(1.,.55,.08)*(.012+.15*fr*fr*fr)*(1.-.6*vIn)*diffuseColor.g;`);
  };
  return m;
}

/* ---------- свет студии ---------- */
function studio(r){
  const s=new T.Scene(),box=new T.Mesh(new T.BoxGeometry(20,20,20),new T.MeshBasicMaterial({color:0xb9b0a0,side:T.BackSide}));s.add(box);
  const pan=(x,y,z,w,h,c)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c,c,c*.96),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};
  pan(-6,8,5,7,5,7);pan(7,5,6,3,8,3.4);pan(0,9.5,-2,12,4,4);pan(0,-9,2,16,10,.55);
  const p=new T.PMREMGenerator(r),t=p.fromScene(s,.03).texture;p.dispose();return t;
}
function makeRenderer(canvas,dpr){
  const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power',preserveDrawingBuffer:!!globalThis.__shot});
  r.setPixelRatio(dpr||min(globalThis.devicePixelRatio||1,2));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=.97;
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;return r;
}
function lights(scene,w,h){
  const d=new T.DirectionalLight(0xfff6e8,4.0);d.position.set(-w*.5,h*1.35,5.4);d.target.position.set(0,h*.3,0);d.castShadow=true;
  const c=d.shadow.camera;c.left=-w*.62;c.right=w*.62;c.top=h*.9;c.bottom=-h*.7;c.near=.5;c.far=h*2+26;d.shadow.mapSize.set(1536,1024);d.shadow.radius=5;d.shadow.bias=-.0006;d.shadow.normalBias=.03;
  scene.add(d,d.target,new T.HemisphereLight(0xfff3da,0xd97a10,.34));return d;
}
let sd=20121;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;export const seed=v=>{sd=v;};
const tint=()=>{const c=new T.Color();const v=rnd();return c.setRGB(.95+.1*v,.93+.11*rnd(),.86+.2*rnd());};

/* ---------- физика: твёрдые тела из шариков, поправки по положению ---------- */
export class World{
  constructor(S,W,H,D,n){
    Object.assign(this,{S,W,H,D,n:0,cap:n,open:false,g:-26,soft:.3,rest:1.8,mu:.6});
    const f=F(),c=V(),m=max(2,Math.ceil(S.L/(S.ball*(S.kind==='rod'?3.1:1.7))));this.m=m;
    for(let i=0;i<=8;i++)c.add(frame(S.L*i/8,S,f).p);c.multiplyScalar(1/9);
    this.loc=[];let rg=0;for(let i=0;i<m;i++){const p=frame(S.L*(i+.5)/m,S,f).p.clone().sub(c);this.loc.push(p);rg+=p.lengthSq();}
    this.iI=1/(rg/m+S.ball*S.ball*.5);
    const A=k=>new Float32Array(n*k);Object.assign(this,{x:A(3),q:A(4),v:A(3),o:A(3),xp:A(3),qp:A(4),s:A(3*m),sp:A(3*m)});
    this.fing=null;this.calm=0;this.sl=new Int16Array(n);this.ct=new Uint8Array(n);this.en=A(1);Object.assign(this,{vp:A(3),op:A(3),_a:[0,0,0],_b:[0,0,0],nc:0,hs:n*m*2+1,hst:new Int32Array(n*m*2+2),hit:new Int32Array(n*m),hk:new Int32Array(n*m),ci:new Int32Array(n*m*12),cf:new Float32Array(n*m*54)});            // sl: сколько подшагов тело почти стоит, en: его скорость
  }
  rain(H){                                             // макароны стоят слоями над окном и начинают падать
    const {S,W,D}=this,w=W-.6,R=S.ball,cx=Math.max(3,floor(w/(S.L*.62))),dy=R*3.1;for(let i=0;i<this.cap;i++){const r=floor(i/cx);this.add(((i%cx)+.5)/cx*w-w/2+(rnd()-.5)*.4,H+1+r*dy,(rnd()-.5)*(D-2.4*R),false);}
  }
  free(){this.open=true;this.g=-60;this.sl.fill(0);}
  add(x,y,z,flat){const i=this.n++;this.x.set([x,y,z],i*3);const q=new T.Quaternion();if(flat){q.setFromAxisAngle(V(0,0,1),PI/2+(rnd()-.5)*1.5).premultiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),(rnd()-.5)*1.1)).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),rnd()*TAU));}else q.set(rnd()-.5,rnd()-.5,rnd()-.5,rnd()-.5).normalize();this.q.set([q.x,q.y,q.z,q.w],i*4);this.norm(i);this.v.fill(0,i*3,i*3+3);this.o.set([rnd()*4-2,rnd()*4-2,rnd()*4-2],i*3);}
  norm(i){const q=this.q,j=i*4,l=1/sqrt(q[j]**2+q[j+1]**2+q[j+2]**2+q[j+3]**2);q[j]*=l;q[j+1]*=l;q[j+2]*=l;q[j+3]*=l;}
  balls(x,q,out){
    const m=this.m;for(let i=0;i<this.n;i++){const a=q[i*4],b=q[i*4+1],c=q[i*4+2],d=q[i*4+3];
      for(let k=0;k<m;k++){const p=this.loc[k],tx=2*(b*p.z-c*p.y),ty=2*(c*p.x-a*p.z),tz=2*(a*p.y-b*p.x),o=(i*m+k)*3;
        out[o]=x[i*3]+p.x+d*tx+b*tz-c*ty;out[o+1]=x[i*3+1]+p.y+d*ty+c*tx-a*tz;out[o+2]=x[i*3+2]+p.z+d*tz+a*ty-b*tx;}}
  }
  push(i,rx,ry,rz,nx,ny,nz,l){                         // сдвиг и поворот тела i на поправку l вдоль n в точке r
    const x=this.x,q=this.q,a=i*3,b=i*4;x[a]+=nx*l;x[a+1]+=ny*l;x[a+2]+=nz*l;
    const k=l*this.iI*.5,tx=(ry*nz-rz*ny)*k,ty=(rz*nx-rx*nz)*k,tz=(rx*ny-ry*nx)*k,X=q[b],Y=q[b+1],Z=q[b+2],w=q[b+3];
    q[b]+=tx*w+ty*Z-tz*Y;q[b+1]+=ty*w+tz*X-tx*Z;q[b+2]+=tz*w+tx*Y-ty*X;q[b+3]-=tx*X+ty*Y+tz*Z;
  }
  w(rx,ry,rz,nx,ny,nz){const a=ry*nz-rz*ny,b=rz*nx-rx*nz,c=rx*ny-ry*nx;return 1+(a*a+b*b+c*c)*this.iI;}
  cell(a,b,c){return abs((a*92837111)^(b*689287499)^(c*283923481))%this.hs;}
  hash(){                                              // решётка для поиска соседних шариков
    const {s,hs}=this,N=this.n*this.m,C=this.S.ball*2.02,st=this.hst,it=this.hit,h=this.hk;st.fill(0);
    for(let k=0;k<N;k++)st[h[k]=this.cell(floor(s[k*3]/C),floor(s[k*3+1]/C),floor(s[k*3+2]/C))]++;
    let a=0;for(let i=0;i<=hs;i++){a+=st[i];st[i]=a;}for(let k=N-1;k>=0;k--)it[--st[h[k]]]=k;
  }
  at(k,o){                                             // где шарик k прямо сейчас, с учётом уже сделанных поправок
    const i=(k/this.m)|0,p=this.loc[k-i*this.m],q=this.q,b=i*4,A=q[b],B=q[b+1],c=q[b+2],d=q[b+3],tx=2*(B*p.z-c*p.y),ty=2*(c*p.x-A*p.z),tz=2*(A*p.y-B*p.x),x=this.x;
    o[0]=x[i*3]+p.x+d*tx+B*tz-c*ty;o[1]=x[i*3+1]+p.y+d*ty+c*tx-A*tz;o[2]=x[i*3+2]+p.z+d*tz+A*ty-B*tx;
  }
  keep(i,j,ax,ay,az,bx,by,bz,nx,ny,nz){                // запоминаем касание для прохода по скоростям
    this.ct[i]=1;if(j>=0)this.ct[j]=1;if(this.nc*9>=this.cf.length)return;const c=this.nc++;this.ci[c*2]=i;this.ci[c*2+1]=j;const f=this.cf,e=c*9;f[e]=ax;f[e+1]=ay;f[e+2]=az;f[e+3]=bx;f[e+4]=by;f[e+5]=bz;f[e+6]=nx;f[e+7]=ny;f[e+8]=nz;
  }
  side(k,nx,ny,nz,lim,mu){                             // стенка: точка не уходит за n·p = lim
    const i=(k/this.m)|0,a=this._a,x=this.x,R=this.S.ball;this.at(k,a);const d=lim+R-(a[0]*nx+a[1]*ny+a[2]*nz);if(d<=0)return;
    const rx=a[0]-x[i*3]-nx*R,ry=a[1]-x[i*3+1]-ny*R,rz=a[2]-x[i*3+2]-nz*R,e=k*3,sp=this.sp;
    let tx=a[0]-sp[e],ty=a[1]-sp[e+1],tz=a[2]-sp[e+2];const dn=tx*nx+ty*ny+tz*nz,pen=min(d,this.soft+max(0,-dn));this.push(i,rx,ry,rz,nx,ny,nz,pen/this.w(rx,ry,rz,nx,ny,nz));
    tx-=dn*nx;ty-=dn*ny;tz-=dn*nz;const l=sqrt(tx*tx+ty*ty+tz*tz);if(l>1e-7){tx/=l;ty/=l;tz/=l;this.push(i,rx,ry,rz,tx,ty,tz,-min(l,mu*pen)/this.w(rx,ry,rz,tx,ty,tz));}
    this.keep(i,-1,rx,ry,rz,0,0,0,nx,ny,nz);
  }
  step(dt,sub=3){
    const {n,m,x,q,v,o,xp,qp,s,sp,W,D,sl,en,vp,op,ci,cf}=this,R=this.S.ball,h=dt/sub,C=R*2.02,N=n*m,A=this._a,B=this._b,wk=5.6*R*R;let fast=0;
    for(let it=0;it<sub;it++){
      xp.set(x);qp.set(q);this.nc=0;this.ct.fill(0);
      for(let i=0;i<n;i++){const a=i*3,b=i*4;v[a+1]+=this.g*h;
        const sp2=v[a]**2+v[a+1]**2+v[a+2]**2;if(sp2>900){const k=30/sqrt(sp2);v[a]*=k;v[a+1]*=k;v[a+2]*=k;}
        x[a]+=v[a]*h;x[a+1]+=v[a+1]*h;x[a+2]+=v[a+2]*h;
        const X=q[b],Y=q[b+1],Z=q[b+2],w=q[b+3],k=h*.5,P=o[a]*k,Q=o[a+1]*k,E=o[a+2]*k;q[b]+=P*w+Q*Z-E*Y;q[b+1]+=Q*w+E*X-P*Z;q[b+2]+=E*w+P*Y-Q*X;q[b+3]-=P*X+Q*Y+E*Z;this.norm(i);}
      vp.set(v);op.set(o);this.balls(xp,qp,sp);this.balls(x,q,s);this.hash();const st=this.hst,hit=this.hit;
      for(let k=0;k<N;k++){
        const i=(k/m)|0;const gx=floor(s[k*3]/C),gy=floor(s[k*3+1]/C),gz=floor(s[k*3+2]/C);
        for(let c3=13;c3<27;c3++){
          const a=((c3/9)|0)-1,b=((c3/3|0)%3)-1,c=c3%3-1,H=this.cell(gx+a,gy+b,gz+c);
          for(let u=st[H],e=st[H+1];u<e;u++){const k2=hit[u];if(c3===13&&k2<=k)continue;const j=(k2/m)|0;if(j===i||(sl[i]>72&&sl[j]>72))continue;
            if(c3!==13&&(floor(s[k2*3]/C)!==gx+a||floor(s[k2*3+1]/C)!==gy+b||floor(s[k2*3+2]/C)!==gz+c))continue;
            const o1=k*3,o2=k2*3;let nx=s[o1]-s[o2],ny=s[o1+1]-s[o2+1],nz=s[o1+2]-s[o2+2],d2=nx*nx+ny*ny+nz*nz;if(d2>=wk)continue;
            if(sl[i]>72&&en[j]>4.5)sl[i]=0;if(sl[j]>72&&en[i]>4.5)sl[j]=0;
            this.at(k,A);this.at(k2,B);nx=A[0]-B[0];ny=A[1]-B[1];nz=A[2]-B[2];d2=nx*nx+ny*ny+nz*nz;if(d2>=4*R*R||d2<1e-9)continue;
            const d=sqrt(d2);nx/=d;ny/=d;nz/=d;
            let tx=(A[0]-sp[o1])-(B[0]-sp[o2]),ty=(A[1]-sp[o1+1])-(B[1]-sp[o2+1]),tz=(A[2]-sp[o1+2])-(B[2]-sp[o2+2]);
            const dn=tx*nx+ty*ny+tz*nz,pen=min(2*R-d,this.soft+max(0,-dn)),mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,mz=(A[2]+B[2])/2;   // глубокое наложение расходится плавно
            const ax=mx-x[i*3],ay=my-x[i*3+1],az=mz-x[i*3+2],bx=mx-x[j*3],by=my-x[j*3+1],bz=mz-x[j*3+2],la=pen/(this.w(ax,ay,az,nx,ny,nz)+this.w(bx,by,bz,nx,ny,nz));
            this.push(i,ax,ay,az,nx,ny,nz,la);this.push(j,bx,by,bz,nx,ny,nz,-la);
            tx-=dn*nx;ty-=dn*ny;tz-=dn*nz;const tl=sqrt(tx*tx+ty*ty+tz*tz);
            if(tl>1e-7){tx/=tl;ty/=tl;tz/=tl;const f=min(tl,this.mu*pen)/(this.w(ax,ay,az,tx,ty,tz)+this.w(bx,by,bz,tx,ty,tz));this.push(i,ax,ay,az,tx,ty,tz,-f);this.push(j,bx,by,bz,tx,ty,tz,f);}
            this.keep(i,j,ax,ay,az,bx,by,bz,nx,ny,nz);
          }}
      }
      const fi=this.fing;
      for(let k=0;k<N;k++){const e=k*3,sx=s[e],sy=s[e+1],sz=s[e+2];
        if(!this.open&&sy<R*1.5)this.side(k,0,1,0,0,.7);
        if(sx<-W/2+R*1.5)this.side(k,1,0,0,-W/2,.2);else if(sx>W/2-R*1.5)this.side(k,-1,0,0,-W/2,.2);
        if(sz<-D/2+R*1.5)this.side(k,0,0,1,-D/2,.12);else if(sz>D/2-R*1.5)this.side(k,0,0,-1,-D/2,.12);
        if(fi){const i=(k/m)|0,dx=sx-fi.x,dy=sy-fi.y,dz=(sz-fi.z)*.8,l=sqrt(dx*dx+dy*dy+dz*dz),p=fi.r+R-l;if(p>0&&l>1e-4){sl[i]=0;this.push(i,(sx-x[i*3])*.6,(sy-x[i*3+1])*.6,(sz-x[i*3+2])*.6,dx/l,dy/l,dz/l,min(p,.16)*.5);}}
      }
      for(let i=0;i<n;i++){const a=i*3,b=i*4;this.norm(i);
        for(let c=0;c<3;c++)v[a+c]=(x[a+c]-xp[a+c])/h*.996;
        const dx=q[b+3]*-qp[b]+q[b]*qp[b+3]-q[b+1]*qp[b+2]+q[b+2]*qp[b+1],dy=q[b+3]*-qp[b+1]+q[b]*qp[b+2]+q[b+1]*qp[b+3]-q[b+2]*qp[b],dz=q[b+3]*-qp[b+2]-q[b]*qp[b+1]+q[b+1]*qp[b]+q[b+2]*qp[b+3];
        const dw=q[b+3]*qp[b+3]+q[b]*qp[b]+q[b+1]*qp[b+1]+q[b+2]*qp[b+2],sg=(dw<0?-2:2)/h*.99;o[a]=dx*sg;o[a+1]=dy*sg;o[a+2]=dz*sg;}
      // касания не добавляют скорости: то, что родилось из раздвижения наложений, гасим
      const rel=(V,O,i,x,y,z,nx,ny,nz)=>{const a=i*3;return(V[a]+O[a+1]*z-O[a+2]*y)*nx+(V[a+1]+O[a+2]*x-O[a]*z)*ny+(V[a+2]+O[a]*y-O[a+1]*x)*nz;};
      const kick=(i,x,y,z,nx,ny,nz,l)=>{const a=i*3,k=l*this.iI;v[a]+=nx*l;v[a+1]+=ny*l;v[a+2]+=nz*l;o[a]+=(y*nz-z*ny)*k;o[a+1]+=(z*nx-x*nz)*k;o[a+2]+=(x*ny-y*nx)*k;};
      for(let c=0;c<this.nc;c++){const i=ci[c*2],j=ci[c*2+1],e=c*9,ax=cf[e],ay=cf[e+1],az=cf[e+2],bx=cf[e+3],by=cf[e+4],bz=cf[e+5],nx=cf[e+6],ny=cf[e+7],nz=cf[e+8];
        const now=rel(v,o,i,ax,ay,az,nx,ny,nz)-(j<0?0:rel(v,o,j,bx,by,bz,nx,ny,nz)),was=rel(vp,op,i,ax,ay,az,nx,ny,nz)-(j<0?0:rel(vp,op,j,bx,by,bz,nx,ny,nz)),ex=now-max(0,was);
        if(ex>0){const l=-ex/(this.w(ax,ay,az,nx,ny,nz)+(j<0?0:this.w(bx,by,bz,nx,ny,nz)));kick(i,ax,ay,az,nx,ny,nz,l);if(j>=0)kick(j,bx,by,bz,nx,ny,nz,-l);}}
      for(let i=0;i<n;i++){const a=i*3,b=i*4,E=en[i]=abs(v[a])+abs(v[a+1])+abs(v[a+2])+(abs(o[a])+abs(o[a+1])+abs(o[a+2]))*R;
        if(!this.ct[i]&&sl[i]<=72){sl[i]=0;if(it===sub-1)fast=max(fast,E);continue;}   // в воздухе не тормозим
        if(E<9){v[a]*=.988;v[a+1]*=.988;v[a+2]*=.988;o[a]*=.94;o[a+1]*=.94;o[a+2]*=.94;}
        if(E<4.5){if((sl[i]+=E<this.rest?3:1)>72){sl[i]=75;for(let c=0;c<3;c++){x[a+c]=xp[a+c];v[a+c]=o[a+c]=0;}for(let c=0;c<4;c++)q[b+c]=qp[b+c];en[i]=0;continue;}}else sl[i]=0;
        if(it===sub-1)fast=max(fast,E);}
    }
    this.calm=fast<this.rest?this.calm+1:0;return fast;
  }
}

/* ---------- витрина: куча макарон за плёнкой пачки ---------- */
export class Heap{
  // unit: ширина окна в сантиметрах для перьев, tall: высота полного кадра в долях ширины, pile: заранее уложенная куча
  constructor(canvas,{shape='penne',dpr,unit=10.8,tall=1.4,level=.95,pile}={}){
    this.level=level;this.unit=unit;this.tall=tall;this.shape=shape;
    this.c=canvas;this.r=makeRenderer(canvas,dpr);this.scene=new T.Scene();this.scene.environment=studio(this.r);
    this.cam=new T.PerspectiveCamera(24,1,1,160);this.mat=pastaMaterial({ao:true});this.run=false;this.m4=new T.Matrix4();this.qq=new T.Quaternion();this.pp=V();this.one=V(1,1,1);
    this.fill(shape,pile);
  }
  size(){                                              // кадр всегда нижняя часть одного и того же полного вида, поэтому совпадает с картинкой-заглушкой
    const w=this.w=this.c.clientWidth||this.c.width,h=this.h=this.c.clientHeight||this.c.height,W=this.W=this.unit*SHAPES[this.shape].zoom,F=W*this.tall;this.H=W*h/w;this.D=this.unit<14?2.9:3.4;AO.value.set(this.D,.92,0);
    const d=W*this.tall/2/Math.tan(12*PI/180);this.cam.aspect=1/this.tall;this.cam.position.set(0,F*.5+d*.10+.35,d+this.D/2);this.cam.lookAt(0,F*.5+.25,0);const fh=w*this.tall;this.cam.setViewOffset(w,fh,0,fh-h,w,h);this.cam.updateProjectionMatrix();this.r.setSize(w,h,false);
    for(const l of[...this.scene.children])if(l.isLight){if(l.target)this.scene.remove(l.target);this.scene.remove(l);l.dispose?.();}
    lights(this.scene,W,W*(this.unit<14?.95:.4));
  }
  count(S){const one=S.kind==='rod'?S.ball*S.ball*PI*S.L*1.5:S.r*S.r*PI*S.L*1.75;return max(18,min(460,Math.round(this.W*this.H*.78*this.level*this.D/one*1.12*S.fill)));}
  fill(shape,pile){
    this.shape=shape;this.size();const S=SHAPES[shape],n=pile?pile.n:this.count(S),B=S.bundle||1;
    if(this.mesh){this.scene.remove(this.mesh);this.mesh.geometry.dispose();this.mesh.dispose();}
    const g=geometry(shape),M=this.mesh=new T.InstancedMesh(g,this.mat,n*B);M.instanceMatrix.setUsage(T.DynamicDrawUsage);M.castShadow=M.receiveShadow=true;M.frustumCulled=false;seed(77);for(let i=0;i<n*B;i++)M.setColorAt(i,tint());this.scene.add(M);
    this.off=Array.from({length:B},(_,i)=>i?{p:V((rnd()-.5)*.7,(rnd()-.5)*.6,(rnd()-.5)*.6),q:new T.Quaternion().setFromAxisAngle(V(rnd()-.5,rnd()-.5,rnd()-.5).normalize(),rnd()*1.3)}:null);
    const w=this.world=new World(S,this.W+1.6,this.H,this.D,n);
    if(pile){w.n=n;for(let i=0;i<n*3;i++)w.x[i]=pile.a[i]/1e3;for(let i=0;i<n*4;i++)w.q[i]=pile.a[n*3+i]/32767;w.sl.fill(75);w.calm=99;}else{seed((performance.now()*7|0)+1);w.rain(this.H);}
    this.t=0;this.draw();
  }
  pour(shape){                                         // старые высыпаются вниз, новые сыплются сверху
    if(shape===this.shape&&!this.next)return;this.next=shape;this.world.free();this.t=0;this.start();
  }
  draw(){
    const w=this.world,M=this.mesh,B=this.off.length;let k=0;
    for(let i=0;i<w.n;i++){this.pp.set(w.x[i*3],w.x[i*3+1],w.x[i*3+2]);this.qq.set(w.q[i*4],w.q[i*4+1],w.q[i*4+2],w.q[i*4+3]);
      for(let b=0;b<B;b++){const o=this.off[b];if(o){const p=o.p.clone().applyQuaternion(this.qq).add(this.pp),q=this.qq.clone().multiply(o.q);this.m4.compose(p,q,this.one);}else this.m4.compose(this.pp,this.qq,this.one);M.setMatrixAt(k++,this.m4);}}
    M.count=k;M.instanceMatrix.needsUpdate=true;this.r.render(this.scene,this.cam);
  }
  start(){if(this.run)return;this.run=true;let last=0;const f=t=>{if(!this.run)return;const dt=last?min(.032,(t-last)/1000):.016;last=t;const w=this.world;w.step(dt,3);
      if(this.next){let hi=-99;for(let i=0;i<w.n;i++)hi=max(hi,w.x[i*3+1]);if(hi<-1.5){const s=this.next;this.next=null;this.fill(s);}}
      this.draw();if(w.fing||this.next)this.t=0;if((w.calm>20||(this.t+=dt)>7)&&!this.next&&!w.fing){this.run=false;w.calm=21;return;}   // через 7 секунд тишины останавливаем расчёт
      requestAnimationFrame(f);};requestAnimationFrame(f);}
  stop(){this.run=false;}
  point(cx,cy){                                        // палец или курсор в сантиметрах сцены
    if(cx===null){this.world.fing=null;return;}
    const b=this.c.getBoundingClientRect(),x=((cx-b.left)/b.width-.5)*this.W,y=(1-(cy-b.top)/b.height)*this.H;this.world.fing={x,y,z:.35*this.D,r:min(1.15,this.W*.075)};this.world.calm=0;this.t=0;this.start();
  }
  hop(){const w=this.world;w.sl.fill(0);for(let i=0;i<w.n;i++){w.v[i*3+1]+=7+rnd()*7;w.v[i*3]+=(rnd()-.5)*5;w.o[i*3]+=(rnd()-.5)*12;w.o[i*3+2]+=(rnd()-.5)*12;}w.calm=0;this.t=0;this.start();}
}
export const unpack=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const a=new Int16Array(u.buffer);return{n:a.length/7,a};};

/* ---------- матрица: тесто выходит, нож режет ---------- */
export class Press{
  constructor(canvas,{shape='penne',dpr}={}){
    this.c=canvas;this.r=makeRenderer(canvas,dpr);this.r.localClippingEnabled=true;this.scene=new T.Scene();this.scene.environment=studio(this.r);
    this.cam=new T.PerspectiveCamera(26,1,1,80);this.mat=pastaMaterial();this.wet=pastaMaterial({color:0xf6c44a,roughness:.30});this.wet.clippingPlanes=[new T.Plane(V(0,-1,0),0)];this.wet.clipShadows=true;
    const brass=new T.MeshStandardMaterial({color:0xd79a3c,metalness:1,roughness:.27,envMapIntensity:1.1}),steel=new T.MeshStandardMaterial({color:0xe6eaf0,metalness:1,roughness:.2,envMapIntensity:1.15});this.dark=new T.MeshBasicMaterial({color:0x4a2208});this.pin=new T.MeshStandardMaterial({color:0xf0c069,metalness:1,roughness:.3});
    this.die=new T.Group();const add=(g,m,y)=>{const e=new T.Mesh(g,m);e.position.y=y;e.castShadow=e.receiveShadow=true;this.die.add(e);return e;};
    add(new T.CylinderGeometry(3.15,3.15,.9,72),brass,.47);add(new T.CylinderGeometry(3.45,3.45,.34,72),brass,.98);add(new T.CylinderGeometry(3.15,2.98,.1,72),brass,-.03+.05);
    for(let i=0;i<8;i++){const a=(i+.5)/8*TAU,b=add(new T.CylinderGeometry(.14,.14,.12,6),steel,1.2);b.position.x=cos(a)*3.0;b.position.z=sin(a)*3.0;}
    this.knife=new T.Group();const sh=new T.Shape();sh.moveTo(0,-.2);sh.lineTo(3.0,-.3);sh.lineTo(3.2,-.05);sh.lineTo(3.02,.3);sh.lineTo(0,.24);const bl=new T.Mesh(new T.ShapeGeometry(sh),steel);bl.material.side=T.DoubleSide;bl.rotation.x=-PI/2-.42;const b2=bl.clone();const kg=new T.Group();kg.add(b2);kg.rotation.y=PI;this.knife.add(bl,kg);const hub=new T.Mesh(new T.CylinderGeometry(.34,.4,.42,32),steel);hub.position.y=-.06;hub.castShadow=true;this.knife.add(hub);this.knife.position.y=-.24;
    this.holes=new T.Group();this.scene.add(this.die,this.knife,this.holes);this.N=6;this.a=0;this.drops=[];this.run=false;this.size();this.set(shape);
  }
  size(){const w=this.c.clientWidth||this.c.width,h=this.c.clientHeight||this.c.height;this.cam.aspect=w/h;const span=w/h<1?8.0:8.6,wide=max(span/(w/h),span*.92),d=wide/2/Math.tan(13*PI/180);this.cam.position.set(0,-wide*.36-3.1,d);this.cam.lookAt(0,-wide*.36+.55,0);this.cam.updateProjectionMatrix();this.r.setSize(w,h,false);
    for(const l of[...this.scene.children])if(l.isLight)this.scene.remove(l);const s=lights(this.scene,9,9);s.position.set(-5,-1.5,12);s.target.position.set(0,-2,0);const top=new T.DirectionalLight(0xffffff,1.2);top.position.set(3,8,6);this.scene.add(top);this.low=-wide*.95;}
  set(shape){
    const S=this.S=SHAPES[shape];this.shape=shape;const nest=S.bundle?[[0,0],...Array.from({length:6},(_,i)=>[cos(i/6*TAU)*.36,sin(i/6*TAU)*.36])]:[[0,0]];this.N=6*nest.length;this.cap=this.N*3;for(const m of[this.str,this.fall])if(m){this.scene.remove(m);m.geometry.dispose();}
    const g=geometry(shape,{center:false});this.str=new T.InstancedMesh(g,this.wet,this.N);this.fall=new T.InstancedMesh(g,this.mat,this.cap+2);for(const m of[this.str,this.fall]){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;this.scene.add(m);}for(let i=0;i<this.cap+2;i++)this.fall.setColorAt(i,tint());this.fall.count=0;this.drops=[];
    this.holes.clear();const rad=1.95;this.pos=[];
    for(let i=0;i<this.N;i++){const h=(i/nest.length)|0,[ox,oz]=nest[i%nest.length],a=h/6*TAU+PI/2,p=V(cos(a)*rad+ox,0,-sin(a)*rad+oz);this.pos.push({p,a});const G=new T.Group();G.position.copy(p);G.rotation.y=a;const flat=(ge,m,y)=>{const e=new T.Mesh(ge,m);e.rotation.x=PI/2;e.position.y=y;G.add(e);};
      flat(new T.RingGeometry(S.r*1.25+.06,S.r*1.25+.2,40),this.pin,-.052);const {out,inn}=section(S),sp=new T.Shape(out.map(q=>({x:q[0]*1.06,y:q[1]*1.06})));flat(new T.ShapeGeometry(sp),this.dark,-.056);
      if(inn.length){const pn=new T.Shape(inn.map((q,k)=>{const n=S.k&&q[0]<0&&abs(q[1])<S.i*.45?.62:1;return{x:q[0]*n,y:q[1]*n};}));flat(new T.ShapeGeometry(pn),this.pin,-.06);}this.holes.add(G);}
    this.len=this.pos.map(({a})=>S.L*(1-(((a-this.a)%PI+PI)%PI)/PI));this.pose();this.draw();
  }
  mat4(i,u,out){                                       // кривая едет сама по себе: в точке u она всегда выходит из отверстия
    const f=frame(u,this.S,this._f||(this._f=F())),A=this._A||(this._A=new T.Matrix4()),B=this._B||(this._B=new T.Matrix4());
    const t=f.t.clone(),n=f.n,b=f.b;A.makeBasis(n,t,b.clone().negate()).setPosition(f.p);A.invert();
    const {p,a}=this.pos[i];B.makeRotationY(a).setPosition(p.x,-.05,p.z);return out.multiplyMatrices(B,A);
  }
  pose(){const m=this._m||(this._m=new T.Matrix4());for(let i=0;i<this.N;i++){this.str.setMatrixAt(i,this.mat4(i,max(.02,this.len[i]),m));}this.str.instanceMatrix.needsUpdate=true;this.knife.rotation.y=this.a;}
  tick(dt){
    const S=this.S,w=1.05,da=w*dt,a0=this.a;this.a+=da;const v=S.L*w/PI;
    for(let i=0;i<this.N;i++){this.len[i]+=v*dt;const d=((this.pos[i].a-a0)%PI+PI)%PI;
      if(d<da){const M=this.mat4(i,min(S.L,this.len[i]),new T.Matrix4()),p=V(),q=new T.Quaternion(),s=V();M.decompose(p,q,s);if(this.drops.length>=this.cap)this.drops.shift();this.drops.push({p,q,v:V((rnd()-.5)*1.4,-1.2,(rnd()-.5)*1.2+.5),o:V((rnd()-.5)*5,(rnd()-.5)*3,(rnd()-.5)*5)});this.len[i]=0;}}
    const dq=new T.Quaternion(),mid=frame(S.L/2,S,F()).p;
    this.drops=this.drops.filter(d=>{d.v.y-=13*dt;const c=mid.clone().applyQuaternion(d.q).add(d.p).addScaledVector(d.v,dt);dq.setFromAxisAngle(d.o.clone().normalize(),d.o.length()*dt);d.q.premultiply(dq).normalize();d.p.copy(c).sub(mid.clone().applyQuaternion(d.q));return d.p.y>this.low-6;});
    this.pose();const m=new T.Matrix4(),o=V(1,1,1);this.drops.forEach((d,i)=>this.fall.setMatrixAt(i,m.compose(d.p,d.q,o)));this.fall.count=this.drops.length;this.fall.instanceMatrix.needsUpdate=true;
  }
  draw(){this.r.render(this.scene,this.cam);}
  start(){if(this.run)return;this.run=true;let last=0;const f=t=>{if(!this.run)return;const dt=last?min(.04,(t-last)/1000):.016;last=t;this.tick(dt);this.draw();requestAnimationFrame(f);};requestAnimationFrame(f);}
  stop(){this.run=false;}
}

/* ---------- портрет формы для карточек: 1–4 макаронины крупно, прозрачный фон ---------- */
const POSE={
  penne:[.93,[[-.42,.12,0],[.25,.35,-1.02]],[[.72,-.62,-.75],[-.35,.9,.62]]],
  elbow:[1.36,[[-.62,.55,0],[.25,.1,.35]],[[.62,.28,-.45],[.5,-.5,2.3]],[[-.28,-.78,.25],[-.2,.5,3.9]]],
  twist:[1.4,[[-.72,.42,0],[.35,.25,.2]],[[.74,.42,-.4],[.2,-.6,2.6]],[[.02,-.8,.35],[-.35,.35,4.2]]],
  long:[1.0,[[-.85,.25,0],[.2,.2,-.75]],[[.42,.42,-.6],[-.15,.8,.35]],[[.05,-.95,.35],[.3,-.4,-1.75]]],
  fusilli:[1.1,[[-.55,.28,0],[.25,.3,-.85]],[[.66,-.5,-.5],[-.2,.7,.75]]],
  vermicelli:[1.12],
  curls:[1.72,[[-.62,.5,0],[.95,.1,.2]],[[.62,.55,-.3],[.7,-.35,2.2]],[[-.5,-.62,.3],[1.1,.3,3.4]],[[.62,-.5,.1],[.8,.15,5.0]]]
};
export function single(canvas,shape,{dpr=1,zoom=1}={}){
  const r=makeRenderer(canvas,dpr),s=new T.Scene();s.environment=studio(r);const S=SHAPES[shape],[z,...ps]=POSE[shape],w=canvas.clientWidth||canvas.width,h=canvas.clientHeight||canvas.height,cam=new T.PerspectiveCamera(20,w/h,1,60),g=new T.Group(),mat=pastaMaterial(),geo=geometry(shape,{hi:true});
  const add=(p,e)=>{const m=new T.Mesh(geo,mat);m.position.set(...p);m.rotation.set(...e);m.castShadow=m.receiveShadow=true;g.add(m);};
  if(S.bundle)for(let i=0;i<64;i++){const a=rnd()*TAU,q=sqrt(rnd())*1.05;add([cos(a)*q*1.15,sin(a)*q*.8,(rnd()-.5)*1.3],[(rnd()-.5)*.8,(rnd()-.5)*.9,rnd()*PI]);}else for(const[p,e]of ps)add(p,e);
  s.add(g);cam.position.set(0,.5,(5.4/z/zoom)/2/Math.tan(10*PI/180));cam.lookAt(0,-.05,0);const l=lights(s,4.4,4.4);l.position.set(-3.2,5.2,5.6);r.setSize(w,h,false);r.render(s,cam);return r;
}
