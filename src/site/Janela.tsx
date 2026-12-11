import { useEffect, useRef } from 'react';
import { gsap, Imagem, semMovimento, useAnimacao } from './kit';
import { fotos } from './dados';

// A casa por fora, logo a seguir ao Como chegar, a ecrã inteiro.
// Ao chegar, primeiro desenha-se a janela de portadas verdes, a traço, no fundo escuro (sem fotografia);
// quando a janela está toda desenhada, a fotografia nasce dentro dela (as portadas verdadeiras por baixo do traço)
// e abre-se em círculo a partir da janela até cobrir o ecrã, enquanto o traço se apaga.
// - Tudo vai com o scroll (scrub), sem prender a página: scroll rápido ou para trás só avança ou recua o desenho.
// - A fotografia e o desenho estão no mesmo "palco", do tamanho exato da fotografia (1402 × 1122) e com o mesmo
//   sistema de coordenadas: o desenho fica sempre em cima da janela, em qualquer ecrã. O palco cobre o ecrã
//   (como object-fit: cover) e encosta-se de forma a deixar a janela à vista (ponto focal), sem sair da fotografia.
const L = 1402, A = 1122;
const FOCO = { x: 662, y: 268, ecraX: 0.5, ecraY: 0.42 }; // centro da janela e onde deve ficar no ecrã

// Janela em coordenadas da fotografia (medidas na própria imagem).
const MOLDURA = 'M584 188H740V345H584Z';
const PARAPEITO = 'M582 345H747V352H582Z';
const MEIO = 'M664.5 190V344';
const FOLHAS = ['M589 191H662V342H589Z', 'M667 191H737V342H667Z'];
const PAINEIS = [{ x1: 600, x2: 655 }, { x1: 675, x2: 726 }];
const P_Y1 = 201, P_Y2 = 331;
// Esquadrias: do canto de cada folha ao canto da almofada das réguas.
const ESQUADRIAS = [
  'M589 191L600 201', 'M662 191L655 201', 'M589 342L600 331', 'M662 342L655 331',
  'M667 191L675 201', 'M737 191L726 201', 'M667 342L675 331', 'M737 342L726 331',
];
const N_REGUAS = 21;
// Círculo da revelação, centrado na janela (em % do palco). 9% envolve a janela; 95% cobre a fotografia toda.
const CENTRO = `${((664 / L) * 100).toFixed(2)}% ${((270 / A) * 100).toFixed(2)}%`;
const circulo = (r: number) => `circle(${r}% at ${CENTRO})`;
const REGUAS = Array.from({ length: N_REGUAS }, (_, i) => P_Y1 + ((i + 1) * (P_Y2 - P_Y1)) / (N_REGUAS + 1));

export function Janela() {
  const ref = useRef<HTMLElement>(null);
  const palco = useRef<HTMLDivElement>(null);

  // Palco a cobrir o ecrã com a janela à vista.
  useEffect(() => {
    const s = ref.current!, p = palco.current!;
    const medir = () => {
      const W = s.clientWidth, H = s.clientHeight;
      const k = Math.max(W / L, H / A), w = L * k, h = A * k;
      const x = Math.min(0, Math.max(W - w, W * FOCO.ecraX - FOCO.x * k));
      const y = Math.min(0, Math.max(H - h, H * FOCO.ecraY - FOCO.y * k));
      Object.assign(p.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, right: 'auto', bottom: 'auto' });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(s);
    // Descodificar a fotografia com antecedência (ecrã e meio antes): descodificá-la só quando o círculo a
    // mostra custava 130–170 ms nesse fotograma e podia dar um soluço a meio do scroll.
    const img = s.querySelector('img')!;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      img.loading = 'eager';
      img.decode().catch(() => {});
    }, { rootMargin: '150% 0px' });
    io.observe(s);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);

  useAnimacao(() => {
    const el = ref.current!;
    const q = gsap.utils.selector(el);
    const foto = q('[data-janela-foto]')[0] as HTMLElement;
    const desenho = q("[data-desenho]")[0] as unknown as SVGElement;
    if (semMovimento()) {
      gsap.set(foto, { clipPath: 'none' });
      gsap.set(desenho, { opacity: 0 });
      desenho.dataset.pronto = '';
      return;
    }
    const tracos = (s: string) => q(s) as Element[];
    gsap.set(q('path'), { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.set(foto, { clipPath: circulo(0) });
    desenho.dataset.pronto = '';

    // Do momento em que a janela entra no ecrã até a secção chegar quase ao topo.
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: q('[data-alvo]')[0], start: 'top 92%', endTrigger: el, end: 'top 12%', scrub: 0.6 },
    });
    tl.to(tracos('[data-t="moldura"]'), { strokeDashoffset: 0, duration: 0.14 }, 0)
      .to(tracos('[data-t="folha"]'), { strokeDashoffset: 0, duration: 0.14, stagger: 0.03 }, 0.08)
      .to(tracos('[data-t="painel"], [data-t="esquadria"]'), { strokeDashoffset: 0, duration: 0.1, stagger: 0.01 }, 0.2)
      .to(tracos('[data-t="regua"]'), { strokeDashoffset: 0, duration: 0.08, stagger: 0.012 }, 0.3)
      // Janela desenhada: a fotografia enche a janela, depois abre-se em círculo até cobrir o ecrã;
      // o traço apaga-se em cima da janela verdadeira.
      .to(foto, { clipPath: circulo(9), duration: 0.08, ease: 'power1.out' }, 0.72)
      .to(foto, { clipPath: circulo(95), duration: 0.2, ease: 'power2.in' }, 0.8)
      .to(desenho, { opacity: 0, duration: 0.12 }, 0.84);
  }, { scope: ref });

  return (
    <section ref={ref} aria-label="A casa por fora" className="relative h-dvh min-h-[20rem] overflow-hidden bg-noite">
      <div ref={palco} className="absolute inset-0">
        <div data-janela-foto className="absolute inset-0">
          <Imagem foto={fotos.fachadaFrente} sizes="(min-aspect-ratio: 1402/1122) 100vw, 125vh"
            className="h-full w-full object-cover" style={{ objectPosition: '47% 24%' }} />
        </div>
        {/* Zona da janela: é ela que dá início ao desenho quando entra no ecrã. */}
        <div data-alvo className="pointer-events-none absolute" aria-hidden
          style={{ left: `${(582 / L) * 100}%`, top: `${(188 / A) * 100}%`, width: `${(165 / L) * 100}%`, height: `${(164 / A) * 100}%` }} />
        <svg data-desenho viewBox={`0 0 ${L} ${A}`} className="absolute inset-0 h-full w-full text-creme" fill="none" stroke="currentColor"
          strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {[MOLDURA, PARAPEITO].map(d => <path key={d} d={d} data-t="moldura" pathLength={1} vectorEffect="non-scaling-stroke" />)}
          <path d={MEIO} data-t="folha" pathLength={1} vectorEffect="non-scaling-stroke" />
          {FOLHAS.map(d => <path key={d} d={d} data-t="folha" pathLength={1} vectorEffect="non-scaling-stroke" />)}
          {PAINEIS.map(p => <path key={p.x1} d={`M${p.x1} ${P_Y1}H${p.x2}V${P_Y2}H${p.x1}Z`} data-t="painel" pathLength={1} vectorEffect="non-scaling-stroke" />)}
          {ESQUADRIAS.map(d => <path key={d} d={d} data-t="esquadria" pathLength={1} vectorEffect="non-scaling-stroke" />)}
          {REGUAS.flatMap(y => PAINEIS.map(p => (
            <path key={`${p.x1}-${y}`} d={`M${p.x1} ${y.toFixed(1)}H${p.x2}`} data-t="regua" pathLength={1} vectorEffect="non-scaling-stroke" />
          )))}
        </svg>
      </div>
    </section>
  );
}
