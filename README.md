# 雅思备考工坊 · IELTS Atelier

一个**本地优先**的雅思备考工作台：记录每次练习、追踪听说读写四项的进步、管理词汇、设定目标分数与考试日期，并支持**导出/导入进度**随时备份与迁移。纯静态站点，可部署到 GitHub Pages，无需后端与账号。

## 功能

- **仪表盘**：问候语、连续学习天数、距考试倒计时、Band 分数标尺（当前估算 → 目标）、近 7 日投入柱状图、今日目标、最近动态。
- **练习场**：听力 / 阅读 / 写作 / 口语四项，每项含专属备考策略、Band 走势图、练习记录与统计（最新 / 最高 / 次数 / 时长）。
- **学习日志**：按日期分组的完整时间线，支持增、改、删、按单项筛选与搜索。
- **素材库**：自己上传练习材料——按「听力 / 阅读 / 写作 / 口语」分类，每项下分「练习材料」与「答案」两个路径；支持音频播放、文本/图片预览、PDF 下载，可拖拽多选上传，文件存浏览器 IndexedDB。
- **词汇本**：增删词汇、分类、标记已掌握、搜索筛选、抽查复习（显示释义 → 标记掌握）。
- **目标设置**：目标 Band、考试日期、每日学习分钟数。
- **进度导入/导出**：导出为 JSON 备份文件（也可一键复制）；导入支持**合并**（按 id 去重）或**替换**（完整恢复）。
- **素材包导入/导出**：素材文件可用「导出素材包（含文件）」打包成 JSON 带走，新设备导入即恢复；进度备份只含素材清单。
- 听力/阅读正确数 → Band 参考换算（标注"以官方为准"）。
- 数据仅存于浏览器 localStorage（素材大文件存 IndexedDB），换设备靠导出/导入迁移。

## 本地运行

无需构建。任选其一：

```bash
# 方式一：Python
python3 -m http.server 8080
# 然后打开 http://localhost:8080

# 方式二：Node
npx serve .
```

直接双击 `index.html` 不行——ES Module 需要 http 环境。

## 部署到 GitHub Pages

```bash
git init
git add .
git commit -m "IELTS Atelier v1"
git branch -M main
git remote add origin https://github.com/<你的用户名>/ielts-workbench.git
git push -u origin main
```

然后在 GitHub 仓库 Settings → Pages → Source 选择 `main` 分支根目录，即可访问：

```
https://<你的用户名>.github.io/ielts-workbench/
```

## 数据与隐私

- 所有数据保存在当前浏览器的 localStorage，**不上传任何服务器**。
- 建议每周在「设置 → 数据管理」导出一次备份；清浏览器 / 换设备前务必先导出。
- 备份文件为 JSON，可直接用文本编辑器查看。

## 技术栈

- 原生 HTML / CSS / JavaScript（ES Modules），无框架、无构建步骤。
- 字体（Fraunces、Instrument Sans）自托管于 `fonts/`，中国大陆可正常加载。
- 设计系统见 `DESIGN.md`，产品记录见 `PRODUCT.md`。
