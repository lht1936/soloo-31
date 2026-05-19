import asyncio
import json
import os
import tempfile
from pathlib import Path
from typing import Optional

import whisper
from deep_translator import GoogleTranslator
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
import yt_dlp

BASE_DIR = Path(__file__).parent.parent
STATIC_DIR = BASE_DIR / "static"

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

whisper_model = None
translator = GoogleTranslator(source='auto', target='en')

def get_whisper_model():
    global whisper_model
    if whisper_model is None:
        whisper_model = whisper.load_model("base")
    return whisper_model

async def download_video(url: str, output_path: str) -> Optional[str]:
    ydl_opts = {
        'format': 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best',
        'outtmpl': os.path.join(output_path, '%(title)s.%(ext)s'),
        'noplaylist': True,
        'quiet': False,
        'no_warnings': False,
        'extractor_args': {
            'bilibili': {
                'formats': ['flv', 'mp4']
            }
        },
        'cookiefile': None,
        'user_agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    }
    
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
            filename = ydl.prepare_filename(info)
            return filename
    except Exception as e:
        print(f"Error downloading video: {e}")
        return None

async def extract_audio(video_path: str, audio_path: str) -> bool:
    try:
        import ffmpeg
        (
            ffmpeg
            .input(video_path)
            .output(audio_path, format='wav', acodec='pcm_s16le', ar=16000, ac=1)
            .overwrite_output()
            .run(capture_stdout=True, capture_stderr=True)
        )
        return True
    except Exception as e:
        print(f"Error extracting audio: {e}")
        return False

async def transcribe_and_translate(audio_path: str, websocket: WebSocket):
    model = get_whisper_model()
    
    result = model.transcribe(
        audio_path,
        word_timestamps=True,
        verbose=True
    )
    
    translation_failed = False
    for segment in result['segments']:
        start_time = segment['start']
        end_time = segment['end']
        original_text = segment['text'].strip()
        
        try:
            translated_text = translator.translate(original_text)
            if not translated_text or translated_text == original_text:
                translation_failed = True
                translated_text = f"[翻译服务暂时不可用] {original_text}"
        except Exception as e:
            print(f"Translation error: {e}")
            translation_failed = True
            translated_text = original_text
        
        subtitle_data = {
            'start': start_time,
            'end': end_time,
            'original': original_text,
            'translated': translated_text
        }
        
        await websocket.send_json(subtitle_data)
        await asyncio.sleep(0.05)
    
    if translation_failed:
        await websocket.send_json({
            'status': 'completed_with_warning',
            'message': '语音识别完成，但翻译服务暂时不可用。已显示原文。'
        })

@app.get("/")
async def root():
    return FileResponse(str(STATIC_DIR / "index.html"))

@app.post("/api/download")
async def api_download(url: str):
    try:
        with tempfile.TemporaryDirectory() as tmpdir:
            video_path = await download_video(url, tmpdir)
            if not video_path:
                return {
                    "success": False, 
                    "error": "视频下载失败，请检查：\n1. 视频链接是否有效\n2. 视频是否需要登录才能查看\n3. 网络连接是否正常"
                }
            
            video_filename = os.path.basename(video_path)
            static_video_path = str(STATIC_DIR / "videos" / video_filename)
            os.makedirs(os.path.dirname(static_video_path), exist_ok=True)
            
            os.rename(video_path, static_video_path)
            
            return {
                "success": True,
                "video_url": f"/static/videos/{video_filename}",
                "video_path": static_video_path
            }
    except Exception as e:
        print(f"API download error: {e}")
        return {
            "success": False,
            "error": f"下载出错: {str(e)}"
        }

@app.websocket("/ws/subtitles")
async def websocket_subtitles(websocket: WebSocket):
    await websocket.accept()
    
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            if message.get("type") == "start_processing":
                video_path = message.get("video_path")
                
                if not video_path or not os.path.exists(video_path):
                    await websocket.send_json({"error": "Video file not found"})
                    continue
                
                with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp_audio:
                    tmp_audio_path = tmp_audio.name
                
                try:
                    success = await extract_audio(video_path, tmp_audio_path)
                    if not success:
                        await websocket.send_json({"error": "Failed to extract audio"})
                        continue
                    
                    await websocket.send_json({"status": "processing_started"})
                    await transcribe_and_translate(tmp_audio_path, websocket)
                    await websocket.send_json({"status": "completed"})
                    
                finally:
                    if os.path.exists(tmp_audio_path):
                        os.unlink(tmp_audio_path)
    
    except WebSocketDisconnect:
        print("Client disconnected")
    except Exception as e:
        print(f"WebSocket error: {e}")
    finally:
        await websocket.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
