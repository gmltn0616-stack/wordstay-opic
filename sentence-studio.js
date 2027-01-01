(() => {
  'use strict';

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
    output.append(element('p','기기에서 분석한 예상 구조입니다. 복잡한 문장의 형식과 품사에는 오류가 있을 수 있어요.','muted'));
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


  const full=q=>q.s.replace('___',()=>q.a);
  const cachedKo=q=>q.ko||window.WordstayTranslations?.[full(q)];
  function translation(q){
    const text=full(q);
    const node=element('p',cachedKo(q)||'', 'studio-translation');
    node.lang='ko';
    if(node.textContent)return node;
    if(text.startsWith('The phrase on my study card'))node.textContent='내 학습 카드에는 “'+q.w+'”이라는 표현이 적혀 있어요.';
    else if(text.startsWith('The word on the sign'))node.textContent='표지판의 단어는 '+q.a[0].toUpperCase()+'로 시작하고 '+q.a.at(-1)+'로 끝나요. “'+q.a+'”라고 쓰여 있어요.';
    else if(text.startsWith('We talked about '))node.textContent='우리는 어제 ‘'+q.m+'’에 관해 이야기를 나눴어요.';
    else if(text.startsWith('We met '))node.textContent='우리는 만났어요. 만난 때나 장소를 나타내는 표현은 ‘'+q.m+'’입니다.';
    else node.textContent='핵심 표현 · '+q.w+' — '+q.m;
    if(window.Translator){
      const translate=button('문장 번역',async()=>{
        translate.disabled=true;
        try{
          const tr=await Translator.create({sourceLanguage:'en',targetLanguage:'ko'});
          try{node.textContent=await tr.translate(text);q.ko=node.textContent}finally{tr.destroy()}
        }catch{translate.textContent='이 기기에서 번역을 사용할 수 없어요.'}
      });
      node.append(' ',translate);
    }
    return node;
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
      current = null;
      stop();
      dialog.replaceChildren();
    }
    dialog.addEventListener('close', () => { if (!dialog.open) closeCurrent(); });

    function open(id) {
      const q=bank[id];
      if(!q||!isSignedIn())return;
      closeCurrent();
      stop();
      current={id};
      const top=element('header',null,'studio-top');
      const heading=element('h2','문장 분석');
      heading.id='studioHeading';
      const close=button('닫기',()=>dialog.close());
      top.append(heading,close);
      const reference=element('div',null,'studio-reference');
      const status=element('p','','status');
      status.setAttribute('role','status');
      const english=element('p',sentenceOf(q));
      const ko=translation(q);
      reference.append(english,ko,button('예문 듣기',()=>play(q,status)),status);
      const grammar=element('section');
      grammar.id='studioGrammar';
      if(q.custom){
        const details=element('details');
        const input=element('input');
        input.placeholder='빈칸에 들어갈 영어 표현';
        input.style.cssText='max-width:100%;padding:10px;border:1px solid #ccc;border-radius:10px';
        const feedback=element('p','','status');
        const verify=button('정답 확인',()=>{
          const norm=v=>v.trim().toLowerCase().replaceAll('’',"'");
          feedback.textContent=norm(input.value)===norm(q.a)?'정답입니다!':'정답 · '+q.a;
        });
        input.onkeydown=e=>{if(e.key==='Enter')verify.click()};
        details.append(element('summary','정답 가리고 쓰기'),input,verify,feedback);
        details.ontoggle=()=>{english.textContent=details.open?q.s:sentenceOf(q);grammar.hidden=details.open};
        dialog.append(top,reference,details,grammar);
      }else dialog.append(top,reference,grammar);
      grammar.append(element('p',q.w+' · '+q.m,'studio-topic'));
      try{
        if(!grammarCache.has(id))grammarCache.set(id,window.LocalCoach.grammar(q));
        grammar.append(grammarResult(grammarCache.get(id)));
      }catch{grammar.append(element('p','문장 구조를 불러오지 못했어요. 새로고침해 주세요.','status'))}
      grammar.append(grammarGuide());
      if(!dialog.open)dialog.showModal();
      close.focus();
    }

    function renderNext() {
      for (const q of matches.slice(shown, shown + 24)) {
        const item = element('li', null, 'sentence-library-row');
        const content = element('div');
        content.append(element('span', q.topic + ' · ' + q.w + ' · ' + q.m, 'studio-topic'));
        content.append(element('p', sentenceOf(q)),translation(q));
        item.append(content, button('연습 열기', () => open(q.id), 'btn'));
        list.append(item);
      }
      shown = Math.min(matches.length, shown + 24);
      more.hidden = shown >= matches.length;
    }

    function search() {
      const terms = chooser.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
      matches = bank.filter(q => {
        const haystack = [q.w, q.m, q.topic, cachedKo(q), sentenceOf(q)].join(' ').toLocaleLowerCase();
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

  window.WordstaySentenceStudio = { setup, translation };
})();
