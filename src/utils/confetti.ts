export function triggerConfetti(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const palette = ['#A8C7FA', '#81C995', '#FDE293', '#F2B8B5', '#D3E3FD'];
  const pieces = Array.from({ length: 55 }, () => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.5 + Math.random() * 5.5;
    return {
      x: canvas.width / 2,
      y: canvas.height * 0.35,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2.5,
      r: 3 + Math.random() * 3,
      color: palette[Math.floor(Math.random() * palette.length)],
      alpha: 1,
      decay: 0.014 + Math.random() * 0.01,
    };
  });

  function step() {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let active = false;
    for (const p of pieces) {
      if (p.alpha <= 0) continue;
      active = true;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.alpha -= p.decay;
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (active) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  requestAnimationFrame(step);
}
