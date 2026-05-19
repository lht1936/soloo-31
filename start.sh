#!/bin/bash

echo "🚀 启动实时字幕翻译服务..."

echo "📦 安装/更新Python依赖..."
pip install --upgrade pip
pip install --upgrade setuptools

echo "🔧 特别处理 openai-whisper 安装..."
pip install --no-build-isolation openai-whisper==20231117

echo "📦 安装其他依赖..."
pip install fastapi==0.109.0 uvicorn==0.27.0 websockets==12.0 "yt-dlp>=2026.3.10" ffmpeg-python==0.2.0 deep-translator==1.11.4 python-multipart==0.0.6 numpy>=1.26.0 torch

echo "📁 创建必要的目录..."
mkdir -p static/videos

echo "🎬 启动服务..."
cd backend && python main.py
