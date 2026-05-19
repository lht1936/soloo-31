class SubtitleTranslator {
    constructor() {
        this.videoUrl = '';
        this.videoPath = '';
        this.subtitles = [];
        this.currentSubtitleIndex = -1;
        this.ws = null;
        this.isProcessing = false;
        
        this.initElements();
        this.bindEvents();
    }

    initElements() {
        this.videoUrlInput = document.getElementById('videoUrl');
        this.processBtn = document.getElementById('processBtn');
        this.btnText = document.getElementById('btnText');
        this.btnLoader = document.getElementById('btnLoader');
        this.statusMessage = document.getElementById('statusMessage');
        this.videoContainer = document.getElementById('videoContainer');
        this.videoPlayer = document.getElementById('videoPlayer');
        this.subtitleOverlay = document.getElementById('subtitleOverlay');
        this.subtitleText = document.getElementById('subtitleText');
        this.subtitleList = document.getElementById('subtitleList');
        this.subtitleItems = document.getElementById('subtitleItems');
        this.showOriginalCheckbox = document.getElementById('showOriginal');
        this.showTranslatedCheckbox = document.getElementById('showTranslated');
    }

    bindEvents() {
        this.processBtn.addEventListener('click', () => this.handleProcess());
        this.videoPlayer.addEventListener('timeupdate', () => this.handleTimeUpdate());
        this.showOriginalCheckbox.addEventListener('change', () => this.updateSubtitleDisplay());
        this.showTranslatedCheckbox.addEventListener('change', () => this.updateSubtitleDisplay());
    }

    showStatus(message, type = 'info') {
        this.statusMessage.textContent = message;
        this.statusMessage.className = `status-message ${type}`;
    }

    setLoading(loading) {
        this.isProcessing = loading;
        this.processBtn.disabled = loading;
        this.btnText.textContent = loading ? '处理中...' : '开始处理';
        this.btnLoader.classList.toggle('hidden', !loading);
    }

    async handleProcess() {
        const url = this.videoUrlInput.value.trim();
        if (!url) {
            this.showStatus('请输入视频链接', 'error');
            return;
        }

        this.videoUrl = url;
        this.setLoading(true);
        this.showStatus('正在下载视频...', 'info');

        try {
            const response = await fetch(`/api/download?url=${encodeURIComponent(url)}`, {
                method: 'POST'
            });
            
            const result = await response.json();
            
            if (!result.success) {
                throw new Error(result.error || '视频下载失败');
            }

            this.videoPath = result.video_path;
            this.videoPlayer.src = result.video_url;
            this.videoContainer.classList.remove('hidden');
            
            this.showStatus('视频下载完成，开始处理音频...', 'info');
            this.startWebSocket();
            
        } catch (error) {
            console.error('Error:', error);
            this.showStatus(`错误: ${error.message}`, 'error');
            this.setLoading(false);
        }
    }

    startWebSocket() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws/subtitles`;
        
        this.ws = new WebSocket(wsUrl);
        
        this.ws.onopen = () => {
            console.log('WebSocket connected');
            this.ws.send(JSON.stringify({
                type: 'start_processing',
                video_path: this.videoPath
            }));
        };

        this.ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            
            if (data.status === 'processing_started') {
                this.showStatus('正在识别语音并翻译...', 'info');
                this.subtitleList.classList.remove('hidden');
            } else if (data.status === 'completed') {
                this.showStatus('处理完成！', 'success');
                this.setLoading(false);
            } else if (data.status === 'completed_with_warning') {
                this.showStatus(data.message, 'info');
                this.setLoading(false);
            } else if (data.error) {
                this.showStatus(`错误: ${data.error}`, 'error');
                this.setLoading(false);
            } else if (data.start !== undefined) {
                this.addSubtitle(data);
            }
        };

        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
            this.showStatus('连接错误，请重试', 'error');
            this.setLoading(false);
        };

        this.ws.onclose = () => {
            console.log('WebSocket closed');
        };
    }

    addSubtitle(subtitle) {
        this.subtitles.push(subtitle);
        this.subtitles.sort((a, b) => a.start - b.start);
        
        const item = document.createElement('div');
        item.className = 'subtitle-item';
        item.dataset.index = this.subtitles.length - 1;
        
        const startTime = this.formatTime(subtitle.start);
        const endTime = this.formatTime(subtitle.end);
        
        item.innerHTML = `
            <div class="subtitle-time">${startTime} - ${endTime}</div>
            <div class="subtitle-original">${subtitle.original}</div>
            <div class="subtitle-translated">${subtitle.translated}</div>
        `;
        
        item.addEventListener('click', () => {
            this.videoPlayer.currentTime = subtitle.start;
        });
        
        this.subtitleItems.appendChild(item);
        this.subtitleItems.scrollTop = this.subtitleItems.scrollHeight;
    }

    handleTimeUpdate() {
        const currentTime = this.videoPlayer.currentTime;
        
        let foundIndex = -1;
        for (let i = 0; i < this.subtitles.length; i++) {
            const sub = this.subtitles[i];
            if (currentTime >= sub.start && currentTime <= sub.end) {
                foundIndex = i;
                break;
            }
        }
        
        if (foundIndex !== this.currentSubtitleIndex) {
            this.currentSubtitleIndex = foundIndex;
            this.updateSubtitleDisplay();
            this.highlightSubtitleItem(foundIndex);
        }
    }

    updateSubtitleDisplay() {
        if (this.currentSubtitleIndex === -1) {
            this.subtitleText.innerHTML = '';
            return;
        }
        
        const subtitle = this.subtitles[this.currentSubtitleIndex];
        const showOriginal = this.showOriginalCheckbox.checked;
        const showTranslated = this.showTranslatedCheckbox.checked;
        
        let html = '';
        
        if (showOriginal && subtitle.original) {
            html += `<span class="original">${this.escapeHtml(subtitle.original)}</span>`;
        }
        
        if (showTranslated && subtitle.translated) {
            html += `<span class="translated">${this.escapeHtml(subtitle.translated)}</span>`;
        }
        
        this.subtitleText.innerHTML = html;
    }

    highlightSubtitleItem(index) {
        const items = this.subtitleItems.querySelectorAll('.subtitle-item');
        items.forEach((item, i) => {
            item.style.background = i === index ? '#e7f3ff' : '';
        });
        
        if (index >= 0 && items[index]) {
            items[index].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new SubtitleTranslator();
});
