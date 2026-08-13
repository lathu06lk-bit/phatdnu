import { ITEM_NAMES, ITEM_ICONS, SHOP_ITEMS } from './constants';

const GREEN = '#5aac4f';
const MONO = { fontFamily: 'monospace' };

function Btn({ children, onClick, color = GREEN, small = false }: { children: React.ReactNode; onClick: () => void; color?: string; small?: boolean }) {
  return (
    <button onClick={onClick}
      className={`${small ? 'px-4 py-1 text-xs' : 'px-10 py-3 text-lg'} font-bold rounded-lg transition-all duration-200 hover:scale-105 active:scale-95 block mx-auto mb-3`}
      style={{ ...MONO, background: `linear-gradient(180deg, ${color} 0%, ${color}aa 100%)`, color: '#fff',
        border: `3px solid ${color}88`, boxShadow: `0 3px 0 ${color}44, 0 4px 15px rgba(0,0,0,0.3)`,
        textShadow: '1px 1px 0 rgba(0,0,0,0.3)' }}>
      {children}
    </button>
  );
}

export function ShopPanel({ engine, onClose }: { engine: any; onClose: () => void }) {
  if (!engine) return null;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)' }} onClick={onClose}>
      <div className="p-4 rounded-lg max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto" style={{ background: '#1a1a2a', border: '2px solid #d4b440' }} onClick={e => e.stopPropagation()}>
        <h3 className="text-lg font-bold mb-3 text-center" style={{ ...MONO, color: '#d4b440' }}>💰 THƯƠNG NHÂN</h3>
        <p className="text-center text-xs mb-3" style={{ ...MONO, color: '#fff' }}>Xu của bạn: {engine.player.coins}</p>
        <div className="space-y-1">
          {SHOP_ITEMS.map((item, i) => {
            const canAfford = engine.player.coins >= item.price;
            return (
              <div key={i} className="flex items-center justify-between p-2 rounded cursor-pointer hover:brightness-110 transition-all"
                style={{ background: canAfford ? '#2a2a3a' : '#1a1a22', border: `1px solid ${canAfford ? '#d4b440' : '#333'}`, opacity: canAfford ? 1 : 0.5 }}
                onClick={() => { if (canAfford) { engine.buyItem(item); engine.onUIUpdate?.(); } }}>
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: '14px', lineHeight: 1 }}>{ITEM_ICONS[item.type] || '❔'}</span>
                  <span style={{ fontSize: '10px', color: '#fff', ...MONO }}>{ITEM_NAMES[item.type] || item.type}</span>
                </div>
                <span style={{ fontSize: '10px', color: '#d4b440', ...MONO }}>{item.price} 💰</span>
              </div>
            );
          })}
        </div>
        <p className="text-center text-xs opacity-40 mt-2" style={{ ...MONO, color: '#d4b440' }}>Nhấn ESC để đóng</p>
      </div>
    </div>
  );
}
