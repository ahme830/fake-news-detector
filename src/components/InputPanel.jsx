import { useRef, useEffect } from 'react';

export default function InputPanel({ text, onTextChange, onAnalyze, onClear, isLoading, modelReady }) {
  const isDisabled = isLoading || !text || !modelReady;
  const textareaRef = useRef(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [text]);

  const handleKeyDown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      onAnalyze();
    }
  };

  return (
    <div className="panel input-panel" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ color: 'var(--accent-cyan)', fontSize: '18px' }} className="mono glow-text">TARGET_CONTENT</h2>
        <span className="mono" style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
          {text.length} CHARS
        </span>
      </div>
      
      <textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Paste articles, headlines, social posts, or claims here..."
        disabled={isLoading}
        style={{
          minHeight: '150px',
          maxHeight: '400px',
          resize: 'vertical',
          fontSize: '14px',
          lineHeight: '1.6'
        }}
      />
      
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
        <button 
          onClick={onClear} 
          disabled={isLoading || !text}
          style={{ borderColor: 'var(--text-dim)', color: 'var(--text-dim)' }}
        >
          Clear
        </button>
        <button 
          onClick={onAnalyze} 
          disabled={isDisabled}
          className="glow-box"
        >
          {isLoading ? 'ANALYZING...' : !modelReady ? 'LOADING MODEL...' : 'INITIATE SCAN [CTRL+ENTER]'}
        </button>
      </div>
    </div>
  );
}
