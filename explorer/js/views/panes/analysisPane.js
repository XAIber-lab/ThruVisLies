// "LLM Analysis" tab: provider settings, analysis of the open item, and analysis of a brushed cluster.

import { LLM_DEFAULT_MODELS } from '../../config.js';
import { state } from '../../state.js';
import { loadResponses } from '../../data/results.js';
import { llmConfig, callLLM, hasCredentials } from '../../llm/providers.js';
import { buildItemPrompt, buildClusterPrompt, clusterItemContext, mockClusterAnalysis } from '../../llm/prompts.js';
import { escapeHtml } from '../../utils/dom.js';

const CLUSTER_SAMPLE = 10;

export function renderAnalysisPane(container) {
  const p = llmConfig.provider;
  container.innerHTML = `
    <div id="analysis-settings">
      <div class="settings-row">
        <label for="llm-provider">Provider</label>
        <select id="llm-provider">
          <option value="local" ${p === 'local' ? 'selected' : ''}>Local (OpenAI-compatible)</option>
          <option value="openai" ${p === 'openai' ? 'selected' : ''}>OpenAI</option>
          <option value="anthropic" ${p === 'anthropic' ? 'selected' : ''}>Anthropic</option>
        </select>
      </div>
      <div class="settings-row">
        <label for="llm-model">Model</label>
        <input type="text" id="llm-model" value="${escapeHtml(llmConfig.model)}" placeholder="model name"/>
      </div>
      <div class="settings-row">
        <label for="llm-apikey">API Key</label>
        <input type="password" id="llm-apikey" value="${escapeHtml(llmConfig.apiKey)}" placeholder="sk-… or leave empty for local"/>
      </div>
      <div class="settings-row" id="endpoint-row" ${p === 'local' ? '' : 'hidden'}>
        <label for="llm-endpoint">Endpoint</label>
        <input type="text" id="llm-endpoint" value="${escapeHtml(llmConfig.endpoint)}" placeholder="http://localhost:11434/v1"/>
      </div>
    </div>
    <div class="analysis-actions">
      <button id="run-analysis-btn" ${state.activeItemId ? '' : 'disabled'}>▶ Run analysis</button>
      <span class="analysis-target">on selected item · ${escapeHtml(state.activeItemId || '—')}</span>
    </div>
    <div class="detail-label">Output</div>
    <div id="analysis-output" class="placeholder">Configure the provider above and click Run to analyze the selected item across all models.</div>`;

  container.querySelector('#llm-provider').addEventListener('change', e => {
    llmConfig.provider = e.target.value;
    container.querySelector('#endpoint-row').hidden = e.target.value !== 'local';
    container.querySelector('#llm-model').value = LLM_DEFAULT_MODELS[e.target.value];
  });
  container.querySelector('#run-analysis-btn').addEventListener('click', runItemAnalysis);
}

function readSettings() {
  const val = id => document.getElementById(id)?.value;
  llmConfig.provider = val('llm-provider') ?? llmConfig.provider;
  llmConfig.model = val('llm-model') ?? llmConfig.model;
  llmConfig.apiKey = val('llm-apikey') ?? llmConfig.apiKey;
  llmConfig.endpoint = val('llm-endpoint') ?? llmConfig.endpoint;
}

function setOutput(text, cls = '') {
  const output = document.getElementById('analysis-output');
  if (!output) return;
  output.className = cls;
  output.textContent = text;
}

async function runItemAnalysis() {
  const itemId = state.activeItemId;
  if (!itemId) return;
  readSettings();
  setOutput('Loading responses and preparing prompt…', 'loading');

  const responses = await loadResponses(state.dataset, state.experiment, itemId);
  const prompt = buildItemPrompt({
    itemId,
    item: state.items.get(itemId),
    summary: state.itemSummary.get(itemId),
    responses,
  });

  setOutput('Calling API…', 'loading');
  try {
    setOutput(await callLLM(prompt));
  } catch (e) {
    setOutput(`Error: ${e.message}`, 'placeholder');
  }
}

// Called from the "Analyze selection with LLM" button, after the tab has been rendered.
export async function runClusterAnalysis(ids) {
  readSettings();
  setOutput(`Preparing cluster analysis for ${ids.length} items…`, 'loading');

  const sims = ids.map(id => state.itemSummary.get(id)?.mean_sim).filter(v => v != null);
  const stats = {
    ids,
    meanSim: sims.length ? (sims.reduce((a, b) => a + b, 0) / sims.length * 100).toFixed(1) : 'N/A',
    minSim: sims.length ? (Math.min(...sims) * 100).toFixed(1) : 'N/A',
    misleadingCount: ids.filter(id => state.itemSummary.get(id)?.is_misleading === true).length,
  };

  if (!hasCredentials()) {
    setOutput(mockClusterAnalysis(stats));
    return;
  }

  const sample = ids.slice(0, CLUSTER_SAMPLE);
  setOutput(`Loading responses for ${sample.length} sampled items…`, 'loading');
  const contexts = await Promise.all(sample.map(async id => clusterItemContext(
    id,
    state.items.get(id),
    state.itemSummary.get(id),
    await loadResponses(state.dataset, state.experiment, id),
  )));

  setOutput('Calling API…', 'loading');
  try {
    setOutput(await callLLM(buildClusterPrompt({ ...stats, contexts })));
  } catch (e) {
    setOutput(`API error: ${e.message}\n\nMock response shown instead:\n\n${mockClusterAnalysis(stats)}`, 'placeholder');
  }
}
