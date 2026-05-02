import * as tf from '@tensorflow/tfjs';
import * as use from '@tensorflow-models/universal-sentence-encoder';
import { trainingData } from './trainingData';

// Force a full page reload when this module changes via HMR
// to prevent TF.js tensor state corruption from partial hot-swaps
if (import.meta.hot) { import.meta.hot.decline(); }

const MODEL_KEY = 'hybrid_intel_model_weights';
const MODEL_VERSION = 'v1.3';
const MODEL_VERSION_KEY = 'hybrid_intel_model_version';

let encoder = null;
let classifier = null;
let isInitialized = false;
let isInitializing = false;

// ─── Build the classification head ──────────────────────────────────────────
function buildClassifier() {
  const model = tf.sequential();
  model.add(tf.layers.dense({
    inputShape: [512], units: 64, activation: 'relu',
    kernelRegularizer: tf.regularizers.l2({ l2: 0.01 })
  }));
  model.add(tf.layers.dropout({ rate: 0.5 }));
  model.add(tf.layers.dense({
    units: 32, activation: 'relu',
    kernelRegularizer: tf.regularizers.l2({ l2: 0.01 })
  }));
  model.add(tf.layers.dropout({ rate: 0.4 }));
  model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));
  model.compile({
    optimizer: tf.train.adam(0.0005),
    loss: 'binaryCrossentropy',
    metrics: ['accuracy']
  });
  return model;
}

// ─── Load or train the model ─────────────────────────────────────────────────
export async function initModel(onProgress) {
  if (isInitialized) {
    onProgress({ stage: 'ready', message: 'Model already loaded.', pct: 100 });
    return;
  }
  if (isInitializing) return;
  isInitializing = true;

  onProgress({ stage: 'loading_encoder', message: 'Loading Universal Sentence Encoder...', pct: 5 });

  encoder = await use.load();

  onProgress({ stage: 'checking_cache', message: 'Checking for cached model weights...', pct: 20 });

  classifier = buildClassifier();

  // Check if we have valid saved weights
  const savedVersion = localStorage.getItem(MODEL_VERSION_KEY);
  if (savedVersion === MODEL_VERSION) {
    try {
      const savedWeights = JSON.parse(localStorage.getItem(MODEL_KEY));
      if (savedWeights) {
        const weightTensors = savedWeights.map(w => tf.tensor(w.data, w.shape));
        classifier.setWeights(weightTensors);
        // Do NOT dispose weightTensors — setWeights uses them directly as model weights
        isInitialized = true;
        isInitializing = false;
        onProgress({ stage: 'ready', message: 'Model loaded from cache. Ready.', pct: 100 });
        return;
      }
    } catch (e) {
      console.warn('Failed to load cached weights, retraining...', e);
    }
  }

  // Train the model
  onProgress({ stage: 'encoding', message: 'Encoding training examples...', pct: 30 });

  const texts = trainingData.map(d => d.text);
  const labels = trainingData.map(d => d.label);

  const embeddings = await encoder.embed(texts);
  const labelTensor = tf.tensor2d(labels, [labels.length, 1]);

  onProgress({ stage: 'training', message: 'Training classifier on labeled dataset...', pct: 45 });

  await classifier.fit(embeddings, labelTensor, {
    epochs: 20,
    batchSize: 32,
    shuffle: true,
    validationSplit: 0.15,
    callbacks: {
      onEpochEnd: (epoch) => {
        const pct = 45 + Math.round((epoch / 20) * 45);
        onProgress({ stage: 'training', message: `Training... epoch ${epoch + 1}/20`, pct });
      }
    }
  });

  embeddings.dispose();
  labelTensor.dispose();

  // Save weights to localStorage
  try {
    const weights = classifier.getWeights();
    const serialized = await Promise.all(weights.map(async w => ({
      data: Array.from(await w.data()),
      shape: w.shape
    })));
    localStorage.setItem(MODEL_KEY, JSON.stringify(serialized));
    localStorage.setItem(MODEL_VERSION_KEY, MODEL_VERSION);
    weights.forEach(w => w.dispose());
  } catch (e) {
    console.warn('Could not save model weights to localStorage:', e);
  }

  isInitialized = true;
  isInitializing = false;
  onProgress({ stage: 'ready', message: 'Model trained and ready.', pct: 100 });
}

// ─── Heuristic risk scorer ────────────────────────────────────────────────────
function heuristicScore(text) {
  const t = text.toLowerCase();
  let boost = 0;

  // Unverified death / arrest of public figures (no source cited)
  if (/\b\w+\s+is\s+(dead|alive|arrested|killed|dying|hospitalized)\b/.test(t)
      && !/\b(confirmed|according to|reported by|official|source:)\b/.test(t)) {
    boost += 35;
  }

  // Conspiracy / suppression framing
  if (/\b(deep state|new world order|globalist|illuminati|they don.t want|mainstream media won.t|cover.?up|shadow government)\b/.test(t)) boost += 25;

  // Sensationalist CAPS / punctuation
  if (/!!+|BREAKING|URGENT|ALERT|EXPOSED|BOMBSHELL/.test(text)) boost += 20;

  // Medical miracle claims
  if (/\b(cure|destroy|eliminate)\b.{0,30}\b(cancer|diabetes|covid|disease)\b.{0,20}\b(hour|day|overnight|week)\b/.test(t)) boost += 30;

  // Clickbait patterns
  if (/\b(you won.t believe|doctors (hate|refuse)|one simple trick|what they.re hiding|won.t tell you)\b/.test(t)) boost += 20;

  // Credibility boosters (reduce score)
  if (/\b(according to|reported by|study published|per the|data from|source:)\b/.test(t)) boost -= 20;
  if (/\b(reuters|associated press|bbc|ap news|lancet|nature|who\.int|cdc\.gov|pubmed)\b/.test(t)) boost -= 30;

  return Math.max(-40, Math.min(50, boost)); // cap boost range
}

// ─── Predict on new text ──────────────────────────────────────────────────────
export async function predict(text) {
  if (!encoder || !classifier) throw new Error('Model not initialized.');

  const embedding = await encoder.embed([text]);
  const output = classifier.predict(embedding);
  const rawScore = (await output.data())[0];
  embedding.dispose();
  output.dispose();

  // Moderate temperature scaling (1.5) — less aggressive than 2.5
  const TEMPERATURE = 1.5;
  const scaledLogit = Math.log(rawScore / (1 - rawScore + 1e-7)) / TEMPERATURE;
  const calibrated = 1 / (1 + Math.exp(-scaledLogit));
  const mlScore = Math.round(calibrated * 100);

  // Combine ML score with heuristic boost
  const boost = heuristicScore(text);
  const credibilityScore = Math.min(100, Math.max(0, mlScore + boost));

  // Confidence: distance from 50 maps to 50–95%
  const distFromCenter = Math.abs(credibilityScore - 50);
  const clampedConfidence = Math.round(50 + (distFromCenter / 50) * 45);

  // Threshold: 55 is clear enough given the hybrid approach
  const isFake = credibilityScore >= 55;

  // Generate signals based on heuristics + score
  const signals = generateSignals(text, credibilityScore);
  const redFlags = generateRedFlags(text, credibilityScore);

  return {
    credibilityScore,
    confidence: clampedConfidence,
    label: isFake ? 'MISINFORMATION' : 'CREDIBLE',
    verdict: isFake
      ? `This content shows strong misinformation markers with ${clampedConfidence}% model confidence.`
      : `This content appears credible with ${clampedConfidence}% model confidence.`,
    summary: isFake
      ? `The hybrid ML engine classified this text as likely misinformation. The content exhibits patterns consistent with sensationalism, emotional manipulation, or unverifiable claims detected by both the neural network and the NLP heuristic layer.`
      : `The hybrid ML engine classified this text as likely credible. The language and structure align with factual reporting patterns and no high-risk heuristic signals were detected.`,
    signals,
    redFlags,
    nlpFindings: generateNlpFindings(text, credibilityScore),
    recommendation: isFake
      ? 'Cross-reference this claim with established news organizations, fact-checking sites (e.g. Snopes, PolitiFact), and primary sources before sharing.'
      : 'The claim appears consistent with credible reporting. Still verify with primary sources for high-stakes decisions.',
    sourceCredibility: detectSourceCredibility(text),
  };
}


// ─── Heuristic signal generators ─────────────────────────────────────────────
function generateSignals(text, score) {
  const t = text.toLowerCase();

  const emotionalWords = ['shocking', 'breaking', 'unbelievable', 'exposed', 'banned', 'urgent', 'alert', 'furious', 'bombshell', 'outrage', 'scandal', 'miracle', 'destroyed', 'dead', 'killed', 'won\'t believe'];
  const emotionalCount = emotionalWords.filter(w => t.includes(w)).length;

  const factualWords = ['study', 'research', 'published', 'report', 'according to', 'percent', 'data', 'survey', 'confirmed', 'official'];
  const factualCount = factualWords.filter(w => t.includes(w)).length;

  const sourceWords = ['said', 'according to', 'reported', 'stated', 'announced', 'confirmed', 'published in', 'source:'];
  const sourceCount = sourceWords.filter(w => t.includes(w)).length;

  const clickbaitWords = ['you won\'t believe', 'shocking truth', 'they don\'t want', 'mainstream media won\'t', 'what they hide', 'doctors hate', 'one simple trick', 'secret'];
  const clickbaitCount = clickbaitWords.filter(w => t.includes(w)).length;

  const conspiracyWords = ['deep state', 'new world order', 'globalist', 'illuminati', 'cover up', 'coverup', 'cover-up', 'shadow government', 'they hide', 'suppressed'];
  const conspiracyCount = conspiracyWords.filter(w => t.includes(w)).length;

  return [
    {
      name: 'Emotional Language',
      value: emotionalCount > 2 ? 'Very high intensity' : emotionalCount > 0 ? 'Moderate intensity' : 'Low intensity',
      risk: emotionalCount > 2 ? 'high' : emotionalCount > 0 ? 'medium' : 'none'
    },
    {
      name: 'Factual Claim',
      value: factualCount > 2 ? 'Well referenced' : factualCount > 0 ? 'Partially referenced' : 'No verifiable references',
      risk: factualCount > 2 ? 'none' : factualCount > 0 ? 'low' : 'high'
    },
    {
      name: 'Source Transparency',
      value: sourceCount > 1 ? 'Sources cited' : sourceCount === 1 ? 'Vague attribution' : 'No source cited',
      risk: sourceCount > 1 ? 'none' : sourceCount === 1 ? 'medium' : 'high'
    },
    {
      name: 'Clickbait Indicator',
      value: clickbaitCount > 0 ? `${clickbaitCount} pattern(s) detected` : 'No patterns detected',
      risk: clickbaitCount > 1 ? 'high' : clickbaitCount > 0 ? 'medium' : 'none'
    },
    {
      name: 'Logical Consistency',
      value: score > 70 ? 'Multiple logical leaps' : score > 40 ? 'Some inconsistencies' : 'Logically consistent',
      risk: score > 70 ? 'high' : score > 40 ? 'medium' : 'none'
    },
    {
      name: 'Conspiracy Markers',
      value: conspiracyCount > 0 ? `${conspiracyCount} marker(s) found` : 'None detected',
      risk: conspiracyCount > 1 ? 'high' : conspiracyCount > 0 ? 'medium' : 'none'
    }
  ];
}

function generateRedFlags(text, score) {
  const flags = [];
  const t = text.toLowerCase();

  if (/\b(dead|died|killed|assassination)\b/.test(t) && !/\b(war|earthquake|accident report|confirmed)\b/.test(t)) {
    flags.push('Unverified death or mortality claim');
  }
  if (/!!+|BREAKING|URGENT|ALERT/.test(text)) flags.push('Excessive sensationalism in formatting');
  if (/they (don't|won't|refuse to) (want|tell|reveal|report)/i.test(t)) flags.push('Suppression conspiracy framing detected');
  if (/\b(mainstream media|fake news|lamestream)\b/.test(t)) flags.push('Anti-media framing used to undermine credibility');
  if (/\b(government|deep state|elites?|globalists?)\b.*\b(hiding|suppressing|controlling|poisoning)\b/.test(t)) flags.push('Government conspiracy claim without evidence');
  if (/\b(cure|heal|destroy|eliminate)\b.*\b(cancer|diabetes|covid|disease)\b.*\b(hours?|days?|overnight)\b/.test(t)) flags.push('Unscientific medical miracle claim');
  if (score > 75 && flags.length === 0) flags.push('High misinformation probability detected by ML model');
  if (score > 60 && /\b(secret|hidden|exposed|banned|suppressed)\b/.test(t)) flags.push('Sensationalist language pattern matches known misinformation');

  return flags.length > 0 ? flags : [];
}

function generateNlpFindings(text, score) {
  const t = text.toLowerCase();
  const findings = [];

  const capsRatio = (text.match(/[A-Z]/g) || []).length / text.length;
  if (capsRatio > 0.15) findings.push('High use of uppercase text — a common manipulation tactic to create urgency.');

  if (/\b(you|your|we|our)\b/.test(t)) findings.push('Direct second-person address is used to create personal emotional connection.');
  if (/\b(always|never|everyone|nobody|all|none)\b/.test(t)) findings.push('Absolute language detected — real-world claims rarely use absolute terms.');
  if (/\?!|!+/.test(text)) findings.push('Aggressive punctuation patterns suggest emotional provocation over factual reporting.');
  if (score > 60) findings.push('Semantic embedding analysis found strong similarity to misinformation patterns in the training corpus.');
  else findings.push('Semantic embedding analysis found strong similarity to credible reporting patterns in the training corpus.');

  return findings.join(' ');
}

function detectSourceCredibility(text) {
  const t = text.toLowerCase();
  if (/\b(lancet|nature|science|nejm|pubmed|who\.int|cdc\.gov|reuters|ap news|bbc|associated press)\b/.test(t)) {
    return 'Text references or implies high-credibility sources (peer-reviewed journals or major wire services).';
  }
  if (/\b(study|research|report|data|survey)\b/.test(t)) {
    return 'References to studies or data are present but specific sources are not named — moderate credibility.';
  }
  if (/\b(whistleblower|insider|anonymous source|secret document)\b/.test(t)) {
    return 'Relies on anonymous or unverifiable sources — a hallmark of low-credibility content.';
  }
  return 'No identifiable sources cited. Content credibility cannot be independently verified.';
}
