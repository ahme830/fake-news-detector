import React from 'react';

export default function ResultsDashboard({ results }) {
  if (!results) {
    return (
      <div className="panel dashboard" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '300px', opacity: 0.5 }}>
        <p className="mono">AWAITING_INPUT_FOR_ANALYSIS</p>
      </div>
    );
  }

  const {
    credibilityScore = 0,
    verdict = "",
    summary = "",
    signals = [],
    redFlags = [],
    nlpFindings = "",
    recommendation = "",
    sourceCredibility = ""
  } = results;

  // Determine severity based on score
  let severityColor = 'var(--color-green)';
  if (credibilityScore >= 75) severityColor = 'var(--color-red)';
  else if (credibilityScore >= 50) severityColor = 'var(--color-amber)';
  else if (credibilityScore >= 25) severityColor = 'var(--color-blue)';

  const getRiskColor = (risk) => {
    switch (risk?.toLowerCase()) {
      case 'high': return 'var(--color-red)';
      case 'medium': return 'var(--color-amber)';
      case 'low': return 'var(--color-blue)';
      case 'none': return 'var(--color-green)';
      default: return 'var(--text-dim)';
    }
  };

  return (
    <div className="dashboard fade-in-up" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Verdict Banner */}
      <div 
        className="panel verdict-banner" 
        style={{ 
          borderLeft: `4px solid ${severityColor}`, 
          boxShadow: `inset 0 0 20px ${severityColor}22, 0 0 10px ${severityColor}44` 
        }}
      >
        <h2 className="mono glow-text" style={{ color: severityColor, marginBottom: '10px' }}>
          VERDICT: {verdict.toUpperCase()}
        </h2>
        <p style={{ fontSize: '16px', lineHeight: '1.5' }}>{summary}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        
        {/* Risk Meter */}
        <div className="panel risk-meter-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <h3 className="mono" style={{ color: 'var(--accent-cyan)', marginBottom: '20px', alignSelf: 'flex-start' }}>RISK_ASSESSMENT</h3>
          
          <div style={{ position: 'relative', width: '200px', height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)', width: '100%', height: '100%' }}>
              <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="10" />
              <circle 
                cx="50" cy="50" r="40" fill="none" 
                stroke={severityColor} 
                strokeWidth="10" 
                strokeDasharray="251.2" 
                strokeDashoffset={251.2 - (251.2 * credibilityScore) / 100}
                style={{ transition: 'stroke-dashoffset 1.5s ease-out' }}
              />
            </svg>
            <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span className="mono glow-text" style={{ fontSize: '48px', color: severityColor, fontWeight: 'bold' }}>{credibilityScore}</span>
              <span className="mono" style={{ fontSize: '12px', color: 'var(--text-dim)' }}>/ 100</span>
            </div>
          </div>
        </div>

        {/* Signals Grid */}
        <div className="panel signals-panel">
          <h3 className="mono" style={{ color: 'var(--accent-cyan)', marginBottom: '15px' }}>SIGNAL_ANALYSIS</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {signals.map((signal, idx) => (
              <div key={idx} style={{ 
                background: 'rgba(0,0,0,0.4)', 
                border: `1px solid ${getRiskColor(signal.risk)}44`,
                padding: '10px',
                borderRadius: '4px',
                borderLeft: `3px solid ${getRiskColor(signal.risk)}`
              }}>
                <div style={{ fontSize: '12px', color: 'var(--text-dim)', marginBottom: '4px' }} className="mono">{signal.name.toUpperCase()}</div>
                <div style={{ fontSize: '14px' }}>{signal.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        {/* Red Flags & Findings */}
        <div className="panel details-panel">
          <h3 className="mono" style={{ color: 'var(--accent-cyan)', marginBottom: '15px' }}>NLP_FINDINGS</h3>
          <p style={{ marginBottom: '20px', lineHeight: '1.6', color: 'var(--text-main)' }}>
            {nlpFindings}
          </p>
          
          <h3 className="mono" style={{ color: 'var(--color-amber)', marginBottom: '15px' }}>DETECTED_RED_FLAGS</h3>
          <ul style={{ listStyleType: 'none', padding: 0 }}>
            {redFlags.map((flag, idx) => (
              <li key={idx} style={{ 
                marginBottom: '8px', 
                paddingLeft: '15px', 
                position: 'relative',
                lineHeight: '1.4'
              }}>
                <span style={{ 
                  position: 'absolute', left: 0, top: '5px', 
                  width: '6px', height: '6px', 
                  backgroundColor: 'var(--color-amber)', 
                  borderRadius: '50%' 
                }}></span>
                {flag}
              </li>
            ))}
            {redFlags.length === 0 && <li style={{ color: 'var(--color-green)' }}>No significant red flags detected.</li>}
          </ul>
        </div>

        {/* Recommendation & Source */}
        <div className="panel action-panel" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3 className="mono" style={{ color: 'var(--accent-cyan)', marginBottom: '10px' }}>SOURCE_CREDIBILITY</h3>
            <div style={{ 
              background: 'rgba(255,255,255,0.03)', 
              padding: '15px', 
              borderRadius: '4px',
              borderLeft: '2px solid var(--accent-cyan-dim)'
            }}>
              {sourceCredibility}
            </div>
          </div>

          <div>
            <h3 className="mono" style={{ color: 'var(--accent-cyan)', marginBottom: '10px' }}>RECOMMENDATION</h3>
            <div style={{ 
              background: `${severityColor}11`, 
              border: `1px solid ${severityColor}44`,
              padding: '15px', 
              borderRadius: '4px',
              color: 'white'
            }}>
              {recommendation}
            </div>
          </div>
        </div>
      </div>
      
    </div>
  );
}
