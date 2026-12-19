const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q))
const icon=k=>'<svg class="i" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+(ICO[k]||ICO.Box).map(([n,a])=>'<'+n+' '+Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
const btn=(t,fn,i='',c='',aria='')=>'<button class="'+c+'" onclick="'+fn+'" title="'+(aria||t)+'" aria-label="'+(aria||t)+'">'+(i?icon(i):'')+t+'</button>'
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('>','&gt;')
const a=(t,url)=>/^https:\/\//.test(url)?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+' '+icon('ExternalLink')+'</a>':esc(t)
const dl=(f,t,hi=false)=>btn(t,"download('"+f+"')",'Download',hi?'primary':'')
function save(blob,name){let u=URL.createObjectURL(blob),el=document.createElement('a');el.href=u;el.download=name;el.click();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function download(f){if(window.assets?.[f])save(new Blob([Uint8Array.from(atob(assets[f]),x=>x.charCodeAt(0))]),f);else{let e=document.createElement('a');e.href=f;e.download=f;e.click()}}
const titles=['三维装配','光路验算','运动电控','采购清单','测量结果','设计资料'],icons=['Box','Scan','CircuitBoard','ShoppingCart','Monitor','FileText']
const kv=(s,v)=>'<div class="kv"><span>'+s+'</span><b>'+v+'</b></div>',pill=t=>'<span class="pill">'+t+'</span>',note=(t,p,w=false)=>'<div class="note '+(w?'warn':'')+'"><b>'+t+'</b>'+p+'</div>',card=(i,t,p,x='')=>'<div class="card"><h3>'+icon(i)+t+'</h3><p>'+p+'</p>'+x+'</div>',panel=(t,p)=>'<div class="panel"><h2>'+t+'</h2>'+p+'</div>',cols=(...s)=>'<div class="cols">'+s.join('')+'</div>',split=(...s)=>'<div class="split">'+s.join('')+'</div>',head=(t,p,b='')=>'<section class="lead"><div><h1>'+t+'</h1><p>'+p+'</p></div>'+b+'</section>',tabs=(names,idx,fn)=>'<div class="tabs">'+names.map((n,j)=>btn(n,fn+'('+j+')','',idx==j?'on':'')).join('')+'</div>',stats=ar=>'<div class="stats">'+ar.map(([t,v,u])=>'<div><label>'+t+'</label><div class="big">'+v+' <small>'+(u||'')+'</small></div></div>').join('')+'</div>'
const names=['型材框架','双轨与同步轴','X 轴横梁','左工业相机','前线激光','后线激光','驱动与联锁','防护罩','右工业相机','激光安装板'],details=[
['2020 欧标型材','四柱高 472 mm，顶梁 440 mm。外罩目标 490 × 490 × 496 mm，线缆与螺钉都要留在边界内。'],
['Y 轴 · 300 mm 双轨','两侧 MGN12H 倒装，后方 Φ8 轴联动两条同步带。两端加机械限位，中间托座可调。'],
['X 轴 · 400 mm 单轨','移动桥长 450 mm，工位中心距 140 mm。横移前先把 Y 退回 −93 mm，避开后置电机。'],
['左机 L · MV-CS050-10GM','光心 X = −192，Y = 0，Z = 335 mm。固定于左侧梁，向右内倾 29°，与右机同步拍摄当前光条。'],
['前光 · 负 Y 侧','出光口距中心 88 mm、高 330 mm，向后倾 18.05°。从 −90 扫至 +90 mm，后光关闭。'],
['后光 · 正 Y 侧','与前光镜像布置，向前倾 18.05°。从 +90 回扫至 −90 mm，前光关闭。'],
['地阔星 F103 + 双驱动','两台 42CM04 各配 2DM420-CF。门开关、急停独立切断危险能源，手动复位。'],
['封闭光路','外罩为占位包络。需按实际等级验证接缝、底裙与互锁，透明和隐藏仅用于查看内部结构。'],['右机 R · MV-CS050-10GM','光心 X = +192，Y = 0，Z = 335 mm。固定于右侧梁，向左内倾 29°。机位不随换站或扫描改变。'],['P01 · 移动光源板','前后各一支 LDLY1670。仅光源和夹具跟随 X 换站、Y 扫描，固定机位独立安装。']]
function go(i){
 current=i;$('#home').hidden=!!i;$('#page').hidden=!i
 $('nav').innerHTML=titles.slice(0,5).map((n,j)=>btn(n,'go('+j+')',icons[j],i===j?'on':'')).join('')
 $('#docs').innerHTML=icon('FileText')+titles[5];$('#docs').className=i===5?'on':''
 if(i){pause();[null,optics,electric,buy,results,docs][i]()}else dirty=true
 history.replaceState(null,'','#'+['model','optics','control','bom','results','docs'][i]);window.scrollTo(0,0)
}
let current=0,time=150,speed=12,running=false,dirty=true,view=0,beam=true,guard=false,chosen=-1,labels=true
let exactEnd=false
const trip=()=>Math.min(5,Math.max(0,Math.floor(time/60)-(exactEnd?1:0))),station=()=>Math.floor(trip()/2),rear=()=>trip()%2===1,frameNo=()=>Math.min(720,Math.round((time-trip()*60)*12)),ypos=()=>(rear()?-1:1)*(frameNo()*.25-90)
function mainPanel(){
 $('#side').innerHTML='<div><div class="line"><h2>扫描配置</h2>'+pill('仿真模式')+'</div><p>左右机位固定，前后激光随导轨移动</p></div><div class="group"><h3>选择工位</h3><div id="stations" class="pair"></div><div id="lights" class="pair"></div></div><div class="group">'+stats([['Y 轴位置','<span id="yy"></span>','mm'],['双机同步帧','<span id="active"></span>','/ 721']])+'</div><div class="group"><h3>显示图层</h3><div id="lt" class="pair"></div></div><div id="selectInfo" class="note"></div>'+btn('查看光路与遮挡分析','go(1)','ScanEye','link')
 $('#get').innerHTML=dl('TJ06F.zip','下载固定机位模型',true)
 $('#lower').innerHTML='<div class="line section"><h2>装配分组</h2><span class="small">点选模型或下方部件查看参数</span></div><div id="layers"></div><div class="section"></div>'+cols(card('Move3D','490 × 490 × 496 mm','含防护罩的设计包络。左右相机采用独立侧梁，改型需重新称重。四柱 2020 龙门，三件一次就位。'),card('Timer','6 趟 · 8,652 张图','每 0.25 mm 同时拍两张，12 Hz，匀速采集 360 秒。归零、换位与计算另计。'),card('ShieldCheck','先做无光联调','模型为观察内部而隐藏护罩。实物必须封闭、验证断能与泄漏。仿真不连接实机。'))
 $('#restart').innerHTML=icon('RotateCcw')
 $('#time').oninput=e=>seek(+e.target.value)
 $('#rail').innerHTML=[['ZoomIn','zoom(.8)','放大'],['ZoomOut','zoom(1.25)','缩小'],['RotateCcw','setView(view)','复位视角']].map(([i,f,t])=>btn('',f,i,'',t)).join('')
 $('#caps').innerHTML=btn('',"fullscreen()",'Maximize','','全屏显示')
 controls();sync();pause()
}
function controls(){
 $('#views').innerHTML=tabs(['整机','侧视','光学','分解','俯视'],view,'setView').replace(/^<div class="tabs">|<\/div>$/g,'')
 $('#lt').innerHTML=btn('光路','toggle(0)','Zap',beam?'on':'')+btn('标注','toggle(1)','Tag',labels?'on':'')+btn('护罩','toggle(2)','ShieldCheck',guard?'on':'')
 $('#layers').innerHTML=names.map((n,j)=>btn(n,'pick('+j+')','',j===chosen?'on':'')).join('')
 $('#selectInfo').innerHTML=chosen<0?'<b>固定机位 · 光心距 384 mm</b>两台相机固定在左右侧梁，同步拍摄。切换 A、B、C 或拖动进度，观察激光头移动。':'<b>'+details[chosen][0]+'</b>'+details[chosen][1]
 $('#tag').innerHTML=view===3?'分组展开 · 无实际运动':view===4?'后方 +Y 在上 · 仅激光组件移动':view===2?'光学组件 · 左右固定，中央光源随动':guard?'护罩透视 · 实物需封闭':'拖动旋转　滚轮缩放　点选部件'
 dirty=true
}
function pick(i){if((view===2||view===4)&&[0,1,2,6,7].includes(i))setView(0);chosen=chosen===i?-1:i;if(i==7)guard=true;controls()}
function toggle(i){if(i===0)beam=!beam;if(i===1)labels=!labels;if(i===2){if(view===2||view===4)setView(0);guard=!guard;if(!guard&&chosen===7)chosen=-1}controls()}
function pause(){running=false;$('#play').innerHTML=icon('Play')+(time>=360?'重新演示':'模拟扫描')}
function play(){if(running)return pause();if(view===3)setView(0);if(time===360)time=0;running=true;$('#play').innerHTML=icon('Pause')+'暂停演示'}
function speedChange(){speed=({12:24,24:1,1:6,6:12})[speed];$('#speed').textContent=speed+'×'}
function seek(t,end=false){pause();exactEnd=end;time=t;sync();pause()}
function sync(){
 let s=station(),r=rear(),u='ABC'[s]
 if($('#stations').dataset.s!==u){$('#stations').dataset.s=u;$('#stations').innerHTML=['A 基本体','B 组合体','C 曲面体'].map((n,j)=>btn(n,'seek('+(30+j*120)+')','',j==s?'on':'')).join('')}
 if($('#lights').dataset.trip!==String(trip())){$('#lights').dataset.trip=trip();$('#lights').innerHTML=['前激光正扫','后激光回扫'].map((n,j)=>btn(n,'swapLight('+j+')','',Number(r)===j?'on':'')).join('')}
 $('#yy').textContent=ypos().toFixed(2);$('#active').textContent=frameNo()+1
 $('#pass').textContent=u+' 工位 · '+(r?'回扫':'正扫')+'　'+(2*s+1+Number(r))+' / 6 趟'
 $('#clock').textContent=Math.floor(time)+' / 360 s';$('#time').value=time;dirty=true
}
function fullscreen(){if(document.fullscreenElement)document.exitFullscreen();else $('.work').requestFullscreen?.().catch(()=>toast('当前浏览器不支持全屏'))}
let toastTimer
function toast(t){clearTimeout(toastTimer);$('#toast').hidden=false;$('#toast').textContent=t;toastTimer=setTimeout(()=>$('#toast').hidden=true,3600)}
function fanCalc(){let t=+$('#fan').value,w=420*Math.hypot(1,88/270)*Math.tan(t*Math.PI/360);$('#deg').textContent=t+'°';$('#faninfo').innerHTML=kv('最高层理论线长',w.toFixed(1)+' mm')+kv('130 mm 窗口单边余量',((w-130)/2).toFixed(1)+' mm')+pill(w<130?'无法覆盖':w<140?'边缘偏紧':'名义覆盖 · 待验均匀区')}


function electric(){
 const pin=[['PB12 / PB13','X 脉冲 / 方向'],['PB14 / PB15','Y 脉冲 / 方向'],['PA0 – PA3','X−、X+、Y−、Y+ 常闭限位'],['PA4 / PA5','安全反馈 / Y 前区许可'],['PB0 / PB1','前光 / 后光请求，光耦隔离'],['PB10','共用触发，经缓冲分两路至 L/R Line0'],['PA9 / PA10','串口 115200 · 8N1 · 3.3 V']]
 $('#page').innerHTML=head('运动与电控','开发板负责定距触发，实验室电脑负责采图、计算和显示。',dl('wiringF.svg','下载双机接线图'))+
 cols(card('CircuitBoard','立创 · 地阔星','STM32F103C8T6，独立计时。CH343P 连接电脑，串口只传控制和状态。',a('立创商城 C22396880',BOM.find(o=>o.id==='E01').url)),card('Settings','42CM04 × 2','X 轴一台电机换站，Y 轴一台电机通过后轴同步两侧。两台驱动均设 3200 脉冲/转。',a('雷赛步进电机',BOM.find(o=>o.id==='E03').url)),card('Zap','2DM420-CF × 2','24 V，步进脉冲加方向。CF 后缀的拨码、共阳电压、电流定义及尺寸须按到货手册核对。',a('嘉立创 FA 驱动器',BOM.find(o=>o.id==='E04').url)))+
 '<div class="section"></div>'+split(panel('接口分配',pin.map(r=>kv(...r)).join('')+'<p class="small">GPIO 先经转接电路。相机 P7 线序、Line0 输入电流与激光 TTL 按实物手册验证，禁止按线色直连。</p>'),panel('六趟时间预算',kv('2 mm 带距 × 20 齿','40 mm/转')+kv('16 细分 · 200 整步','80 脉冲/mm')+kv('240 脉冲/s · 每 20 脉冲采图','3 mm/s · 12 Hz')+kv('首尾均采 · 每趟 721 帧','4,326 对 / 8,652 张')+kv('旧版运动测试 · 示例回零','75.927 s')+kv('含启停、换站和六趟扫描','391.503 s')+kv('600 s 内余量','132.57 s')+'<p class="small">独立布设时间另计。扫描动画仅展示 360 秒有效采集，跳过停稳和换位。实机须把解算、复核与一次上报计入总用时。</p>'))+
 '<div class="section"></div>'+note('联锁独立于电脑和控制程序','五面防护罩、底裙与台面封闭光路。门开关和急停触发后，安全回路切断激光及危险运动，关闭门后仍需人工复位。先核激光等级、供电、失效状态、关断延时和漏光。双机触发缓冲待实测，图中单通道需分别实现两次。',true)+
 '<div class="section"></div>'+panel('信号与安全回路示意','<div style="overflow:auto"><img alt="运动控制端子与信号图" style="display:block;width:100%;min-width:760px" src="'+(window.assets?'data:image/svg+xml;base64,'+assets['wiringF.svg']:'wiringF.svg')+'"></div>')+
 '<div class="section"></div>'+cols(card('Locate','回零与防撞','先回 Y 负端，再退到 −93 mm。只有 PA5 确认前区后才能横移。后端横穿会扫到固定电机。'),card('Workflow','采集与同步','每站前光从 −90 到 +90，后光从 +90 到 −90。整趟保持同一光源，按触发编号配对左右帧。丢帧、计数跳变或位置失配整趟作废。'),card('Monitor','相机与主机','电脑用双独立网口分别采图，禁用其他网络。赛前确认 GigE 是否符合赛区口径，若不接受，评估 USB3 黑白版重新标定。'))
}
const cash=n=>'¥'+n.toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2})
let quotes={},filter='全部',query=''
try{quotes=JSON.parse(localStorage.getItem('tj06f-quote-v1')||'{}')||{}}catch{}
function buy(){
 $('#page').innerHTML=head('采购与加工清单','金额为单价预算或截图参考。实际报价填整行合计，自动保存到本机浏览器。',btn('导出当前报价','csvOut()','Download','primary'))+
 '<div id="sums"></div><div class="panel" style="margin-top:18px"><div class="line"><h2>整机物料 <small id="cnt"></small></h2><input type="search" placeholder="搜索型号、编号或用途" id="search" aria-label="搜索型号、编号或用途"></div><div class="filters" id="fl"></div><div class="list"><table><thead><tr><th>编号</th><th style="width:39%">物料与验收</th><th>数量</th><th>参考单价</th><th>整行实价</th><th>来源或选型入口</th></tr></thead><tbody></tbody></table></div></div><div class="section"></div>'+note('下单顺序','先确认激光完整型号、等级和 TTL，再验一支与相机的三层成像。通过后采购同批第二支，再定制机架和夹具。系列页需手选长度、滑块与加工项。链接不代表库存或锁价，零件不能全部从嘉立创直接结算。')
 $('#search').value=query;$('#search').oninput=e=>{query=e.target.value;rows()};rows();sums()
}
function amount(r){return quotes[r.id]??(r.price==null?null:r.qty*r.price)}
function sums(){
 let s=BOM.reduce((v,r)=>v+(amount(r)||0),0),off=BOM.filter(r=>['O06','E11','T01','T02'].includes(r.id)).reduce((v,r)=>v+(amount(r)||0),0)
 $('#sums').innerHTML=cols(...[['已填项目合计',cash(s),'含通用适配器。已录实价 '+BOM.filter(r=>quotes[r.id]!=null).length+' 行。'],['检录估算',cash(s-off),'单列主机、通用适配器和离线标定工具。'],['仍缺金额',BOM.filter(r=>amount(r)==null).length+' 项','不含运费、返工和缺价项目。']].map(([k,v,t])=>'<div class="card"><div class="small">'+k+'</div><div class="big">'+v+'</div><p>'+t+'</p></div>'))
}
function quote(el,id){if(el.value==='')delete quotes[id];else if(!el.validity.valid||!Number.isFinite(+el.value)||+el.value<0)return;else quotes[id]=+el.value;try{localStorage.setItem('tj06f-quote-v1',JSON.stringify(quotes))}catch{}sums()}
function choose(f){filter=f;rows()}
function rows(){
 let options=['全部','立创渠道','待核价',...new Set(BOM.map(o=>o.group))]
 $('#fl').innerHTML=options.map(g=>btn(g,"choose('"+g+"')",'',g===filter?'on':'')).join('')
 let items=BOM.filter(r=>(filter==='全部'||filter===r.group||filter==='立创渠道'&&/jlc|szlcsc/.test(r.url)||filter==='待核价'&&amount(r)==null)&&Object.values(r).join(' ').toLowerCase().includes(query.toLowerCase().trim()))
 $('#cnt').textContent=items.length+' / '+BOM.length+' 项'
 $('tbody').innerHTML=items.map(o=>'<tr><td><code>'+o.id+'</code><small>'+o.group+'</small></td><td><b>'+esc(o.name)+'</b><small>'+esc(o.spec)+'</small><details><summary>验收条件</summary>'+esc(o.test)+'</details></td><td>'+o.qty+'</td><td>'+(o.price==null?'待询价':cash(o.price))+'</td><td><input aria-label="'+o.id+' 整行实价" type="number" min="0" step="0.01" placeholder="未填" value="'+esc(quotes[o.id]??'')+'" oninput="quote(this,\''+o.id+'\')"></td><td>'+a(o.source,o.url)+'</td></tr>').join('')||'<tr><td colspan="6">没有匹配项。可切换到全部或清空搜索词。</td></tr>'
}
function csvOut(){
 let data=[['编号','分类','品名','参数','数量','单价参考','渠道类型','链接','验收','实际整行','采用金额'],...BOM.map(o=>[o.id,o.group,o.name,o.spec,o.qty,o.price,o.source,o.url,o.test,quotes[o.id],amount(o)])]
 save(new Blob(['\uFEFF'+data.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv'}),'TJ06F_报价.csv')
}
let resultSet=demo
function resultMode(j){if(j===2)return $('#jsonfile').click();resultSet=j?shadow:demo;results()}
$('#jsonfile').onchange=async e=>{
 let f=e.target.files[0];if(!f)return
 try{
 if(f.size>5000000)throw Error()
 let z=JSON.parse(await f.text()),nat=n=>Number.isInteger(n)&&n>=0
 if(z.schema!=='TJ06/1'||z.unit!=='mm³'||typeof z.simulated!=='boolean'||!z.calibration_id||z.results.length!==3||z.results.some((r,i)=>r.station!=='ABC'[i]||!nat(r.missing)||!nat(r.conflict)||!Number.isFinite(r.coverage)||r.coverage<0||r.coverage>1||!['ok','invalid'].includes(r.status)||r.grid.length!==130||r.grid.some(line=>line.length!==130||line.some(x=>x!==null&&!Number.isFinite(x)))||r.status==='ok'&&(r.coverage!==1||r.missing||r.conflict||!Number.isFinite(r.volume)||r.volume<50000||r.volume>800000||r.grid.some(row=>row.includes(null)))))throw Error()
 resultSet=z;results()
 }catch{resultSet=shadow;results();toast('文件校验失败，已切换至缺测测试。请使用 TJ06/1 格式。')}
 finally{e.target.value=''}
}
function results(){
 const z=resultSet,err=z.results.some(r=>r.status!=='ok')
 $('#page').innerHTML=head('电脑端测量结果','仅在本机浏览器解析 JSON。导入文件不会上传，页面不发送运动或出光指令。',tabs(['理想回放','缺测测试','导入结果'],z===demo?0:z===shadow?1:2,'resultMode'))+
 note((z.simulated?'合成数据 · 禁止上报':'导入文件 · 请核实本次测量记录')+(err?' · 三件未全部通过':''),z===demo?'左右双机共 4,326 对同步帧。用理想光条像素反算并按台面网格去重，忽略遮挡、噪声和标定误差。结果仅验证几何计算。':z===shadow?'按双机双光合并的可见性掩膜去掉盲区。即使顶面完整，遮挡后无法证实为空的台面格也保留未知，整件拒报。':'标定号 '+esc(z.calibration_id)+'。'+(err?'请检查缺测或冲突，禁止人工修改体积。':'仅显示程序输出。三件体积各保留一位小数。'),z.simulated||err)+
 '<div class="section"></div>'+cols(...z.results.map((r,i)=>'<div class="card"><div class="line"><h3>'+['A · 基本体','B · 组合体','C · 自由曲面'][i]+'</h3>'+pill(['权重 0.2','权重 0.3','权重 0.5'][i])+'</div><div class="result">'+(r.status==='ok'?r.volume.toFixed(1)+' <small>mm³</small>':'<span class="bad">拒报</span>')+'</div><div class="diagram"><canvas class="map" width="130" height="130"></canvas></div>'+kv('有效格占比',(r.coverage*100).toFixed(2)+'%')+kv('缺格 / 冲突',r.missing+' / '+r.conflict)+kv('独立证据判空',esc(r.certified_empty??0)+' 格')+(z.simulated&&Number.isFinite(r.reference)?kv('合成真值',r.reference.toFixed(1)+' mm³'):'')+'</div>'))+
 '<div class="legend"><span>高度 / mm</span><span>0　<i style="width:145px;background:linear-gradient(90deg,#dbe7f0,#13486a,#00aca3,#f9bd31)"></i>120</span><span><i style="background:#db4361"></i>缺测或冲突</span></div>'+
 split(panel('双机如何计算体积','<p>按触发编号配对左右图，各自提取光条中心，由实测轴位移更新激光平面。固定相机射线与当前光平面求交，直接得到台面坐标，按 0.5 mm 网格融合。体积为有效高度总和乘 0.25 mm²。通孔测到台面才计零，盲孔和凹槽按实测底面高度积分。</p>'),panel('实测文件','<p>兼容 TJ06/1 格式的 results.json，按 1 mm 降采样展示。双机实采与标定程序待联调。任一项未通过就不显示该项体积。</p>'))
 let cs=[[219,231,240],[19,72,106],[0,172,163],[249,189,49]]
 all('.map').forEach((el,j)=>{let ctx=el.getContext('2d'),im=ctx.createImageData(130,130);z.results[j].grid.flat().forEach((t,k)=>{let u=t<=0?0:Math.min(2.999,1+t/60),i=Math.floor(u);im.data.set([...(t==null?[219,67,97]:cs[i].map((a,m)=>a+(cs[i+1][m]-a)*(u-i))),255],4*k)});ctx.putImageData(im,0,0)})
}
function docs(){
 $('#page').innerHTML=head('设计资料','TJ06F · 固定双机与移动双线激光，装配评审版。',dl('TJ06F.zip','下载固定机位模型',true))+
 '<div class="panel"><div class="line"><h2>龙门总装与光学基准</h2>'+dl('TJ06F_layout.svg','三视图 SVG')+'</div><div style="overflow:auto"><img style="display:block;width:100%;min-width:930px" alt="龙门正视、侧视、俯视与安装面" src="'+(window.assets?'data:image/svg+xml;base64,'+assets['TJ06F_layout.svg']:'TJ06F_layout.svg')+'"></div></div>'+cols(card('Boxes','整机 STEP','机架、运动机构、两轴电机、测头与电控。外罩单列，导入时使用相同原点。',dl('TJ06F.step','整机 STEP')),card('Camera','固定机位与激光头','两侧相机固定总成和移动激光头分开导出，均已包含在整机内。',dl('TJ06F_fixed.step','固定双机 STEP')+' '+dl('TJ06F_head.step','激光头 STEP')),card('ShieldCheck','防护罩 STEP','五面外壳及急停操作凹口。材料厚度、支撑和门缝结构须根据防护测试深化。',dl('TJ06F_guard.step','护罩 STEP')))+
 cols(card('ClipboardList','完整采购表','68 项物料，含定制加工、试验验收和供应入口。实际整行金额可到采购页填写。',dl('TJ06F_BOM.csv','采购 CSV')),card('Cable','信号接线图','板卡、双驱动、触发和安全断能示意。触发缓冲及两路同步待台架验证。',dl('wiringF.svg','接线 SVG')),card('FileText','赛题依据','随项目保存的第一轮通知，第 9–13 页为赛题二。赛前还应核查所在赛区新答疑。',dl('rules.pdf','第一轮通知')))+
 '<div class="section"></div>'+split(panel('检录与上场','<div class="stack"><p>500 mm 立方检验框，设备 ≤10 kg。拟用的电脑、显示器、通用适配器单列。计算、采集、存储与控制设备仍须装在系统上。实验室电脑若无法随系统安装，须提前落实机载方式。</p><p>布设和测量各 10 分钟。三件一次取回，按工位平放，开测后不碰目标，不人工修正结果。离线运行，禁用无线。以最终一次提交为准。</p><p>根据排水法标准值按 A、B、C 分别取 0.2、0.3、0.5 加权相对绝对误差，P 越小越好。体积保留 1 位小数，P 保留 2 位。</p></div>'),panel('资料与核验入口','<div class="stack">'+[
 ['第十五届实物赛道区赛参考细则','https://it.ouc.edu.cn/_upload/article/files/b8/e1/ad52b13d41e18b9684e871314b5b/fb625be4-4852-4464-8c7a-3f28e38cb9fd.pdf'],['海康相机规格书',BOM[0].url],['原 8 mm 镜头 · 仅供对照',BOM[1].url],['GB/T 7247.1-2024 激光产品安全','https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=2F9BB6879FC20AE55B3A49CAF7FF98E8'],['IEC 60825-4 激光防护罩','https://webstore.iec.ch/en/publication/77813']].map(r=>'<div>'+a(...r)+'</div>').join('')+'<p>仅采用输出灰度原图的普通相机和一字线光源，自行三角测量。禁止使用商用激光轮廓仪或直接输出深度的成套测量模块。</p></div>'))+
 '<div class="section"></div>'+note('样机加工前','STEP 采用简化工程实体，DXF 为四张板件孔位参考。轴承配合、夹具、真实线束动态包络、板件防转及保护回路仍需按到货件完成设计复核。需实测固定支架刚度、镜头外形、三件遮挡和边缘视场。6 mm 为试拍目标，未指定料号。')+'<div class="section"></div>'+panel('6.0 单相机存档','<p>仅供追溯原控制代码和单机测试，不能直接用于双机采集。</p>'+dl('TJ06.zip','下载 6.0 单机旧版'))
}


