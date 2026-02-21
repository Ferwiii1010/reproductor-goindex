import React, { useState, useRef, useEffect } from 'react';
import { 
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, 
  Settings, SkipForward, ArrowLeft, FastForward, Rewind, PlayCircle,
  Monitor, ChevronRight, Check, Radio, Loader2, Network, PictureInPicture2,
  Timer, Download, Gauge, Image as ImageIcon, Subtitles, Upload, RotateCcw, Repeat,
  Star, Lock, User, Search, Video, LogOut, Folder, ExternalLink, MonitorPlay
} from 'lucide-react';
import Hls from 'hls.js';

const App = () => {
  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const hlsRef = useRef(null);
  const previewVideoRef = useRef(null);
  const hlsPreviewRef = useRef(null);

  // --- ESTADOS BÁSICOS DE VIDEO ---
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState('00:00');
  const [duration, setDuration] = useState('00:00');
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showSkipIntro, setShowSkipIntro] = useState(false);
  const [videoTitle, setVideoTitle] = useState('Cargando video...');
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  
  // --- ESTADOS PARA EN VIVO Y CALIDADES ---
  const [isLive, setIsLive] = useState(false);
  const [qualities, setQualities] = useState([]);
  const [currentQuality, setCurrentQuality] = useState(-1);
  const [isHls, setIsHls] = useState(false);
  const [p2pEnabled, setP2pEnabled] = useState(false);
  const [videoSrc, setVideoSrc] = useState('');
  const [activeNativeUrl, setActiveNativeUrl] = useState('');

  // --- ESTADOS DE PREVISUALIZACIÓN (MINIATURAS) ---
  const [showPreview, setShowPreview] = useState(false);
  const [previewPos, setPreviewPos] = useState(0);
  const [previewTime, setPreviewTime] = useState(0);

  // --- ESTADOS DE SUBTÍTULOS ---
  const [subsEnabled, setSubsEnabled] = useState(false);
  const [currentSubText, setCurrentSubText] = useState('');
  const [subTracks, setSubTracks] = useState([]);
  const [activeSubIndex, setActiveSubIndex] = useState(0);
  
  const defaultSubConfig = {
    fontFamily: 'cursive', fontColor: '#ffffff', fontSize: 100, fontOpacity: 100,
    backgroundColor: '#000000', backgroundOpacity: 0, windowColor: '#000000',
    windowOpacity: 0, edgeStyle: 'shadow',
  };

  const [subConfig, setSubConfig] = useState(() => {
    const saved = localStorage.getItem('subConfig');
    return saved ? JSON.parse(saved) : defaultSubConfig;
  });

  // --- CONFIGURACIÓN PERSISTENTE DE USUARIO ---
  const [skipOffset, setSkipOffset] = useState(() => parseInt(localStorage.getItem('skipOffset') || '10'));
  const [playbackSpeed, setPlaybackSpeed] = useState(() => parseFloat(localStorage.getItem('playbackSpeed') || '1'));
  const [thumbnailsEnabled, setThumbnailsEnabled] = useState(localStorage.getItem('thumbnailsEnabled') === 'true');
  const [autoReplay, setAutoReplay] = useState(localStorage.getItem('autoReplay') === 'true');
  
  // --- ESTADOS VIP ---
  const [isVipLoggedIn, setIsVipLoggedIn] = useState(() => localStorage.getItem('vipLogged') === 'true');
  const [vipUser, setVipUser] = useState('');
  const [vipPass, setVipPass] = useState('');
  const [loginError, setLoginError] = useState(false);
  const [vipSearchQuery, setVipSearchQuery] = useState('');
  const [vipHistory, setVipHistory] = useState([]); 
  const [isSearchingVip, setIsSearchingVip] = useState(false);
  const [vipSearchError, setVipSearchError] = useState('');

  // --- ESTADOS DE UI (MENÚS) ---
  const [showSettings, setShowSettings] = useState(false);
  const [settingsMenu, setSettingsMenu] = useState('main');

  const timeToRestoreRef = useRef(null);
  const wasPlayingRef = useRef(false);
  const previewDebounceRef = useRef(null);
  const isDraggingRef = useRef(false);
  const lastUpdateRef = useRef(0);

  // --- OPTIMIZACIÓN: ATAJOS DE TECLADO ---
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName.toLowerCase() === 'input') return;
      const video = videoRef.current;
      if (!video) return;

      switch(e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'f':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'm':
          e.preventDefault();
          video.muted = !video.muted;
          setIsMuted(video.muted);
          break;
        case 'arrowright':
          e.preventDefault();
          handleSkip('forward');
          break;
        case 'arrowleft':
          e.preventDefault();
          handleSkip('backward');
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [skipOffset, hasError]);

  // 1. Efecto de Persistencia
  useEffect(() => {
    localStorage.setItem('skipOffset', skipOffset.toString());
    localStorage.setItem('playbackSpeed', playbackSpeed.toString());
    localStorage.setItem('thumbnailsEnabled', thumbnailsEnabled.toString());
    localStorage.setItem('subConfig', JSON.stringify(subConfig));
    localStorage.setItem('autoReplay', autoReplay.toString());
    if (videoRef.current) videoRef.current.playbackRate = playbackSpeed;
  }, [skipOffset, playbackSpeed, thumbnailsEnabled, subConfig, autoReplay]);

  // 2. Lógica de Subtítulos (Conversión e Inyección)
  const convertSRTtoVTT = (srtText) => {
    let vttText = srtText.replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, '$1.$2');
    if (!vttText.startsWith('WEBVTT')) vttText = 'WEBVTT\n\n' + vttText;
    return vttText;
  };

  const addSubTrack = (label, content, isSrt = false) => {
    const finalContent = isSrt ? convertSRTtoVTT(content) : content;
    const newTrack = { label, content: finalContent };
    setSubTracks(prev => [...prev, newTrack]);
    setActiveSubIndex(subTracks.length);
    setSubsEnabled(true);
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !subsEnabled || subTracks.length === 0) {
      setCurrentSubText('');
      return;
    }
    const track = subTracks[activeSubIndex];
    if (!track) return;

    const vttBlob = new Blob([track.content], { type: 'text/vtt' });
    const vttUrl = URL.createObjectURL(vttBlob);
    
    const trackElement = document.createElement('track');
    trackElement.kind = 'metadata';
    trackElement.src = vttUrl;
    trackElement.default = true;
    video.appendChild(trackElement);

    const onCueChange = (event) => {
      const activeCues = event.target.track.activeCues;
      setCurrentSubText(activeCues && activeCues.length > 0 ? activeCues[0].text : '');
    };

    trackElement.addEventListener('cuechange', onCueChange);
    return () => {
      trackElement.removeEventListener('cuechange', onCueChange);
      if (video.contains(trackElement)) video.removeChild(trackElement);
      URL.revokeObjectURL(vttUrl);
    };
  }, [subsEnabled, activeSubIndex, subTracks, videoSrc, activeNativeUrl]);

  // 3. Inicialización del Video
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlFromGoIndex = params.get('url');
    const titleFromGoIndex = params.get('title');
    const url1080 = params.get('url1080');
    const url720 = params.get('url720');
    const url480 = params.get('url480');

    if (urlFromGoIndex || url1080 || url720 || url480) {
      const initialUrl = urlFromGoIndex || url1080 || url720 || url480;
      setVideoSrc(initialUrl);
      setVideoTitle(titleFromGoIndex || 'Video cargado');
      
      const realQualities = [];
      if (url1080) realQualities.push({ index: 1080, height: 1080, url: url1080 });
      if (url720) realQualities.push({ index: 720, height: 720, url: url720 });
      if (url480) realQualities.push({ index: 480, height: 480, url: url480 });
      
      if (realQualities.length > 0) {
        setQualities(realQualities);
        setCurrentQuality(realQualities[0].index);
      }
    } else {
      // ESTADO LIMPIO: Sin video de prueba.
      setVideoSrc('');
      setVideoTitle('Esperando video...');
    }
  }, []);

  // 4. Configuración HLS y Fallback Inteligente
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoSrc) return;

    setIsLive(false); 
    setHasError(false);
    setIsBuffering(true);
    setProgress(0);
    setCurrentTime('00:00');

    const isM3U8 = videoSrc.includes('.m3u8') || videoSrc.includes(':m3u8');
    setIsHls(isM3U8);

    if (isM3U8 && Hls.isSupported()) {
      const hlsConfig = {
        enableWorker: true,
        startFragPrefetch: true,
        maxBufferLength: 60,
        maxMaxBufferLength: 600,
        maxBufferSize: 60 * 1000 * 1000,
        appendErrorMaxRetry: 5,
        fragLoadingTimeOut: 20000,
        manifestLoadingTimeOut: 20000,
        lowLatencyMode: false,
        capLevelToPlayerSize: true
      };

      if (p2pEnabled) hlsConfig.liveSyncDurationCount = 7;

      const hls = new Hls(hlsConfig);
      hlsRef.current = hls;
      hls.loadSource(videoSrc);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (event, data) => {
        const uniqueQualities = [];
        const seen = new Set();
        data.levels.forEach((l, index) => {
          if (!seen.has(l.height)) {
            seen.add(l.height);
            uniqueQualities.push({ index: index, height: l.height });
          }
        });
        setQualities(uniqueQualities.sort((a, b) => b.height - a.height));
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (event, data) => setCurrentQuality(data.level));
      
      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          console.warn("Error fatal en HLS (" + data.type + "). Aplicando fallback a archivo directo...");
          hls.destroy();
          setIsHls(false);
          if (activeNativeUrl) {
            setVideoSrc(activeNativeUrl);
          } else {
            setHasError(true);
          }
        }
      });
    } else {
      setActiveNativeUrl(videoSrc);
      requestAnimationFrame(() => {
        if (videoRef.current) videoRef.current.load();
      });
    }

    return () => {
      if (hlsRef.current) hlsRef.current.destroy();
      if (hlsPreviewRef.current) hlsPreviewRef.current.destroy();
    };
  }, [videoSrc, p2pEnabled]);

  // 5. Manejo de visibilidad de controles
  useEffect(() => {
    const handleMouseMove = () => {
      setShowControls(true);
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
      if (isPlaying && !showSettings) {
        controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 3000);
      }
    };
    const playerElement = playerRef.current;
    if (playerElement) {
      playerElement.addEventListener('mousemove', handleMouseMove);
      playerElement.addEventListener('mouseleave', () => { if (isPlaying && !showSettings) setShowControls(false); });
    }
    return () => playerElement && playerElement.removeEventListener('mousemove', handleMouseMove);
  }, [isPlaying, showSettings]);

  // --- MANEJADORES DE EVENTOS DEL REPRODUCTOR ---

  const formatTime = (seconds) => {
    if (isNaN(seconds) || seconds === Infinity) return '00:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;

    const now = Date.now();
    if (now - lastUpdateRef.current < 250 && !video.paused) return;
    lastUpdateRef.current = now;

    if (video.duration === Infinity) {
      setIsLive(true);
      setCurrentTime('EN VIVO');
      setProgress(100);
    } else {
      setCurrentTime(formatTime(video.currentTime));
      setProgress((video.currentTime / video.duration) * 100 || 0);
      setShowSkipIntro(video.currentTime > 10 && video.currentTime < 25);
    }
  };

  const handleLoadStart = () => setIsBuffering(true);
  const handleLoadedData = () => setIsBuffering(false);
  const handleStalled = () => { if (!videoRef.current?.paused) setIsBuffering(true); };

  const handleLoadedMetadata = () => {
    if (videoRef.current.duration === Infinity) setIsLive(true);
    else setDuration(formatTime(videoRef.current.duration));
    
    videoRef.current.playbackRate = playbackSpeed;

    if (timeToRestoreRef.current !== null) {
      videoRef.current.currentTime = timeToRestoreRef.current;
    }
  };

  const handleCanPlay = () => {
    setIsBuffering(false);
    if (timeToRestoreRef.current !== null) {
      if (wasPlayingRef.current) {
        const playPromise = videoRef.current.play();
        if (playPromise !== undefined) playPromise.catch(() => { setIsPlaying(false); });
      }
      timeToRestoreRef.current = null;
    }
  };

  const handleError = (e) => {
    console.warn("Error en el elemento video:", e);
    setHasError(true);
    setIsPlaying(false);
    setIsBuffering(false);
  };

  const pauseVideo = () => {
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const togglePlay = () => {
    if (hasError || (!activeNativeUrl && !isHls)) return;
    if (videoRef.current.paused) {
      setIsBuffering(true);
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.then(() => {
          setIsPlaying(true);
          setIsBuffering(false);
        }).catch((error) => {
          console.error("Error al reproducir:", error);
          setIsPlaying(false);
          setIsBuffering(false);
        });
      }
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleDoubleClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX < rect.width / 3) handleSkip('backward');
    else if (clickX > (rect.width / 3) * 2) handleSkip('forward');
    else toggleFullscreen();
  };

  const handlePointerDown = (e) => {
    if (isLive || !videoRef.current || isNaN(videoRef.current.duration)) return;
    isDraggingRef.current = true;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const time = (x / rect.width) * videoRef.current.duration;
    
    videoRef.current.currentTime = time;
    setCurrentTime(formatTime(time));
    setProgress((time / videoRef.current.duration) * 100);
    setIsBuffering(true);
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const handleSkip = (direction) => {
    if (videoRef.current && !isNaN(videoRef.current.duration)) {
      const newTime = videoRef.current.currentTime + (direction === 'forward' ? skipOffset : -skipOffset);
      videoRef.current.currentTime = newTime;
      setCurrentTime(formatTime(newTime));
      setProgress((newTime / videoRef.current.duration) * 100);
      setIsBuffering(true);
    }
  };

  const changeQuality = (qualityLevel) => {
    if (isHls && hlsRef.current) {
      hlsRef.current.currentLevel = qualityLevel;
      setCurrentQuality(qualityLevel);
    } else {
      const selected = qualities.find(q => q.index === qualityLevel);
      if (selected && selected.url !== activeNativeUrl) {
        timeToRestoreRef.current = videoRef.current.currentTime;
        wasPlayingRef.current = !videoRef.current.paused;
        setCurrentQuality(qualityLevel);
        setActiveNativeUrl(selected.url);
        setIsBuffering(true);
      }
    }
    setSettingsMenu('main');
    setShowSettings(false);
  };

  const handleProgressMouseEnter = () => {
    if (!thumbnailsEnabled) return;
    const previewVideo = previewVideoRef.current;
    if (!previewVideo || !videoSrc) return;

    if (isHls && !hlsPreviewRef.current) {
      const hlsPreview = new Hls({ 
        startLevel: 0, 
        autoLevelCapping: 0, 
        enableWorker: true, 
        maxBufferLength: 2, 
        maxMaxBufferLength: 2 
      });
      hlsPreviewRef.current = hlsPreview;
      hlsPreview.loadSource(videoSrc);
      hlsPreview.attachMedia(previewVideo);
    } else if (!isHls && previewVideo.src !== videoSrc) {
      previewVideo.src = videoSrc;
    }
  };

  const handleProgressMouseMove = (e) => {
    if (isLive || !videoRef.current || isNaN(videoRef.current.duration)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    let x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const time = (x / rect.width) * videoRef.current.duration;

    if (isDraggingRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(formatTime(time));
      setProgress((time / videoRef.current.duration) * 100);
    }

    if (!thumbnailsEnabled) return;

    setPreviewPos(x);
    setPreviewTime(time);
    setShowPreview(true);

    if (previewDebounceRef.current) clearTimeout(previewDebounceRef.current);
    previewDebounceRef.current = setTimeout(() => {
      const pVideo = previewVideoRef.current;
      if (pVideo && Math.abs(pVideo.currentTime - time) > 1) {
        pVideo.currentTime = time;
      }
    }, 350);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) playerRef.current?.requestFullscreen().catch(() => {});
    else document.exitFullscreen();
    setIsFullscreen(!document.fullscreenElement);
  };

  const togglePiP = async () => {
    try {
      if (videoRef.current !== document.pictureInPictureElement) await videoRef.current.requestPictureInPicture();
      else await document.exitPictureInPicture();
    } catch (e) { console.error(e); }
  };

  const handleDownload = () => {
    const url = isHls ? videoSrc : activeNativeUrl;
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${videoTitle}.mp4`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target.result;
      addSubTrack(file.name, content, file.name.toLowerCase().endsWith('.srt'));
    };
    reader.readAsText(file);
    setShowSettings(false);
  };

  // --- MANEJADORES VIP ---
  const formatSize = (bytes) => {
    if (!bytes || isNaN(bytes)) return '';
    const b = parseInt(bytes, 10);
    if (b === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(b) / Math.log(k));
    return parseFloat((b / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleVipLogin = (e) => {
    e.preventDefault();
    if (vipUser === 'Addictiverse' && vipPass === 'JF-CORP') {
      setIsVipLoggedIn(true);
      setLoginError(false);
      localStorage.setItem('vipLogged', 'true');
    } else {
      setLoginError(true);
    }
  };

  const handleVipSearch = async (e) => {
    e.preventDefault();
    if (!vipSearchQuery.trim()) return;
    
    setIsSearchingVip(true);
    setVipHistory([]);
    setVipSearchError('');
    
    try {
      const response = await fetch('https://animesoy.net/0:search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: vipSearchQuery })
      });
      
      if (!response.ok) throw new Error("Error en la respuesta del servidor");
      const data = await response.json();
      
      const rawFiles = data?.data?.files || data?.files || data?.data || [];
      const foundFiles = Array.isArray(rawFiles) ? rawFiles : [];

      const validFiles = foundFiles.filter(f => 
        f.name && (
          f.mimeType === 'application/vnd.google-apps.folder' || 
          f.mimeType?.includes('video') || 
          f.name.match(/\.(mp4|mkv|avi|webm)$/i)
        )
      ).map(f => {
        const driveOrder = f.drive_order !== undefined ? f.drive_order : 0;
        return { 
          id: f.id,
          name: f.name, 
          drive_order: driveOrder,
          isFolder: f.mimeType === 'application/vnd.google-apps.folder',
          urlDirect: `https://animesoy.net/${driveOrder}:direct?id=${f.id}`,
          sizeFormatted: formatSize(f.size)
        };
      });

      if (validFiles.length === 0) setVipSearchError("No se encontraron resultados.");
      setVipHistory([{ title: `Búsqueda: ${vipSearchQuery}`, items: validFiles }]);
    } catch (error) {
      console.error("Error buscando en GoIndex:", error);
      setVipSearchError("Error de conexión con el servidor. Verifica los CORS o la red.");
    } finally {
      setIsSearchingVip(false);
    }
  };

  const fetchFolderContents = async (folder) => {
    setIsSearchingVip(true);
    setVipSearchError('');
    try {
      const pathRes = await fetch(`https://animesoy.net/${folder.drive_order}:id2path`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: folder.id })
      });
      
      if (!pathRes.ok) throw new Error("Error obteniendo la ruta");
      let pathStr = await pathRes.text();
      if (!pathStr.endsWith('/')) pathStr += '/';

      const listRes = await fetch(`https://animesoy.net/${folder.drive_order}:${encodeURI(pathStr)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page_index: 0 })
      });
      
      if (!listRes.ok) throw new Error("Error obteniendo contenido de carpeta");
      const listData = await listRes.json();
      
      const rawFiles = listData?.data?.files || listData?.files || [];
      const validFiles = rawFiles.filter(f => 
        f.name && (f.mimeType === 'application/vnd.google-apps.folder' || f.mimeType?.includes('video') || f.name.match(/\.(mp4|mkv|avi|webm)$/i))
      );

      validFiles.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

      const mappedFiles = validFiles.map(f => ({
        id: f.id,
        name: f.name,
        drive_order: folder.drive_order,
        isFolder: f.mimeType === 'application/vnd.google-apps.folder',
        urlDirect: `https://animesoy.net/${folder.drive_order}:direct?id=${f.id}`,
        sizeFormatted: formatSize(f.size)
      }));

      setVipHistory(prev => [...prev, { title: folder.name, items: mappedFiles }]);
    } catch (error) {
      console.error("Error cargando carpeta:", error);
      setVipSearchError("Error al cargar la carpeta.");
    } finally {
      setIsSearchingVip(false);
    }
  };

  const handleVipItemClick = (item) => {
    if (item.isFolder) fetchFolderContents(item);
    else playVipVideo(item);
  };

  const playVipVideo = (videoObj) => {
    setVideoTitle(videoObj.name);
    setQualities([]);
    setCurrentQuality(-1);
    
    // Reproducir usando el enlace directo del archivo real (sin M3U8)
    setIsHls(false); 
    setVideoSrc(videoObj.urlDirect); 
    setActiveNativeUrl(videoObj.urlDirect); 
    
    setIsBuffering(true);
    setHasError(false);
    setSettingsMenu('main');
    setShowSettings(false);
    
    // Forzamos el autoplay explícitamente al seleccionar del VIP
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.play().catch(e => console.warn("Autoplay bloqueado por el navegador:", e));
      }
    }, 500);
  };

  // --- ESTILOS DE SUBTÍTULOS ---
  const getSubStyle = () => {
    const edge = subConfig.edgeStyle;
    let shadow = 'none';
    if (edge === 'shadow') shadow = '2px 2px 4px rgba(0,0,0,0.9), 0px 0px 4px rgba(0,0,0,0.6)';
    if (edge === 'raised') shadow = '1px 1px 0px #222, 2px 2px 0px #000';
    if (edge === 'depressed') shadow = '-1px -1px 0px #222, 1px 1px 0px #000';
    if (edge === 'outline') shadow = '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000, 0px 0px 4px rgba(0,0,0,0.8)';

    const hexToRgba = (hex, op) => {
      const r = parseInt(hex.slice(1,3), 16);
      const g = parseInt(hex.slice(3,5), 16);
      const b = parseInt(hex.slice(5,7), 16);
      return `rgba(${r}, ${g}, ${b}, ${op/100})`;
    };

    return {
      fontFamily: subConfig.fontFamily,
      color: hexToRgba(subConfig.fontColor, subConfig.fontOpacity),
      fontSize: `${(subConfig.fontSize / 100) * 1.5}rem`,
      backgroundColor: hexToRgba(subConfig.backgroundColor, subConfig.backgroundOpacity),
      textShadow: shadow,
      lineHeight: '1.4',
      padding: '0.2em 0.5em',
      borderRadius: '4px',
    };
  };

  const SubStyleMenu = () => (
    <div className="flex flex-col py-1 max-h-[60vh] overflow-y-auto custom-scrollbar text-xs">
      <button onClick={() => setSettingsMenu('subs')} className="px-4 py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold sticky top-0 bg-black/95 z-10 backdrop-blur-md">
        <ArrowLeft size={16} /> Estilo de Subtítulos
      </button>

      <div className="px-4 py-2 mt-1 text-gray-400 font-bold uppercase tracking-wider border-l-2 border-green-500 md:border-blue-500 ml-2 mb-1">Texto</div>
      
      <div className="px-4 mb-3">
        <div className="flex justify-between mb-1 text-gray-300"><span>Tamaño</span> <span>{subConfig.fontSize}%</span></div>
        <input type="range" min="50" max="250" step="10" value={subConfig.fontSize} onChange={(e) => setSubConfig({...subConfig, fontSize: parseInt(e.target.value)})} className="w-full accent-green-500 md:accent-blue-500 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer" />
      </div>

      <div className="px-4 mb-3">
        <div className="flex justify-between mb-1 text-gray-300"><span>Opacidad del Texto</span> <span>{subConfig.fontOpacity}%</span></div>
        <input type="range" min="0" max="100" step="10" value={subConfig.fontOpacity} onChange={(e) => setSubConfig({...subConfig, fontOpacity: parseInt(e.target.value)})} className="w-full accent-green-500 md:accent-blue-500 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer" />
      </div>

      <div className="px-4 mb-3">
        <span className="block mb-2 text-gray-300">Fuente</span>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: 'Sans-Serif', val: 'sans-serif' },
            { label: 'Serif', val: 'serif' },
            { label: 'Monospace', val: 'monospace' },
            { label: 'Cursive', val: 'cursive' }
          ].map(f => (
            <button key={f.val} onClick={() => setSubConfig({...subConfig, fontFamily: f.val})} className={`p-1.5 rounded border transition-colors ${subConfig.fontFamily === f.val ? 'bg-green-500/20 md:bg-blue-500/20 border-green-500 md:border-blue-500 text-green-300 md:text-blue-300' : 'border-white/10 hover:bg-white/10'}`} style={{fontFamily: f.val}}>{f.label}</button>
          ))}
        </div>
      </div>

      <div className="px-4 mb-4">
        <span className="block mb-2 text-gray-300">Color de Texto</span>
        <div className="flex flex-wrap gap-2">
          {['#ffffff', '#ffff00', '#00ff00', '#00ffff', '#ff00ff', '#ff0000', '#cccccc', '#000000'].map(c => (
            <button key={c} onClick={() => setSubConfig({...subConfig, fontColor: c})} className={`w-6 h-6 rounded-full border-2 transition-transform shadow-md ${subConfig.fontColor === c ? 'scale-125 border-white' : 'border-white/20 hover:scale-110'}`} style={{backgroundColor: c}} />
          ))}
        </div>
      </div>

      <div className="px-4 py-2 mt-2 text-gray-400 font-bold uppercase tracking-wider border-l-2 border-green-500 md:border-blue-500 ml-2 mb-1 border-t border-white/5 pt-3">Fondo y Efectos</div>

      <div className="px-4 mb-3">
        <span className="block mb-2 text-gray-300">Efecto de Borde</span>
        <select 
          value={subConfig.edgeStyle} 
          onChange={(e) => setSubConfig({...subConfig, edgeStyle: e.target.value})}
          className="w-full bg-black/50 border border-white/20 rounded p-2 text-white outline-none focus:border-green-500 md:focus:border-blue-500 cursor-pointer"
        >
          <option value="none">Ninguno</option>
          <option value="shadow">Sombra Paralela</option>
          <option value="outline">Contorno Fuerte</option>
          <option value="raised">Relieve</option>
          <option value="depressed">Hundido</option>
        </select>
      </div>

      <div className="px-4 mb-3">
        <div className="flex justify-between mb-1 text-gray-300"><span>Opacidad del Fondo</span> <span>{subConfig.backgroundOpacity}%</span></div>
        <input type="range" min="0" max="100" step="10" value={subConfig.backgroundOpacity} onChange={(e) => setSubConfig({...subConfig, backgroundOpacity: parseInt(e.target.value)})} className="w-full accent-green-500 md:accent-blue-500 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer" />
      </div>

      <div className="px-4 mb-2">
        <span className="block mb-2 text-gray-300">Color de Fondo</span>
        <div className="flex flex-wrap gap-2">
          {['#000000', '#ffffff', '#ff0000', '#0000ff', '#008000', '#808080'].map(c => (
            <button key={c} onClick={() => setSubConfig({...subConfig, backgroundColor: c})} className={`w-6 h-6 rounded-full border-2 transition-transform shadow-md ${subConfig.backgroundColor === c ? 'scale-125 border-white' : 'border-white/20 hover:scale-110'}`} style={{backgroundColor: c}} />
          ))}
        </div>
      </div>

      <button onClick={() => setSubConfig(defaultSubConfig)} className="mx-4 mt-6 mb-4 p-2.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 rounded-lg flex items-center justify-center gap-2 transition-colors font-bold">
        <RotateCcw size={14}/> Restablecer Valores
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-0 md:p-4 font-sans text-white overflow-hidden">
      <div ref={playerRef} className="relative w-full h-screen md:h-auto md:max-w-6xl md:aspect-video bg-black md:rounded-2xl overflow-hidden shadow-2xl shadow-green-900/20 md:shadow-blue-900/20 group flex items-center justify-center">
        
        {/* --- VIDEO --- */}
        <video
          ref={videoRef}
          src={!isHls ? activeNativeUrl : undefined}
          autoPlay
          className={`w-full h-full object-contain cursor-pointer transition-opacity duration-300 ${isBuffering && progress === 0 ? 'opacity-0' : 'opacity-100'}`}
          preload="metadata"
          fetchpriority="high"
          playsInline
          loop={autoReplay}
          onTimeUpdate={handleTimeUpdate}
          onLoadStart={handleLoadStart}
          onLoadedMetadata={handleLoadedMetadata}
          onLoadedData={handleLoadedData}
          onWaiting={() => setIsBuffering(true)}
          onPlaying={() => { setIsBuffering(false); setIsPlaying(true); }}
          onCanPlay={handleCanPlay}
          onCanPlayThrough={() => setIsBuffering(false)}
          onStalled={handleStalled}
          onEnded={() => { if(!autoReplay) setIsPlaying(false); }}
          onError={handleError}
          onClick={() => { if(!showSettings) togglePlay(); setShowSettings(false); }}
          onDoubleClick={handleDoubleClick}
        />

        {/* --- RENDERIZADOR DE SUBTÍTULOS --- */}
        {subsEnabled && currentSubText && (
          <div className="absolute bottom-[14%] left-0 right-0 flex justify-center pointer-events-none px-4 z-10"
                style={{ backgroundColor: `rgba(0,0,0,${subConfig.windowOpacity/100})` }}>
            <span style={getSubStyle()} dangerouslySetInnerHTML={{ __html: currentSubText.replace(/\n/g, '<br/>') }} />
          </div>
        )}

        {/* --- OVERLAYS ESTADOS (Cargando / Pausa) --- */}
        {isBuffering && !hasError && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
            <div className="bg-black/50 rounded-full p-4 backdrop-blur-sm">
              <Loader2 size={48} className="text-white/90 animate-spin" />
            </div>
          </div>
        )}
        {!isPlaying && !hasError && !isBuffering && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
            <div className="bg-black/50 rounded-full p-4 backdrop-blur-sm transition-transform transform scale-100 hover:scale-110">
              <PlayCircle size={64} className="text-white/80" />
            </div>
          </div>
        )}

        {/* --- BARRA SUPERIOR --- */}
        <div className={`absolute top-0 left-0 right-0 p-6 bg-gradient-to-b from-black/90 to-transparent transition-opacity duration-500 z-20 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-4">
              <button className="p-2 hover:bg-white/20 rounded-full transition-colors" onClick={() => window.history.back()}><ArrowLeft size={24} /></button>
              <h2 className="text-xl font-bold tracking-wide truncate">{videoTitle}</h2>
            </div>
            {isLive && <div className="bg-red-600/80 backdrop-blur px-3 py-1 rounded-md flex items-center gap-2 font-bold text-sm uppercase shadow-[0_0_10px_rgba(220,38,38,0.5)]"><Radio size={16} className="animate-pulse" /> En Vivo</div>}
          </div>
        </div>

        {/* --- SALTAR INTRO --- */}
        {!isLive && (
          <button onClick={() => { videoRef.current.currentTime += 85; setIsBuffering(true); }} className={`absolute bottom-24 right-8 z-30 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white px-5 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-all duration-300 ${showSkipIntro && showControls ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0 pointer-events-none'}`}>
            <SkipForward size={18} /> Saltar Intro
          </button>
        )}

        {/* --- PANEL DE AJUSTES --- */}
        {showSettings && (
          <div className="absolute bottom-24 right-6 w-72 bg-black/90 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden z-40 text-white shadow-2xl transition-all duration-300">
            {settingsMenu === 'main' && (
              <div className="flex flex-col py-2">
                <button onClick={() => qualities.length > 1 ? setSettingsMenu('quality') : null} className={`px-4 py-3 flex items-center justify-between transition-colors ${qualities.length > 1 ? 'hover:bg-white/10 cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}>
                  <div className="flex items-center gap-3"><Monitor size={18} /> Calidad</div>
                  <div className="flex items-center gap-1 text-sm text-gray-400">
                    {currentQuality === -1 ? 'Auto' : `${qualities.find(q => q.index === currentQuality)?.height || currentQuality}p`} 
                    {qualities.length > 1 && <ChevronRight size={16} />}
                  </div>
                </button>
                <button onClick={() => setSettingsMenu('subs')} className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors">
                  <div className="flex items-center gap-3"><Subtitles size={18} /> Subtítulos</div>
                  <ChevronRight size={16}/>
                </button>
                <button onClick={() => setSettingsMenu('speed')} className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors">
                  <div className="flex items-center gap-3"><Gauge size={18} /> Velocidad</div>
                  <div className="flex items-center gap-1 text-sm text-gray-400">{playbackSpeed}x <ChevronRight size={16} /></div>
                </button>
                <button onClick={() => setSettingsMenu('skip')} className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors">
                  <div className="flex items-center gap-3"><Timer size={18} /> Salto</div>
                  <div className="flex items-center gap-1 text-sm text-gray-400">{skipOffset}s <ChevronRight size={16} /></div>
                </button>
                
                {/* NUEVO: BOTÓN REPRODUCTOR EXTERNO */}
                <button onClick={() => setSettingsMenu('external')} className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors">
                  <div className="flex items-center gap-3"><MonitorPlay size={18} /> Reprod. Externo</div>
                  <ChevronRight size={16} />
                </button>

                <div className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors border-t border-white/5 mt-1 pt-3">
                  <div className="flex items-center gap-3"><ImageIcon size={18} className={thumbnailsEnabled ? "text-green-400 md:text-blue-400" : "text-gray-400"} /> <span>Miniaturas</span></div>
                  <button onClick={() => setThumbnailsEnabled(!thumbnailsEnabled)} className={`w-10 h-5 rounded-full relative transition-colors ${thumbnailsEnabled ? 'bg-green-500 md:bg-blue-500' : 'bg-gray-600'}`}>
                    <span className={`absolute top-[2px] left-[2px] w-4 h-4 bg-white rounded-full transition-transform ${thumbnailsEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
                <div className="px-4 py-3 flex items-center justify-between mt-1">
                  <div className="flex items-center gap-3"><Network size={18} className={p2pEnabled ? "text-green-400 md:text-blue-400" : "text-gray-400"} /> <span>Red P2P</span></div>
                  <button onClick={() => setP2pEnabled(!p2pEnabled)} className={`w-10 h-5 rounded-full relative transition-colors ${p2pEnabled ? 'bg-green-500 md:bg-blue-500' : 'bg-gray-600'}`}>
                    <span className={`absolute top-[2px] left-[2px] w-4 h-4 bg-white rounded-full transition-transform ${p2pEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
                <div className="px-4 py-3 flex items-center justify-between border-t border-white/5 mt-1 pt-3">
                  <div className="flex items-center gap-3"><Repeat size={18} className={autoReplay ? "text-green-400 md:text-blue-400" : "text-gray-400"} /> <span>Autoplay (Bucle)</span></div>
                  <button onClick={() => setAutoReplay(!autoReplay)} className={`w-10 h-5 rounded-full relative transition-colors ${autoReplay ? 'bg-green-500 md:bg-blue-500' : 'bg-gray-600'}`}>
                    <span className={`absolute top-[2px] left-[2px] w-4 h-4 bg-white rounded-full transition-transform ${autoReplay ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                </div>
                {/* BOTÓN ZONA VIP */}
                <button onClick={() => setSettingsMenu('vip')} className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors border-t border-white/5 mt-1 pt-3">
                  <div className="flex items-center gap-3 text-yellow-400 font-bold"><Star size={18} className="fill-yellow-400" /> Zona VIP</div>
                  <ChevronRight size={16} className="text-yellow-400"/>
                </button>
              </div>
            )}

            {settingsMenu === 'quality' && (
              <div className="flex flex-col py-2 max-h-64 overflow-y-auto custom-scrollbar">
                <button onClick={() => setSettingsMenu('main')} className="px-4 py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold"><ArrowLeft size={18} /> Atrás</button>
                {isHls && (
                  <button onClick={() => changeQuality(-1)} className="px-4 py-3 hover:bg-white/10 flex items-center justify-between">
                    <span>Automático</span> {currentQuality === -1 && <Check size={18} className="text-green-400 md:text-blue-400"/>}
                  </button>
                )}
                {qualities.map((q) => (
                  <button key={q.index} onClick={() => changeQuality(q.index)} className="px-4 py-3 hover:bg-white/10 flex items-center justify-between">
                    <span>{q.height}p</span> {currentQuality === q.index && <Check size={18} className="text-green-400 md:text-blue-400"/>}
                  </button>
                ))}
              </div>
            )}

            {settingsMenu === 'subs' && (
              <div className="flex flex-col py-1 max-h-64 overflow-y-auto custom-scrollbar">
                <button onClick={() => setSettingsMenu('main')} className="px-4 py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold"><ArrowLeft size={16} /> Subtítulos</button>
                <div className="py-2">
                  <button onClick={() => { setSubsEnabled(false); setShowSettings(false); }} className={`w-full px-4 py-2 hover:bg-white/10 flex justify-between items-center text-sm ${!subsEnabled ? 'text-green-400 md:text-blue-400' : ''}`}>Desactivados {!subsEnabled && <Check size={14}/>}</button>
                  {subTracks.map((track, i) => (
                    <button key={i} onClick={() => { setSubsEnabled(true); setActiveSubIndex(i); setSettingsMenu('main'); }} className={`w-full px-4 py-2 hover:bg-white/10 flex justify-between items-center text-sm ${subsEnabled && activeSubIndex === i ? 'text-green-400 md:text-blue-400' : ''}`}>{track.label} {subsEnabled && activeSubIndex === i && <Check size={14}/>}</button>
                  ))}
                </div>
                <div className="border-t border-white/10 p-2 flex flex-col gap-1">
                  <label className="flex items-center gap-2 p-2 hover:bg-white/10 rounded cursor-pointer text-xs"><Upload size={14}/> Cargar archivo local (.srt/.vtt)<input type="file" accept=".srt,.vtt" onChange={handleFileUpload} className="hidden" /></label>
                  <button onClick={() => setSettingsMenu('sub-style')} className="flex items-center gap-2 p-2 hover:bg-white/10 rounded text-xs text-left font-bold text-green-300 md:text-blue-300"><Settings size={14}/> Configurar estilo visual</button>
                </div>
              </div>
            )}

            {settingsMenu === 'sub-style' && <SubStyleMenu />}

            {settingsMenu === 'speed' && (
              <div className="flex flex-col py-2 max-h-64 overflow-y-auto custom-scrollbar">
                <button onClick={() => setSettingsMenu('main')} className="px-4 py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold"><ArrowLeft size={18} /> Atrás</button>
                {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
                  <button key={s} onClick={() => { setPlaybackSpeed(s); setSettingsMenu('main'); }} className="px-4 py-3 hover:bg-white/10 flex items-center justify-between">
                    <span>{s}x</span> {playbackSpeed === s && <Check size={18} className="text-green-400 md:text-blue-400"/>}
                  </button>
                ))}
              </div>
            )}

            {settingsMenu === 'skip' && (
              <div className="flex flex-col py-2 max-h-64 overflow-y-auto custom-scrollbar">
                <button onClick={() => setSettingsMenu('main')} className="px-4 py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold"><ArrowLeft size={18} /> Atrás</button>
                {[5, 10, 15, 30].map((s) => (
                  <button key={s} onClick={() => { setSkipOffset(s); setSettingsMenu('main'); }} className="px-4 py-3 hover:bg-white/10 flex items-center justify-between">
                    <span>{s} segundos</span> {skipOffset === s && <Check size={18} className="text-green-400 md:text-blue-400"/>}
                  </button>
                ))}
              </div>
            )}

            {/* MENÚ REPRODUCTORES EXTERNOS */}
            {settingsMenu === 'external' && (() => {
              const currentUrl = isHls ? videoSrc : activeNativeUrl;
              const safeUrl = currentUrl || '';
              // Limpiamos el esquema http/https para los intents de Android
              const urlWithoutScheme = safeUrl.replace(/^https?:\/\//, '');

              return (
                <div className="flex flex-col py-1 max-h-[70vh] overflow-y-auto custom-scrollbar">
                  <button onClick={() => setSettingsMenu('main')} className="px-4 py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold sticky top-0 bg-black/95 z-10 backdrop-blur-md">
                    <ArrowLeft size={16} /> Reprod. Externo
                  </button>

                  <div className="px-4 py-2 mt-1 text-gray-400 font-bold uppercase tracking-wider border-l-2 border-green-500 md:border-blue-500 ml-2 mb-1">PC / Mac</div>
                  <a href={`vlc://${safeUrl}`} onClick={pauseVideo} className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-sm">VLC Player <ExternalLink size={14}/></a>
                  <a href={`mpv://${safeUrl}`} onClick={pauseVideo} className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-sm">MPV <ExternalLink size={14}/></a>
                  <a href={`potplayer://${safeUrl}`} onClick={pauseVideo} className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-sm">PotPlayer <ExternalLink size={14}/></a>
                  <a href={`iina://weblink?url=${safeUrl}`} onClick={pauseVideo} className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-sm">IINA (Mac) <ExternalLink size={14}/></a>

                  <div className="px-4 py-2 mt-2 text-gray-400 font-bold uppercase tracking-wider border-l-2 border-green-500 md:border-blue-500 ml-2 mb-1 border-t border-white/5 pt-3">Móvil (Android / iOS)</div>
                  <a href={`intent://${urlWithoutScheme}#Intent;package=org.videolan.vlc;type=video/*;scheme=https;end`} onClick={pauseVideo} className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-sm">VLC (Android) <ExternalLink size={14}/></a>
                  <a href={`vlc-x-callback://x-callback-url/stream?url=${encodeURIComponent(safeUrl)}`} onClick={pauseVideo} className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-sm">VLC (iOS) <ExternalLink size={14}/></a>
                  <a href={`intent://${urlWithoutScheme}#Intent;package=com.mxtech.videoplayer.ad;type=video/*;scheme=https;end`} onClick={pauseVideo} className="px-4 py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-sm">MX Player (Android) <ExternalLink size={14}/></a>
                </div>
              );
            })()}

            {settingsMenu === 'vip' && (
              <div className="flex flex-col py-2 max-h-[70vh] overflow-y-auto custom-scrollbar">
                <button onClick={() => {
                  if (vipHistory.length > 1) {
                    setVipHistory(prev => prev.slice(0, -1)); // Volver atrás en las carpetas
                  } else {
                    setSettingsMenu('main'); // Volver al menú principal
                  }
                }} className="px-4 py-3 hover:bg-white/10 flex items-center justify-between border-b border-white/10 font-bold sticky top-0 bg-black/95 z-10 backdrop-blur-md">
                  <div className="flex items-center gap-2 max-w-[80%]">
                    <ArrowLeft size={18} className="shrink-0" /> 
                    <span className="truncate">{vipHistory.length > 1 ? vipHistory[vipHistory.length - 1].title : 'Zona VIP'}</span>
                  </div>
                  {isVipLoggedIn && <LogOut size={16} onClick={(e) => { e.stopPropagation(); setIsVipLoggedIn(false); setVipHistory([]); localStorage.removeItem('vipLogged'); }} className="text-red-400 hover:text-red-300 transition-colors shrink-0" title="Cerrar Sesión" />}
                </button>

                {!isVipLoggedIn ? (
                  <form onSubmit={handleVipLogin} className="p-4 flex flex-col gap-3">
                    <p className="text-xs text-gray-400 mb-2 text-center">Acceso exclusivo a la biblioteca de películas, series y animes.</p>
                    <div className="relative">
                      <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                      <input type="text" placeholder="Usuario" value={vipUser} onChange={e=>setVipUser(e.target.value)} className="w-full bg-white/10 border border-white/20 rounded pl-9 pr-3 py-2 text-sm text-white outline-none focus:border-yellow-500 transition-colors" />
                    </div>
                    <div className="relative">
                      <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                      <input type="password" placeholder="Contraseña" value={vipPass} onChange={e=>setVipPass(e.target.value)} className="w-full bg-white/10 border border-white/20 rounded pl-9 pr-3 py-2 text-sm text-white outline-none focus:border-yellow-500 transition-colors" />
                    </div>
                    {loginError && <span className="text-red-400 text-xs text-center font-bold">Credenciales incorrectas.</span>}
                    <button type="submit" className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2 rounded transition-colors mt-2">Iniciar Sesión</button>
                  </form>
                ) : (
                  <div className="flex flex-col">
                    <form onSubmit={handleVipSearch} className="p-3 sticky top-12 bg-black/95 z-10 border-b border-white/5">
                      <div className="relative flex items-center">
                        <input type="text" placeholder="Buscar películas, series o animes..." value={vipSearchQuery} onChange={e=>setVipSearchQuery(e.target.value)} className="w-full bg-white/10 border border-white/20 rounded-l pl-3 pr-3 py-2 text-sm text-white outline-none focus:border-yellow-500 transition-colors" />
                        <button type="submit" disabled={isSearchingVip} className="bg-yellow-500 hover:bg-yellow-600 text-black px-3 py-2 rounded-r transition-colors flex items-center justify-center">
                          {isSearchingVip ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                        </button>
                      </div>
                      {vipSearchError && <p className="text-red-400 text-xs mt-2 text-center">{vipSearchError}</p>}
                    </form>
                    
                    <div className="flex flex-col p-2 gap-1">
                      {vipHistory.length === 0 && !isSearchingVip && !vipSearchError && (
                        <p className="text-gray-400 text-xs text-center py-4">Realiza una búsqueda para ver resultados.</p>
                      )}
                      
                      {/* Renderizado de la lista actual (búsqueda o carpeta interior) */}
                      {vipHistory.length > 0 && vipHistory[vipHistory.length - 1].items.map((res, i) => (
                        <button key={i} onClick={() => handleVipItemClick(res)} className="text-left px-3 py-2 hover:bg-white/10 rounded flex items-center gap-3 transition-colors group">
                          {res.isFolder ? (
                            <Folder size={20} className="text-yellow-500 shrink-0" />
                          ) : (
                            <Video size={20} className="text-blue-400 group-hover:text-blue-300 shrink-0" />
                          )}
                          <div className="flex flex-col flex-1 min-w-0">
                            <span className="text-xs break-words line-clamp-2 text-gray-200 group-hover:text-white leading-tight">{res.name}</span>
                            {res.sizeFormatted && !res.isFolder && <span className="text-[10px] text-gray-500 font-medium mt-0.5">{res.sizeFormatted}</span>}
                          </div>
                          {res.isFolder && <ChevronRight size={14} className="text-gray-500 group-hover:text-white shrink-0" />}
                        </button>
                      ))}
                      
                      {vipHistory.length > 0 && vipHistory[vipHistory.length - 1].items.length === 0 && (
                        <p className="text-gray-400 text-xs text-center py-4">Carpeta vacía o sin archivos compatibles.</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* --- CONTROLES INFERIORES --- */}
        <div className={`absolute bottom-0 left-0 right-0 px-4 md:px-6 pb-4 md:pb-6 pt-24 bg-gradient-to-t from-black/90 via-black/60 to-transparent transition-opacity duration-500 z-20 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
          <div 
            className={`relative py-3 mb-1 -mt-3 ${isLive ? 'cursor-default opacity-50' : 'cursor-pointer group/progress'}`} 
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerMove={handleProgressMouseMove} 
            onPointerLeave={() => { handlePointerUp(); setShowPreview(false); }}
            onMouseEnter={handleProgressMouseEnter}
          >
            {/* El preview de Miniaturas */}
            {thumbnailsEnabled && !isLive && (
              <div className={`absolute bottom-full mb-0 transform -translate-x-1/2 flex flex-col items-center pointer-events-none z-50 transition-opacity duration-150 ${showPreview ? 'opacity-100' : 'opacity-0'}`} style={{ left: `${previewPos}px` }}>
                <div className="w-32 md:w-40 aspect-video bg-black rounded-lg border border-white/20 overflow-hidden shadow-2xl mb-1 flex items-center justify-center">
                  <video 
                    ref={previewVideoRef} 
                    className="w-full h-full object-cover" 
                    muted 
                    playsInline 
                    preload="metadata" 
                  />
                </div>
                <span className="bg-black/90 text-white text-xs px-2 py-1 rounded font-bold tracking-wider shadow-lg">{formatTime(previewTime)}</span>
              </div>
            )}
            
            <div className={`w-full h-[4px] bg-white/30 rounded-full overflow-hidden transition-all duration-300 ${!isLive && 'group-hover/progress:h-[6px]'}`}>
              <div className={`h-full relative transition-all duration-100 ${isLive ? 'bg-red-500' : 'bg-green-500 md:bg-blue-500'}`} style={{ width: `${progress}%` }}>
                {!isLive && <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-[0_0_10px_rgba(34,197,94,1)] md:shadow-[0_0_10px_rgba(59,130,246,1)] opacity-0 group-hover/progress:opacity-100 scale-75 group-hover/progress:scale-100 transition-transform"></div>}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-4 md:gap-6">
              <button onClick={togglePlay} className="hover:text-green-400 md:hover:text-blue-400 transition-colors drop-shadow-md">{isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" />}</button>
              
              {!isLive && (
                <div className="hidden sm:flex items-center gap-3">
                  <button onClick={() => handleSkip('backward')} className="hover:text-green-400 md:hover:text-blue-400 transition-colors"><Rewind size={20} /></button>
                  <button onClick={() => handleSkip('forward')} className="hover:text-green-400 md:hover:text-blue-400 transition-colors"><FastForward size={20} /></button>
                </div>
              )}
              
              <div className="flex items-center gap-2 group/volume hidden md:flex">
                <button onClick={() => { videoRef.current.muted = !isMuted; setIsMuted(!isMuted); }} className="hover:text-green-400 md:hover:text-blue-400">{isMuted || volume == 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}</button>
                <input type="range" min="0" max="1" step="0.05" value={isMuted ? 0 : volume} onChange={(e) => { videoRef.current.volume = e.target.value; setVolume(e.target.value); setIsMuted(false); }} className="w-0 opacity-0 group-hover/volume:w-20 group-hover/volume:opacity-100 transition-all duration-300 accent-green-500 md:accent-blue-500 h-1.5 cursor-pointer" />
              </div>

              <div className="text-xs md:text-sm font-medium tracking-wider text-gray-300 ml-2 drop-shadow-md">
                {isLive ? <span className="text-red-400 font-bold">EN VIVO</span> : <>{currentTime} <span className="text-gray-500 mx-1">/</span> {duration}</>}
              </div>
            </div>

            <div className="flex items-center gap-4 md:gap-5">
              <button onClick={() => setAutoReplay(!autoReplay)} className={`hover:text-green-400 md:hover:text-blue-400 transition-colors hidden sm:block ${autoReplay ? 'text-green-400 md:text-blue-400' : ''}`} title="Autoplay (Bucle)"><Repeat size={22} /></button>
              <button onClick={() => setSubsEnabled(!subsEnabled)} className={`p-1.5 rounded-lg transition-colors hidden sm:block ${subsEnabled ? 'text-green-400 md:text-blue-400 bg-green-500/20 md:bg-blue-500/20' : 'hover:bg-white/10 hover:text-green-300 md:hover:text-blue-300'}`} title="Subtítulos (CC)"><Subtitles size={22} /></button>
              <button onClick={handleDownload} title="Descargar video" className="hover:text-green-400 md:hover:text-blue-400 transition-colors hidden sm:block"><Download size={22} /></button>
              <button onClick={togglePiP} title="Picture in Picture" className="hover:text-green-400 md:hover:text-blue-400 transition-colors hidden sm:block"><PictureInPicture2 size={22} /></button>
              <button onClick={() => { setShowSettings(!showSettings); setSettingsMenu('main'); }} className={`hover:text-green-400 md:hover:text-blue-400 transition-colors hidden sm:block ${showSettings ? 'text-green-400 md:text-blue-400 rotate-90 transform duration-300' : ''}`}><Settings size={22} /></button>
              <button onClick={toggleFullscreen} className="hover:text-green-400 md:hover:text-blue-400 transition-colors">{isFullscreen ? <Minimize size={22} /> : <Maximize size={22} />}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;