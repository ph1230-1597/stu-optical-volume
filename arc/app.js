const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q))
const icon=k=>'<svg class="i" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+(ICO[k]||ICO.Box).map(([n,a])=>'<'+n+' '+Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
const btn=(t,fn,i='',c='',aria='')=>'<button class="'+c+'" onclick="'+fn+'" title="'+(aria||t)+'" aria-label="'+(aria||t)+'">'+(i?icon(i):'')+t+'</button>'
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const a=(t,url)=>/^https:\/\//.test(url)?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+' '+icon('ExternalLink')+'</a>':esc(t)
const dl=(f,t,hi=false)=>btn(t,"download('"+f+"')",'Download',hi?'primary':'')
function save(blob,name){let u=URL.createObjectURL(blob),el=document.createElement('a');el.href=u;el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function download(f){if(window.assets?.[f])save(new Blob([Uint8Array.from(atob(assets[f]),x=>x.charCodeAt(0))]),f);else{let e=document.createElement('a');e.href=(f==='rules.pdf'?'':'arc/')+f;e.download=f;e.click()}}
const kv=(s,v)=>'<div class="kv"><span>'+s+'</span><b>'+v+'</b></div>',pill=t=>'<span class="pill">'+t+'</span>',note=(t,p,w=false)=>'<div class="note '+(w?'warn':'')+'"><b>'+t+'</b>'+p+'</div>',card=(i,t,p,x='')=>'<div class="card"><h3>'+icon(i)+t+'</h3><p>'+p+'</p>'+x+'</div>',panel=(t,p)=>'<div class="panel"><h2>'+t+'</h2>'+p+'</div>',cols=(...s)=>'<div class="cols">'+s.join('')+'</div>',split=(...s)=>'<div class="split">'+s.join('')+'</div>',head=(t,p,b='')=>'<section class="lead"><div><h1>'+t+'</h1><p>'+p+'</p></div>'+b+'</section>',tabs=(names,idx,fn)=>'<div class="tabs">'+names.map((n,j)=>btn(n,fn+'('+j+')','',idx==j?'on':'')).join('')+'</div>',stats=ar=>'<div class="stats">'+ar.map(([t,v,u])=>'<div><label>'+t+'</label><div class="big">'+v+' <small>'+(u||'')+'</small></div></div>').join('')+'</div>'
let section=0,sample=1,phase=280,rate=1,playing=false,view=0,showBeam=true,showLabels=true,showCover=false,dirty=true,selected=-1,mode=2
const titles=['三维装配','盲区分析','机位与光路','模型下载'],names=['A 基本体','B 槽孔件','C 曲面体']
const info=[
['底座与立柱','以台面中心为原点，+X 向右，+Y 向后，+Z 向上。正中只放一件，窗口 130 × 130 mm。'],
['X 弧轨 · 蓝色','位于前侧 Y = −210 mm。半径 834 mm，轨道中心线最高 414 mm。'],
['X 激光 · 沿 Y 展线','光源从左向右扫过中心窗口。完成后断光，退回左侧停靠位。'],
['Y 弧轨 · 橙色','位于右侧 X = +210 mm。半径 876 mm，轨道中心线最高 456 mm。'],
['Y 激光 · 沿 X 展线','从后向前扫描。只有 X 车停在左侧才允许 Y 车出发。'],
['左前固定机位','光心 (−80, −80, 298) mm。向中心内倾 26.5°，两次扫描都同步采图。'],
['右后固定机位','光心 (+80, +80, 298) mm。与左前相机互补视角，每台独立标定。'],
['防护包络','透明度仅用于查看模型。外罩尺寸 484 × 484 × 490 mm，材料、门锁与截光尚待验证。']]
function go(i){
 section=i;$('#assembly').hidden=!!i;$('#page').hidden=!i
 $('nav').innerHTML=titles.map((t,j)=>btn(t,'go('+j+')',['Box','Scan','Camera','Download'][j],j===i?'on':'')).join('')
 if(i){pause();[null,coverage,optics,docs][i]()}else dirty=true
 window.scrollTo(0,0);history.replaceState(null,'','#'+['model','coverage','optics','docs'][i])
}
function setSample(i){sample=i;dirty=true;if(section===1)coverage();else refresh()}
function chooseMode(m){mode=m;coverage()}
const sampleButtons=()=>names.map((n,j)=>btn(n,'setSample('+j+')','',j===sample?'on':'')).join('')
function refresh(){
 $('#samples').innerHTML=sampleButtons()
 $('#views').innerHTML=['整机','俯视','正视','侧视'].map((v,j)=>btn(v,'setView('+j+')','',view===j?'on':'')).join('')
 $('#layers7').innerHTML=['光路','标注','外罩'].map((v,j)=>btn(v,'toggle('+j+')','',[showBeam,showLabels,showCover][j]?'on':'')).join('')
 let item=info[selected]||['一次只动一条弧轨','两根悬臂伸向中心。蓝色滑车先扫完并退回，橙色滑车再出发。相机全程固定。']
 $('#info').innerHTML='<b>'+item[0]+'</b>'+item[1]
 dirty=true
}
function toggle(j){if(!j)showBeam=!showBeam;else if(j===1)showLabels=!showLabels;else showCover=!showCover;refresh()}
function pause(){playing=false;$('#play').innerHTML=icon('Play')+(phase>=1400?'重新播放':'模拟扫描')}
function play(){if(playing)return pause();if(phase>=1400)phase=0;playing=true;$('#play').innerHTML=icon('Pause')+'暂停'}
function seek(t){phase=t;pause();dirty=true}
function speedChange(){rate=rate===1?2:rate===2?.5:1;$('#speed').textContent=rate+'×'}
function state(){
 const t=Math.round(phase),axis=+(t>=700),n=t-axis*700,idle=n>560
 const q=(axis?-1:1)*(idle?630-n:-70+n*.25)
 return {axis,n,q,idle,angle:Math.atan(q/420),x:axis?-70:q,y:axis?q:70}
}
function sync({axis,q,n,idle,angle}){
 $('#time').value=Math.round(phase)
 $('#pass').textContent=(axis?'Y 轴':'X 轴')+(idle?' · 断光回位':axis?' · 后到前':' · 左到右')
 $('#clock').textContent=idle?'OFF':(n+1)+' / 561'
 $('#pos').innerHTML=q.toFixed(2)+'<small>mm</small>';$('#angle').innerHTML=(angle*180/Math.PI).toFixed(2)+'°'
 all('#axes button').forEach((e,i)=>e.classList.toggle('on',axis===i))
 $('#frame').textContent=idle?'光源关闭':(axis?'Y':'X')+' 轴 · 第 '+(n+1)+' 帧'
 $('#profdesc').textContent=idle?'退回停靠位后，另一条弧轨才可启动。':(axis?'Y 轴移动，光条沿 X 展开。':'X 轴移动，光条沿 Y 展开。')+'曲线显示理想顶面交线。断开的区域不作连线，实际可见性另见盲区分析。'
}
function coverage(){
 const result=vis[sample],mask=[3,12,15][mode],key=['x','y','both'][mode],top=result.top,h=result.hole
 $('#page').innerHTML=head('两次扫描能补回多少盲区？','按工件顶面逐点检查入射光路和两台相机的视线。仅计算理想几何，不代表测量精度。',btn('返回模型','go(0)','Box'))+
 '<div class="options"><div class="pair">'+sampleButtons()+'</div>'+tabs(['只看 X','只看 Y','双弧融合'],mode,'chooseMode')+'</div>'+
 split(panel('上表面可见性 · 俯视','<canvas id="map" width="260" height="260" aria-label="上表面缺测分布"></canvas><div class="legend">'+[['#118780','两向可见'],['#167acc','仅 X'],['#e88b2d','仅 Y'],['#bd3759','缺测']].map(([c,t])=>'<span><i style="background:'+c+'"></i>'+t+'</span>').join('')+'</div>'),
 panel(names[sample],kv('当前上表面可见率',((100*top[key]/top.total).toFixed(2))+'%')+kv('当前缺测格数',(top.total-top[key])+' / '+top.total)+kv('X 单扫缺格',top.total-top.x)+kv('Y 单扫缺格',top.total-top.y)+kv('合并仍缺',top.lost+' 格')+(h?'<div class="resultblock"><canvas id="zoomHole" width="36" height="36" aria-label="偏心盲孔底面放大"></canvas><div><h3>偏心盲孔</h3><p>直径 15 mm，深 5 mm</p><b>孔底缺 '+(h.total-h[key])+' / '+h.total+' 格</b></div></div>':'<div class="gap"></div>')+note(top.total>top[key]?'有缺测，暂不报体积':'本例顶面几何可见','仅检查顶面，不含侧壁、底面和轮廓外的台面。台阶和孔口要保留边界，避免曲面拟合跨过空缺。',top.total>top[key])))+
 '<div class="gap"></div>'+panel('固定机位怎么选','<p>两机在对角线上对称布置，光心均高 298 mm。下表只比较示例 B 件，坐标值指单台相机的 |X| 和 |Y|。80 mm 方案在这五组里缺格最少，靠近中心也会降低部分位置的三角测量灵敏度，仍需试拍。</p><div class="list"><table><thead><tr><th>对角坐标</th><th>顶面漏格</th><th>盲孔底漏格</th></tr></thead><tbody>'+study.map(([k,m,h])=>'<tr style="'+(k===80?'background:#e6f7f4;font-weight:650':'')+'"><td>±'+k+' mm</td><td>'+m+'</td><td>'+h+'</td></tr>').join('')+'</tbody></table></div>')+
 '<div class="gap"></div>'+cols(card('ScanEye','采样条件','顶面每 0.5 mm 一格，光路每上升 0.25 mm 检查一次。按连续扫角计算，尚未加入离散帧误差和反光。'),card('Camera','接近平行时剔除','相机射线与光面的夹角小于 5° 时舍弃该视角。5° 是仿真筛选值，需用量块复核。'),card('Boxes','按位置融合','两机两向最多四组观测。同格高度先检查一致性，再按标定误差加权。缺格保留未知，不将四份体积相加。'))
 const format=k=>{let ch=result.data[k];if(ch==='-')return '#eef4f7';let b=parseInt(ch,16)&mask;return ['#bd3759','#167acc','#e88b2d','#118780'][(b&3?1:0)+(b&12?2:0)]}
 let c=$('#map').getContext('2d')
 for(let i=0;i<67600;i++){c.fillStyle=format(i);c.fillRect(i%260,Math.floor(i/260),1,1)}
 if(h){let z=$('#zoomHole').getContext('2d');for(let i=0;i<36;i++)for(let j=0;j<36;j++)if(Math.hypot(i-17.5,j-17.5)<15){z.fillStyle=format((112+i)*260+182+j);z.fillRect(j,i,1,1)}}
}
function optics(){
 $('#page').innerHTML=head('固定机位与双弧光路','原点在工件下方的台面中心。X 向右，Y 向后，Z 向上。',btn('返回模型','go(0)','Box'))+
 split(panel('为什么固定相机','<p>单件窗口缩小到 130 × 130 mm，原 8 mm 镜头按理想针孔计算即可覆盖。两机光心位于 (−80, −80, 298) 和 (+80, +80, 298) mm，分别朝中心内倾 26.5°。两次扫描共用同一套台面坐标。</p>'+kv('机型与镜头','MV-CS050-10GM × 2 · 8 mm')+kv('理想最大像素偏移','水平 1017 · 垂直 963')+kv('全幅半宽与半高','1224 · 1024 px')+'<p>跟随式可保持较稳定的局部视角，但会增加两条悬臂的负载，还需逐帧求相机位姿。固定机位要额外检查扫角两端的三角测量灵敏度。</p>'),
 panel('两条弧轨如何避让',kv('X 前置弧 · Y = −210','R834 · 顶高 414 mm')+kv('Y 右侧弧 · X = +210','R876 · 顶高 456 mm')+kv('共用虚拟圆心高度','Z = −420 mm')+kv('出光口距轨道中心线','径向内移 94.5 mm')+kv('台面扫描范围','两轴各 ±70 mm')+'<p>轨道向台面外侧偏置，只有悬臂伸进中心区。X 车停左侧、Y 车停后侧。回位时熄光，停靠确认后才放行另一车。</p>'))+
 '<div class="gap"></div>'+cols(card('Move3D','机械包络','每轴检查 561 个位置。排除本轴导轨接触副后，运动组件至其他组件的包围盒最小间隙为 X 13.18 mm、Y 11.35 mm。'),card('Scan','激光扇面','按 X 45°、Y 40° 全扇角估算。Z = 120 mm 时 X、Y 两轴最短覆盖长度分别约 159、170 mm。扇面与镜头包络最近约 9.22 mm，未模拟杂散光与反射。'),card('Crosshair','相机视线','从两台光心到整个测量窗口分层检查。两机视线与运动总成最小包围盒间隔 44.30 mm。未含线束、护罩变形、支架挠度和公差。'))+
 '<div class="gap"></div>'+panel('从弧角恢复真实截面','<p>光面包含弧轨的径向方向。若所有光面都穿过台面原点，台面上的光线就不会平移。这里将圆心下移 420 mm，让光条随角度扫过整件。实机需用多层标定板测量每个编码角对应的真实光面。</p><div class="formula">q = 420 tan θ<br>X 扫描　x = (z + 420) tan θ<br>Y 扫描　y = (z + 420) tan θ</div><p>q 是光条在台面的截距。高处的截面与台面截距不同。对每个光条像素去畸变后，从固定光心发出射线，与当帧平面求交。对通过一致性检查的点分区拟合顶面。平底、无倒扣且覆盖完整时，体积近似为所有网格高度之和乘以 0.25 mm²。</p>')
}
function docs(){
 $('#page').innerHTML=head('模型与检查记录','TJ07 · 单件实验版 · 单位 mm',dl('TJ07.zip','下载完整模型包',true))+
 cols(card('Boxes','整机装配','X 车位于中心，Y 车停在后侧。罩体同原点单独导入。',dl('TJ07.step','整机 STEP')+dl('TJ07_cover.step','罩体 STEP')),card('Move3D','弧轨与滑车','弧轨为圆弧实体，含滑车、驱动包络、悬臂、夹具和光源。',dl('TJ07_X.step','X 组件')+dl('TJ07_Y.step','Y 组件')),card('Camera','固定双机','两台相机与固定叉架，独立于移动光源。',dl('TJ07_cameras.step','相机 STEP')))+
 '<div class="gap"></div>'+note('比赛换件限制','本模型用于一次放一件的实验。区赛参考细则第 9、11 页要求三件一次取回、系统自动完成三件测量，测量中禁止触碰目标。人工换件需取得明确许可，比赛备选可查看 6.2 三工位版。',true)+
 '<div class="gap"></div>'+split(panel('设计边界','<p>这是光机布局验证模型。驱动、紧固、线缆走向、门锁和护罩采用包络或尚未展开。完成材料及防护验证前保持断光。未校验重量、动态刚度和测量精度。</p>'),panel('依据与复算','<p>模型包包含 Python 几何源文件、STEP、可见性掩膜与校验日志。场地与竞赛限制请按最新正式答疑确认。</p><div class="gap"></div>'+dl('rules.pdf','区赛参考细则')+' '+dl('checks.txt','检查日志')))
}

