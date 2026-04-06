// Elements
const tabs = document.querySelectorAll('.tab');
const prInputs = document.getElementById('prInputs');
const codeInputs = document.getElementById('codeInputs');
const prUrlInput = document.getElementById('prUrl');
const githubTokenInput = document.getElementById('githubToken');
const fullReviewCheckbox = document.getElementById('fullReview');
const codeInput = document.getElementById('code');
const languageSelect = document.getElementById('language');
const providerSelect = document.getElementById('provider');
const apiKeyInput = document.getElementById('apiKey');
const reviewBtn = document.getElementById('reviewBtn');
const prInfoSection = document.getElementById('prInfo');
const prTitle = document.getElementById('prTitle');
const prFileCount = document.getElementById('prFileCount');
const prCommitCount = document.getElementById('prCommitCount');
const resultsSection = document.getElementById('results');
const scoreValue = document.getElementById('scoreValue');
const summaryCard = document.getElementById('summaryCard');
const summaryText = document.getElementById('summaryText');
const verdictCard = document.getElementById('verdictCard');
const verdictText = document.getElementById('verdictText');
const categoriesGrid = document.getElementById('categories');
const themedGroups = document.getElementById('themedGroups');
const loadingDiv = document.getElementById('loading');
const loadingText = document.getElementById('loadingText');
const errorDiv = document.getElementById('error');

let currentMode = 'pr';

const CATEGORY_LABELS = {
  readability: 'Readability',
  structure: 'Structure',
  maintainability: 'Maintainability',
  efficiency: 'Efficiency',
  bugRisks: 'Bug Risks',
  positiveNotes: 'Positive Notes',
};

// Tab switching
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const mode = tab.dataset.mode;
    currentMode = mode;
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');

    if (mode === 'pr') {
      prInputs.classList.remove('hidden');
      codeInputs.classList.add('hidden');
      reviewBtn.textContent = 'Review PR';
    } else {
      prInputs.classList.add('hidden');
      codeInputs.classList.remove('hidden');
      reviewBtn.textContent = 'Review Code';
    }

    hideError();
    resultsSection.classList.add('hidden');
    prInfoSection.classList.add('hidden');
  });
});

// Main review action
reviewBtn.addEventListener('click', async () => {
  if (currentMode === 'pr') {
    await handlePRReview();
  } else {
    await handleCodeReview();
  }
});

async function handleCodeReview() {
  const code = codeInput.value.trim();
  const language = languageSelect.value;
  const provider = providerSelect.value;
  const apiKey = apiKeyInput.value.trim();

  if (!code) return showError('Please paste some code to review.');
  if (!apiKey) return showError('Please enter your API key.');

  hideError();
  resultsSection.classList.add('hidden');
  prInfoSection.classList.add('hidden');
  showLoading('Analyzing your code...');

  try {
    const res = await fetch('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language, provider, apiKey }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Something went wrong');

    renderCodeResults(data);
  } catch (err) {
    showError(err.message);
  } finally {
    hideLoading();
  }
}

async function handlePRReview() {
  const prUrl = prUrlInput.value.trim();
  const githubToken = githubTokenInput.value.trim();
  const provider = providerSelect.value;
  const apiKey = apiKeyInput.value.trim();
  const fullReview = fullReviewCheckbox.checked;

  if (!prUrl) return showError('Please enter a GitHub PR URL.');
  if (!apiKey) return showError('Please enter your API key.');

  hideError();
  resultsSection.classList.add('hidden');
  prInfoSection.classList.add('hidden');
  showLoading('Fetching PR and running AI review... this may take a minute');

  try {
    const res = await fetch('/api/review-pr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prUrl, githubToken, provider, apiKey, fullReview }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Something went wrong');

    renderPRInfo(data);
    if (data.groups) {
      renderPRResults(data);
    }
  } catch (err) {
    showError(err.message);
  } finally {
    hideLoading();
  }
}

function renderPRInfo(data) {
  prTitle.textContent = data.title;
  prFileCount.textContent = `${data.filesReviewed}/${data.totalFiles} files`;
  prCommitCount.textContent = `${data.commits} commits`;
  prInfoSection.classList.remove('hidden');
}

function renderCodeResults(data) {
  renderScore(data.overallScore);
  renderSummaryAndVerdict(data);

  // Show categories, hide themed groups
  categoriesGrid.classList.remove('hidden');
  themedGroups.classList.add('hidden');

  categoriesGrid.innerHTML = '';
  for (const [key, label] of Object.entries(CATEGORY_LABELS)) {
    const category = data.categories[key];
    if (!category || !category.findings) continue;
    categoriesGrid.appendChild(buildCategoryCard(label, category.findings));
  }

  resultsSection.classList.remove('hidden');
}

function renderPRResults(data) {
  renderScore(data.overallScore);
  renderSummaryAndVerdict(data);

  // Show themed groups, hide categories
  categoriesGrid.classList.add('hidden');
  themedGroups.classList.remove('hidden');

  themedGroups.innerHTML = '';
  if (data.groups) {
    for (const group of data.groups) {
      themedGroups.appendChild(buildCategoryCard(group.theme, group.findings, true));
    }
  }

  resultsSection.classList.remove('hidden');
}

function renderScore(score) {
  scoreValue.textContent = `${score}/10`;
  scoreValue.className = 'score-value';
  if (score >= 7) scoreValue.classList.add('good');
  else if (score >= 4) scoreValue.classList.add('mid');
  else scoreValue.classList.add('bad');
}

function renderSummaryAndVerdict(data) {
  if (data.summary) {
    summaryText.textContent = data.summary;
    summaryCard.classList.remove('hidden');
  } else {
    summaryCard.classList.add('hidden');
  }

  if (data.designVerdict) {
    verdictText.textContent = data.designVerdict;
    verdictCard.classList.remove('hidden');
  } else {
    verdictCard.classList.add('hidden');
  }
}

function buildCategoryCard(title, findings, showFile = false) {
  const card = document.createElement('div');
  card.className = 'category-card';

  const heading = document.createElement('h3');
  heading.textContent = title;
  card.appendChild(heading);

  for (const finding of findings) {
    const row = document.createElement('div');
    row.className = 'finding';

    const badge = document.createElement('span');
    badge.className = `badge ${finding.severity}`;
    badge.textContent = finding.severity;
    row.appendChild(badge);

    const body = document.createElement('div');
    body.className = 'finding-body';

    const text = document.createElement('div');
    text.className = 'finding-text';
    text.textContent = finding.message;
    body.appendChild(text);

    if (finding.suggestion) {
      const suggestion = document.createElement('div');
      suggestion.className = 'finding-suggestion';
      suggestion.textContent = finding.suggestion;
      body.appendChild(suggestion);
    }

    row.appendChild(body);

    // Show file reference for PR mode, line reference for code mode
    if (showFile && finding.file) {
      const fileRef = document.createElement('span');
      fileRef.className = 'finding-line';
      fileRef.textContent = finding.line ? `${finding.file}:${finding.line}` : finding.file;
      row.appendChild(fileRef);
    } else if (finding.line) {
      const line = document.createElement('span');
      line.className = 'finding-line';
      line.textContent = `L${finding.line}`;
      row.appendChild(line);
    }

    card.appendChild(row);
  }

  return card;
}

function showLoading(msg) {
  loadingText.textContent = msg;
  loadingDiv.classList.remove('hidden');
  reviewBtn.disabled = true;
}

function hideLoading() {
  loadingDiv.classList.add('hidden');
  reviewBtn.disabled = false;
}

function showError(msg) {
  errorDiv.textContent = msg;
  errorDiv.classList.remove('hidden');
}

function hideError() {
  errorDiv.classList.add('hidden');
}
