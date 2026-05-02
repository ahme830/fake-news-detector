import { useEffect } from 'react';

export default function ModelPanel({ modelStatus }) {
  const { stage, message, pct } = modelStatus;

  const isReady = stage === 'ready';
  const isError = stage === 'error';

  const stageColors = {
    idle: 'var(--text-dim)',
    loading_encoder: 'var(--accent-cyan)',
    checking_cache: 'var(--accent-cyan)',
    encoding: 'var(--color-amber)',
    training: 'var(--color-amber)',
    ready: 'var(--color-green)',
    error: 'var(--color-red)',
  };

  const color = stageColors[stage] || 'var(--accent-cyan)';

  const stageLabels = {
    idle: 'STANDBY',
    loading_encoder: 'LOADING_ENCODER',
    checking_cache: 'CHECKING_CACHE',
    encoding: 'VECTORIZING_DATA',
    training: 'TRAINING_MODEL',
    ready: 'MODEL_ONLINE',
    error: 'SYSTEM_ERROR',
  };

  return (
    <div className="panel model-panel" style={{
      borderLeft: `3px solid ${color}`,
      transition: 'border-color 0.5s ease'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 className="mono" style={{ fontSize: '13px', color: 'var(--accent-cyan)' }}>LOCAL_ML_ENGINE</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            width: '8px', height: '8px', borderRadius: '50%',
            backgroundColor: color,
            boxShadow: `0 0 8px ${color}`,
            animation: isReady ? 'none' : 'pulse 1.5s ease-in-out infinite'
          }} />
          <span className="mono" style={{ fontSize: '11px', color }}>{stageLabels[stage] || stage}</span>
        </div>
      </div>

      {/* Progress Bar */}
      {!isReady && !isError && (
        <div style={{ marginBottom: '8px' }}>
          <div style={{
            height: '4px',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '2px',
            overflow: 'hidden'
          }}>
            <div style={{
              height: '100%',
              width: `${pct}%`,
              background: `linear-gradient(90deg, var(--accent-cyan), var(--color-green))`,
              borderRadius: '2px',
              transition: 'width 0.6s ease',
              boxShadow: '0 0 8px var(--accent-cyan-glow)'
            }} />
          </div>
          <p className="mono" style={{ fontSize: '11px', color: 'var(--text-dim)', marginTop: '6px' }}>{message}</p>
        </div>
      )}

      {isReady && (
        <p className="mono" style={{ fontSize: '11px', color: 'var(--color-green)' }}>
          ✓ Universal Sentence Encoder + Classifier ready. No API key required.
        </p>
      )}

      {isError && (
        <p className="mono" style={{ fontSize: '11px', color: 'var(--color-red)' }}>{message}</p>
      )}
    </div>
  );
}
