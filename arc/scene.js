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
function fallback(w,h){
 canvas.width=w*2;canvas.height=h*2;let ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(2,2)
 scene.updateMatrixWorld()
 const faces=[]
 scene.traverseVisible(m=>{
  if(!m.isMesh||m.geometry.type==='TubeGeometry')return
  let b=m.geometry;
  if(m.userData.n&&['Outer rib','Arc web','Inner rib','Guide'].includes(m.userData.n)){
    for(let i=0;i<b.attributes.position.count;i+=3){
      let pts=[]
      for(let j=0;j<3;j++){let p=new T.Vector3().fromBufferAttribute(b.attributes.position,i+j).applyMatrix4(m.matrixWorld).project(cam);pts.push([(1+p.x)*w/2,(1-p.y)*h/2,p.z])}
      faces.push([pts,'#'+m.material.color.getHexString(),1])
    }
    return
  }
b.computeBoundingBox();let {min,max}=b.boundingBox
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
const plateMat=new T.MeshPhysicalMaterial({color:0x448ea5,transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false})
const pivot=V(0,0,-420),ex=V(1,0,0),ey=V(0,1,0),ez=V(0,0,1)
for(let i=0;i<8;i++){groups[i]=group(root);if(i===2||i===4)groups[i].position.copy(pivot)}
function arch([axis,b,R,w,h,t]){
 const xyz=[],idx=[]
 for(let i=0;i<=60;i++){
   const a=(2*i/60-1)*t
   for(let [j,k] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const u=(R+j*h/2)*Math.sin(a),v=b+k*w/2,z=(R+j*h/2)*Math.cos(a)-420
     xyz.push(...(axis?V(v,u,z):V(u,v,z)).toArray())
   }
   if(i===60)continue
   for(let j=0;j<4;j++){let m=i*4+j,n=i*4+(j+1)%4;idx.push(m,n,m+4,n,n+4,m+4)}
 }
 idx.push(0,2,1,0,3,2,240,241,242,240,242,243)
 if(axis)idx.reverse()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(idx)
 const flat=geo.toNonIndexed();flat.computeVertexNormals();return flat
}
for(const o of parts){
 let g=groups[o.g],c=o.g===7?plateMat:o.c,m
 if(o.kind==='arc')m=add(g,arch(o.d),c,0,0,0)
 else{
   m=o.kind==='box'?box(g,c,...o.p,...o.d,Math.min(...o.d)>=6?1:0):cyl(g,c,...o.p,...o.d)
   const vec=i=>V(...o.M.map(row=>row[i]))
   m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(vec(0),vec(2),vec(1).negate()))
   if([2,4].includes(o.g))m.position.sub(pivot)
 }
 m.userData={i:o.g,orig:m.material,n:o.n};meshes.push(m)
}
const base=group(scene)
box(base,'95aab9',0,0,-9,490,490,17,6)
const map=tex(1536,1536,(c,w,h)=>{
 c.fillStyle='#e5eff5';c.fillRect(0,0,w,h)
 c.fillStyle='#a1b5c4'
 for(let i=48;i<w;i+=80)for(let j=48;j<h;j+=80){c.beginPath();c.arc(i,j,5,0,7);c.fill()}
 c.translate(w/2,h/2);c.scale(w/490,h/490);c.fillStyle='#c7e7e3';c.fillRect(-65,-65,130,130);c.lineWidth=1;c.strokeStyle='#31928b';c.setLineDash([6,4]);c.strokeRect(-65,-65,130,130);c.setLineDash([])
 c.font='bold 19px Arial';c.textAlign='center'
 for(let i=0;i<2;i++){c.fillStyle=c.strokeStyle=i?'#bd5510':'#1969bb';c.lineWidth=1.5;c.beginPath();c.moveTo(-160,0);c.lineTo(155,0);c.stroke();c.beginPath();c.moveTo(160,0);c.lineTo(148,-5);c.lineTo(148,5);c.fill();c.rotate(-Math.PI/2)}
 c.rotate(Math.PI);c.fillStyle='#1162ae';c.fillText('+X',175,6);c.fillStyle='#b7530a';c.fillText('+Y',0,-170);c.fillStyle='#1c555d';c.fillText('O',-13,20)
})
add(base,new T.PlaneGeometry(490,490),new T.MeshBasicMaterial({map}),0,0,-.12).rotation.x=-Math.PI/2
const models=[group(samps),group(samps),group(samps)],alu='9db6c8'
box(models[0],alu,0,0,32.5,90,75,65,.4)
box(models[1],alu,0,0,27.5,100,80,55)
for(let row of [[-35,0,66.5,30,80,23],[-10,0,57.5,20,80,5],[10,32.5,57.5,20,15,5],[10,-32.5,57.5,20,15,5]])box(models[1],alu,...row)
const outline=new T.Shape();outline.moveTo(20,-40);outline.lineTo(50,-40);outline.lineTo(50,40);outline.lineTo(20,40);outline.closePath()
const hole=new T.Path();hole.absarc(35,0,7.5,0,2*Math.PI,true);outline.holes.push(hole)
add(models[1],new T.ExtrudeGeometry(outline,{depth:5,bevelEnabled:false,curveSegments:36}),alu,0,0,55).rotation.x=-Math.PI/2
const curve=(x,y)=>60+(12+32*Math.sin(Math.PI*x/50))*Math.cos(Math.PI*x/100)**2*Math.cos(Math.PI*y/80)**2
let geo=new T.PlaneGeometry(100,80,96,80),pts=geo.attributes.position
for(let j=0;j<pts.count;j++)pts.setZ(j,curve(pts.getX(j),pts.getY(j)))
geo.computeVertexNormals();add(models[2],geo,alu,0,0,0).rotation.x=-Math.PI/2
for(let k of [-1,1]){box(models[2],alu,k*49.9,0,30,.2,80,60);box(models[2],alu,0,k*39.9,30,100,.2,60)}
const fan=add(light,new T.BufferGeometry(),new T.MeshBasicMaterial({color:0x08e682,transparent:true,opacity:.27,side:T.DoubleSide,depthWrite:false}),0,0,0)
function line(col,op){const l=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:col,transparent:true,opacity:op,depthWrite:false}));light.add(l);return l}
let edges=line(0x04af65,.95),rays=[line(0x008d98,.93),line(0x7543ca,.93)]
function updateObj(m,p){m.geometry.dispose();m.geometry=new T.BufferGeometry().setFromPoints(p)}
const neon=new T.MeshBasicMaterial({color:0x03ff84}),stripes=[]
for(let i=0;i<261;i++)stripes.push(box(light,neon,0,0,0,1.3,1.3,1.2))
function Z(x,y){
 if(sample===0)return Math.abs(x)<45&&Math.abs(y)<37.5?65:0
 if(Math.abs(x)>=50||Math.abs(y)>=40)return 0
 if(sample===2)return curve(x,y)
 if(x< -20)return 78
 return (x>=0&&x<20&&Math.abs(y)<25)||(x-35)**2+y*y<56.25?55:60
}
function lightScan({q,angle,axis,idle}){
 const R=axis?781.5:739.5
 const vec=(a,b,z)=>axis?V(b,a,z):V(a,b,z)
 const laser=vec(R*Math.sin(angle),0,R*Math.cos(angle)-420),w=(R-420/Math.cos(angle))*Math.tan(axis?Math.PI/9:Math.PI/8)
 const ends=[vec(q,-w,.5),laser,vec(q,w,.5)]
 updateObj(fan,ends);updateObj(edges,ends)
 light.visible=showBeam&&!idle
 const heights=[]
 for(let j=0;j<=260;j++){
   const u=j/2-65,at=z=>{let a=q*(1+z/420);return axis?Z(u,a):Z(a,u)}
   let z=0
   if(sample===2){
     z=60;for(let i=0;i<12;i++)z=at(z)
     if(Math.abs(z-at(z))>.01)z=0
   }else z=(sample===0?[65]:[78,60,55]).find(t=>at(t)===t)||0
   if(!z&&at(0)>0)z=null
   heights.push(z)
   let m=stripes[j];m.visible=z!=null
   m.position.copy(vec(q*(1+z/420),u,z+.6))
 }
 let target=130
 if(!heights[target]){let j=heights.findIndex(z=>z>0);if(j>=0)target=j}
 for(let i=0;i<2;i++){
   const k=i?80:-80
   updateObj(rays[i],[V(k,k,298),stripes[target].position]);rays[i].visible=heights[target]!=null
 }
 profile(heights,axis,idle)
}
function profile(z,axis,idle){
 const el=$('#profile'),w=el.clientWidth,h=el.clientHeight
 if(!w)return
 el.width=w*2;el.height=h*2
 const c=el.getContext('2d');c.scale(2,2)
 c.fillStyle='#f2f7fa';c.fillRect(0,0,w,h);c.font='13px Segoe UI,Microsoft YaHei'
 const X=u=>38+(w-65)*(u+65)/130,Y=t=>h-32-t*(h-51)/120
 for(let i of [0,30,60,90,120]){c.fillStyle='#d9e4eb';c.fillRect(36,Y(i),w-57,1);c.fillStyle='#496279';c.textAlign='right';c.fillText(i,30,Y(i)+4)}
 for(let x of [-60,-30,0,30,60]){c.textAlign='center';c.fillText(x,X(x),h-10)}
 c.textAlign='right';c.fillText('Z / mm',w-12,15)
 if(idle){c.textAlign='center';c.fillText('断光回位',w/2,h/2);return}
 c.strokeStyle=axis?'#da7523':'#157acc';c.lineWidth=2.6
 c.beginPath();z.forEach((p,j)=>{if(p==null)return;const x=X(j/2-65),y=Y(p);if(j===0||z[j-1]==null||Math.abs(z[j-1]-p)>3)c.moveTo(x,y);else c.lineTo(x,y)});c.stroke()
}
function setView(i){
 view=i;orbit.target.copy(V(0,0,225));cam.position.copy(V(...[[500,-1130,886],[0,-.001,1400],[0,-1500,225],[1500,0,225]][i]))
 cam.zoom=1;orbit.update();refresh()
}
function zoom(k){cam.zoom=Math.max(.45,Math.min(5,cam.zoom*k));cam.updateProjectionMatrix();dirty=true}
let down
canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY])
canvas.addEventListener('pointerup',e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return
 let b=canvas.getBoundingClientRect();ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},cam)
 let hit=ray.intersectObjects(meshes.filter(m=>m.userData.i!==7),false)[0]
 selected=hit&&hit.object.userData.i!==selected?hit.object.userData.i:-1;refresh()
})
function pins(w,h,s){
 const el=$('#pins')
 if(!showLabels){el.innerHTML='';return}
 const keys=[[1,'X 弧轨',-1,.24,'#1365ae','Outer rib'],[3,'Y 弧轨',1,.22,'#ae5412','Outer rib'],[2,'X 激光',-1,.44,'#1365ae','LDLY1670'],[4,'Y 激光',1,.40,'#ae5412','LDLY1670'],[5,'左前相机',-1,.68,'#006c75','Badge'],[6,'右后相机',1,.58,'#7753a3','Badge']]
 let html=''
 for(let [i,n,sg,f,col,part] of keys){
   if(w<540&&(i===1||i===3))continue
   if(view===0)f=({1:.425,2:.245,3:.36,4:.19,5:.63,6:.54})[i]
   if(view===1)f=({1:.83,2:.28,3:.46,4:.63,5:.61,6:.22})[i]
   let m=meshes.find(m=>m.userData.i===i&&m.userData.n===part)
   let p=m.getWorldPosition(new T.Vector3())
   if(i===1)p=V(-80,-210,423)
   if(i===3)p=V(210,70,466)
   p.project(cam)
   let x=(p.x+1)*w/2,y=(1-p.y)*h/2
   if(x<0||x>w||y<0||y>h)continue
   const size=w<540?12:14,bw=n.length*size+20,l=sg<0?(w<540?7:18):w-bw-(w<540?7:22),r=sg<0?l+bw:l,b=f*h
   html+='<path d="M'+x+' '+y+' L'+(r-15*sg)+' '+b+' H'+r+'" fill="none" stroke="'+col+'"/><circle cx="'+x+'" cy="'+y+'" r="4" stroke="white" stroke-width="1.8" fill="'+col+'"/><rect x="'+l+'" y="'+(b-14)+'" width="'+bw+'" height="28" rx="6" fill="#ffffff" stroke="#c9dae1"/><text x="'+(l+bw/2)+'" y="'+(b+5)+'" font-weight="600" font-size="'+size+'" text-anchor="middle" fill="'+col+'">'+n+'</text>'
 }
 el.innerHTML='<svg width="100%" height="100%">'+html+'</svg>'
}
let prev=0,width=0,height=0,prevKey=''
function paint(t){
 requestAnimationFrame(paint)
 const dt=Math.min(100,t-prev);prev=t
 if(section!==0)return
 if(playing){phase=Math.min(1400,phase+dt*.07*rate);dirty=true;if(phase>=1400)pause()}
 if(!dirty)return
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return
 dirty=false
 if(w!==width||h!==height){width=w;height=h;renderer?.setSize(w,h,false)}
 const sz=Math.max([856,661,662,662][view],(view?690:830)*h/w)/2
 Object.assign(cam,{left:-sz*w/h,right:sz*w/h,top:sz,bottom:-sz});cam.updateProjectionMatrix()
 const s=state(),key=[Math.round(phase),sample,w,showBeam].join()
 groups[2].quaternion.setFromAxisAngle(ey,Math.atan(s.x/420));groups[4].quaternion.setFromAxisAngle(ex,-Math.atan(s.y/420))
 groups[7].visible=showCover
 models.forEach((g,i)=>g.visible=i===sample)
 for(let m of meshes)m.material=selected===m.userData.i?mat('eca333'):m.userData.orig
 if(key!==prevKey){sync(s);lightScan(s);prevKey=key}
 cam.updateMatrixWorld();scene.updateMatrixWorld()
 if(renderer)renderer.render(scene,cam);else fallback(w,h)
 pins(w,h,s)
}
$('#get').innerHTML=dl('TJ07.zip','下载双弧模型包',true)
$('#restart').innerHTML=icon('RotateCcw')
$('#rail').innerHTML=btn('','zoom(1.25)','ZoomIn','','放大')+btn('','zoom(.8)','ZoomOut','','缩小')+btn('','setView(view)','RotateCcw','','复位')
$('#caps').innerHTML=btn('',"document.fullscreenElement?document.exitFullscreen():$('.work').requestFullscreen?.()",'Maximize','','全屏')
new ResizeObserver(()=>{dirty=true;prevKey=''}).observe(stage)
pause();setView(0);go(Math.max(0,['model','coverage','optics','docs'].indexOf(location.hash.slice(1))));requestAnimationFrame(paint)
