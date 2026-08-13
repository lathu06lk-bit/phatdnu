import { useRef, useEffect, useCallback, useState } from 'react';
import { GameEngine } from './engine';
import { GameState, HighScore, SkillTree, PlayerStructureType } from './constants';

export function useGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [gameState, setGameState] = useState<GameState>(GameState.Start);
  const [score, setScore] = useState(0);
  const [highScores, setHighScores] = useState<HighScore[]>([]);
  const [uiTick, setUiTick] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(canvas);
    engineRef.current = engine;
    engine.onStateChange = (state: GameState, finalScore?: number) => {
      setGameState(state);
      if (finalScore !== undefined) { setScore(finalScore); setHighScores([...engine.highScores]); }
    };
    engine.onUIUpdate = () => setUiTick(t => t + 1);
    setHighScores([...engine.highScores]);
    engine.start();
    window.addEventListener('keydown', engine.handleKeyDown);
    window.addEventListener('keyup', engine.handleKeyUp);
    // Safety net: if the window/tab loses focus while a key is physically held down (alt-tab,
    // switching apps, opening devtools...), the browser never sends a matching keyup — the key
    // stays stuck "held" in engine.keys forever and the character keeps moving on its own.
    // Clearing on blur guarantees no key can stay stuck like that. Same idea for touch: if a
    // finger is down on the virtual joystick when the app loses focus (switching apps, an
    // incoming call, pulling down notifications), the matching touchend/touchcancel can be
    // swallowed by the OS instead of delivered to the page — leaving the character walking by
    // itself in whatever direction was last held.
    const onBlur = () => { engine.keys.clear(); engine.isTouching = false; engine.touchDir = { x: 0, y: 0 }; };
    window.addEventListener('blur', onBlur);
    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    
    const observer = new ResizeObserver(() => {
      engine.resize();
    });
    observer.observe(canvas);

    // Desktop mouse: move to aim, left-click to attack, wheel to zoom
    const onMouseMove = (e: MouseEvent) => engine.handlePointerMove(e.clientX, e.clientY);
    const onMouseLeave = () => engine.handlePointerLeave();
    const onMouseDown = (e: MouseEvent) => { if (e.button === 0) engine.attackTowardsPointer(e.clientX, e.clientY); };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); engine.handleWheelZoom(e.deltaY); };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mouseleave', onMouseLeave);
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('contextmenu', onContextMenu);

    // Save progress when the tab is hidden/closed so nothing is lost
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        engine.autoSave(0, true);
        engine.keys.clear(); engine.isTouching = false; engine.touchDir = { x: 0, y: 0 };
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeunload', onVisibility);

    return () => {
      engine.stop();
      observer.disconnect();
      window.removeEventListener('keydown', engine.handleKeyDown);
      window.removeEventListener('keyup', engine.handleKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mouseleave', onMouseLeave);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeunload', onVisibility);
    };
  }, []);

  const getEngine = useCallback(() => engineRef.current, []);
  const startGame = useCallback((name?: string, skin?: number, startingPet?: string, gender?: 'male' | 'female') => {
    if (engineRef.current) {
      engineRef.current.stop();
      engineRef.current.startGame(name, skin, startingPet, gender);
      engineRef.current.start();
    }
  }, []);
  const continueGame = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.stop();
      const ok = engineRef.current.continueGame();
      if (ok) {
        engineRef.current.start();
      }
    }
  }, []);
  const hasSave = useCallback((slot: number = 0) => engineRef.current?.hasSave(slot) ?? false, []);
  const pauseGame = useCallback(() => engineRef.current?.pause(), []);
  const resumeGame = useCallback(() => engineRef.current?.resume(), []);
  const quitToMenu = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.state = GameState.Start;
      engineRef.current.stop();
    }
    setGameState(GameState.Start);
  }, []);
  const restartGame = useCallback((name?: string, skin?: number, startingPet?: string, gender?: 'male' | 'female') => {
    if (engineRef.current) {
      engineRef.current.stop();
      engineRef.current.startGame(name, skin, startingPet, gender);
      engineRef.current.start();
    }
  }, []);
  const respawnPlayer = useCallback(() => engineRef.current?.respawn(), []);
  const toggleFullscreen = useCallback(() => engineRef.current?.toggleFullscreen(), []);
  const saveGame = useCallback((slot: number = 0) => { engineRef.current?.autoSave(slot); return engineRef.current?.hasSave(slot) ?? false; }, []);
  const exportSave = useCallback((slot: number = 0) => {
    const data = localStorage.getItem(`phatcraft_save_${slot}`);
    if (!data) return;
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `phatcraft_save_${slot}.json`;
    a.click();
  }, []);
  const importSave = useCallback((slot: number, file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = e.target?.result as string;
      localStorage.setItem(`phatcraft_save_${slot}`, data);
      window.location.reload(); // Simplest way to load the new save
    };
    reader.readAsText(file);
  }, []);
  const talkToNearby = useCallback(() => engineRef.current?.talkToNearby(), []);
  const closeDialog = useCallback(() => engineRef.current?.closeDialog(), []);
  const turnInQuest = useCallback((npc: any) => engineRef.current?.turnInNpc(npc), []);
  const upgradeSkill = useCallback((skill: SkillTree) => engineRef.current?.upgradeSkill(skill), []);
  const placeStructure = useCallback((type: PlayerStructureType, x: number, y: number) => engineRef.current?.placeStructure(type, x, y), []);
  const handleJoystickMove = useCallback((dx: number, dy: number) => {
    if (engineRef.current) { engineRef.current.touchDir = { x: dx, y: dy }; engineRef.current.isTouching = true; }
  }, []);
  const handleJoystickEnd = useCallback(() => {
    if (engineRef.current) { engineRef.current.touchDir = { x: 0, y: 0 }; engineRef.current.isTouching = false; }
  }, []);
  const handleAttack = useCallback(() => { if (engineRef.current) engineRef.current.touchAttack = true; }, []);
  const handleDodge = useCallback(() => { if (engineRef.current) engineRef.current.touchDodge = true; }, []);
  const handleJump = useCallback(() => { if (engineRef.current) engineRef.current.touchJump = true; }, []);
  const claimDailyLogin = useCallback(() => engineRef.current?.claimDailyLogin(), []);
  const claimDailyQuest = useCallback((id: string) => engineRef.current?.claimDailyQuest(id), []);
  const spinLuckyWheel = useCallback(() => engineRef.current?.spinLuckyWheel() ?? -1, []);

  return {
    canvasRef, gameState, score, highScores, uiTick,
    getEngine, startGame, continueGame, hasSave, pauseGame, resumeGame, quitToMenu, restartGame, respawnPlayer,
    handleJoystickMove, handleJoystickEnd, handleAttack, handleDodge, handleJump, toggleFullscreen,
    saveGame, exportSave, importSave, talkToNearby, closeDialog, turnInQuest, upgradeSkill, placeStructure,
    claimDailyLogin, claimDailyQuest, spinLuckyWheel,
  };
}
