(() => {
  const C = window.CONFIG || {};
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  /* Sobre de entrada y música */
  const intro = $('#intro'), video = $('#video-sobre'), audio = $('#audio'), bMusica = $('#boton-musica');
  let abierto = false;
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); }
  }), { threshold: .05 });

  function entrar() {
    if (abierto) return;
    abierto = true;
    intro.classList.add('fuera');
    document.body.classList.remove('bloqueado');
    if (C.musica) bMusica.classList.add('visible');
    setTimeout(() => intro.remove(), 1300);
    $$('.revela').forEach(el => io.observe(el));
  }
  const sonar = () => audio.play().then(() => bMusica.classList.add('sonando')).catch(() => {});
  if (C.musica) audio.src = C.musica; else bMusica.hidden = true;

  $('#abrir').onclick = () => {
    $('#abrir').hidden = true;
    $('#saltar').hidden = false;
    if (C.musica) sonar();
    video.play().catch(entrar);
    setTimeout(entrar, 6000);
  };
  $('#saltar').onclick = entrar;
  video.addEventListener('ended', entrar);
  video.addEventListener('timeupdate', () => { if (video.duration && video.currentTime > video.duration - .9) entrar(); });
  bMusica.onclick = () => {
    if (audio.paused) sonar();
    else { audio.pause(); bMusica.classList.remove('sonando'); }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !audio.paused) { audio.pause(); audio.dataset.auto = '1'; }
    else if (!document.hidden && audio.dataset.auto) { delete audio.dataset.auto; sonar(); }
  });

  /* Cuenta regresiva */
  const meta = new Date(C.fechaEvento).getTime();
  function tic() {
    let r = Math.max(0, meta - Date.now()) / 1000;
    const d = Math.floor(r / 86400); r -= d * 86400;
    const h = Math.floor(r / 3600); r -= h * 3600;
    const m = Math.floor(r / 60);
    const v = { d, h, m, s: Math.floor(r - m * 60) };
    $$('[data-c]').forEach(el => el.textContent = v[el.dataset.c]);
  }
  tic(); setInterval(tic, 1000);

  /* WhatsApp y Drive */
  const wa = txt => window.open('https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(txt), '_blank', 'noopener');
  $$('[data-wa]').forEach(b => b.onclick = () => wa(b.dataset.wa));
  /* Pase personal (?n=Nombre&p=2), lo crea panel.html */
  const ps = new URLSearchParams(location.search);
  const invitado = (ps.get('n') || '').trim().slice(0, 100);
  const puestos = Math.min(20, Math.max(0, parseInt(ps.get('p'), 10) || 0));
  const max = puestos || 10;
  $('#rPax').max = max;
  if (puestos) $('#rPax').value = puestos;
  if (invitado) $('#rNombre').value = invitado;
  if (invitado || puestos) {
    $('#pase').textContent = (invitado ? invitado + ': ' : '') +
      (puestos ? puestos + (puestos === 1 ? ' puesto reservado' : ' puestos reservados') + ' en tu honor' : 'esta invitación es para ti');
    $('#pase').hidden = false;
  }

  /* A la hoja de Google si hay scriptUrl; si no, por WhatsApp */
  const SCRIPT = String((window.INVITACION || {}).scriptUrl || '').trim();
  async function enviar(datos) {
    const r = await fetch(SCRIPT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(datos) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'error');
  }
  async function guardar(boton, aviso, datos, gracias) {
    boton.disabled = true; aviso.textContent = 'Enviando…';
    try { await enviar(datos); aviso.textContent = gracias; }
    catch (e) { aviso.textContent = 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.'; }
    boton.disabled = false;
  }

  $('#rsvp').onsubmit = e => {
    e.preventDefault();
    const n = $('#rNombre').value.trim(), p = Number($('#rPax').value), av = $('#rErr');
    av.textContent = !n ? 'Escribe tu nombre.'
      : !Number.isInteger(p) || p < 1 || p > max ? 'Indica de 1 a ' + max + ' puestos.' : '';
    if (av.textContent) return;
    if (SCRIPT) return guardar($('#rsvp button'), av,
      { action: 'rsvp', nombre: n, asiste: 'si', personas: p, puestos: puestos || '', invitado },
      '¡Gracias, ' + n + '! Tu asistencia quedó confirmada.');
    wa('✨ Confirmo mi asistencia a los XV de Johanys.\nNombre: ' + n + '\nPuestos: ' + p);
  };
  $('#sendSong').onclick = () => {
    const s = $('#song').value.trim(), av = $('#songErr');
    av.textContent = s ? '' : 'Escribe una canción.';
    if (!s) return;
    if (SCRIPT) return guardar($('#sendSong'), av,
      { action: 'cancion', cancion: s, nombre: (invitado || $('#rNombre').value).trim() },
      '¡Gracias! Tu canción ya está en la playlist.');
    wa('🎶 Para la playlist de los XV de Johanys sugiero: ' + s);
  };
  if (C.drive) { const d = $('#btnDrive'); d.href = C.drive; d.hidden = false; }
})();
