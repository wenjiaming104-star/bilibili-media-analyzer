(function () {
  const style = document.createElement('style');
  style.textContent = `
    #bilibili-media-panel {
      position: fixed;
      top: 20px;
      right: 20px;
      background: rgba(0,0,0,0.9);
      color: white;
      padding: 15px;
      border-radius: 8px;
      font-family: Consolas, monospace;
      font-size: 13px;
      z-index: 1000000;
      max-width: 400px;
      box-shadow: 0 0 15px rgba(0,100,255,0.5);
    }
    #bilibili-media-panel h3 {
      margin: 0 0 10px 0;
      color: #4fc3f7;
    }
    #bilibili-media-panel pre {
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
    }
    #bilibili-media-panel button {
      margin-top: 10px;
      background: #1976d2;
      color: white;
      border: none;
      padding: 4px 8px;
      border-radius: 4px;
      cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.id = 'bilibili-media-panel';
  panel.innerHTML = '<h3>🔍 B站媒体信息分析中...</h3><pre>正在检测视频元素...</pre>';
  document.body.appendChild(panel);

  // 查找 B站的 video 元素（支持视频和直播）
  const findVideo = () => {
    const videos = Array.from(document.querySelectorAll('video'))
      .filter(v => v.src || v.srcObject || v.canPlayType);
    return videos.length ? videos[0] : null;
  };

  const formatBytes = (bytes, decimals = 2) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  const analyze = async () => {
    const video = findVideo();
    if (!video) {
      panel.innerHTML = '<h3>❌ 未找到视频元素</h3><pre>请确保正在播放B站视频或直播</pre>';
      return;
    }

    const info = {
      '播放状态': video.paused ? '暂停' : '播放中',
      '视频分辨率': `${video.videoWidth} x ${video.videoHeight}`,
      '当前时间': `${Math.floor(video.currentTime)}s`,
      '总时长': video.duration ? `${Math.floor(video.duration)}s` : '直播/未知',
      '音量': `${Math.round(video.volume * 100)}%`,
      '是否静音': video.muted ? '是' : '否'
    };

    // 尝试获取编码信息（需 Media Capabilities API）
    try {
      if ('mediaCapabilities' in navigator) {
        const config = {
          type: 'file', // 或 'media-source'
          video: {
            contentType: video.src ? 'video/mp4' : 'video/webm',
            width: video.videoWidth,
            height: video.videoHeight,
            bitrate: 5000000, // 估算
            framerate: 30
          }
        };
        const result = await navigator.mediaCapabilities.decodingInfo(config);
        info['硬件加速'] = result.supported ? (result.decodingInfo?.powerEfficient ? '是（高效）' : '部分支持') : '否';
        info['解码支持'] = result.supported ? '✅ 支持' : '❌ 不支持';
      }
    } catch (e) {
      info['硬件加速'] = '无法检测（浏览器限制）';
    }

    // 获取码率：通过 performance API 或估算
    let bitrate = '无法直接获取（需开发者工具）';
    if (video.src && video.duration) {
      // 粗略估算（不准确，仅参考）
      const estimatedSize = video.duration * 1000 * 1024; // 假设 1Mbps
      bitrate = `~${Math.round((estimatedSize * 8) / (video.duration * 1000))} kbps (估算)`;
    }
    info['视频码率'] = bitrate;

    // 编码格式：通过 src 或 MSE 推断
    let codec = '未知';
    if (video.src) {
      if (video.src.includes('.mp4')) codec = 'H.264 / AAC (MP4)';
      else if (video.src.includes('.webm')) codec = 'VP9 / Opus (WebM)';
    } else {
      codec = 'DASH 流 (H.264/AVC 或 AV1)';
    }
    info['编码格式'] = codec;

    // 输出
    let output = '';
    for (const [k, v] of Object.entries(info)) {
      output += `${k}: ${v}\n`;
    }

    panel.innerHTML = `
      <h3>📊 B站媒体信息</h3>
      <pre>${output}</pre>
      <button onclick="document.getElementById('bilibili-media-panel').remove()">关闭</button>
    `;
  };

  // 等待视频加载
  setTimeout(analyze, 1000);
})();
