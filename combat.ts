import { GameEngine } from './engine';

export function handlePlayerAttack(engine: GameEngine) {
    // Logic tấn công cũ từ engine.ts chuyển sang đây
    void engine;
}

export function handleDash(engine: GameEngine) {
    if (engine.player.stamina < 20) return;
    engine.player.stamina -= 20;
    // Thêm logic Dash (di chuyển nhanh)
}
