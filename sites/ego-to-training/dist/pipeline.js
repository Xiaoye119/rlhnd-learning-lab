'use strict';

const paper = 'https://arxiv.org/html/2610.09455v1#A1.SS5';
const stages = [
  {
    title: '从同一条双目采集记录读出输入',
    detail: '实验用 ZED Mini 双目设备采集人体示范。右目画面单独交给 RLHND，两个视角一起提供双目深度。',
    input: ['episode_0142/raw/', 'left.mp4   · 1280×720 / 30 fps\nright.mp4  · 1280×720 / 30 fps\ncalibration.json\ntask.json'],
    output: ['送往标注的字段', 'frame_id = 60\nright_rgb = right.mp4[60]\nstereo_pair = [left.mp4[60], right.mp4[60]]\ntask = "抓起盒子"'],
    fields: [
      ['左右目同帧 + 标定', '两路画面和相机内外参供双目深度计算。'],
      ['右目画面 + 右目内参', '送入 RLHND，输出右目相机坐标下的手部关键点。'],
      ['任务文字', '随示范向下传递，进入训练时的观察条件。']
    ]
  },
  {
    title: '同一帧生成手部标签和场景点云',
    detail: '两路在帧号处汇合。手部跟踪给出点位和有效性，物体分割与双目深度给出物体表面的三维点。',
    input: ['标注输入', 'frame_id = 60\nright_rgb + right_intrinsics\nstereo_pair + calibration\ntask object = "盒子"'],
    output: ['labels/frame_0060.json', 'right_wrist_m = [0.10, 0.03, 0.60]\nright_tracked = true\nhand_keypoints_m: [2, 21, 3]\ncontact_prob: 每手 778 个顶点\nobject_points: 每物体 512 个点'],
    fields: [
      ['右目 → RLHND', '每手 21 个 MANO 顺序的三维点，以及逐帧是否跟踪到手的标记。'],
      ['双目深度 × 物体掩码', 'Fast-FoundationStereo 计算深度，SAM 3 选出物体区域，再反投影成点云。'],
      ['顶点接触 → 关键点接触', 'DPP 用固定权重将每手 778 个接触概率汇成 21 个关键点标签。']
    ]
  },
  {
    title: '校正深度尺度，清理左右手轨迹',
    detail: '两种跟踪器的关键点走同一条对齐和清洗流程，随后将示范从 30 fps 重采样到 20 fps。',
    input: ['labels/frame_0060.json + stereo', 'right_wrist_m = [0.10, 0.03, 0.60]\n对应双目深度 = 0.70 m\n目标深度 = 0.70 + 0.02 m\n示例中邻帧的尺度相同'],
    output: ['tracks20/episode_0142.json', 't=40（20 fps）\n距片段起点 2.00 秒\n尺度 = 1.20\nright_wrist_m = [0.120, 0.036, 0.720]\nright_tracked = true'],
    fields: [
      ['双目对齐', '逐帧将腕部对到双目深度参考。附录给出 +2 cm 偏移、5 帧中值处理，尺度裁剪到 0.5–2。'],
      ['轨迹质检', '作者清理重复的手部槽位、尖峰和轨迹断裂。具体判定阈值以及如何修复仍待核实。'],
      ['每手有效性', '保留手部跟踪有效性，让后续加载器知道哪些点能参与动作监督。']
    ]
  },
  {
    title: '在 t=40 把现在和未来配成一条样本',
    detail: '当前帧提供观察，后续第 41–56 帧提供动作目标。示例固定相机，取各未来位置相对当前帧的位移。',
    input: ['tracks20/episode_0142.json', 't=40: 当前手部状态和场景\nt=41…56: 后续手点和有效性\n同一任务、同一条示范'],
    output: ['samples/episode_0142_t040.json', 'observation: 点云 / 任务 / 手点 / 相机\naction: [16, 42, 3]\nvalid_hand: [16, 2]\ncontact: 独立标签通道'],
    fields: [
      ['t=40 → observation', '保留当前帧的任务条件、最多 4 个物体的点云、双手坐标和相机位姿。'],
      ['t=41…56 → action', '得到 0.8 秒的未来动作块。原文未写明位移差分基准，示例的公式单独标记。'],
      ['跟踪有效性 → valid_hand', '动作块固定时长，逐步逐手决定是否贡献损失。下方滑块可改变这一字段。']
    ]
  },
  {
    title: '加载器把样本交给 DPP 训练',
    detail: '观察作为策略条件。动作目标按预训练语料的每步、每通道统计归一化，再裁剪至 ±5。',
    input: ['一条观察与动作记录', '当前观察 + 未来动作\n逐步逐手有效性\n关键点接触标签'],
    output: ['策略训练时的概念张量', 'obs_tokens: 每个样本 [18, 512]\naction_target: 16 步归一化位移\naction_mask: 屏蔽跟踪无效的手\ncontact_head: 42 个 logits'],
    fields: [
      ['动作目标 + 掩码', 'Rectified flow 学习从噪声到动作的速度场，无效手对应的动作项不贡献损失。'],
      ['接触标签 → BCE', '接触使用独立损失，输入特征 detach 后接触项不向策略主干回传梯度。'],
      ['多条示范 → 训练集', '论文表 4 的设置使用 200 条人体示范和 200 条遥操作机器人示范。']
    ]
  }
];

const byId = (id) => document.getElementById(id);
const stageButtons = [...document.querySelectorAll('[data-stage]')];

function showStage(index) {
  const stage = stages[index];
  stageButtons.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  byId('stage-title').textContent = stage.title;
  byId('stage-detail').textContent = stage.detail;
  byId('input-name').textContent = stage.input[0];
  byId('input-data').textContent = stage.input[1];
  byId('output-name').textContent = stage.output[0];
  byId('output-data').textContent = stage.output[1];
  byId('stage-source').href = paper;
  byId('field-list').replaceChildren(...stage.fields.map(([label, description]) => {
    const row = document.createElement('li');
    const name = document.createElement('strong');
    const value = document.createElement('span');
    name.textContent = label;
    value.textContent = description;
    row.append(name, value);
    return row;
  }));
}

function makeSample(firstMissingStep) {
  const horizon = 16;
  const valid = Array.from({length:horizon}, (_, index) => [true, index + 1 < firstMissingStep]);
  const anchorHands = [
    Array.from({length:21}, (_, i) => [-0.12 + i * 0.001, 0.04, 0.7]),
    Array.from({length:21}, (_, i) => [0.12 + i * 0.001, 0.036, 0.72])
  ];
  const offsets = [[0.001, 0, -0.002], [0.002, 0, -0.003]];
  const round = (value) => Number(value.toFixed(6));
  const action = valid.map((mask, step) => anchorHands.flatMap((points, hand) =>
    points.map((point) => point.map((axis, dim) => {
      const future = axis + (step + 1) * offsets[hand][dim];
      return mask[hand] ? round(future - axis) : 0;
    }))
  ));
  return {
    episode_id: 'episode_0142',
    example_kind: 'synthetic_fixed_camera_teaching_sample',
    anchor_frame: 40,
    fps: 20,
    future_steps: horizon,
    future_frame_indices: Array.from({length:horizon}, (_, i) => 41 + i),
    observation: {
      instruction: '抓起盒子',
      hand_keypoints_m: anchorHands.flat(),
      object_points_m: {box:[[0.18, 0.03, 0.68], [0.18, 0.08, 0.68], [0.23, 0.03, 0.68]]},
      world_to_camera_4x4: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
    },
    action_displacement_m: action,
    valid_hand: valid,
    conventions: {
      difference: 'p(t+k) - p(t) in the fixed example camera frame',
      hand_order: ['left', 'right'],
      invalid_action_placeholder: 0,
      coverage: 'motion packing only, synthetic points and no fitted normalization constants'
    }
  };
}

function updateSample() {
  const missing = Number(byId('occlusion').value);
  const sample = makeSample(missing);
  byId('occlusion-value').textContent = missing === 17 ? '全程有效' : `第 ${missing} 步`;
  const validPoints = sample.valid_hand.flat().filter(Boolean).length * 21;
  const validRight = missing - 1;
  byId('right-count').textContent = `${validRight} / 16`;
  byId('point-count').textContent = `${validPoints} / 672`;
  const timeline = byId('timeline');
  timeline.setAttribute('aria-label', `未来 16 步中左手全部有效，右手 ${validRight} 步有效`);
  const cells = [];
  for (const [label, values] of [
    ['步', sample.valid_hand.map((_, i) => i + 1)],
    ['左手', sample.valid_hand.map((mask) => mask[0])],
    ['右手', sample.valid_hand.map((mask) => mask[1])]
  ]) {
    const name = document.createElement('span');
    name.className = 'row-name';
    name.textContent = label;
    cells.push(name);
    for (const value of values) {
      const cell = document.createElement('span');
      cell.textContent = typeof value === 'number' ? value : value ? '✓' : '×';
      if (typeof value === 'boolean') cell.className = value ? 'tick' : 'tick bad';
      cells.push(cell);
    }
  }
  timeline.replaceChildren(...cells);
  const checkStep = Math.min(missing, sample.future_steps);
  const example = {
    episode_id: sample.episode_id,
    anchor_frame: sample.anchor_frame,
    future_frames: '41…56',
    action_shape: [16, 42, 3],
    example_step: checkStep,
    right_wrist_delta_m: sample.action_displacement_m[checkStep - 1][21],
    valid_hand: sample.valid_hand[checkStep - 1],
    valid_point_targets: validPoints
  };
  const previewRows = Object.entries(example).map(([key, value]) =>
    `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`
  );
  byId('sample-json').textContent = `{\n${previewRows.join(',\n')}\n}`;
  byId('download').onclick = () => {
    const file = new Blob([JSON.stringify(sample, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'episode_0142_t040.example.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
}

stageButtons.forEach((button, index) => button.addEventListener('click', () => showStage(index)));
const videoButtons = [...document.querySelectorAll('[data-video]')];
videoButtons.forEach((button) => button.addEventListener('click', () => {
  if (button.getAttribute('aria-pressed') === 'true') return;
  const video = byId('author-video');
  const original = button.dataset.video === 'original';
  video.poster = original ? 'egodex1_original_poster.jpg' : 'egodex1_rlhnd_poster.jpg';
  video.src = `egodex1_${button.dataset.video}.mp4`;
  video.setAttribute('aria-label', original ? 'RLHND 作者发布的 EgoDex 原始画面' : 'RLHND 作者发布的 EgoDex 关键点叠加');
  videoButtons.forEach((option) => option.setAttribute('aria-pressed', option === button));
}));
byId('occlusion').addEventListener('input', updateSample);
showStage(0);
updateSample();
