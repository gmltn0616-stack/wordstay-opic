const normal = value => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
const time = value => new Date(value).toLocaleString('ko-KR');
const MAX_WORDS = 2000;
const PAGE_SIZE = 20;
const FILE_LIMIT = 25 * 1024 * 1024;

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, action, primary = false) {
  const node = el('button', text, primary ? 'btn primary' : 'btn');
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function quizQuestions(entries, reviewIds) {
  const pool = [...new Map(entries.map(entry => [normal(entry.meaning), entry.meaning])).values()];
  if (pool.length < 2) return [];
  const review = reviewIds ? new Set(reviewIds) : null;
  const eligible = review ? entries.filter(entry => review.has(entry.id)) : entries;
  return shuffle(eligible).slice(0, 20).map(entry => ({
    entryId: entry.id, word: entry.word, meaning: entry.meaning,
    options: shuffle([entry.meaning, ...shuffle(pool.filter(meaning => normal(meaning) !== normal(entry.meaning))).slice(0, 3)])
  }));
}

function displayResults(results) {
  const list = el('ol', null, 'deck-result-list');
  for (const result of results) {
    const correct = result.selected === result.meaning;
    const row = el('li', null, 'deck-result-row');
    const heading = el('div', null, 'deck-result-heading');
    heading.append(el('strong', result.word), el('span', correct ? '정답' : '오답', correct ? 'deck-correct' : 'deck-incorrect'));
    row.append(heading, el('p', '뜻 · ' + result.meaning));
    if (!correct) row.append(el('p', '내가 고른 보기 · ' + (result.selected ?? '미응답'), 'muted'));
    if (result.options?.length) {
      const choices = el('details', null, 'deck-result-options');
      choices.append(el('summary', '보기 다시 보기'));
      const options = el('ol');
      options.type = 'A';
      for (const meaning of result.options) options.append(el('li', meaning));
      choices.append(options);
      row.append(choices);
    }
    list.append(row);
  }
  return list;
}

export function createCustomDecks(root, { client, userId }) {
  let owner = null;
  let decks = [];
  let active = null;
  let view = 'list';
  let draft = null;
  let quiz = null;
  let result = null;
  let history = [];
  let wrongIds = [];
  let selectedHistory = null;
  let hasMore = false;
  let busy = false;
  let notice = '';
  let loaded = false;
  let version = 0;
  let editorPage = 0;

  function reset() {
    version++;
    owner = null;
    decks = [];
    active = draft = quiz = result = selectedHistory = null;
    history = [];
    wrongIds = [];
    busy = loaded = hasMore = false;
    notice = '';
    view = 'list';
    root.replaceChildren();
  }

  function status(text, error = false) {
    notice = text;
    const region = root.querySelector('[data-deck-status]');
    if (region) {
      region.textContent = text;
      region.classList.toggle('deck-error', error);
      if (view === 'editor' || error) region.scrollIntoView({block:'center'});
    }
  }

  function activate(next) {
    view = next;
    notice = '';
    render();
    if (!root.hidden) root.scrollIntoView({block:'start'});
  }

  function pendingPrefix() {
    return 'wordstay-deck-pending:' + owner + ':';
  }

  function loadPending() {
    try {
      const key = Object.keys(localStorage).find(name => name.startsWith(pendingPrefix()));
      return key ? JSON.parse(localStorage.getItem(key)) : null;
    } catch { return null; }
  }

  function setPending(attempt, saved = false) {
    try {
      const key = pendingPrefix() + attempt.id;
      if (saved) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(attempt));
    } catch { /* The visible retry button remains available. */ }
  }

  async function loadDecks() {
    const request = ++version;
    busy = true;
    activate('list');
    const { data, error } = await client.from('wordstay_decks')
      .select('id,title,entries,created_at').order('created_at', { ascending: false });
    if (request !== version) return;
    busy = false;
    if (error) {
      render();
      status('단어장을 불러오지 못했습니다. 다시 시도해 주세요.', true);
      return;
    }
    decks = data;
    loaded = true;
    const pending = loadPending();
    const pendingDeck = pending && decks.find(deck => deck.id === pending.deck_id);
    if (pendingDeck) {
      active = pendingDeck;
      result = { attempt: pending, saved: false };
      activate('results');
      await saveAttempt();
      return;
    }
    render();
  }

  async function readPdf(file) {
    if (!file || busy) return;
    if (file.size > FILE_LIMIT) {
      status('25MB 이하의 텍스트 PDF를 선택해 주세요.', true);
      return;
    }
    const request = ++version;
    busy = true;
    render();
    status('PDF에서 텍스트를 읽고 있습니다.');
    try {
      const { readVocabularyPdf } = await import('./pdf-vocabulary.mjs');
      const parsed = await readVocabularyPdf(file, (page, count) => {
        if (request === version) status('텍스트 읽는 중 · ' + page + ' / ' + count + '페이지');
      });
      if (request !== version) return;
      if (!parsed.text.trim()) {
        status('선택할 수 있는 텍스트를 찾지 못했습니다. 스캔 이미지 PDF 대신 텍스트가 포함된 파일을 선택해 주세요.', true);
        return;
      }
      draft = {
        id: crypto.randomUUID(),
        title: file.name.replace(/\.pdf$/i, '').slice(0, 120),
        entries: parsed.entries.length ? parsed.entries : [{ word: '', meaning: '' }],
        source: parsed.text
      };
      editorPage = 0;
      busy = false;
      activate('editor');
    } catch (error) {
      if (request !== version) return;
      status(error.name === 'PasswordException'
        ? '암호가 설정된 PDF입니다. 암호를 해제한 사본을 선택해 주세요.'
        : 'PDF를 읽지 못했습니다. 파일이 정상적으로 열리는지 확인해 주세요.', true);
    } finally {
      if (request === version) {
        busy = false;
        root.querySelectorAll('[data-deck-file]').forEach(input => { input.disabled = false; });
      }
    }
  }

  async function saveDeck(skipInvalid = false) {
    if (busy) return;
    const title = draft.title.trim();
    if (!title) { status('단어장 이름을 입력해 주세요.', true); return; }
    let rows = draft.entries.filter(entry => entry.word.trim() || entry.meaning.trim());
    const incomplete = rows.filter(entry => !entry.word.trim() || !entry.meaning.trim() || entry.word.trim().length > 180 || entry.meaning.trim().length > 500);
    if (skipInvalid) rows = rows.filter(row => !incomplete.includes(row));
    if (!skipInvalid && incomplete.length) {
      const invalid = incomplete[0];
      editorPage = Math.floor(draft.entries.indexOf(invalid) / PAGE_SIZE);
      render();
      const index = draft.entries.indexOf(invalid);
      const field = !invalid.word.trim() || invalid.word.trim().length > 180 ? 0 : 1;
      const input = root.querySelectorAll('.deck-editor-row')[index % PAGE_SIZE].querySelectorAll('input')[field];
      input.setAttribute('aria-invalid','true');
      input.style.borderColor = '#a32037';
      input.focus();
      const message = el('div', (index+1)+'번 행 등 '+incomplete.length+'개 행을 확인해 주세요. 단어(최대 180자)와 뜻(최대 500자)이 모두 필요합니다.', 'deck-error');
      message.setAttribute('role','alert');
      if (rows.length > incomplete.length) message.append(button('미완성 '+incomplete.length+'개 행 제외하고 저장', () => submitDeck(true)));
      input.parentElement.before(message);
      message.scrollIntoView({block:'center'});
      root.querySelector('form').addEventListener('input',()=>{message.remove();input.style.borderColor='';input.removeAttribute('aria-invalid')},{once:true});
      return;
    }
    const entries = [...new Map(rows.map(entry => [
      normal(entry.word) + '\n' + normal(entry.meaning),
      { id: entry.id || (entry.id = crypto.randomUUID()), word: entry.word.trim(), meaning: entry.meaning.trim() }
    ])).values()];
    if (!entries.length || entries.length > MAX_WORDS) {
      status('저장할 단어를 1개에서 ' + MAX_WORDS + '개까지 입력해 주세요.', true);
      return;
    }
    const request = ++version;
    busy = true;
    render();
    status('단어장을 저장하고 있습니다.');
    const { error } = await client.from('wordstay_decks')
      .upsert({ id: draft.id, title, entries }, { onConflict: 'id', ignoreDuplicates: true });
    if (request !== version) return;
    if (error) {
      busy = false;
      render();
      status('저장하지 못했습니다. 입력한 내용을 확인한 뒤 다시 저장해 주세요.', true);
      return;
    }
    const { data: savedDeck, error: readError } = await client.from('wordstay_decks')
      .select('id,title,entries,created_at').eq('id', draft.id).single();
    if (request !== version) return;
    busy = false;
    if (readError) {
      render();
      status('저장한 단어장을 확인하지 못했습니다. 다시 저장을 누르면 확인할 수 있습니다.', true);
      return;
    }
    decks = [savedDeck, ...decks.filter(deck => deck.id !== savedDeck.id)];
    draft = null;
    loaded = true;
    playDeck(savedDeck);
    status(savedDeck.title + ' · 단어 ' + savedDeck.entries.length + '개를 저장했습니다.');

  }

  async function submitDeck(skip = false) {
    const account = owner;
    try { await saveDeck(skip); }
    catch {
      if (account !== owner || !draft) return;
      busy = false;
      render();
      status('저장을 확인하지 못했습니다. 연결을 확인하고 다시 저장해 주세요.', true);
    }
  }

  function playDeck(deck) {
    active = deck;
    if (new Set(deck.entries.map(item => normal(item.meaning))).size > 1) startQuiz();
    else activate('cards');
  }

  function switcher() {
    const bar = el('div',null,'deck-actions');
    bar.append(button('단어장 변경',()=>loadDecks()),button('기본 OPIc 단어장',()=>document.getElementById('tabQuiz').click()));
    root.append(bar);
  }

  function listen(word) {
    if (!window.speechSynthesis) return status('이 브라우저에서는 발음을 지원하지 않습니다.',true);
    speechSynthesis.cancel();
    const voice = new SpeechSynthesisUtterance(word);
    voice.lang = 'en-US';
    speechSynthesis.speak(voice);
  }

  function renderCards() {
    switcher();
    const card = shuffle(active.entries)[0];
    root.append(el('h2',active.title),el('p',card.word,'deck-quiz-word'),el('p',card.meaning),
      button('발음 듣기',()=>listen(card.word)),button('다음 랜덤 단어',render));
  }

  async function selectDeck(deck) {
    const request = ++version;
    active = deck;
    history = [];
    wrongIds = [];
    hasMore = false;
    selectedHistory = null;
    busy = true;
    activate('deck');
    const [attempts, wrong] = await Promise.all([historyPage(0), readWrong(deck.id)]);
    if (request !== version) return;
    busy = false;
    if (!attempts.error) {
      history = attempts.data;
      hasMore = history.length === PAGE_SIZE;
    }
    if (!wrong.error) wrongIds = wrong.data || [];
    render();
    if (attempts.error || wrong.error) status('기록을 불러오지 못했습니다. 단어장을 다시 열어 주세요.', true);
  }

  function historyPage(offset) {
    return client.from('wordstay_deck_attempts').select('id,created_at,review,score,results')
      .eq('deck_id', active.id).order('created_at', { ascending: false })
      .order('id', { ascending: false }).range(offset, offset + PAGE_SIZE - 1);
  }

  function readWrong(deckId) {
    return client.rpc('wordstay_deck_wrong_entries', { p_deck_id: deckId });
  }

  async function loadMore() {
    if (busy) return;
    const request = ++version;
    busy = true;
    const response = await historyPage(history.length);
    if (request !== version) return;
    busy = false;
    if (response.error) { status('이전 시험을 불러오지 못했습니다.', true); return; }
    history.push(...response.data.filter(row => !history.some(entry => entry.id === row.id)));
    hasMore = response.data.length === PAGE_SIZE;
    render();
  }

  function startQuiz(review = false) {
    const questions = quizQuestions(active.entries, review ? wrongIds : null);
    if (!questions.length) {
      status(review ? '복습할 오답이 없거나 서로 다른 뜻이 두 개 이상 필요합니다.' : '시험을 만들려면 서로 다른 뜻이 두 개 이상 필요합니다.', true);
      return;
    }
    quiz = { questions, answers: {}, pos: 0, review };
    activate('quiz');
  }

  function finishQuiz() {
    const rows = quiz.questions.map(question => ({ ...question, selected: quiz.answers[question.entryId] ?? null }));
    const attempt = {
      id: crypto.randomUUID(), deck_id: active.id, review: quiz.review,
      score: rows.filter(row => row.selected === row.meaning).length, results: rows
    };
    quiz = null;
    result = { attempt, saved: false };
    setPending(attempt);
    activate('results');
    void saveAttempt();
  }

  async function saveAttempt() {
    if (busy || !result || result.saved) return;
    const request = ++version;
    busy = true;
    render();
    status('시험 결과를 저장하고 있습니다.');
    const { error } = await client.from('wordstay_deck_attempts')
      .upsert(result.attempt, { onConflict: 'id', ignoreDuplicates: true });
    if (request !== version) return;
    busy = false;
    if (error) {
      render();
      status('시험 결과를 저장하지 못했습니다. 연결을 확인 후 다시 시도해 주세요.', true);
      return;
    }
    result.saved = true;
    setPending(result.attempt, true);
    render();
    status('학습 기록을 저장했습니다.');
  }

  function renderList() {
    root.append(el('h2', '내 단어장'));
    const upload = el('div', null, 'deck-upload');
    const label = el('label', '단어장 PDF 선택');
    label.htmlFor = 'wordstayDeckPdf';
    const file = el('input');
    file.id = 'wordstayDeckPdf';
    file.type = 'file';
    file.accept = '.pdf,application/pdf';
    file.dataset.deckFile = '';
    file.disabled = busy;
    file.addEventListener('change', () => { if (file.files[0]) void readPdf(file.files[0]); });
    upload.append(label, el('p', '텍스트를 선택할 수 있는 PDF · 25MB 이하', 'muted'), file);
    root.append(upload);
    if (!loaded && busy) { root.append(el('p', '단어장 불러오는 중…', 'muted')); return; }
    if (!loaded) { root.append(button('다시 불러오기', loadDecks)); return; }
    if (!decks.length) { root.append(el('p', '아직 만든 단어장이 없어요.', 'muted')); return; }
    const list = el('ul', null, 'deck-list');
    for (const deck of decks) {
      const item = el('li');
      const text = el('div');
      text.append(el('strong', deck.title), el('p', deck.entries.length + '개 단어', 'muted'));
      text.append(el('small',time(deck.created_at),'muted'));
      const actions = el('div', null, 'deck-actions');
      actions.append(button('열기', () => selectDeck(deck)),button('랜덤 테스트',()=>playDeck(deck),true));
      item.append(text,actions);
      list.append(item);
    }
    root.append(list);
  }

  function renderEditor() {
    root.append(el('h2', '단어장 미리보기'));
    const form = el('form', null, 'deck-editor');
    form.addEventListener('submit', event => { event.preventDefault(); void submitDeck(); });
    const titleLabel = el('label', '단어장 이름');
    const title = el('input');
    title.id = 'deckTitle';
    titleLabel.htmlFor = title.id;
    title.value = draft.title;
    title.maxLength = 120;
    title.disabled = busy;
    title.addEventListener('input', () => { draft.title = title.value; });
    form.append(titleLabel, title, el('p', '추출한 단어 ' + draft.entries.length + '개', 'muted'));
    const start = editorPage * PAGE_SIZE;
    draft.entries.slice(start, start + PAGE_SIZE).forEach((entry, index) => {
      const row = el('div', null, 'deck-editor-row');
      const word = el('input');
      const meaning = el('input');
      for (const [input, name, hint] of [[word, 'word', '단어'], [meaning, 'meaning', '한글 뜻']]) {
        input.value = entry[name];
        input.disabled = busy;
        input.placeholder = hint;
        input.setAttribute('aria-label', (start + index + 1) + '번 ' + hint);
        input.addEventListener('input', () => { entry[name] = input.value; });
      }
      const remove = button('삭제', () => {
        draft.entries.splice(start + index, 1);
        editorPage = Math.max(0, Math.min(editorPage, Math.ceil(draft.entries.length / PAGE_SIZE) - 1));
        render();
      });
      remove.disabled = busy;
      row.append(word, meaning, remove);
      form.append(row);
    });
    const actions = el('div', null, 'deck-actions');
    const previous = button('이전', () => { editorPage--; render(); });
    previous.disabled = busy || !editorPage;
    const next = button('다음', () => { editorPage++; render(); });
    next.disabled = busy || start + PAGE_SIZE >= draft.entries.length;
    const add = button('행 추가', () => {
      draft.entries.push({ word: '', meaning: '' });
      editorPage = Math.floor((draft.entries.length - 1) / PAGE_SIZE);
      render();
      root.querySelectorAll('.deck-editor-row input').item((draft.entries.length - 1 - editorPage * PAGE_SIZE) * 2)?.focus();
    });
    add.disabled = busy;
    const save = el('button', busy ? '저장 중…' : '단어장 저장', 'btn primary');
    save.type = 'submit';
    save.disabled = busy;
    const cancel = button('취소', () => { draft = null; activate('list'); });
    cancel.disabled = busy;
    actions.append(previous, next, add, save, cancel);
    form.append(actions);
    root.append(form);
    const source = el('details', null, 'deck-extraction');
    source.append(el('summary', 'PDF에서 읽은 텍스트'), el('pre', draft.source));
    root.append(source);
  }

  function renderDeck() {
    root.append(button('내 단어장', () => loadDecks()), el('h2', active.title));
    root.append(el('p', active.entries.length + '개 단어', 'muted'));
    const actions = el('div', null, 'deck-actions');
    const begin = button('시험 시작', () => startQuiz(), true);
    begin.disabled = busy || new Set(active.entries.map(entry => normal(entry.meaning))).size < 2;
    const review = button('오답 복습 시험', () => startQuiz(true));
    review.disabled = busy || !wrongIds.length || begin.disabled;
    actions.append(begin, review);
    root.append(actions);
    if (!busy && begin.disabled) root.append(el('p', '시험을 만들려면 서로 다른 뜻이 두 개 이상 필요합니다.', 'muted'));
    const wrongSection = el('section', null, 'deck-section');
    wrongSection.append(el('h3', busy ? '오답 노트' : '오답 노트 · ' + wrongIds.length + '개'));
    if (busy) wrongSection.append(el('p', '오답 불러오는 중…', 'muted'));
    else if (!wrongIds.length) wrongSection.append(el('p', '아직 복습할 오답이 없어요.', 'muted'));
    else {
      const words = new Set(wrongIds);
      const list = el('ul', null, 'deck-wrong-list');
      for (const entry of active.entries.filter(item => words.has(item.id))) {
        const item = el('li');
        item.append(el('strong', entry.word), el('span', entry.meaning));
        list.append(item);
      }
      wrongSection.append(list);
    }
    root.append(wrongSection);
    const historySection = el('section', null, 'deck-section');
    historySection.append(el('h3', '학습 기록'));
    if (busy && !history.length) historySection.append(el('p', '기록 불러오는 중…', 'muted'));
    else if (!history.length) historySection.append(el('p', '아직 완료한 시험이 없어요.', 'muted'));
    else {
      const list = el('ul', null, 'deck-list');
      for (const row of history) {
        const item = el('li');
        const text = el('div');
        text.append(el('strong', row.score + ' / ' + row.results.length + '개'), el('p', time(row.created_at) + (row.review ? ' · 오답 복습' : ''), 'muted'));
        item.append(text, button('결과 보기', () => { selectedHistory = row; activate('history'); }));
        list.append(item);
      }
      historySection.append(list);
      if (hasMore) historySection.append(button('기록 더 보기', loadMore));
    }
    root.append(historySection);
  }

  function renderQuiz() {
    switcher();
    const question = quiz.questions[quiz.pos];
    root.append(el('h2', active.title), el('p', (quiz.pos + 1) + ' / ' + quiz.questions.length + '문항 · 정답 뜻을 고르세요.', 'muted'));
    root.append(el('p', question.word, 'deck-quiz-word'), button('발음 듣기',()=>listen(question.word)));
    const choices = el('div', null, 'deck-choices');
    for (const meaning of question.options) {
      const option = button(meaning, event => {
        quiz.answers[question.entryId] = meaning;
        for (const other of choices.children) other.setAttribute('aria-pressed', String(other === event.currentTarget));
      });
      option.setAttribute('aria-pressed', String(quiz.answers[question.entryId] === meaning));
      choices.append(option);
    }
    root.append(choices);
    const actions = el('div', null, 'deck-actions');
    const previous = button('이전 문제', () => { quiz.pos--; render(); });
    previous.disabled = quiz.pos === 0;
    const next = button('다음 문제', () => { quiz.pos++; render(); });
    next.disabled = quiz.pos === quiz.questions.length - 1;
    const grade = button('채점하기', finishQuiz, true);
    actions.append(previous, next, grade);
    root.append(actions);
  }

  function renderResults(past = false) {
    const attempt = past ? selectedHistory : result.attempt;
    root.append(el('h2', active.title + ' 시험 결과'));
    root.append(el('p', attempt.score + ' / ' + attempt.results.length + '개 정답', 'deck-quiz-word'));
    const actions = el('div', null, 'deck-actions');
    const back = button('단어장으로', () => selectDeck(active));
    back.disabled = !past && !result.saved;
    actions.append(back);
    if (!past && !result.saved) {
      const retry = button('저장 다시 시도', saveAttempt, true);
      retry.disabled = busy;
      actions.append(retry);
    }
    if (past || result.saved) actions.append(button('다시 랜덤 테스트',()=>playDeck(active),true),button('단어장 변경',loadDecks));
    root.append(actions, displayResults(attempt.results));
  }

  const screens = {
    cards: renderCards, list: renderList, editor: renderEditor, deck: renderDeck, quiz: renderQuiz,
    results: () => renderResults(), history: () => renderResults(true)
  };

  function render() {
    root.replaceChildren();
    const message = el('p', notice, 'status deck-status');
    message.dataset.deckStatus = '';
    message.setAttribute('role', 'status');
    root.append(message);
    screens[view]();
  }

  return {
    open() {
      const account = userId();
      if (!account || !client) return;
      if (account !== owner) {
        reset();
        owner = account;
        void loadDecks();
      } else if (!root.childElementCount) {
        render();
      }
    },
    reset
  };
}
