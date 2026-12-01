"use strict";

const categories = ["物理与仿真","科研工程","应用与工具","模板与教学"];

const projects = [
  {
    "id": "lens",
    "title": "宇宙引力透镜观测站",
    "category": "物理与仿真",
    "status": "已有桌面成品",
    "summary": "把光路、成像测量与真实案例验证串成一套桌面物理实验。",
    "tags": [
      "Swift",
      "PyQt6",
      "NFW",
      "J0946"
    ],
    "materials": [
      "macOS 科研版及原生源码",
      "Windows PyQt6 工程与发行包",
      "模型验证、设计报告与项目交接文档"
    ],
    "reuse": "用同一组参数观察三维光路和二维像面，再对照真实案例复核像面上的测量尺度。"
  },
  {
    "id": "siln",
    "title": "Si–LN 时空光子计算",
    "category": "科研工程",
    "status": "已有数值研究框架",
    "summary": "用最小模型和等效性审计，检验硅的空间连接与铌酸锂的时域控制能带来什么。",
    "tags": [
      "光子计算",
      "最小模型",
      "Python"
    ],
    "materials": [
      "总览、研究状态 JSON 与判伪标准",
      "候选架构矩阵和等效性审计",
      "S1 极点 Jacobian 脚本、测试与结果"
    ],
    "reuse": "更换候选架构时，沿用已有的对照模型、数值测试和判据，检查新架构的结果。"
  },
  {
    "id": "papers",
    "title": "Aurora Papers 论文阅读器",
    "category": "应用与工具",
    "status": "已有原生原型",
    "summary": "原生 macOS 论文阅读器，支持 PDF 选区翻译、批注和本地术语库。",
    "tags": [
      "Swift",
      "PDF",
      "离线翻译"
    ],
    "materials": [
      "Swift Package 工程与测试目录",
      "PDF 阅读、系统翻译和选区笔记",
      "本地资料库结构与打包脚本"
    ],
    "reuse": "PDF 选区、系统翻译和个人笔记形成一套阅读流程，也可将术语库沿用到新的论文专题。"
  },
  {
    "id": "pku-report",
    "title": "北大物理实验报告模板",
    "category": "模板与教学",
    "status": "可直接套用",
    "summary": "Word 和 LaTeX 两套起始文件，保留固定版式、图表公式规则和数据处理提示。",
    "tags": [
      "Word",
      "XeLaTeX",
      "误差分析"
    ],
    "materials": [
      "Word 实验报告模板",
      "LaTeX 主文件与版式样式包",
      "使用说明、版式预览和编译核查"
    ],
    "reuse": "复制模板，换入新实验的图和数据，再依次核对单位、不确定度和有效数字。"
  },
  {
    "id": "convection",
    "title": "非线性热对流斑图",
    "category": "物理与仿真",
    "status": "已有复现工程",
    "summary": "将斑图图像处理、空间尺度提取和报告排版放进同一份实验工程。",
    "tags": [
      "Python",
      "图像分析",
      "LaTeX"
    ],
    "materials": [
      "图像与数值分析脚本",
      "斑图、空间尺度与残差图件",
      "报告正文和编译复现说明"
    ],
    "reuse": "先复现已有斑图的空间尺度，再用相同的图像分析流程比较下一批实验图像。"
  },
  {
    "id": "diamond-gan",
    "title": "金刚石–GaN 异质集成",
    "category": "科研工程",
    "status": "已有实验路线",
    "summary": "把图形化、播种和生长的文献调研整理成首阶段工艺对照及版图方案。",
    "tags": [
      "材料",
      "PSS",
      "工艺路线"
    ],
    "materials": [
      "第一阶段研究路线",
      "实验优先的工艺流程",
      "首版统一光刻板方案与版图讨论稿"
    ],
    "reuse": "将新的材料和工艺条件填入已有路线对照，再用首版光刻板方案讨论版图调整。"
  },
  {
    "id": "qingli",
    "title": "青历",
    "category": "应用与工具",
    "status": "已有打包版本",
    "summary": "原生 macOS 日历应用，包含 Excel 导入、事件存储和提醒。",
    "tags": [
      "SwiftUI",
      "Excel",
      "macOS"
    ],
    "materials": [
      "Swift Package 源码",
      "ExcelImporter、EventStore 和通知模块",
      "Apple Silicon 的 DMG / ZIP 与打包脚本"
    ],
    "reuse": "可以沿用事件模型，把另一种课表导入格式接入现有的日历和提醒。"
  },
  {
    "id": "attention",
    "title": "ADHD 执行支持小程序",
    "category": "应用与工具",
    "status": "已有集成原型",
    "summary": "把目标拆解、行动轨迹和奖励接入微信小程序与后端服务。",
    "tags": [
      "微信小程序",
      "Node.js",
      "Java"
    ],
    "materials": [
      "小程序、Agent 与后端工程",
      "系统设计、交互合同和集成说明",
      "演示范围与测试入口"
    ],
    "reuse": "先挑选一条从目标拆解到行动反馈的场景，再沿用已有模块接口联调。"
  },
  {
    "id": "home-menu",
    "title": "家庭点菜网站",
    "category": "应用与工具",
    "status": "已有网站工程",
    "summary": "把家庭点菜做成轻松的卡通网站，保留界面、接口和数据库工程。",
    "tags": [
      "React",
      "Vinext",
      "Drizzle"
    ],
    "materials": [
      "点菜页面与后端接口",
      "数据库结构和迁移",
      "开发与构建配置"
    ],
    "reuse": "换入另一份家庭菜单时，保留点单界面与接口，再调整菜品和展示样式。"
  },
  {
    "id": "tfln",
    "title": "纯薄膜铌酸锂光学神经网络",
    "category": "科研工程",
    "status": "已有判伪档案",
    "summary": "留下单耦合、双耦合与级联二阶非线性路线的预注册、判据和阶段性结果。",
    "tags": [
      "TFLN",
      "任务重构",
      "判伪"
    ],
    "materials": [
      "一手文献地图与方向定义",
      "S1A 任务切空间与 Gate 0 预注册",
      "R1 / R2 未通过判据的报告与后续路线"
    ],
    "reuse": "用已有的判据检验新构型，并把结果与单耦合和双耦合路线的检验记录对照。"
  },
  {
    "id": "quantum",
    "title": "量子力学一学期讲义",
    "category": "模板与教学",
    "status": "已有可编辑讲义",
    "summary": "把一学期的量子力学内容整理成可继续修订的完整 LaTeX 讲义。",
    "tags": [
      "量子力学",
      "LaTeX",
      "讲义"
    ],
    "materials": [
      "可编辑的 LaTeX 讲义",
      "配套讲义 PDF"
    ],
    "reuse": "可按原有章节结构修订讲义，也可抽取其中一个专题用于课堂讲解或复习。"
  },
  {
    "id": "lithography",
    "title": "光刻机发展调研",
    "category": "模板与教学",
    "status": "已有成套汇报材料",
    "summary": "以光刻技术路线为主线，保留课件、逐页来源和多轮内容与视觉复核。",
    "tags": [
      "半导体",
      "PPT",
      "文献索引"
    ],
    "materials": [
      "光刻技术发展汇报课件",
      "逐页来源索引与汇报提纲",
      "设计修改与事实复核记录"
    ],
    "reuse": "更新技术路线时，从逐页来源索引核对材料，再相应调整课件与讲述顺序。"
  },
  {
    "id": "latex-preview",
    "title": "LaTeX 实时预览插件",
    "category": "应用与工具",
    "status": "可复用工作流",
    "summary": "在 Codex 中编译 XeLaTeX 工程，持续更新 PDF 预览。",
    "tags": [
      "XeLaTeX",
      "MCP",
      "PDF"
    ],
    "materials": [
      "插件说明与技能入口",
      "编译与监听 MCP 脚本"
    ],
    "reuse": "把编译和文件监听流程用于下一份 XeLaTeX 工程，随修改检查 PDF 版面。"
  },
  {
    "id": "slides",
    "title": "Slide Maker 演示文稿工作流",
    "category": "模板与教学",
    "status": "可复用工作流",
    "summary": "把素材盘点、汇报叙事、版式渲染和独立复核固化成一套 Codex 技能。",
    "tags": [
      "PPTX",
      "Codex 技能",
      "视觉复核"
    ],
    "materials": [
      "演示文稿工作流和版式参考",
      "工具脚本、素材和测试"
    ],
    "reuse": "面向新的听众，可以沿用素材盘点、讲述顺序设计、渲染和复核流程。"
  },
  {
    "id": "functions",
    "title": "清北强基数学 · 函数与方程",
    "category": "模板与教学",
    "status": "已有师生双版本",
    "summary": "把函数方程专题编成 4.5 小时课程，保留教师版、学生版和配套作业。",
    "tags": [
      "数学",
      "强基",
      "LaTeX"
    ],
    "materials": [
      "教师版与学生版 PDF",
      "师生两套 LaTeX 源文件",
      "第一、二讲高难作业"
    ],
    "reuse": "可按班级基础从学生版选题，用教师版安排讲解顺序，再从配套作业中选择巩固题。"
  },
  {
    "id": "vscode",
    "title": "VS Code 个人环境配置",
    "category": "应用与工具",
    "status": "可复用安装方案",
    "summary": "把新电脑上常用的快捷键、编辑设置和研究写作环境整理成可再次应用的配置流程。",
    "tags": [
      "VS Code",
      "Python",
      "LaTeX"
    ],
    "materials": [
      "配置技能说明",
      "研究写作默认项、扩展和快捷键约定"
    ],
    "reuse": "在新电脑上按同一套配置恢复 Python、Jupyter、Markdown 与 LaTeX 写作环境。"
  },
  {
    "id": "literature-search",
    "title": "常用科技文献检索方法",
    "category": "模板与教学",
    "status": "已有图文与实操成品",
    "summary": "面向大一学生的文献检索指南，配套旁白和迈克尔逊干涉仪案例演示。",
    "tags": [
      "文献检索",
      "教学视频",
      "实操"
    ],
    "materials": [
      "大一学生实操指南 Word 稿",
      "教学视频与视频旁白稿",
      "迈克尔逊干涉仪实操视频"
    ],
    "reuse": "沿用实操课的结构，用另一项实验的关键词、检索式和文献替换演示案例。"
  },
  {
    "id": "electro-optic",
    "title": "晶体电光效应实验",
    "category": "物理与仿真",
    "status": "已有分析与报告工程",
    "summary": "把半波电压、云母片厚度测量与作图整理成同一套分析工程。",
    "tags": [
      "电光效应",
      "参数测量",
      "Python"
    ],
    "materials": [
      "最终数据表和分析脚本",
      "装置及结果图件生成脚本",
      "LaTeX 实验报告"
    ],
    "reuse": "换入另一组测量数据，沿用现有的量纲核对、拟合及图表生成流程。"
  },
  {
    "id": "beta",
    "title": "β 粒子相对论模拟",
    "category": "物理与仿真",
    "status": "已有分析与报告工程",
    "summary": "把相对论模拟实验的数据处理、表格与正式报告放到同一份工程。",
    "tags": [
      "相对论",
      "β 粒子",
      "Python"
    ],
    "materials": [
      "数据分析脚本",
      "实验结果表与可编辑的报告"
    ],
    "reuse": "用同一组分析步骤从测量数据生成结果表，再对照相对论模型检查计算结果。"
  },
  {
    "id": "tem",
    "title": "TEM OneView 标定",
    "category": "物理与仿真",
    "status": "已有分析与报告工程",
    "summary": "将透射电子显微镜的尺度标定、出图和报告整理成可复查流程。",
    "tags": [
      "TEM",
      "尺度标定",
      "Python"
    ],
    "materials": [
      "标定分析与绘图脚本",
      "标定报告与渲染核查工具"
    ],
    "reuse": "对另一批显微图像使用同一套尺度标定与出图流程，并比较结果。"
  },
  {
    "id": "optical-pumping",
    "title": "光泵浦磁共振实验",
    "category": "物理与仿真",
    "status": "已有复现工程",
    "summary": "保留光泵浦磁共振的数据分析、能级绘图、误差修订与 LaTeX 报告。",
    "tags": [
      "磁共振",
      "误差分析",
      "Python"
    ],
    "materials": [
      "可编辑的光泵浦磁共振实验报告",
      "数据分析、能级图脚本与复现说明"
    ],
    "reuse": "先复现原来的数据分析，再用相同的图件和误差分析框架处理新的测量。"
  },
  {
    "id": "class-notes",
    "title": "课堂笔记",
    "category": "模板与教学",
    "status": "课堂手记与复习选页",
    "summary": "专业核心 12 册、107 页手写选页，另有数学、物理与计算机课堂手记。",
    "tags": ["数学", "物理", "计算机"],
    "materials": ["微积分与复变函数", "力学约束与变分法", "图灵机与可计算性"],
    "reuse": "原页按科目索引，可对照手绘图重读推导。"
  }
];

if (typeof module !== "undefined") module.exports = { categories, projects };
