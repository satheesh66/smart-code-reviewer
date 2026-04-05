const codeInput = document.getElementById('code');
const languageSelect = document.getElementById('language');
const providerSelect = document.getElementById('provider');
const apiKeyInput = document.getElementById('apiKey');
const reviewBtn = document.getElementById('reviewBtn');
const resultsSection = document.getElementById('results');
const scoreValue = document.getElementById('scoreValue');
const categoriesGrid = document.getElementById('categories');
const loadingDiv = document.getElementById('loading');
const errorDiv = document.getElementById('error');

const CATEGORY_LABELS = {
  readability: 'Readability',
  structure: 'Structure',
  maintainability: 'Maintainability',
  efficiency: 'Efficiency',
  bugRisks: 'Bug Risks',
  positiveNotes: 'Positive Notes',
};

reviewBtn.addEventListener('click', async () => {
  const code = codeInput.value.trim();
  const language = languageSelect.value;
  const provider = providerSelect.value;
  const apiKey = apiKeyInput.value.trim();

  if (!code) return showError('Please paste some code to review.');
  if (!apiKey) return showError('Please enter your API key.');

  hideError();
  resultsSection.classList.add('hidden');
  loadingDiv.classList.remove('hidden');
  reviewBtn.disabled = true;

  try {
    const res = await fetch('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language, provider, apiKey }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Something went wrong');
    }

    renderResults(data);
  } catch (err) {
    showError(err.message);
  } finally {
    loadingDiv.classList.add('hidden');
    reviewBtn.disabled = false;
  }
});

function renderResults(data) {
  // Score
  const score = data.overallScore;
  scoreValue.textContent = `${score}/10`;
  scoreValue.className = 'score-value';
  if (score >= 7) scoreValue.classList.add('good');
  else if (score >= 4) scoreValue.classList.add('mid');
  else scoreValue.classList.add('bad');

  // Categories
  categoriesGrid.innerHTML = '';
  for (const [key, label] of Object.entries(CATEGORY_LABELS)) {
    const category = data.categories[key];
    if (!category || !category.findings) continue;

    const card = document.createElement('div');
    card.className = 'category-card';

    const title = document.createElement('h3');
    title.textContent = label;
    card.appendChild(title);

    for (const finding of category.findings) {
      const row = document.createElement('div');
      row.className = 'finding';

      const badge = document.createElement('span');
      badge.className = `badge ${finding.severity}`;
      badge.textContent = finding.severity;
      row.appendChild(badge);

      const text = document.createElement('span');
      text.className = 'finding-text';
      text.textContent = finding.message;
      row.appendChild(text);

      if (finding.line) {
        const line = document.createElement('span');
        line.className = 'finding-line';
        line.textContent = `L${finding.line}`;
        row.appendChild(line);
      }

      card.appendChild(row);
    }

    categoriesGrid.appendChild(card);
  }

  resultsSection.classList.remove('hidden');
}

function showError(msg) {
  errorDiv.textContent = msg;
  errorDiv.classList.remove('hidden');
}

function hideError() {
  errorDiv.classList.add('hidden');
}
