import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface VideoBackgroundProps {
  videoUrl: string;
}

export const VideoBackground: React.FC<VideoBackgroundProps> = ({ videoUrl }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false); // Commencer avec le son activé
  const [volume, setVolume] = useState(0.8);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Fonction pour forcer la lecture avec son
  const forcePlayWithSound = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return false;

    try {
      // Configuration pour tous les navigateurs
      video.muted = false;
      video.volume = volume;
      video.setAttribute('autoplay', 'true');
      video.setAttribute('playsinline', 'true');
      video.setAttribute('webkit-playsinline', 'true');
      
      await video.play();
      setIsPlaying(true);
      setIsMuted(false);
      return true;
    } catch (error) {
      
      // Fallback en muet si échec
      try {
        video.muted = true;
        await video.play();
        setIsPlaying(true);
        setIsMuted(true);
        return true;
      } catch (mutedError) {
        setHasError(true);
        return false;
      }
    }
  }, []);

  // Activation immédiate du contexte audio
  const enableAudioContext = useCallback(() => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContext) {
        const audioContext = new AudioContext();
        if (audioContext.state === 'suspended') {
          audioContext.resume().then(() => {
            forcePlayWithSound();
          });
        } else {
          forcePlayWithSound();
        }
      }
    } catch (error) {
      forcePlayWithSound();
    }
  }, [forcePlayWithSound]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Configuration optimale
    video.preload = 'auto';
    video.playsInline = true;
    video.loop = true;
    video.controls = false;
    video.disablePictureInPicture = true;
    video.muted = false; // Commencer avec le son
    video.volume = volume;
    
    // Attributs pour forcer l'autoplay avec son
    video.setAttribute('autoplay', 'true');
    video.setAttribute('playsinline', 'true');
    video.setAttribute('webkit-playsinline', 'true');

    const handleCanPlay = () => {
      setIsLoaded(true);
      enableAudioContext();
    };

    const handleLoadedData = () => {
      if (!isLoaded) {
        setIsLoaded(true);
        enableAudioContext();
      }
    };

    const handleError = (e: Event) => {
      setHasError(true);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleVolumeChange = () => setIsMuted(video.muted);

    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('loadeddata', handleLoadedData);
    video.addEventListener('error', handleError);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('volumechange', handleVolumeChange);

    // Tentative immédiate si prêt
    if (video.readyState >= 3) {
      enableAudioContext();
    }

    return () => {
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('loadeddata', handleLoadedData);
      video.removeEventListener('error', handleError);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('volumechange', handleVolumeChange);
    };
  }, [enableAudioContext, isLoaded]);

  // Activation sur interaction utilisateur (fallback)
  useEffect(() => {
    const handleUserInteraction = () => {
      enableAudioContext();
    };

    const interactionEvents = ['click', 'touchstart', 'keydown'];
    interactionEvents.forEach(event => {
      document.addEventListener(event, handleUserInteraction, { once: true });
    });

    return () => {
      interactionEvents.forEach(event => {
        document.removeEventListener(event, handleUserInteraction);
      });
    };
  }, [enableAudioContext]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    video.muted = !video.muted;
    if (!video.muted) {
      video.volume = volume;
    }
  }, [volume]);

  const handleVolumeChange = useCallback((newVolume: number) => {
    const video = videoRef.current;
    if (!video) return;

    setVolume(newVolume);
    video.volume = newVolume;
    
    if (newVolume === 0) {
      video.muted = true;
      setIsMuted(true);
    } else if (video.muted) {
      video.muted = false;
      setIsMuted(false);
    }
  }, []);

  const handleVolumeBarClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newVolume = Math.max(0, Math.min(1, clickX / rect.width));
    handleVolumeChange(newVolume);
  }, [handleVolumeChange]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsDragging(true);
    handleVolumeBarClick(e);
    e.preventDefault();
  }, [handleVolumeBarClick]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging) return;
    
    const volumeBar = document.querySelector('.volume-bar') as HTMLElement;
    if (!volumeBar) return;
    
    const rect = volumeBar.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newVolume = Math.max(0, Math.min(1, clickX / rect.width));
    handleVolumeChange(newVolume);
    e.preventDefault();
  }, [isDragging, handleVolumeChange]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = 'none';
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.userSelect = '';
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  if (hasError) {
    return (
      <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-900 to-black">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_rgba(0,0,0,0.8)_100%)]" />
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-green-900/20 via-black to-green-900/10 animate-pulse" />
          <div className="absolute top-1/4 left-1/4 w-1/2 h-1/2 bg-green-400/5 rounded-full blur-3xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <>
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover"
        loop
        autoPlay
        playsInline
        controls={false}
        preload="auto"
        disablePictureInPicture
        style={{ 
          filter: 'brightness(0.7) contrast(1.1) saturate(0.9)',
          transform: 'translateZ(0)',
          backfaceVisibility: 'hidden'
        }}
        webkit-playsinline="true"
        x5-playsinline="true"
        x5-video-player-type="h5"
        x5-video-player-fullscreen="true"
      >
        <source src={videoUrl} type="video/mp4" />
        Votre navigateur ne supporte pas la lecture vidéo.
      </video>

      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/50 pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_30%,_rgba(0,0,0,0.6)_100%)] pointer-events-none" />

      {!isLoaded && !hasError && (
        <div className="absolute inset-0 bg-black" />
      )}

      {isLoaded && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-30">
          {/* Conteneur principal avec design Matrix futuriste */}
          <div className="relative group flex items-center gap-2 opacity-60 hover:opacity-100 transition-all duration-300">
              
              {/* Icône de volume avec animations */}
              <button
                onClick={toggleMute}
                className="relative text-green-400/80 hover:text-white transition-all duration-300 
                           hover:scale-105 active:scale-95 p-1
                           filter drop-shadow(0 0 6px rgba(0,255,65,0.6))
                           hover:drop-shadow(0 0 10px rgba(255,255,255,0.6))
                           group/icon"
                aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 relative z-10" />
                ) : (
                  <Volume2 className="w-4 h-4 relative z-10" />
                )}
              </button>
              
              {/* Barre de volume ultra-design */}
              <div className="relative group/volume">
                {/* Conteneur principal de la barre */}
                <div 
                  className="volume-bar relative w-16 h-1.5 bg-black/40 rounded-full 
                             border border-green-400/30
                             hover:border-green-400/60 transition-all duration-300
                             overflow-hidden group/bar"
                  onClick={handleVolumeBarClick}
                  onMouseDown={handleMouseDown}
                >
                  {/* Barre de progression avec effets */}
                  <div 
                    className="absolute top-0 left-0 h-full rounded-full
                               bg-green-400
                               transition-all duration-300 ease-out
                               filter drop-shadow(0 0 4px rgba(0,255,65,0.6))"
                    style={{ width: `${volume * 100}%` }}
                  />
                  
                  {/* Curseur ultra-design */}
                  <div 
                    className="absolute top-1/2 transform -translate-y-1/2 w-3 h-3 
                               transition-all duration-200 ease-out
                               hover:scale-110 active:scale-95 z-10
                               group/cursor"
                    style={{ left: `calc(${volume * 100}% - 6px)` }}
                  >
                    {/* Corps principal du curseur */}
                    <div className="absolute inset-0 bg-white rounded-full 
                                   border border-green-400
                                   filter drop-shadow(0 0 4px rgba(0,255,65,0.8))
                                   hover:drop-shadow(0 0 6px rgba(255,255,255,0.6))
                                   transition-all duration-200" />
                  </div>
                </div>
              </div>
          </div>
        </div>
      )}
    </>
  );
};