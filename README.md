# 合成大珑箐

零依赖静态网页小游戏，打开即玩，支持 **硬脸！**（抠图异形凸包刚体）与 **圆脸！**（经典全圆）双模式、**无AIGC / 插画（含AIGC内容）** 双背景切换、手机触屏与桌面键鼠操作。

## 上线成可分享网址（纯静态，无需构建）

整个发布内容仅 **~2 MB**（已使用相对路径 `./`，不依赖 `preview/` 文件夹）。

### 方式一：GitHub Pages（最熟悉）
1. 在 GitHub 新建一个公开仓库（例如 `merge-anlongqing`）。
2. 在本目录（`e:\alj\merge-game`）上传文件并推送到 `main` 分支（不要上传 `preview/`，`.gitignore` 已自动排除）。
3. 打开仓库 **Settings → Pages → Build and deployment**：
   - Source 选 **Deploy from a branch**
   - Branch 选 **`main`** / **`/ (root)`** → Save。
4. 等 1 分钟，即可获得分享链接：`https://你的用户名.github.io/仓库名/`。

### 方式二：Cloudflare Pages（更推荐：国内/全球更快、不限流量）
1. 同样把本目录推到 GitHub 仓库。
2. 登录 Cloudflare → **Workers & Pages → Create → Pages → Connect to Git**，选中该仓库。
3. 构建设置保持为空（Framework preset 选 **None**，Build output directory 填 `.`）。
4. 部署完成后即可获得 `https://xxx.pages.dev/` 分享链接。

## 版权与署名提示
- 物理引擎：[Matter.js](https://brm.io/matter-js/)（MIT License，本地打包于 `matter.min.js`）
- 安珑箐角色设定与各类二创素材归原作者所有，仅作非商用同人交流分享；公开分享前建议确认所有素材（尤其是默认图集与「含AIGC内容」背景图集）的授权与署名。
