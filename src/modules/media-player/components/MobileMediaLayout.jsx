import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MainWindow } from "./MainWindow.jsx";
import { PlaylistWindow } from "./PlaylistWindow.jsx";
import { EqualizerWindow } from "./EqualizerWindow.jsx";
import { LibraryWindow } from "./LibraryWindow.jsx";
import { STRINGS } from "../i18n/strings.js";

/**
 * Mobile hierarchy: Player → collapsible Queue → Sound sheet → Library entry.
 * Single scroll container so panels are not clipped.
 */
export function MobileMediaLayout({
  player,
  playlist,
  equalizer,
  onToggleCompact,
}) {
  const navigate = useNavigate();
  const [queueOpen, setQueueOpen] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const activePreset = useMemo(() => {
    const found = equalizer.presets?.find((p) => p.id === equalizer.presetId);
    if (found) return found.label;
    if (equalizer.presetId === "custom") return STRINGS.presetCustom;
    return STRINGS.presetNormal;
  }, [equalizer.presets, equalizer.presetId]);

  const trackCount = playlist.tracks?.length || 0;

  if (libraryOpen) {
    return (
      <div className="dmp-desktop dmp-desktop--narrow dmp-desktop--mobile-shell">
        <div className="dmp-toolbar dmp-toolbar--safe">
          <button
            type="button"
            className="dmp-toolbar__btn dmp-toolbar__back"
            onClick={() => setLibraryOpen(false)}
          >
            ← {STRINGS.libraryBack}
          </button>
          <div className="dmp-toolbar__brand-block">
            <span className="dmp-toolbar__brand">{STRINGS.library}</span>
          </div>
        </div>
        <div className="dmp-mobile-scroll">
          <section className="dmp-mobile-panel dmp-mobile-panel--library" aria-label={STRINGS.library}>
            <LibraryWindow
              tracks={playlist.tracks}
              onPlay={(t) => player.play(t)}
              onAddFiles={playlist.addLocalFiles}
            />
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="dmp-desktop dmp-desktop--narrow dmp-desktop--mobile-shell">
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
        <button
          type="button"
          className="dmp-toolbar__btn"
          onClick={onToggleCompact}
          title={STRINGS.miniPlayer}
        >
          {STRINGS.miniPlayer}
        </button>
      </div>

      <div className="dmp-mobile-scroll">
        <section className="dmp-mobile-panel dmp-mobile-panel--player" aria-label={STRINGS.appName}>
          <MainWindow
            player={player}
            onToggleCompact={onToggleCompact}
            onOpenPlaylist={() => setQueueOpen(true)}
            onOpenSound={() => setSoundOpen(true)}
          />
        </section>

        <section className="dmp-mobile-panel dmp-mobile-panel--queue">
          <button
            type="button"
            className="dmp-collapse-summary"
            aria-expanded={queueOpen}
            onClick={() => setQueueOpen((v) => !v)}
          >
            <span className="dmp-collapse-summary__label">
              {trackCount ? STRINGS.queueCollapsed(trackCount) : STRINGS.queueEmpty}
            </span>
            <span className="dmp-collapse-summary__chevron" aria-hidden="true">
              {queueOpen ? "▲" : "▼"}
            </span>
          </button>
          {queueOpen ? (
            <div className="dmp-collapse-body">
              <PlaylistWindow
                tracks={playlist.tracks}
                currentId={player.currentTrack?.id}
                onSelect={(track) => player.play(track)}
              />
            </div>
          ) : null}
        </section>

        <section className="dmp-mobile-panel dmp-mobile-panel--sound">
          <button
            type="button"
            className="dmp-sound-row"
            onClick={() => setSoundOpen(true)}
            aria-haspopup="dialog"
          >
            <span className="dmp-sound-row__icon" aria-hidden="true">
              ♪
            </span>
            <span className="dmp-sound-row__meta">
              <strong>{STRINGS.soundRowLabel}</strong>
              <small>{activePreset}</small>
            </span>
            <span className="dmp-sound-row__action">{STRINGS.openSound}</span>
          </button>
        </section>

        <section className="dmp-mobile-panel dmp-mobile-panel--library-entry">
          <button
            type="button"
            className="dmp-library-entry"
            onClick={() => setLibraryOpen(true)}
          >
            <span>{STRINGS.exploreLibrary}</span>
            <span aria-hidden="true">→</span>
          </button>
        </section>
      </div>

      {soundOpen ? (
        <div className="dmp-sheet" role="dialog" aria-modal="true" aria-label={STRINGS.soundTitle}>
          <button
            type="button"
            className="dmp-sheet__backdrop"
            aria-label={STRINGS.soundSheetClose}
            onClick={() => setSoundOpen(false)}
          />
          <div className="dmp-sheet__panel">
            <div className="dmp-sheet__grab" aria-hidden="true" />
            <div className="dmp-sheet__header">
              <h3>{STRINGS.soundTitle}</h3>
              <button type="button" className="dmp-toolbar__btn" onClick={() => setSoundOpen(false)}>
                {STRINGS.soundSheetClose}
              </button>
            </div>
            <div className="dmp-sheet__body">
              <EqualizerWindow
                presets={equalizer.presets}
                presetId={equalizer.presetId}
                bands={equalizer.bands}
                onPreset={equalizer.applyPreset}
                onChange={equalizer.setBand}
                onReset={equalizer.reset}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
