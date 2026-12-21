# 辩录 · 中文辩论资料库

**[打开辩录 ↗](https://bd12345678910.github.io/ChineseDebateDatabase/)**　·　[换边对读](https://bd12345678910.github.io/ChineseDebateDatabase/docs/#pairs)　·　[下载辩题索引 CSV](https://bd12345678910.github.io/ChineseDebateDatabase/docs/data/motions.csv)

抽到一道新辩题，想看看别的队伍怎么破题？或者刚打完一场，想知道对手那句追问还能怎么接？

辩录收录了 **808 道辩题、1,921 场华语辩论赛的文字稿**，其中有 **29 组换边对读**。点上方链接就能在浏览器里查阅，无需注册或安装。这个 GitHub 仓库存放网站源码、辩题索引和分场文字稿，也可以整库下载，离线备赛。

## 第一次来，挑一个练习

| 想练什么 | 点开试试 | 试试看 |
| --- | --- | --- |
| 破题 | [网络暴力的根源是恶意还是愚昧？](https://bd12345678910.github.io/ChineseDebateDatabase/docs/#home&q=网络暴力的根源) | 这道题有 36 场比赛。任选两场读正方立论，比较他们怎么定义「根源」。如果换一个定义，原来的例子还成立吗？ |
| 质询 | [复旦大学 vs 北京林业大学 · 原生家庭批判](https://bd12345678910.github.io/ChineseDebateDatabase/docs/#home&id=1588&stage=质询) | 从 06:28 开始，反方追问正方要证明谁变得更幸福。试着回答：「多数人」指所有年轻人，还是参与原生家庭批判的年轻人？ |
| 换边 | [广州大学 vs 浙江理工大学 · ChatGPT 与思维能力](https://bd12345678910.github.io/ChineseDebateDatabase/docs/#pairs&id=1533&compare=1) | 选中广州大学，点击「隐藏第二场，试着换边」。保留第一场的一个事实，用它为相反的结论辩护。 |

拿第三道题来说，双方都可以承认 ChatGPT 能替人完成一部分工作。分歧在于，**被省掉的那一步，究竟是让人疲惫的重复劳动，还是让人学会思考的必要练习？** 试着各举一个例子，再揭晓第二场立论，看看同一支队伍换边后怎么回答。

## 找到你正在备的题

1. **搜辩题或队伍。** 按 `/` 跳到搜索框。记不清完整题目时，输入 `网暴` 也能找到「网络暴力」。用空格组合关键词，例如 [`原生家庭 复旦`](https://bd12345678910.github.io/ChineseDebateDatabase/docs/#home&q=原生家庭+复旦)。
2. **选场次和环节。** 点开辩题，用「选择场次」切换对阵。想看交锋就从目录跳到质询或自由辩论，想复盘可以先筛选含「评委点评」的场次。
3. **找一句原话。** 进入比赛后，在「查找本场发言」里输入关键词。按 Enter 看下一处，按 Shift + Enter 回到上一处。
4. **和队友一起读。** 复制地址栏里的链接，队友就能打开同一场比赛。点击下载图标可保存本场 TXT 文字稿。想留着整道题慢慢读，可以点击书签。收藏仅保存在当前浏览器中。

## 仓库里有什么？

| 文件 | 用途 |
| --- | --- |
| [辩题索引](docs/data/motions.csv) | 用表格软件查看辩题、标题变体、主题、场次数和换边组数，适合挑选模辩题目。 |
| [网站与文字稿](docs/) | GitHub Pages 使用的静态网站。文字稿按场次压缩存放，建议在网页里阅读或导出 TXT。 |
| [整理报告](docs/data/report.json) · [处理脚本](tools/) | 查看收录范围、分组规则和数据校验方法。 |
| [原始数据集](https://huggingface.co/datasets/DBWBD/Chinese_Debate_Documents) | 在 Hugging Face 查看原始转写、字段说明和数据来源。 |

**离线使用**　[下载整个仓库（ZIP）](https://github.com/BD12345678910/ChineseDebateDatabase/archive/refs/heads/main.zip) 并解压，保留完整的 `docs` 文件夹。用新版浏览器打开根目录的 `index.html` 即可。Windows 用户也可以双击 `Open-Bianlu.cmd`。

## 引用与纠错

文字稿来自自动语音识别，可能出现同音字、漏字或发言归属错误。换边场次按辩题与队名自动配对，同一支队伍的两场比赛可能由不同辩手上场。

引用发言前，请对照原视频核实。若要使用辩手提到的研究或统计数字，请追溯原始出处。

发现错字、队伍标反或场次配错，欢迎[提交纠错](https://github.com/BD12345678910/ChineseDebateDatabase/issues/new)。附上**比赛链接、时间戳和建议改法**，方便定位。
