# 日序

一个离线使用的 Android 日程本。在同一天分别写计划和总结，也可以按周、月、年整理目标和复盘。应用使用 React Native、Expo SDK 58、TypeScript 和 SQLite，无需账号或后端。

## 快速开始

安装 [Node.js 24](https://nodejs.org/) 和 [Git](https://git-scm.com/downloads)。在 Windows PowerShell 或 macOS 终端中运行以下命令。

```sh
git clone https://github.com/2024Jack/calender.git
cd calender
npm ci
npm run check
npm start
```

已有源码时，在包含 `package.json` 的仓库根目录执行后三行。Windows 如果限制执行 PowerShell 脚本，可将 `npm` 换成 `npm.cmd`。

在同一局域网内，用支持 SDK 58 的 [Expo Go](https://expo.dev/go) 扫描终端二维码。按 `w` 可以打开浏览器预览。USB 连接、安卓打包和真机验证请看[开发手册](docs/development.md)。

## 使用方式

| 操作 | 效果 |
| --- | --- |
| 在月历上滑或下滑 | 翻到下一月或上一月。点击年月跳到指定日期，点击「今天」返回当前月。 |
| 轻点日期 | 过去的日期默认打开总结，今天及未来默认打开计划。点居中标题即可切换。 |
| 长按日期 | 收藏或取消收藏。点击右上角的书签可查看全部收藏并编辑批注。 |
| 上拉或点击底部短横条 | 打开周期页。点标题选择周、月、年的计划或总结，点箭头切换周期。 |
| 下拉周期页顶部短横条 | 回到原先浏览的月份。 |

蓝色实心点代表计划，棕色空心点代表总结，绿色菱形代表收藏。公历 1900 至 2100 年的日期下方显示农历，初一显示月名。取消收藏会保留批注，再次收藏时可以找回。

## 数据与开发

内容保存在设备上的 `schedule.db`。输入停顿约 350 毫秒会自动保存，返回或切换视图时也会提交草稿。独立安装包、Expo Go 和浏览器分别保存数据。没有云端备份，卸载或清除应用数据可能丢失记录。

| 路径 | 用途 |
| --- | --- |
| [src/app](src/app) | Expo Router 页面和导航 |
| [src/components](src/components) | 月历、日期选择器和编辑器 |
| [src/domain](src/domain) | 日期、农历、翻月和周期规则 |
| [src/data](src/data) 和 [src/hooks](src/hooks) | SQLite 迁移与读写、保存队列、手势和页面状态 |
| [tests](tests) | 日期、动画、离线数据库和保存行为测试 |
| [docs](docs) | [日程记录结构](docs/entry.schema.json)和[收藏日期结构](docs/favorite-day.schema.json) |
| [scripts](scripts) | 生成离线农历表 |

`npm run check` 依次执行 TypeScript 检查、ESLint 和测试。农历表已经随源码提交，仅在更新制表依赖或算法时运行 `npm run generate:lunar`。

## Android 构建

[eas.json](eas.json) 提供生成 APK 的 `preview` 配置。应用包名为 `com.rixu.dayplanner`。覆盖升级需要沿用原签名，密钥和安装包均由开发者单独保管。

## 许可

[MIT](LICENSE)
