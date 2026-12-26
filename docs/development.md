# dayfold 开发手册

先按 [README](../README.md) 安装依赖。以下命令都在仓库根目录执行。建议使用 Node.js 24，以支持测试用到的内置 SQLite 和 TypeScript 执行方式。

## 1. 扫码预览

```sh
npm start -- --lan --port 8082
```

1. 访问 [Expo Go 官方下载页](https://expo.dev/go)，选择 Android 和与项目匹配的 **SDK 58**，安装 Expo Go。若商店版本不匹配，可在官方页面选择适配版本。
2. 手机和电脑连接同一个可信局域网。电脑可以使用网线，手机连同一路由器的 Wi-Fi。访客网络可能禁止设备之间互相访问。
3. 打开 Expo Go，选择「Scan QR code」，允许相机权限并扫描开发服务显示的二维码。初次启动需要电脑生成代码包。看到月历就可以开始验证。
4. 扫码失败时，可以在 Expo Go 的手动输入入口填入终端里的完整 `exp://` 地址。手机地址中的 `localhost` 指手机自身，必须使用电脑的局域网 IP。

开发服务运行期间保持终端打开，按 `Ctrl+C` 停止。电脑有多张网卡时，请检查终端显示的地址是否属于手机所在的局域网。Windows 用 `ipconfig` 查看实际联网的 IPv4 地址。需要指定地址时，可以在 PowerShell 中运行以下命令。

```powershell
$env:REACT_NATIVE_PACKAGER_HOSTNAME = Read-Host "电脑的局域网 IPv4 地址"
npm.cmd start -- --lan --port 8082
```

浏览器预览建议保持相同的浏览器、域名和端口。Web 端使用 SQLite 的 WebAssembly 支持，开发服务在 [Metro 配置](../metro.config.cjs) 中设置跨源隔离响应头。修改配置后请重新启动服务。

## 2. USB 连接 Android

能正常扫码时可以跳过本节。这里仍使用 Expo Go 和电脑上的开发服务。以下示例使用 8082 端口，连接期间请保留数据线。

1. 安装与项目匹配的 Expo Go。下载 [Android SDK Platform-Tools](https://developer.android.com/tools/releases/platform-tools)，解压到本机。这里假设 Windows 的 `adb.exe` 在 `C:\platform-tools`，macOS 的 `adb` 在用户主目录的 `platform-tools` 文件夹。
2. 手机打开「设置 → 关于手机」，连续点「版本号」直到提示已开启开发者模式。回到设置，在开发者选项中打开 USB 调试。不同厂商入口有差异，可参考 [Android 真机调试说明](https://developer.android.com/studio/run/device)。
3. 用支持数据传输的线缆连接手机和电脑，解锁手机。下面的 `devices` 命令可能触发授权提示，只允许自己信任的电脑。出现 `unauthorized` 时确认手机授权再运行一次。设备序列号右边显示 `device` 即可继续。如果列表为空，检查数据线和 Windows 设备驱动。
4. 若已有开发服务，请先在该服务的终端按 Ctrl+C。下面命令会用同一端口重新启动本机服务，手机通过 [adb reverse 端口转发](https://reactnative.dev/docs/running-on-device#method-1-using-adb-reverse-recommended) 连接电脑。

**Windows PowerShell**

```powershell
& 'C:\platform-tools\adb.exe' devices
& 'C:\platform-tools\adb.exe' reverse tcp:8082 tcp:8082
$env:REACT_NATIVE_PACKAGER_HOSTNAME = '127.0.0.1'
npm.cmd start -- --localhost --port 8082
```

**macOS 终端**

```bash
"$HOME/platform-tools/adb" devices
"$HOME/platform-tools/adb" reverse tcp:8082 tcp:8082
REACT_NATIVE_PACKAGER_HOSTNAME=127.0.0.1 npm start -- --localhost --port 8082
```

5. 在手机 Expo Go 中手动输入 `exp://127.0.0.1:8082` 打开项目，或按电脑终端的 `a`。如果使用其他端口，请同步修改端口转发、启动命令和手机地址。可参考 [Expo CLI 连接选项](https://docs.expo.dev/more/expo-cli/)。
6. 调试结束后可拔线并关闭手机 USB 调试。Windows 如要恢复局域网扫码，请在新 PowerShell 窗口按第 1 节启动，避免沿用 USB 的本机地址。


## 3. 源码导览

| 文件 | 可以学到什么 |
| --- | --- |
| [package.json](../package.json)、[app.json](../app.json) | 项目入口、开发命令、应用名称、系统返回和键盘设置 |
| [src/app/_layout.tsx](../src/app/_layout.tsx) | 注册页面栈，指定状态栏文字颜色和手势根视图 |
| [src/components/Screen.tsx](../src/components/Screen.tsx) | 使用系统提供的屏幕安全边距 |
| [src/domain/dates.ts](../src/domain/dates.ts) | 根据日期生成从周一开始的月历网格 |
| [src/hooks/useToday.ts](../src/hooks/useToday.ts) | 午夜或回到前台时刷新当天日期 |
| [src/app/index.tsx](../src/app/index.tsx) | 浏览月份和路由导航 |
| [src/components/MonthCalendar.tsx](../src/components/MonthCalendar.tsx) | 月份导航、选择日期与周边月份的预加载 |
| [src/components/MonthGrid.tsx](../src/components/MonthGrid.tsx) | 复用每月日期格、农历、长按收藏及三种标记 |
| [src/hooks/useMonthPager.ts](../src/hooks/useMonthPager.ts)、[monthMotion.ts](../src/domain/monthMotion.ts) | 安卓界面线程手势、按松手速度减速、回弹和浏览器滚轮 |
| [src/domain/lunar.ts](../src/domain/lunar.ts)、[generate-lunar.mjs](../scripts/generate-lunar.mjs) | 本地农历查表、闰月及离线制表 |
| [DateJump.tsx](../src/components/DateJump.tsx) 和 [jump.ts](../src/domain/jump.ts) | 按日期、ISO 周次、月份和年份跳转，预览目标时间范围 |
| [每日清单](../src/app/daily.tsx) 和 [dailyTasks.ts](../src/data/dailyTasks.ts) | 添加和删除固定事项、按本地日期计算勾选状态 |
| [src/app/favorites.tsx](../src/app/favorites.tsx)、[FavoriteIcon.tsx](../src/components/FavoriteIcon.tsx) | 书签入口、收藏列表与批注编辑 |
| [src/data/favorites.ts](../src/data/favorites.ts) | 读写收藏状态和批注 |
| [src/hooks/useSaveProtection.ts](../src/hooks/useSaveProtection.ts) | 编辑后返回或转入后台时提交改动 |
| [日详情页面](../src/app/day/%5Bdate%5D.tsx) | 在动态路由读取日期，用组件状态切换同一天的模式 |
| [src/domain/entry.ts](../src/domain/entry.ts) | 任务、记录、空白内容过滤和校验 |
| [src/data/database.ts](../src/data/database.ts)、[entries.ts](../src/data/entries.ts) | 初始化表、按日期读写、查询标记 |
| [src/data/saveQueue.ts](../src/data/saveQueue.ts) | 延迟合并连续输入，依次写入，保留失败草稿 |
| [src/hooks/useEntryEditor.ts](../src/hooks/useEntryEditor.ts) | 开始编辑、切换模式、离页保护和后台提交 |
| [src/hooks/useDayMarkers.ts](../src/hooks/useDayMarkers.ts) | 日期范围变化或回到首页时重新查询 |
| [src/components/TaskList.tsx](../src/components/TaskList.tsx)、[EntryEditor.tsx](../src/components/EntryEditor.tsx) | 清单、备注和自由文本输入 |
| [src/domain/periods.ts](../src/domain/periods.ts) | 时间范围、参考日期、跨年周、前后周期与链接参数 |
| [src/components/PullHandle.tsx](../src/components/PullHandle.tsx) | 点击、上拉、下拉和短距离回弹 |
| [src/components/PeriodMenu.tsx](../src/components/PeriodMenu.tsx) | 六个选项、选中指示和系统返回 |
| [src/app/period.tsx](../src/app/period.tsx) | 协调周期导航、保存和返回月历 |


数据库结构在 [database.ts](../src/data/database.ts) 中维护。版本 2 在原有 `entries` 表之外增加了 `favorite_days`。版本 3 新增 `daily_tasks`，保留旧记录。日、周、月、年记录通过维度、起始日和模式区分。周一是每周的第一天，周号和周所属年份遵循 ISO 周。请在增加迁移时一并更新 [记录结构](./entry.schema.json)、[收藏结构](./favorite-day.schema.json)、[清单结构](./daily-task.schema.json)及迁移测试。

每日事项的 `completed_on` 存放上次勾选时手机的本地日期，取消勾选写入空值。页面在本地午夜或回到前台时更新今天的日期，不需要后台服务。改动完成状态不会重排事项，也不会改变月历标记。

图标以 [折角字母 d](../assets/dayfold.svg) 为母版。修改 SVG 后执行 `npm run generate:icons` 重新生成普通图标、Android 透明前景和浏览器图标。Android 桌面图标与白底开屏共用透明前景。系统主题图标使用同一张图的透明度蒙版。数据库就绪且首屏完成布局后，应用立即关闭开屏，初始化失败则显示错误页。更换原生图标或启动配置后需重新构建 APK。

## 4. 验证工程

```sh
npm run check
npx expo export --platform android
```

测试使用临时数据库。导出命令检查 Android 代码和资源能否打包，生成的 `dist` 目录不需要提交。要获得可安装的 APK，请参阅第 6 节。

更新农历表时，执行 `npm run generate:lunar` 并检查 [lunarYears.ts](../src/domain/lunarYears.ts) 的差异，再执行测试。手机端直接读取已生成的表，无需运行制表库。

## 5. 在手机上逐项验证

- 从安装好的 APK 冷启动，检查白底折角字母 d。无需点击，应用准备好后直接进入月历。启动快时标志可能一闪而过。
- 在每日清单中连续添加两项，勾选一项。切换月历月份、退出再打开，当天的勾选不变。跨过本地零点后，两项都应保留且未勾选。左滑删除一项后重启，确认只剩另一项。
- 在周度总结中输入文字，点时间跳转到 2026 年第 53 周，确认显示 2026 年 12 月 28 日至 2027 年 1 月 3 日。切到按日期选周，输入 2027 年 1 月 1 日，应定位到同一周。回到原周期，检查文字保留。分别测试月度和年度跳转并确认模式不变。
- 启动后出现手机本地月份，周一在左侧，今天为深底白字。顶部避开状态栏，底部避开系统导航条。
- 在日期区域上滑、下滑，应切换月份。水平滑动保持当前月份。进入其他月份后点「今天」，应回到当前月。
- 从 12 月连续上滑两次，应进入次年 2 月。尝试短拖松手、翻到一半反向拖动，确认日期格不突然回到原位置。测试六行月历，查看农历和标记是否重叠。
- 点年月，尝试 2027 年 2 月 29 日，应无法确认。改为 2028 年 2 月 29 日可以跳转，并能看到当日的浅绿色底。按返回键可关闭跳转弹窗。
- 长按今天进行收藏，确认没有进入日详情。点击书签，给今天写下批注并立即返回。重开后检查批注，尝试取消收藏再恢复，确认计划和总结不受影响。
- 选择昨天，应显示「总结」。今天和明天应显示「计划」。点击标题可以来回切换，副标题日期不变。
- 连续切换几次后，按一次 Android 系统返回键，应回到原先浏览的月份。再测试左上角返回按钮。
- 同一天写入清单、备注和总结，返回后应显示两个点。重开项目，三部分内容和勾选状态都应保留。
- 删除最后一项并清空备注，返回后应仅剩总结点。清空总结，两个点都应消失。
- 输入时使用系统返回键，先收起软键盘，再返回月历。验证新增多项时键盘未遮住正在编辑的内容。
- 在周计划写入文字后立即前进一周，再返回上一周，确认原文保留。切换到周总结，写入不同内容后立即下拉返回。重新进入并核对两份内容。
- 在周期页打开菜单后按系统返回，确认只收起菜单。再从正文向下拖动，不应退出编辑。顶部短横条下拉才会回到日历。
- 分别使用手势导航、三键导航和较大字体，检查文字和按钮是否能完整显示和点击。


## 6. 生成 APK

工程已包含 [eas.json](../eas.json) 的 `preview` 配置，指定输出 APK。下面使用 [Expo 的 EAS 云端构建服务](https://docs.expo.dev/build/setup/)，Windows 和 macOS 都能发起。它会把构建需要的工程文件上传给 Expo，可能占用账号构建额度。日程数据保存在使用 App 的设备里，应用运行无需自建服务器。这份工程没有绑定任何 Expo 账号。

1. 在 [Expo](https://expo.dev/signup) 注册账号。确认 [app.json](../app.json) 中的应用名「dayfold」和 Android 包名 `com.rixu.dayplanner`。为兼容已安装版本和原有链接，保留原包名、Expo 项目标识和 `rixu` 链接协议。覆盖更新必须使用原签名。
2. 在项目根目录完成依赖安装和第 4 节的检查。若使用解压的副本且电脑尚未安装 Git，先从 [Git 官网](https://git-scm.com/downloads) 安装。Windows PowerShell 如提示不允许执行脚本，可将下面每行的 `npx` 写成 `npx.cmd`。
3. 运行以下命令并按提示登录。第二行应输出你自己的 Expo 用户名。

```bash
npx eas-cli@latest login
npx eas-cli@latest whoami
```

4. 确认可以上传本工程后，再运行下面一行。首次构建时按提示关联或创建自己的 Expo 项目，必要时按提示初始化本地 Git 仓库。如果这是第一次给这个应用签名，可以选择生成新的 Android Keystore。若已有正式签名，请沿用原签名。保留项目关联和签名，勿将密钥、密码或登录凭据写进源码。

```bash
npx eas-cli@latest build --platform android --profile preview
```

5. 终端会显示构建页面链接。等待构建完成后，在 Android 手机上打开该页面并下载 `.apk` 文件。确认下载的是自己的构建，再点文件安装。若系统要求允许当前来源安装，可在安装完成后撤回该权限。可参考 [Expo APK 构建和安装指南](https://docs.expo.dev/build-reference/apk/)。
6. 安装后直接点「dayfold」图标启动。应用有自己的本地数据库，Expo Go 里的练习记录不会自动复制过去。用测试日期写计划、总结和收藏批注，等一秒再退出。关闭电脑开发服务，手机开启飞行模式，从最近任务划掉 dayfold 后重新启动，核对文字、勾选状态、日期标记与批注。

如需排错，先看 EAS 构建页面中第一个失败步骤。遇到签名冲突时请先确认包名和签名，卸载旧版可能清空本地日程。构建成功与安卓真机检查应分别核对，建议按第 5 节逐一确认手势、键盘、系统返回和安全区。

## 7. Windows 本地构建排错

需要在电脑上编译原生工程时，可在副本中运行 `npx expo prebuild --platform android --no-install` 生成 `android` 目录。请使用短的纯英文路径，并在 Android SDK Manager 中安装所需的平台、构建工具和 NDK。

如 Ninja 报 `Filename longer than 260 characters`，可在应用的 CMake 配置中于 `project(appmodules)` 之后、包含 React Native 应用配置之前设置 `set(CMAKE_OBJECT_PATH_MAX 240)`，让 CMake 缩短中间文件路径。重新生成原生工程或安装依赖后，检查本地配置是否仍然生效。

正式分发前检查应用包名、版本号和签名。不要提交签名密钥、口令、设备数据库、安装包或临时下载地址。
