# 三张动态机制图

按“得到标签 → 处理可靠性 → 形成监督”的顺序理解 RLHND。打开项目首页的“动态图解”，可以选择图、播放、暂停和拖动时间轴；动画使用教学构造值，不运行模型。

| 图 | 回答的问题 | 对应实验 |
|---|---|---|
| ego-to-sample | 一段视频怎样被切成当前输入与未来目标？ | 交互笔记 06 |
| beta-cache | 第一段看不清时，为什么先等、再回解？ | 交互笔记 02 |
| unknown-is-not-zero | 未测到的标签为什么必须屏蔽？ | 交互笔记 04 |

成品在 `renders/`：PNG 用于静态讲义，GIF 用于快速预览，MP4 用于清晰播放。每个图的 spec、渲染检查记录一起保留。事实来源、示意数值及论文未披露部分见 [sources.md](sources.md)。

[本次检查记录](validation.md)包含环境、媒体元数据、逐帧检查及页面验证范围。

## 修改与复现

可编辑画面：`animated/src/Poster.tsx`；内容：`specs/*.json`；依赖版本：`animated/package-lock.json`。三个题材共用画面组件，但有各自的专用机制图。

在 `animated` 中准备锁定依赖后执行 `npm run check`。使用已安装的 animated-explainer skill 的 `scripts/render.mjs`，参数为 `--project diagrams/animated --spec diagrams/specs/<name>.json --out diagrams/renders --formats png,gif,mp4 --browser <现有 Chrome 路径>`。脚本拒绝覆盖已有成品，修改后请使用新的输出目录并核对关键帧，再更新成品。

本次静态成品专门选取第 260 帧（13 秒），完整保留动画最终状态。skill 的默认 PNG 在周期的 52% 处，可能仍处于变化过程；复现静态封面时请用本地 Remotion CLI `still Explainer <新输出.png> --frame=260 --props=<包含 spec 字段的 JSON 文件> --browser-executable=<Chrome 路径>`。

环境补齐遵循 skill 的单独授权规则；`node_modules`、浏览器和字体不随仓库/ZIP 分发。
