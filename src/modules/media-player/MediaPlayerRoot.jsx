import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDesktopLayout } from "../../workspace/desktopRuntime/useDesktopLayout.js";
import { applyWindowSnap, constrainToViewport } from "../../workspace/desktopRuntime/windowSnap.js";
import { MainWindow } from "./components/MainWindow.jsx";
import { PlaylistWindow } from "./components/PlaylistWindow.jsx";
import { EqualizerWindow } from "./components/EqualizerWindow.jsx";
import { LibraryWindow } from "./components/LibraryWindow.jsx";
import { VisualizerWindow } from "./components/VisualizerWindow.jsx";
import { FriendsListeningPanel } from "./components/FriendsListeningPanel.jsx";
import { MiniPlayer } from "./components/MiniPlayer.jsx";
import { MobileMediaLayout } from "./components/MobileMediaLayout.jsx";
import { WindowFrame } from "./components/WindowFrame.jsx";
import { SkinRenderer } from "./components/SkinRenderer.jsx";
import { SkinPicker } from "./components/SkinPicker.jsx";
import { usePlayer } from "./hooks/usePlayer.js";
import { usePlaylist } from "./hooks/usePlaylist.js";
import { useEqualizer } from "./hooks/useEqualizer.js";
import { useVisualizer } from "./hooks/useVisualizer.js";
import { PlayerProvider } from "./store/playerStore.jsx";
import { STRINGS, windowTitle } from "./i18n/strings.js";
import { WINDOW_REGISTRY, classicLayout } from "./windowRegistry.js";
import {
  stackLayout,
} from "./lib/windowSnap.js";
import "./styles/media-player.css";

export default function MediaPlayerRoot() {
  useEffect(() => {
    document.body.classList.add("dmp-media-route");
    return () => document.body.classList.remove("dmp-media-route");
  }, []);

  return (
    <PlayerProvider>
      <SkinRenderer>
        <MediaPlayerDesktop />
      </SkinRenderer>
    </PlayerProvider>
  );
}

const MEDIA_PLAYER_ADDON_ID = "media-player";

function MediaPlayerDesktop() {
  const navigate = useNavigate();
  const desktopRef = useRef(null);
  const playlist = usePlaylist();
  const { windows, setWindows, layoutSource, profileKey, minimizeWindow, closeWindow } = useDesktopLayout({
    addonId: MEDIA_PLAYER_ADDON_ID,
    registry: WINDOW_REGISTRY,
    factoryLayout: classicLayout,
  });
  const [compact, setCompact] = useState(false);
  const [narrow, setNarrow] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 768px)").matches : false,
  );
  const [focusedId, setFocusedId] = useState("player.main");
  const narrowStackApplied = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    const applyNarrow = (isNarrow) => {
      setNarrow(isNarrow);
      // Mobile stays in full stacked UI with toolbar — compact is opt-in only.
      if (!isNarrow) {
        narrowStackApplied.current = false;
        return;
      }
      if (narrowStackApplied.current) return;
      narrowStackApplied.current = true;
      setCompact(false);
      setWindows((prevWindows) => {
        const stacked = stackLayout(WINDOW_REGISTRY).map((w) => {
          const keep =
            w.id === "player.main" || w.id === "player.playlist" || w.id === "player.library";
          return {
            ...w,
            visible: keep,
            minimized: false,
            rect: { ...w.rect, x: 0, width: Math.min(w.rect.width, 420) },
          };
        });
        return stacked.map((w) => {
          const prior = prevWindows.find((p) => p.id === w.id);
          return prior ? { ...w, zIndex: prior.zIndex || w.zIndex } : w;
        });
      });
      setFocusedId("player.main");
    };
    applyNarrow(mq.matches);
    const onChange = (e) => applyNarrow(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [setWindows]);

  const visualizerOpen = useMemo(
    () => windows.some((w) => w.id === "player.visualizer" && w.visible && !w.minimized),
    [windows],
  );

  const player = usePlayer({ tracks: playlist.tracks });

  const equalizer = useEqualizer(player.audioEngine);
  const visualizer = useVisualizer(player.audioEngine, visualizerOpen && player.isPlaying);

  useEffect(() => {
    playlist.loadDemo();
  }, [playlist]);

  const focus = useCallback((id) => {
    setFocusedId(id);
    setWindows((prev) => {
      const maxZ = Math.max(...prev.map((w) => w.zIndex), 0);
      return prev.map((w) => (w.id === id ? { ...w, zIndex: maxZ + 1 } : w));
    });
  }, []);

  const moveWindow = useCallback((id, rect) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, rect } : w)));
  }, []);

  const resizeWindow = useCallback((id, rect) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, rect } : w)));
  }, []);

  const getViewport = useCallback(() => {
    const el = desktopRef.current;
    if (!el) return { width: 1200, height: 720, topBar: 0, bottom: 0 };
    return { width: el.clientWidth, height: el.clientHeight, topBar: 0, bottom: 0 };
  }, []);

  const finishMove = useCallback((id, rect) => {
    setWindows((prev) => {
      const vp = getViewport();
      const constrained = constrainToViewport(rect, vp);
      const siblings = prev.map((w) => (w.id === id ? { ...w, rect: constrained } : w));
      const snapped = applyWindowSnap(id, constrained, siblings, WINDOW_REGISTRY, vp);
      return prev.map((w) => (w.id === id ? { ...w, rect: snapped } : w));
    });
  }, [getViewport]);

  const finishResize = useCallback((id, rect) => {
    setWindows((prev) => {
      const vp = getViewport();
      const next = constrainToViewport(rect, vp);
      return prev.map((w) => (w.id === id ? { ...w, rect: next } : w));
    });
  }, [getViewport]);

  const toggleWindow = useCallback((id) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, visible: !w.visible, minimized: false } : w)),
    );
  }, []);

  const resetLayout = useCallback(() => {
    setWindows(classicLayout());
    setFocusedId("player.main");
  }, []);

  const applyStackLayout = useCallback(() => {
    setWindows(stackLayout(WINDOW_REGISTRY));
    setFocusedId("player.main");
  }, []);

  const renderWindow = useMemo(() => {
    const map = {
      "player.main": (
        <MainWindow
          player={player}
          onToggleCompact={() => setCompact((c) => !c)}
          onOpenPlaylist={() => toggleWindow("player.playlist")}
          onOpenSound={() => toggleWindow("player.eq")}
        />
      ),
      "player.playlist": (
        <PlaylistWindow
          tracks={playlist.tracks}
          currentId={player.currentTrack?.id}
          onSelect={(track) => player.play(track)}
        />
      ),
      "player.eq": (
        <EqualizerWindow
          presets={equalizer.presets}
          presetId={equalizer.presetId}
          bands={equalizer.bands}
          onPreset={equalizer.applyPreset}
          onChange={equalizer.setBand}
          onReset={equalizer.reset}
        />
      ),
      "player.library": (
        <LibraryWindow
          tracks={playlist.tracks}
          onPlay={(t) => player.play(t)}
          onAddFiles={playlist.addLocalFiles}
        />
      ),
      "player.visualizer": (
        <VisualizerWindow
          analyser={visualizer.analyser}
          isPlaying={player.isPlaying}
          hasTrack={Boolean(player.currentTrack)}
        />
      ),
      "player.friends": <FriendsListeningPanel />,
    };
    return map;
  }, [player, playlist, equalizer, visualizer.analyser, toggleWindow]);

  if (narrow && !compact) {
    return (
      <MobileMediaLayout
        player={player}
        playlist={playlist}
        equalizer={equalizer}
        onToggleCompact={() => setCompact(true)}
      />
    );
  }

  if (compact) {
    return (
      <div className={`dmp-desktop dmp-desktop--compact${narrow ? " dmp-desktop--narrow" : ""}`}>
        <div className="dmp-toolbar dmp-toolbar--safe">
          <button
            type="button"
            className="dmp-toolbar__btn dmp-toolbar__back"
            onClick={() => navigate("/")}
          >
            ← {STRINGS.back}
          </button>
          <div className="dmp-toolbar__brand-block">
            <span className="dmp-toolbar__brand">{STRINGS.appName}</span>
          </div>
          <button type="button" className="dmp-toolbar__btn" onClick={() => setCompact(false)} title={STRINGS.expand}>
            {STRINGS.expand}
          </button>
        </div>
        <MiniPlayer player={player} onExpand={() => setCompact(false)} />
      </div>
    );
  }

  return (
    <div className="dmp-desktop" ref={desktopRef}>
      <div className="dmp-toolbar dmp-toolbar--safe">
        <button
          type="button"
          className="dmp-toolbar__btn dmp-toolbar__back"
          onClick={() => {
            navigate("/");
          }}
        >
          ← {STRINGS.back}
        </button>
        <div className="dmp-toolbar__brand-block">
          <span className="dmp-toolbar__brand">{STRINGS.appName}</span>
          <span className="dmp-toolbar__tagline">{STRINGS.appSubtitle}</span>
          {profileKey ? (
            <span className="dmp-toolbar__tagline" title={`Perfil Desktop (${layoutSource})`}>
              · {profileKey}
            </span>
          ) : null}
        </div>
        <SkinPicker />
        <button type="button" className="dmp-toolbar__btn" onClick={applyStackLayout} title={STRINGS.layoutStack}>
          ⊟ {STRINGS.layoutStack}
        </button>
        <button type="button" className="dmp-toolbar__btn" onClick={resetLayout} title={STRINGS.layoutGrid}>
          ⊞ {STRINGS.layoutGrid}
        </button>
        {WINDOW_REGISTRY.map((w) => (
          <button key={w.id} type="button" className="dmp-toolbar__btn" onClick={() => toggleWindow(w.id)}>
            {windowTitle(w.id)}
          </button>
        ))}
      </div>

      {windows
        .filter((w) => w.visible && !w.minimized)
        .sort((a, b) => a.zIndex - b.zIndex)
        .map((w) => (
          <WindowFrame
            key={w.id}
            id={w.id}
            title={windowTitle(w.id)}
            rect={w.rect}
            zIndex={w.zIndex}
            focused={focusedId === w.id}
            interactionLocked={false}
            onFocus={() => focus(w.id)}
            onMove={(r) => moveWindow(w.id, r)}
            onMoveEnd={(r) => finishMove(w.id, r)}
            onResize={(r) => resizeWindow(w.id, r)}
            onResizeEnd={(r) => finishResize(w.id, r)}
            onClose={() => closeWindow(w.id)}
            onMinimize={() => minimizeWindow(w.id)}
          >
            {renderWindow[w.id]}
          </WindowFrame>
        ))}
    </div>
  );
}
