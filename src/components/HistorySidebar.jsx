import React from 'react';

export default function HistorySidebar({ history, onLoadHistory }) {
  return (
    <div className="panel sidebar glow-box" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <h2 className="mono" style={{ color: 'var(--accent-cyan)', fontSize: '16px', borderBottom: '1px solid var(--accent-cyan-dim)', paddingBottom: '10px', marginBottom: '15px' }}>
        ANALYSIS_LOGS
      </h2>
      
      {history.length === 0 ? (
        <p className="mono" style={{ color: 'var(--text-dim)', fontSize: '12px', textAlign: 'center', marginTop: '20px' }}>NO_PREVIOUS_SCANS</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto' }}>
          {history.map((item, idx) => {
            let severityColor = 'var(--color-green)';
            if (item.results.credibilityScore >= 75) severityColor = 'var(--color-red)';
            else if (item.results.credibilityScore >= 50) severityColor = 'var(--color-amber)';
            else if (item.results.credibilityScore >= 25) severityColor = 'var(--color-blue)';

            return (
              <div 
                key={item.id}
                onClick={() => onLoadHistory(item)}
                style={{
                  background: 'rgba(0,0,0,0.3)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  padding: '10px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--accent-cyan-dim)';
                  e.currentTarget.style.background = 'rgba(0,0,0,0.5)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)';
                  e.currentTarget.style.background = 'rgba(0,0,0,0.3)';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ 
                      width: '8px', 
                      height: '8px', 
                      borderRadius: '50%', 
                      backgroundColor: severityColor,
                      boxShadow: `0 0 5px ${severityColor}`
                    }} />
                    <span className="mono" style={{ fontSize: '12px', color: 'var(--text-main)' }}>
                      SCORE: {item.results.credibilityScore}
                    </span>
                  </div>
                  <span className="mono" style={{ fontSize: '10px', color: 'var(--text-dim)' }}>
                    {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div style={{ 
                  fontSize: '12px', 
                  color: 'var(--text-dim)', 
                  whiteSpace: 'nowrap', 
                  overflow: 'hidden', 
                  textOverflow: 'ellipsis' 
                }}>
                  {item.text}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
