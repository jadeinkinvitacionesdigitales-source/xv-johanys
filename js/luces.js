/* Faroles flotantes y destellos de luz sobre toda la invitación */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lienzo = document.createElement('canvas');
  lienzo.className = 'luces';
  lienzo.setAttribute('aria-hidden', 'true');
  document.body.append(lienzo);
  const ctx = lienzo.getContext('2d');
  const azar = (a, b) => a + Math.random() * (b - a);

  // Un farol de papel con su resplandor, dibujado una sola vez y reutilizado
  const farol = document.createElement('canvas');
  farol.width = farol.height = 160;
  {
    const c = farol.getContext('2d');
    const halo = c.createRadialGradient(80, 84, 10, 80, 84, 78);
    halo.addColorStop(0, 'rgba(255,190,80,.75)');
    halo.addColorStop(.5, 'rgba(255,160,60,.25)');
    halo.addColorStop(1, 'rgba(255,150,50,0)');
    c.fillStyle = halo;
    c.fillRect(0, 0, 160, 160);
    const papel = c.createLinearGradient(0, 45, 0, 120);
    papel.addColorStop(0, '#f29a3c');
    papel.addColorStop(.65, '#ffd27a');
    papel.addColorStop(1, '#fff3c4');
    c.fillStyle = papel;
    c.beginPath();
    c.moveTo(54, 56);
    c.quadraticCurveTo(80, 36, 106, 56);
    c.lineTo(99, 114);
    c.quadraticCurveTo(80, 120, 61, 114);
    c.closePath();
    c.fill();
    c.fillStyle = '#fffbe6';
    c.beginPath();
    c.ellipse(80, 114, 17, 4, 0, 0, Math.PI * 2);
    c.fill();
    // Sol en el papel
    c.fillStyle = c.strokeStyle = 'rgba(190,90,20,.65)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(80, 80, 6, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      c.beginPath();
      c.moveTo(80 + Math.cos(a) * 9, 80 + Math.sin(a) * 9);
      c.lineTo(80 + Math.cos(a) * 14, 80 + Math.sin(a) * 14);
      c.stroke();
    }
  }

  let ancho = 0, alto = 0, faroles = [], destellos = [], antes = 0;

  // Los lejanos son pequeños, tenues y lentos: dan profundidad sin tapar el texto
  const nuevoFarol = (desdeAbajo, i) => {
    const cerca = i < 3;
    const t = cerca ? azar(78, 108) : azar(30, 58);
    return {
      i, t,
      x: azar(0, ancho),
      y: desdeAbajo ? alto + azar(0, alto * .4) : azar(0, alto),
      v: cerca ? azar(22, 32) : azar(10, 20),
      o: cerca ? azar(.7, .85) : azar(.4, .65),
      fase: azar(0, 6.3)
    };
  };
  const nuevoDestello = () => ({
    x: azar(0, ancho), y: azar(0, alto), r: azar(.8, 2.2),
    v: azar(4, 14), fase: azar(0, 6.3), ritmo: azar(1.2, 3)
  });

  function medir() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const a = lienzo.clientWidth, h = lienzo.clientHeight;
    lienzo.width = a * dpr;
    lienzo.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // En el teléfono la barra del navegador cambia solo el alto: no reiniciar los faroles
    const reiniciar = a !== ancho;
    ancho = a; alto = h;
    if (reiniciar) {
      faroles = Array.from({ length: 11 }, (_, i) => nuevoFarol(false, i));
      destellos = Array.from({ length: 34 }, nuevoDestello);
    }
  }

  function dibujar(ahora) {
    const dt = Math.min((ahora - antes) / 1000 || 0, .05), s = ahora / 1000;
    antes = ahora;
    ctx.clearRect(0, 0, ancho, alto);

    for (const d of destellos) {
      d.y -= d.v * dt;
      if (d.y < -5) Object.assign(d, nuevoDestello(), { y: alto + 5 });
      ctx.globalAlpha = .15 + .75 * Math.abs(Math.sin(s * d.ritmo + d.fase));
      ctx.fillStyle = '#ffe9a8';
      ctx.shadowColor = '#ffb845';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    const izq = lienzo.getBoundingClientRect().left;
    const textos = [...document.querySelectorAll('h1,h2,.texto,.script,.etiqueta,.nombres,.dato,.direccion,.boton,.formulario,.qr,.pase')]
      .map(e => e.getBoundingClientRect())
      .filter(r => r.bottom > 0 && r.top < alto);

    for (const f of faroles) {
      f.y -= f.v * dt;
      if (f.y < -f.t) Object.assign(f, nuevoFarol(true, f.i));
      const x = f.x + Math.sin(s * .5 + f.fase) * 16;
      const r = f.t * .2;
      const tapa = textos.some(b => x + r > b.left - izq && x - r < b.right - izq && f.y + r > b.top && f.y - r < b.bottom);
      f.velo = (f.velo ?? 1) + ((tapa ? .18 : 1) - (f.velo ?? 1)) * Math.min(1, dt * 6);
      ctx.save();
      ctx.translate(x, f.y);
      ctx.rotate(Math.sin(s * .7 + f.fase) * .09);
      ctx.globalAlpha = f.velo * f.o * (.9 + .1 * Math.sin(s * 5 + f.fase)); // parpadeo de la llama
      ctx.drawImage(farol, -f.t / 2, -f.t / 2, f.t, f.t);
      ctx.restore();
    }
    requestAnimationFrame(dibujar);
  }

  medir();
  addEventListener('resize', medir);
  requestAnimationFrame(dibujar);
})();
