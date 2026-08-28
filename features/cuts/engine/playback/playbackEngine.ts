import { useCallback, useEffect, useRef, useState } from "react";

type UsePlaybackEngineProps = {
  duration: number;
};

export function usePlaybackEngine({
  duration,
}: UsePlaybackEngineProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const offsetRef = useRef<number>(0);

  // Media (video/audio/etc.) can subscribe to timeline resets/seeks.
  const mediaResetHandlersRef = useRef(
    new Set<(time: number) => void>()
  );

  const registerMediaResetHandler = useCallback(
    (handler: (time: number) => void) => {
      mediaResetHandlersRef.current.add(handler);

      return () => {
        mediaResetHandlersRef.current.delete(handler);
      };
    },
    []
  );

  const notifyMediaResetHandlers = useCallback((time: number) => {
    mediaResetHandlersRef.current.forEach(handler => {
      try {
        handler(time);
      } catch (err) {
        console.warn("Media reset handler failed:", err);
      }
    });
  }, []);

  const tick = useCallback(
    (timestamp: number) => {
      if (startRef.current === 0) {
        startRef.current = timestamp;
      }

      const elapsed = (timestamp - startRef.current) / 1000;
      const next = offsetRef.current + elapsed;

      if (next >= duration) {
        setCurrentTime(duration);
        setIsPlaying(false);

        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }

        return;
      }

      setCurrentTime(next);
      rafRef.current = requestAnimationFrame(tick);
    },
    [duration]
  );

  const play = useCallback(() => {
    if (isPlaying) return;

    if (currentTime >= duration - 0.05) {
      offsetRef.current = 0;
      setCurrentTime(0);
      notifyMediaResetHandlers(0);
    }

    setIsPlaying(true);
    startRef.current = 0;

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(tick);
  }, [
    isPlaying,
    currentTime,
    duration,
    tick,
    notifyMediaResetHandlers,
  ]);

  const pause = useCallback(() => {
    if (!isPlaying) return;

    setIsPlaying(false);

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    offsetRef.current = currentTime;
  }, [isPlaying, currentTime]);

  const stop = useCallback(() => {
    setIsPlaying(false);

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    startRef.current = 0;
    offsetRef.current = 0;
    setCurrentTime(0);

    notifyMediaResetHandlers(0);
  }, [notifyMediaResetHandlers]);

  const seek = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(time, duration));

      offsetRef.current = clamped;
      setCurrentTime(clamped);

      if (isPlaying) {
        startRef.current = 0;
      }

      notifyMediaResetHandlers(clamped);
    },
    [duration, isPlaying, notifyMediaResetHandlers]
  );

  const toggle = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, play, pause]);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }

      mediaResetHandlersRef.current.clear();
    };
  }, []);

  return {
    isPlaying,
    currentTime,
    play,
    pause,
    stop,
    seek,
    toggle,
    registerMediaResetHandler,
  };
}