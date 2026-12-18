import { useEffect, useRef } from 'react';
import { gsap, Imagem, semMovimento, useAnimacao } from './kit';
import { fotos } from './dados';

// A casa por fora, logo a seguir ao Como chegar, a ecrã inteiro.
// Ao chegar, primeiro desenha-se a janela de portadas verdes, a traço verde no fundo creme (sem fotografia);
// quando a janela está toda desenhada, a fotografia revela-se como numa câmara escura: o véu creme por cima
// dela desvanece enquanto a imagem (com o desenho, que fica sempre em cima da janela) assenta, a afastar-se de
// um pouco perto (centrada na janela) para o tamanho normal; o traço apaga-se a meio.
// - Tudo vai com o scroll (scrub), sem prender a página: scroll rápido ou para trás só avança ou recua o desenho.
// - A fotografia e o desenho estão no mesmo "palco", do tamanho exato da fotografia (1402 × 1122) e com o mesmo
//   sistema de coordenadas: o desenho fica sempre em cima da janela, em qualquer ecrã. O palco cobre o ecrã
//   (como object-fit: cover) e encosta-se de forma a deixar a janela à vista (ponto focal), sem sair da fotografia.
const L = 1402, A = 1122;
// Enquadramento: na horizontal ao centro entre a porta (x 337) e a janela (x 662), para no telemóvel ao alto
// caberem as duas; na vertical o mais em baixo possível (para se ver a porta inteira) sem a janela ficar por
// baixo do cabeçalho.
const FOCO_X = 500, JANELA_TOPO = 188, FOLGA = 28;

// Janela em coordenadas da fotografia (medidas na própria imagem), desenhada como os outros desenhos do site
// (capela, melancia): poucas secções, cada uma um só traço, que se desenham uma a seguir à outra, pela ordem
// em que se constrói a janela.
const PAINEIS = [{ x1: 600, x2: 655, f1: 589, f2: 662 }, { x1: 675, x2: 726, f1: 667, f2: 737 }];
const P_Y1 = 201, P_Y2 = 331, F_Y1 = 191, F_Y2 = 342;
const N_REGUAS = 21;
const REGUAS = Array.from({ length: N_REGUAS }, (_, i) => +(P_Y1 + ((i + 1) * (P_Y2 - P_Y1)) / (N_REGUAS + 1)).toFixed(1));
// Almofada das réguas com as esquadrias (do canto da folha ao canto da almofada).
const almofada = ({ x1, x2, f1, f2 }: typeof PAINEIS[number]) =>
  `M${x1} ${P_Y1}H${x2}V${P_Y2}H${x1}Z M${f1} ${F_Y1}L${x1} ${P_Y1} M${f2} ${F_Y1}L${x2} ${P_Y1} M${f1} ${F_Y2}L${x1} ${P_Y2} M${f2} ${F_Y2}L${x2} ${P_Y2}`;
// Réguas de cima para baixo, em zigue-zague, como se faz à mão.
const reguas = ({ x1, x2 }: typeof PAINEIS[number]) => REGUAS.map((y, i) => (i % 2 ? `M${x2} ${y}H${x1}` : `M${x1} ${y}H${x2}`)).join(' ');
const SECCOES = [
  'M582 345H747V352H582Z',                              // parapeito
  'M584 345V188H740V345',                               // aro
  'M664.5 190V344',                                     // junta das duas folhas
  `M${PAINEIS[0].f1} ${F_Y2}V${F_Y1}H${PAINEIS[0].f2}V${F_Y2}Z`, // folha esquerda
  `M${PAINEIS[1].f2} ${F_Y2}V${F_Y1}H${PAINEIS[1].f1}V${F_Y2}Z`, // folha direita
  almofada(PAINEIS[0]),
  almofada(PAINEIS[1]),
  reguas(PAINEIS[0]),
  reguas(PAINEIS[1]),
  // Ferragens: dobradiças, fecho do meio e os dois ferrolhos de baixo.
  'M586 207V221 M586 312V329 M738.5 207V219 M738.5 265V277 M738.5 311V322 M660 269H669 M624 335H627 M702 336H705',
];
// Aproximação inicial, centrada na janela (em % do palco).
const PERTO = 1.12;
const ORIGEM = `${((664 / L) * 100).toFixed(2)}% ${((268 / A) * 100).toFixed(2)}%`;

export function Janela() {
  const ref = useRef<HTMLElement>(null);
  const palco = useRef<HTMLDivElement>(null);

  // Palco a cobrir o ecrã com a janela à vista.
  useEffect(() => {
    const s = ref.current!, p = palco.current!;
    const medir = () => {
      const W = s.clientWidth, H = s.clientHeight;
      const k = Math.max(W / L, H / A), w = L * k, h = A * k;
      const cabecalho = document.querySelector('header')?.offsetHeight ?? 64;
      const x = Math.min(0, Math.max(W - w, W / 2 - FOCO_X * k));
      const y = Math.min(0, Math.max(H - h, cabecalho + FOLGA - JANELA_TOPO * k));
      Object.assign(p.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, right: 'auto', bottom: 'auto' });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(s);
    // Descodificar a fotografia com antecedência (ecrã e meio antes): descodificá-la só quando o círculo a
    // revela custava 130–170 ms nesse fotograma e podia dar um soluço a meio do scroll.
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
        const desenho = q("[data-desenho]")[0] as unknown as SVGElement;
    if (semMovimento()) {
      gsap.set(q('[data-veu]'), { opacity: 0 });
      gsap.set(desenho, { opacity: 0 });
      desenho.dataset.pronto = '';
      return;
    }
    desenho.dataset.pronto = '';

    // Do momento em que a janela entra no ecrã até a secção chegar quase ao topo. Como no Desenho do kit:
    // plugin traco, uma secção de cada vez (stagger), scrub 0,8.
    const tl = gsap.timeline({
      scrollTrigger: { trigger: q('[data-alvo]')[0], start: 'top 92%', endTrigger: el, end: 'top 12%', scrub: 0.8 },
    });
    tl.fromTo(q('[data-desenho] path'), { traco: '0%' }, { traco: '100%', ease: 'none', duration: 0.5, stagger: 0.16 }, 0);
    const desenhada = tl.duration();
    // Janela desenhada: o véu desvanece, a imagem assenta e o traço apaga-se a meio.
    tl.to(q('[data-veu]'), { opacity: 0, duration: 0.9, ease: 'sine.inOut' }, desenhada + 0.05)
      .to(desenho, { opacity: 0, duration: 0.45, ease: 'none' }, desenhada + 0.4);
    // A aproximação acompanha o desenho todo e assenta com o véu (desenho e fotografia mexem-se juntos).
    gsap.set(palco.current, { transformOrigin: ORIGEM });
    tl.fromTo(palco.current, { scale: PERTO }, { scale: 1, duration: tl.duration(), ease: 'power2.inOut' }, 0);
  }, { scope: ref });

  return (
    <section ref={ref} aria-label="A casa por fora" className="relative h-dvh min-h-[20rem] overflow-hidden bg-creme">
      <div ref={palco} className="absolute inset-0">
        <div data-janela-foto className="absolute inset-0">
          <Imagem foto={fotos.fachadaFrente} sizes="(min-aspect-ratio: 1402/1122) 100vw, 125vh"
            className="h-full w-full object-cover" style={{ objectPosition: '47% 24%' }} />
        </div>
        {/* Véu creme por cima da fotografia. */}
        <div data-veu className="absolute inset-0 bg-creme" aria-hidden />
        {/* Zona da janela: é ela que dá início ao desenho quando entra no ecrã. */}
        <div data-alvo className="pointer-events-none absolute" aria-hidden
          style={{ left: `${(582 / L) * 100}%`, top: `${(188 / A) * 100}%`, width: `${(165 / L) * 100}%`, height: `${(164 / A) * 100}%` }} />
        <svg data-desenho viewBox={`0 0 ${L} ${A}`} className="absolute inset-0 h-full w-full text-musgo" fill="none" stroke="currentColor"
          strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {SECCOES.map(d => <path key={d} d={d} />)}
        </svg>
      </div>
    </section>
  );
}
