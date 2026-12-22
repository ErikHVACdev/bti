/* Los pasos están en el HTML y se pueden leer también sin JavaScript. */
(() => {
  const reader = $('reader'), directory = $('directory'), search = $('search');
  const links = [...directory.querySelectorAll('a')];
  const guides = [...reader.querySelectorAll('article')];
  const compact = matchMedia('(max-width: 940px)');
  const zoom = $('zoom'), prev = $('prev'), next = $('next');
  const lang = document.querySelector('.nav .lang');
  const otherPage = lang.getAttribute('href');
  let current, steps, index;

  function layout() { directory.open = !compact.matches; }
  layout();
  compact.addEventListener('change', layout);
  const normalize = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const keywords = guides.map(g => normalize(g.textContent + ' TermikAI ' + g.id.replaceAll('-', ' ')));
  search.addEventListener('input', () => {
    const terms = normalize(search.value.trim()).split(/\s+/);
    links.forEach((a,i) => { a.hidden = !terms.every(term => keywords[i].includes(term)); });
    $('empty').hidden = links.some(a => !a.hidden);
  });

  function showStep(n) {
    if (n < 0 || n >= steps.length) return;
    index = n;
    steps.forEach((s,i) => { s.hidden = i !== index; });
    const step = steps[n], last = n === steps.length - 1;
    prev.setAttribute('aria-disabled', String(n === 0));
    next.textContent = last ? T('Repetir', 'Errepikatu') : T('Siguiente', 'Hurrengoa');
    reader.querySelector('.step-meter i').style.transform = 'scaleX(' + (n + 1) / steps.length + ')';
    $('announcement').textContent = step.querySelector('.instruction').textContent.trim();
    lang.href = otherPage + '#' + current.id + (n ? '/' + (n + 1) : '');
    if (location.hash || n) history.replaceState(null, '', '#' + current.id + (n ? '/' + (n + 1) : ''));
  }

  function selectGuide(focus) {
    const [id, number] = location.hash.slice(1).split('/');
    current = guides.find(g => g.id === id) || guides[0];
    guides.forEach((g,i) => {
      g.hidden = g !== current;
      if (g.hidden) links[i].removeAttribute('aria-current');
      else links[i].setAttribute('aria-current', 'true');
    });
    steps = [...current.querySelectorAll('.lesson-step')];
    showStep(steps[Number(number)-1] ? Number(number)-1 : 0);
    if (focus) {
      if (compact.matches) directory.open = false;
      reader.focus({preventScroll: true});
      if (compact.matches || reader.getBoundingClientRect().top < 70) reader.scrollIntoView({block:'start'});
    }
  }

  links.forEach(a => a.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    selectGuide(true);
  }));
  window.addEventListener('hashchange', () => selectGuide(true));
  prev.addEventListener('click', () => showStep(index - 1));
  next.addEventListener('click', () => showStep((index + 1) % steps.length));
  document.addEventListener('keydown', event => {
    if (zoom.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        !(reader.contains(event.target) || event.target === document.body)) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showStep(index + (event.key === 'ArrowLeft' ? -1 : 1));
  });

  reader.querySelectorAll('.capture').forEach(capture => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'magnify';
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-label', T('Ampliar captura. ', 'Handitu irudia. ') + capture.querySelector('img').alt);
    capture.replaceWith(button);
    button.append(capture);
    button.addEventListener('click', () => {
      zoom.append(capture.cloneNode(true));
      zoom.showModal();
      zoom.scrollTop = 0;
    });
  });
  zoom.querySelector('button').addEventListener('click', () => zoom.close());
  zoom.addEventListener('close', () => zoom.querySelector('.capture')?.remove());
  reader.classList.add('enhanced');
  reader.querySelector('.controls').hidden = false;
  selectGuide(Boolean(location.hash));
})();
