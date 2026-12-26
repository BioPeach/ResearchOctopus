<p align="center"><img width="94" alt="科研八爪鱼" src="https://gcore.jsdelivr.net/gh/BioPeach/ResearchOctopus@84ec8b5ce1d0731f41c5ca9cd8b10de412ff3243/app/web/assets/icon.png"></p>
<h1 align="center">科研八爪鱼 · Research Octopus</h1>
<p align="center"><b>在一张研究图谱里，找到每个结论用过的数据、脚本、结果图和组会材料。</b></p>
<p align="center"><a href="https://github.com/BioPeach/ResearchOctopus/releases/latest">下载 Windows x64 版</a> · <a href="https://github.com/BioPeach/ResearchOctopus/releases/download/v0.2.0/WetlandDemo.zip">下载配套练习包</a> · <a href="Docs/Guide.md">使用手册</a> · <a href="app/web/demo.md">31 节点示例</a> · <a href="LICENSE">GNU AGPL v3.0</a></p>

上次组会的峰值比是 **0.84**，这次怎么变成了 **0.82**？换过数据、改过代码，还是引用了另一张图？

打开“浑浊度峰值”节点，右侧的 **资料** 列出了分析脚本、输入数据、结果表、结果图、组会汇报和输出目录。点开脚本的 **版本管理**，能看到两次提交之间改了哪一行。再回到 **计划与时间线**，查看导师的原话、做过的核对和还没解决的问题。

![科研八爪鱼桌面实测，研究图谱右侧的资料页关联了本地脚本、数据、表格、结果图、组会 PDF 和输出目录](https://gcore.jsdelivr.net/gh/BioPeach/ResearchOctopus@84ec8b5ce1d0731f41c5ca9cd8b10de412ff3243/Docs/files.png)

科研八爪鱼是面向长期研究的 Windows 本地项目管理软件。你可以从一个科学问题、一批数据或一次失败尝试出发，建立多级分支，横向对照不同方法，把几条路线汇合成一项结论。日常记录和文件管理可以离线完成，不需要接入模型。

| 你想做什么 | 从哪里开始 |
| --- | --- |
| 直接试一遍从结果图找回脚本 | [下载与练习](#quickstart) |
| 保持现有硬盘目录，把数据、脚本、PPT 挂到节点 | [关联本地文件](#local-files) |
| 查明结果为什么变了，找回上次投稿的图 | [代码差异和资产版本](#versions) |
| 对照几条路线、追踪导师意见和稿件进度 | [研究过程与结论](#compare) |
| 看一项跨越数据质控、反例和写作的完整课题 | [31 个节点的研究图谱](#project) |
| 用 Markdown、Codex、Work、DeepSeek 或 API 记录进展 | [手工与 AI 记录](#capture) |

<a id="quickstart"></a>
## 下载后，先试着找回一张图

1. 到 [Releases](https://github.com/BioPeach/ResearchOctopus/releases/latest) 下载 **Windows-x64.zip** 结尾的便携包。Windows 10/11 x64 需安装 Microsoft Edge 和 .NET Framework 4.8。把整个包解压到独立、可写的文件夹，双击 **科研八爪鱼.exe**。程序未签名，[手册](Docs/Guide.md)有校验步骤。Source code 是开发源码。
2. [下载 WetlandDemo.zip](https://github.com/BioPeach/ResearchOctopus/releases/download/v0.2.0/WetlandDemo.zip)，解压后找到包含 `图谱.md` 的 `WetlandDemo` 文件夹。**如果它的位置不是 `D:\WetlandDemo`，先在文本编辑器里将 `图谱.md` 中的 `D:\WetlandDemo` 全部替换成实际目录。** 不需要移动你自己的科研文件。
3. 点左栏 **参考提示词 → 选择文件**，载入 `图谱.md`，选择“新项目”，点 **预览并核对 → 创建项目**。这会创建 6 个节点，所有数据均为虚构。
4. 选中 **浑浊度峰值 → 资料**，打开 `peak.png` 和 `summary.csv`。再点 `paired.py` 旁的“打开”，查看脚本所在位置。无需安装 Python 就能查看已有结果。
5. 想试更复杂的课题，可在“参考提示词”点 **载入复杂示例**。内置的 31 节点示例侧重研究路线，文件路径是占位符。上面的练习包另附可实际打开的文件。

<a id="local-files"></a>
## 一个节点可以关联哪些本地材料？

在 **研究图谱 → 选中节点 → 资料 → 关联路径** 中填写用途标签，点“选择文件”“选择目录”或粘贴完整路径。一个节点可以关联多份资料，文件可以分散在不同磁盘。左栏 **版本库** 按项目列出这些关联，点节点名可以回到研究上下文。

| 材料 | 示例文件或目录 | 推荐的用途标签 |
| --- | --- | --- |
| 输入数据 | `data\pairs.csv` | 配对样本 · 36 对 · 核对后 |
| 分析脚本 | `scripts\paired.py` | 峰值比 · 中位数算法 |
| 统计结果 | `results\summary.csv` | 主文表 2 · 三项指标 |
| 结果图 | `results\peak.png` | 图 3B · 组会采用版 |
| 汇报材料 | `meeting\brief.pdf` | 组会汇报 · 第 1 页 |
| 输出目录 | `results\` | 同一轮运行的全部输出 |

自己的项目里还可以关联 R 脚本、Notebook、原始仪器数据目录、模型输出、Excel、Word 和 PowerPoint。比如给 `组会汇报.pptx` 加上“第 8 页 · 峰值图”的标签，回看时就知道翻到哪一页。页码用于提示，打开时按系统默认方式打开文件。脚本等文件会在资源管理器中定位，不会被应用直接执行。

### 关联、托管和提交版本怎么选？

| 操作 | 软件保存什么 | 什么时候用 |
| --- | --- | --- |
| **关联路径** | 文件或文件夹的地址，原件留在原处 | 原始数据体积大、脚本已有 Git 仓库、分析程序持续更新输出目录 |
| **导入托管副本** | 将选中的文件复制到应用的 `Attachments`，单个文件上限 256 MB | 把组会纪要、标注稿或关键图随项目保留。原件后续变化不会自动更新副本 |
| **版本管理 → 提交新版本** | 保存提交当时的文件内容、说明、版本号和时间 | 分析方法变更、组会定稿、投稿或返修前，保留能单独取回的版本 |

路径指向磁盘上的当前文件。原件改名或移动后，点 **编辑** 更新路径。解除关联会保留磁盘原件和已有版本历史。目录仅作链接，目录下需要留档的脚本和图表要分别提交。托管上传和本地路径归档是两种入口，大文件可以通过完整路径直接归档，请预留足够磁盘空间。

<details>
<summary><b>也可以直接用 Markdown 一次挂上多份资料</b></summary>

把下面的路径换成本机实际位置。每行 `文件` 都挂到前一个标题对应的节点。建立链接不会复制、执行文件或创建文件快照。

```markdown
# [peak] 浑浊度峰值
> 文件：输入数据｜D:\WetlandDemo\data\pairs.csv
> 文件：分析脚本｜D:\WetlandDemo\scripts\paired.py
> 文件：结果表｜D:\WetlandDemo\results\summary.csv
> 文件：图 3B｜D:\WetlandDemo\results\peak.png
> 文件：组会汇报 · 第 1 页｜D:\WetlandDemo\meeting\brief.pdf
> 文件：输出目录｜D:\WetlandDemo\results
```

</details>

<a id="versions"></a>
## 从 0.84 到 0.82，哪一步变了？

### 比较两版脚本

用练习包里的两份脚本建立一段真实的版本历史。演示项目初次导入时还没有任何文件提交。

1. 在“浑浊度峰值 → 资料”点 `paired.py` 旁的 **版本管理**。点 **选择另一个文件**，选 `scripts\paired_mean.py`，保留 `main` 分支，填写“组会初版 · 峰值比均值”并提交为 `r1`。
2. 第二次提交把 **本次来源** 留空，使用关联的 `paired.py`。分支填 `median`，以 `r1` 为起点，填“改用配对比中位数”，提交为 `r2`。
3. 选择 `r1` 和 `r2`，点 **查看逐行差异**。输入仍是同一张 36 对事件表，计算峰值比的函数从 `mean` 改为 `median`。两次复算分别得到 **0.84** 和 **0.82**，峰时差与总输出比未变。

![脚本逐行比较，main 分支的均值算法与 median 分支的中位数算法](https://gcore.jsdelivr.net/gh/BioPeach/ResearchOctopus@84ec8b5ce1d0731f41c5ca9cd8b10de412ff3243/Docs/diff.png)

<details>
<summary><b>可选复算，查看输入表、两版代码和结果图</b></summary>

在练习包目录里用 Python 3.9 或更新版本运行以下命令。脚本只用标准库，读取同一份 CSV，打印结果，不改写源文件。

```powershell
python scripts/paired_mean.py
python scripts/paired.py
```

| 统计方式 | 事件对数 | 峰值比 | 峰时差中位数 | 总输出比中位数 |
| --- | ---: | ---: | ---: | ---: |
| 峰值比取均值 | 36 | 0.84 | +24 分钟 | 1.00 |
| 峰值比取中位数 | 36 | 0.82 | +24 分钟 | 1.00 |

[输入表](Examples/WetlandDemo/data/pairs.csv) · [均值脚本](Examples/WetlandDemo/scripts/paired_mean.py) · [中位数脚本](Examples/WetlandDemo/scripts/paired.py) · [结果表](Examples/WetlandDemo/results/summary.csv) · [组会 PDF](Examples/WetlandDemo/meeting/brief.pdf)

![练习包中的组会图，36 对虚构事件按峰值比排序](https://gcore.jsdelivr.net/gh/BioPeach/ResearchOctopus@84ec8b5ce1d0731f41c5ca9cd8b10de412ff3243/Examples/WetlandDemo/results/peak.png)

图和 PDF 是随包提供的静态导出，脚本只复算表格中的数值。

</details>

### 留住组会和投稿时的图表

在 `peak.png` 旁点“版本管理”，写下 **组会用图 · 对应脚本 r2、36 对事件** 并提交。图表、PDF、PPT、模型文件等用二进制快照保存，相同内容复用本地存储。可用 **锁定并冻结归档** 暂停后续提交，源文件仍能在外部软件中编辑。解冻后可以继续提交。

![结果图的二进制历史，显示提交说明、大小、摘要与取回副本](https://gcore.jsdelivr.net/gh/BioPeach/ResearchOctopus@84ec8b5ce1d0731f41c5ca9cd8b10de412ff3243/Docs/frozen.png)

**取回副本** 会把历史文件写入单独的 `Exports` 子目录。**恢复为新版本** 会将当时的内容另记一次提交。这两种操作都保留当前磁盘原件。顶部 **历史** 管理项目记录和图谱，文件内容要在 **版本库** 中分别提交。软件不自动推断某张图由哪段代码生成，建议在提交说明里写明对应的脚本版本和输入批次。

<a id="compare"></a>
## 横向比较，再把结论接回研究图谱

在画布上按住 Ctrl 多选 **浑浊度峰值、峰值滞后时间、事件总输出**，点“比较”。也可以点“横向比较”后勾选节点。界面会把三个节点的目标、数据、预期、结果、结论、批注和步骤并排展示。

![横向比较三个指标并保存为汇合节点](https://gcore.jsdelivr.net/gh/BioPeach/ResearchOctopus@84ec8b5ce1d0731f41c5ca9cd8b10de412ff3243/Docs/comparison.png)

本例的峰值比中位数为 0.82，峰时差中位数为 +24 分钟，总输出比中位数却是 1.00。可以写下“配对样本的峰值偏低、峰时推迟，现有结果不足以支持总量减少”，点 **保存为汇合节点**。新结论会连回三个来源节点，之后可以逐条追溯。

### 半年后重新打开课题

- **找回没做完的路线。** 在“旧分支”查看已暂停、有停因或长期未跟进的节点。打开“均值对极端值敏感吗？”就能看到停因和重启条件。拿到原始记录后，点“重新启动”继续。
- **区分计划和实际执行。** 每个节点有独立时间线，记录创建、建立计划、开始执行、实际完成、方法和结果。补记过去的工作时可以填写实际发生时间。导师批注可以标记已解决，也可以直接衍生为新分支。
- **保留不同视角。** 拖动节点调整布局，按研究路线设置颜色、宽度和工作量。用“画布”另存组会、方法比较、论文写作等布局，切换布局不会回退研究内容。
- **把审稿意见送回分析节点。** 在“论文管理”记录期刊、稿件版本、投稿日期、返修意见和本地文件，选择对应节点。例如审稿人要求说明均值与中位数的差异，就关联到“浑浊度峰值”，从稿件记录回到两版脚本。

![节点计划、导师意见和完成时间线](https://gcore.jsdelivr.net/gh/BioPeach/ResearchOctopus@84ec8b5ce1d0731f41c5ca9cd8b10de412ff3243/Docs/research.png)

<a id="project"></a>
## 跟着一个研究问题走完整条路线

**暴雨后，湿地能缓冲下游的浑浊峰吗？** 以下为完全虚构的演练，数字、导师反馈和路径仅用于展示。完整示例有 **31 个节点、53 条关系、11 个步骤**，包含 2 个已完成步骤。示例文件路径仅占位。

```mermaid
flowchart LR
 Q["暴雨后湿地能缓冲浑浊峰吗？"] --> A["96 个站点事件"]
 A --> X["直接截断饱和值 · 已否定"]
 A --> B["84 个可用事件"]
 B --> C["36 对可比事件"]
 B --> U["12 个未匹配事件"]
 C --> P["峰值比 0.82"]
 C --> T["峰时推迟 24 分钟"]
 C --> M["总输出未同步下降"]
 P --> R["按流域重采样 · 区间跨 1"]
 U --> V["极端暴雨只有 4 对"]
 V --> O["扩展旧站点 · 暂停待标定"]
 P --> S["替换湿地定义 · 比值接近 1"]
 P --> E["削峰与减量分开解释"]
 T --> E
 M --> E
 R --> L["限制外推范围"]
 S --> L
 V --> L
 E --> W["主图、补充材料与下一轮采样"]
 L --> W
```

| 在图中找到 | 打开后要核对的内容 | 对下一步的影响 |
| --- | --- | --- |
| A21 饱和值直接截断 | 高峰会被系统性低估 | 保留否定原因，等人工样本到位再考虑重启 |
| B2 成对匹配 | 96 个事件剔除 8 个维护期和 4 个饱和事件，另有 12 个缺少对照 | 只把剩下的 72 个事件组成 36 对，保留未匹配样本的去向 |
| C1 浑浊度峰值 | 已完成配对编号核对和比值计算，导师要求补区间 | 打开“计划与时间线”，查看创建、执行和实际完成记录 |
| C11 按流域重采样 | 同一流域反复出现，区间跨过 1 | 点估计偏低，仍有很大不确定性 |
| D11 加入旧站点 | 旧仪器标定表缺失 | 从“旧分支”回到暂停节点，检查重启条件 |
| E1 区分削峰与减量 | 同时追溯峰值、峰时和总量三条线 | 不能用峰值较低推断总输出减少 |
| E2 推广范围 | 极端暴雨样本少，换覆盖定义后方向变弱 | 给结论加上适用范围，安排新的对照采样 |

字母编号是 [Markdown 样例](app/web/demo.md) 中的引用标识，画布按导入顺序显示数字。用顶部“查找”按节点名定位。进入“主要结论”浏览阶段结果，点“回到节点”核对材料和方法。

![从主要结论追溯回原始节点](https://gcore.jsdelivr.net/gh/BioPeach/ResearchOctopus@84ec8b5ce1d0731f41c5ca9cd8b10de412ff3243/Docs/evidence.png)

<a id="capture"></a>
## 三种记录方式

![参考提示词与导入](https://gcore.jsdelivr.net/gh/BioPeach/ResearchOctopus@84ec8b5ce1d0731f41c5ca9cd8b10de412ff3243/Docs/guide.png)

**手工记录**　从科学问题或数据出发。点“新分支”继续研究，“连线”表示共享依赖、比较与汇合。在右侧填写目标、预期、来源、真实结果和结论，添加自定义字段、代码目录、结果图、PPT 或文献。为每一步建立计划，执行时点“开始”，结束时点“标记完成”填写实际时间和结果。批注可以来自导师或自己。节点颜色、宽度、工作量和位置可以手动改，常用视角可以另存为布局。

**直接导入 Markdown**　以下文字可以原样粘贴。先预览再提交，追加时会在当前节点下创建新分支。同名节点会提示，已有记录不自动覆盖。编号在单次导入内有效。

```markdown
# [Q] 峰值降低是否意味着总输出减少？
## [P] 峰值
> 来源：配对事件表
> 方法：按同一事件窗口核对两组峰值
> 完成：核对事件编号｜2026-05-04｜2026-05-06｜2026-05-05｜配对编号一致
> 结果：峰值中位比 0.82
## [M] 总输出
> 关联：比较｜P
> 批注：导师｜请先统一流量单位
> 计划：检查高流量时段的标定曲线
## [W] 组会
> 关联：汇合｜P
> 关联：汇合｜M
> 目标：把峰值、峰时和总量放在同一张图里
```

**自然语言**　选 Codex、ChatGPT Work 或 DeepSeek Harness，复制应用里生成的提示词，再补上你的进展。已配置本机 MCP 的工具可按项目授权读写，其他会话可以返回 Markdown。也可以在“Markdown / API”里连接自己的模型，点“API 整理为 Markdown”，检查输出后再导入。

> 只整理从“成对匹配”到“按流域重采样”的本次进展。沿用已有的 36 对事件，不要再建一份数据。把“区间跨过 1”记为结果，把“先检查极端降雨样本数”记为导师批注。旧站点没有标定表，保留暂停状态。给极端降雨分支加一项核对计划，不要标完成。先列出准备写到哪些节点，等我确认。

## 从工作台到论文与成果

| 入口 | 用途 |
| --- | --- |
| 工作台、科研日志、日历甘特 | 检查计划和截止日期，按时间追溯实验、分析、组会和反馈 |
| 论文管理、科研成果 | 跟踪写作、投稿与返修，关联稿件、专利、基金及其他成果 |
| 文献关联 | 按文献编号定位到文献大王，从条目返回对应项目和节点 |
| 版本库 | 文本分支、逐行差异和历史取回，二进制快照、去重与归档冻结 |
| AI 助手 | 整理进展和周报、拆解记录，逐项确认目标节点后写入 |
| JEV 评审 | 用独立模型配置评估软件设计方案，也能手工记录取舍和最终决定 |
| 设置 | 主题、项目授权、备份、阅读器联动、WebDAV 和 GitHub 更新 |

## 数据在自己手中

项目数据库、备份、托管文件和版本对象都在应用目录。WebDAV 同步项目记录和路径，不会自动传送文件实体。在新电脑上还需要迁移外部资料并核对路径。完整备份包含已托管的附件和已提交的版本对象，外部原件请另行备份。

**不要把使用中的整个目录提交到 Git 或公开分享**。项目 JSON 可能含有绝对路径、未发表结果和批注。云端模型、WebDAV、GitHub 检查和阅读器配对均由使用者决定是否启用。请先阅读[接入与备份手册](Docs/Guide.md)，了解授权范围、冲突处理、更新回退和测试边界。

## 从源码构建

Windows x64，Python 3.12，PyInstaller 6.22.3，系统自带的 .NET Framework C# 编译器及 Microsoft Edge。前端使用原生 JavaScript 和 SVG。运行界面测试另需 Node.js 和 Playwright。

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install pyinstaller==6.22.3
.\build.ps1
.\.venv\Scripts\python.exe -X utf8 Tests\offline.py
.\.venv\Scripts\python.exe -X utf8 Tests\integration.py
npm install --no-save --package-lock=false playwright
node Tests\ui.cjs
```

测试使用 Build/test 下的隔离库、虚构数据和回环模拟服务。请在独立开发副本中构建，开发目录关闭自动安装。

## 开源许可

本项目自有代码采用 [GNU Affero General Public License v3.0](LICENSE)（AGPL-3.0-only）。第三方组件保留各自的许可证，详见 [NOTICE.txt](NOTICE.txt)。
