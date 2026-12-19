// TJ06F. Positions in mm in the table frame, angles about Y.
function frameSeek(n,pass=trip()){
 n=Math.max(0,Math.min(720,n))
 seek(60*pass+n/12,n===720)
}
function swapLight(j){frameSeek(Number(rear())===j?frameNo():720-frameNo(),2*station()+j)}
function initPair(){
 $('#lower').insertAdjacentHTML('afterbegin','<section class="panel reads"><div class="line"><h2>左右固定机位 · 同步成像</h2><span id="nowD" class="pill"></span></div><div class="eyes">'+['左相机 L','右相机 R'].map((n,i)=>'<div><h3>'+n+'</h3><canvas id="eye'+i+'" width="2448" height="2048" aria-label="'+n+' 模拟光条"></canvas><div class="num" id="uv'+i+'"></div></div>').join('')+'</div><div class="scrub">'+btn('上一帧','frameSeek(frameNo()-1)')+'<input aria-label="当前扫描趟的同步帧" id="frames" type="range" min="0" max="720" oninput="frameSeek(+this.value)">'+btn('下一帧','frameSeek(frameNo()+1)')+'</div><div class="line"><b id="xyzD"></b><span class="small">理想投影 · 2448 × 2048 px · 跟踪点 P</span></div><div id="otherPass" class="otherPass"></div><p>三个虚线框是固定的台面窗口。导轨位移决定当前光平面，左右相机位置恒定。固定射线与移动光平面求交后，直接得到台面坐标。跨趟按台面坐标融合，每格只积分一次。这里仅演示工件上表面与空台面的几何交线，遮挡见光路验算。</p></section>')
}
function updatePair(s,q,d){
 const pts=[],a=d*88/270
 for(let i=-260;i<=260;i++){
   const x=i/4
   let z=s===0?65:s===1&&x< -20?78:60
   for(let n=0;n<10;n++){
     let y=q+a*(z-60)
     if(s===1&&x>=0&&x<20)z=Math.abs(y)<25?55:60
     if(s===2)z=curveZ(x,y)
   }
   let y=q+a*(z-60)
   const inside=t=>Math.abs(t)<(s?40:37.5)&&Math.abs(x)<(s?50:45)
   if(!inside(y)){z=0;y=q-60*a;if(inside(y))continue}
   if(Math.abs(y)<=65)pts.push([x,y,z])
 }
 const P=pts.filter(p=>p[2]>0).sort((u,v)=>Math.abs(u[0]-10)-Math.abs(v[0]-10))[0]||pts[Math.floor(pts.length/2)]
 const fused=[]
 for(let i=0;i<2;i++){
   const k=i?1:-1,b=k*192,H=335,f=6/.00345,offset=(s-1)*140
   const c=Math.cos(29*Math.PI/180),r=k*Math.sin(29*Math.PI/180)
   const ray=raysD[i]
   ray.visible=!!P&&beam&&view!==3
   if(P){ray.geometry.setFromPoints([V(b,0,H),V(P[0]+offset,P[1],P[2]+.6)]);ray.frustumCulled=false}
   const ctx=$('#eye'+i).getContext('2d')
   ctx.fillStyle='#102338';ctx.fillRect(0,0,2448,2048)
   ctx.fillStyle='#203850'
   for(let j=24;j<2448;j+=150)ctx.fillRect(j,0,3,2048)
   for(let j=124;j<2048;j+=150)ctx.fillRect(0,j,2448,3)
   const project=([x,y,z],origin=offset)=>{
     const dx=x+origin-b
     const t=(H-z)*c-dx*r
     return [1223.5+f*(dx*c+(H-z)*r)/t,1023.5-f*y/t]
   }
   ctx.save()
   for(let j=0;j<3;j++){
     const origin=(j-1)*140
     ctx.beginPath()
     for(let [x,y] of [[-65,-65],[-65,65],[65,65],[65,-65]])ctx.lineTo(...project([x,y,0],origin))
     ctx.closePath()
     ctx.setLineDash([20,15]);ctx.lineWidth=5;ctx.strokeStyle=j===s?'#7fa1b9':'#385573';ctx.stroke()
     if(j===s){ctx.fillStyle='#264e6266';ctx.fill()}
     ctx.fillStyle=j===s?'#bfe6fb':'#7991aa';ctx.font='bold 74px Arial';ctx.textAlign='center'
     ctx.fillText('ABC'[j],...project([0,-95,0],origin))
   }
   ctx.restore()
   ctx.fillStyle='#52f5ac'
   for(let p of pts){let [u,v]=project(p);ctx.fillRect(u-4,v-7,9,15)}
   let result='当前光条在窗口外'
   if(P){
     let [u,v]=project(P),ix=(u-1223.5)/f,iy=(v-1023.5)/f
     const rx=c*ix-r,ry=-iy,rz=-r*ix-c,dist=(q+a*275)/(ry-a*rz)
     fused.push([b+dist*rx,dist*ry,H+dist*rz])
     ctx.lineWidth=10;ctx.strokeStyle=i?'#ffad52':'#6eb6ff';ctx.beginPath();ctx.arc(u,v,38,0,Math.PI*2);ctx.stroke()
     ctx.fillStyle='#fff';ctx.font='bold 74px Arial';ctx.fillText('P',u+48,v-32)
     result='P  ('+u.toFixed(1)+', '+v.toFixed(1)+') px'
   }
   $('#uv'+i).textContent=result
 }
 $('#xyzD').textContent=P?'台面坐标 P  ('+fused[0].map((t,j)=>+(0.5*(t+fused[1][j])).toFixed(3)).join(', ')+') mm':'测头在窗口外，暂无融合点'
 const match=$('#otherPass')
 match.hidden=!P
 if(P){
   const q2=P[1]+a*(P[2]-60),nf=4*(90+d*q2)
   match.textContent='另一束光照到同一点时，测头 Y = '+q2.toFixed(2)+' mm。'
   if(nf>=0&&nf<=720){
     const b=document.createElement('button')
     b.textContent='跳至'+(d<0?'后光':'前光')+'最近帧 '+(Math.round(nf)+1)
     b.onclick=()=>frameSeek(Math.round(nf),trip()+(d<0?1:-1))
     match.append(b)
   }else match.append('超出本趟行程。')
 }
 $('#frames').value=frameNo()
 $('#nowD').textContent='ABC'[s]+' · '+(d<0?'前光':'后光')+' · 第 '+(frameNo()+1)+' / 721 帧'
}
let lightMode=2,eyeMode=2
function eyeSwitch(v){eyeMode=v;optics()}
function optics(v=lightMode){
 lightMode=v
 const lamps=[3,12,15][v],eyes=[5,10,15][eyeMode]
 const maps=visibility.slice(0,3).map((o,j)=>{
   const pix=new Uint8ClampedArray(67600*4)
   let top=0,miss=0
   for(let i=0;i<67600;i++){
     const bits=parseInt(o.camera[i],16)&eyes
     const color=bits&lamps?((bits&3?1:0)+(bits&12?2:0)):0
     if(!color){miss++;top+=Number(o.mask[i])}
     pix.set([[38,52,74,255],[46,150,232,255],[246,175,62,255],[11,130,123,255]][color],4*i)
   }
   return {pix,top,miss,total:o.top[4]}
 })
 $('#page').innerHTML=head('双机视野与激光遮挡','切换光源和相机，比较可见区域。固定视角已计入三件相互遮挡，暂不计反光和支架遮挡。',btn('返回三维装配','go(0)','Box'))+
 '<div class="options">'+tabs(['仅前光','仅后光','前后合并'],v,'optics')+tabs(['仅左机','仅右机','左右融合'],eyeMode,'eyeSwitch')+'</div>'+
 cols(...maps.map((m,j)=>'<div class="card"><div class="line"><h3>'+['A · 长方体','B · 台阶与凹槽','C · 自由曲面'][j]+'</h3>'+pill((100-100*m.top/m.total).toFixed(2)+'% 顶面')+'</div><div class="diagram"><canvas class="map" width="260" height="260"></canvas></div>'+kv('上表面漏格',m.top+' / '+m.total)+kv('含台面的全窗漏格',m.miss+' / 67600')+'</div>'))+
 '<div class="legend">'+[['#0b827b','前后均可见'],['#2e96e8','仅前光'],['#f6af3e','仅后光'],['#26344a','当前不可见']].map(([c,n])=>'<span><i style="background:'+c+'"></i>'+n+'</span>').join('')+'</div>'+
 panel('偏心盲孔 · 左右相机对比','<p>B 件另加直径 15 mm、深 5 mm 的盲孔，孔心在 X = +35 mm。固定当前照明选择，比较两台相机和融合结果。红色表示孔底缺测。</p><div class="holes">'+['左相机','右相机','左右融合'].map((n,i)=>'<div><h3>'+n+'</h3><canvas class="hole" width="36" height="36"></canvas><p id="h'+i+'"></p></div>').join('')+'</div>'+note('两台相机仍可能同时被挡住','每格 0.5 × 0.5 mm。从工件表面分别向光源和相机追踪，每升高 0.25 mm 检查一次。至少一组光源和相机的两条路径都畅通才算可见。缺格需另行补扫，不能默认填零。'))+
 '<div class="section"></div>'+split(panel('固定相机与移动光源 · 俯视','<div class="diagram"><svg viewBox="0 0 440 294" role="img" aria-label="固定左右相机，前后激光随动"><path d="M24 147H416 M220 42V252" stroke="#8faaba" stroke-dasharray="4 5"/><g fill="#dae6ec" stroke="#97b4c5"><rect x="44" y="92" width="112" height="110"/><rect x="164" y="92" width="112" height="110"/><rect x="284" y="92" width="112" height="110"/></g><path d="M55 147L275 92V202Z" fill="#217dd2" opacity="'+(eyeMode===1?0:.13)+'"/><path d="M385 147L165 92V202Z" fill="#df7719" opacity="'+(eyeMode===0?0:.13)+'"/><g fill="#00867b"><path d="M220 71L165 147H275Z" opacity="'+(v===0?0:.28)+'"/><path d="M220 223L165 147H275Z" opacity="'+(v===1?0:.28)+'"/><path d="M165 147H275" stroke="#049461" stroke-width="4"/></g><g fill="#193549"><rect x="209" y="56" width="22" height="25" rx="4"/><rect x="209" y="211" width="22" height="25" rx="4"/></g><rect x="39" y="132" width="32" height="30" rx="5" fill="#217dd2"/><rect x="369" y="132" width="32" height="30" rx="5" fill="#df7719"/><g font-size="17" fill="#18384d"><text x="181" y="43">后光 +88</text><text x="181" y="264">前光 −88</text><text x="7" y="117">左机 −192</text><text x="341" y="117">右机 +192</text><text x="94" y="187">A</text><text x="214" y="187">B</text><text x="334" y="187">C</text></g></svg></div><p>图示 B 站居中时的位置，单位 mm。左右光心固定在 X = ±192、Y = 0、Z = 335，两机各向内倾 29°。前后光源相对滑台 Y 偏置 ±88 mm，逐趟切换。</p>'),
 panel('激光扇角验算','<div class="line"><label for="fan">全扇角</label><b id="deg"></b></div><input type="range" min="20" max="65" value="40" id="fan" oninput="fanCalc()"><div id="faninfo"></div>'+kv('光面倾角 / 偏移上限','18.05° / 19.56 mm')+kv('±90 mm 行程余量','每端 5.44 mm')+kv('窗口内最大水平像素偏移','约 1110.6 px')+kv('最大垂直像素偏移','约 622.0 px')+'<p>三工位全宽 410 mm，最高 120 mm。原 8 mm 水平视场约 55.7°，小于所需 65.0°。试用 6 mm 全幅，名义水平视场 70.3°。需在 0、60、120 mm 三层检查成像与畸变。滑块仅影响线长验算，遮挡图假定光照覆盖窗口。导轨端部光面可能接近相机光心，近似平行的射线需剔除。外侧扇面可能越界，防护未经验证请保持断光。</p>'))
 all('.map').forEach((el,i)=>el.getContext('2d').putImageData(new ImageData(maps[i].pix,260),0,0))
 all('.hole').forEach((el,j)=>{
   let n=0,N=0,ctx=el.getContext('2d')
   for(let y=0;y<36;y++)for(let x=0;x<36;x++){
     if(Math.hypot(x-17.5,y-17.5)>=15)continue
     let ok=parseInt(visibility[3].camera[(y+112)*260+x+182],16)&lamps&[5,10,15][j]
     ctx.fillStyle=ok?'#008780':'#db4361';ctx.fillRect(x,y,1,1);if(ok)n++;N++
   }
   $('#h'+j).textContent=n+' / '+N+' 格可见，漏 '+(N-n)+' 格'
 })
 fanCalc()
}
