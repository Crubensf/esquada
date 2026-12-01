// ─── Constantes ───────────────────────────────────────────────────────────────

// Chaves do localStorage para persistir o estado e o histórico
const STORAGE_KEY = 'esquada:web:assessment:v1';
const HISTORY_KEY = 'esquada:web:history:v1';
const MAX_HISTORY = 20; // número máximo de entradas salvas no histórico

// Slug CSS por categoria — usado para montar nomes de classe dinamicamente
const CAT_SLUG = {
  'muito ruim': 'muito-ruim',
  'ruim':       'ruim',
  'boa':        'boa',
  'muito boa':  'muito-boa',
  'excelente':  'excelente',
};

// Classe CSS completa de badge por categoria (derivada de CAT_SLUG)
const CAT_BADGE_CLASS = Object.fromEntries(
  Object.entries(CAT_SLUG).map(([k, v]) => [k, `cat-badge-${v}`])
);

// Rótulo exibido para cada categoria
const CAT_LABELS = {
  'muito ruim': 'Muito ruim',
  'ruim':       'Ruim',
  'boa':        'Boa',
  'muito boa':  'Muito boa',
  'excelente':  'Excelente',
};

// Paleta de cores escuras — usada no gráfico de evolução do histórico
// Paleta de categoria = padrão de cores do site (espelha as vars CSS --score-1..5).
// Usada nos pontos do gráfico do histórico e no gráfico de rosca do dashboard,
// mantendo consistência com a home, a barra de resultado e os cards de nível.
const CAT_COLOR = {
  'muito ruim': '#a8d6e1',
  'ruim':       '#82c5d6',
  'boa':        '#5aaec3',
  'muito boa':  '#3994ab',
  'excelente':  '#1c7184',
};

const CAT_COLORS = CAT_COLOR;

// ─── Gráficos (Chart.js) ────────────────────────────────────────────────────
const CAT_ORDER = ['muito ruim', 'ruim', 'boa', 'muito boa', 'excelente'];
const CAT_HEX   = ['#a8d6e1', '#82c5d6', '#5aaec3', '#3994ab', '#1c7184'];

// Mapeia um escore F1novo para a categoria (mesmos cortes do backend)
function catForScore(v){
  if (v <= 150) return 'muito ruim';
  if (v <= 200) return 'ruim';
  if (v <= 275) return 'boa';
  if (v <= 375) return 'muito boa';
  return 'excelente';
}

// Instâncias Chart.js — destruídas antes de recriar para não empilhar
const _charts = {};
function _destroyChart(key){ if (_charts[key]) { _charts[key].destroy(); delete _charts[key]; } }

if (window.Chart){
  Chart.defaults.font.family = "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  Chart.defaults.color = '#68756f';
  Chart.defaults.animation = { duration: 700, easing: 'easeOutQuart' };
  // Registra o plugin de zoom (nome do global varia conforme o build UMD)
  const ZoomPlugin = window.ChartZoom || window['chartjs-plugin-zoom'] || window.chartjsPluginZoom;
  if (ZoomPlugin){ try { Chart.register(ZoomPlugin); } catch(_){} }
}

// Descrição curta de cada nível — exibida ao passar o mouse sobre uma avaliação do histórico
const CAT_DESC = {
  'muito ruim': 'Consumo frequente de ultraprocessados e substituição de refeições por lanches; poucas frutas, legumes e verduras.',
  'ruim':       'Baixo consumo de frutas, legumes e verduras, porém com menor frequência de ultraprocessados e substituições.',
  'boa':        'Café da manhã ao menos 1x/semana e frutas, legumes e verduras de 1 a 4 dias; ultraprocessados ocasionais.',
  'muito boa':  'Sem substituir refeições por lanches nem consumir ultraprocessados; frutas, legumes e verduras em 5+ dias/semana.',
  'excelente':  'Padrão consolidado: sem ultraprocessados e com integrais, castanhas e frutas, legumes e verduras em 5+ dias/semana.',
};


// ─── Elementos do DOM ─────────────────────────────────────────────────────────

// Views (seções de página)
const viewHome       = document.getElementById('view-home');
const viewQuiz       = document.getElementById('view-quiz');
const viewResult     = document.getElementById('view-result');
const viewHistory    = document.getElementById('view-history');
const viewResearcher = document.getElementById('view-researcher');
const viewInfo       = document.getElementById('view-info');

// Auth
const btnAuthHeader     = document.getElementById('btn-auth-header');
const authModal         = document.getElementById('auth-modal');
const btnCloseAuth      = document.getElementById('btn-close-auth');
const formLogin         = document.getElementById('form-login');
const formRegister      = document.getElementById('form-register');
const loginError        = document.getElementById('login-error');
const registerError     = document.getElementById('register-error');
const btnLoginSubmit    = document.getElementById('btn-login-submit');
const btnRegisterSubmit = document.getElementById('btn-register-submit');
const researcherUserBar = document.getElementById('researcher-user-bar');
const userBarName       = document.getElementById('user-bar-name');
const userBarEmail      = document.getElementById('user-bar-email');
const userAvatarEl      = document.getElementById('user-avatar-initials');
const btnLogout         = document.getElementById('btn-logout');

// Auth — cadastro em dois passos
const registerStep1      = document.getElementById('register-step-1');
const registerStep2      = document.getElementById('register-step-2');
const registerEmailSent  = document.getElementById('register-email-sent');
const registerCode       = document.getElementById('register-code');
const registerCodeError  = document.getElementById('register-code-error');
const btnVerifySubmit    = document.getElementById('btn-verify-submit');
const btnResendCode      = document.getElementById('btn-resend-code');
const btnRegisterBack    = document.getElementById('btn-register-back');

// Cabeçalho e navegação
const btnStart            = document.getElementById('btn-start');
const btnStartHeader      = document.getElementById('btn-start-header');
const btnResearcherHeader = document.getElementById('btn-researcher-header');
const btnHome             = document.getElementById('btn-home');
const btnHome2            = document.getElementById('btn-home-2');
const btnRestart          = document.getElementById('btn-restart');
const btnBack             = document.getElementById('btn-back');
const btnBackResearcher   = document.getElementById('btn-back-researcher');
const btnMenu             = document.getElementById('btn-menu');
const nav                 = document.querySelector('.nav');

// Quiz
const btnPrev        = document.getElementById('btn-prev');
const btnNext        = document.getElementById('btn-next');
const progress       = document.getElementById('quiz-progress');
const progressBar    = document.getElementById('quiz-progress-bar');
const progressFill   = document.getElementById('quiz-progress-fill');
const progressPercent= document.getElementById('quiz-progress-percent');
const qText          = document.getElementById('q-text');
const qOptions       = document.getElementById('q-options');

// Resultado individual
const gradeEl          = document.getElementById('result-grade');
const resultToneTag    = document.getElementById('result-tone-tag');
const resultHeadline   = document.getElementById('result-headline');
const textEl           = document.getElementById('result-text');
const resultHighlights = document.getElementById('result-highlights');
const rfFocusTitle     = document.getElementById('rf-focus-title');
const rfFocusText      = document.getElementById('rf-focus-text');
const rfToggle         = document.getElementById('rf-toggle');
const rfToggleLabel    = document.getElementById('rf-toggle-label');
const rfDetails        = document.getElementById('rf-details');
const rfGuidanceTitle  = document.getElementById('rf-guidance-title');
const rfGuidanceSub    = document.getElementById('rf-guidance-sub');
const rfStepsEl        = document.getElementById('rf-steps');
const rfSwapsTitle     = document.getElementById('rf-swaps-title');
const rfSwapsList      = document.getElementById('rf-swaps-list');
const rfQaList         = document.getElementById('rf-qa-list');
const valF1            = document.getElementById('val-f1');
const valSE            = document.getElementById('val-se');
const valF1novo        = document.getElementById('val-f1novo');
const liquidFill       = document.getElementById('liquid-fill');
const resultPercent    = document.getElementById('result-percent');

rfToggle.addEventListener('click', () => {
  const expanded = rfToggle.getAttribute('aria-expanded') === 'true';
  rfToggle.setAttribute('aria-expanded', String(!expanded));
  rfToggleLabel.textContent = expanded
    ? 'Ver mais orientações e dicas práticas'
    : 'Ocultar orientações e dicas';
  rfDetails.hidden = expanded;
});

// Card de score na home
const btnHomeScore   = document.getElementById('btn-home-score');
const homeScoreLabel = document.getElementById('home-score-label');
const homeScoreValue = document.getElementById('home-score-value');
const homeScoreMeta  = document.getElementById('home-score-meta');
const homeScoreMarker = document.getElementById('home-score-marker');

// Área do pesquisador — upload
const researcherCsvForm   = document.getElementById('researcher-csv-form');
const researcherCsvFile   = document.getElementById('researcher-csv-file');
const uploadZone          = document.getElementById('upload-zone');
const uploadLabel         = document.getElementById('upload-label');
const btnResearcherSubmit = document.getElementById('btn-researcher-submit');
const researcherStatus    = document.getElementById('researcher-status');

// Dashboard do pesquisador
const analysisDashboard  = document.getElementById('analysis-dashboard');
const uploadPanel        = document.getElementById('upload-panel');
const btnNewAnalysis     = document.getElementById('btn-new-analysis');
const btnDownloadResults = document.getElementById('btn-download-results');
const dashStats          = document.getElementById('dash-stats');
const dashErrorsPanel    = document.getElementById('dash-errors');
const dashErrorsTbody    = document.getElementById('dash-errors-tbody');
const dashErrorsCount    = document.getElementById('dash-errors-count');
const dashFilename       = document.getElementById('dash-filename');


// ─── Estado da aplicação ──────────────────────────────────────────────────────

let currentUser     = null; // usuário autenticado ({id, name, email}) ou null
let schema          = null; // schema dos 25 itens recebido de /api/schema
let current         = 0;    // índice da pergunta atual no quiz
let answers         = [];   // respostas selecionadas (índice da opção por pergunta)
let lastResult      = null; // último resultado calculado
let lastView        = 'home';
let pendingRegister = null; // dados do passo 1 do cadastro aguardando verificação de e-mail

let _lastCsvB64 = null; // CSV pontuado em base64 para download no dashboard


// ─── Persistência (localStorage) ─────────────────────────────────────────────

// Chaves são personalizadas por usuário quando logado
function getStorageKey(){ return currentUser ? `${STORAGE_KEY}:${currentUser.id}` : STORAGE_KEY; }
function getHistoryKey(){ return currentUser ? `${HISTORY_KEY}:${currentUser.id}` : HISTORY_KEY; }

function loadSavedAssessment(){
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (_err) {
    return null;
  }
}

/** Normaliza o array de respostas para o tamanho esperado, preenchendo com null. */
function normalizeAnswers(rawAnswers, length){
  const list = Array.isArray(rawAnswers) ? rawAnswers : [];
  return Array.from({ length }, (_, idx) => {
    const value = list[idx];
    return Number.isInteger(value) ? value : null;
  });
}

function clamp(value, min, max){
  return Math.max(min, Math.min(max, value));
}

/** Retorna o índice da primeira pergunta sem resposta, ou a última se todas respondidas. */
function getDefaultQuestionIndex(list){
  const firstEmpty = list.findIndex(value => value == null);
  return firstEmpty === -1 ? Math.max(list.length - 1, 0) : firstEmpty;
}

function hasSavedProgress(state = null){
  const source = state || loadSavedAssessment();
  if (!source) return false;
  const savedAnswers = Array.isArray(source.answers) ? source.answers : [];
  return savedAnswers.some(value => Number.isInteger(value)) || !!source.result;
}

function updateStartLabels(){
  const hasProgress = hasSavedProgress();
  if (btnStart)       btnStart.textContent       = hasProgress ? 'Refazer avaliação' : 'Começar avaliação';
  if (btnStartHeader) btnStartHeader.textContent = hasProgress ? 'Refazer avaliação' : 'Começar avaliação';
}

function updateHomeScoreCard(state = null){
  if (!homeScoreLabel || !homeScoreValue || !homeScoreMeta) return;
  const source        = state || { answers, result: lastResult };
  const sourceAnswers = Array.isArray(source.answers) ? source.answers : [];
  const answered      = sourceAnswers.filter(value => Number.isInteger(value)).length;
  let result          = source.result || null;

  // Fallback: usa o resultado mais recente do histórico se não houver resultado no estado
  if (!result) {
    const hist = loadHistory();
    if (hist.length > 0) result = hist[0];
  }

  if (result && typeof result.F1novo === 'number'){
    const category = result["escore.cat.novo"] || 'sem categoria';
    homeScoreLabel.textContent = 'Score atual';
    homeScoreValue.textContent = `${result.F1novo.toFixed(1)} pontos`;
    homeScoreMeta.textContent  = `Categoria atual: ${category}. Clique para abrir o resultado salvo.`;
    if (btnHomeScore){ btnHomeScore.disabled = false; btnHomeScore.classList.add('is-interactive'); }
    // Marcador na barra do card home (escala 100-450)
    if (homeScoreMarker) {
      const f = Math.max(100, Math.min(450, result.F1novo));
      const pct = ((f - 100) / 350) * 100;
      homeScoreMarker.style.left = `${pct}%`;
      homeScoreMarker.classList.add('visible');
      const lbl = homeScoreMarker.querySelector('span');
      if (lbl) lbl.textContent = result.F1novo.toFixed(0);
    }
    return;
  }

  if (homeScoreMarker) homeScoreMarker.classList.remove('visible');

  if (answered > 0){
    homeScoreLabel.textContent = 'Avaliação em andamento';
    homeScoreValue.textContent = `${answered}/25 respostas`;
    homeScoreMeta.textContent  = 'Seu progresso está salvo. Clique para continuar de onde você parou.';
    if (btnHomeScore){ btnHomeScore.disabled = false; btnHomeScore.classList.add('is-interactive'); }
    return;
  }

  homeScoreLabel.textContent = 'Score atual';
  homeScoreValue.textContent = 'Sem resultado salvo';
  homeScoreMeta.textContent  = 'Finalize a avaliação para ver sua pontuação na escala 250/50.';
  if (btnHomeScore){ btnHomeScore.disabled = true; btnHomeScore.classList.remove('is-interactive'); }
}

function saveAssessmentState(){
  const state = { answers, current, result: lastResult, lastView };
  try { localStorage.setItem(getStorageKey(), JSON.stringify(state)); } catch (_err) {}
  updateStartLabels();
  updateHomeScoreCard(state);
}


// ─── Histórico ────────────────────────────────────────────────────────────────

function loadHistory(){
  try { return JSON.parse(localStorage.getItem(getHistoryKey()) || '[]'); } catch(_){ return []; }
}

function saveToHistory(result){
  const hist = loadHistory();
  hist.unshift({ ...result, date: new Date().toISOString() });
  if (hist.length > MAX_HISTORY) hist.length = MAX_HISTORY;
  try { localStorage.setItem(getHistoryKey(), JSON.stringify(hist)); } catch(_){}
}

/** Formata uma data ISO em pt-BR com dia, mês, ano e hora. */
function fmtDate(iso){
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

function catLabel(cat){ return cat ? cat[0].toUpperCase() + cat.slice(1) : '—'; }

/** Gráfico de evolução do histórico (Chart.js — linha com tooltip, animação e zoom). */
function buildChart(hist){
  const el = document.getElementById('history-chart');
  if (!el || !window.Chart) return;

  const pts    = [...hist].reverse(); // ordem cronológica
  const labels = pts.map(p => new Date(p.date).toLocaleDateString('pt-BR', { day:'2-digit', month:'short' }));
  const data   = pts.map(p => p.F1novo);
  const pointColors = pts.map(p => CAT_COLOR[p['escore.cat.novo']] || '#3994ab');

  _destroyChart('history');
  _charts['history'] = new Chart(el, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'F1novo',
        data,
        borderColor: '#3994ab',
        borderWidth: 2.5,
        tension: 0.3,
        fill: true,
        backgroundColor: (ctx) => {
          const area = ctx.chart.chartArea;
          if (!area) return 'rgba(57,148,171,.12)';
          const g = ctx.chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
          g.addColorStop(0, 'rgba(57,148,171,.22)');
          g.addColorStop(1, 'rgba(57,148,171,0)');
          return g;
        },
        pointBackgroundColor: pointColors,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (c) => {
              const cat = CAT_LABELS[pts[c.dataIndex]['escore.cat.novo']] || '';
              return `Escore: ${Math.round(c.parsed.y)}${cat ? ' — ' + cat : ''}`;
            },
          },
        },
        zoom: {
          zoom: { wheel: { enabled: true }, pinch: { enabled: true }, mode: 'x' },
          pan:  { enabled: true, mode: 'x' },
        },
      },
      scales: {
        y: { suggestedMin: 150, suggestedMax: 420, grid: { color: 'rgba(104,117,111,.12)' } },
        x: { grid: { display: false } },
      },
    },
  });
}

function renderHistory(){
  const hist      = loadHistory();
  const emptyEl   = document.getElementById('history-empty');
  const contentEl = document.getElementById('history-content');
  const statsEl   = document.getElementById('history-stats');
  const listEl    = document.getElementById('history-list');

  if (hist.length === 0){
    emptyEl.classList.remove('hidden');
    contentEl.classList.add('hidden');
    return;
  }
  emptyEl.classList.add('hidden');
  contentEl.classList.remove('hidden');

  // Resumo estatístico do histórico
  const scores = hist.map(h => h.F1novo);
  const best   = Math.max(...scores);
  const avg    = scores.reduce((a,b) => a+b, 0) / scores.length;
  const last   = hist[0].F1novo;
  const trend  = hist.length > 1 ? last - hist[1].F1novo : null;
  statsEl.innerHTML = `
    <div class="hstat"><span class="hstat-label">Avaliações</span><span class="hstat-value">${hist.length}</span><span class="hstat-sub">no total</span></div>
    <div class="hstat"><span class="hstat-label">Último escore</span><span class="hstat-value">${last.toFixed(1)}</span><span class="hstat-sub">${catLabel(hist[0]['escore.cat.novo'])}</span></div>
    <div class="hstat"><span class="hstat-label">Melhor escore</span><span class="hstat-value">${best.toFixed(1)}</span><span class="hstat-sub">histórico</span></div>
    <div class="hstat"><span class="hstat-label">Variação</span><span class="hstat-value" style="color:${trend === null ? 'inherit' : trend >= 0 ? '#1e5e48' : '#8c4e28'}">${trend === null ? '—' : (trend >= 0 ? '+' : '') + trend.toFixed(1)}</span><span class="hstat-sub">em relação à última avaliação</span></div>
  `;

  buildChart(hist);

  const capNote = hist.length >= MAX_HISTORY
    ? `<div class="hist-cap-note" style="grid-column:1/-1;background:#fbf3e2;border:1px solid #ecd9ad;color:#7a5a12;border-radius:10px;padding:10px 14px;font-size:13px;line-height:1.45;margin-bottom:4px">Seu histórico atingiu o limite de ${MAX_HISTORY} avaliações. As mais antigas são removidas automaticamente ao adicionar novas — baixe ou anote os resultados que quiser guardar.</div>`
    : '';
  listEl.innerHTML = capNote + hist.map((h, i) => {
    const slug = CAT_SLUG[h['escore.cat.novo']] || 'boa';
    return `
      <div class="hcard" data-idx="${i}" title="${(CAT_DESC[h['escore.cat.novo']] || '').replace(/"/g, '&quot;')}">
        <span class="hcard-num">${i+1}</span>
        <div class="hcard-body">
          <div class="hcard-date">${fmtDate(h.date)}</div>
          <div class="hcard-score">${h.F1novo.toFixed(1)} pts</div>
          <span class="hcard-cat cat-badge-${slug}">${catLabel(h['escore.cat.novo'])}</span>
        </div>
        <div class="hcard-pills">
          <span class="hcard-pill">F1 <strong>${h.F1.toFixed(3)}</strong></span>
          <span class="hcard-pill">SE <strong>${h.SE_F1.toFixed(3)}</strong></span>
        </div>
      </div>
    `;
  }).join('');

  // Clique em um card abre o resultado correspondente
  listEl.querySelectorAll('.hcard').forEach(card => {
    card.addEventListener('click', () => {
      const h = hist[+card.dataset.idx];
      showResult(h, false);
    });
  });
}

function openHistory(){
  if (!currentUser) { openAuthModal('login'); return; }
  show(viewHistory);
  renderHistory();
}



// ─── Saiba mais ───────────────────────────────────────────────────────────────

function openInfo(){
  show(viewInfo);
}

document.getElementById('btn-back-info').addEventListener('click', goHome);
document.getElementById('btn-info-nav').addEventListener('click', openInfo);
document.getElementById('btn-info-footer').addEventListener('click', openInfo);

document.querySelectorAll('.faq-q').forEach(btn => {
  btn.addEventListener('click', () => {
    const expanded = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!expanded));
    btn.nextElementSibling.hidden = expanded;
  });
});

document.getElementById('btn-back-history').addEventListener('click', goHome);
document.getElementById('btn-history-nav').addEventListener('click', openHistory);
document.getElementById('btn-view-history').addEventListener('click', openHistory);
document.getElementById('btn-start-from-history').addEventListener('click', startQuiz);
document.getElementById('btn-clear-history').addEventListener('click', () => {
  if (!confirm('Apagar todo o histórico?')) return;
  localStorage.removeItem(getHistoryKey());
  renderHistory();
});


// ─── Navegação ────────────────────────────────────────────────────────────────

// Mapeamento de ID de view para fragmento de URL (deep linking)
const VIEW_HASH = {
  'view-home':       '',
  'view-quiz':       'quiz',
  'view-result':     'resultado',
  'view-history':    'historico',
  'view-researcher': 'pesquisadores',
  'view-info':       'saiba-mais',
};

/** Exibe a view indicada e oculta todas as demais. Atualiza URL e foco. */
function show(el){
  [viewHome, viewQuiz, viewResult, viewResearcher, viewHistory, viewInfo].forEach(v => v.classList.add('hidden'));
  el.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  const hash = VIEW_HASH[el.id];
  if (typeof history !== 'undefined' && history.pushState) {
    history.pushState({ view: el.id }, '', hash ? `#${hash}` : location.pathname + location.search);
  }

  if (el !== viewHome) {
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('nav-active'));
  }

  // Move o foco para o título da view (acessibilidade)
  requestAnimationFrame(() => {
    const target = el.querySelector('h1, [tabindex="-1"]');
    if (target) target.focus({ preventScroll: true });
  });
}

// Suporte ao botão "Voltar" do navegador
window.addEventListener('popstate', (e) => {
  const viewId = e.state?.view;
  if (!viewId) { goHome(); return; }
  const el = document.getElementById(viewId);
  if (!el) { goHome(); return; }
  [viewHome, viewQuiz, viewResult, viewResearcher, viewHistory, viewInfo].forEach(v => v.classList.add('hidden'));
  el.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'instant' });
});

function goHome(){
  lastView = 'home';
  saveAssessmentState();
  show(viewHome);
}

[btnHome, btnHome2].filter(Boolean).forEach(el => el.addEventListener('click', goHome));

// Botões de seção no nav: vai para home e rola até a seção correspondente
document.querySelectorAll('[data-nav-section]').forEach(btn => {
  btn.addEventListener('click', () => {
    const sectionId = btn.dataset.navSection;
    goHome();
    requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    if (nav) nav.classList.remove('nav-open');
    document.querySelector('.site-header')?.classList.remove('menu-open');
  });
});


// ─── Auth ─────────────────────────────────────────────────────────────────────

/** Retorna as iniciais do nome (até 2 letras). */
function getInitials(name){
  return (name || '?').split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

/** Atualiza a barra de usuário e o botão do header conforme o estado de autenticação. */
function updateUserBar(){
  if (researcherUserBar){
    if (currentUser){
      researcherUserBar.classList.remove('hidden');
      userBarName.textContent  = currentUser.name;
      userBarEmail.textContent = currentUser.email;
      userAvatarEl.textContent = getInitials(currentUser.name);
    } else {
      researcherUserBar.classList.add('hidden');
    }
  }
  if (btnAuthHeader){
    if (currentUser){
      btnAuthHeader.classList.add('is-logged-in');
      btnAuthHeader.innerHTML = `<span class="header-avatar">${getInitials(currentUser.name)}</span>${currentUser.name.split(' ')[0]}`;
    } else {
      btnAuthHeader.classList.remove('is-logged-in');
      btnAuthHeader.textContent = 'Entrar';
    }
  }
}

/** Verifica com o servidor se há uma sessão ativa e atualiza currentUser. */
async function checkAuth(){
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    const data = await res.json();
    currentUser = data.user || null;
  } catch (_) {
    currentUser = null;
  }
  updateUserBar();
  return currentUser;
}

function openAuthModal(tab = 'login'){
  switchAuthTab(tab);
  loginError.classList.add('hidden');
  registerError.classList.add('hidden');
  authModal.showModal();
}

function closeAuthModal(){
  authModal.close();
}

function switchAuthTab(tab){
  document.querySelectorAll('.auth-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.tab === tab)
  );
  formLogin.classList.toggle('hidden', tab !== 'login');
  formRegister.classList.toggle('hidden', tab !== 'register');
  if (tab === 'register') resetRegisterForm();
}

if (btnCloseAuth) btnCloseAuth.addEventListener('click', closeAuthModal);

authModal.addEventListener('click', (e) => {
  if (e.target === authModal) closeAuthModal();
});

document.querySelectorAll('.auth-tab').forEach(tab =>
  tab.addEventListener('click', () => switchAuthTab(tab.dataset.tab))
);

document.querySelectorAll('.auth-switch-btn').forEach(btn =>
  btn.addEventListener('click', () => switchAuthTab(btn.dataset.tab))
);

formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.classList.add('hidden');
  btnLoginSubmit.disabled = true;
  btnLoginSubmit.textContent = 'Entrando…';
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email:    document.getElementById('login-email').value,
        password: document.getElementById('login-password').value,
      }),
    });
    const data = await res.json();
    if (!res.ok){ loginError.textContent = data.error; loginError.classList.remove('hidden'); return; }
    currentUser = data.user;
    updateUserBar();
    closeAuthModal();
    showResearcher();
  } catch (_) {
    loginError.textContent = 'Erro de conexão. Tente novamente.';
    loginError.classList.remove('hidden');
  } finally {
    btnLoginSubmit.disabled = false;
    btnLoginSubmit.textContent = 'Entrar';
  }
});

/** Reseta o formulário de cadastro para o passo 1. */
function resetRegisterForm(){
  registerStep1.classList.remove('hidden');
  registerStep2.classList.add('hidden');
  registerError.classList.add('hidden');
  if (registerCodeError) {
    registerCodeError.classList.add('hidden');
    registerCodeError.removeAttribute('style');
  }
  if (registerCode) registerCode.value = '';
  pendingRegister = null;
}

// Passo 1: valida campos e envia código de verificação
formRegister.addEventListener('submit', async (e) => {
  e.preventDefault();
  registerError.classList.add('hidden');

  const name  = document.getElementById('register-name').value.trim();
  const inst  = document.getElementById('register-institution').value.trim();
  const email = document.getElementById('register-email').value.trim();
  const pw    = document.getElementById('register-password').value;
  const pw2   = document.getElementById('register-password2').value;

  if (!name || !inst || !email || !pw || !pw2) {
    registerError.textContent = 'Preencha todos os campos obrigatórios.';
    registerError.classList.remove('hidden'); return;
  }
  if (pw.length < 8 || !/\d/.test(pw) || !/[^a-zA-Z0-9]/.test(pw)) {
    registerError.textContent = 'A senha não atende aos requisitos de segurança.';
    registerError.classList.remove('hidden'); return;
  }
  if (pw !== pw2) {
    registerError.textContent = 'As senhas não coincidem.';
    registerError.classList.remove('hidden'); return;
  }

  btnRegisterSubmit.disabled = true;
  btnRegisterSubmit.textContent = 'Enviando código…';
  try {
    const res  = await fetch('/api/auth/send-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) {
      registerError.textContent = data.error;
      registerError.classList.remove('hidden'); return;
    }
    pendingRegister = { name, institution: inst, email, password: pw };
    registerEmailSent.textContent = email;
    registerStep1.classList.add('hidden');
    registerStep2.classList.remove('hidden');
    registerCode.value = '';
    registerCode.focus();
    // Modo desenvolvimento: exibe o código na tela
    if (data.dev_code) {
      registerCodeError.textContent = `Modo desenvolvimento — código: ${data.dev_code}`;
      registerCodeError.style.background    = 'var(--brand-tint)';
      registerCodeError.style.color         = 'var(--brand-darker)';
      registerCodeError.style.borderColor   = 'var(--brand-soft)';
      registerCodeError.classList.remove('hidden');
    }
  } catch (_) {
    registerError.textContent = 'Erro de conexão. Tente novamente.';
    registerError.classList.remove('hidden');
  } finally {
    btnRegisterSubmit.disabled = false;
    btnRegisterSubmit.textContent = 'Continuar';
  }
});

// Passo 2: valida código e cria a conta
btnVerifySubmit.addEventListener('click', async () => {
  registerCodeError.classList.add('hidden');
  registerCodeError.removeAttribute('style');

  const code = registerCode.value.trim();
  if (!code || code.length !== 6) {
    registerCodeError.textContent = 'Digite o código de 6 dígitos enviado por e-mail.';
    registerCodeError.classList.remove('hidden'); return;
  }
  if (!pendingRegister) return;

  btnVerifySubmit.disabled = true;
  btnVerifySubmit.textContent = 'Verificando…';
  try {
    const res  = await fetch('/api/auth/register', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...pendingRegister, code }),
    });
    const data = await res.json();
    if (!res.ok) {
      registerCodeError.textContent = data.error;
      registerCodeError.classList.remove('hidden'); return;
    }
    currentUser = data.user;
    pendingRegister = null;
    updateUserBar();
    closeAuthModal();
    showResearcher();
  } catch (_) {
    registerCodeError.textContent = 'Erro de conexão. Tente novamente.';
    registerCodeError.classList.remove('hidden');
  } finally {
    btnVerifySubmit.disabled = false;
    btnVerifySubmit.textContent = 'Verificar e criar conta';
  }
});

// Reenviar código
btnResendCode.addEventListener('click', async () => {
  if (!pendingRegister) return;
  registerCodeError.classList.add('hidden');
  registerCodeError.removeAttribute('style');
  btnResendCode.disabled = true;
  btnResendCode.textContent = 'Reenviando…';
  try {
    const res  = await fetch('/api/auth/send-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: pendingRegister.email }),
    });
    const data = await res.json();
    if (!res.ok) {
      registerCodeError.textContent = data.error;
      registerCodeError.classList.remove('hidden');
    } else {
      registerCodeError.style.background  = 'var(--brand-tint)';
      registerCodeError.style.color       = 'var(--brand-darker)';
      registerCodeError.style.borderColor = 'var(--brand-soft)';
      registerCodeError.textContent = data.dev_code
        ? `Código reenviado. (dev: ${data.dev_code})`
        : 'Código reenviado. Verifique seu e-mail.';
      registerCodeError.classList.remove('hidden');
    }
  } catch (_) {
    registerCodeError.textContent = 'Erro de conexão.';
    registerCodeError.classList.remove('hidden');
  } finally {
    // Bloqueia reenvio por 30 s para evitar spam
    setTimeout(() => {
      btnResendCode.disabled = false;
      btnResendCode.textContent = 'Reenviar código';
    }, 30000);
  }
});

// Voltar ao passo 1
btnRegisterBack.addEventListener('click', () => {
  resetRegisterForm();
  pendingRegister = null;
});

if (btnLogout) btnLogout.addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
  currentUser = null;
  updateUserBar();
  goHome();
});


// ─── Área do pesquisador ──────────────────────────────────────────────────────

function showResearcher(){
  lastView = 'researcher';
  updateUserBar();
  show(viewResearcher);
}

async function openResearcher(){
  if (!currentUser) await checkAuth();
  if (!currentUser){ openAuthModal('login'); return; }
  showResearcher();
}

if (btnResearcherHeader) btnResearcherHeader.addEventListener('click', openResearcher);
if (btnAuthHeader) btnAuthHeader.addEventListener('click', () => {
  if (currentUser) openResearcher();
  else openAuthModal('login');
});
if (btnBackResearcher) btnBackResearcher.addEventListener('click', goHome);
document.querySelectorAll('[data-action="open-researcher"]').forEach(el =>
  el.addEventListener('click', openResearcher)
);

if (btnMenu && nav) {
  const siteHeader = document.querySelector('.site-header');
  btnMenu.addEventListener('click', () => {
    const opening = !nav.classList.contains('nav-open');
    nav.classList.toggle('nav-open');
    if (siteHeader) siteHeader.classList.toggle('menu-open', opening);
  });
}


// ─── Quiz ─────────────────────────────────────────────────────────────────────

async function startQuiz(){
  await ensureSchema();
  current    = 0;
  answers    = Array(schema.items.length).fill(null);
  lastResult = null;
  lastView   = 'quiz';
  saveAssessmentState();
  renderQuestion();
  show(viewQuiz);
}

[
  btnStart,
  btnStartHeader,
  ...document.querySelectorAll('[data-action="start-quiz"]')
].filter(Boolean).forEach(el => el.addEventListener('click', startQuiz));

btnBack.addEventListener('click', goHome);

btnPrev.addEventListener('click', () => {
  if (current > 0){
    current--;
    lastView = 'quiz';
    saveAssessmentState();
    renderQuestion();
  }
});

btnNext.addEventListener('click', async () => {
  if (current < schema.items.length - 1){
    current++;
    lastView = 'quiz';
    saveAssessmentState();
    renderQuestion();
  } else {
    // Última pergunta: converte índices de opção em categorias de escore e envia para a API
    const scoredAnswers = answers.map((displayIndex, idx) => {
      const item = schema.items[idx];
      if (displayIndex == null) return null;
      if (item.score_map && item.score_map[displayIndex] != null)
        return Number(item.score_map[displayIndex]);
      return Number(displayIndex);
    });
    if (scoredAnswers.every(v => v == null)){
      alert('Responda pelo menos uma pergunta antes de finalizar.');
      return;
    }
    const res = await fetch('/api/score_rows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows: [scoredAnswers] }),
    });
    if (!res.ok){ const err = await res.json().catch(() => ({})); alert('Erro: ' + (err.error || res.statusText)); return; }
    const data = await res.json();
    showResult(data.results[0], true);
  }
});

btnRestart.addEventListener('click', async () => {
  await ensureSchema();
  answers    = normalizeAnswers(answers, schema.items.length);
  current    = getDefaultQuestionIndex(answers);
  lastResult = null;
  lastView   = 'quiz';
  saveAssessmentState();
  renderQuestion();
  show(viewQuiz);
});

if (btnHomeScore){
  btnHomeScore.addEventListener('click', async () => {
    if (btnHomeScore.disabled) return;
    const saved = loadSavedAssessment() || { answers, current, result: lastResult, lastView };
    if (saved.result){ lastResult = saved.result; showResult(saved.result); return; }
    await ensureSchema();
    answers    = normalizeAnswers(saved.answers, schema.items.length);
    current    = clamp(Number.isInteger(saved.current) ? saved.current : getDefaultQuestionIndex(answers), 0, schema.items.length - 1);
    lastResult = null;
    lastView   = 'quiz';
    saveAssessmentState();
    renderQuestion();
    show(viewQuiz);
  });
}

/** Busca o schema de itens da API, caso ainda não tenha sido carregado. */
async function ensureSchema(){
  if (schema) return;
  const res = await fetch('/api/schema');
  if (!res.ok) throw new Error('Falha ao obter /api/schema');
  schema = await res.json();
}

function updateQuizProgress(){
  if (!schema || !progress) return;

  const totalQuestions = schema.items.length;
  if (!totalQuestions){
    progress.textContent = 'Pergunta 0 de 0';
    if (progressPercent) progressPercent.textContent = '0%';
    if (progressFill)    progressFill.style.width = '0%';
    if (progressBar){
      progressBar.setAttribute('aria-valuenow', '0');
      progressBar.setAttribute('aria-valuetext', 'Pergunta 0 de 0');
    }
    return;
  }

  const currentQuestion = clamp(current + 1, 1, totalQuestions);
  const percent         = Math.round((currentQuestion / totalQuestions) * 100);

  progress.textContent = `Pergunta ${currentQuestion} de ${totalQuestions}`;
  if (progressPercent) progressPercent.textContent = `${percent}%`;
  if (progressFill)    progressFill.style.width = `${percent}%`;
  if (progressBar){
    progressBar.setAttribute('aria-valuenow', String(percent));
    progressBar.setAttribute('aria-valuetext', `Pergunta ${currentQuestion} de ${totalQuestions}`);
  }
}

function renderQuestion(){
  const it = schema.items[current];
  updateQuizProgress();
  qText.textContent  = it.text || it.name;
  qOptions.innerHTML = '';
  for (let k = 0; k < it.options.length; k++){
    const b = document.createElement('button');
    b.className   = 'option-btn';
    b.type        = 'button';
    b.textContent = (it.options && it.options[k]) || String(k);
    b.addEventListener('click', () => {
      answers[current] = k;
      lastResult       = null;
      lastView         = 'quiz';
      saveAssessmentState();
      [...qOptions.children].forEach(x => x.classList.remove('selected'));
      b.classList.add('selected');
      btnNext.disabled = false;
    });
    if (answers[current] === k) b.classList.add('selected');
    qOptions.appendChild(b);
  }
  btnPrev.disabled = current === 0;
  btnNext.disabled = false;
}


// ─── Resultado individual ─────────────────────────────────────────────────────

/** Anima um número de `from` até `to` em `duration` ms usando easing cúbico. */
function countUp(el, from, to, duration, formatter) {
  const start = performance.now();
  const diff  = to - from;
  function tick(now) {
    const elapsed = Math.min(now - start, duration);
    const t       = elapsed / duration;
    const eased   = 1 - Math.pow(1 - t, 3);
    el.textContent = formatter(from + diff * eased);
    if (elapsed < duration) requestAnimationFrame(tick);
    else el.textContent = formatter(to);
  }
  requestAnimationFrame(tick);
}

const CAT_CLASSES = ['cat-muito-ruim','cat-ruim','cat-boa','cat-muito-boa','cat-excelente'];

// Ícones SVG leves para os 3 cards de orientação
const STEP_ICONS = [
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22V12m0 0C12 6 6 3 6 3s0 6 6 9zm0 0c0-6 6-9 6-9s0 6-6 9z"/></svg>',
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
];

// Conteúdo devolutivo estruturado por nível (escala 250/50)
const RESULT_FEEDBACK = {
  'muito ruim': {
    gradeTitle: 'MUITO RUIM',
    toneTag: 'Mudanças são necessárias!',
    headline: 'MUITO RUIM – Mudanças são necessárias!',
    interpretation: 'Você possui hábitos que merecem ser repensados para alcançar uma alimentação saudável. Hoje, você consome com frequência alimentos ultraprocessados, substitui o almoço e o jantar por lanches e não consome frutas, legumes e verduras com frequência.',
    highlights: [],
    guidanceTitle: 'Orientações nutricionais',
    guidanceSub: 'Você consegue melhorar! Não precisa ser radical: mude aos poucos, respeitando o seu ritmo.',
    steps: [
      {
        title: 'Reduza a substituição das refeições principais',
        text: 'Uma ótima forma de começar é reduzir a frequência com que você substitui as refeições principais por lanches (pizza, salgados, hambúrguer tipo fast food e pratos congelados industrializados) para apenas duas vezes por mês.',
      },
      {
        title: 'Reduza os ultraprocessados',
        text: 'Além disso, procure reduzir a frequência com que você consome alimentos ultraprocessados, evitando consumi-los toda semana.',
      },
      {
        title: 'Inclua frutas, legumes e verduras',
        text: 'Por fim, busque provar e incluir na sua alimentação mais frutas, legumes e verduras.',
      },
    ],
    swapsTitle: 'Sugestões práticas',
    swaps: [],
    qa: [
      {
        q: 'Estou fora de casa, e agora?',
        a: 'Quando realizar as refeições principais fora de casa, uma alternativa é ir a estabelecimentos que sirvam comida a quilo, pois costumam oferecer maior variedade de alimentos preparados na hora.',
      },
      {
        q: 'Mas o que eu vou comer?',
        a: 'Prefira comidas feitas na hora com alimentos in natura ou minimamente processados como arroz, feijão, legumes, verduras, ovos ou carnes como boi, porco, frango ou peixe. Lanches como pipoca caseira em vez de salgadinhos de pacote, massas convencionais com molhos caseiros em vez de macarrão instantâneo e preparações caseiras de hambúrgueres e nuggets, no lugar dos comprados prontos.',
      },
      {
        q: 'Não costumo comer frutas, legumes e verduras',
        a: 'Adicione legumes e verduras em preparações que você já consome, como omeletes, em recheios de tortas e farofas. Tenha sempre frutas frescas ou secas higienizadas para pequenos lanches ou como sobremesa após as refeições principais. Para economizar, na compra de frutas, legumes e verduras, você pode priorizar os alimentos da safra, pois são opções mais baratas e frescas.',
      },
    ],
  },
  'ruim': {
    gradeTitle: 'RUIM',
    toneTag: 'Alguns pontos na sua alimentação ainda podem melhorar!',
    headline: 'RUIM – Alguns pontos na sua alimentação ainda podem melhorar!',
    interpretation: 'A sua alimentação necessita de ajustes. No momento, alimentos ultraprocessados fazem parte da sua rotina. Ocasionalmente você substitui refeições por lanches e não consome frutas, legumes e verduras regularmente.',
    highlights: [],
    guidanceTitle: 'Orientações',
    guidanceSub: 'Você pode adotar novos hábitos de forma gradual, com pequenas mudanças no dia a dia!',
    steps: [
      {
        title: 'Fortaleça o café da manhã e as refeições principais',
        text: 'Ao realizar o café da manhã, além de consumir líquidos como leite e café, coma alimentos como pão, cuscuz, ovos, queijo e frutas. Evite substituir o almoço e jantar por lanches como pizza, salgados, hambúrguer tipo fast food e pratos congelados industrializados.',
      },
      {
        title: 'Inclua frutas, legumes e verduras',
        text: 'Consuma, pelo menos semanalmente, frutas, legumes e verduras.',
      },
      {
        title: 'Experimente alimentos novos',
        text: 'Por fim, busque experimentar alimentos novos como aveia, centeio, quinoa, castanhas, nozes e arroz/macarrão integral.',
      },
    ],
    swapsTitle: 'Sugestões práticas',
    swaps: [],
    qa: [
      {
        q: 'Não consigo cozinhar todos os dias!',
        a: 'Para facilitar, você pode dedicar algumas horas por semana para comprar, cozinhar e armazenar as preparações. Quando estiver fora de casa, uma alternativa é ir a estabelecimentos que sirvam comida a quilo, pois costumam oferecer maior variedade de alimentos preparados na hora.',
      },
      {
        q: 'Mas o que eu vou comer?',
        a: 'Prefira comidas feitas na hora com alimentos in natura ou minimamente processados como arroz, feijão, legumes e verduras, ovos ou carnes como boi, porco, frango ou peixe. Lanches como pipoca caseira em vez de salgadinhos de pacote, leite com cacau em vez de bebidas lácteas, massas convencionais com molhos caseiros ao invés de macarrão instantâneo e preparações caseiras de hambúrgueres e nuggets, no lugar dos comprados prontos.',
      },
      {
        q: 'Não costumo comer frutas, legumes e verduras',
        a: 'Adicione legumes e verduras em preparações que você já consome como omeletes, em recheios de tortas e farofas. Tenha sempre frutas frescas ou secas higienizadas para pequenos lanches ou como sobremesa após as refeições principais. Alimentos como a aveia podem ser adicionados em cima das frutas. Para economizar, na compra de frutas, legumes e verduras, você pode priorizar os alimentos da safra, pois são opções mais baratas e frescas.',
      },
    ],
  },
  'boa': {
    toneTag: 'Bom caminho',
    headline: 'Você está no caminho certo — vale consolidar',
    interpretation: 'Você já toma café da manhã e consome frutas, legumes e verduras de 1 a 4 dias na semana, mas bebidas açucaradas e ultraprocessados ainda aparecem às vezes.',
    highlights: [
      'Café da manhã na rotina',
      'Frutas e verduras 1–4 dias/sem',
      'Ultraprocessados ocasionais',
    ],
    guidanceTitle: 'Como avançar para o próximo nível',
    guidanceSub: 'Você já construiu uma boa base. Ajustes simples tornam sua dieta ainda mais equilibrada.',
    steps: [
      {
        title: 'Chegue a 5+ dias de frutas e verduras',
        text: 'Amplie a presença de legumes, verduras e frutas para quase todos os dias da semana.',
      },
      {
        title: 'Reduza bebidas açucaradas',
        text: 'Prefira água quando tiver sede e deixe refrigerantes e sucos prontos para ocasiões raras.',
      },
      {
        title: 'Aposte em grãos e castanhas',
        text: 'Inclua aveia, quinoa, arroz ou macarrão integral e castanhas algumas vezes na semana.',
      },
    ],
    swapsTitle: 'Trocas simples para evoluir',
    swaps: [
      { from: 'Refrigerantes e sucos prontos', to: 'Água pura ou aromatizada' },
      { from: 'Bolachas e bolos prontos', to: 'Frutas frescas ou castanhas' },
      { from: 'Molhos industrializados', to: 'Temperos naturais e molho caseiro' },
    ],
    qa: [
      {
        q: 'Como lembrar de comer vegetais todos os dias?',
        a: 'Deixe frutas higienizadas à vista e legumes lavados ou pré-preparados na geladeira para montar saladas e acompanhamentos rapidamente.',
      },
      {
        q: 'O que escolher nos lanches da tarde?',
        a: 'Frutas, iogurte natural, castanhas ou pão com queijo e café são alternativas rápidas para evitar biscoitos recheados e salgadinhos.',
      },
    ],
  },
  'muito boa': {
    toneTag: 'Ótima adesão',
    headline: 'Ótima qualidade da dieta — falta pouco para o topo',
    interpretation: 'Você não substitui refeições por lanches nem consome ultraprocessados, e mantém frutas, legumes e verduras em 5 ou mais dias da semana.',
    highlights: [
      'Sem troca por lanches',
      'Frutas e verduras 5+ dias/sem',
      'Integrais 1–4 dias/sem',
    ],
    guidanceTitle: 'Para manter e refinar seus hábitos',
    guidanceSub: 'Sua alimentação já tem ótima regularidade. Pequenos toques de variedade consolidam o padrão.',
    steps: [
      {
        title: 'Mantenha a comida caseira',
        text: 'Continue priorizando alimentos in natura ou minimamente processados e preparações feitas na hora.',
      },
      {
        title: 'Aumente a frequência dos integrais',
        text: 'Leve aveia, quinoa, centeio, castanhas e cereais integrais para 5 ou mais dias da semana.',
      },
      {
        title: 'Aproveite os alimentos da safra',
        text: 'Variar frutas, legumes e verduras conforme a época do ano traz mais sabor, nutrientes e economia.',
      },
    ],
    swapsTitle: 'Ideias para variar ainda mais',
    swaps: [
      { from: 'Arroz ou massa refinados', to: 'Alternar com versões integrais' },
      { from: 'Mesmas frutas na rotina', to: 'Frutas da safra e castanhas' },
      { from: 'Lanche simples da tarde', to: 'Aveia com frutas ou iogurte natural' },
    ],
    qa: [
      {
        q: 'Como manter a constância nos dias corridos?',
        a: 'Planejar as compras e deixar feijão, arroz ou legumes porcionados na semana evita recorrer a opções prontas quando falta tempo.',
      },
      {
        q: 'Por que investir mais em integrais e castanhas?',
        a: 'Eles ampliam a oferta de fibras, gorduras boas e micronutrientes — principal critério para alcançar o nível máximo na ESQUADA.',
      },
    ],
  },
  'excelente': {
    toneTag: 'Padrão consolidado',
    headline: 'Alimentação exemplar e alinhada ao Guia Alimentar',
    interpretation: 'Você evita ultraprocessados e substituições por lanches, e consome frutas, legumes, verduras, castanhas e cereais integrais em 5 ou mais dias da semana.',
    highlights: [
      'Sem ultraprocessados',
      'Frutas e verduras 5+ dias/sem',
      'Integrais e castanhas 5+ dias/sem',
    ],
    guidanceTitle: 'Continue cultivando esse equilíbrio',
    guidanceSub: 'Seu padrão alimentar está consolidado. Mantenha a variedade e o prazer à mesa.',
    steps: [
      {
        title: 'Preserve a regularidade',
        text: 'Seguir cozinhando em casa e priorizando alimentos in natura sustenta esse resultado a longo prazo.',
      },
      {
        title: 'Varie cores e preparações',
        text: 'Alterne frutas, verduras, legumes, leguminosas e grãos integrais aproveitando cada estação.',
      },
      {
        title: 'Acompanhe seu histórico',
        text: 'Refaça a avaliação sempre que sua rotina mudar para monitorar sua qualidade da dieta.',
      },
    ],
    swapsTitle: 'Combinações que mantêm o prazer à mesa',
    swaps: [
      { from: 'Café da manhã', to: 'Cuscuz ou pão, ovos, frutas e café' },
      { from: 'Almoço e jantar', to: 'Arroz, feijão, proteína e salada' },
      { from: 'Pequenos lanches', to: 'Frutas da safra, castanhas ou nozes' },
    ],
    qa: [
      {
        q: 'Como sustentar esse hábito de forma leve?',
        a: 'Dividir as tarefas de compras e preparo das refeições em casa ajuda a manter a rotina saudável sem sobrecarga.',
      },
      {
        q: 'Quando vale refazer a avaliação?',
        a: 'Sempre que houver mudanças na rotina de trabalho, estudos ou alimentação — seus resultados anteriores ficam salvos no histórico.',
      },
    ],
  },
};

function renderResultFeedback(category){
  const fb   = RESULT_FEEDBACK[category] || RESULT_FEEDBACK['boa'];
  const slug = CAT_SLUG[category] || 'boa';

  rfFocusTitle.textContent = fb.steps[0].title;
  rfFocusText.textContent = fb.steps[0].text;
  rfToggle.setAttribute('aria-expanded', 'false');
  rfToggleLabel.textContent = 'Ver mais orientações e dicas práticas';
  rfDetails.hidden = true;

  if (gradeEl){
    gradeEl.className = `result-grade cat-badge-${slug}`;
    gradeEl.textContent = fb.gradeTitle || catLabel(category);
  }
  if (resultToneTag){
    resultToneTag.textContent = fb.toneTag;
    resultToneTag.classList.remove('hidden');
  }
  if (resultHeadline) resultHeadline.textContent = fb.headline;
  if (textEl)         textEl.textContent         = fb.interpretation;

  if (resultHighlights){
    resultHighlights.innerHTML = fb.highlights
      .map(h => `<span class="rh-chip">${h}</span>`)
      .join('');
  }

  if (rfGuidanceTitle) rfGuidanceTitle.textContent = fb.guidanceTitle;
  if (rfGuidanceSub)   rfGuidanceSub.textContent   = fb.guidanceSub;

  if (rfStepsEl){
    rfStepsEl.innerHTML = fb.steps.map((s, idx) => `
      <article class="rf-step-card">
        <div class="rf-step-top">
          <span class="rf-step-icon">${STEP_ICONS[idx % STEP_ICONS.length]}</span>
          <span class="rf-step-num">Passo ${idx + 1}</span>
        </div>
        <h4>${s.title}</h4>
        <p>${s.text}</p>
      </article>
    `).join('');
  }

  if (rfSwapsTitle) rfSwapsTitle.textContent = fb.swapsTitle;
  if (rfSwapsList){
    rfSwapsList.innerHTML = fb.swaps.map(sw => `
      <li class="rf-swap-item">
        <span class="rf-swap-from">${sw.from}</span>
        <span class="rf-swap-arrow" aria-hidden="true">→</span>
        <span class="rf-swap-to">${sw.to}</span>
      </li>
    `).join('');
  }

  if (rfQaList){
    rfQaList.innerHTML = fb.qa.map((item, idx) => `
      <div class="rf-qa-item">
        <button class="rf-qa-btn" type="button" aria-expanded="${idx === 0 ? 'true' : 'false'}">
          <span>${item.q}</span>
          <svg class="rf-qa-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
        <div class="rf-qa-panel" ${idx === 0 ? '' : 'hidden'}>
          <p>${item.a}</p>
        </div>
      </div>
    `).join('');

    rfQaList.querySelectorAll('.rf-qa-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const expanded = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!expanded));
        btn.nextElementSibling.hidden = expanded;
      });
    });
  }
}

function animateLiquidFill(percent, category){
  liquidFill.classList.remove('is-filling', ...CAT_CLASSES);
  liquidFill.style.transition = 'none';
  liquidFill.style.width      = '0%';
  const catClass = 'cat-' + (category || '').replace('.', '-').replace(' ', '-');
  if (CAT_CLASSES.includes(catClass)) liquidFill.classList.add(catClass);
  void liquidFill.offsetWidth; // força reflow para reiniciar a animação CSS
  liquidFill.style.transition = '';
  setTimeout(() => {
    liquidFill.classList.add('is-filling');
    liquidFill.style.width = `${percent}%`;
  }, 60);
}

function showResult(r, isNew = false){
  if (isNew) saveToHistory(r);
  const pillsEl = document.querySelector('.result-pills');
  if (pillsEl) pillsEl.classList.toggle('show-researcher', !!currentUser);
  lastResult = r;
  lastView   = 'result';

  valF1.textContent     = r.F1.toFixed(4);
  valSE.textContent     = r.SE_F1.toFixed(4);
  valF1novo.textContent = r.F1novo.toFixed(4);
  gradeEl.textContent   = r["escore.cat.novo"][0].toUpperCase() + r["escore.cat.novo"].slice(1);

  const cat = r["escore.cat.novo"];
  renderResultFeedback(cat);

  show(viewResult);

  // Barra de preenchimento: escala visual de 100 a 450 (range = 350)
  const SCALE_MIN = 100, SCALE_MAX = 450;
  const f       = Math.max(SCALE_MIN, Math.min(SCALE_MAX, r.F1novo));
  const percent = ((f - SCALE_MIN) / (SCALE_MAX - SCALE_MIN)) * 100;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    resultPercent.textContent = `${r.F1novo.toFixed(1)} pontos`;
  } else {
    const fromVal = Math.max(SCALE_MIN, r.F1novo - 40);
    countUp(resultPercent, fromVal, r.F1novo, 900, v => `${v.toFixed(1)} pontos`);
  }
  animateLiquidFill(percent, r["escore.cat.novo"]);
  saveAssessmentState();
}


// ─── Upload de CSV ────────────────────────────────────────────────────────────

function applyFile(file){
  if (!file) return;
  uploadLabel.textContent = file.name;
  uploadZone.classList.add('has-file');
  uploadZone.classList.remove('drag-over');
  btnResearcherSubmit.disabled = false;
}

researcherCsvFile.addEventListener('change', () => {
  const file = researcherCsvFile.files[0];
  if (file){
    applyFile(file);
  } else {
    uploadLabel.textContent = 'Arraste o CSV aqui ou clique para selecionar';
    uploadZone.classList.remove('has-file');
    btnResearcherSubmit.disabled = true;
  }
});

uploadZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadZone.classList.add('drag-over');
});

uploadZone.addEventListener('dragleave', (e) => {
  if (!uploadZone.contains(e.relatedTarget)) uploadZone.classList.remove('drag-over');
});

uploadZone.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file && file.name.toLowerCase().endsWith('.csv')){
    const dt = new DataTransfer();
    dt.items.add(file);
    researcherCsvFile.files = dt.files;
    applyFile(file);
  } else if (file) {
    researcherStatus.innerHTML = '<div class="status-msg status-error">Apenas arquivos .csv são aceitos.</div>';
  }
});


// ─── Dashboard do pesquisador ─────────────────────────────────────────────────

/** Formata número com `dec` casas decimais; retorna '—' se nulo. */
function fmtN(v, dec=1){ return v !== null && v !== undefined ? (+v).toFixed(dec) : '—'; }

function renderStats(stats){
  const partialNote = (stats.items_used != null && stats.items_used < 25)
    ? `<div class="dstat-note" style="grid-column:1/-1;width:100%;background:#eaf3f6;border:1px solid #c7e0e8;color:#1c5566;border-radius:10px;padding:10px 14px;font-size:13px;line-height:1.45;margin-bottom:2px">Base parcial: <strong>${stats.items_used} de 25 perguntas</strong> enviadas. Os escores são calculados com os itens disponíveis e tendem a ter <strong>erro padrão (SE) maior</strong>.</div>`
    : '';
  dashStats.innerHTML = partialNote + [
    {label:'Participantes', value: stats.valid ?? stats.n ?? '—', sub: `de ${stats.total ?? '—'} linhas`},
    {label:'Incompletos',   value: stats.incomplete ?? '—', sub: 'linhas com dados ausentes'},
  ].map(s => `<div class="dstat"><div class="dstat-label">${s.label}</div><div class="dstat-value">${s.value}</div><div class="dstat-sub">${s.sub}</div></div>`).join('');
}

function renderDonut(catDist){
  const el = document.getElementById('dash-donut');
  if (!el || !window.Chart) return;

  const labels = CAT_ORDER.map(c => CAT_LABELS[c]);
  const data   = CAT_ORDER.map(c => catDist[c] || 0);
  const total  = data.reduce((a,b) => a+b, 0);

  _destroyChart('donut');
  _charts['donut'] = new Chart(el, {
    type: 'doughnut',
    data: { labels, datasets: [{ data, backgroundColor: CAT_HEX, borderColor: '#fff', borderWidth: 2, hoverOffset: 8 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: {
          position: 'right',
          labels: {
            usePointStyle: true, boxWidth: 8, padding: 12,
            // Mostra a contagem de cada nível na própria legenda
            generateLabels: (chart) => {
              const ds = chart.data.datasets[0];
              return chart.data.labels.map((label, i) => ({
                text: `${label} — ${ds.data[i]}`,
                fillStyle: ds.backgroundColor[i],
                strokeStyle: ds.backgroundColor[i],
                pointStyle: 'circle',
                index: i,
              }));
            },
          },
        },
        tooltip: {
          callbacks: {
            label: (c) => {
              const pct = total ? (c.parsed / total * 100) : 0;
              return ` ${c.label}: ${c.parsed} (${pct.toFixed(1)}%)`;
            },
          },
        },
      },
    },
    plugins: [{
      id: 'donutCenter',
      afterDraw(chart){
        const arc = chart.getDatasetMeta(0).data[0];
        if (!arc) return;
        const ctx = chart.ctx;
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#19382c'; ctx.font = "700 22px Geist, sans-serif";
        ctx.fillText(String(total), arc.x, arc.y - 6);
        ctx.fillStyle = '#68756f'; ctx.font = "400 11px Geist, sans-serif";
        ctx.fillText('total', arc.x, arc.y + 12);
        ctx.restore();
      },
    }],
  });
}

function renderHistogram(histData){
  const el = document.getElementById('dash-hist');
  if (!el || !window.Chart) return;

  const labels = histData.map(b => `${b.lo}–${b.hi}`);
  const data   = histData.map(b => b.count);
  const colors = histData.map(b => CAT_COLOR[catForScore((b.lo + b.hi) / 2)]);

  _destroyChart('hist');
  _charts['hist'] = new Chart(el, {
    type: 'bar',
    data: { labels, datasets: [{ data, backgroundColor: colors, borderRadius: 4, maxBarThickness: 54 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => `Faixa ${items[0].label}`,
            label: (c) => {
              const b = histData[c.dataIndex];
              return ` ${c.parsed.y} participante(s) — ${CAT_LABELS[catForScore((b.lo + b.hi) / 2)]}`;
            },
          },
        },
        zoom: {
          zoom: { wheel: { enabled: true }, pinch: { enabled: true }, mode: 'x' },
          pan:  { enabled: true, mode: 'x' },
        },
      },
      scales: {
        y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: 'rgba(104,117,111,.12)' }, title: { display: true, text: 'Participantes' } },
        x: { grid: { display: false }, title: { display: true, text: 'Pontuação (F1novo)' } },
      },
    },
  });
}

function renderErrors(errors){
  if (!errors || errors.length === 0){ dashErrorsPanel.classList.add('hidden'); return; }
  dashErrorsPanel.classList.remove('hidden');
  dashErrorsCount.textContent = errors.length;
  dashErrorsTbody.innerHTML = errors.map(e =>
    `<tr><td>${e.row}</td><td>${e.id ?? '—'}</td><td>${e.type}</td><td>${e.detail}</td></tr>`
  ).join('');
}

/** Preenche todos os painéis do dashboard com os dados retornados pela API. */
function renderDashboard(data, filename){
  renderStats(data.stats);
  renderDonut(data.category_dist);
  renderHistogram(data.histogram);
  renderErrors(data.errors);
  _lastCsvB64 = data.csv_b64 || null;
  dashFilename.textContent = filename || '';
  uploadPanel.classList.add('hidden');
  analysisDashboard.classList.remove('hidden');
}

btnNewAnalysis.addEventListener('click', () => {
  analysisDashboard.classList.add('hidden');
  uploadPanel.classList.remove('hidden');
  researcherStatus.innerHTML = '';
  researcherCsvFile.value    = '';
  uploadLabel.textContent    = 'Arraste o CSV aqui ou clique para selecionar';
  uploadZone.classList.remove('has-file');
  btnResearcherSubmit.disabled = true;
});

btnDownloadResults.addEventListener('click', () => {
  if (!_lastCsvB64) return;
  const bytes = atob(_lastCsvB64);
  const arr   = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
  const blob = new Blob([arr], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = 'resultados-esquada.csv'; a.click();
  URL.revokeObjectURL(url);
});

researcherCsvForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const file = researcherCsvFile.files[0];
  if (!file) return;

  btnResearcherSubmit.disabled    = true;
  btnResearcherSubmit.textContent = 'Analisando…';
  researcherStatus.innerHTML      = '<div class="status-msg status-loading">Processando o arquivo…</div>';

  const fd = new FormData();
  fd.append('file', file);

  try {
    const res = await fetch('/api/analyze_csv', { method: 'POST', body: fd, credentials: 'include' });
    if (res.status === 401){
      researcherStatus.innerHTML = '<div class="status-msg status-error">Sessão expirada. Faça login novamente.</div>';
      currentUser = null; updateUserBar(); openAuthModal('login');
      return;
    }
    if (!res.ok){
      const err = await res.json().catch(() => ({}));
      researcherStatus.innerHTML = `<div class="status-msg status-error">Erro: ${err.error || res.statusText}</div>`;
      return;
    }
    const data = await res.json();
    researcherStatus.innerHTML = '';
    renderDashboard(data, file.name);
  } catch (_err) {
    researcherStatus.innerHTML = '<div class="status-msg status-error">Erro de conexão. Verifique se o servidor está rodando.</div>';
  } finally {
    btnResearcherSubmit.disabled    = false;
    btnResearcherSubmit.textContent = 'Analisar dados';
  }
});


// ─── Inicialização ────────────────────────────────────────────────────────────

/** Restaura o estado salvo ao carregar a página. */
async function restoreAssessment(){
  await checkAuth();
  updateStartLabels();
  const saved = loadSavedAssessment();
  updateHomeScoreCard(saved);
  if (!saved) return;

  await ensureSchema();
  answers    = normalizeAnswers(saved.answers, schema.items.length);
  current    = clamp(Number.isInteger(saved.current) ? saved.current : getDefaultQuestionIndex(answers), 0, schema.items.length - 1);
  lastResult = saved.result || null;
  lastView   = saved.lastView || 'home';

  if (lastView === 'result' && lastResult){ showResult(lastResult); return; }
  if (lastView === 'quiz' && answers.some(value => value != null)){ renderQuestion(); show(viewQuiz); return; }

  show(viewHome);
  updateStartLabels();
  updateHomeScoreCard(saved);
}

restoreAssessment();


// ─── Estado ativo do nav (IntersectionObserver) ───────────────────────────────

// Destaca o botão de nav correspondente à seção visível na home
const _navBtns = {};
document.querySelectorAll('[data-nav-section]').forEach(btn => {
  _navBtns[btn.dataset.navSection] = btn;
});

const _navObserver = new IntersectionObserver((entries) => {
  if (!viewHome.classList.contains('hidden')) {
    entries.forEach(e => {
      if (e.isIntersecting) {
        Object.values(_navBtns).forEach(b => b.classList.remove('nav-active'));
        const btn = _navBtns[e.target.id];
        if (btn) btn.classList.add('nav-active');
      }
    });
  }
}, { threshold: 0.35, rootMargin: '-80px 0px 0px 0px' });

['home-hero', 'home-actions', 'home-how'].forEach(id => {
  const el = document.getElementById(id);
  if (el) _navObserver.observe(el);
});


// ─── Toggle de visibilidade de senha ─────────────────────────────────────────

document.querySelectorAll('.pw-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    const input   = document.getElementById(btn.dataset.target);
    if (!input) return;
    const isHidden = input.type === 'password';
    input.type = isHidden ? 'text' : 'password';
    btn.setAttribute('aria-label', isHidden ? 'Ocultar senha' : 'Mostrar senha');
    btn.querySelector('.eye-show').style.display = isHidden ? 'none' : '';
    btn.querySelector('.eye-hide').style.display = isHidden ? '' : 'none';
  });
});


// ─── Requisitos de senha em tempo real ────────────────────────────────────────

(function setupPwReqs() {
  const pwInput = document.getElementById('register-password');
  const pw2Input = document.getElementById('register-password2');
  const reqLen = document.getElementById('req-len');
  const reqNum = document.getElementById('req-num');
  const reqSym = document.getElementById('req-sym');
  if (!pwInput || !reqLen) return;

  function check(pw) {
    const okLen = pw.length >= 8;
    const okNum = /\d/.test(pw);
    const okSym = /[^a-zA-Z0-9]/.test(pw);
    reqLen.className = 'req-item ' + (pw.length === 0 ? '' : okLen ? 'ok' : 'fail');
    reqNum.className = 'req-item ' + (pw.length === 0 ? '' : okNum ? 'ok' : 'fail');
    reqSym.className = 'req-item ' + (pw.length === 0 ? '' : okSym ? 'ok' : 'fail');
  }

  pwInput.addEventListener('input', () => check(pwInput.value));

  // Confirm password — marca vermelho se diferente (apenas quando tem conteúdo)
  if (pw2Input) {
    pw2Input.addEventListener('input', () => {
      if (!pw2Input.value) { pw2Input.removeAttribute('data-match'); return; }
      pw2Input.dataset.match = pw2Input.value === pwInput.value ? 'ok' : 'fail';
    });
  }
})();


// ─── Autocomplete de instituição ──────────────────────────────────────────────

const UNIVERSITIES = [
  // Federais — sigla, nome completo
  ['UFPI',   'Universidade Federal do Piauí'],
  ['UFPB',   'Universidade Federal da Paraíba'],
  ['UFPE',   'Universidade Federal de Pernambuco'],
  ['UFPA',   'Universidade Federal do Pará'],
  ['UFPR',   'Universidade Federal do Paraná'],
  ['UFPEL',  'Universidade Federal de Pelotas'],
  ['UFP',    'Universidade Federal do Piauí'],
  ['UFRJ',   'Universidade Federal do Rio de Janeiro'],
  ['UFMG',   'Universidade Federal de Minas Gerais'],
  ['UFRGS',  'Universidade Federal do Rio Grande do Sul'],
  ['UFSC',   'Universidade Federal de Santa Catarina'],
  ['UFSM',   'Universidade Federal de Santa Maria'],
  ['UFBA',   'Universidade Federal da Bahia'],
  ['UFCE',   'Universidade Federal do Ceará'],
  ['UFC',    'Universidade Federal do Ceará'],
  ['UFRN',   'Universidade Federal do Rio Grande do Norte'],
  ['UFAL',   'Universidade Federal de Alagoas'],
  ['UFSE',   'Universidade Federal de Sergipe'],
  ['UFS',    'Universidade Federal de Sergipe'],
  ['UFMA',   'Universidade Federal do Maranhão'],
  ['UFAM',   'Universidade Federal do Amazonas'],
  ['UFAC',   'Universidade Federal do Acre'],
  ['UFRR',   'Universidade Federal de Roraima'],
  ['UFAP',   'Universidade Federal do Amapá'],
  ['UFMT',   'Universidade Federal de Mato Grosso'],
  ['UFMS',   'Universidade Federal de Mato Grosso do Sul'],
  ['UFG',    'Universidade Federal de Goiás'],
  ['UFTO',   'Universidade Federal do Tocantins'],
  ['UFT',    'Universidade Federal do Tocantins'],
  ['UFRO',   'Universidade Federal de Rondônia'],
  ['UNIR',   'Universidade Federal de Rondônia'],
  ['UFES',   'Universidade Federal do Espírito Santo'],
  ['UFJF',   'Universidade Federal de Juiz de Fora'],
  ['UFLA',   'Universidade Federal de Lavras'],
  ['UFOP',   'Universidade Federal de Ouro Preto'],
  ['UFSJ',   'Universidade Federal de São João del-Rei'],
  ['UFTM',   'Universidade Federal do Triângulo Mineiro'],
  ['UFU',    'Universidade Federal de Uberlândia'],
  ['UFV',    'Universidade Federal de Viçosa'],
  ['UFVJM',  'Universidade Federal dos Vales do Jequitinhonha e Mucuri'],
  ['UFERSA', 'Universidade Federal Rural do Semi-Árido'],
  ['UFRRJ',  'Universidade Federal Rural do Rio de Janeiro'],
  ['UFRPE',  'Universidade Federal Rural de Pernambuco'],
  ['UFRA',   'Universidade Federal Rural da Amazônia'],
  ['UNIFAP', 'Universidade Federal do Amapá'],
  ['UNIFAL', 'Universidade Federal de Alfenas'],
  ['UNIFEI', 'Universidade Federal de Itajubá'],
  ['UNIFESP','Universidade Federal de São Paulo'],
  ['UNIRIO', 'Universidade Federal do Estado do Rio de Janeiro'],
  ['UFOB',   'Universidade Federal do Oeste da Bahia'],
  ['UFOPA',  'Universidade Federal do Oeste do Pará'],
  ['UFSB',   'Universidade Federal do Sul da Bahia'],
  ['UFCA',   'Universidade Federal do Cariri'],
  ['UFCAT',  'Universidade Federal de Catalão'],
  ['UFGD',   'Universidade Federal da Grande Dourados'],
  ['UFCG',   'Universidade Federal de Campina Grande'],
  ['UFERSA', 'Universidade Federal Rural do Semi-Árido'],
  ['UNIVASF','Universidade Federal do Vale do São Francisco'],
  ['UFCSPA', 'Universidade Federal de Ciências da Saúde de Porto Alegre'],
  ['FURG',   'Universidade Federal do Rio Grande'],
  ['UNIPAMPA','Universidade Federal do Pampa'],
  ['UFFS',   'Universidade Federal da Fronteira Sul'],
  ['UTFPR',  'Universidade Tecnológica Federal do Paraná'],
  // IFs — Instituto Federal
  ['IFPI',   'Instituto Federal do Piauí'],
  ['IFMA',   'Instituto Federal do Maranhão'],
  ['IFCE',   'Instituto Federal do Ceará'],
  ['IFRN',   'Instituto Federal do Rio Grande do Norte'],
  ['IFPB',   'Instituto Federal da Paraíba'],
  ['IFPE',   'Instituto Federal de Pernambuco'],
  ['IFAL',   'Instituto Federal de Alagoas'],
  ['IFSE',   'Instituto Federal de Sergipe'],
  ['IFBA',   'Instituto Federal da Bahia'],
  ['IFES',   'Instituto Federal do Espírito Santo'],
  ['IFRJ',   'Instituto Federal do Rio de Janeiro'],
  ['IFF',    'Instituto Federal Fluminense'],
  ['IFMG',   'Instituto Federal de Minas Gerais'],
  ['IFNMG',  'Instituto Federal do Norte de Minas Gerais'],
  ['IFTM',   'Instituto Federal do Triângulo Mineiro'],
  ['IFSUDESTEMG','Instituto Federal do Sudeste de Minas Gerais'],
  ['IFSUL',  'Instituto Federal Sul-rio-grandense'],
  ['IFRS',   'Instituto Federal do Rio Grande do Sul'],
  ['IFSul',  'Instituto Federal Sul-rio-grandense'],
  ['IFSC',   'Instituto Federal de Santa Catarina'],
  ['IFC',    'Instituto Federal Catarinense'],
  ['IFPR',   'Instituto Federal do Paraná'],
  ['IFSP',   'Instituto Federal de São Paulo'],
  ['IFMS',   'Instituto Federal de Mato Grosso do Sul'],
  ['IFMT',   'Instituto Federal de Mato Grosso'],
  ['IFGO',   'Instituto Federal de Goiás'],
  ['IFTO',   'Instituto Federal do Tocantins'],
  ['IFRO',   'Instituto Federal de Rondônia'],
  ['IFAM',   'Instituto Federal do Amazonas'],
  ['IFAC',   'Instituto Federal do Acre'],
  ['IFRR',   'Instituto Federal de Roraima'],
  ['IFAP',   'Instituto Federal do Amapá'],
  ['IFPA',   'Instituto Federal do Pará'],
  // Estaduais & outras
  ['USP',    'Universidade de São Paulo'],
  ['UNICAMP','Universidade Estadual de Campinas'],
  ['UNESP',  'Universidade Estadual Paulista'],
  ['UFRB',   'Universidade Federal do Recôncavo da Bahia'],
  ['UECE',   'Universidade Estadual do Ceará'],
  ['UERN',   'Universidade do Estado do Rio Grande do Norte'],
  ['UESPI',  'Universidade Estadual do Piauí'],
  ['UEMA',   'Universidade Estadual do Maranhão'],
  ['UEPA',   'Universidade do Estado do Pará'],
  ['UEA',    'Universidade do Estado do Amazonas'],
  ['UERJ',   'Universidade do Estado do Rio de Janeiro'],
  ['UDESC',  'Universidade do Estado de Santa Catarina'],
  ['UESC',   'Universidade Estadual de Santa Cruz'],
  ['UEFS',   'Universidade Estadual de Feira de Santana'],
  ['UESB',   'Universidade Estadual do Sudoeste da Bahia'],
  ['UNEB',   'Universidade do Estado da Bahia'],
  ['UPE',    'Universidade de Pernambuco'],
  ['UEPB',   'Universidade Estadual da Paraíba'],
  ['URCA',   'Universidade Regional do Cariri'],
  ['UVA',    'Universidade Estadual Vale do Acaraú'],
  ['UFNT',   'Universidade Federal do Norte do Tocantins'],
  ['UnB',    'Universidade de Brasília'],
  ['UNB',    'Universidade de Brasília'],
  ['UFABC',  'Universidade Federal do ABC'],
  // Privadas relevantes
  ['PUC',    'Pontifícia Universidade Católica'],
  ['PUCSP',  'PUC-SP — Pontifícia Universidade Católica de São Paulo'],
  ['PUCRS',  'PUC-RS — Pontifícia Universidade Católica do Rio Grande do Sul'],
  ['PUCMG',  'PUC-MG — Pontifícia Universidade Católica de Minas Gerais'],
  ['PUCRJ',  'PUC-Rio — Pontifícia Universidade Católica do Rio de Janeiro'],
  ['FGV',    'Fundação Getulio Vargas'],
  ['INSPER', 'Insper — Instituto de Ensino e Pesquisa'],
  ['IBMEC',  'Ibmec'],
  ['MACKENZIE','Universidade Presbiteriana Mackenzie'],
  ['UNINOVE','Universidade Nove de Julho'],
  ['UNIP',   'Universidade Paulista'],
  ['ANHANGUERA','Universidade Anhanguera'],
  ['ESTÁCIO','Estácio de Sá'],
  ['UNICEUB','Centro Universitário de Brasília'],
];

// Normaliza texto: remove acentos e deixa em minúsculas para comparação
function _normalizeInst(str) {
  return str.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function searchUniversities(query) {
  if (!query || query.length < 2) return [];
  const q = _normalizeInst(query);
  const seen = new Set();
  const starts = [], contains = [];

  UNIVERSITIES.forEach(([abbr, name]) => {
    const abbrN = _normalizeInst(abbr);
    const nameN = _normalizeInst(name);
    const key = abbr + '|' + name;
    if (seen.has(key)) return;

    if (abbrN.startsWith(q) || nameN.startsWith(q)) {
      seen.add(key); starts.push({ abbr, name });
    } else if (abbrN.includes(q) || nameN.includes(q)) {
      seen.add(key); contains.push({ abbr, name });
    }
  });

  return [...starts, ...contains].slice(0, 8);
}

(function setupInstAutocomplete() {
  const input = document.getElementById('register-institution');
  const list  = document.getElementById('inst-suggestions');
  if (!input || !list) return;

  let activeIdx = -1;
  let items = [];

  function renderList(results) {
    list.innerHTML = '';
    items = results;
    activeIdx = -1;

    if (!results.length) { list.classList.add('hidden'); return; }

    results.forEach(({ abbr, name }, i) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.dataset.idx = i;
      li.innerHTML = `<span class="sugg-abbr">${abbr}</span><span class="sugg-name">${name}</span>`;
      li.addEventListener('mousedown', (e) => {
        e.preventDefault(); // evita blur antes do click
        selectItem(i);
      });
      list.appendChild(li);
    });
    list.classList.remove('hidden');
  }

  function selectItem(idx) {
    if (idx < 0 || idx >= items.length) return;
    input.value = items[idx].name;
    list.classList.add('hidden');
    activeIdx = -1;
  }

  function setActive(idx) {
    const lis = list.querySelectorAll('li');
    lis.forEach(li => { li.classList.remove('active'); li.setAttribute('aria-selected', 'false'); });
    activeIdx = idx;
    if (idx >= 0 && idx < lis.length) {
      lis[idx].classList.add('active');
      lis[idx].setAttribute('aria-selected', 'true');
      lis[idx].scrollIntoView({ block: 'nearest' });
    }
  }

  input.addEventListener('input', () => {
    renderList(searchUniversities(input.value));
  });

  input.addEventListener('keydown', (e) => {
    if (list.classList.contains('hidden')) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(Math.min(activeIdx + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(Math.max(activeIdx - 1, -1));
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      selectItem(activeIdx);
    } else if (e.key === 'Escape') {
      list.classList.add('hidden');
    }
  });

  input.addEventListener('blur', () => {
    // pequeno delay para o mousedown do item processar antes do blur
    setTimeout(() => list.classList.add('hidden'), 120);
  });

  input.addEventListener('focus', () => {
    if (input.value.length >= 2) renderList(searchUniversities(input.value));
  });
})();
