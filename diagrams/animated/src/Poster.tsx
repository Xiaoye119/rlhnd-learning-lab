import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import type {ReactNode} from 'react';
import type {Spec} from './types';

const C = {ink:'#173c39', muted:'#667774', green:'#147d70', mint:'#e5f2ec', paper:'#f5f3eb', line:'#d6dfd7', orange:'#b9673e', peach:'#f9ebe2', grey:'#e8ece8', white:'#ffffff'};
const ease = (n:number) => {const p=Math.max(0,Math.min(1,n)); return p*p*(3-2*p);};
function T({x,y,children,size=30,color=C.ink,weight=400,anchor='start'}:{x:number;y:number;children:ReactNode;size?:number;color?:string;weight?:number;anchor?:'start'|'middle'|'end'}) {
  return <text x={x} y={y} fontSize={size} fill={color} fontWeight={weight} textAnchor={anchor}>{children}</text>;
}
function Box({x,y,w,h,fill=C.white,stroke=C.line}:{x:number;y:number;w:number;h:number;fill?:string;stroke?:string}) {
  return <rect x={x} y={y} width={w} height={h} rx={24} fill={fill} stroke={stroke} strokeWidth={2}/>;
}
function Arrow({d,color=C.green}:{d:string;color?:string}) {
  return <path d={d} fill="none" stroke={color} strokeWidth={4} markerEnd={color===C.orange?'url(#arrow-orange)':'url(#arrow)'}/>;
}
function Caption({y,kicker,lines}:{y:number;kicker:string;lines:string[]}) {
  return <g><rect x={64} y={y} width={952} height={36+lines.length*43+55} rx={22} fill={C.mint}/><T x={92} y={y+45} size={27} color={C.green} weight={700}>{kicker}</T>{lines.map((s,i)=><T key={s} x={92} y={y+92+i*43} size={30}>{s}</T>)}</g>;
}

// These coordinates and values are schematic, not MANO or model inference output.
function Hand({x,y,pose=0,overlay=true}:{x:number;y:number;pose?:number;overlay?:boolean}) {
  const fingers=[[-58,-54,-95,-88],[-32,-104,-35,-165],[2,-110,8,-181],[35,-91,53,-153],[59,-55,91,-104]];
  return <g transform={`translate(${x} ${y}) rotate(${pose})`}>
    <path d="M-45 28 Q-76 -18 -58 -54 L-95 -88 Q-105 -112 -85 -106 L-52 -78 L-45 -157 Q-39 -178 -27 -161 L-21 -99 L-3 -178 Q10 -198 20 -177 L17 -100 L44 -155 Q59 -172 64 -151 L43 -79 L83 -109 Q103 -115 101 -95 L67 -31 Q58 7 40 30 Z" fill="#dbc5a9" stroke="#bca88e" strokeWidth={3}/>
    {overlay&&<g stroke={C.green} strokeWidth={4} fill={C.white}>{fingers.map(([ax,ay,bx,by],i)=><g key={i}><path d={`M0 20 L${ax} ${ay} L${bx} ${by}`} fill="none"/>{[[ax,ay],[bx,by]].map(([px,py],j)=><circle key={j} cx={px} cy={py} r={7}/>)}</g>)}<circle cx={0} cy={20} r={9}/></g>}
  </g>;
}

function Pipeline({t}:{t:number}) {
  const labels=ease((t-2.5)/1.5), clean=ease((t-5.5)/2), pack=ease((t-8.5)/2.5);
  const selected=6+Math.round(4*ease((t-8)/3));
  return <g>
    <Box x={64} y={406} w={952} h={480}/>
    <T x={94} y={453} size={25} color={C.muted}>01 / 已训练好的 RLHND · 离线生成标签</T>
    <rect x={94} y={487} width={365} height={310} rx={14} fill="#eee9dc"/>
    {[0,1,2,3,4,5,6].map(i=><rect key={i} x={108+i*49} y={499} width={25} height={8} rx={3} fill="#c4c1b3"/>)}
    <rect x={310} y={556} width={88} height={146} rx={18} fill="#e1ae88"/>
    <Hand x={247} y={731} pose={-10+15*ease(t/3)} overlay={labels>.25}/>
    <T x={276} y={838} size={29} anchor="middle">第一视角视频</T>
    <Arrow d="M480 639 H555"/>
    <g opacity={labels}>
      {['双手 42 个关键点','接触概率','压力估计'].map((s,i)=><g key={s}><Box x={590} y={500+i*100} w={380} h={78} fill={i===0?C.mint:C.paper}/><T x={615} y={550+i*100} size={31}>{s}</T></g>)}
      <T x={590} y={838} size={24} color={C.muted}>人手标签仍需下游处理</T>
    </g>
    <Box x={64} y={910} w={952} h={188}/>
    <T x={94} y={957} size={25} color={C.muted}>02 / DPP 实验 · 对齐、清洗和重采样</T>
    {['深度对齐','清理轨迹','20 fps','有效性掩码'].map((s,i)=><g key={s}>
      <rect x={94+i*224} y={983} width={202} height={72} rx={15} fill={clean>i/4?C.mint:C.paper}/>
      <T x={195+i*224} y={1029} size={28} anchor="middle" color={clean>i/4?C.green:C.muted}>{s}</T>
    </g>)}
    <Box x={64} y={1122} w={952} h={445}/>
    <T x={94} y={1170} size={25} color={C.muted}>03 / 从一条示范切出「当前输入 → 未来目标」</T>
    <T x={94} y={1230} size={26}>观察时刻 t</T>
    <T x={982} y={1230} size={26} anchor="end">未来 16 步 = 0.8 秒</T>
    {Array.from({length:32},(_,i)=><rect key={i} x={95+i*28} y={1255} width={20} height={46} rx={5} fill={i===selected?C.orange:i>selected&&i<=selected+16?C.green:C.grey} opacity={i>selected&&i<=selected+16?.3+.7*pack:1}/>)}
    <rect x={91+(selected+1)*28} y={1248} width={452} height={60} rx={9} fill="none" stroke={C.green} strokeWidth={3} opacity={pack}/>
    <g opacity={pack}>
      <Arrow d={`M${105+selected*28} 1314 L285 1361`} color={C.orange}/>
      <Arrow d={`M${105+(selected+9)*28} 1314 L760 1361`}/>
      <Box x={94} y={1379} w={410} h={149} fill={C.peach}/><T x={118} y={1423} weight={700}>当前输入</T><T x={118} y={1467} size={25}>点云、任务、手状态、相机位姿</T><T x={118} y={1506} size={25} color={C.muted}>部署时可获得的信息</T>
      <Box x={530} y={1379} w={456} h={149} fill={C.mint}/><T x={554} y={1423} weight={700}>未来监督</T><T x={554} y={1467} size={27}>16 步关键点位移 + 有效掩码</T><T x={554} y={1506} size={25} color={C.muted}>只在训练时提供的目标</T>
    </g>
    <Caption y={1591} kicker="读图要点" lines={['标注模型把视频变成可用的人手标签；','策略再学习：给定现在，接下来怎么动。']}/>
    <T x={64} y={1827} size={24} color={C.muted}>下游双目对齐不等于 RLHND 要求双目输入。</T>
    <T x={64} y={1865} size={24} color={C.muted}>位移基准仍需官方 packer 确认；连续压力不是控制命令。</T>
  </g>;
}

function Beta({t}:{t:number}) {
  const scan=t<4.8?Math.floor(t/2.4):t<10?2:3, cached=t>=5.4;
  const rewind=ease((t-7.1)/2.5);
  const applied=[rewind,rewind,rewind,ease((t-10)/1.7)];
  const visibility=[.2,.4,.85,.75], betas=[-.4,.8,.2,-.1];
  return <g>
    <Box x={64} y={406} w={952} h={610}/>
    <T x={94} y={453} size={25} color={C.muted}>同一只手 · 同一段视频 · 按顺序检查窗口</T>
    {[0,1,2,3].map(i=><g key={i}>
      <rect x={90+i*230} y={484} width={210} height={302} rx={18} fill={cached&&i===2?C.mint:C.paper} stroke={scan===i?C.green:C.line} strokeWidth={scan===i?4:2}/>
      <T x={195+i*230} y={531} size={30} anchor="middle" weight={700}>窗口 {i+1}</T>
      <g transform={`translate(${195+i*230} 672) scale(.53)`}><Hand x={0} y={0} pose={[-18,8,-4,22][i]}/></g>
      <T x={195+i*230} y={724} anchor="middle" size={27}>v = {visibility[i].toFixed(2)}</T>
      <rect x={110+i*230} y={751} width={170} height={10} rx={5} fill={C.line}/><rect x={110+i*230} y={751} width={170*visibility[i]} height={10} rx={5} fill={visibility[i]>.6?C.green:C.orange}/>
      <T x={195+i*230} y={833} size={28} anchor="middle" color={i<2?C.orange:C.green}>{i<2?'先暂存':i===2?'首个合格':'后续复用'}</T>
      <T x={195+i*230} y={891} size={27} anchor="middle">β₁ = {(applied[i]>.98?.2:betas[i]).toFixed(2)}</T>
      <T x={195+i*230} y={943} size={25} anchor="middle" color={applied[i]>.98?C.green:C.muted}>{applied[i]>.98?(i===3?'用缓存解码':'已回解'):i===2&&cached?'缓存已选中':'等待处理'}</T>
    </g>)}
    <T x={94} y={987} size={24} color={C.muted}>可见率与 Tᵥ = 0.60 为教学构造；论文未披露阈值数值。</T>
    <Box x={64} y={1040} w={952} h={310} fill={C.mint}/>
    <T x={94} y={1090} size={27} color={C.green} weight={700}>{cached?'已经缓存：窗口 3 的十维手形 β':'尚无缓存：继续寻找第一个 v > Tᵥ 的窗口'}</T>
    <T x={94} y={1143} size={28}>图中仅显示 β₁；姿态没有被设成相同。</T>
    <path d="M655 1211 H174" fill="none" stroke={C.line} strokeWidth={8} strokeLinecap="round"/>
    {cached&&<><path d={`M655 1211 H${655-481*rewind}`} fill="none" stroke={C.green} strokeWidth={8} strokeLinecap="round"/><circle cx={655-481*rewind} cy={1211} r={17} fill={C.green}/></>}
    <T x={174} y={1274} size={29} color={C.green}>← 回解窗口 1、2，也回解选中的窗口 3</T>
    <Box x={64} y={1374} w={952} h={192}/>
    <T x={94} y={1421} size={25} color={C.muted}>另外两条分支也必须保留</T>
    <T x={94} y={1475} size={30}>一直不合格 → 每个窗口使用自己的手形预测</T>
    <T x={94} y={1526} size={30}>已有预标定 → 从开始共享，每个窗口只解码一次</T>
    <Caption y={1590} kicker="读图要点" lines={['共享的是「这只手长什么样」，','不是让每一帧都「摆成同一个姿势」。']}/>
    <T x={64} y={1827} size={24} color={C.muted}>按手、按视频独立缓存。回解包含被选中的窗口。</T>
    <T x={64} y={1865} size={24} color={C.muted}>缓存消除手形波动，不能据此宣称关节轨迹更平滑。</T>
  </g>;
}

function Mask({t}:{t:number}) {
  const change=ease((t-4)/4), prediction=1+4*change, incorrect=(2+3*prediction)/6;
  const truth=[0,2,4,null,null,null], known=[.5,2.5,3];
  return <g>
    <Box x={64} y={406} w={952} h={455}/>
    <T x={94} y={454} size={25} color={C.muted}>OpenTouch 仅覆盖 205 / 778 顶点 · 以下缩略为六点</T>
    {truth.map((v,i)=><g key={i}>
      <circle cx={169+i*148} cy={561} r={46} fill={v===null?'url(#unknown)':C.mint} stroke={v===null?C.muted:C.green} strokeWidth={3}/>
      <T x={169+i*148} y={577} size={40} anchor="middle" weight={700}>{v===null?'?':v}</T>
      <T x={169+i*148} y={648} size={26} anchor="middle" color={v===null?C.muted:C.green}>{v===null?'未知':v===0?'已测到零':'已测值'}</T>
      <T x={169+i*148} y={710} size={26} anchor="middle">m = {v===null?'0':'1'}</T>
      <rect x={106+i*148} y={752} width={126} height={65} rx={14} fill={v===null?C.peach:C.paper}/>
      <T x={169+i*148} y={795} size={31} anchor="middle" color={v===null?C.orange:C.ink}>{(v===null?prediction:known[i]).toFixed(1)}</T>
    </g>)}
    <T x={94} y={840} size={22} color={C.muted}>上：标签（kPa）　中：有效掩码　下：预测值（kPa）</T>
    <Box x={64} y={885} w={952} h={180} fill={C.peach}/>
    <T x={94} y={934} size={27} color={C.orange} weight={700}>只改变三个未知位置的预测</T>
    <path d="M120 999 H775" stroke={C.line} strokeWidth={10} strokeLinecap="round"/>
    <path d={`M120 999 H${120+655*change}`} stroke={C.orange} strokeWidth={10} strokeLinecap="round"/>
    <circle cx={120+655*change} cy={999} r={18} fill={C.orange}/>
    <T x={956} y={1012} size={38} anchor="end" color={C.orange}>{prediction.toFixed(1)} kPa</T>
    <Box x={64} y={1089} w={460} h={476} fill={C.mint}/>
    <Box x={548} y={1089} w={468} h={476} fill={C.peach}/>
    <T x={94} y={1144} size={34} weight={700} color={C.green}>正确：屏蔽未知</T>
    <T x={578} y={1144} size={34} weight={700} color={C.orange}>错误：未知补零</T>
    <T x={94} y={1203} size={27}>只用三个已测位置</T>
    <T x={578} y={1203} size={27}>把六个位置都当有标签</T>
    <T x={94} y={1260} size={27}>误差和：0.5 + 0.5 + 1</T>
    <T x={578} y={1260} size={27}>误差和：2 + 3 × {prediction.toFixed(1)}</T>
    <T x={94} y={1354} size={68} weight={700} color={C.green}>{(2/3).toFixed(2)}</T>
    <T x={578} y={1354} size={68} weight={700} color={C.orange}>{incorrect.toFixed(2)}</T>
    <T x={94} y={1403} size={26}>MAE = 2 / 3 · 保持不变</T>
    <T x={578} y={1403} size={26}>MAE = (2 + 3p) / 6</T>
    <rect x={94} y={1444} width={393} height={19} rx={8} fill="#c7dfd5"/>
    <rect x={94} y={1444} width={393*(2/3)/3} height={19} rx={8} fill={C.green}/>
    <rect x={578} y={1444} width={406} height={19} rx={8} fill="#eed4c4"/>
    <rect x={578} y={1444} width={406*incorrect/3} height={19} rx={8} fill={C.orange}/>
    <T x={94} y={1516} size={27} color={C.green}>未知项没有这项监督的梯度</T>
    <T x={578} y={1516} size={27} color={C.orange}>凭空惩罚未知预测，逼向零</T>
    <Caption y={1590} kicker="读图要点" lines={['零：知道这里没有压力。未知：没有测量依据。','掩码屏蔽未知，但保留已测零值的误差。']}/>
    <T x={64} y={1827} size={24} color={C.muted}>数值与六个顶点均为示意，不代表真实覆盖比例。</T>
    <T x={64} y={1865} size={24} color={C.muted}>MAE 用于解释掩码，不等于 RLHND 的完整训练损失。</T>
  </g>;
}

export function Poster({spec}:{spec:Spec}) {
  const frame=useCurrentFrame(); const {fps}=useVideoConfig();
  const t=(frame%(spec.cycleSeconds*fps))/fps;
  const n=['ego-to-sample','beta-cache','unknown-is-not-zero'].indexOf(spec.id);
  const boundaries=n===0?[5.5,8.5]:n===1?[4.8,7.1]:[4,8];
  const phase=t<boundaries[0]?0:t<boundaries[1]?1:2;
  const fade=Math.min(ease(t/.45),ease((spec.cycleSeconds-t)/.7));
  return <AbsoluteFill style={{backgroundColor:C.paper,fontFamily:'Microsoft YaHei, PingFang SC, sans-serif'}}>
    <svg viewBox="0 0 1080 1920" width="100%" height="100%" role="img" aria-label={spec.title}>
      <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10" fill={C.green}/></marker><marker id="arrow-orange" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10" fill={C.orange}/></marker><pattern id="unknown" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill={C.paper}/><path d="M-3 3 L3 -3 M0 12 L12 0 M9 15 L15 9" stroke={C.line} strokeWidth={3}/></pattern></defs>
      <T x={64} y={79} size={25} color={C.green} weight={700}>RLHND / LEARNING LAB</T>
      <T x={1016} y={79} size={25} color={C.green} anchor="end">图解 0{n+1}</T>
      <path d="M64 104 H1016" stroke={C.line} strokeWidth={2}/>
      <T x={64} y={197} size={61} weight={700}>{spec.title}</T>
      <T x={64} y={259} size={29} color={C.muted}>{spec.subtitle}</T>
      {spec.phases.map((s,i)=><g key={s}><rect x={64+i*324} y={304} width={304} height={58} rx={29} fill={phase===i?C.ink:C.grey}/><T x={216+i*324} y={342} size={27} anchor="middle" color={phase===i?C.white:C.muted}>{i+1} / {s}</T></g>)}
      <g opacity={fade}>{n===0?<Pipeline t={t}/>:n===1?<Beta t={t}/>:<Mask t={t}/>}</g>
      <T x={64} y={1898} size={20} color={C.muted}>{spec.note}</T>
      <rect x={0} y={1908} width={1080*t/spec.cycleSeconds} height={12} fill={C.green}/>
    </svg>
  </AbsoluteFill>;
}
