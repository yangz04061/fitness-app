# 三分化训练计划（PWA）

这是一个基于凯圣王 · 谭成义三分化改编的 12 个月个人训练 App，需求见 [REQUIREMENTS.md](REQUIREMENTS.md)。

App 是纯静态网页，不需要后端或数据库。它放在群晖上托管，iPhone 用 Safari 的"添加到主屏幕"安装后，打开方式和普通 App 一样。所有数据只保存在手机本地。

```
fitness-app/
├─ app/                 # 网站本体（直接部署这个目录）
│  ├─ index.html
│  ├─ css/app.css
│  ├─ js/plan.js        # 计划数据 + 52 周日历生成 + 建议重量
│  ├─ js/store.js       # 本地存储、导入导出
│  ├─ js/app.js         # 界面
│  ├─ sw.js             # 离线缓存
│  ├─ manifest.webmanifest
│  └─ icons/
├─ nginx.conf
├─ docker-compose.yml
└─ REQUIREMENTS.md
```

## 部署到群晖

### 方式 A：Container Manager（推荐，DSM 7.2+）

1. 用 File Station 把整个 `fitness-app` 文件夹上传到 `/docker/fitness-app`。
2. 打开 Container Manager，进入"项目"，点"新增"，路径选 `/docker/fitness-app`，来源选"使用现有的 docker-compose.yml"，然后点"完成"。
3. 在局域网里用 `http://<NAS的IP>:8088` 访问，确认能打开。

### 方式 B：Web Station（不使用 Docker）

1. 在套件中心安装 Web Station。
2. 把 `app/` 里的内容上传到共享文件夹 `web/fitplan/`。
3. 用 `http://<NAS的IP>/fitplan/` 访问。

### 配置 HTTPS（要离线使用就必须配）

iPhone 只在 HTTPS 下启用离线缓存。只用 HTTP 时 App 也能装到主屏幕、也能记录数据，但没网时打不开。

1. 打开"控制面板 → 外部访问 → DDNS"，申请一个 `xxx.synology.me` 域名。
2. 打开"控制面板 → 安全性 → 证书"，添加 Let's Encrypt 证书。
3. 打开"控制面板 → 登录门户 → 高级 → 反向代理服务器"，新增一条规则：
   - 来源：HTTPS，主机名 `fit.xxx.synology.me`（或者用上一步的域名），端口 443
   - 目的地：HTTP，`localhost`，端口 8088（如果用的是 Web Station，就填 Web Station 的端口）
4. 在证书设置里，把这个反向代理服务的证书指定为刚才申请的证书。
5. 只在家里局域网用的话，可以不开放路由器端口，用局域网域名配合自签证书即可。不过 iPhone 需要手动信任这个证书，相对麻烦。

## 安装到 iPhone

1. 用 Safari（不要用微信内置浏览器）打开 `https://fit.xxx.synology.me`。
2. 点底部的分享按钮，选"添加到主屏幕"，再点"添加"。
3. 从主屏幕图标打开，App 会全屏运行。第一次打开后断网也能用。

首次使用：
- 设置开始日期：如果填的不是周一，会自动顺延到下一个周一。
- 选择每周训练次数：3 练、4 练，或者"前 4 周 3 练，之后 4 练"。
- 在"设置"里点"导出到 iPhone 日历"，52 周的训练日都会加入系统日历。如果在主屏幕 App 里点了没反应，就用 Safari 打开同一个网址再导出。

## 动作视频

- 每个动作、热身步骤、核心动作、训练原则和右肩规则旁边都有 ▶ 按钮。点开后默认用"📱 B 站 App 打开"，通过 `bilibili://video/<av号>?start_progress=<毫秒>` 唤起 App 并跳到对应时间点；也可以用浏览器打开（`?t=秒`）。
- iPhone 上 B 站内嵌播放器经常无法播放（B 站对外链播放的限制，以及 Safari 拦截第三方 Cookie），所以从 v1.3 起内嵌播放器只在点"▶ 内嵌试播"或在设置里选"内嵌"时才加载。
- 大部分片段来自合集 [BV17ooLBUEqS](https://www.bilibili.com/video/BV17ooLBUEqS/)，时间点按字幕定位。合集里没有的动作（高位下拉、绳索下压、面拉、肩袖外旋等），选用了凯圣王、谭成义或播放量高的教学视频，见 `app/js/media.js`。
- 视频需要联网。内嵌播放器画质较低或播放不了时，点"在 B 站打开"。
- "计划"页有"📚 动作库与视频"，可以浏览全部动作和热身。
- `nginx.conf` 的 CSP 放行了 `player.bilibili.com`。用 Container Manager 部署的，覆盖文件后要**重启容器**，否则内嵌播放器会被拦截。

## 数据和备份

- 记录保存在手机的浏览器存储里。主屏幕 App 和 Safari 的存储是分开的。
- 建议每月在"设置"里点一次"导出备份"，存到"文件"App 或 NAS。换手机、换域名或换端口后，用"导入备份"恢复。
- 服务器上只有静态文件，不保存任何个人数据。即使暴露在公网，也没有可以登录或写入的接口。

## 更新

修改文件后，把 `app/sw.js` 里的 `VERSION` 改成新值，再把文件覆盖上传到 NAS。手机下次打开时会在后台更新，再打开一次就会生效。

## 关于原生 iOS App

在 App Store 上架或者生成 .ipa 安装包，需要 Mac、Xcode 和 Apple 开发者账号。用免费账号签名的包 7 天就会过期。以后如果需要原生 App，可以用 Capacitor 把这个 `app/` 目录直接封装，代码不用重写。
