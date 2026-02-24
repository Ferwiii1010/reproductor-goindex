import React, { useState, useRef, useEffect } from 'react';
import ReactPlayer from 'react-player';
import { 
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, 
  Settings, SkipForward, ArrowLeft, FastForward, Rewind, PlayCircle,
  Monitor, ChevronRight, Check, Radio, Loader2, Network, PictureInPicture2,
  Timer, Download, Gauge, Image as ImageIcon, Subtitles, Upload, RotateCcw, Repeat,
  Star, Lock, User, Search, Video, LogOut, Folder, ExternalLink, MonitorPlay, X, Sliders,
  Database, Languages, FileVideo, Sparkles, ShieldAlert
} from 'lucide-react';

const App = () => {
  const reactPlayerRef = useRef(null);
  const playerRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const previewVideoRef = useRef(null);
  const settingsScrollRef = useRef(null);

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
  
  // --- ESTADOS DE FUENTE ---
  const [currentProvider, setCurrentProvider] = useState('custom');
  const durationSecondsRef = useRef(0);
  const [isLive, setIsLive] = useState(false);
  const [activeNativeUrl, setActiveNativeUrl] = useState('');
  const [downloadUrl, setDownloadUrl] = useState(''); 

  // --- ESTADOS DE API KEY Y MODO EMBED (SAAS) ---
  const [isEmbedMode, setIsEmbedMode] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(true);
  const [authErrorMsg, setAuthErrorMsg] = useState('');

  // --- ESTADOS DE PREVISUALIZACIÓN ---
  const [showPreview, setShowPreview] = useState(false);
  const [previewPos, setPreviewPos] = useState(0);
  const [previewTime, setPreviewTime] = useState(0);

  // --- ESTADOS DE SUBTÍTULOS ---
  const [subsEnabled, setSubsEnabled] = useState(false);
  const [currentSubText, setCurrentSubText] = useState('');
  const [subTracks, setSubTracks] = useState([]);
  const [activeSubIndex, setActiveSubIndex] = useState(0);
  const [parsedCues, setParsedCues] = useState([]); 
  const [isFirstSubClick, setIsFirstSubClick] = useState(true);
  
  const hasPromptedTranslationRef = useRef(false);
  const [showTranslationPromptInfo, setShowTranslationPromptInfo] = useState(false);
  const [zipFiles, setZipFiles] = useState([]); 
  const SUB_GOINDEX_HOST = 'https://tu-goindex-de-subs.com'; 

  const defaultSubConfig = {
    fontFamily: 'sans-serif', fontColor: '#ffffff', fontSize: 100, fontOpacity: 100,
    backgroundColor: '#000000', backgroundOpacity: 0, windowColor: '#000000',
    windowOpacity: 0, edgeStyle: 'shadow',
  };

  const [subConfig, setSubConfig] = useState(() => {
    const saved = localStorage.getItem('subConfig');
    return saved ? JSON.parse(saved) : defaultSubConfig;
  });

  // --- ESTADOS DE BASE DE SUBTÍTULOS Y TRADUCTOR ---
  const [isSearchingSubs, setIsSearchingSubs] = useState(false);
  const [subSearchResults, setSubSearchResults] = useState([]);
  const [subSearchQuery, setSubSearchQuery] = useState('');
  const [subSearchError, setSubSearchError] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [translateProgress, setTranslateProgress] = useState(0);
  const [translateSourceLang, setTranslateSourceLang] = useState('auto');
  const [translateTargetLang, setTranslateTargetLang] = useState('es');

  const TRANSLATE_LANGUAGES = [
    { code: 'auto', name: 'Detectar automáticamente' }, { code: 'es', name: 'Español' }, { code: 'en', name: 'Inglés' },
    { code: 'fr', name: 'Francés' }, { code: 'pt', name: 'Portugués' }, { code: 'de', name: 'Alemán' },
    { code: 'it', name: 'Italiano' }, { code: 'ja', name: 'Japonés' }, { code: 'ko', name: 'Coreano' },
    { code: 'zh-CN', name: 'Chino' }, { code: 'ru', name: 'Ruso' }, { code: 'ar', name: 'Árabe' }, { code: 'hi', name: 'Hindi' },
  ];

  // --- ESTADOS DE AJUSTES DE IMAGEN Y PREFERENCIAS ---
  const [brightness, setBrightness] = useState(() => parseInt(localStorage.getItem('vid_brightness') || '100'));
  const [contrast, setContrast] = useState(() => parseInt(localStorage.getItem('vid_contrast') || '100'));
  const [saturation, setSaturation] = useState(() => parseInt(localStorage.getItem('vid_saturation') || '100'));
  const [hue, setHue] = useState(() => parseInt(localStorage.getItem('vid_hue') || '0'));
  const [blur, setBlur] = useState(() => parseInt(localStorage.getItem('vid_blur') || '0'));

  const [skipOffset, setSkipOffset] = useState(() => parseInt(localStorage.getItem('skipOffset') || '10'));
  const [playbackSpeed, setPlaybackSpeed] = useState(() => parseFloat(localStorage.getItem('playbackSpeed') || '1'));
  const [thumbnailsEnabled, setThumbnailsEnabled] = useState(localStorage.getItem('thumbnailsEnabled') === 'true');
  const [autoReplay, setAutoReplay] = useState(localStorage.getItem('autoReplay') === 'true');
  const [pauseEffectEnabled, setPauseEffectEnabled] = useState(() => localStorage.getItem('pauseEffectEnabled') !== 'false');
  
  // --- ESTADOS VIP ---
  const [isVipLoggedIn, setIsVipLoggedIn] = useState(() => localStorage.getItem('vipLogged') === 'true');
  const [vipUser, setVipUser] = useState('');
  const [vipPass, setVipPass] = useState('');
  const [loginError, setLoginError] = useState(false);
  const [vipSearchQuery, setVipSearchQuery] = useState('');
  const [vipHistory, setVipHistory] = useState([]); 
  const [isSearchingVip, setIsSearchingVip] = useState(false);
  const [vipSearchError, setVipSearchError] = useState('');
  const GOINDEX_HOSTS = ['https://animesoy.net', 'https://vip.animesoy.net'];

  const getAuthHeaders = () => ({
    'Content-Type': 'application/json',
    'Authorization': 'Basic ' + btoa('Addictiverse:JF-CORP')
  });

  // --- ESTADOS DE UI (MENÚS) ---
  const [showSettings, setShowSettings] = useState(false);
  const [settingsMenu, setSettingsMenu] = useState('main');
  const [customVideoUrl, setCustomVideoUrl] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const previewDebounceRef = useRef(null);
  const isDraggingRef = useRef(false);

  // Si es TikTok, dejamos que el iframe sea interactivo directamente
  const isInteractiveIframe = currentProvider === 'tiktok';

  // Efecto visual de pausa
  const isPauseEffectActive = !isPlaying && pauseEffectEnabled && settingsMenu !== 'image' && isAuthorized && !isInteractiveIframe;

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  // 1. Efectos de Persistencia
  useEffect(() => {
    localStorage.setItem('skipOffset', skipOffset.toString());
    localStorage.setItem('playbackSpeed', playbackSpeed.toString());
    localStorage.setItem('thumbnailsEnabled', thumbnailsEnabled.toString());
    localStorage.setItem('subConfig', JSON.stringify(subConfig));
    localStorage.setItem('autoReplay', autoReplay.toString());
    localStorage.setItem('pauseEffectEnabled', pauseEffectEnabled.toString());
  }, [skipOffset, playbackSpeed, thumbnailsEnabled, subConfig, autoReplay, pauseEffectEnabled]);

  useEffect(() => {
    localStorage.setItem('vid_brightness', brightness.toString());
    localStorage.setItem('vid_contrast', contrast.toString());
    localStorage.setItem('vid_saturation', saturation.toString());
    localStorage.setItem('vid_hue', hue.toString());
    localStorage.setItem('vid_blur', blur.toString());
  }, [brightness, contrast, saturation, hue, blur]);

  const resetImageSettings = () => {
    setBrightness(100); setContrast(100); setSaturation(100); setHue(0); setBlur(0);
  };

  useEffect(() => {
    if (showSettings && settingsScrollRef.current) settingsScrollRef.current.scrollTop = 0;
  }, [showSettings, settingsMenu]);

  // 2. Lógica de Subtítulos
  const convertSRTtoVTT = (srtText) => {
    let vttText = srtText.replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, '$1.$2');
    if (!vttText.startsWith('WEBVTT')) vttText = 'WEBVTT\n\n' + vttText;
    return vttText;
  };

  const convertASStoVTT = (assText) => {
    const lines = assText.split(/\r?\n/);
    let vttText = 'WEBVTT\n\n';
    let inEvents = false;
    let format = ['Layer', 'Start', 'End', 'Style', 'Name', 'MarginL', 'MarginR', 'MarginV', 'Effect', 'Text'];

    const formatTime = (timeStr) => {
      if (!timeStr) return '00:00:00.000';
      let [hms, ms] = timeStr.split('.');
      if (!ms) ms = '00';
      let parts = hms.split(':');
      let h = parts[0] ? parts[0].padStart(2, '0') : '00';
      let m = parts[1] ? parts[1].padStart(2, '0') : '00';
      let s = parts[2] ? parts[2].padStart(2, '0') : '00';
      ms = ms.padEnd(3, '0').substring(0, 3);
      return `${h}:${m}:${s}.${ms}`;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line === '[Events]') { inEvents = true; continue; }
      if (inEvents && line.startsWith('Format:')) { format = line.substring(7).split(',').map(s => s.trim()); continue; }
      if (inEvents && line.startsWith('Dialogue:')) {
        const payload = line.substring(9).trim();
        const limit = format.length - 1;
        const parts = [];
        let currentStr = payload;
        for (let j = 0; j < limit; j++) {
          const commaIdx = currentStr.indexOf(',');
          if (commaIdx === -1) break;
          parts.push(currentStr.substring(0, commaIdx));
          currentStr = currentStr.substring(commaIdx + 1);
        }
        parts.push(currentStr);
        const startIdx = format.indexOf('Start');
        const endIdx = format.indexOf('End');
        const textIdx = format.indexOf('Text');

        if (startIdx !== -1 && endIdx !== -1 && textIdx !== -1 && parts.length > textIdx) {
          const start = formatTime(parts[startIdx]);
          const end = formatTime(parts[endIdx]);
          let text = parts[textIdx];
          text = text.replace(/\{[^}]+\}/g, '').replace(/\\[Nn]/g, '\n');
          vttText += `${start} --> ${end}\n${text}\n\n`;
        }
      }
    }
    return vttText;
  };

  const addSubTrack = (label, content, ext = 'vtt') => {
    let finalContent = content;
    if (ext === 'srt') finalContent = convertSRTtoVTT(content);
    else if (ext === 'ass') finalContent = convertASStoVTT(content);
    
    setSubTracks(prev => [...prev, { label, content: finalContent }]);
    setActiveSubIndex(subTracks.length);
    setSubsEnabled(true);

    if (!hasPromptedTranslationRef.current) {
      hasPromptedTranslationRef.current = true;
      setShowTranslationPromptInfo(true);
      setShowSettings(true);
      setSettingsMenu('sub-translate');
    } else {
      setShowTranslationPromptInfo(false);
      setSettingsMenu('subs');
    }
  };

  const parseTimeToSeconds = (timeStr) => {
    const p = timeStr.split(':');
    if (p.length === 3) return parseInt(p[0], 10) * 3600 + parseInt(p[1], 10) * 60 + parseFloat(p[2].replace(',', '.'));
    if (p.length === 2) return parseInt(p[0], 10) * 60 + parseFloat(p[1].replace(',', '.'));
    return 0;
  };

  useEffect(() => {
    if (!subsEnabled || subTracks.length === 0 || !subTracks[activeSubIndex]) {
      setParsedCues([]); setCurrentSubText(''); return;
    }
    const content = subTracks[activeSubIndex].content;
    const cues = [];
    const blocks = content.split(/\r?\n\s*\r?\n/);
    blocks.forEach(block => {
      const lines = block.split(/\r?\n/);
      const timeLine = lines.find(l => l.includes('-->'));
      if (!timeLine) return;
      const [startStr, endStr] = timeLine.split('-->').map(s => s.trim());
      const text = lines.slice(lines.indexOf(timeLine) + 1).join('\n').replace(/<[^>]+>/g, '');
      cues.push({ start: parseTimeToSeconds(startStr), end: parseTimeToSeconds(endStr), text });
    });
    setParsedCues(cues);
  }, [subsEnabled, activeSubIndex, subTracks]);

  const syncSubtitles = (currentTimeInSeconds) => {
    if (!subsEnabled || parsedCues.length === 0) return;
    const activeCue = parsedCues.find(c => currentTimeInSeconds >= c.start && currentTimeInSeconds <= c.end);
    setCurrentSubText(activeCue ? activeCue.text : '');
  };

  // --- BÚSQUEDA Y TRADUCCIÓN DE SUBTÍTULOS ---
  const getCleanVideoName = (title) => title.replace(/\.(mp4|mkv|avi|webm|ts)$/i, '').trim();

  const openSubDatabase = () => {
    setSettingsMenu('sub-database');
    const cleanName = getCleanVideoName(videoTitle);
    if (cleanName && cleanName !== 'Cargando video...') {
      setSubSearchQuery(cleanName);
      searchRemoteSubtitles(cleanName);
    } else {
      setSubSearchQuery('');
      setSubSearchResults([]);
    }
  };

  const searchRemoteSubtitles = async (query) => {
    if (!query.trim()) return;
    setIsSearchingSubs(true);
    setSubSearchError('');
    setSubSearchResults([]);

    try {
      const response = await fetch(`${SUB_GOINDEX_HOST}/0:search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: query })
      });
      if (!response.ok) throw new Error("No se pudo conectar con la base de subs.");
      const data = await response.json();
      const rawFiles = data?.data?.files || data?.files || data?.data || [];
      const foundFiles = Array.isArray(rawFiles) ? rawFiles : [];

      const validSubs = foundFiles.filter(f => f.name && f.name.match(/\.(srt|vtt|ass)$/i)).map(f => ({
        id: f.id, name: f.name, drive_order: f.drive_order !== undefined ? f.drive_order : 0
      }));

      if (validSubs.length === 0) setSubSearchError("No se encontraron subtítulos para este video.");
      setSubSearchResults(validSubs);
    } catch (error) {
      setSubSearchError("Error al buscar en la base de datos.");
    } finally {
      setIsSearchingSubs(false);
    }
  };

  const handleSelectRemoteSub = async (sub) => {
    try {
      setIsSearchingSubs(true);
      const directUrl = `${SUB_GOINDEX_HOST}/${sub.drive_order}:direct?id=${sub.id}`;
      const res = await fetch(directUrl);
      if (!res.ok) throw new Error("Error descargando el subtítulo");
      const content = await res.text();
      addSubTrack(sub.name, content, sub.name.split('.').pop().toLowerCase());
    } catch (e) {
      setSubSearchError("Error al cargar el subtítulo seleccionado.");
    } finally {
      setIsSearchingSubs(false);
    }
  };

  const handleTranslateSubtitle = async () => {
    const currentTrack = subTracks[activeSubIndex];
    if (!currentTrack || !currentTrack.content) return;

    setIsTranslating(true);
    setTranslateProgress(0);

    try {
      const parts = currentTrack.content.split(/\r?\n\r?\n/);
      const cuesToTranslate = [];
      const reconstructedParts = [];

      parts.forEach((part, index) => {
        if (part.includes('-->')) {
          const lines = part.split(/\r?\n/);
          const timeIndex = lines.findIndex(l => l.includes('-->'));
          const textLines = lines.slice(timeIndex + 1).join(' ').trim();
          if (textLines) cuesToTranslate.push({ index, text: textLines });
          reconstructedParts.push(part);
        } else {
          reconstructedParts.push(part);
        }
      });

      const batchSize = 15; 
      for (let i = 0; i < cuesToTranslate.length; i += batchSize) {
        const batch = cuesToTranslate.slice(i, i + batchSize);
        const textToTranslate = batch.map(b => b.text).join('\n');
        
        try {
          const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${translateSourceLang}&tl=${translateTargetLang}&dt=t&q=${encodeURIComponent(textToTranslate)}`;
          const res = await fetch(url);
          if (!res.ok) throw new Error("Error en la respuesta de Google");
          const data = await res.json();
          let translatedText = '';
          if (data && data[0]) translatedText = data[0].map(item => item[0] || '').join('');

          const translatedLines = translatedText.split('\n');
          batch.forEach((b, idx) => {
            const originalLines = reconstructedParts[b.index].split(/\r?\n/);
            const timeIndex = originalLines.findIndex(l => l.includes('-->'));
            const translatedLine = translatedLines[idx] ? translatedLines[idx].trim() : b.text;
            reconstructedParts[b.index] = originalLines.slice(0, timeIndex + 1).join('\n') + '\n' + translatedLine;
          });
        } catch (e) { console.error("Error traduciendo un lote:", e); }
        
        let p = Math.round(((i + batchSize) / cuesToTranslate.length) * 100);
        setTranslateProgress(p > 100 ? 100 : p);
        await new Promise(r => setTimeout(r, 800)); 
      }

      const finalTranslatedContent = reconstructedParts.join('\n\n');
      const langName = TRANSLATE_LANGUAGES.find(l => l.code === translateTargetLang)?.name || translateTargetLang;
      addSubTrack(`${currentTrack.label} (${langName})`, finalTranslatedContent, false);
      setShowTranslationPromptInfo(false); 
      setSettingsMenu('subs'); 
    } catch (error) {
      console.error("Error fatal en el traductor:", error);
    } finally {
      setIsTranslating(false);
      setTranslateProgress(0);
    }
  };

  // --- TRADUCTOR DIRECTO DE GOOGLE DRIVE A GOINDEX (.MP4) ---
  const resolveDriveIdToGoIndex = async (id) => {
    const orders = [0, 1, 2, 3, 4, 5]; 
    for (const host of GOINDEX_HOSTS) {
      for (const order of orders) {
        try {
          const res = await fetch(`${host}/${order}:id2path`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ id })
          });
          if (res.ok) {
            const pathStr = await res.text();
            if (pathStr && pathStr.startsWith('/')) {
              const encodedPath = pathStr.split('/').map(segment => encodeURIComponent(segment)).join('/');
              return `${host}/${order}:${encodedPath}`;
            }
          }
        } catch (e) {
          // Continuar con el siguiente intento
        }
      }
    }
    return null;
  };

  // --- CARGA DESDE INPUT URL (Mejorada usando la API de ReactPlayer) ---
  const handleLoadCustomUrl = async (e) => {
    if (e) e.preventDefault();
    if (!customVideoUrl.trim()) return;

    const url = customVideoUrl.trim();
    setCustomVideoUrl(''); 
    setSettingsMenu('main'); 
    setShowSettings(false); 
    
    setVideoTitle("Procesando enlace...");
    setIsBuffering(true);
    setHasError(false);

    try {
      // 1. Usar el detector oficial de ReactPlayer primero (Cubre YT, Vimeo, SoundCloud, Twitch, etc.)
      if (ReactPlayer.canPlay(url)) {
        // Determinamos el proveedor para adaptar la UI (ej. permitir que Tiktok sea interactivo)
        let provider = 'custom';
        if (url.includes('youtube.com') || url.includes('youtu.be')) provider = 'youtube';
        else if (url.includes('tiktok.com')) provider = 'tiktok';
        else if (url.includes('vimeo.com')) provider = 'vimeo';

        probeAndLoadStream(url, `Enlace: ${provider}`, null, null, null, provider);
        return;
      }

      // 2. Si no es un enlace soportado nativamente por la librería, procesar Google Drive o directos
      const driveMatch = url.match(/(?:https?:\/\/)?(?:drive\.google\.com\/(?:file\/d\/|open\?id=|drive\/folders\/)|docs\.google\.com\/file\/d\/)([a-zA-Z0-9_-]{25,50})/i);
      if (driveMatch && driveMatch[1]) {
        setVideoTitle(`Convirtiendo enlace de Google Drive...`);
        const driveId = driveMatch[1];
        let finalUrl = await resolveDriveIdToGoIndex(driveId);
        
        // Fallback básico para Drive si no está en GoIndex
        if (!finalUrl) finalUrl = `https://drive.google.com/uc?export=download&id=${driveId}`;
        
        probeAndLoadStream(finalUrl, "Video en Drive", null, null, null, 'drive');
        return;
      }
      
      // 3. Fallback final (archivos .mp4 crudos, otros)
      setVideoTitle("Enlace extraído");
      probeAndLoadStream(url, "Enlace directo", null, null, null, 'custom');
      
    } catch (error) {
      showToast("Error de red al procesar el enlace.");
      setIsBuffering(false); setHasError(true);
    }
  };

  const handleCustomFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setThumbnailsEnabled(true);
    probeAndLoadStream(URL.createObjectURL(file), file.name.replace(/\.[^/.]+$/, ""), null, null, null, 'native');
    e.target.value = null;
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    
    if (ext === 'zip') {
      try {
        if (!window.JSZip) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
            script.onload = resolve;
            script.onerror = () => reject(new Error("No se pudo cargar JSZip"));
            document.head.appendChild(script);
          });
        }
        const zip = await window.JSZip().loadAsync(file);
        const validFiles = [];
        zip.forEach((relativePath, zipEntry) => {
          if (!zipEntry.dir && relativePath.match(/\.(srt|vtt|ass)$/i)) validFiles.push(zipEntry);
        });

        if (validFiles.length === 1) {
          const content = await validFiles[0].async('string');
          addSubTrack(validFiles[0].name, content, validFiles[0].name.split('.').pop().toLowerCase());
        } else if (validFiles.length > 1) {
          setZipFiles(validFiles);
          setSettingsMenu('sub-zip-select');
          setShowSettings(true);
        }
      } catch (error) { console.error("Error descomprimiendo ZIP:", error); }
    } else {
      const reader = new FileReader();
      reader.onload = (event) => addSubTrack(file.name, event.target.result, ext);
      reader.readAsText(file);
    }
    e.target.value = null;
  };

  // --- CARGA Y UNIFICACIÓN EN REACT PLAYER ---
  const probeAndLoadStream = async (url, title, host = null, driveId = null, driveOrder = null, providerType = 'custom') => {
    setVideoTitle(title);
    setActiveNativeUrl(''); 
    setIsBuffering(true); 
    setHasError(false);
    setSettingsMenu('main'); 
    setShowSettings(false); 
    setIsFirstSubClick(true);
    hasPromptedTranslationRef.current = false; 
    setShowTranslationPromptInfo(false);
    setSubTracks([]); 
    setActiveSubIndex(0); 
    setCurrentSubText(''); 
    setSubsEnabled(false);
    setCurrentProvider(providerType);

    let finalSrc = url;

    // Si es un ID de GoIndex, construimos la ruta m3u8 directamente
    if (host && driveId && driveOrder !== null) {
      finalSrc = `${host}/${driveOrder}:m3u8?id=${driveId}`;
    }

    setActiveNativeUrl(finalSrc);
    setIsPlaying(false);
    
    // Auto-reproducción inicial (Se evita en plataformas de terceros para prevenir bloqueo por políticas del navegador)
    setTimeout(() => {
      if (providerType === 'native' || providerType === 'drive' || providerType === 'custom') {
        setIsPlaying(true);
      } else {
        // En YouTube, Vimeo, etc., quitamos la pantalla de carga para que el usuario pueda darle a Play
        setIsBuffering(false);
      }
    }, 500);
  };

  useEffect(() => {
    const initPlayer = async () => {
      const params = new URLSearchParams(window.location.search);
      const mode = params.get('mode');
      const apiKey = params.get('apikey');
      const urlParam = params.get('url');
      const titleParam = params.get('title') || 'Video cargado';
      
      const subParam = params.get('sub');
      const subLangParam = params.get('subLang') || 'Subtítulos Externos';

      const loadExternalSubtitle = async () => {
        if (!subParam) return;
        try {
          const res = await fetch(subParam);
          if (res.ok) {
            const content = await res.text();
            const ext = subParam.split('?')[0].split('.').pop().toLowerCase() || 'vtt';
            hasPromptedTranslationRef.current = true; 
            addSubTrack(subLangParam, content, ext);
          }
        } catch (error) { console.warn("Error cargando el subtítulo externo:", error); }
      };

      const handleInitialization = async () => {
        if (urlParam) {
          setDownloadUrl(urlParam);
          
          if (ReactPlayer.canPlay(urlParam)) {
             let provider = 'custom';
             if (urlParam.includes('youtube') || urlParam.includes('youtu.be')) provider = 'youtube';
             probeAndLoadStream(urlParam, titleParam, null, null, null, provider);
          } else {
             // Lógica para links de drive embebidos
             const driveMatch = urlParam.match(/id=([a-zA-Z0-9_-]{25,50})/i);
             if (driveMatch && driveMatch[1]) {
               let finalUrl = await resolveDriveIdToGoIndex(driveMatch[1]);
               if (!finalUrl) finalUrl = urlParam;
               probeAndLoadStream(finalUrl, titleParam, null, null, null, 'drive');
             } else {
               probeAndLoadStream(urlParam, titleParam, null, null, null, 'custom');
             }
          }
          await loadExternalSubtitle(); 
        }
      };

      if (mode === 'embed') {
        setIsEmbedMode(true);
        if (!apiKey) {
          setIsAuthorized(false); setAuthErrorMsg('API Key requerida para instanciar el reproductor.'); return;
        }
        const validKeys = ['TEST-KEY-123', 'CLIENT-PREMIUM-001', 'ADDICTIVERSE-TEST'];
        if (validKeys.includes(apiKey)) {
          setIsAuthorized(true);
          await handleInitialization();
        } else {
          setIsAuthorized(false); setAuthErrorMsg('Licencia API inválida o dominio no autorizado.');
        }
      } else {
        setIsAuthorized(true);
        await handleInitialization();
      }
    };
    initPlayer();
  }, []);

  const triggerControlsActivity = () => {
    if (!isAuthorized) return; 
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (isPlaying && !showSettings) controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 3500);
  };

  useEffect(() => { triggerControlsActivity(); }, [isPlaying, showSettings]);

  const toggleMute = () => {
    setIsMuted(prev => !prev);
    triggerControlsActivity();
  };

  const changeVolume = (delta) => {
    setVolume(prev => {
      const newVol = Math.max(0, Math.min(1, parseFloat(prev) + delta));
      setIsMuted(newVol === 0);
      return newVol;
    });
    triggerControlsActivity();
  };

  const changeSpeed = (dir) => {
    const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
    setPlaybackSpeed(prev => {
      const i = speeds.indexOf(prev);
      let nI = i + dir;
      if (nI < 0) nI = 0; if (nI >= speeds.length) nI = speeds.length - 1;
      return speeds[nI];
    });
    triggerControlsActivity();
  };

  const handleSubtitlesToggle = () => {
    if (isFirstSubClick) {
      setIsFirstSubClick(false); setShowSettings(true); setSettingsMenu('subs');
    } else setSubsEnabled(prev => !prev);
  };

  const formatTime = (seconds) => {
    if (isNaN(seconds) || seconds === Infinity) return '00:00';
    const m = Math.floor(seconds / 60); const s = Math.floor(seconds % 60);
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handlePlayerError = async (e) => {
    console.warn("ReactPlayer Error detectado:", e);
    setIsBuffering(false);
    setHasError(true);
    setIsPlaying(false);
    showToast("Error al cargar el medio. Es posible que el propietario restrinja su reproducción externa.");
  };

  const pauseVideo = () => setIsPlaying(false);

  const togglePlay = () => {
    if (hasError || !activeNativeUrl || !isAuthorized) return;
    setIsPlaying(!isPlaying);
    triggerControlsActivity();
  };

  const handleDoubleClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX < rect.width / 3) handleSkip('backward');
    else if (clickX > (rect.width / 3) * 2) handleSkip('forward');
    else toggleFullscreen();
  };

  const handlePointerDown = (e) => {
    if (isLive || !isAuthorized) return;
    const d = durationSecondsRef.current || 1;
    if (isNaN(d) || d === 0) return;
    
    isDraggingRef.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const time = (x / rect.width) * d;
    
    if (reactPlayerRef.current) {
      reactPlayerRef.current.seekTo(time, 'seconds');
    }
    setCurrentTime(formatTime(time)); 
    setProgress((time / d) * 100);
  };

  const handlePointerUp = () => isDraggingRef.current = false;

  const handleSkip = (direction) => {
    let currentT = 0; let d = 1;
    
    if (reactPlayerRef.current) {
      currentT = reactPlayerRef.current.getCurrentTime() || 0;
      d = durationSecondsRef.current || 1;
    } 

    if (!isNaN(d)) {
      const newTime = Math.max(0, Math.min(currentT + (direction === 'forward' ? skipOffset : -skipOffset), d));
      if (reactPlayerRef.current) {
         reactPlayerRef.current.seekTo(newTime, 'seconds');
      }
      
      setCurrentTime(formatTime(newTime)); 
      setProgress((newTime / d) * 100);
      syncSubtitles(newTime);
      triggerControlsActivity();
    }
  };

  const handleProgressMouseEnter = () => {
    if (!thumbnailsEnabled || !activeNativeUrl || !previewVideoRef.current) return;
    if (previewVideoRef.current.src !== activeNativeUrl) {
      previewVideoRef.current.src = activeNativeUrl;
    }
  };

  const handleProgressMouseMove = (e) => {
    if (isLive || !isAuthorized) return;
    const d = durationSecondsRef.current || 1;
    if (isNaN(d) || d === 0) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    let x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const time = (x / rect.width) * d;

    if (isDraggingRef.current) {
      if (reactPlayerRef.current) {
        reactPlayerRef.current.seekTo(time, 'seconds');
      }
      setCurrentTime(formatTime(time)); 
      setProgress((time / d) * 100);
    }

    setPreviewPos(x); setPreviewTime(time); setShowPreview(true);
    
    if (!thumbnailsEnabled) return;
    if (previewDebounceRef.current) clearTimeout(previewDebounceRef.current);
    previewDebounceRef.current = setTimeout(() => {
      if (previewVideoRef.current && Math.abs(previewVideoRef.current.currentTime - time) > 1) {
        previewVideoRef.current.currentTime = time;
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
      const internalPlayer = reactPlayerRef.current?.getInternalPlayer();
      if (internalPlayer && internalPlayer.requestPictureInPicture) {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture();
        } else {
          await internalPlayer.requestPictureInPicture();
        }
      } else {
        showToast("PiP no soportado en este navegador o con este enlace.");
      }
    } catch (e) { 
      console.error("Error al iniciar PiP:", e); 
      showToast("Error al intentar abrir Picture-in-Picture.");
    }
  };

  const handleDownload = () => {
    const urlToDownload = downloadUrl || activeNativeUrl;
    if (!urlToDownload || currentProvider === 'youtube' || currentProvider === 'vimeo' || currentProvider === 'tiktok') {
      showToast("Descarga no disponible para este enlace.");
      return;
    }
    const a = document.createElement('a'); a.href = urlToDownload; a.download = videoTitle; a.target = "_blank"; 
    document.body.appendChild(a); a.click(); document.body.removeChild(a); triggerControlsActivity();
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isAuthorized) return; 
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      let handled = true;
      switch (e.key.toLowerCase()) {
        case ' ': case 'k': togglePlay(); break;
        case 'm': toggleMute(); triggerControlsActivity(); break;
        case 'f': toggleFullscreen(); triggerControlsActivity(); break;
        case 'c': handleSubtitlesToggle(); triggerControlsActivity(); break;
        case 'i': togglePiP(); triggerControlsActivity(); break;
        case 'l': case 'arrowright': handleSkip('forward'); break;
        case 'j': case 'arrowleft': handleSkip('backward'); break;
        case 'arrowup': changeVolume(0.05); break;
        case 'arrowdown': changeVolume(-0.05); break;
        case '>': case '.': changeSpeed(1); break;
        case '<': case ',': changeSpeed(-1); break;
        case 's': setShowSettings(prev => !prev); if (!showSettings) setSettingsMenu('main'); triggerControlsActivity(); break;
        case 'o': if(!isEmbedMode) { setShowSettings(true); setSettingsMenu('load-video'); triggerControlsActivity(); } break;
        case 'd': handleDownload(); triggerControlsActivity(); break;
        case 'r': setAutoReplay(prev => !prev); triggerControlsActivity(); break;
        case 'p': setPauseEffectEnabled(prev => !prev); triggerControlsActivity(); break;
        case 'v': setShowSettings(true); setSettingsMenu('speed'); triggerControlsActivity(); break;
        case 'x': setShowSettings(true); setSettingsMenu('skip'); triggerControlsActivity(); break;
        case 'a': setShowSettings(true); setSettingsMenu('image'); triggerControlsActivity(); break;
        case 'e': if(!isEmbedMode) { setShowSettings(true); setSettingsMenu('external'); triggerControlsActivity(); } break;
        case 't': setThumbnailsEnabled(prev => !prev); triggerControlsActivity(); break;
        case 'z': if(!isEmbedMode) { setShowSettings(true); setSettingsMenu('vip'); triggerControlsActivity(); } break;
        default: handled = false; break;
      }
      if (handled) e.preventDefault();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isMuted, skipOffset, subsEnabled, showSettings, isFirstSubClick, activeNativeUrl, isAuthorized]);

  // --- ZONA VIP ---
  const formatSize = (bytes) => {
    if (!bytes || isNaN(bytes)) return '';
    const b = parseInt(bytes, 10); if (b === 0) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(b) / Math.log(1024));
    return parseFloat((b / Math.pow(1024, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleVipLogin = (e) => {
    e.preventDefault();
    if (vipUser === 'Addictiverse' && vipPass === 'JF-CORP') { setIsVipLoggedIn(true); setLoginError(false); localStorage.setItem('vipLogged', 'true'); }
    else setLoginError(true);
  };

  const handleVipSearch = async (e) => {
    e.preventDefault(); if (!vipSearchQuery.trim()) return;
    setIsSearchingVip(true); setVipHistory([]); setVipSearchError('');
    try {
      const searchPromises = GOINDEX_HOSTS.map(async (host) => {
        try {
          const response = await fetch(`${host}/0:search`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ q: vipSearchQuery }) });
          if (!response.ok) return [];
          const data = await response.json();
          const rawFiles = data?.data?.files || data?.files || data?.data || [];
          return (Array.isArray(rawFiles) ? rawFiles : []).map(f => ({ ...f, host }));
        } catch (err) { return []; }
      });
      const resultsArray = await Promise.all(searchPromises);
      const allFoundFiles = resultsArray.flat();

      const validFiles = allFoundFiles.filter(f => f.name && (f.mimeType === 'application/vnd.google-apps.folder' || f.mimeType?.includes('video') || f.name.match(/\.(mp4|mkv|avi|webm)$/i)))
      .map(f => {
        const driveOrder = f.drive_order !== undefined ? f.drive_order : 0;
        return { id: f.id, name: f.name, drive_order: driveOrder, host: f.host, isFolder: f.mimeType === 'application/vnd.google-apps.folder', urlDirect: `${f.host}/${driveOrder}:direct?id=${f.id}`, sizeFormatted: formatSize(f.size) };
      });
      if (validFiles.length === 0) setVipSearchError("No se encontraron resultados en ningún servidor.");
      setVipHistory([{ title: `Búsqueda: ${vipSearchQuery}`, items: validFiles }]);
    } catch (error) { setVipSearchError("Error al procesar la búsqueda en los servidores."); } finally { setIsSearchingVip(false); }
  };

  const fetchFolderContents = async (folder) => {
    setIsSearchingVip(true); setVipSearchError('');
    try {
      const host = folder.host || GOINDEX_HOSTS[0];
      const pathRes = await fetch(`${host}/${folder.drive_order}:id2path`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ id: folder.id }) });
      if (!pathRes.ok) throw new Error("Error obteniendo la ruta");
      let pathStr = await pathRes.text(); if (!pathStr.endsWith('/')) pathStr += '/';

      const listRes = await fetch(`${host}/${folder.drive_order}:${encodeURI(pathStr)}`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ page_index: 0 }) });
      if (!listRes.ok) throw new Error("Error obteniendo contenido de carpeta");
      const listData = await listRes.json();
      
      const rawFiles = listData?.data?.files || listData?.files || [];
      const validFiles = rawFiles.filter(f => f.name && (f.mimeType === 'application/vnd.google-apps.folder' || f.mimeType?.includes('video') || f.name.match(/\.(mp4|mkv|avi|webm)$/i)));
      validFiles.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

      const mappedFiles = validFiles.map(f => {
        let realUrl = '';
        if (f.mimeType !== 'application/vnd.google-apps.folder') {
           const fileFullPath = pathStr + f.name;
           const encodedPath = fileFullPath.split('/').map(segment => encodeURIComponent(segment)).join('/');
           realUrl = `${host}/${folder.drive_order}:${encodedPath}`;
        }
        return { id: f.id, name: f.name, drive_order: folder.drive_order, host: host, isFolder: f.mimeType === 'application/vnd.google-apps.folder', urlDirect: `${host}/${folder.drive_order}:direct?id=${f.id}`, urlReal: realUrl, sizeFormatted: formatSize(f.size) };
      });
      setVipHistory(prev => [...prev, { title: folder.name, items: mappedFiles }]);
    } catch (error) { setVipSearchError("Error al cargar la carpeta."); } finally { setIsSearchingVip(false); }
  };

  const handleVipItemClick = (item) => {
    if (item.isFolder) fetchFolderContents(item);
    else {
      const host = item.host || GOINDEX_HOSTS[0];
      if (item.urlReal) setDownloadUrl(item.urlReal);
      else {
        setDownloadUrl(''); 
        if (item.id && item.drive_order !== undefined) {
          fetch(`${host}/${item.drive_order}:id2path`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ id: item.id }) })
          .then(res => res.text()).then(pathStr => {
            const encodedPath = pathStr.split('/').map(segment => encodeURIComponent(segment)).join('/');
            setDownloadUrl(`${host}/${item.drive_order}:${encodedPath}`);
          }).catch(err => console.error("Error obteniendo ruta directa", err));
        }
      }
      probeAndLoadStream(item.urlDirect, item.name, host, item.id, item.drive_order, 'native');
    }
  };

  // --- SUB MENÚS VISUALES ---
  const getSubStyle = () => {
    const edge = subConfig.edgeStyle;
    let shadow = 'none';
    if (edge === 'shadow') shadow = '2px 2px 4px rgba(0,0,0,0.9), 0px 0px 4px rgba(0,0,0,0.6)';
    if (edge === 'raised') shadow = '1px 1px 0px #222, 2px 2px 0px #000';
    if (edge === 'depressed') shadow = '-1px -1px 0px #222, 1px 1px 0px #000';
    if (edge === 'outline') shadow = '-1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000, 0px 0px 4px rgba(0,0,0,0.8)';
    const hexToRgba = (hex, op) => {
      const r = parseInt(hex.slice(1,3), 16), g = parseInt(hex.slice(3,5), 16), b = parseInt(hex.slice(5,7), 16);
      return `rgba(${r}, ${g}, ${b}, ${op/100})`;
    };
    return {
      fontFamily: subConfig.fontFamily, color: hexToRgba(subConfig.fontColor, subConfig.fontOpacity), fontSize: `${(subConfig.fontSize / 100) * 1.5}rem`,
      backgroundColor: hexToRgba(subConfig.backgroundColor, subConfig.backgroundOpacity), textShadow: shadow, lineHeight: '1.4', padding: '0.2em 0.5em', borderRadius: '4px',
    };
  };

  const SubStyleMenu = () => (
    <div className="flex flex-col py-1 md:max-h-[60vh] max-h-[75vh] overflow-y-auto custom-scrollbar text-xs md:text-sm">
      <button onClick={() => setSettingsMenu('subs')} className="px-3 py-2 md:px-4 md:py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold sticky top-0 bg-black/95 z-10 backdrop-blur-md"><ArrowLeft className="w-4 h-4 md:w-4 md:h-4" /> Estilo de Subtítulos</button>
      <div className="px-3 md:px-4 py-2 mt-1 text-gray-400 font-bold uppercase tracking-wider border-l-2 border-blue-500 ml-2 mb-1">Texto</div>
      <div className="px-3 md:px-4 mb-3"><div className="flex justify-between mb-1 text-gray-300"><span>Tamaño</span> <span>{subConfig.fontSize}%</span></div><input type="range" min="50" max="250" step="10" value={subConfig.fontSize} onChange={(e) => setSubConfig({...subConfig, fontSize: parseInt(e.target.value)})} className="w-full accent-blue-500 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer" /></div>
      <div className="px-3 md:px-4 mb-3"><div className="flex justify-between mb-1 text-gray-300"><span>Opacidad del Texto</span> <span>{subConfig.fontOpacity}%</span></div><input type="range" min="0" max="100" step="10" value={subConfig.fontOpacity} onChange={(e) => setSubConfig({...subConfig, fontOpacity: parseInt(e.target.value)})} className="w-full accent-blue-500 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer" /></div>
      <div className="px-3 md:px-4 mb-3"><span className="block mb-2 text-gray-300">Fuente</span><div className="grid grid-cols-2 gap-2">{[{ label: 'Sans-Serif', val: 'sans-serif' }, { label: 'Serif', val: 'serif' }, { label: 'Monospace', val: 'monospace' }, { label: 'Cursive', val: 'cursive' }].map(f => (<button key={f.val} onClick={() => setSubConfig({...subConfig, fontFamily: f.val})} className={`p-1.5 md:p-2 rounded border transition-colors ${subConfig.fontFamily === f.val ? 'bg-blue-500/20 border-blue-500 text-blue-300' : 'border-white/10 hover:bg-white/10'}`} style={{fontFamily: f.val}}>{f.label}</button>))}</div></div>
      <div className="px-3 md:px-4 mb-4"><span className="block mb-2 text-gray-300">Color de Texto</span><div className="flex flex-wrap gap-2 md:gap-3">{['#ffffff', '#ffff00', '#00ff00', '#00ffff', '#ff00ff', '#ff0000', '#cccccc', '#000000'].map(c => (<button key={c} onClick={() => setSubConfig({...subConfig, fontColor: c})} className={`w-6 h-6 rounded-full border-2 transition-transform shadow-md ${subConfig.fontColor === c ? 'scale-125 border-white' : 'border-white/20 hover:scale-110'}`} style={{backgroundColor: c}} />))}</div></div>
      <div className="px-3 md:px-4 py-2 mt-2 text-gray-400 font-bold uppercase tracking-wider border-l-2 border-blue-500 ml-2 mb-1 border-t border-white/5 pt-3">Fondo y Efectos</div>
      <div className="px-3 md:px-4 mb-3"><span className="block mb-2 text-gray-300">Efecto de Borde</span><select value={subConfig.edgeStyle} onChange={(e) => setSubConfig({...subConfig, edgeStyle: e.target.value})} className="w-full bg-black/50 border border-white/20 rounded p-2 text-white outline-none focus:border-blue-500 cursor-pointer"><option value="none">Ninguno</option><option value="shadow">Sombra Paralela</option><option value="outline">Contorno Fuerte</option><option value="raised">Relieve</option><option value="depressed">Hundido</option></select></div>
      <div className="px-3 md:px-4 mb-3"><div className="flex justify-between mb-1 text-gray-300"><span>Opacidad del Fondo</span> <span>{subConfig.backgroundOpacity}%</span></div><input type="range" min="0" max="100" step="10" value={subConfig.backgroundOpacity} onChange={(e) => setSubConfig({...subConfig, backgroundOpacity: parseInt(e.target.value)})} className="w-full accent-blue-500 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer" /></div>
      <div className="px-3 md:px-4 mb-2"><span className="block mb-2 text-gray-300">Color de Fondo</span><div className="flex flex-wrap gap-2 md:gap-3">{['#000000', '#ffffff', '#ff0000', '#0000ff', '#008000', '#808080'].map(c => (<button key={c} onClick={() => setSubConfig({...subConfig, backgroundColor: c})} className={`w-6 h-6 rounded-full border-2 transition-transform shadow-md ${subConfig.backgroundColor === c ? 'scale-125 border-white' : 'border-white/20 hover:scale-110'}`} style={{backgroundColor: c}} />))}</div></div>
      <button onClick={() => setSubConfig(defaultSubConfig)} className="mx-3 md:mx-4 mt-6 mb-8 md:mb-4 p-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20 rounded-lg flex items-center justify-center gap-2 transition-colors font-bold"><RotateCcw className="w-4 h-4 md:w-4 md:h-4"/> Restablecer Valores</button>
    </div>
  );

  return (
    <div 
      className="min-h-screen bg-black md:bg-gray-950 flex flex-col md:items-center justify-center p-0 md:p-4 font-sans text-white overflow-hidden"
      onMouseMove={triggerControlsActivity}
      onMouseLeave={() => { if (isPlaying && !showSettings && !isInteractiveIframe) setShowControls(false); }}
    >
      <style>
        {`
          .custom-scrollbar::-webkit-scrollbar { width: 6px; }
          .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.05); border-radius: 8px; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.2); border-radius: 8px; }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.4); }
        `}
      </style>
      
      {/* NOTIFICACIONES TOAST */}
      {toastMsg && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/80 text-white px-5 py-2.5 rounded-full backdrop-blur-md border border-white/20 z-[100] text-[10px] md:text-sm font-bold shadow-2xl transition-all animate-pulse text-center">
          {toastMsg}
        </div>
      )}

      <div ref={playerRef} className="relative w-full h-[100dvh] md:h-auto md:max-w-6xl md:aspect-video bg-black md:rounded-2xl overflow-hidden shadow-2xl md:shadow-blue-900/20 group flex items-center justify-center">
        
        {/* --- PANTALLA PROTECTORA SAAS --- */}
        {!isAuthorized && (
          <div className="absolute inset-0 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center z-[100] text-center p-6 border border-white/5">
            <ShieldAlert className="w-16 h-16 text-red-500 mb-4 animate-pulse" />
            <h1 className="text-2xl font-bold text-white mb-2">Acceso Denegado</h1>
            <p className="text-gray-400 text-sm max-w-md">{authErrorMsg}</p>
          </div>
        )}

        {isAuthorized && (
          <>
            {/* --- MOTOR ÚNICO: REACT-PLAYER --- */}
            <div className={`absolute inset-0 ${isInteractiveIframe ? '' : 'pointer-events-none'}`}>
              <ReactPlayer
                ref={reactPlayerRef}
                url={activeNativeUrl}
                playing={isPlaying}
                volume={volume}
                muted={isMuted}
                playbackRate={playbackSpeed}
                width="100%"
                height="100%"
                loop={autoReplay}
                playsinline={true}
                style={{ 
                  filter: `brightness(${isPauseEffectActive ? brightness + 10 : brightness}%) contrast(${isPauseEffectActive ? contrast + 15 : contrast}%) saturate(${isPauseEffectActive ? 35 : saturation}%) hue-rotate(${hue}deg) blur(${isPauseEffectActive ? blur + 5 : blur}px)`, 
                  transition: 'filter 0.2s ease-out' 
                }}
                
                config={{ 
                  youtube: { 
                    playerVars: { 
                      modestbranding: 1, 
                      rel: 0, 
                      playsinline: 1,
                      // La documentación oficial requiere un origen válido dinámico para la API de iFrame de YouTube
                      origin: 'https://rp.addictiverse.net' 
                    } 
                  }, 
                  vimeo: { 
                    playerOptions: { title: false, byline: false, playsinline: true, transparent: false, dnt: true } 
                  },
                  file: {
                    attributes: { crossOrigin: 'anonymous' }
                  }
                }}
                
                onReady={() => setIsBuffering(false)}
                onBuffer={() => setIsBuffering(true)}
                onBufferEnd={() => setIsBuffering(false)}
                onDuration={(d) => { 
                  if (d === Infinity) { setIsLive(true); setCurrentTime('EN VIVO'); }
                  else { setIsLive(false); setDuration(formatTime(d)); durationSecondsRef.current = d; }
                }}
                onProgress={({ playedSeconds }) => { 
                  if (!isLive) {
                    setCurrentTime(formatTime(playedSeconds)); 
                    setProgress((playedSeconds / durationSecondsRef.current) * 100); 
                    syncSubtitles(playedSeconds);
                    setShowSkipIntro(playedSeconds > 10 && playedSeconds < 25);
                    if (isFirstSubClick && playedSeconds > 60) setIsFirstSubClick(false);
                  }
                }}
                
                onPlay={() => { setIsPlaying(true); setIsBuffering(false); }}
                onPause={() => setIsPlaying(false)}
                onEnded={() => { if(!autoReplay) setIsPlaying(false); }}
                onError={handlePlayerError}
              />
            </div>

            {/* --- EFECTO DE LUZ / VIDRIO AL PAUSAR --- */}
            <div 
              className={`absolute inset-0 pointer-events-none z-[5] bg-gradient-to-tr from-white/10 via-transparent to-white/5 mix-blend-overlay transition-opacity duration-200 ease-out ${isPauseEffectActive ? 'opacity-100' : 'opacity-0'}`} 
              style={{ boxShadow: 'inset 0 0 80px rgba(255,255,255,0.15)' }} 
            />

            {/* --- CAPA DE INTERACCIÓN PRINCIPAL --- */}
            <div 
              className={`absolute inset-0 z-10 ${isInteractiveIframe ? 'pointer-events-none' : ''}`} 
              onClick={() => { if(showSettings) setShowSettings(false); else togglePlay(); }} 
              onDoubleClick={handleDoubleClick}
            />

            {/* --- RENDERIZADOR DE SUBTÍTULOS --- */}
            {subsEnabled && currentSubText && (
              <div className="absolute bottom-[20%] md:bottom-[14%] left-0 right-0 flex justify-center pointer-events-none px-4 z-10 text-center"
                    style={{ backgroundColor: `rgba(0,0,0,${subConfig.windowOpacity/100})` }}>
                <span style={getSubStyle()} dangerouslySetInnerHTML={{ __html: currentSubText.replace(/\n/g, '<br/>') }} />
              </div>
            )}

            {/* --- OVERLAYS ESTADOS (Cargando) --- */}
            {isBuffering && !hasError && settingsMenu !== 'image' && isAuthorized && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                <Loader2 className="w-10 h-10 md:w-12 md:h-12 text-white animate-spin" />
              </div>
            )}

            {/* --- BOTÓN PLAY/PAUSA CENTRAL --- */}
            {!hasError && !isBuffering && settingsMenu !== 'image' && isAuthorized && !isInteractiveIframe && (
              <div className={`absolute inset-0 flex items-center justify-center pointer-events-none z-10 transition-all ease-out ${!isPlaying ? 'opacity-100 duration-200 scale-100' : 'opacity-0 duration-300 scale-110'}`}>
                <div className="transition-transform transform scale-100 hover:scale-110">
                  {isPlaying ? (
                    <Pause className="w-12 h-12 md:w-16 md:h-16 text-white" fill="currentColor" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
                  ) : (
                    <Play className="w-12 h-12 md:w-16 md:h-16 text-white" fill="currentColor" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
                  )}
                </div>
              </div>
            )}

            {/* --- BARRA SUPERIOR --- */}
            <div className={`absolute top-0 left-0 right-0 p-3 md:p-6 bg-gradient-to-b from-black/90 to-transparent transition-opacity duration-500 z-30 ${showControls && isAuthorized && !isInteractiveIframe ? 'opacity-100' : 'opacity-0'} pointer-events-none`}>
              <div className="flex items-center justify-between text-white pointer-events-auto">
                <div className="flex items-center gap-2 md:gap-4 max-w-[75%] md:max-w-[70%]">
                  {!isEmbedMode && (
                     <button className="p-1.5 md:p-2 hover:bg-white/20 rounded-full transition-colors shrink-0" onClick={() => window.history.back()}><ArrowLeft className="w-5 h-5 md:w-6 md:h-6" /></button>
                  )}
                  <h2 className="text-sm sm:text-base md:text-xl font-bold tracking-wide truncate">{videoTitle}</h2>
                </div>
                {isLive && <div className="bg-red-600/80 backdrop-blur px-2 py-1 md:px-3 rounded-md flex items-center gap-1.5 font-bold text-[10px] sm:text-xs md:text-sm uppercase shadow-[0_0_10px_rgba(220,38,38,0.5)]"><Radio className="w-3 h-3 md:w-4 md:h-4 animate-pulse" /> En Vivo</div>}
              </div>
            </div>

            {/* --- SALTAR INTRO --- */}
            {!isLive && isAuthorized && !isInteractiveIframe && (
              <button onClick={(e) => { e.stopPropagation(); handleSkip('forward'); setIsBuffering(true); triggerControlsActivity(); }} className={`absolute bottom-16 md:bottom-24 right-2 md:right-8 z-40 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white px-3 py-1.5 md:px-5 md:py-2.5 rounded-lg text-xs md:text-base font-semibold flex items-center gap-1.5 md:gap-2 transition-all duration-300 ${showSkipIntro && showControls ? 'translate-y-0 opacity-100 pointer-events-auto' : 'translate-y-4 opacity-0 pointer-events-none'}`}>
                <SkipForward className="w-4 h-4 md:w-5 md:h-5" /> Saltar Intro
              </button>
            )}

            {/* --- CONTROLES INFERIORES --- */}
            <div className={`absolute bottom-0 left-0 right-0 px-2 sm:px-4 md:px-6 pb-3 sm:pb-4 md:pb-6 pt-24 bg-gradient-to-t from-black/90 via-black/60 to-transparent transition-opacity duration-500 z-30 ${showControls && isAuthorized && !isInteractiveIframe ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
              <div 
                className={`relative py-3 md:py-4 -mt-3 md:-mt-4 mb-0.5 md:mb-1 ${isLive ? 'cursor-default opacity-50' : 'cursor-pointer group/progress'}`} 
                onPointerDown={(e) => { e.stopPropagation(); handlePointerDown(e); triggerControlsActivity(); }}
                onPointerUp={(e) => { e.stopPropagation(); handlePointerUp(); }}
                onPointerMove={(e) => { e.stopPropagation(); handleProgressMouseMove(e); triggerControlsActivity(); }} 
                onPointerLeave={() => { handlePointerUp(); setShowPreview(false); }}
                onMouseEnter={handleProgressMouseEnter}
              >
                {/* El preview de Tiempo y Miniaturas */}
                {!isLive && (
                  <div className={`absolute bottom-full mb-0 transform -translate-x-1/2 flex flex-col items-center pointer-events-none z-50 transition-opacity duration-150 ${showPreview ? 'opacity-100' : 'opacity-0'}`} style={{ left: `${previewPos}px` }}>
                    {thumbnailsEnabled && (
                      <div className="w-24 sm:w-32 md:w-40 aspect-video bg-black rounded-lg border border-white/20 overflow-hidden shadow-2xl mb-1 flex items-center justify-center">
                        <video ref={previewVideoRef} className="w-full h-full object-cover" muted playsInline preload="metadata" />
                      </div>
                    )}
                    <span className="bg-black/90 text-white text-[10px] md:text-xs px-1.5 py-0.5 md:px-2 md:py-1 rounded font-bold tracking-wider shadow-lg mb-2">{formatTime(previewTime)}</span>
                  </div>
                )}
                
                {/* Barra de progreso */}
                <div className={`w-full h-[2px] md:h-[3px] bg-white/30 rounded-full transition-all duration-300 ${!isLive && 'group-hover/progress:h-[4px] md:group-hover/progress:h-[5px]'}`}>
                  <div className={`h-full relative rounded-full transition-all duration-100 ${isLive ? 'bg-red-500' : 'bg-blue-500'}`} style={{ width: `${progress}%` }}>
                    {!isLive && (
                      <div className="absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 md:w-3.5 md:h-3.5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.8)] opacity-0 group-hover/progress:opacity-100 scale-75 group-hover/progress:scale-100 transition-transform z-10"></div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-white">
                <div className="flex items-center gap-1.5 sm:gap-3 md:gap-6">
                  
                  <button onClick={(e) => { e.stopPropagation(); togglePlay(); triggerControlsActivity(); }} className="hover:text-blue-400 transition-colors drop-shadow-md" title={isPlaying ? "Pausar (k)" : "Reproducir (k)"}>
                    {isPlaying ? <Pause className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7" fill="currentColor" /> : <Play className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7" fill="currentColor" />}
                  </button>

                  {!isLive && (
                    <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3">
                      <button onClick={(e) => { e.stopPropagation(); handleSkip('backward'); triggerControlsActivity(); }} className="hover:text-blue-400 transition-colors p-1 md:p-0" title="Retroceder (j)"><Rewind className="w-4 h-4 sm:w-5 sm:h-5" /></button>
                      <button onClick={(e) => { e.stopPropagation(); handleSkip('forward'); triggerControlsActivity(); }} className="hover:text-blue-400 transition-colors p-1 md:p-0" title="Adelantar (l)"><FastForward className="w-4 h-4 sm:w-5 sm:h-5" /></button>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-1.5 md:gap-2 group/volume ml-1 md:ml-0">
                    <button onClick={(e) => { e.stopPropagation(); toggleMute(); triggerControlsActivity(); }} className="hover:text-blue-400 transition-colors p-1 md:p-0" title="Silenciar (m)">
                      {isMuted || volume == 0 ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />}
                    </button>
                    <input type="range" min="0" max="1" step="0.05" value={isMuted ? 0 : volume} onChange={(e) => { e.stopPropagation(); changeVolume(e.target.value - volume); }} className="w-0 opacity-0 group-hover/volume:w-12 md:group-hover/volume:w-20 group-hover/volume:opacity-100 transition-all duration-300 accent-blue-500 h-[3px] rounded-full cursor-pointer" />
                  </div>

                  <div className="text-[10px] sm:text-xs md:text-sm font-medium tracking-wider text-gray-300 ml-1 md:ml-2 drop-shadow-md whitespace-nowrap">
                    {isLive ? <span className="text-red-400 font-bold">EN VIVO</span> : <>{currentTime} <span className="text-gray-500 mx-0.5 md:mx-1">/</span> {duration}</>}
                  </div>
                </div>

                <div className="flex items-center gap-1 sm:gap-3 md:gap-5">
                  <button onClick={(e) => { e.stopPropagation(); setAutoReplay(!autoReplay); triggerControlsActivity(); }} className={`hover:text-blue-400 transition-colors p-1 md:p-0 ${autoReplay ? 'text-blue-400' : ''}`} title="Autoplay (Bucle) (r)"><Repeat className="w-4 h-4 sm:w-5 sm:h-5" /></button>
                  
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleSubtitlesToggle(); triggerControlsActivity(); }} 
                    className={`p-1.5 transition-all duration-300 flex items-center justify-center ${
                      isFirstSubClick 
                        ? 'text-white bg-white/10 border border-white/20 rounded-full shadow-[0_0_12px_rgba(255,255,255,0.3)] backdrop-blur-md' 
                        : subsEnabled ? 'text-blue-400 bg-blue-500/20 rounded-lg border border-transparent' : 'text-white hover:bg-white/10 hover:text-blue-300 rounded-lg border border-transparent'
                    }`} 
                    title="Subtítulos (c)"
                  >
                    <Subtitles className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>

                  <button onClick={(e) => { e.stopPropagation(); handleDownload(); triggerControlsActivity(); }} title="Descargar video (d)" className="hover:text-blue-400 transition-colors p-1 md:p-0"><Download className="w-4 h-4 sm:w-5 sm:h-5" /></button>
                  <button onClick={(e) => { e.stopPropagation(); togglePiP(); triggerControlsActivity(); }} title="Picture in Picture Flotante (i)" className="hover:text-blue-400 transition-colors p-1 md:p-0"><PictureInPicture2 className="w-4 h-4 sm:w-5 sm:h-5" /></button>
                  
                  <button onClick={(e) => { e.stopPropagation(); setShowSettings(!showSettings); setSettingsMenu('main'); }} className={`p-1 md:p-0 transition-all duration-500 ease-in-out transform hover:text-blue-400 ${showSettings ? 'text-blue-400 rotate-180' : 'rotate-0'}`} title="Configuración (s)"><Settings className="w-4 h-4 sm:w-5 sm:h-5" /></button>
                  
                  <button onClick={(e) => { e.stopPropagation(); toggleFullscreen(); triggerControlsActivity(); }} className="hover:text-blue-400 transition-colors p-1 md:p-0" title="Pantalla completa (f)">{isFullscreen ? <Minimize className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize className="w-4 h-4 sm:w-5 sm:h-5" />}</button>
                </div>
              </div>
            </div>

            {/* --- PANEL DE AJUSTES RESPONSIVO --- */}
            <div className={`absolute bottom-16 md:bottom-24 right-2 sm:right-4 md:right-6 w-[260px] sm:w-[280px] md:w-80 bg-black/95 md:bg-black/90 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden z-[60] md:z-40 text-white shadow-2xl transition-all duration-300 origin-bottom-right ${showSettings ? 'scale-100 opacity-100' : 'scale-95 opacity-0 pointer-events-none'}`}>
              <div ref={settingsScrollRef} className="max-h-[70vh] md:max-h-[60vh] overflow-y-auto custom-scrollbar">
                
                {settingsMenu === 'main' && (
                  <div className="flex flex-col py-1 md:py-2">
                    
                    {!isEmbedMode && (
                      <button title="Atajo: o" onClick={() => setSettingsMenu('load-video')} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-xs sm:text-sm md:text-base group">
                        <div className="flex items-center gap-2 md:gap-3"><FileVideo className="w-4 h-4 md:w-5 md:h-5" /> Cargar Video</div>
                        <ChevronRight className="w-3 h-3 md:w-4 md:h-4" />
                      </button>
                    )}

                    <button title="Menú de subtítulos (c)" onClick={() => setSettingsMenu('subs')} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-xs sm:text-sm md:text-base group">
                      <div className="flex items-center gap-2 md:gap-3"><Subtitles className="w-4 h-4 md:w-5 md:h-5" /> Subtítulos</div>
                      <ChevronRight className="w-3 h-3 md:w-4 md:h-4"/>
                    </button>
                    <button title="Atajo: v" onClick={() => setSettingsMenu('speed')} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-xs sm:text-sm md:text-base group">
                      <div className="flex items-center gap-2 md:gap-3"><Gauge className="w-4 h-4 md:w-5 md:h-5" /> Velocidad</div>
                      <div className="flex items-center gap-1 text-[10px] sm:text-xs md:text-sm text-gray-400">{playbackSpeed}x <ChevronRight className="w-3 h-3 md:w-4 md:h-4" /></div>
                    </button>
                    <button title="Atajo: x" onClick={() => setSettingsMenu('skip')} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-xs sm:text-sm md:text-base group">
                      <div className="flex items-center gap-2 md:gap-3"><Timer className="w-4 h-4 md:w-5 md:h-5" /> Salto</div>
                      <div className="flex items-center gap-1 text-[10px] sm:text-xs md:text-sm text-gray-400">{skipOffset}s <ChevronRight className="w-3 h-3 md:w-4 md:h-4" /></div>
                    </button>
                    <button title="Atajo: a" onClick={() => setSettingsMenu('image')} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-xs sm:text-sm md:text-base group">
                      <div className="flex items-center gap-2 md:gap-3"><Sliders className="w-4 h-4 md:w-5 md:h-5" /> Ajustes de Imagen</div>
                      <ChevronRight className="w-3 h-3 md:w-4 md:h-4" />
                    </button>

                    {!isEmbedMode && (
                      <button title="Atajo: e" onClick={() => setSettingsMenu('external')} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors text-xs sm:text-sm md:text-base group">
                        <div className="flex items-center gap-2 md:gap-3"><MonitorPlay className="w-4 h-4 md:w-5 md:h-5" /> Reprod. Externo</div>
                        <ChevronRight className="w-3 h-3 md:w-4 md:h-4" />
                      </button>
                    )}

                    <div title="Atajo: t" className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors border-t border-white/5 mt-1 pt-2 md:pt-3 text-xs sm:text-sm md:text-base group cursor-pointer" onClick={() => setThumbnailsEnabled(!thumbnailsEnabled)}>
                      <div className="flex items-center gap-2 md:gap-3"><ImageIcon className={`w-4 h-4 md:w-5 md:h-5 ${thumbnailsEnabled ? "text-blue-400" : "text-gray-400"}`} /> <span>Miniaturas</span></div>
                      <button className={`w-8 h-4 md:w-10 md:h-5 rounded-full relative transition-colors pointer-events-none ${thumbnailsEnabled ? 'bg-blue-500' : 'bg-gray-600'}`}>
                        <span className={`absolute top-[2px] left-[2px] w-3 h-3 md:w-4 md:h-4 bg-white rounded-full transition-transform ${thumbnailsEnabled ? 'translate-x-4 md:translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    <div title="Atajo: r" className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between border-t border-white/5 mt-1 pt-2 md:pt-3 text-xs sm:text-sm md:text-base group cursor-pointer" onClick={() => setAutoReplay(!autoReplay)}>
                      <div className="flex items-center gap-2 md:gap-3"><Repeat className={`w-4 h-4 md:w-5 md:h-5 ${autoReplay ? "text-blue-400" : "text-gray-400"}`} /> <span>Autoplay (Bucle)</span></div>
                      <button className={`w-8 h-4 md:w-10 md:h-5 rounded-full relative transition-colors pointer-events-none ${autoReplay ? 'bg-blue-500' : 'bg-gray-600'}`}>
                        <span className={`absolute top-[2px] left-[2px] w-3 h-3 md:w-4 md:h-4 bg-white rounded-full transition-transform ${autoReplay ? 'translate-x-4 md:translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    <div title="Atajo: p" className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between border-t border-white/5 mt-1 pt-2 md:pt-3 text-xs sm:text-sm md:text-base group cursor-pointer" onClick={() => setPauseEffectEnabled(!pauseEffectEnabled)}>
                      <div className="flex items-center gap-2 md:gap-3"><Sparkles className={`w-4 h-4 md:w-5 md:h-5 ${pauseEffectEnabled ? "text-blue-400" : "text-gray-400"}`} /> <span>Efecto Pausa (Vidrio)</span></div>
                      <button className={`w-8 h-4 md:w-10 md:h-5 rounded-full relative transition-colors pointer-events-none ${pauseEffectEnabled ? 'bg-blue-500' : 'bg-gray-600'}`}>
                        <span className={`absolute top-[2px] left-[2px] w-3 h-3 md:w-4 md:h-4 bg-white rounded-full transition-transform ${pauseEffectEnabled ? 'translate-x-4 md:translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </div>
                    
                    {!isEmbedMode && (
                      <button title="Atajo: z" onClick={() => setSettingsMenu('vip')} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors border-t border-white/5 mt-1 pt-2 md:pt-3 text-xs sm:text-sm md:text-base group">
                        <div className="flex items-center gap-2 md:gap-3 text-yellow-400 font-bold"><Star className="w-4 h-4 md:w-5 md:h-5 fill-yellow-400" /> Zona VIP</div>
                        <ChevronRight className="w-3 h-3 md:w-4 md:h-4 text-yellow-400"/>
                      </button>
                    )}
                  </div>
                )}

                {settingsMenu === 'load-video' && !isEmbedMode && (
                  <div className="flex flex-col py-1 text-xs md:text-sm">
                    <button onClick={() => setSettingsMenu('main')} className="px-3 py-2.5 md:px-5 md:py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold sticky top-0 bg-black/95 z-10 backdrop-blur-md">
                      <ArrowLeft className="w-4 h-4 md:w-4 md:h-4" /> Cargar Video
                    </button>
                    <div className="p-3 md:p-4 flex flex-col gap-4">
                       <form onSubmit={handleLoadCustomUrl} className="flex flex-col gap-1">
                          <label className="text-gray-400 text-[10px] md:text-xs mb-1">Desde URL (Drive, YouTube, TikTok, etc.)</label>
                          <div className="flex items-center">
                            <input type="text" placeholder="https://..." value={customVideoUrl} onChange={e => setCustomVideoUrl(e.target.value)} className="w-full bg-white/10 border border-white/20 border-r-0 rounded-l pl-3 pr-3 py-2 text-white outline-none focus:border-blue-500 transition-colors" />
                            <button type="submit" className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-r transition-colors flex items-center justify-center border border-blue-500"><Play className="w-4 h-4" fill="currentColor" /></button>
                          </div>
                       </form>
                       <div className="flex items-center justify-center py-1">
                         <div className="h-px bg-white/10 w-full"></div><span className="px-3 text-gray-500 text-[10px] font-bold">O</span><div className="h-px bg-white/10 w-full"></div>
                       </div>
                       <label className="flex items-center justify-center gap-2 p-3 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg cursor-pointer transition-all text-white font-bold">
                         <Upload className="w-4 h-4 md:w-5 md:h-5"/> Subir Archivo Local
                         <input type="file" accept="video/*,.mkv,.ts" onChange={handleCustomFileUpload} className="hidden" />
                       </label>
                    </div>
                  </div>
                )}

                {settingsMenu === 'subs' && (
                  <div className="flex flex-col py-1 text-xs md:text-sm">
                    <button onClick={() => setSettingsMenu('main')} className="px-3 py-2.5 md:px-5 md:py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold sticky top-0 bg-black/95 z-10 backdrop-blur-md"><ArrowLeft className="w-4 h-4 md:w-4 md:h-4" /> Subtítulos</button>
                    <div className="py-1 md:py-2">
                      <button onClick={() => { setSubsEnabled(false); setShowSettings(false); }} className={`w-full px-3 py-2.5 md:px-5 md:py-2 hover:bg-white/10 flex justify-between items-center ${!subsEnabled ? 'text-blue-400' : ''}`}>Desactivados {!subsEnabled && <Check className="w-3 h-3 md:w-4 md:h-4"/>}</button>
                      {subTracks.map((track, i) => (
                        <button key={i} onClick={() => { setSubsEnabled(true); setActiveSubIndex(i); setSettingsMenu('main'); }} className={`w-full px-3 py-2.5 md:px-5 md:py-2 hover:bg-white/10 flex justify-between items-center ${subsEnabled && activeSubIndex === i ? 'text-blue-400' : ''}`}>{track.label} {subsEnabled && activeSubIndex === i && <Check className="w-3 h-3 md:w-4 md:h-4"/>}</button>
                      ))}
                    </div>
                    <div className="border-t border-white/10 p-3 flex flex-col gap-2">
                      {!isEmbedMode && <button onClick={openSubDatabase} className="flex items-center justify-center gap-2 p-2.5 mb-1 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 rounded-lg text-white font-bold shadow-[0_0_15px_rgba(255,255,255,0.25)] transition-all">
                        <Database className="w-4 h-4 md:w-5 md:h-5"/> Base de subtítulos
                      </button>}
                      {subTracks.length > 0 && (
                        <button onClick={() => setSettingsMenu('sub-translate')} className="flex items-center gap-2 p-2 hover:bg-white/10 rounded text-left font-bold text-green-400 md:text-blue-400 transition-colors">
                          <Languages className="w-3 h-3 md:w-4 md:h-4"/> Traducir subtítulo actual
                        </button>
                      )}
                      <label className="flex items-center gap-2 p-2 hover:bg-white/10 rounded cursor-pointer transition-colors">
                        <Upload className="w-3 h-3 md:w-4 md:h-4"/> Cargar archivo local (.srt, .vtt, .ass, .zip)
                        <input type="file" accept=".srt,.vtt,.ass,.zip" onChange={handleFileUpload} className="hidden" />
                      </label>
                      <button onClick={() => setSettingsMenu('sub-style')} className="flex items-center gap-2 p-2 hover:bg-white/10 rounded text-left font-bold text-green-300 md:text-blue-300 transition-colors"><Settings className="w-3 h-3 md:w-4 md:h-4"/> Configurar estilo visual</button>
                    </div>
                  </div>
                )}

                {settingsMenu === 'sub-zip-select' && (
                  <div className="flex flex-col py-1 text-xs md:text-sm">
                    <button onClick={() => setSettingsMenu('subs')} className="px-3 py-2.5 md:px-5 md:py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold sticky top-0 bg-black/95 z-10 backdrop-blur-md">
                      <ArrowLeft className="w-4 h-4 md:w-4 md:h-4" /> Seleccionar del ZIP
                    </button>
                    <div className="flex flex-col p-1 md:p-2 gap-1 overflow-y-auto">
                      <p className="text-gray-400 text-[10px] md:text-xs text-center py-2">Se encontraron varios archivos. Elige uno:</p>
                      {zipFiles.map((zf, i) => (
                        <button key={i} onClick={async () => { const content = await zf.async('string'); addSubTrack(zf.name, content, zf.name.split('.').pop().toLowerCase()); }} className="text-left px-3 py-2 hover:bg-white/10 rounded flex items-center gap-3 transition-colors group">
                          <Subtitles className="w-4 h-4 md:w-5 md:h-5 text-blue-400 shrink-0" />
                          <span className="text-[10px] md:text-xs break-words line-clamp-2 text-gray-200 group-hover:text-white leading-tight">{zf.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {settingsMenu === 'sub-translate' && (
                  <div className="flex flex-col py-1 text-xs md:text-sm">
                    <button onClick={() => setSettingsMenu('subs')} className="px-3 py-2.5 md:px-5 md:py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold sticky top-0 bg-black/95 z-10 backdrop-blur-md"><ArrowLeft className="w-4 h-4 md:w-4 md:h-4" /> Traductor de Subtítulos</button>
                    <div className="p-3 md:p-4 flex flex-col gap-3">
                       {showTranslationPromptInfo && (<div className="bg-blue-500/20 text-blue-300 p-2.5 rounded text-center mb-1 text-[10px] md:text-xs font-semibold border border-blue-500/30">¡Subtítulos cargados con éxito!<br/>¿Deseas traducirlos a otro idioma?</div>)}
                       <p className="text-gray-300">Traducir: <strong className="text-white break-words line-clamp-2">{subTracks[activeSubIndex]?.label || 'Ninguno'}</strong></p>
                       <div className="flex flex-col gap-1 mb-1">
                          <label className="text-gray-400 text-[10px] md:text-xs">Idioma original</label>
                          <select value={translateSourceLang} onChange={e => setTranslateSourceLang(e.target.value)} disabled={isTranslating} className="w-full bg-white/10 border border-white/20 rounded p-2 text-white outline-none focus:border-blue-500 cursor-pointer">
                            {TRANSLATE_LANGUAGES.map(l => (<option key={`src-${l.code}`} value={l.code} className="bg-black text-white">{l.name}</option>))}
                          </select>
                       </div>
                       <div className="flex flex-col gap-1">
                          <label className="text-gray-400 text-[10px] md:text-xs">Traducir a (Destino)</label>
                          <select value={translateTargetLang} onChange={e => setTranslateTargetLang(e.target.value)} disabled={isTranslating} className="w-full bg-white/10 border border-white/20 rounded p-2 text-white outline-none focus:border-blue-500 cursor-pointer">
                            {TRANSLATE_LANGUAGES.filter(l => l.code !== 'auto').map(l => (<option key={`tgt-${l.code}`} value={l.code} className="bg-black text-white">{l.name}</option>))}
                          </select>
                       </div>
                       <button onClick={handleTranslateSubtitle} disabled={isTranslating || subTracks.length === 0} className={`mt-2 w-full py-2.5 rounded-lg font-bold flex justify-center items-center gap-2 transition-all ${isTranslating ? 'bg-white/5 border border-white/10 text-gray-400 cursor-not-allowed backdrop-blur-md' : 'bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white shadow-[0_0_15px_rgba(255,255,255,0.25)]'}`}>
                         {isTranslating ? (<><Loader2 className="w-4 h-4 animate-spin"/> Traduciendo... {translateProgress}%</>) : (<><Languages className="w-4 h-4"/> Traducir ahora</>)}
                       </button>
                    </div>
                  </div>
                )}

                {settingsMenu === 'sub-database' && !isEmbedMode && (
                  <div className="flex flex-col py-1 text-xs md:text-sm">
                    <button onClick={() => setSettingsMenu('subs')} className="px-3 py-2.5 md:px-5 md:py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold sticky top-0 bg-black/95 z-10 backdrop-blur-md"><ArrowLeft className="w-4 h-4 md:w-4 md:h-4" /> Base de Subtítulos</button>
                    <form onSubmit={(e) => { e.preventDefault(); searchRemoteSubtitles(subSearchQuery); }} className="p-2 md:p-3 border-b border-white/10 sticky top-[42px] md:top-11 bg-black/95 z-10">
                      <div className="relative flex items-center">
                        <input type="text" placeholder="Nombre de la película/serie..." value={subSearchQuery} onChange={e => setSubSearchQuery(e.target.value)} className="w-full bg-white/10 border border-white/20 rounded-l pl-3 pr-3 py-2 text-white outline-none focus:border-blue-500 transition-colors" />
                        <button type="submit" disabled={isSearchingSubs} className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-r transition-colors flex items-center justify-center">{isSearchingSubs ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}</button>
                      </div>
                      {subSearchError && <p className="text-red-400 text-[10px] md:text-xs mt-1 text-center font-bold">{subSearchError}</p>}
                    </form>
                    <div className="flex flex-col p-1 md:p-2 gap-1 overflow-y-auto">
                      {subSearchResults.length === 0 && !isSearchingSubs && !subSearchError && (<p className="text-gray-400 text-[10px] md:text-xs text-center py-4">{subSearchQuery ? 'Presiona buscar para ver resultados.' : 'Sin términos de búsqueda.'}</p>)}
                      {subSearchResults.map((sub, i) => (
                        <button key={sub.id || i} onClick={() => handleSelectRemoteSub(sub)} className="text-left px-3 py-2 hover:bg-white/10 rounded flex items-center gap-3 transition-colors group">
                          <Subtitles className="w-4 h-4 md:w-5 md:h-5 text-blue-400 shrink-0" />
                          <span className="text-[10px] md:text-xs break-words line-clamp-2 text-gray-200 group-hover:text-white leading-tight">{sub.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {settingsMenu === 'sub-style' && <SubStyleMenu />}

                {settingsMenu === 'speed' && (
                  <div className="flex flex-col py-1 md:py-2 text-xs md:text-sm">
                    <button onClick={() => setSettingsMenu('main')} className="px-3 py-2.5 md:px-5 md:py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold"><ArrowLeft className="w-4 h-4 md:w-5 md:h-5" /> Atrás</button>
                    {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
                      <button key={s} onClick={() => { setPlaybackSpeed(s); setSettingsMenu('main'); }} className="px-3 py-2.5 md:px-5 md:py-3 hover:bg-white/10 flex items-center justify-between">
                        <span>{s}x</span> {playbackSpeed === s && <Check className="w-4 h-4 md:w-5 md:h-5 text-blue-400"/>}
                      </button>
                    ))}
                  </div>
                )}

                {settingsMenu === 'skip' && (
                  <div className="flex flex-col py-1 md:py-2 text-xs md:text-sm">
                    <button onClick={() => setSettingsMenu('main')} className="px-3 py-2.5 md:px-5 md:py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold"><ArrowLeft className="w-4 h-4 md:w-5 md:h-5" /> Atrás</button>
                    {[5, 10, 15, 30].map((s) => (
                      <button key={s} onClick={() => { setSkipOffset(s); setSettingsMenu('main'); }} className="px-3 py-2.5 md:px-5 md:py-3 hover:bg-white/10 flex items-center justify-between">
                        <span>{s} segundos</span> {skipOffset === s && <Check className="w-4 h-4 md:w-5 md:h-5 text-blue-400"/>}
                      </button>
                    ))}
                  </div>
                )}

                {settingsMenu === 'image' && (
                  <div className="flex flex-col py-1 md:py-2 text-xs md:text-sm">
                    <button onClick={() => setSettingsMenu('main')} className="px-3 py-2.5 md:px-5 md:py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold sticky top-0 bg-black/95 z-10 backdrop-blur-md"><ArrowLeft className="w-4 h-4 md:w-4 md:h-4" /> Ajustes de Imagen</button>
                    <div className="p-4 flex flex-col gap-5">
                      <div className="flex flex-col gap-2"><div className="flex justify-between text-gray-300"><span>Luminosidad</span><span className="text-white font-medium">{brightness}%</span></div><div className="flex items-center gap-3"><span className="text-gray-500 text-[10px]">0</span><input type="range" min="0" max="200" step="5" value={brightness} onChange={(e) => setBrightness(parseInt(e.target.value))} className="w-full accent-blue-500 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer" /><span className="text-gray-500 text-[10px]">200</span></div></div>
                      <div className="flex flex-col gap-2"><div className="flex justify-between text-gray-300"><span>Contraste</span><span className="text-white font-medium">{contrast}%</span></div><div className="flex items-center gap-3"><span className="text-gray-500 text-[10px]">0</span><input type="range" min="0" max="200" step="5" value={contrast} onChange={(e) => setContrast(parseInt(e.target.value))} className="w-full accent-blue-500 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer" /><span className="text-gray-500 text-[10px]">200</span></div></div>
                      <div className="flex flex-col gap-2"><div className="flex justify-between text-gray-300"><span>Saturación</span><span className="text-white font-medium">{saturation}%</span></div><div className="flex items-center gap-3"><span className="text-gray-500 text-[10px]">0</span><input type="range" min="0" max="200" step="5" value={saturation} onChange={(e) => setSaturation(parseInt(e.target.value))} className="w-full accent-blue-500 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer" /><span className="text-gray-500 text-[10px]">200</span></div></div>
                      <div className="flex flex-col gap-2 pt-3 border-t border-white/5"><div className="flex justify-between text-gray-300"><span>Tono (Hue)</span><span className="text-white font-medium">{hue}°</span></div><div className="flex items-center gap-3"><span className="text-gray-500 text-[10px]">-180</span><input type="range" min="-180" max="180" step="5" value={hue} onChange={(e) => setHue(parseInt(e.target.value))} className="w-full accent-blue-500 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer" /><span className="text-gray-500 text-[10px]">180</span></div></div>
                      <div className="flex flex-col gap-2"><div className="flex justify-between text-gray-300"><span>Desenfoque</span><span className="text-white font-medium">{blur}px</span></div><div className="flex items-center gap-3"><span className="text-gray-500 text-[10px]">0</span><input type="range" min="0" max="20" step="1" value={blur} onChange={(e) => setBlur(parseInt(e.target.value))} className="w-full accent-blue-500 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer" /><span className="text-gray-500 text-[10px]">20</span></div></div>
                      <button onClick={resetImageSettings} className="mt-2 mb-2 w-full py-2.5 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-lg transition-colors border border-white/10 text-sm flex items-center justify-center gap-2"><RotateCcw className="w-4 h-4"/> Restablecer todo</button>
                    </div>
                  </div>
                )}

                {settingsMenu === 'external' && (() => {
                  const safeUrl = activeNativeUrl || '';
                  const urlWithoutScheme = safeUrl.replace(/^https?:\/\//, '');

                  return (
                    <div className="flex flex-col py-1 text-xs md:text-sm">
                      <button onClick={() => setSettingsMenu('main')} className="px-3 py-2.5 md:px-5 md:py-3 hover:bg-white/10 flex items-center gap-2 border-b border-white/10 font-bold sticky top-0 bg-black/95 z-10 backdrop-blur-md"><ArrowLeft className="w-4 h-4 md:w-4 md:h-4" /> Reprod. Externo</button>
                      <div className="px-3 py-2 md:px-5 md:py-2 mt-1 text-gray-400 font-bold uppercase tracking-wider border-l-2 border-blue-500 ml-2 mb-1 text-[10px] md:text-xs">Móvil (Android / iOS)</div>
                      <a href={`intent://${urlWithoutScheme}#Intent;package=org.videolan.vlc;type=video/*;scheme=https;end`} onClick={pauseVideo} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors">VLC (Android) <ExternalLink className="w-3 h-3 md:w-4 md:h-4"/></a>
                      <a href={`vlc-x-callback://x-callback-url/stream?url=${encodeURIComponent(safeUrl)}`} onClick={pauseVideo} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors">VLC (iOS) <ExternalLink className="w-3 h-3 md:w-4 md:h-4"/></a>
                      <a href={`intent://${urlWithoutScheme}#Intent;package=com.mxtech.videoplayer.ad;type=video/*;scheme=https;end`} onClick={pauseVideo} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors">MX Player (Android) <ExternalLink className="w-3 h-3 md:w-4 md:h-4"/></a>
                      <div className="px-3 py-2 md:px-5 md:py-2 mt-2 md:mt-3 text-gray-400 font-bold uppercase tracking-wider border-l-2 border-blue-500 ml-2 mb-1 border-t border-white/5 pt-3 md:pt-4 text-[10px] md:text-xs">PC / Mac</div>
                      <a href={`vlc://${safeUrl}`} onClick={pauseVideo} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors">VLC Player <ExternalLink className="w-3 h-3 md:w-4 md:h-4"/></a>
                      <a href={`mpv://${safeUrl}`} onClick={pauseVideo} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors">MPV <ExternalLink className="w-3 h-3 md:w-4 md:h-4"/></a>
                      <a href={`potplayer://${safeUrl}`} onClick={pauseVideo} className="px-3 py-2.5 md:px-5 md:py-3 flex items-center justify-between hover:bg-white/10 transition-colors">PotPlayer <ExternalLink className="w-3 h-3 md:w-4 md:h-4"/></a>
                    </div>
                  );
                })()}

                {settingsMenu === 'vip' && !isEmbedMode && (
                  <div className="flex flex-col py-1 md:py-2 text-xs md:text-sm">
                    <button onClick={() => { if (vipHistory.length > 1) { setVipHistory(prev => prev.slice(0, -1)); } else { setSettingsMenu('main'); } }} className="px-3 py-2.5 md:px-5 md:py-3 hover:bg-white/10 flex items-center justify-between border-b border-white/10 font-bold sticky top-0 bg-black/95 z-10 backdrop-blur-md">
                      <div className="flex items-center gap-2 max-w-[80%]"><ArrowLeft className="w-4 h-4 md:w-5 md:h-5 shrink-0" /> <span className="truncate">{vipHistory.length > 1 ? vipHistory[vipHistory.length - 1].title : 'Zona VIP'}</span></div>
                      {isVipLoggedIn && <LogOut className="w-4 h-4 shrink-0 text-red-400 hover:text-red-300 transition-colors" onClick={(e) => { e.stopPropagation(); setIsVipLoggedIn(false); setVipHistory([]); localStorage.removeItem('vipLogged'); }} title="Cerrar Sesión" />}
                    </button>

                    {!isVipLoggedIn ? (
                      <form onSubmit={handleVipLogin} className="p-4 flex flex-col gap-3">
                        <p className="text-[10px] md:text-xs text-gray-400 mb-1 text-center">Acceso exclusivo a la biblioteca de películas, series y animes.</p>
                        <div className="relative"><User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" /><input type="text" placeholder="Usuario" value={vipUser} onChange={e=>setVipUser(e.target.value)} className="w-full bg-white/10 border border-white/20 rounded pl-9 pr-3 py-2 text-white outline-none focus:border-yellow-500 transition-colors" /></div>
                        <div className="relative"><Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" /><input type="password" placeholder="Contraseña" value={vipPass} onChange={e=>setVipPass(e.target.value)} className="w-full bg-white/10 border border-white/20 rounded pl-9 pr-3 py-2 text-white outline-none focus:border-yellow-500 transition-colors" /></div>
                        {loginError && <span className="text-red-400 text-[10px] md:text-xs text-center font-bold">Credenciales incorrectas.</span>}
                        <button type="submit" className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2 rounded transition-colors mt-1">Iniciar Sesión</button>
                      </form>
                    ) : (
                      <div className="flex flex-col">
                        <form onSubmit={handleVipSearch} className="p-2 md:p-3 sticky top-[42px] md:top-12 bg-black/95 z-10 border-b border-white/5">
                          <div className="relative flex items-center">
                            <input type="text" placeholder="Buscar en servidores VIP..." value={vipSearchQuery} onChange={e=>setVipSearchQuery(e.target.value)} className="w-full bg-white/10 border border-white/20 rounded-l pl-3 pr-3 py-2 text-white outline-none focus:border-yellow-500 transition-colors" />
                            <button type="submit" disabled={isSearchingVip} className="bg-yellow-500 hover:bg-yellow-600 text-black px-3 py-2 rounded-r transition-colors flex items-center justify-center">{isSearchingVip ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}</button>
                          </div>
                          {vipSearchError && <p className="text-red-400 text-[10px] md:text-xs mt-1 text-center">{vipSearchError}</p>}
                        </form>
                        
                        <div className="flex flex-col p-1 md:p-2 gap-1">
                          {vipHistory.length === 0 && !isSearchingVip && !vipSearchError && (<p className="text-gray-400 text-[10px] md:text-xs text-center py-4">Realiza una búsqueda para ver resultados.</p>)}
                          {vipHistory.length > 0 && vipHistory[vipHistory.length - 1].items.map((res, i) => (
                            <button key={i} onClick={() => handleVipItemClick(res)} className="text-left px-3 py-2 hover:bg-white/10 rounded flex items-center gap-3 transition-colors group">
                              {res.isFolder ? <Folder className="w-5 h-5 md:w-5 md:h-5 text-yellow-500 shrink-0" /> : <Video className="w-5 h-5 md:w-5 md:h-5 text-blue-400 group-hover:text-blue-300 shrink-0" />}
                              <div className="flex flex-col flex-1 min-w-0">
                                <span className="text-[10px] md:text-xs break-words line-clamp-2 text-gray-200 group-hover:text-white leading-tight">{res.name}</span>
                                <span className="text-[9px] md:text-[10px] text-gray-500 font-medium mt-0.5 flex gap-1.5 items-center">
                                  <span className={`px-1 rounded text-[8px] font-bold ${res.host.includes('vip') ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'}`}>{res.host.includes('vip') ? 'VIP 2' : 'VIP 1'}</span>
                                  {res.sizeFormatted && !res.isFolder && <span>• {res.sizeFormatted}</span>}
                                </span>
                              </div>
                              {res.isFolder && <ChevronRight className="w-3 h-3 md:w-4 md:h-4 text-gray-500 group-hover:text-white shrink-0" />}
                            </button>
                          ))}
                          {vipHistory.length > 0 && vipHistory[vipHistory.length - 1].items.length === 0 && (<p className="text-gray-400 text-[10px] md:text-xs text-center py-4">Carpeta vacía o sin archivos compatibles.</p>)}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default App;