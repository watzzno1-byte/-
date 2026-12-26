import { useCallback, useEffect, useRef, useState } from 'react';
import { SudanLifeEngine } from './game/SudanLifeEngine';
import { SAVE_STORAGE_KEY } from './game/economy';
import { TitleScreen } from './components/TitleScreen';
import { HudOverlay } from './components/HudOverlay';
import { MapModal } from './components/MapModal';
import { DialogueModal } from './components/DialogueModal';
import { PhoneModal } from './components/PhoneModal';
import { PauseModal } from './components/PauseModal';
import { TouchControls } from './components/TouchControls';
import type {
  DialogueOption,
  DistrictId,
  GameHudSnapshot,
  MinimapSnapshot,
  OutfitId,
  QualityPreset,
  WeatherId,
} from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SudanLifeEngine | null>(null);

  const [hud, setHud] = useState<GameHudSnapshot | null>(null);
  const [minimap, setMinimap] = useState<MinimapSnapshot | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [hasSavedGame, setHasSavedGame] = useState(false);

  useEffect(() => {
    try {
      setHasSavedGame(Boolean(localStorage.getItem(SAVE_STORAGE_KEY)));
    } catch {
      setHasSavedGame(false);
    }

    const container = mountRef.current;
    if (!container) return;

    const engine = new SudanLifeEngine(
      container,
      (snap) => setHud(snap),
      (mini) => setMinimap(mini),
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keyboard shortcuts for Map [M] and Phone [Tab]
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!hud || hud.mode !== 'playing') return;
      if (e.code === 'KeyM') {
        e.preventDefault();
        setPhoneOpen(false);
        setMapOpen((prev) => !prev);
      } else if (e.code === 'Tab') {
        e.preventDefault();
        setMapOpen(false);
        setPhoneOpen((prev) => !prev);
      } else if (e.code === 'Escape') {
        if (mapOpen) setMapOpen(false);
        if (phoneOpen) setPhoneOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud, mapOpen, phoneOpen]);

  const handleStart = useCallback(() => {
    engineRef.current?.startGame();
  }, []);

  const handleContinue = useCallback(() => {
    engineRef.current?.startGame();
    engineRef.current?.loadGame();
  }, []);

  const handleSave = useCallback(() => {
    if (engineRef.current?.saveGame()) {
      setHasSavedGame(true);
    }
  }, []);

  const handleLoad = useCallback(() => {
    engineRef.current?.loadGame();
  }, []);

  const handleChooseDialogue = useCallback((opt: DialogueOption) => {
    engineRef.current?.chooseDialogueOption(opt);
  }, []);

  const handleSetWaypoint = useCallback((x: number, z: number, labelAr: string) => {
    engineRef.current?.setWaypoint(x, z, labelAr);
  }, []);

  const handleFastTravel = useCallback((dId: DistrictId) => {
    engineRef.current?.fastTravel(dId);
  }, []);

  const handleSetOutfit = useCallback((o: OutfitId) => {
    engineRef.current?.setOutfit(o);
  }, []);

  const handleSetWeather = useCallback((w: WeatherId) => {
    engineRef.current?.setWeather(w);
  }, []);

  const handleSetTime = useCallback((h: number) => {
    engineRef.current?.setTimeOfDay(h);
  }, []);

  const handleSetQuality = useCallback((q: QualityPreset) => {
    engineRef.current?.setQuality(q);
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#1b1612]" dir="rtl">
      {/* Isolated WebGL canvas container (never re-rendered on HUD updates) */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      {hud?.mode === 'title' && (
        <TitleScreen
          onStart={handleStart}
          hasSavedGame={hasSavedGame}
          onContinue={handleContinue}
        />
      )}

      {hud?.mode === 'playing' && (
        <>
          <HudOverlay
            hud={hud}
            minimap={minimap}
            suppressPrompt={mapOpen || phoneOpen}
            onOpenMap={() => {
              setPhoneOpen(false);
              setMapOpen(true);
            }}
            onOpenPhone={() => {
              setMapOpen(false);
              setPhoneOpen(true);
            }}
            onTogglePause={() => engineRef.current?.setPaused(true)}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onInteract={() => engineRef.current?.triggerInteract()}
          />

          {!mapOpen && !phoneOpen && !hud.activeDialogue && (
            <TouchControls
              onMove={(x, y) => engineRef.current?.setTouchInput(x, y)}
              onSprint={(a) => engineRef.current?.setTouchSprint(a)}
              onInteract={() => engineRef.current?.triggerInteract()}
              onOpenMap={() => setMapOpen(true)}
            />
          )}

          {hud.activeDialogue && !mapOpen && !phoneOpen && (
            <DialogueModal
              dialogue={hud.activeDialogue}
              onChoose={handleChooseDialogue}
              onClose={() => engineRef.current?.closeDialogue()}
            />
          )}

          {mapOpen && (
            <MapModal
              minimap={minimap}
              discoveredDistricts={hud.stats.discoveredDistricts}
              onClose={() => setMapOpen(false)}
              onSetWaypoint={handleSetWaypoint}
              onFastTravel={handleFastTravel}
            />
          )}

          {phoneOpen && (
            <PhoneModal
              hud={hud}
              onClose={() => setPhoneOpen(false)}
              onSetOutfit={handleSetOutfit}
              onSetWeather={handleSetWeather}
              onSetTime={handleSetTime}
              onSetQuality={handleSetQuality}
              onSave={handleSave}
              onLoad={handleLoad}
              onOpenMap={() => setMapOpen(true)}
            />
          )}
        </>
      )}

      {hud?.mode === 'paused' && (
        <PauseModal
          hud={hud}
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={() => engineRef.current?.resetGame()}
          onSave={handleSave}
        />
      )}
    </main>
  );
}
