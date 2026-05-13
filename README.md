# EMR Field Guardian - 病历缺项实时预警系统

在医生书写病历的过程中，实时检测当前章节是否有应填未填的必填项，通过交班大屏/工作站弹窗发出预警，而非等归档后质控才发现。

## 功能特性

- **实时检测**：在医生书写病历的过程中，实时检测必填字段是否已填写
- **可配置规则**：支持 YAML/JSON 规则配置，覆盖现病史、既往史、体格检查、手术记录等章节
- **多渠道推送**：支持 WebSocket 实时推送、邮件、企业微信等多种通知渠道
- **告警升级**：告警未及时处理时自动升级（护士长→科主任→医务处）
- **统计报表**：按科室、按医生、按时间段生成质控统计报表
- **浏览器扩展**：支持油猴脚本格式，在 EMR 编辑器中实时检测缺项

## 技术栈

- Node.js + Express（后端 API）
- WebSocket（实时推送）
- SQLite（数据存储）
- 原生 HTML/CSS/JS（Web 界面）

## 快速开始

### 安装

```bash
npm install
```

### 配置规则

编辑 `src/config/default-rules.yaml` 或使用 Web 界面配置。

### 启动服务

```bash
npm start
```

访问 http://localhost:3000 进入规则配置页面。

### CLI 使用

```bash
# 检测单份病历
bin/cli.js detect <病历文件路径>

# 批量检测
bin/cli.js batch-detect <目录路径>

# 查看告警
bin/cli.js alerts --status pending

# 导出告警报告
bin/cli.js alerts --export report.csv

# 查看统计数据
bin/cli.js stats

# 列出所有规则
bin/cli.js rules --list
```

## 项目结构

```
emr-field-guardian/
├── src/
│   ├── models/          # 数据模型
│   ├── engine/          # 规则引擎
│   ├── detector/        # 章节完整性检测器
│   ├── storage/         # 告警存储
│   ├── push/            # WebSocket推送
│   ├── api/              # Express API
│   ├── adapters/         # 通知适配器
│   ├── parser/          # 病历解析器
│   ├── reports/         # 统计报表
│   ├── analytics/       # 趋势分析
│   └── utils/           # 工具类
├── public/              # Web界面
├── bin/                  # CLI入口
├── data/                # 数据目录
├── examples/            # 配置示例
└── tests/               # 测试
```

## 适用场景

- 护士站交班大屏实时显示缺项告警
- 医生工作站书写病历时弹出缺项提醒
- 质控科配置和管理必填规则
- 科室主任查看本科室病历完整性趋势

## License

MIT

---

## 支持作者

如果您觉得这个项目对您有帮助，欢迎打赏支持！
Wechat:gdgdmp
![Buy Me a Coffee](buymeacoffee.png)

**Buy me a coffee (crypto)**

| 币种 | 地址 |
|------|------|
| BTC | `bc1qc0f5tv577z7yt59tw8sqaq3tey98xehy32frzd` |
| ETH / USDT | `0x3b7b6c47491e4778157f0756102f134d05070704` |
| SOL | `6Xuk373zc6x6XWcAAuqvbWW92zabJdCmN3CSwpsVM6sd` |