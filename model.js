const T=THREE,canvas=$('#machine'),stage=$('#stage'),V=(x,y,z)=>new T.Vector3(x,z,-y),scene=new T.Scene(),cam=new T.OrthographicCamera(-400,400,400,-400,.1,5000)
let renderer
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio))}catch{}
const orbit=new T.OrbitControls(cam,canvas),ray=new T.Raycaster()
orbit.enablePan=false;orbit.maxPolarAngle=Math.PI*.76;orbit.minZoom=.45;orbit.maxZoom=5;orbit.addEventListener('change',()=>dirty=true)
const mats={},meshes=[],groups=[],labels3=[],extras=[]
function mat(c){
 if(typeof c==='object')return c
 return mats[c]??=new T.MeshStandardMaterial({color:'#'+c,roughness:.48,metalness:.22})
}
const group=p=>{let g=new T.Group();p.add(g);return g},root=group(scene),samps=group(scene),light=group(scene)
function add(g,geo,c,x,y,z){let m=new T.Mesh(geo,mat(c));m.position.copy(V(x,y,z));g.add(m);return m}
function box(g,c,x,y,z,w,l,h,r=0){return add(g,r?new T.RoundedBoxGeometry(w,h,l,2,r):new T.BoxGeometry(w,h,l),c,x,y,z)}
function cyl(g,c,x,y,z,r,l,v=[0,0,1]){let o=add(g,new T.CylinderGeometry(r,r,l,32),c,x,y,z);o.quaternion.setFromUnitVectors(V(0,0,1),V(...v));return o}
function tex(w,h,cb){let c=document.createElement('canvas');c.width=w;c.height=h;cb(c.getContext('2d'),w,h);const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;return m}
const env=tex(512,256,(c,w,h)=>{let g=c.createLinearGradient(0,0,0,h);['#effbff','#d8edf6','#506575','#253641','#eef4f8'].forEach((v,i)=>g.addColorStop(i/4,v));c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='white';[12,157,320,450].forEach(x=>c.fillRect(x,26,58,79))});env.mapping=T.EquirectangularReflectionMapping;scene.environment=env
scene.add(new T.HemisphereLight(0xf2fcff,0xadd2e8,1.32))
for(let [x,y,z,a] of [[-500,-890,950,2.0],[430,210,460,1.2],[420,-640,60,.45]]){let b=new T.DirectionalLight(0xffffff,a);b.position.copy(V(x,y,z));scene.add(b)}
const shield=new T.MeshPhysicalMaterial({color:0x489caa,transparent:true,opacity:.12,side:T.DoubleSide,depthWrite:false}),pickmat=new T.MeshStandardMaterial({color:0xfaab31,roughness:.43})
const groupsByKey={}
for(let o of parts){
 let key=o.g+':'+o.m
 if(!groupsByKey[key]){let g=group(root);groupsByKey[key]=g;g.userData={g:o.g,m:o.m};groups.push(g)}
 let g=groupsByKey[key],c=o.g===7?shield:o.c
 let m=o.v?cyl(g,c,...o.p,...o.d,o.v):box(g,c,...o.p,...o.d,o.n==='2020'?1.1:Math.min(...o.d)>12?1.4:0)
 if(o.ry)m.rotation.z=-o.ry
 m.userData={orig:m.material,i:o.g,part:o};meshes.push(m)
 if(o.n==='2020'){
  let axis=o.d.findIndex(i=>i>20)
  for(let a of [-1,1])for(let j=0;j<3;j++)if(j!==axis){
   let p=o.p.slice(),d=[5,5,5];p[j]+=a*10;d[j]=.24;d[axis]=o.d[axis]-.8;box(g,'485f70',...p,...d)
   for(let u of [-1,1]){let p1=p.slice();p1[3-j-axis]+=u*4;d[3-j-axis]=.75;box(g,'e1e8ef',...p1,...d)}
  }
 }
 if(o.h)for(let [x,y,d] of o.h)cyl(g,'708493',x+o.p[0],y+o.p[1],o.p[2]-o.d[2]/2-.22,d*.68,.45).userData.hole=true
}
const ground=new T.MeshBasicMaterial({map:tex(512,512,(c,w,h)=>{let f=c.createRadialGradient(256,256,20,256,256,255);f.addColorStop(0,'rgba(19,61,85,.26)');f.addColorStop(.66,'rgba(19,61,85,.15)');f.addColorStop(1,'rgba(19,61,85,0)');c.fillStyle=f;c.fillRect(0,0,512,512)}),transparent:true,depthWrite:false})
add(samps,new T.PlaneGeometry(970,780),ground,0,0,-20).rotation.x=-Math.PI/2
box(samps,'9babb7',0,0,-8,498,491,15,6)
let topmap=tex(1024,1024,(c,w,h)=>{c.fillStyle='#e2ebf0';c.fillRect(0,0,w,h)
 for(let y=32;y<h;y+=48)for(let x=32;x<w;x+=48){c.fillStyle='#8ea6b9';c.beginPath();c.arc(x,y,3,0,7);c.fill()}
 for(let i=0;i<3;i++){let x=512+(i-1)*288;c.fillStyle='#d4e5e8';c.fillRect(x-134,377,268,270);c.strokeStyle='#6c9ca9';c.lineWidth=3;c.setLineDash([12,8]);c.strokeRect(x-134,377,268,270);c.fillStyle='#006565';c.font='bold 43px Arial';c.textAlign='center';c.fillText('ABC'[i],x,704)}})
add(samps,new T.PlaneGeometry(495,487),new T.MeshBasicMaterial({map:topmap}),0,0,-.15).rotation.x=-Math.PI/2
const alu='98acb9'
box(samps,alu,-140,0,32.5,90,75,65,1)
box(samps,alu,0,0,27.5,100,80,55,.5)
for(let [x,y,z,w,d,h] of [[-35,0,66.5,30,80,23],[-10,0,57.5,20,80,5],[35,0,57.5,30,80,5],[10,32.5,57.5,20,15,5],[10,-32.5,57.5,20,15,5]])box(samps,alu,x,y,z,w,d,h)
function curveZ(x,y){return 60+(12+32*Math.sin(2*Math.PI*x/100))*Math.cos(Math.PI*x/100)**2*Math.cos(Math.PI*y/80)**2}
let geo=new T.PlaneGeometry(100,80,64,48),p=geo.attributes.position
for(let i=0;i<p.count;i++)p.setZ(i,curveZ(p.getX(i),p.getY(i)))
geo.computeVertexNormals()
add(samps,geo,new T.MeshStandardMaterial({color:0x9baebb,side:T.DoubleSide}),140,0,0).rotation.x=-Math.PI/2
for(let k of [-1,1]){box(samps,alu,140+49.9*k,0,30,.2,80,60);box(samps,alu,140,39.9*k,30,100,.2,60)}
function cable(g,pts,r){return add(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(t=>V(...t))),32,r,7,false),'203548',0,0,0)}
for(let k of [-1,1])cable(groupsByKey[(k<0?3:8)+':0'],[[k*225,0,395],[k*229,28,403],[k*226,64,394],[k*221,172,375],[k*204,194,326],[k*202,192,172]],2.1)
for(let k of [-1,1])cable(groupsByKey[(k<0?4:5)+':2'],[[0,k*110,396],[0,k*114,407],[5,k*101,413],[9,k*45,409],[12,15,402]],1.5)
function line(parent,pts,c,opacity=1){let b=new T.Line(new T.BufferGeometry().setFromPoints(pts.map(t=>V(...t))),new T.LineBasicMaterial({color:c,transparent:true,opacity,depthWrite:false}));parent.add(b);return b}
for(let k of [-1,1]){
 let g=group(light);extras.push(g)
 let w=330*Math.hypot(1,88/270)*Math.tan(Math.PI/9),y=-k*88/270*60,tri=new T.BufferGeometry()
 tri.setFromPoints([V(0,k*88,330),V(w,y,0),V(-w,y,0)])
 add(g,tri,new T.MeshBasicMaterial({color:0x00ec7c,transparent:true,opacity:.31,side:T.DoubleSide,depthWrite:false}),0,0,0)
 line(g,[[-w,y,0],[0,k*88,330],[w,y,0]],0x01ba71,.82)
 box(g,new T.MeshBasicMaterial({color:0x00d881}),0,y,1,2*w,1.8,1.7)
}
const raysD=[-1,1].map((k,i)=>line(scene,[[k*192,0,335],[0,0,60]],i?0xf28213:0x146bfa,1))
const stripe=new T.Group();light.add(stripe)
const neon=new T.MeshBasicMaterial({color:0x00ff72})
for(let i=0;i<101;i++)box(stripe,neon,i-50,0,50,1.2,2,1.4)
function updateLine(s,y,k){
 stripe.children.forEach((child,i)=>{
  let x=i-50,h=[65,x< -20?78:60,60][s],q
  for(let r=0;r<5;r++){q=y+k*88/270*(h-60);if(s===1&&x>=0&&x<20)h=Math.abs(q)<25?55:60;if(s===2)h=curveZ(x,q)}
  child.visible=Math.abs(q)<(s?40:37.5)&&Math.abs(x)<(s?50:45)
  child.position.copy(V(x,q-y,h+.6))
 })
}
const lt=document.createElement('div')
const indicators=[4,5].map((i,j)=>cyl(groupsByKey[i+':2'],new T.MeshBasicMaterial({color:0x03ff84}),0,(2*j-1)*87.65,329,5,1,[0,(2*j-1)*.30986,.95078]))
lt.style='position:absolute;inset:0;pointer-events:none;z-index:1';stage.append(lt)
const planD=group(scene)
for(let k of [-1,1]){
 let fan=group(planD)
 const tri=new T.BufferGeometry().setFromPoints([V(0,k*88,306),V(-64,0,306),V(64,0,306)])
 add(fan,tri,new T.MeshBasicMaterial({color:0x00ca76,transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false}),0,0,0)
 line(fan,[[0,k*88,306],[-64,0,306],[64,0,306],[0,k*88,306]],0x039761)
}
function setView(v){
 view=v;if(v===3)pause()
 let o=[[410,-1320,895],[1400,-5,340],[232,-760,-86],[665,-1440,810],[0,-.01,1280]][v]
 orbit.target.copy(V(0,0,v===2?375:v===4?360:240));cam.position.copy(V(...o));cam.zoom=1;orbit.update()
 if(v===2||v===4){guard=false;if(chosen===7)chosen=-1}
 controls();dirty=true
}
function zoom(n){cam.zoom=Math.max(.45,Math.min(5,cam.zoom/n));cam.updateProjectionMatrix();dirty=true}
let pointer
canvas.addEventListener('pointerdown',e=>pointer=[e.clientX,e.clientY])
canvas.addEventListener('pointerup',e=>{
 if(!pointer||Math.hypot(e.clientX-pointer[0],e.clientY-pointer[1])>5)return
 let b=canvas.getBoundingClientRect();ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},cam)
 let hit=ray.intersectObjects(meshes.filter(m=>m.visible&&m.parent.visible&&m.userData.i!==7),false)[0]
 if(hit)pick(hit.object.userData.i);else{chosen=-1;controls()}
})
function annotate(w,h,sx,sy){
 if(!labels){lt.innerHTML='';return}
 let list=view===2||view===4?[[4,'前激光',0,-91,339,-1,view===2?.29:.79],[3,'固定左机',-192,0,335,-1,view===2?.75:.28],[8,'固定右机',192,0,335,1,view===2?.26:.72],[5,'后激光',0,91,339,1,view===2?.76:.27]]:
 [[1,'Y 双导轨',-215,-82,469,-1,.28],[2,'X 横梁',168,0,445,1,.23],[3,'固定左机',-192,0,335,-1,.43],[8,'固定右机',192,0,335,1,.51],[4,'前激光',0,-91,341,-1,.63],[5,'后激光',0,91,341,1,.35],[6,'电控舱',124,162,103,1,.72]]
 if(view===1)list=list.filter(p=>![2,3].includes(p[0]))
 if(w<550)list=list.filter(p=>[3,4,5,8].includes(p[0])).map(p=>{if(p[0]===3||p[0]===8){p[1]=p[0]===3?'左机':'右机';p[6]=p[0]===3?.26:.72}return p})
 let svg=''
 for(let [i,n,x,y,z,sign,yy] of list){
  let g=groups.find(a=>a.userData.g===i)
  let p=V(x,y,z).add(g.position).project(cam),a=(1+p.x)*w/2,b=(1-p.y)*h/2
  if(a<0||b<0||a>w||b>h)continue
  let width=n.length*14+22,r=sign<0?(w<550?6:22):w-width-(w<550?6:62),t=yy*h,q=sign<0?r+width:r
  let col=i===3?'#217dd2':i===8?'#c9660d':i===4||i===5?((i===5)===rear()?'#00865c':'#7a8995'):'#47677a'
  svg+='<path d="M'+a+' '+b+' L'+(q-sign*17)+' '+t+' H'+q+'" fill="none" stroke="'+col+'" stroke-width="1.15"/><circle cx="'+a+'" cy="'+b+'" r="4" fill="'+col+'" stroke="white" stroke-width="1.8"/><rect x="'+r+'" y="'+(t-14)+'" width="'+width+'" height="28" rx="6" fill="#fff" fill-opacity=".96" stroke="#c6dce2"/><text x="'+(r+width/2)+'" y="'+(t+5)+'" text-anchor="middle" fill="'+col+'" font-size="14" font-weight="550">'+n+'</text>'
 }
 lt.innerHTML='<svg width="100%" height="100%">'+svg+'</svg>'
}
let prev=0,width=0,height=0
function paint(t){
 requestAnimationFrame(paint)
 if(current!==0)return
 if(running){exactEnd=false;time=Math.min(360,time+Math.min(.10,(t-prev)/1000)*speed);sync();if(time>=360)pause()}
 prev=t
 if(!dirty)return
 let w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h)return
 dirty=false
 if(w!==width||h!==height){width=w;height=h;renderer?.setSize(w,h,false)}
 let sz=Math.max(view===4?580:view===2?518:view===3?1050:view===1?645:805,(view===4?642:view===2?650:view===3?990:w<550?824:760)*h/w)/2
 Object.assign(cam,{left:-sz*w/h,right:sz*w/h,top:sz,bottom:-sz});cam.updateProjectionMatrix()
 let s=station(),y=ypos(),x=(s-1)*140
 const jumps=[[0,0,0],[0,0,90],[0,0,168],[0,0,0],[0,-132,35],[0,132,35],[0,105,0],[0,0,0],[0,0,0],[0,0,115]]
 for(const g of groups)for(const item of g.children)if(item.userData.hole)item.visible=view!==4
 const isolated=view===2||view===4
 for(let g of groups){
   let {g:i,m}=g.userData
   g.visible=(i!==7||guard)&&(!isolated||[3,4,5,8,9].includes(i))
   g.position.copy(V(m===2?x:0,m?y:0,0))
   if(view===3)g.position.add(V(...jumps[i]))
 }
 for(let m of meshes){
  const o=m.userData.part
  m.visible=view!==4||o.p[2]<405
  m.material=chosen>=0&&m.userData.i===chosen&&chosen!==7?pickmat:m.userData.orig
 }
 samps.visible=!isolated;light.visible=beam&&view<2
 light.position.copy(V(x,y,0));extras[0].visible=!rear();extras[1].visible=rear();updateLine(s,y,rear()?1:-1)
 planD.position.copy(V(x,y,0));planD.visible=view===4&&beam;planD.children.forEach((g,i)=>g.visible=i===Number(rear()))
 indicators.forEach((m,j)=>m.visible=beam&&j===Number(rear()))
 updatePair(s,y,rear()?1:-1)
 cam.updateMatrixWorld()
 if(renderer)renderer.render(scene,cam);else fallback(w,h)
 annotate(w,h,x,y)
}
function fallback(w,h){
 canvas.width=w*2;canvas.height=h*2;let ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(2,2)
 scene.updateMatrixWorld()
 const faces=[]
 scene.traverseVisible(m=>{
  if(!m.isMesh||m.material===ground||m.geometry.type==='TubeGeometry')return
  let b=m.geometry;b.computeBoundingBox();let {min,max}=b.boundingBox
  let pts=[]
  for(let i=0;i<8;i++){let p=new T.Vector3((i&1?max:min).x,(i&2?max:min).y,(i&4?max:min).z).applyMatrix4(m.matrixWorld).project(cam);pts.push([(1+p.x)*w/2,(1-p.y)*h/2,p.z])}
  if(b.attributes.position.count===3){let arr=[];for(let i=0;i<3;i++){let p=new T.Vector3().fromBufferAttribute(b.attributes.position,i).applyMatrix4(m.matrixWorld).project(cam);arr.push([(1+p.x)*w/2,(1-p.y)*h/2,p.z])}faces.push([arr,'#1bea89',.3]);return}
  for(let [i,ids] of [[0,[0,1,3,2]],[0,[4,6,7,5]],[1,[0,4,5,1]],[1,[2,3,7,6]],[2,[0,2,6,4]],[2,[1,5,7,3]]]){
    let a=ids.map(i=>pts[i]),[p,q,r]=a
    if((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])<=0)continue
    faces.push([a,'#'+m.material.color.clone().multiplyScalar([.8,1,.5][i]).getHexString(),m.material.opacity])
  }
 })
 faces.forEach(f=>f[3]=f[0].reduce((s,p)=>s+p[2],0)/f[0].length)
 for(let [f,c,a] of faces.sort((u,v)=>v[3]-u[3])){ctx.beginPath();f.forEach(p=>ctx.lineTo(p[0],p[1]));ctx.closePath();ctx.globalAlpha=a;ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#203e541a';ctx.stroke()}
 $('#tag').textContent='兼容视图 · 外形简化'
}
new ResizeObserver(()=>dirty=true).observe(stage)
mainPanel();initPair();setView(0);go(Math.max(0,['model','optics','control','bom','results','docs'].indexOf(location.hash.slice(1))));requestAnimationFrame(paint)

