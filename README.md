# 🎬 实时视频字幕翻译服务

一个基于Python的实时视频字幕翻译系统，支持B站等平台视频的自动语音识别和英文字幕生成。

## ✨ 功能特性

- 📥 **视频下载**: 支持B站等多种视频平台链接下载
- 🎤 **语音识别**: 使用OpenAI Whisper进行高精度语音转文字
- 🌍 **自动翻译**: 集成Google Translate将字幕翻译成英文
- ⚡ **实时传输**: WebSocket实时传输字幕后端到前端
- 🎬 **视频播放**: 内置视频播放器，支持同步显示字幕
- 📝 **字幕列表**: 完整的字幕时间轴列表，点击跳转
- 🎨 **精美界面**: 现代化响应式Web界面

## 🛠️ 技术栈

### 后端
- **FastAPI**: 高性能Web框架
- **yt-dlp**: 视频下载工具
- **OpenAI Whisper**: 语音识别模型
- **FFmpeg**: 音频处理
- **deep-translator**: 翻译库
- **WebSocket**: 实时通信

### 前端
- 原生JavaScript (ES6+)
- HTML5 Video API
- CSS3 (响应式设计)

## 📋 前置要求

- Python 3.8+
- FFmpeg (系统安装)
- 足够的磁盘空间用于视频和模型缓存

### 安装FFmpeg

**macOS**:
```bash
brew install ffmpeg
```

**Ubuntu/Debian**:
```bash
sudo apt-get install ffmpeg
```

**Windows**:
从 [FFmpeg官网](https://ffmpeg.org/download.html) 下载并添加到PATH

## 🚀 快速开始

### 方式一：使用启动脚本（推荐）

```bash
./start.sh
```

### 方式二：手动启动

1. **安装Python依赖**
```bash
pip install -r requirements.txt
```

2. **创建必要目录**
```bash
mkdir -p static/videos
```

3. **启动服务**
```bash
cd backend
python main.py
```

4. **访问应用**
打开浏览器访问: `http://localhost:8000`

## 📖 使用说明

1. 在输入框中粘贴B站或其他支持的视频链接（建议使用无需登录即可观看的视频）
2. 点击"开始处理"按钮
3. 等待视频下载和音频处理完成
4. 视频播放时会自动显示双语字幕
5. 可通过复选框切换是否显示原文/翻译
6. 点击字幕列表可跳转到对应时间点

### 💡 B站视频提示
- 建议使用无需登录即可查看的公开视频
- 视频时长建议控制在15分钟以内以获得最佳体验
- 如遇下载失败，请检查视频链接是否有效或视频是否需要登录

## 📁 项目结构

```
solo-31/
├── backend/
│   └── main.py              # 后端主服务
├── static/
│   ├── index.html           # 主页面
│   ├── style.css            # 样式文件
│   ├── app.js               # 前端逻辑
│   └── videos/              # 下载的视频存放
├── requirements.txt         # Python依赖
├── start.sh                # 启动脚本
└── README.md               # 项目文档
```

## ⚙️ 配置说明

### Whisper模型大小

默认使用 `base` 模型，可在 `backend/main.py` 中修改：

```python
# 可选值: tiny, base, small, medium, large
whisper_model = whisper.load_model("base")
```

- `tiny`: 最快，精度最低
- `base`: 平衡（推荐）
- `small`: 较慢，精度较好
- `medium`: 慢，精度好
- `large`: 最慢，精度最好

## 🔧 常见问题

### 1. 首次启动慢？
首次运行会自动下载Whisper模型文件（约1GB），请耐心等待。

### 2. ModuleNotFoundError: No module named 'pkg_resources'
这是 Python 3.12 的兼容性问题，使用以下命令安装：
```bash
pip install --upgrade setuptools
pip install --no-build-isolation openai-whisper==20231117
```

### 3. B站视频下载失败？
确保网络连接正常，部分视频可能受地区限制。

### 4. 字幕识别不准确？
尝试使用更大的Whisper模型（如 `small` 或 `medium`）。

### 5. 翻译失败或显示"翻译服务暂时不可用"？
- 由于网络环境限制，Google翻译可能无法使用
- 系统会自动降级显示原文
- 如需翻译功能，请确保网络能访问Google翻译服务

### 6. 字幕没有显示在视频上？
- 请确保已勾选"显示英文翻译"复选框
- 刷新页面重新加载
- 检查浏览器控制台是否有JavaScript错误

## 📝 注意事项

- 下载的视频会保存在 `static/videos` 目录，定期清理
- Whisper模型会缓存到用户目录，占用约1GB空间
- 处理长视频时请耐心等待，语音识别需要时间
- 建议使用Chrome或Firefox浏览器获得最佳体验

## 🤝 贡献

欢迎提交Issue和Pull Request！

## 📄 许可证

MIT License
