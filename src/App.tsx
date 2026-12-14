import { useEffect, useState, useCallback, useRef } from 'react';
import {
  BUDDIES,
  ERA_ICONS,
  getCosmicEra,
  getTreeUpgradeCost,
  getBuddyCost,
  getMagicUpgradeCost,
  formatStars,
} from './data/gameData';
import { sound } from './utils/sound';
import { CanvasStage } from './components/CanvasStage';
import { ResetModal } from './components/Modals';
import {
  MoonIcon,
  ResetIcon,
  SoundIcon,
  StarIcon,
  SunIcon,
} from './components/Icons';
import './App.css';

interface SaveState {
  stars: number;
  treeLevel: number;
  magicLevel: number;
  buddies: Record<string, number>;
  muted: boolean;
  lastSavedAt: number;
}

const SAVE_KEY = 'starlight-island-v4';

const DEFAULT_SAVE: SaveState = {
  stars: 0,
  treeLevel: 1,
  magicLevel: 0,
  buddies: {},
  muted: false,
  lastSavedAt: Date.now(),
};

function loadSave(): { state: SaveState; offlineGain: number } {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: DEFAULT_SAVE, offlineGain: 0 };
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const merged: SaveState = {
      ...DEFAULT_SAVE,
      ...parsed,
      buddies: parsed.buddies || {},
    };
    const elapsedSec = Math.min(
      3600,
      Math.max(0, Math.floor((Date.now() - (merged.lastSavedAt || Date.now())) / 1000))
    );
    let totalBuddies = 0;
    for (const b of BUDDIES) {
      totalBuddies += merged.buddies[b.id] || 0;
    }
    const offlineGain =
      elapsedSec >= 20 && totalBuddies > 0
        ? Math.max(5, Math.floor((elapsedSec / 6) * totalBuddies))
        : 0;
    return { state: merged, offlineGain };
  } catch {
    return { state: DEFAULT_SAVE, offlineGain: 0 };
  }
}

export function App() {
  const initialRef = useRef<{ state: SaveState; offlineGain: number } | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadSave();
  }

  const [state, setState] = useState<SaveState>(initialRef.current.state);
  const [offlineReward, setOfflineReward] = useState<number>(initialRef.current.offlineGain);
  const [isNight, setIsNight] = useState(false);
  const [rainbowCharge, setRainbowCharge] = useState(0);
  const [rainbowActive, setRainbowActive] = useState(false);
  const [multiBallActive, setMultiBallActive] = useState(false);
  const [multiBallCooldown, setMultiBallCooldown] = useState(0);
  const [combo, setCombo] = useState(0);
  const [jarPop, setJarPop] = useState(false);
  const [celebrateTrigger, setCelebrateTrigger] = useState(0);
  const [showReset, setShowReset] = useState(false);

  useEffect(() => {
    sound.setMuted(state.muted);
  }, [state.muted]);

  useEffect(() => {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({ ...state, lastSavedAt: Date.now() })
      );
    } catch {
      // ignore
    }
  }, [state]);

  useEffect(() => {
    const timer = setInterval(() => {
      setIsNight((prev) => !prev);
    }, 45000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!rainbowActive) return;
    const t = setTimeout(() => {
      setRainbowActive(false);
      setRainbowCharge(0);
    }, 8000);
    return () => clearTimeout(t);
  }, [rainbowActive]);

  useEffect(() => {
    if (!multiBallActive) return;
    const t = setTimeout(() => {
      setMultiBallActive(false);
      setMultiBallCooldown(14);
    }, 8000);
    return () => clearTimeout(t);
  }, [multiBallActive]);

  useEffect(() => {
    if (multiBallCooldown <= 0) return;
    const t = setTimeout(() => setMultiBallCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [multiBallCooldown]);

  const currentEra = getCosmicEra(state.treeLevel);
  const nextMilestone =
    currentEra === 0 ? 25 : currentEra === 1 ? 50 : currentEra === 2 ? 75 : currentEra === 3 ? 100 : null;
  const nextEraIcon =
    currentEra === 0 ? '☁️' : currentEra === 1 ? '🌍' : currentEra === 2 ? '🪐' : currentEra === 3 ? '🌌' : null;

  const handleCollectStar = useCallback((amount: number) => {
    setJarPop(true);
    setTimeout(() => setJarPop(false), 120);
    setState((prev) => ({
      ...prev,
      stars: prev.stars + amount,
    }));
  }, []);

  const handleShotFired = useCallback(
    (chargeGain: number) => {
      if (rainbowActive) return;
      setRainbowCharge((prev) => {
        const next = Math.min(100, prev + chargeGain);
        if (next >= 100) {
          sound.playLevelUp();
          setRainbowActive(true);
          setCelebrateTrigger((c) => c + 1);
          return 100;
        }
        return next;
      });
    },
    [rainbowActive]
  );

  const treeCost = getTreeUpgradeCost(state.treeLevel);
  const canUpgradeTree = state.stars >= treeCost;

  const nextBuddy = (() => {
    for (const b of BUDDIES) {
      if ((state.buddies[b.id] || 0) === 0) return b;
    }
    let cheapest = BUDDIES[0];
    let minCost = getBuddyCost(cheapest, state.buddies[cheapest.id] || 0);
    for (const b of BUDDIES) {
      const c = getBuddyCost(b, state.buddies[b.id] || 0);
      if (c < minCost) {
        minCost = c;
        cheapest = b;
      }
    }
    return cheapest;
  })();

  const buddyCount = state.buddies[nextBuddy.id] || 0;
  const buddyCost = getBuddyCost(nextBuddy, buddyCount);
  const canBuyBuddy = state.stars >= buddyCost;

  const magicCost = getMagicUpgradeCost(state.magicLevel);
  const canBuyMagic = state.stars >= magicCost;
  const nextStarTier: 0 | 1 | 2 = state.magicLevel >= 3 ? 2 : 1;

  const handleUpgradeTree = () => {
    if (!canUpgradeTree) return;
    sound.playLevelUp();
    const oldEra = getCosmicEra(state.treeLevel);
    const newLevel = state.treeLevel + 1;
    const newEra = getCosmicEra(newLevel);
    if (newEra > oldEra) {
      setCelebrateTrigger((c) => c + 1);
    }
    setState((prev) => ({
      ...prev,
      stars: prev.stars - treeCost,
      treeLevel: newLevel,
    }));
  };

  const handleBuyBuddy = () => {
    if (!canBuyBuddy) return;
    sound.playLevelUp();
    if (buddyCount === 0) {
      setCelebrateTrigger((c) => c + 1);
    }
    setState((prev) => ({
      ...prev,
      stars: prev.stars - buddyCost,
      buddies: {
        ...prev.buddies,
        [nextBuddy.id]: (prev.buddies[nextBuddy.id] || 0) + 1,
      },
    }));
  };

  const handleBuyMagic = () => {
    if (!canBuyMagic) return;
    sound.playLevelUp();
    setCelebrateTrigger((c) => c + 1);
    setState((prev) => ({
      ...prev,
      stars: prev.stars - magicCost,
      magicLevel: prev.magicLevel + 1,
    }));
  };

  const handleActivateMultiBall = () => {
    if (multiBallActive || multiBallCooldown > 0) return;
    sound.playLevelUp();
    setMultiBallActive(true);
  };

  const handleReset = () => {
    setState({ ...DEFAULT_SAVE, lastSavedAt: Date.now() });
    setRainbowCharge(0);
    setRainbowActive(false);
    setMultiBallActive(false);
    setMultiBallCooldown(0);
    setShowReset(false);
  };

  return (
    <div className="toy-shell">
      <header className="toy-header">
        <div className="hud-left">
          <div className="stage-pill">
            <span>{ERA_ICONS[currentEra]}</span>
            <span className="lv-tag">{state.treeLevel}</span>
            {nextMilestone && nextEraIcon && (
              <span className="next-goal-tag">→ {nextEraIcon} {nextMilestone}</span>
            )}
          </div>
        </div>

        <div className={`star-jar ${jarPop ? 'jar-pop' : ''}`}>
          <StarIcon size={28} tier={0} />
          <span className="jar-count">{formatStars(state.stars)}</span>
        </div>

        <div className="hud-btns">
          <button
            type="button"
            className="hud-btn"
            onClick={() => setIsNight((n) => !n)}
            aria-label="Day or Night"
          >
            {isNight ? <MoonIcon size={22} /> : <SunIcon size={22} />}
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={() => setState((p) => ({ ...p, muted: !p.muted }))}
            aria-label="Mute"
          >
            <SoundIcon size={22} muted={state.muted} />
          </button>
          <button
            type="button"
            className="hud-btn"
            onClick={() => setShowReset(true)}
            aria-label="Reset"
          >
            <ResetIcon size={20} />
          </button>
        </div>
      </header>

      <div className="rainbow-bar-wrap">
        <div
          className={`rainbow-bar-fill ${rainbowActive ? 'active' : ''}`}
          style={{ width: `${rainbowActive ? 100 : rainbowCharge}%` }}
        />
        <span className="rainbow-bar-label">
          {combo >= 2
            ? `🔥 ×${combo}`
            : rainbowActive
              ? '🌈 ×2'
              : `🌈 ${rainbowCharge}%`}
        </span>
      </div>

      <main className="stage-container">
        <CanvasStage
          treeLevel={state.treeLevel}
          magicLevel={state.magicLevel}
          buddies={state.buddies}
          isNight={isNight}
          rainbowActive={rainbowActive}
          multiBallActive={multiBallActive}
          celebrateTrigger={celebrateTrigger}
          onCollectStar={handleCollectStar}
          onShotFired={handleShotFired}
          onComboChange={setCombo}
        />
      </main>

      <footer className="toy-dock">
        <button
          type="button"
          className={`toy-btn btn-water ${canUpgradeTree ? 'ready' : ''}`}
          disabled={!canUpgradeTree}
          onClick={handleUpgradeTree}
          aria-label="Water Tree"
        >
          <img src="./assets/icon-water.png" alt="" className="toy-sprite-icon" />
          <div className="toy-cost-pill">
            <StarIcon size={18} tier={0} />
            <span>{formatStars(treeCost)}</span>
          </div>
        </button>

        <button
          type="button"
          className={`toy-btn btn-buddy ${canBuyBuddy ? 'ready' : ''}`}
          disabled={!canBuyBuddy}
          onClick={handleBuyBuddy}
          aria-label="Summon Skill Ball"
        >
          <img
            src={`./assets/buddy-${nextBuddy.id}.png`}
            alt=""
            className="toy-sprite-icon"
          />
          <div className="toy-cost-pill">
            <StarIcon size={18} tier={0} />
            <span>{formatStars(buddyCost)}</span>
          </div>
        </button>

        <button
          type="button"
          className={`toy-btn btn-magic ${canBuyMagic ? 'ready' : ''}`}
          disabled={!canBuyMagic}
          onClick={handleBuyMagic}
          aria-label="Magic Upgrade"
        >
          <div className="magic-pair">
            <img src="./assets/icon-wand.png" alt="" className="toy-sprite-icon" />
            <StarIcon size={20} tier={nextStarTier} />
          </div>
          <div className="toy-cost-pill">
            <StarIcon size={18} tier={0} />
            <span>{formatStars(magicCost)}</span>
          </div>
        </button>

        <button
          type="button"
          className={`toy-btn btn-magnet ${!multiBallActive && multiBallCooldown === 0 ? 'ready' : ''}`}
          disabled={multiBallActive || multiBallCooldown > 0}
          onClick={handleActivateMultiBall}
          aria-label="Multi Ball"
        >
          <div className="magic-pair">
            <StarIcon size={20} tier={0} />
            <StarIcon size={24} tier={1} />
            <StarIcon size={20} tier={0} />
          </div>
          <div className="toy-cost-pill">
            <span>
              {multiBallActive
                ? '⚡ ×3'
                : multiBallCooldown > 0
                  ? `${multiBallCooldown}s`
                  : '×3'}
            </span>
          </div>
        </button>
      </footer>

      {offlineReward > 0 && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3.2rem', marginBottom: 8 }}>🎁</div>
            <div className="math-question" style={{ marginBottom: 18 }}>
              +{formatStars(offlineReward)} ⭐
            </div>
            <button
              type="button"
              className="btn-collect"
              onClick={() => {
                sound.playLevelUp();
                handleCollectStar(offlineReward);
                setOfflineReward(0);
              }}
            >
              ✓
            </button>
          </div>
        </div>
      )}

      {showReset && (
        <ResetModal
          onConfirmReset={handleReset}
          onClose={() => setShowReset(false)}
        />
      )}
    </div>
  );
}

export default App;
