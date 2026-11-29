'use strict';
const diagramCopy = {
  'ego-to-sample': {
    title:'从一段示范，切出「现在 → 未来」',
    question:'模型估计出人手关键点后，它们已经能直接作为机器人控制命令了吗？',
    explanation:'先用已训练好的 RLHND 从视频估计标签，再按 DPP 实验流程做深度对齐、轨迹清洗、20 fps 重采样。时间窗把当前点云、任务和手状态配对到未来 16 步关键点位移；无效位置用掩码排除。',
    boundary:'这张图解释 DPP 下游样本，不是 RLHND 自身的训练样本。原文未明确位移的完整差分基准；图不替它补出一个官方公式。接触另有监督，连续压力没有被画成力控制命令。',
    cues:[[1,'原始视频'],[4.5,'估计标签'],[7.8,'对齐清洗'],[13,'输入与目标']],
    cell:6, source:'https://arxiv.org/html/2610.09455v1#A1.SS5'
  },
  'beta-cache': {
    title:'先等待，再回解，最后共享手形',
    question:'第三个窗口才看清这只手，前两个窗口应该丢弃、保留旧手形，还是重新解码？',
    explanation:'前两个窗口暂存；第三个窗口首次满足可见率严格大于阈值，于是缓存其十维手形。用这份缓存重新解码早期窗口和被选中的窗口，再处理后续窗口。画面中的姿态仍然各不相同。',
    boundary:'四个窗口、可见率、β₁ 和 Tᵥ=0.60 都是教学构造。图只展示十维 β 的一个分量，不把它当作手长。无合格窗口和已有外部标定两条分支在图中单列。',
    cues:[[1,'暂存等待'],[6,'选中缓存'],[8.3,'回头处理'],[13,'一致手形']],
    cell:2, source:'https://arxiv.org/html/2610.09455v1#A1.SS1'
  },
  'unknown-is-not-zero': {
    title:'未知预测变了，有效误差为什么不变？',
    question:'只增加未感测位置的压力预测，正确屏蔽后的误差应该变大吗？',
    explanation:'三个有标签位置的误差固定为 0.5、0.5、1，平均为 0.67。三个未知预测从 1 增至 5 时，masked MAE 始终不变；错误补零会使 MAE 从 0.83 增至 2.83，凭空添加把未知预测推向零的监督。',
    boundary:'缩略的六点不代表真实覆盖比例。OpenTouch 实际覆盖 205/778 个顶点。MAE 是解释掩码的教学指标，不能当作 RLHND 的完整触觉训练损失；已测零值仍然参与误差。',
    cues:[[1,'区分零与未知'],[6,'改变未知预测'],[13,'比较两种误差']],
    cell:4, source:'https://arxiv.org/html/2610.09455v1#A1.SS2'
  }
};
function changeDiagram() {
  const id=$('diagram-select').value, content=diagramCopy[id], media=MEDIA.diagrams[id], video=$('diagram-video');
  video.pause(); video.src=media.video; video.poster=media.poster;
  $('diagram-title').textContent=content.title;
  $('diagram-question').textContent=content.question;
  $('diagram-explanation').textContent=content.explanation;
  $('diagram-boundary').textContent=content.boundary;
  $('diagram-source').href=content.source;
  for(const [ext,key] of [['png','poster'],['mp4','video']]) {
    $('diagram-'+ext).onclick=()=>{
      const bytes=Uint8Array.from(atob(media[key].split(',')[1]),c=>c.charCodeAt(0));
      const url=URL.createObjectURL(new Blob([bytes],{type:ext==='png'?'image/png':'video/mp4'}));
      const a=document.createElement('a'); a.href=url; a.download=id+'.'+ext; a.click();
      setTimeout(()=>URL.revokeObjectURL(url),10000);
    };
  }
  $('diagram-cues').replaceChildren(...content.cues.map(([time,label])=>{
    const button=document.createElement('button'); button.textContent=time+'s · '+label;
    button.onclick=()=>{video.pause(); video.currentTime=time;}; return button;
  }));
  $('diagram-experiment').onclick=()=>{setView('lab'); $('cell-'+content.cell).scrollIntoView({behavior:'smooth'});};
}
$('diagram-select').onchange=changeDiagram;
changeDiagram();
