# 域眼 · 静态成果展示

高塔烟火、渔政垂钓与历史识别记录的静态微应用素材项目。

## 平台导入

- 分支：`main`。
- 静态目录：`dist`。
- 入口：`dist/index.html`。
- 无需安装依赖或运行构建命令。保留整个 `dist` 目录及相对路径即可。
- 无Python、模型权重、后端或网络API依赖。

## 本地预览

运行 `python -m http.server 8080 --directory dist` 后打开 `http://localhost:8080`。

## 内容与边界

包含原项目28项原始素材及12条历史识别记录（高塔8条、渔政4条）。
可以切换原图与历史结果、播放视频、跳转已保存检出时间点并下载。
本版本不会上传文件或进行新推理。历史计数未经本次重新核验，视频跨帧累计框数不等于独立人数或目标数量。

## 素材归属

保留原项目素材的来源与用途说明，见 `dist/assets/tower-fixed-sources.txt` 与 `dist/assets/fishery-fixed-source.txt`。
部分高塔素材来自 UC San Diego HPWREN FIgLib，采用 CC BY-NC 4.0。公开本仓库不改变第三方素材的原有许可，不等于赋予商业使用权。
