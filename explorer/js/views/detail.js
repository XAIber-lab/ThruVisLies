// Right panel: tab switching and routing to the panes.

import { state } from '../state.js';
import { $ } from '../utils/dom.js';
import { renderImagePane } from './panes/imagePane.js';
import { renderAgreementPane } from './panes/agreementPane.js';
import { renderResponsesPane } from './panes/responsesPane.js';
import { renderAnalysisPane } from './panes/analysisPane.js';

const PANES = {
  image: renderImagePane,
  heatmap: renderAgreementPane,
  responses: renderResponsesPane,
  analysis: renderAnalysisPane,
};

export function initTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.pane));
  });
}

export function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.pane === tab));
  return renderDetailPane();
}

export async function renderDetailPane() {
  const container = $('detail-content');
  if (!state.activeItemId && state.activeTab !== 'analysis') {
    container.innerHTML = '<div class="empty-state empty-detail">Select an item to inspect</div>';
    return;
  }
  // Panes render asynchronously: drop the result if the user moved on meanwhile.
  const token = Symbol('render');
  renderDetailPane.current = token;
  await PANES[state.activeTab](container, () => renderDetailPane.current === token);
}
