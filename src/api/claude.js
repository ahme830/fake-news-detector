export async function analyzeText(text) {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;

  if (!apiKey || apiKey === 'your_api_key_here') {
    throw new Error("Anthropic API key is missing. Please set VITE_ANTHROPIC_API_KEY in your .env file.");
  }

  if (apiKey === 'mock') {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve({
          credibilityScore: text.toLowerCase().includes('clickbait') || text.toLowerCase().includes('dead') ? 85 : 15,
          verdict: text.toLowerCase().includes('clickbait') || text.toLowerCase().includes('dead') ? "Highly sensationalized claim lacking factual basis." : "Claim appears factually consistent with reliable sources.",
          summary: "This analysis is generated from a mocked response for testing purposes.",
          signals: [
            { name: "Emotional Language", value: "High intensity words detected", risk: "high" },
            { name: "Factual Claim", value: "Lacks verifiable references", risk: "high" },
            { name: "Source Transparency", value: "Unknown source", risk: "high" },
            { name: "Clickbait Indicator", value: "Strong sensationalism patterns", risk: "high" },
            { name: "Logical Consistency", value: "Several logical leaps", risk: "medium" },
            { name: "Bias Marker", value: "Strong bias indicated", risk: "high" }
          ],
          redFlags: ["Unverified claim", "Emotional manipulation"],
          nlpFindings: "The text contains several rhetorical devices aimed at provoking an emotional response.",
          recommendation: "Seek additional sources to verify this information.",
          sourceCredibility: "The source cannot be determined."
        });
      }, 1000);
    });
  }

  const systemPrompt = `You are an expert NLP analyst and hybrid intelligence assistant. Analyze the provided text and return ONLY valid JSON containing the analysis. Do not include markdown formatting or any preamble. The JSON must exactly match the following structure:
{
  "credibilityScore": number (0-100, 100 = highly likely misinformation),
  "verdict": "one decisive sentence",
  "summary": "2-3 sentence analytical breakdown",
  "signals": [
    { "name": "Emotional Language", "value": "intensity level description", "risk": "high" | "medium" | "low" | "none" },
    { "name": "Factual Claim", "value": "verifiability description", "risk": "high" | "medium" | "low" | "none" },
    { "name": "Source Transparency", "value": "transparency rating description", "risk": "high" | "medium" | "low" | "none" },
    { "name": "Clickbait Indicator", "value": "presence description", "risk": "high" | "medium" | "low" | "none" },
    { "name": "Logical Consistency", "value": "consistency score description", "risk": "high" | "medium" | "low" | "none" },
    { "name": "Bias Marker", "value": "detection description", "risk": "high" | "medium" | "low" | "none" }
  ],
  "redFlags": ["specific issue 1", "specific issue 2", ...],
  "nlpFindings": "paragraph detailing sentiment, manipulation patterns, rhetorical devices",
  "recommendation": "actionable advice for the reader",
  "sourceCredibility": "assessment of cited or implied sources"
}

Be decisive - not wishy-washy in verdicts. Look for emotional manipulation, logical fallacies, source credibility, sensationalism, and factual consistency.`;

  const response = await fetch('/api/anthropic/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerously-allow-browser': 'true' // Required to call Anthropic API directly from the browser
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1500,
      system: systemPrompt,
      messages: [
        { role: "user", content: `Analyze the following text:\n\n${text}` }
      ],
      temperature: 0.1
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `API Error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const rawText = data.content[0].text;
  
  // Clean potential markdown blocks
  const clean = rawText.replace(/```json|```/gi, "").trim();
  
  try {
    return JSON.parse(clean);
  } catch (err) {
    console.error("Failed to parse JSON:", clean);
    throw new Error("Failed to parse AI response as JSON.");
  }
}
