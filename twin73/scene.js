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
  if(m.isLine&&m.parent===light){
    let pts=[]
    for(let i=0;i<m.geometry.attributes.position.count;i++){const a=new T.Vector3().fromBufferAttribute(m.geometry.attributes.position,i).project(cam);pts.push([(1+a.x)*w/2,(1-a.y)*h/2,a.z])}
    if(pts.length>=2)faces.push([pts,'#'+m.material.color.getHexString(),m.material.opacity,true])
    return
  }
  if(!m.isMesh||m.geometry.type==='TubeGeometry')return
  if(m===glass)return
  let b=m.geometry;
  if(m.geometry.type==='ExtrudeGeometry'||m.userData.n&&['arc','vrail','pinion','sector'].includes(m.userData.ref?.kind)){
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
 faces.forEach(f=>f[4]=f[0].reduce((s,p)=>s+p[2],0)/f[0].length)
 for(let [f,c,a,line] of faces.sort((u,v)=>v[4]-u[4])){ctx.beginPath();f.forEach(p=>ctx.lineTo(p[0],p[1]));ctx.globalAlpha=a;if(line){ctx.lineWidth=1.6;ctx.strokeStyle=c;ctx.stroke()}else{ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#203e541a';ctx.lineWidth=1;ctx.stroke()}}
 $('#tag').textContent='兼容视图 · 外形简化'
}
const plateMat=new T.MeshPhysicalMaterial({color:0x448ea5,transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false})
const pivot=V(0,0,-420),ex=V(1,0,0),ey=V(0,1,0),ez=V(0,0,1)
for(let i=0;i<12;i++){groups[i]=group(root);if(i===2||i===4||i===10||i===11)groups[i].position.copy(pivot)}
function arch([axis,b,R,w,h,t],side){
 const xyz=[],idx=[]
 for(let i=0;i<=60;i++){
   const a=(2*i/60-1)*t
   for(let [j,k] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     if(side&&j===side)k=0;const u=(R+j*h/2)*Math.sin(a),v=b+k*w/2,z=(R+j*h/2)*Math.cos(a)-420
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
const gold='c78c35'
const driveNames={
 '28CM010':['28CM010 步进电机','28 × 28 × 41 mm，随滑车一起运动。每轴独立驱动。'],
 'Pinion':['主动小齿轮','0.8 模 · 20 齿 · 节径 16 mm · 轴孔 5 mm。面上的黑点是旋转标记。'],
 'Internal sector':['固定内齿弧段','与导向面同心。X 节圆半径 842 mm，Y 为 884 mm。齿形仅作示意。'],
 'Carriage':['定制滑车板','56 × 48 × 4 mm。两侧桥板绕开电机，将悬臂与车板刚性连接。'],
 'V roller':['V 形滚轮','每车上排两轮定位，下排两轮通过偏心套调整预紧。轮槽与轨尖要配对试滚。'],
 'Eccentric':['下排偏心套','补偿装配误差、调滚轮预紧。调完要锁紧并检查全程阻力。'],
 'Arc web':['弧形轨身','刚性固定在两端立柱上。滚轮负责承载，小齿轮负责驱动。'],
 'Side bridge':['承力侧板','通过两片侧板和后横板连接光源悬臂，绕开电机外壳。'],
 'Limit switch':['行程保护','每轴两端各设一只限位，另设独立停靠确认。开关触发位置须用实车校准。']
}
const spinAxis=i=>i===2?ey:ex.clone().negate()
const part=(i,n)=>meshes.find(m=>m.userData.i===i&&m.userData.n===n)
const orient=o=>i=>V(...o.M.map(row=>row[i]))
for(const o of [...parts,...travelParts]){
 let g=groups[o.g],c=o.n.startsWith('Shield')?plateMat:o.c,m,vec=orient(o)
 if(o.kind==='arc'||o.kind==='vrail')m=add(g,arch(o.d,o.side),c,0,0,0)
 else if(o.poly||o.holes){
  let pts=o.poly||[[-28,-24],[28,-24],[28,24],[-28,24]]
  const shape=new T.Shape(pts.map(v=>new T.Vector2(...v)))
  for(let [x,z,r] of o.holes||[[0,0,2.5]]){
   if(o.kind==='sector')break
   let hole=new T.Path();hole.absarc(x,z,r,0,Math.PI*2,true);shape.holes.push(hole)
  }
  let depth=o.holes?4:o.kind==='sector'?o.d[3]:6
  let geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:24})
  geo.translate(0,0,-depth/2)
  m=add(g,geo,c,...o.p)
  let u=o.holes?(o.axis?ey:ex):vec(0),v=o.holes?ez:vec(1),normal=u.clone().cross(v)
  m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(u,v,normal))
  if(o.kind==='sector')m.position.addScaledVector(normal,Math.abs(o.d[1]))
 }else{
   m=o.kind==='box'?box(g,c,...o.p,...o.d,Math.min(...o.d)>=6?1:0):o.kind==='wheel'?
     add(g,new T.LatheGeometry([[1.5,-5],[10,-5],[10,-3],[7,0],[10,3],[10,5],[1.5,5],[1.5,-5]].map(v=>new T.Vector2(...v)),48),c,...o.p):cyl(g,c,...o.p,...o.d)
   m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(vec(0),vec(2),vec(1).negate()))
 }
 if([2,4,10,11].includes(o.g))m.position.sub(pivot)
 m.userData={i:o.g,orig:m.material,n:o.n,ref:o,start:m.position.clone(),rot:m.quaternion.clone()};meshes.push(m)
}
const motorParts=['28CM010','Motor front','Motor back','Pilot','Label','Band','Shaft']
const wheels=['V roller','Roll index','Bearing','Axle head']
const gearing=['Pinion','Pinion hub','Gear index','Internal sector','Sector carrier']
const riding=['Carriage','Side trim','Side bridge','Rear crossbar','Nut','M2.5 bolt','Eccentric','Spacer']
function partName(n){
 if(driveNames[n])return n
 return motorParts.includes(n)?'28CM010':wheels.includes(n)?'V roller':gearing.includes(n)?(n==='Sector carrier'?'Internal sector':'Pinion'):riding.includes(n)?'Carriage':['Inner rib','Outer rib'].includes(n)?'Arc web':['Hard stop','Switch flag'].includes(n)?'Limit switch':null
}
let chosen='',viewAxis=-1
function selectDrive(name){
 focusCode='';selected=-1;chosen=name;refresh()
}
function viewDrive(s){
 const a=s.axis,i=2+2*a,detail=view>=4&&view<=6,explode=view===4,only=view===5
 const normal=spinAxis(i).clone().negate(),r=a?876:834
 const near=V(...(a?[202,0,r]:[0,-202,r])).applyAxisAngle(spinAxis(i),s.angle).add(pivot)
 if(explode)near.addScaledVector(normal,-33)
 if(view===6)near.addScaledVector(normal,-11)
 if(detail){
   if(viewAxis!==a){
    const delta=view===6?V(...(a?[440,450,245]:[450,-440,245])):explode?V(...(a?[235,510,272]:[510,-235,272])):V(...(a?[600,0,0]:[0,-600,0]))
    cam.position.copy(near).add(delta);viewAxis=a
   }else cam.position.add(near.clone().sub(orbit.target))
   orbit.target.copy(near);orbit.update();dirty=false
 }
 for(let k=0;k<7;k++)groups[k].visible=view!==7&&(!detail||k===i||k===i-1)
 groups[7].visible=showCover&&!detail&&view!==7&&view!==9
 groups[8].visible=view===7||view===8
 groups[9].visible=!detail&&view!==7
 base.visible=samps.visible=!detail&&view!==7
 for(let m of meshes){
   let {i:g,n,ref:o,rot,start,orig}=m.userData
   m.position.copy(start);m.quaternion.copy(rot);m.visible=true
   const key=partName(n)
   m.material=focusCode&&o.code===focusCode&&!n.startsWith('Shield')?mat('f75236'):chosen&&key===chosen?mat('ee5f44'):selected===g?mat('eca333'):orig
   if(o.spin){
    const t=Math.atan((g===2?s.x:s.y)/420)*o.spin
    const turn=new T.Quaternion().setFromAxisAngle(spinAxis(g),t)
    m.quaternion.premultiply(turn)
    if(o.mark)m.position.addScaledVector(ez.clone().applyQuaternion(turn),o.mark)
   }
   if(!detail||view===6)continue
   if(only){m.visible=['Pinion','Gear index','Internal sector','Shaft'].includes(n);continue}
   if(['D14','D10','D12'].includes(o.code)&&g===i){
      let shift=o.code==='D14'?-28:o.code==='D12'&&n==='Hub screw'?-23:n==='Axle head'?31:-42
      m.position.addScaledVector(normal,shift)
      continue
   }
   if(!key||key==='Limit switch'){m.visible=false;continue}
   let offset=motorParts.includes(n)?-80:n==='Sector carrier'?0:gearing.includes(n)?-23:wheels.includes(n)?31:riding.includes(n)?-42:0
   m.position.addScaledVector(normal,offset)
 }
 if(groups[9].visible)refreshLoop(s)
 if(detail||view===7||view===9)light.visible=false
 else light.visible=showBeam&&!s.idle
 const tr=(s.angle+(a?-1:1)*Math.atan(1/6))*(r+8)
 $('#detailAxis').textContent=a?'Y':'X';$('#shaft').textContent=(Math.abs(tr)/(16*Math.PI)).toFixed(3)+' 圈'
 $('#pulse').textContent=Math.round(Math.abs(tr)*3200/(16*Math.PI)).toLocaleString('zh-CN')+' 脉冲'
 $('#progressD').style.width=(Math.abs(tr)/(2*(r+8)*Math.atan(1/6))*100)+'%'
}
function drivePins(w,h,s){
 const i=s.axis?4:2
 const data=view===6?[['28CM010','电机',1,.24],['V roller','V 轮',-1,.30],['Carriage','滑车板',1,.67]]:view===4?[
 ['28CM010','电机',1,.24],['Carriage','滑车板',1,.61],['V roller','V 轮',-1,.41],['Internal sector','内齿弧段',-1,.23],['Pinion','小齿轮',-1,.78]
 ]:[['Internal sector','固定内齿',-1,.21],['Pinion','20 齿',1,.68]]
 let html=''
 for(let [key,name,sg,f] of data){
   const m=part(key==='Internal sector'?i-1:i,key)
   let p=m.getWorldPosition(new T.Vector3())
   if(key==='Internal sector'){
    let a=s.axis,R=(a?876:834)+10,t=s.angle+(view===4?-35:(s.q>50?-1:1)*15)/R
    p.add(V(...(a?[0,R*Math.sin(t),R*Math.cos(t)]:[R*Math.sin(t),0,R*Math.cos(t)])))
   }
   p.project(cam)
   let x=(p.x+1)*w/2,y=(1-p.y)*h/2
   if(x<0||x>w||y<0||y>h)continue
   let size=w<540?12:14,bw=name.length*size+18,l=sg<0?12:w-bw-12-(sg>0&&h*(1-f)<144?45:0),r=sg<0?l+bw:l,b=f*h
   let color=sg<0?'#175880':'#964b0c'
   html+='<g style="pointer-events:auto;cursor:pointer" onpointerdown="selectDrive(\''+key+'\')"><path d="M'+x+' '+y+' L'+(r-12*sg)+' '+b+' H'+r+'" fill="none" stroke="'+color+'"/><circle cx="'+x+'" cy="'+y+'" r="4" stroke="white" stroke-width="1.8" fill="'+color+'"/><rect x="'+l+'" y="'+(b-13)+'" width="'+bw+'" height="26" rx="6" fill="#ffffff" stroke="#c9dae1"/><text x="'+(l+bw/2)+'" y="'+(b+5)+'" font-weight="600" font-size="'+size+'" text-anchor="middle" fill="'+color+'">'+name+'</text></g>'
 }
 return '<svg width="100%" height="100%">'+html+'</svg>'
}



const inventory=Object.fromEntries(goods.map(b=>[b.code,b]))
let focusCode=''
const inPanel=k=>parts.some(p=>p.g===8&&p.code===k)
function stock(code){if(!code)return;focusCode=code;selected=-1;chosen='';refresh()}
function locate(code){
 const o=parts.find(p=>p.code===code)
 if(!o)return
 pause();go(0)
 if(o.g===8)setView(7)
 else if(o.g===7){showCover=true;setView(2)}
 else if(['E05','D11'].includes(code)){seek(0);setView(9)}
 else if(['D01','D03','D04','D09','D10','D12','D14'].includes(code)){
   seek(280);setView(code==='D03'?5:code==='D14'?6:4)
   if(code==='D14'){
    const axis=spinAxis(2).clone().negate()
    orbit.target.copy(V(0,-191,414));cam.position.copy(orbit.target).add(V(290,-380,-260));orbit.update()
   }
 }else{showCover=false;seek(['D06','D08','M02'].includes(code)?980:280);setView(['O01','O02','M05'].includes(code)?10:0)}
 stock(code)
}
function stockList(code){if(both)pickPlan(moving?1:0);keyword=code;groupFilter=supply='';go(5)}
function optForPart(){
 let item=inventory[focusCode]
 if(item)return [(both?designTitle()+' · ':'')+item.code+' · '+item.name,esc(item.spec)+'<br>'+btn('查购买链接',"stockList('"+item.code+"')",'ShoppingCart','lookup')]
 if(view===7)return ['外置电控 · 安装示意','选中控制板、驱动器、急停或其他部件，即可查看型号与采购链接。尺寸待样件复核。']
 if(view===8)return ['全套装配 · 台面布置','左侧扫描台，右侧独立电控架。门锁伸出 25 mm。电控架另占 388 × 170 mm。']
 if(view===9)return ['限位与停靠 · X 左端','常闭端限位与停靠确认分开安装。先确认停车信号，再允许另一轴移动。']
 return null
}
function accessoryPins(w,h){
 let labels=view===7?[
 ['D02','双路驱动',-1,.22,'DM415S'],['E01','主控板',1,.2,'STM32 board'],['E13','接口板',1,.36,'I-O board'],['E06','安全继电器',-1,.49,'G9SE-201'],['O07','激光电源',1,.55,'Laser supply'],['E11','24 V',-1,.77,'24V supply'],['E09','急停',1,.72,'Emergency stop']
 ]:view===9?[
 ['E05','停靠确认',-1,.31,'Park switch'],['D11','端挡块',1,.23,'Hard stop'],['E05','端限位',-1,.54,'Limit switch'],['D13','线束锚点',-1,.76,'Cable anchor'],['D14','防滑预留',1,.65,'Spring brake body']
 ]:[
 ['D04','四轮滑车',-1,.27,'V roller'],['E07','门锁',-1,.78,'Door interlock'],['E01','主控板',1,.22,'STM32 board'],['E09','急停',1,.7,'Emergency stop']]
 let html=''
 for(let [code,name,side,percent,n] of labels){
   let m=meshes.find(m=>m.userData.n===n&&m.parent.visible)
   if(!m||w<510&&['O07','E11','D14'].includes(code))continue
   let p=m.getWorldPosition(new T.Vector3()).project(cam)
   let x=(p.x+1)*w/2,y=(1-p.y)*h/2
   if(x<0||x>w||y<0||y>h)continue
   const sz=w<550?12:14,bw=name.length*sz+16,b=percent*h,l=side<0?9:w-bw-9-(h-b<146?42:0),right=side<0?l+bw:l
   let c=focusCode===code?'#bc4a18':'#14576c'
   html+='<g style="pointer-events:auto;cursor:pointer" onpointerdown="stock(\''+code+'\')"><path d="M'+x+' '+y+' L'+(right-10*side)+' '+b+' H'+right+'" fill="none" stroke="'+c+'"/><circle cx="'+x+'" cy="'+y+'" r="3.7" fill="'+c+'" stroke="#fff" stroke-width="1.5"/><rect x="'+l+'" y="'+(b-13)+'" width="'+bw+'" height="26" rx="6" fill="white" stroke="#bfd3da"/><text font-weight="600" x="'+(l+bw/2)+'" y="'+(b+4.5)+'" font-size="'+sz+'" text-anchor="middle" fill="'+c+'">'+name+'</text></g>'
 }
 return '<svg width="100%" height="100%">'+html+'</svg>'
}
function refreshLoop(s){
 for(let axis=0;axis<=1;axis++){
   const k=axis?1:-1,R=axis?876:834,t=Math.atan((axis?s.y:s.x)/420)
   const a=k*184,b=Math.sqrt((R-12)**2-184**2)-465,u=(R+19)*Math.sin(t),v=(R+19)*Math.cos(t)-420
   function pts(depth){
    return Array.from({length:21},(_,i)=>{
     let f=i/20,A=a+(u-a)*f,B=k*231,z=b+(v-b)*f-4*depth*f*(1-f)
     return axis?V(B,A,z):V(A,B,z)
    })
   }
   let lo=0,hi=300
   for(let j=0;j<14;j++){
     let d=(lo+hi)/2,arr=pts(d),length=0
     for(let j=1;j<arr.length;j++)length+=arr[j].distanceTo(arr[j-1])
     if(length>355)hi=d;else lo=d
   }
   const path=pts(hi)
   for(let m of groups[9].children){
    let o=m.userData.ref
    if(o.loop!==axis)continue
    let l=path[o.seg],r=path[o.seg+1]
    m.position.copy(l).lerp(r,.5)
    m.quaternion.setFromUnitVectors(ez,r.clone().sub(l).normalize())
    m.scale.y=l.distanceTo(r)/o.d[1]
   }
 }
}
function panelStickers(){
 function badge(x,d,z,w,h,title,line,bg='#213d54',fg='white'){
  const map=tex(512,200,(c,W,H)=>{
   c.fillStyle=bg;c.fillRect(0,0,W,H)
   c.fillStyle=fg;c.textAlign='center';c.font='bold 78px Segoe UI';c.fillText(title,W/2,95)
   c.font='600 49px Segoe UI';c.fillText(line,W/2,164)
  })
  let m=add(groups[8],new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),452+x,85-d,z)
  m.userData.ignore=true
 }
 badge(-143,27.2,322,45,21,'DM415S','X   ·   DRIVE','#1165a9')
 badge(-72,27.2,322,45,21,'DM415S','Y   ·   DRIVE','#b45516')
 badge(-101,55.3,77,80,41,'24 V DC','POWER','#e2e9ef','#203544')
 badge(19,11.2,306,36,7,'STM32','F103C8T6','#0c6680')
 for(let i=0;i<2;i++){
   badge(-18+i*48,52.2,188,26,15,'LASER',i?'Y':'X')
   badge(90+i*48,52.2,188,26,15,'CAM',i?'02':'01')
 }
 badge(86,99.5,103,48,16,'Ywent2','CONTROL')
}

panelStickers()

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
for(let i=0;i<521;i++)stripes.push(box(light,neon,0,0,0,1.3,1.3,1.2))
function Z(x,y){
 if(sample===0)return Math.abs(x)<45&&Math.abs(y)<37.5?65:0
 if(Math.abs(x)>=50||Math.abs(y)>=40)return 0
 if(sample===2)return curve(x,y)
 if(x< -20)return 78
 return (x>=0&&x<20&&Math.abs(y)<25)||(x-35)**2+y*y<56.25?55:60
}
let shell=false,latest=null
const headRay=line(0x146ed5,1)
const outPath=line(0x00a64e,1)
function rayTip(hex){
 const m=add(light,new T.ConeGeometry(4.5,14,24),new T.MeshBasicMaterial({color:hex}),0,0,0)
 return m
}
const txTip=rayTip(0x009850),rxTip=rayTip(0x1665ce)
function aimTip(m,a,b,t){
 m.position.copy(a).lerp(b,t)
 m.quaternion.setFromUnitVectors(ez,b.clone().sub(a).normalize())
}
const received=[line(0x196cd6,.78),line(0x196cd6,.78)]
const glass=add(light,new T.BufferGeometry(),new T.MeshBasicMaterial({color:0x228aff,transparent:true,opacity:.105,side:T.DoubleSide,depthWrite:false}),0,0,0)
const caseNames=['Case cheek','Case end','Case bolt','Axis inlay','Receiver badge','Laser badge']
function flipCase(){
 if(!moving||both)pickPlan(1)
 if(view!==10&&view!==11)setView(10)
 shell=!shell;refresh();dirty=true
}
function faceView(){
 if(!moving||both)pickPlan(1)
 setView(view===11?10:11)
}
function headPoint(axis,angle,a,b,z){
 const l=a*Math.cos(angle)+(z+420)*Math.sin(angle)
 const h=(z+420)*Math.cos(angle)-a*Math.sin(angle)-420
 return axis?V(b,l,h):V(l,b,h)
}
function field(s){
 const index=s.axis
 const o=travelParts.find(o=>o.g===10+index&&o.n==='MV-CS050-10GM')
 const columns=[0,1,2].map(j=>V(...o.M.map(r=>r[j])).applyAxisAngle(spinAxis(index?4:2),s.angle))
 const c=V(...o.p).sub(pivot).applyAxisAngle(spinAxis(index?4:2),s.angle).add(pivot).addScaledVector(columns[2],-30)
 const face=c.clone().addScaledVector(columns[2],-38)
 return {c,face,columns}
}
function lightScan(s){
 const {axis,q,angle,idle}=s
 const E=319.5+42*axis,k=axis?1:-1
 const laser=headPoint(axis,angle,0,0,E)
 const w=(E+420-420/Math.cos(angle))*Math.tan(axis?Math.PI/9:Math.PI/8)
 const vec=(a,b,z)=>axis?V(b,a,z):V(a,b,z)
 const {c,face,columns}=field(s)
 const starts=[V(-80,-80,298),V(80,80,298),c]
 const ends=[vec(q,-w,.5),laser,vec(q,w,.5)]
 updateObj(fan,ends);updateObj(edges,ends)
 light.visible=showBeam&&!idle
 const heights=Array(261).fill(null), points=[], hits=[[],[],[]]
 const hMax=[65,78,106][sample],slope=q/420
 const planeNormal=(axis?ey:ex).clone().multiplyScalar(Math.cos(angle)).addScaledVector(ez,-Math.sin(angle))
 const minAngle=Math.sin(5*Math.PI/180)
 // Intersect each ray of the laser fan with the first surface, including vertical edges.
 function illuminated(ut){
   const test=z=>{
     let a=q+z*slope,b=ut*(1-z/laser.y)
     return (axis?Z(b,a):Z(a,b))>=z
   }
   let h=0
   if(Math.abs(q)<=(axis?40:50)&&Math.abs(ut)*(1-hMax/laser.y)<=(axis?50:40)){
     for(let z=hMax;z>0;z-=.25){
        if(!test(z))continue
        let lo=z,hi=z+.25
        for(let j=0;j<11;j++){const mid=(lo+hi)*.5;if(test(mid))lo=mid;else hi=mid}
        h=lo;break
     }
   }
   const a=q+h*slope,b=ut*(1-h/laser.y)
   const P=vec(a,b,h)
   const hw=axis?Z(b,a):Z(a,b)
   return {p:P,h,b,wall:h>0&&hw>h+.002,point:h>0}
 }
 function clear(P,center){
   const dz=center.y-P.y,dx=(center.x-P.x)/dz,dy=(P.z-center.z)/dz
   for(let h=.25;h+P.y<hMax+.01;h+=.25){
     if(Z(P.x+h*dx,-P.z+h*dy)>P.y+h+.00001)return false
   }
   return true
 }
 const F=8/.00345
 for(let j=0;j<stripes.length;j++){
    const mark=stripes[j],t=illuminated((2*j/(stripes.length-1)-1)*w)
    const P=t.p
    mark.visible=!idle&&Math.abs(t.b)<=65
    if(!mark.visible)continue
    mark.position.copy(P).addScaledVector(ez,.54)
    if(t.wall)mark.position.addScaledVector(planeNormal,Math.sign(q)*.52)
    let local=P.clone().sub(c),d=-local.dot(columns[2])
    t.u=F*local.dot(columns[0])/d;t.v=F*local.dot(columns[1])/d
    t.inFrame=d>0&&Math.abs(t.u)<=1224&&Math.abs(t.v)<=1024
    t.seen=starts.map((p,i)=>{
      if(i===2&&!t.inFrame)return false
      const r=p.clone().sub(P)
      return Math.abs(r.dot(planeNormal))>=minAngle*r.length()&&clear(P,p)
    })
    t.seen.forEach((ok,i)=>{if(ok)hits[i].push(t)})
    points.push(t)
    let bin=Math.round((t.b+65)*2)
    if(!t.wall&&bin>=0&&bin<261)heights[bin]=t.h
 }
 function representative(a){
   let obj=a.filter(t=>t.point),choices=obj.length?obj:a
   return choices.reduce((best,t)=>!best||Math.abs(t.b)<Math.abs(best.b)?t:best,null)
 }
 for(let i=0;i<2;i++){
   let r=representative(hits[i])
   updateObj(rays[i],r?[starts[i],r.p]:[])
 }
 const mid=representative(hits[2]),obj=points.filter(t=>t.point),good=hits[2].filter(t=>t.point)
 const span=good.length>4?good:hits[2],edge=[span[0],span.at(-1)]
 updateObj(headRay,mid?[c,mid.p]:[])
 updateObj(outPath,mid?[laser,mid.p]:[])
 if(mid){aimTip(txTip,laser,mid.p,.31);aimTip(rxTip,mid.p,c,.57)}
 const sheet=[]
 for(let i=1;i<span.length;i++){
    const a=span[i-1],b=span[i]
    if(Math.abs(b.b-a.b)>.95||Math.abs(a.h-b.h)>2)continue
    sheet.push(c,a.p,b.p)
 }
 updateObj(glass,sheet)
 received.forEach((o,i)=>updateObj(o,edge[i]?[c,edge[i].p]:[]))
 latest={s,mid,points,hits,good,obj,c,face,laser,columns,heights}
 profile(heights,axis,idle)
 drawFrame()
}
function drawFrame(){
 const {s,mid,points,hits,good,obj}=latest
 const {axis,idle}=s,inView=obj.filter(t=>t.inFrame)
 const raw=$('#sensor'),ctx=raw.getContext('2d')
 const W=raw.width,H=raw.height,ux=W/2448,vy=H/2048
 ctx.fillStyle='#0b2031';ctx.fillRect(0,0,W,H)
 ctx.lineWidth=1.8;ctx.strokeStyle='#203e50'
 for(let i=1;i<8;i++){ctx.beginPath();ctx.moveTo(i*W/8,0);ctx.lineTo(i*W/8,H);ctx.moveTo(0,i*H/8);ctx.lineTo(W,i*H/8);ctx.stroke()}
 ctx.strokeStyle='#497181';ctx.setLineDash([6,7])
 ctx.beginPath();ctx.moveTo(W/2,0);ctx.lineTo(W/2,H);ctx.moveTo(0,H/2);ctx.lineTo(W,H/2);ctx.stroke();ctx.setLineDash([])
 ctx.font='22px "Segoe UI", "Microsoft YaHei"';ctx.fillStyle='#bfd9e5'
 ctx.fillText((axis?'Y':'X')+'   /   2448 × 2048',20,36)
 if(idle){ctx.fillText('回位 · 断光',W/2-55,H/2-20)}
 for(const t of hits[2]){
    ctx.fillStyle=t.point?'#47ff99':'#85b6d0'
    ctx.beginPath();ctx.arc(W/2+t.u*ux,H/2-t.v*vy,t.point?3.7:2.1,0,Math.PI*2);ctx.fill()
 }
 $('#miniLabel').textContent=idle||!obj.length?'':'可见 '
 $('#instant').classList.toggle('weak',!!obj.length&&good.length!==obj.length)
 let msg=idle?'断光回位':!obj.length?'当前光条扫过台面':!inView.length?'工件光条超出画幅':!good.length?'工件回光被遮挡':good.length!==obj.length?'部分光条不可见':'当前工件光条可见'
 $('#liveSpot').textContent=msg
 $('#liveSpot').classList.toggle('weak',!!obj.length&&good.length!==obj.length)
 $('#inside').textContent=obj.length?inView.length+' / '+obj.length:'—'
 $('#seenCount').textContent=obj.length?good.length+' / '+obj.length:'—'
 $('#edgeLoss').textContent=obj.length?inView.length-good.length:'—'
 $('#liveHint').textContent=idle?'本轴正在退回停靠位，激光关闭。':!obj.length?'激光已离开工件，镜头仍可接收到台面光条。':obj.length!==good.length?'落入画幅的光点也可能被台阶、孔壁或边缘挡住。图中仅绘制实际通过几何检查的回光点。':'当前工件采样点均通过画幅、遮挡和夹角检查。反射率、曝光和镜头畸变尚未计入。'
 $('#sensorTitle').textContent=(axis?'Y':'X')+' 轴相机 · 光条投影仿真'
 $('#profdesc').textContent=idle?'熄光回位，等候下一轴。':'光条与台面、工件的交线。只画照明位置，侧壁不作为顶面参与体积积分。'
 $('#miniLive').textContent=idle?'已断光':!obj.length?'仅台面':good.length+' / '+obj.length+' 点'
}
function frontCamera(s){
 const k=s.axis?1:-1,z=319.5+s.axis*42
 const n=spinAxis(s.axis?4:2)
 const right=(s.axis?ey:ex).clone().multiplyScalar(-k).applyAxisAngle(n,s.angle)
 const out=ez.clone().negate().applyAxisAngle(n,s.angle)
 const aim=headPoint(s.axis,s.angle,k*25,0,z-8)
 cam.up.copy(out.clone().cross(right));cam.position.copy(aim).addScaledVector(out,680);cam.lookAt(aim);cam.updateMatrixWorld()
}
function windowPins(w,h,s){
 const xy=m=>{let a=m.clone().project(cam);return [(1+a.x)*w/2,(1-a.y)*h/2]}
 const [x1,y]=xy(latest.face),[x2]=xy(latest.laser)
 const sz=(x2-x1)/42,fs=w<540?12:15
 const left=Math.max(9,x1-32*sz),right=Math.min(w-9,x2+26*sz)
 const bottom=Math.min(h-55,y+35*sz),top=Math.max(87,y-36*sz)
 return '<svg width="100%" height="100%" class="portLabels"><g stroke="#02bea0" fill="none" stroke-width="1.7"><path d="M'+left+' '+y+' H'+right+'" stroke-dasharray="6 4"/>'+[x1,x2].map(x=>'<path d="M'+x+' '+(y-8)+' v16 m-8 -8 h16"/><circle cx="'+x+'" cy="'+y+'" r="4" fill="#fff"/>').join('')+'</g><g fill="none" stroke="#276482"><path d="M'+x1+' '+(bottom-9)+'v18 M'+x1+' '+bottom+' H'+x2+' M'+x2+' '+(bottom-9)+'v18"/></g><g text-anchor="middle" font-size="'+fs+'" font-weight="650" fill="#184c66"><text x="'+x1+'" y="'+top+'">接收镜头</text><text x="'+x2+'" y="'+top+'">发射端</text><text x="'+((x1+x2)/2)+'" y="'+(bottom+21)+'">42 mm</text></g></svg>'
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
 if(i===11&&plan!==1)pickPlan(1)
 orbit.enabled=i!==11;cam.up.copy(ez)
 if(both&&i>=4&&i!==10)pickPlan(1)

 focusCode='';view=i;viewAxis=-1;selected=-1;chosen=''
 $('#tag').textContent=view===4?'分解示意　·　点击零件查看规格':view===5?'沿齿面滚动　·　拖动进度查看转角':'拖动旋转　滚轮缩放　点选部件'
 if(section===0&&['#model','#exploded','#mesh','#carriage','#panel','#kit','#limits','#heads','#face'].includes(location.hash))history.replaceState(null,'',i===4?'#exploded':i===5?'#mesh':i===6?'#carriage':i===7?'#panel':i===8?'#kit':i===9?'#limits':i===11?'#face':i===10?'#heads':'#model')
 $('#layers7').parentNode.hidden=false
 if(i===11){cam.zoom=1;$('#tag').textContent='从工件朝上看 · 随测头转动';refresh();return}
 if(i===10){
   orbit.target.copy(V(0,0,226));cam.position.copy(V(637,-1100,496));cam.zoom=1;orbit.update()
   $('#tag').textContent='测头局部 · 拖动旋转';refresh();return
 }
 if(i>=7){
    let [t,pos,msg]=[
      [[452,40,203],[550,-1340,420],'外置电控 · 点击组件查型号'],
      [[185,0,215],[600,-1450,830],'全套布置 · 电控架独立安装'],
      [[-165,-196,391],[-440,260,640],'X 左端 · 限位与停靠确认']
    ][i-7]
    if(i===7||i===9)pause()
    if(i===8)showCover=true
    orbit.target.copy(V(...t));cam.position.copy(V(...pos));cam.zoom=1;orbit.update()
    $('#tag').textContent=msg;refresh();return
 }
 if(i>=4){cam.zoom=1;refresh();return}
 orbit.target.copy(V(0,0,225));cam.position.copy(V(...[[500,-1130,886],[0,-.001,1400],[0,-1500,225],[1500,0,225]][i]))
 cam.zoom=1;orbit.update();refresh()
}
function zoom(k){cam.zoom=Math.max(.45,Math.min(5,cam.zoom*k));cam.updateProjectionMatrix();dirty=true}
let down
canvas.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY])
canvas.addEventListener('pointerup',e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return
 let b=canvas.getBoundingClientRect(),px=e.clientX-b.left,py=e.clientY-b.top
 const area=partitions(b.width,b.height).find(([x,y,w,h])=>px>=x&&px<x+w&&py>=y&&py<y+h)
 if(!area)return
 const [x,y,w,h,tr]=area
 opticalGroups(tr,state());projection(w,h)
 ray.setFromCamera({x:2*(px-x)/w-1,y:1-2*(py-y)/h},cam)
 let hit=ray.intersectObjects(meshes.filter(m=>!m.userData.n.startsWith('Shield')&&m.visible&&m.parent.visible),false)[0]
 if(hit&&hit.object.userData.ref.code){if(both){moving=tr;goods=tr?movingGoods:fixedGoods;for(let o of goods)inventory[o.code]=o}stock(hit.object.userData.ref.code);return}
 focusCode=''
 const label=hit&&partName(hit.object.userData.n)
 if(label){selectDrive(chosen===label?'':label);return}
 chosen=''
 selected=hit&&hit.object.userData.i!==selected?hit.object.userData.i:-1;refresh()
})
function pins(w,h,s){
 const el=$('#pins')
 if(!showLabels){el.innerHTML='';return}
 if(view===11){el.innerHTML=windowPins(w,h,s);return}
 if(view===10){el.innerHTML=headPins(w,h,s);return}if(view>=7){el.innerHTML=accessoryPins(w,h);return}if(view>=4){el.innerHTML=drivePins(w,h,s);return}
 const keys=[[1,'X 弧轨',-1,.24,'#1365ae','Outer rib'],[3,'Y 弧轨',1,.22,'#ae5412','Outer rib'],[2,'X 激光',-1,.44,'#1365ae','LDLY1670'],[4,'Y 激光',1,.40,'#ae5412','LDLY1670'],[5,'左前相机',-1,.68,'#006c75','Badge'],[6,'右后相机',1,.58,'#7753a3','Badge']]
 let html=''
 for(let [i,n,sg,f,col,part] of keys){
   if(w<540&&(i===1||i===3))continue
   if(view===0)f=({1:.425,2:.245,3:.36,4:.19,5:.63,6:.54})[i]
   if(view===1)f=({1:.83,2:.28,3:.46,4:.63,5:.61,6:.22})[i]
   if(moving&&(i===5||i===6)){n=i===5?'X 随动相机':'Y 随动相机';i+=5}
   let m=meshes.find(m=>m.userData.i===i&&m.userData.n===part)
   let p=m.getWorldPosition(new T.Vector3())
   if(i===1)p=V(-80,-216,420)
   if(i===3)p=V(216,70,463)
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
 const s=state(),key=[Math.round(phase),sample,w,showBeam,plan].join()
 groups[2].quaternion.setFromAxisAngle(ey,Math.atan(s.x/420));groups[4].quaternion.setFromAxisAngle(ex,-Math.atan(s.y/420))
 groups[7].visible=showCover
 models.forEach((g,i)=>g.visible=i===sample)
 for(let m of meshes)m.material=selected===m.userData.i?mat('eca333'):m.userData.orig
 if(key!==prevKey){sync(s);lightScan(s);prevKey=key}
 viewDrive(s);cam.updateMatrixWorld();scene.updateMatrixWorld()
 renderPair(w,h,s)
}
const secondCanvas=$('#second'),fallbackContext=secondCanvas.getContext('2d')
function opticalGroups(travel,s) {
 const room=view!==7&&!(view>=4&&view<=6)
 groups[5].visible=groups[6].visible=room&&!travel
 groups[10].visible=groups[11].visible=room&&travel
 if(view===10||view===11){
  for(let j of [0,1,3,7,8,9])groups[j].visible=false
  groups[2].visible=!s.axis;groups[4].visible=!!s.axis
  groups[10].visible=travel&&!s.axis;groups[11].visible=travel&&!!s.axis
  for(const m of meshes){
    const {i,n,ref}=m.userData
    if(i===2||i===4)m.visible=['M04','O03','O08'].includes(ref.code)||['Retainer','Laser harness'].includes(n)
    if(i===5||i===6)m.visible=!['Camera cable','Post adapter','Diagonal tie','Mount shoe'].includes(n)
  }
 }
 groups[10].quaternion.copy(groups[2].quaternion)
 groups[11].quaternion.copy(groups[4].quaternion)
 for(let j=0;j<2;j++)rays[j].visible=!travel&&!!latest?.hits[j].length
 for(let m of [headRay,outPath,glass,txTip,rxTip,...received])m.visible=travel&&!!latest?.mid
 if(view===11){base.visible=samps.visible=light.visible=false}
 for(let m of meshes)if(m.userData.i>=10&&caseNames.includes(m.userData.n))m.visible=shell
}
function partitions(w,h){
 if(!both)return [[0,0,w,h,moving]]
 const vertical=w<650
 return vertical?[[0,0,w,Math.floor(h/2),false],[0,Math.floor(h/2),w,h-Math.floor(h/2),true]]:[[0,0,Math.floor(w/2),h,false],[Math.floor(w/2),0,w-Math.floor(w/2),h,true]]
}
function projection(w,h){
 const sz=view===11?Math.max(119,155*h/w)/2:view===10?Math.max(568,553*h/w)/2:view>=7?Math.max([557,928,128][view-7],[640,1150,204][view-7]*h/w)/2:view>=4?Math.max(view===4?174:view===6?130:48,(view===4?260:72)*h/w)/2:Math.max([842,681,667,667][view],(view?690:both?776:805)*h/w)/2
 Object.assign(cam,{left:-sz*w/h,right:sz*w/h,top:sz,bottom:-sz});cam.updateProjectionMatrix()
}
function renderPair(w,h,s){
 if(view===11)frontCamera(s)
 const panels=partitions(w,h)
 stage.classList.toggle('stacked',w<650)
 secondCanvas.hidden=!!renderer||!both
 canvas.style.opacity=(!renderer&&both)?'0':'1'
 if(both&&!renderer){secondCanvas.width=w*2;secondCanvas.height=h*2}
 if(renderer)renderer.setScissorTest(true)
 for(let [x,y,pw,ph,tr] of panels){
    opticalGroups(tr,s);projection(pw,ph);scene.updateMatrixWorld()
    if(renderer){
      renderer.setViewport(x,h-y-ph,pw,ph);renderer.setScissor(x,h-y-ph,pw,ph)
      renderer.render(scene,cam)
    }else{
      fallback(pw,ph)
      if(both)fallbackContext.drawImage(canvas,x*2,y*2,pw*2,ph*2)
    }
 }
 if(renderer)renderer.setScissorTest(false)
 if(both){
    $('#pins').innerHTML=''
    $('#splitBadge').hidden=false
 }else{
    $('#splitBadge').hidden=true
    pins(w,h,s)
 }
}
function headPins(w,h,s){
 const i=s.axis,a=i?4:2
 let labels=moving?[[10+i,'tx',i?'Y 发射端':'X 发射端',i?-1:1,.38],[10+i,'rx','接收镜头',i?1:-1,.36],[10+i,'Twin bridge','共用座',i?-1:1,.24]]:
 [[a,'LDLY1670',i?'Y 激光':'X 激光',-1,.28],[5,'Badge','左前相机',-1,.62],[6,'Badge','右后相机',1,.51]]
 let html=''
 for(let [g,name,t,k,y] of labels){
    let p=(name==='tx'?latest.laser.clone():name==='rx'?latest.face.clone():part(g,name).getWorldPosition(new T.Vector3())).project(cam)
    let u=(1+p.x)*w/2,v=(1-p.y)*h/2,b=y*h,tw=(w<500?12:14)*t.length+21,x=k===1?w-tw-12:12,r=k===1?x:x+tw
    if(u<0||u>w||v<0||v>h)continue
    html+='<path d="M'+u+' '+v+' L'+r+' '+b+'" stroke="#285978" fill="none"/><circle r="4" cx="'+u+'" cy="'+v+'" fill="#156280" stroke="white"/><rect fill="#fff" stroke="#bfd3df" rx="6" x="'+x+'" y="'+(b-14)+'" width="'+tw+'" height="28"/><text x="'+(x+tw/2)+'" y="'+(b+4)+'" text-anchor="middle" fill="#164962" font-size="'+(w<500?12:14)+'" font-weight="600">'+t+'</text>'
 }
 return '<svg width="100%" height="100%">'+html+'</svg>'
}


$('#restart').innerHTML=icon('RotateCcw')
$('#rail').innerHTML=btn('','zoom(1.25)','ZoomIn','','放大')+btn('','zoom(.8)','ZoomOut','','缩小')+btn('','setView(view)','RotateCcw','','复位')
$('#caps').innerHTML=btn('',"document.fullscreenElement?document.exitFullscreen():$('.work').requestFullscreen?.()",'Maximize','','全屏')
new ResizeObserver(()=>{dirty=true;prevKey=''}).observe(stage)
const startView=location.hash==='#face'?11:(!location.hash||location.hash==='#heads')?10:location.hash==='#exploded'?4:location.hash==='#mesh'?5:location.hash==='#carriage'?6:location.hash==='#panel'?7:location.hash==='#kit'?8:location.hash==='#limits'?9:0;pause();if(startView===9)phase=0;setView(startView);go(Math.max(0,['model','coverage','optics','docs','drive','bom'].indexOf(location.hash.slice(1))));requestAnimationFrame(paint)
