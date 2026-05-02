import { useReducer, useEffect } from 'react';
import InputPanel from './components/InputPanel';
import ResultsDashboard from './components/ResultsDashboard';
import HistorySidebar from './components/HistorySidebar';
import ModelPanel from './components/ModelPanel';
import { initModel, predict } from './ml/model';

const initialState = {
  inputText: '',
  analysisResults: null,
  history: [],
  isLoading: false,
  error: null,
  modelStatus: { stage: 'idle', message: 'Waiting to initialize...', pct: 0 }
};

function reducer(state, action) {
  switch (action.type) {
    case 'SET_INPUT_TEXT':
      return { ...state, inputText: action.payload, error: null };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload, error: null };
    case 'SET_MODEL_STATUS':
      return { ...state, modelStatus: action.payload };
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

  // Initialize ML model on mount
  useEffect(() => {
    const onProgress = (status) => {
      dispatch({ type: 'SET_MODEL_STATUS', payload: status });
    };

    initModel(onProgress).catch((err) => {
      dispatch({
        type: 'SET_MODEL_STATUS',
        payload: { stage: 'error', message: err.message, pct: 0 }
      });
    });
  }, []);

  const handleAnalyze = async () => {
    if (!state.inputText.trim()) return;
    if (state.modelStatus.stage !== 'ready') {
      dispatch({ type: 'SET_ERROR', payload: 'Model is not ready yet. Please wait.' });
      return;
    }

    dispatch({ type: 'SET_LOADING', payload: true });

    try {
      const results = await predict(state.inputText);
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
          <h1 className="mono glow-text">HYBRID_INTEL_TERMINAL // v2.0.0</h1>
        </div>
        <div style={{
          padding: '4px 10px',
          border: '1px solid var(--color-green)',
          borderRadius: '4px',
          color: 'var(--color-green)',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
          boxShadow: '0 0 8px rgba(0,255,102,0.2)'
        }}>OFFLINE_CAPABLE</div>
      </header>

      <div className="sidebar">
        <ModelPanel modelStatus={state.modelStatus} />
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
          modelReady={state.modelStatus.stage === 'ready'}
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
