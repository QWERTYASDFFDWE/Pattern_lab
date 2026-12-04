// V0.42: bounded 3D/4D scalar fields, rotated slices and sampled projections.
const SPACE42_FIELDS=['wave','shell','lattice','fold'];
const SPACE42_VIEWS=['slice','mean','max'];
function newSpace42(r){return {version:2,dim:r()<.5?3:4,field:pick(r,SPACE42_FIELDS),view:pick(r,SPACE42_VIEWS),angles:Array.from({length:6},()=>2*r()-1),offset:[2*r()-1,2*r()-1],p:Array.from({length:12},()=>2*r()-1),palette:Array.from({length:3},()=>Array.from({length:3},()=>r())),seed:uint(r)};}
function space42Valid(s){const v=(a,n,lo,hi)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isFinite(x)&&x>=lo&&x<=hi);return !!s&&[1,2].includes(s.version)&&[3,4].includes(s.dim)&&SPACE42_FIELDS.includes(s.field)&&SPACE42_VIEWS.includes(s.view)&&v(s.angles,6,-1,1)&&v(s.offset,2,-1,1)&&v(s.p,12,-1,1)&&Array.isArray(s.palette)&&s.palette.length===3&&s.palette.every(x=>v(x,3,0,1))&&Number.isInteger(s.seed)&&s.seed>=0&&s.seed<=4294967295;}
function breedSpace42(a,b,r,opt){let s=space42Valid(a)?clone(a):space42Valid(b)?clone(b):newSpace42(r),rate=Math.max(.05,Math.min(.85,opt.rate??.3)),str=Math.max(.04,Math.min(1,opt.strength??.35));if(space42Valid(b)){for(let k of ['dim','field','view','seed'])if(r()<rate*.35)s[k]=b[k];for(let k of ['angles','offset','p'])s[k]=s[k].map((x,i)=>r()<rate*.35?b[k][i]:x);s.palette=s.palette.map((x,i)=>r()<rate*.35?clone(b.palette[i]):x);}if(r()<rate*.25)s.dim=7-s.dim;if(r()<rate*.35)s.field=pick(r,SPACE42_FIELDS);if(r()<rate*.35)s.view=pick(r,SPACE42_VIEWS);if(r()<rate*.15)s.seed=uint(r);for(let k of ['angles','offset','p'])s[k]=s[k].map(x=>r()<rate?signed(x+normal(r)*str):x);s.palette=s.palette.map(c=>c.map(x=>r()<rate?clamp01(x+normal(r)*str):x));return s;}
function space42Basis(s){let n=s.dim,m=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>+(i===j))),pairs=[[0,1],[0,2],[1,2],[0,3],[1,3],[2,3]];for(let k=0;k<pairs.length;k++){let [i,j]=pairs[k];if(j>=n)continue;let c=Math.cos(s.angles[k]*Math.PI),q=Math.sin(s.angles[k]*Math.PI);for(let h=0;h<n;h++){let a=m[i][h],b=m[j][h];m[i][h]=c*a-q*b;m[j][h]=q*a+c*b;}}return m;}
function space42Field(s){let n=s.dim,p=s.p,r=rng(s.seed),freq=2+7*(p[0]+1)/2,centers=Array.from({length:3},()=>Array.from({length:n},()=>r()*1.8-.9)),phase=Array.from({length:n},()=>r()*6.2831853),q=new Float64Array(n);return v=>{let sum=0,r2=0;for(let i=0;i<n;i++){sum+=Math.sin(v[i]*freq*(1+.23*i)+phase[i]);r2+=v[i]*v[i];}switch(s.field){case 'wave':return clamp01(.5+.5*Math.sin(sum*(1.2+1.8*(p[1]+1)/2)+Math.cos(r2*freq*.7+p[2]*3)));case 'shell':{let d=Infinity;for(let c of centers){let a=0;for(let i=0;i<n;i++)a+=(v[i]-c[i])**2;d=Math.min(d,a);}return clamp01(.5+.5*Math.cos(Math.sqrt(d)*freq*1.8+p[3]*3+sum*.25));}case 'lattice':{let a=0;for(let i=0;i<n;i++){let b=Math.sin(v[i]*freq+phase[i]);a+=b*b;}return clamp01(.5+.5*Math.sin(a*2.8+sum*p[4]+p[5]*3));}default:{for(let i=0;i<n;i++)q[i]=v[i];let t=0;for(let k=0;k<4;k++){let norm=0;for(let i=0;i<n;i++){q[i]=Math.abs(q[i])*(1.25+.35*p[6])-(.65+.25*p[7]+.1*i);norm+=q[i]*q[i];}t+=Math.exp(-norm*(1.4+.8*p[8]));}return clamp01(.5+.5*Math.sin(t*freq*.8+p[9]*3));}}};}
function compileSpace42V1(g){let s=g.space42,e=getEngine(g),n=s.dim,m=space42Basis(s),field=space42Field(s),v=new Float64Array(n),base=e.blend<1?compileNeural(g):null,tmp=new Uint8ClampedArray(4),scale=.55+1.15*(s.p[10]+1)/2,span=.25+.8*(s.p[11]+1)/2,offset=s.offset,points=s.view==='slice'?[[0,0]]:n===3?[[-1,0],[-.5,0],[0,0],[.5,0],[1,0]]:[[-.75,-.75],[-.75,.75],[.75,-.75],[.75,.75],[0,0]];return(x,y,out,k)=>{let acc=0,best=0;for(let j=0;j<points.length;j++){let z=offset[0]+span*points[j][0],w=offset[1]+span*points[j][1];for(let i=0;i<n;i++)v[i]=scale*(m[i][0]*x+m[i][1]*y+m[i][2]*z+(n===4?m[i][3]*w:0));let a=field(v);acc+=a;best=Math.max(best,a);}let t=2*(s.view==='max'?best:acc/points.length),i=Math.min(1,Math.floor(t)),f=t-i;if(base)base(x,y,tmp,0);for(let c=0;c<3;c++)out[k+c]=255*(s.palette[i][c]*(1-f)+s.palette[i+1][c]*f)*e.blend+(base?tmp[c]*(1-e.blend):0);out[k+3]=255;};}
// V2: normalized Gauss-Legendre quadrature for means, nested grids for maxima.
// V1 retains the original implementation and sampling order, without migration.
function space42Points(s){
  if(s.view==='slice')return [[0,0,1]];
  if(s.view==='max'){
    if(s.dim===3)return Array.from({length:9},(_,i)=>[i/4-1,0,1]);
    return [[-.75,-.75,1],[-.75,.75,1],[.75,-.75,1],[.75,.75,1],[0,0,1],[-1,0,1],[1,0,1],[0,-1,1],[0,1,1]];
  }
  if(s.dim===3){
    const a=Math.sqrt(5-2*Math.sqrt(10/7))/3,b=Math.sqrt(5+2*Math.sqrt(10/7))/3;
    const wa=(322+13*Math.sqrt(70))/1800,wb=(322-13*Math.sqrt(70))/1800;
    return [[-b,0,wb],[-a,0,wa],[0,0,64/225],[a,0,wa],[b,0,wb]];
  }
  const a=Math.sqrt(3/5),axis=[[-a,5/18],[0,4/9],[a,5/18]];
  return axis.flatMap(([z,wz])=>axis.map(([w,ww])=>[z,w,wz*ww]));
}
function compileSpace42(g){
  const s=g.space42;
  if(s.version===1)return compileSpace42V1(g);
  const e=getEngine(g),n=s.dim,m=space42Basis(s),field=space42Field(s),v=new Float64Array(n);
  const base=e.blend<1?compileNeural(g):null,tmp=new Uint8ClampedArray(4);
  const scale=.55+1.15*(s.p[10]+1)/2,span=.25+.8*(s.p[11]+1)/2;
  // Precompute hidden-coordinate contributions once per compile; no per-pixel allocations.
  const points=space42Points(s).map(([z,w,weight])=>({weight,hidden:m.map(row=>row[2]*(s.offset[0]+span*z)+(n===4?row[3]*(s.offset[1]+span*w):0))}));
  return(x,y,out,k)=>{
    let acc=0,best=0;
    for(const p of points){
      for(let i=0;i<n;i++)v[i]=scale*(m[i][0]*x+m[i][1]*y+p.hidden[i]);
      const a=field(v);
      acc+=a*p.weight;best=Math.max(best,a);
    }
    const t=2*clamp01(s.view==='max'?best:acc),i=Math.min(1,Math.floor(t)),f=t-i;
    if(base)base(x,y,tmp,0);
    for(let c=0;c<3;c++)out[k+c]=255*(s.palette[i][c]*(1-f)+s.palette[i+1][c]*f)*e.blend+(base?tmp[c]*(1-e.blend):0);
    out[k+3]=255;
  };
}
function space42Describe(g){
  const s=g.space42,count=s.version===1?(s.view==='slice'?1:5):space42Points(s).length;
  return `${s.dim}D · ${s.field} · ${s.view} · ${count}개 표본 · v${s.version}`;
}
