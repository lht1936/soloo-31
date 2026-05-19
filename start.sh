#!/bin/bash

echo "🚀 启动实时字幕翻译服务..."

echo "📦 检查Python依赖..."
pip install -r requirements.txt

echo "📁 创建必要的目录..."
mkdir -p static/videos

echo "🎬 启动服务..."
cd backend && python main.py
