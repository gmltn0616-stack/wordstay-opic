(() => {
  'use strict';

  const MAX_SECONDS = 25;
  const SAMPLE_RATE = 16000;
  const references = [
    ['Cambridge · 품사와 구', 'https://dictionary.cambridge.org/grammar/british-grammar/word-classes-and-phrase-classes'],
    ['Cambridge · 절의 구성', 'https://dictionary.cambridge.org/us/grammar/british-grammar/clauses'],
    ['Cambridge · 부정사와 동사 패턴', 'https://dictionary.cambridge.org/uk/grammar/british-grammar/verb-patterns-verb-infinitive-or-verb-ing'],
    ['British Council · 관계사와 관계절', 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/relative-pronouns-relative-clauses'],
    ['British Council · 동사와 문장 구조', 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/clause-structure-verb-patterns']
  ];
  const formulas = ['', 'S + V', 'S + V + C', 'S + V + O', 'S + V + I.O + D.O', 'S + V + O + O.C'];
  const groupLabels = {
    phrase: '구', clause: '절', verbal: '동사류', nominal: '명사류',
    adjectival: '형용사류', adverbial: '부사류', other: '기타 성분'
  };

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(text, handler, className = 'btn') {
    const node = element('button', text, className);
    node.type = 'button';
    node.onclick = handler;
    return node;
  }

  function dataTable(captions, rows) {
    const container = element('div', null, 'studio-table-scroll');
    const table = element('table', null, 'studio-table');
    const head = table.createTHead().insertRow();
    for (const title of captions) {
      const cell = element('th', title);
      cell.scope = 'col';
      head.append(cell);
    }
    const body = table.createTBody();
    for (const row of rows) {
      const tr = body.insertRow();
      for (const item of row) tr.append(element('td', item));
    }
    container.append(table);
    return container;
  }

  function grammarGuide() {
    const details = element('details', null, 'studio-guide');
    details.append(element('summary', '분석 기준과 출처'));
    details.append(element('p', 'S 주어 · V 동사 · C 주격 보어 · O 목적어 · I.O 간접목적어 · D.O 직접목적어 · O.C 목적격 보어 · A 부가 표현'));
    details.append(element('p', '구와 절은 표현의 구조를, 동사류·명사류·형용사류·부사류는 문장에서의 기능을 기준으로 표시합니다.', 'muted'));
    const sources = element('div', null, 'studio-sources');
    for (const [name, href] of references) {
      const link = element('a', name);
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      sources.append(link);
    }
    details.append(sources);
    return details;
  }

  function grammarSection(output, title) {
    const section = element('section', null, 'studio-grammar-section');
    section.append(element('h3', title));
    output.append(section);
    return section;
  }

  function grammarResult(data) {
    const output = element('div', null, 'studio-grammar');
    const structure = grammarSection(output, '문장 형식');
    for (const clause of data.clauses) {
      const card = element('div', null, 'studio-clause');
      const pattern = clause.pattern ? clause.pattern + '형식' : '별도 구조';
      const heading = element('h4', clause.label + ' · ' + pattern);
      const formula = element('strong', clause.formula, 'studio-formula');
      const components = element('dl', null, 'studio-components');
      for (const part of clause.parts) {
        components.append(element('dt', part.code || part.role), element('dd', part.text));
      }
      card.append(heading, formula, components);
      structure.append(card);
    }

    const words = grammarSection(output, '단어별 품사와 역할');
    words.append(dataTable(['단어', '품사', '문장 안의 역할'],
      data.tokens.map(row => [row.word, row.pos, [row.role, row.form].filter(Boolean).join('\n')])));

    const verbs = grammarSection(output, '동사의 성질과 가능한 형식');
    for (const verb of data.verbs || []) {
      const card = element('div', null, 'studio-clause');
      const patterns = [...new Set(verb.patterns.map(item => item.number))];
      card.append(element('h4', verb.word + (verb.lemma === verb.word ? '' : ' · ' + verb.lemma)));
      if (verb.traits) card.append(element('p', verb.traits));
      if (patterns.length) {
        card.append(element('p', '대표 용법 · ' + patterns.map(number => number + '형식').join(' · '), 'studio-formula'));
        const more = element('details', null, 'studio-patterns');
        more.append(element('summary', '형식별 예문 보기'));
        more.append(dataTable(['형식', '예문', '뜻과 용법'], verb.patterns.map(item => [
          item.number + '형식 · ' + formulas[item.number], item.example, item.note
        ])));
        card.append(more);
      }
      if (verb.other) card.append(element('p', verb.other, 'muted'));
      verbs.append(card);
    }

    const groups = grammarSection(output, '구와 절');
    if (data.groups.length) {
      groups.append(dataTable(['표현', '구조 · 기능', '역할과 연결어'], data.groups.map(group => [
        group.text,
        [groupLabels[group.kind], group.category, groupLabels[group.family]].filter(Boolean).join(' · '),
        [group.role, group.linker].filter(Boolean).join('\n')
      ])));
    }
    return output;
  }

  function speechResult(data) {
    const section = element('div', null, 'studio-output');
    section.append(element('p', data.summary, 'studio-summary'));
    if (!data.usable) return section;
    const cards = element('div', null, 'studio-feedback');
    for (const [name, feedback] of [['발음', data.pronunciation], ['억양·강세', data.intonation], ['리듬·끊어 읽기', data.rhythm]]) {
      const card = element('section', null, 'studio-clause');
      card.append(element('h3', name), element('p', feedback));
      cards.append(card);
    }
    section.append(cards);
    if (data.practice.length) section.append(element('h3', '다시 읽어 볼 표현'));
    for (const step of data.practice) {
      const card = element('section', null, 'studio-practice-tip');
      card.append(element('strong', step.target), element('p', step.observation), element('p', step.tip, 'muted'));
      section.append(card);
    }
    return section;
  }

  async function convertRecording(blob) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Audio || !Offline) throw new Error('audio');
    const context = new Audio();
    let decoded;
    try { decoded = await context.decodeAudioData(await blob.arrayBuffer()); }
    finally { await context.close().catch(() => {}); }
    if (!decoded || decoded.duration < 0.25 || decoded.duration > 28) throw new Error('recording');
    const frameCount = Math.ceil(decoded.duration * SAMPLE_RATE);
    const offline = new Offline(1, frameCount, SAMPLE_RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    const samples = (await offline.startRendering()).getChannelData(0);
    let rms = 0;
    let rmsPeak = 0;
    for (let i = 0; i < samples.length; i++) {
      rms += samples[i] * samples[i];
      if (i % 800 === 799) {
        rmsPeak = Math.max(rmsPeak, Math.sqrt(rms / 800));
        rms = 0;
      }
    }
    if (rmsPeak < 0.002) throw new Error('quiet');

    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const wav = new DataView(buffer);
    function tag(offset, name) {
      for (let i = 0; i < name.length; i++) wav.setUint8(offset + i, name.charCodeAt(i));
    }
    tag(0, 'RIFF'); tag(8, 'WAVE'); tag(12, 'fmt '); tag(36, 'data');
    wav.setUint32(4, buffer.byteLength - 8, true);
    wav.setUint32(16, 16, true);
    wav.setUint16(20, 1, true);
    wav.setUint16(22, 1, true);
    wav.setUint32(24, SAMPLE_RATE, true);
    wav.setUint32(28, SAMPLE_RATE * 2, true);
    wav.setUint16(32, 2, true);
    wav.setUint16(34, 16, true);
    wav.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) {
      const sample = Math.max(-1, Math.min(1, samples[i]));
      wav.setInt16(44 + i * 2, sample < 0 ? sample * 32768 : sample * 32767, true);
    }
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(binary);
  }

  function setup({ bank, client, play, stop, isSignedIn }) {
    const dialog = document.getElementById('sentenceStudio');
    const chooser = document.getElementById('sentenceSearch');
    const list = document.getElementById('sentenceList');
    const more = document.getElementById('sentenceMore');
    const count = document.getElementById('sentenceCount');
    const grammarCache = new Map();
    let current = null;
    let shown = 0;
    let matches = [];
    const sentenceOf = q => q.s.replace('___', () => q.a);

    function closeCurrent() {
      if (!current) return;
      const state = current;
      current = null;
      state.request.abort();
      clearTimeout(state.deadline);
      clearInterval(state.clock);
      if (state.recorder?.state === 'recording') state.recorder.stop();
      state.stream?.getTracks().forEach(track => track.stop());
      state.audio.pause();
      state.audio.removeAttribute('src');
      if (state.audioUrl) URL.revokeObjectURL(state.audioUrl);
      stop();
      dialog.replaceChildren();
    }
    dialog.addEventListener('close', () => { if (!dialog.open) closeCurrent(); });

    async function requestFeedback(state, payload) {
      if (location.protocol === 'file:') throw new Error('live');
      const { data, error } = await client.auth.getSession();
      if (error || !data.session) throw new Error('login');
      const endpoint = document.querySelector('meta[name="wordstay-coach-url"]')?.content || '/api/sentence-coach';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token },
        body: JSON.stringify(bank[payload.id]?.custom ? {...payload,reference:sentenceOf(bank[payload.id])} : payload),
        signal: state.request.signal
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.feedback) {
        throw new Error(response.status === 429 ? 'limit' : result.error || 'feedback');
      }
      return result.feedback;
    }

    function errorMessage(error) {
      return ({
        live: 'AI 분석은 배포된 Wordstay 사이트에서 사용할 수 있습니다.',
        login: '다시 로그인한 뒤 분석을 요청해 주세요.',
        limit: '요청이 많습니다. 잠시 뒤 다시 시도해 주세요.',
        quota: '이번 달 AI 사용 한도에 도달했습니다. 한도가 갱신되면 다시 이용할 수 있어요.',
        unavailable: 'AI 분석에 일시적으로 연결할 수 없습니다. 잠시 뒤 다시 시도해 주세요.',
        quiet: '음성이 너무 작게 녹음됐습니다. 마이크 가까이에서 다시 읽어 주세요.',
        audio: '이 브라우저에서 녹음을 분석할 수 없습니다.',
        recording: '녹음이 너무 짧거나 길어요. 문장을 한 번 또렷하게 읽어 주세요.'
      })[error.message] || '분석을 완료하지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
    }

    function open(id, initial = 'grammar') {
      const q = bank[id];
      if (!q || !isSignedIn()) return;
      closeCurrent();
      stop();
      const state = { request: new AbortController(), audio: element('audio'), recording: false };
      current = state;
      const heading = element('h2', '문장 연습');
      heading.id = 'studioHeading';
      const close = button('닫기', () => dialog.close());
      const top = element('header', null, 'studio-top');
      top.append(heading, close);
      const reference = element('div', null, 'studio-reference');
      const listenStatus = element('p', '', 'status');
      listenStatus.setAttribute('role', 'status');
      const listen = button('예문 듣기', () => {
        if (state.recording) return;
        state.audio.pause();
        play(q, listenStatus);
      });
      const translation = element('p', '', 'studio-translation');
      translation.setAttribute('lang', 'ko');
      translation.setAttribute('aria-live', 'polite');
      translation.hidden = true;
      reference.append(element('p', sentenceOf(q)), translation, listen, listenStatus);

      const tabs = element('div', null, 'studio-tabs');
      tabs.setAttribute('aria-label', '연습 모드');
      const grammar = element('section');
      const speech = element('section');
      const grammarTab = button('문장 분석', () => select('grammar'));
      const speechTab = button('발음·억양', () => select('speech'));
      tabs.append(grammarTab, speechTab);
      grammar.id = 'studioGrammar';
      speech.id = 'studioSpeech';
      grammarTab.setAttribute('aria-controls', grammar.id);
      speechTab.setAttribute('aria-controls', speech.id);

      const grammarStatus = element('p', '', 'status');
      grammarStatus.setAttribute('role', 'status');
      const grammarData = element('div');
      let requestedGrammar = false;
      const analyse = button('문장 분석 다시 시도', async () => {
        if (requestedGrammar && analyse.disabled) return;
        requestedGrammar = true;
        analyse.disabled = true;
        analyse.hidden = true;
        translation.hidden = false;
        translation.textContent = '한국어 해석을 불러오는 중…';
        try {
          const data = await requestFeedback(state, { mode: 'grammar', id });
          if (current !== state) return;
          const output = grammarResult(data);
          grammarCache.set(id, data);
          translation.textContent = data.translation || '';
          translation.hidden = !data.translation;
          grammarData.replaceChildren(output);
          analyse.hidden = true;
          grammarStatus.textContent = '';
        } catch (error) {
          if (current === state) {
            translation.textContent = '';
            translation.hidden = true;
            analyse.hidden = false;
            grammarStatus.textContent = errorMessage(error);
          }
        } finally {
          analyse.disabled = false;
        }
      }, 'btn primary');
      analyse.hidden = true;
      const cached = grammarCache.get(id);
      if (cached) {
        translation.textContent = cached.translation || '';
        grammarData.append(grammarResult(cached));
      }
      if(q.custom){
        const [left,right]=q.s.split('___');
        const chunks=element('p');
        chunks.append(left,element('mark',q.a),right);
        const hint=element('p',q.w+' · '+q.m,'studio-translation');
        const practice=element('input');
        practice.placeholder='빈칸에 들어갈 영어 표현';
        practice.setAttribute('aria-label',practice.placeholder);
        practice.style.cssText='max-width:100%;padding:10px;border:1px solid #ccc;border-radius:10px';
        const feedback=element('p','','status');
        feedback.setAttribute('role','status');
        const verify=button('정답 확인',()=>{
          const norm=v=>v.trim().toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ');
          grammarData.hidden=false; translation.hidden=!translation.textContent; reference.querySelector('p').textContent=sentenceOf(q);
          feedback.textContent=norm(practice.value)===norm(q.a)?'정답입니다!':'정답 · '+q.a;
        },'btn');
        practice.onkeydown=e=>{if(e.key==='Enter') verify.click()};
        const hide=button('정답 가리고 쓰기',()=>{
          chunks.hidden=true; grammarData.hidden=true; translation.hidden=true;
          reference.querySelector('p').textContent=q.s;
          practice.hidden=verify.hidden=false; practice.focus();
        },'btn');
        verify.hidden=practice.hidden=true;
        grammar.append(hint,chunks,hide,practice,verify,feedback);
        grammar.append(analyse,grammarStatus,grammarData,grammarGuide());
      }else grammar.append(analyse, grammarStatus, grammarData, grammarGuide());

      const recStatus = element('p', '예문을 듣고 한 문장을 소리 내어 읽어 보세요.', 'status');
      recStatus.setAttribute('role', 'status');
      const privacy = element('p', '최대 25초까지 녹음할 수 있어요. 발음 분석 요청 시 음성이 AI 서비스로 전송되며, Wordstay 학습 기록에는 저장되지 않습니다.', 'muted studio-privacy');
      const recData = element('div');
      const recordActions = element('div', null, 'studio-record-actions');
      const record = button('녹음 시작', startRecording, 'btn primary');
      const finish = button('녹음 종료', stopRecording);
      const check = button('발음 분석하기', analyseRecording, 'btn primary');
      finish.disabled = true;
      check.disabled = true;
      state.audio.controls = true;
      state.audio.hidden = true;
      state.audio.preload = 'metadata';
      state.audio.setAttribute('aria-label', '내 녹음 듣기');
      state.audio.onplay = stop;
      recordActions.append(record, finish, check);

      speech.append(privacy, recordActions, recStatus, state.audio, recData);
      dialog.append(top, reference, tabs, grammar, speech);

      function select(mode) {
        if (mode === 'grammar') {
          if (state.recording) stopRecording();
          state.audio.pause();
        }
        grammar.hidden = mode !== 'grammar';
        speech.hidden = mode !== 'speech';
        if (mode === 'grammar' && !cached && !requestedGrammar) analyse.click();
        if (mode === 'grammar' && translation.textContent) translation.hidden = false;
        grammarTab.setAttribute('aria-pressed', String(mode === 'grammar'));
        speechTab.setAttribute('aria-pressed', String(mode === 'speech'));
      }

      async function startRecording() {
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
          recStatus.textContent = '이 브라우저에서 마이크를 사용할 수 없습니다. HTTPS 사이트를 브라우저에서 열어 주세요.';
          return;
        }
        record.disabled = true;
        check.disabled = true;
        recStatus.textContent = '마이크 권한을 확인하는 중…';
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true }, video: false });
          if (current !== state || speech.hidden) {
            stream.getTracks().forEach(track => track.stop());
            if (current === state) recStatus.textContent = '녹음 시작 버튼을 눌러 주세요.';
            return;
          }
          state.stream = stream;
          state.recorder = new MediaRecorder(stream);
          const chunks = [];
          state.recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
          state.recorder.onstop = () => {
            state.stream?.getTracks().forEach(track => track.stop());
            state.stream = null;
            if (current !== state) return;
            state.recording = false;
            listen.disabled = false;
            record.disabled = false;
            const blob = new Blob(chunks, { type: state.recorder.mimeType || 'audio/webm' });
            if (!blob.size) {
              recStatus.textContent = '녹음이 생성되지 않았습니다. 다시 시도해 주세요.';
              return;
            }
            state.blob = blob;
            state.audioUrl = URL.createObjectURL(blob);
            state.audio.src = state.audioUrl;
            state.audio.hidden = false;
            record.textContent = '다시 녹음';
            check.disabled = false;
            recStatus.textContent = '녹음 완료 · 먼저 들어 보고 발음 분석을 요청할 수 있어요.';
          };
          state.audio.pause();
          stop();
          state.recorder.start();
          state.blob = null;
          if (state.audioUrl) URL.revokeObjectURL(state.audioUrl);
          state.audioUrl = null;
          state.audio.removeAttribute('src');
          state.audio.hidden = true;
          recData.replaceChildren();
          state.recording = true;
          finish.disabled = false;
          listen.disabled = true;
          const started = performance.now();
          const tick = () => { recStatus.textContent = '녹음 중 · ' + Math.floor((performance.now() - started) / 1000) + '초 / 25초'; };
          tick();
          state.clock = setInterval(tick, 1000);
          state.deadline = setTimeout(stopRecording, MAX_SECONDS * 1000);
        } catch (error) {
          state.stream?.getTracks().forEach(track => track.stop());
          state.stream = null;
          if (current === state) recStatus.textContent = error.name === 'NotAllowedError'
            ? '마이크 권한이 필요합니다. 브라우저 주소창 설정에서 허용해 주세요.'
            : '마이크를 열 수 없습니다. 연결과 사용 중인 앱을 확인해 주세요.';
        } finally {
          if (current === state && !state.recording) {
            record.disabled = false;
            check.disabled = !state.blob;
          }
        }
      }

      function stopRecording() {
        if (state.recorder?.state !== 'recording') return;
        clearTimeout(state.deadline);
        clearInterval(state.clock);
        state.recorder.stop();
        state.stream?.getTracks().forEach(track => track.stop());
        finish.disabled = true;
        recStatus.textContent = '녹음을 마무리하는 중…';
      }

      async function analyseRecording() {
        if (!state.blob) return;
        record.disabled = check.disabled = true;
        recStatus.textContent = '녹음을 듣고 발음과 억양을 분석하고 있어요…';
        recData.replaceChildren();
        try {
          const audio = await convertRecording(state.blob);
          if (current !== state) return;
          const data = await requestFeedback(state, { mode: 'speech', id, audio });
          if (current !== state) return;
          recData.append(speechResult(data));
          recStatus.textContent = data.usable ? '발음 분석 완료 · AI 연습 피드백' : '음성을 다시 확인해 주세요.';
        } catch (error) {
          if (current === state) recStatus.textContent = errorMessage(error);
        } finally {
          record.disabled = check.disabled = false;
        }
      }

      select(initial);
      if (!dialog.open) dialog.showModal();
      close.focus();
    }

    function renderNext() {
      for (const q of matches.slice(shown, shown + 24)) {
        const item = element('li', null, 'sentence-library-row');
        const content = element('div');
        content.append(element('span', q.topic + ' · ' + q.w + ' · ' + q.m, 'studio-topic'));
        content.append(element('p', sentenceOf(q)));
        item.append(content, button('연습 열기', () => open(q.id), 'btn'));
        list.append(item);
      }
      shown = Math.min(matches.length, shown + 24);
      more.hidden = shown >= matches.length;
    }

    function search() {
      const terms = chooser.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
      matches = bank.filter(q => {
        const haystack = [q.w, q.m, q.topic, sentenceOf(q)].join(' ').toLocaleLowerCase();
        return terms.every(term => haystack.includes(term));
      });
      shown = 0;
      list.replaceChildren();
      count.textContent = matches.length ? matches.length + '개 문장' : '검색 결과가 없어요.';
      renderNext();
    }

    more.onclick = renderNext;
    chooser.oninput = search;
    search();
    return {
      open,
      reset() {
        closeCurrent();
        if (dialog.open) dialog.close();
        grammarCache.clear(); chooser.value=""; search();
      }
    };
  }

  window.WordstaySentenceStudio = { setup };
})();
