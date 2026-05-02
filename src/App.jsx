import { useReducer, useEffect } from 'react';
import InputPanel from './components/InputPanel';
import ResultsDashboard from './components/ResultsDashboard';
import HistorySidebar from './components/HistorySidebar';
import { analyzeText } from './api/claude';

const initialState = {
  inputText: '',
  analysisResults: null,
  history: [],
  isLoading: false,
  error: null
};

function reducer(state, action) {
  switch (action.type) {
    case 'SET_INPUT_TEXT':
      return { ...state, inputText: action.payload, error: null };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload, error: null };
    case 'SET_RESULTS': {
      const newHistoryItem = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        text: state.inputText,
        results: action.payload
      };
      
      const newHistory = [newHistoryItem, ...state.history].slice(0, 5);
      
      return { 
        ...state, 
        analysisResults: action.payload, 
        history: newHistory,
        isLoading: false,
        error: null
      };
    }
    case 'LOAD_HISTORY_ITEM':
      return {
        ...state,
        inputText: action.payload.text,
        analysisResults: action.payload.results,
        error: null
      };
    case 'CLEAR':
      return { ...state, inputText: '', analysisResults: null, error: null };
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    default:
      return state;
  }
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState);

  const handleAnalyze = async () => {
    if (!state.inputText.trim()) return;

    dispatch({ type: 'SET_LOADING', payload: true });
    
    try {
      const results = await analyzeText(state.inputText);
      dispatch({ type: 'SET_RESULTS', payload: results });
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: err.message });
    }
  };

  return (
    <div className="app-container">
      <div className="grid-bg"></div>
      
      <header className="app-header panel">
        <div>
          <h1 className="mono glow-text">HYBRID_INTEL_TERMINAL // v1.0.0</h1>
          <p className="mono" style={{ color: 'var(--text-dim)', fontSize: '12px', marginTop: '5px' }}>NATURAL_LANGUAGE_CREDIBILITY_ANALYZER</p>
        </div>
      </header>

      <div className="sidebar">
        <HistorySidebar 
          history={state.history} 
          onLoadHistory={(item) => dispatch({ type: 'LOAD_HISTORY_ITEM', payload: item })} 
        />
      </div>

      <main className="main-content">
        <InputPanel 
          text={state.inputText}
          onTextChange={(text) => dispatch({ type: 'SET_INPUT_TEXT', payload: text })}
          onAnalyze={handleAnalyze}
          onClear={() => dispatch({ type: 'CLEAR' })}
          isLoading={state.isLoading}
        />

        {state.error && (
          <div className="panel" style={{ borderLeft: '4px solid var(--color-red)', background: 'rgba(255,51,102,0.1)' }}>
            <h3 className="mono" style={{ color: 'var(--color-red)', marginBottom: '5px' }}>SYSTEM_ERROR</h3>
            <p>{state.error}</p>
          </div>
        )}

        <ResultsDashboard results={state.analysisResults} />
      </main>
    </div>
  );
}
