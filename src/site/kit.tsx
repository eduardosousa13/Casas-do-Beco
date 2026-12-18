import { useEffect, useRef, useState, useSyncExternalStore, type ElementType, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { ArrowRight } from 'lucide-react';
import { fontes, type Foto } from './dados';
import './traco';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
// No telemóvel a barra do navegador encolhe e cresce ao fazer scroll; isso não deve recalcular as animações.
ScrollTrigger.config({ ignoreMobileResize: true });
export { gsap, ScrollTrigger };

// Sem movimento: preferência do sistema, ou ?estatico no endereço (para rever o estado final).
const estatico = typeof location !== 'undefined' && new URLSearchParams(location.search).has('estatico');
export const semMovimento = () => estatico || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
// O mesmo, para usar no que se desenha: na build (pré-render) e no primeiro desenho do navegador vale "com
// movimento", para o HTML gerado e o do React coincidirem; logo a seguir passa ao valor real.
const assinarMovimento = (f: () => void) => {
  const m = matchMedia('(prefers-reduced-motion: reduce)');
  m.addEventListener('change', f);
  return () => m.removeEventListener('change', f);
};
export const useSemMovimento = () => useSyncExternalStore(assinarMovimento, semMovimento, () => false);

// Computador com rato: só aqui há secções presas e scroll horizontal. No telemóvel tudo corre em fluxo normal.
export const GRANDE = '(min-width: 1024px) and (pointer: fine)';
// Telemóvel, ao alto ou deitado: a hero não fica presa e o logótipo sobe com a pintura (scroll nativo, sem
// animação ligada ao dedo). Igual à variante telefone: em index.css.
export const TELEFONE = '(max-width: 767px), (max-height: 500px)';
export function useGrande() {
  const [g, setG] = useState(() => matchMedia(GRANDE).matches && !semMovimento());
  useEffect(() => {
    const m = matchMedia(GRANDE);
    const f = () => setG(m.matches && !semMovimento());
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return g;
}

// A abertura (o logótipo a desenhar-se no index.html) só existe na primeira visita à página inicial.
// Quem anima a seguir a ela espera por este sinal.
export function aposAbertura(f: () => void) {
  const estado = document.documentElement.dataset.abertura;
  if (estado !== 'a') { f(); return () => {}; }
  addEventListener('cdb:abertura', f, { once: true });
  return () => removeEventListener('cdb:abertura', f);
}

// useGSAP que, durante a abertura, não prepara tudo de uma vez. Debaixo da abertura a página não se vê nem
// faz scroll, mas preparar ali todas as animações juntas (SplitText, ScrollTrigger) prendia um telemóvel fraco
// quase um segundo e o desenho do logótipo parava a meio. Assim cada componente prepara as suas numa tarefa
// à parte, com um fotograma livre entre elas; se a abertura fechar antes (clique, tecla), o que faltar
// prepara-se logo. Fora da abertura corre de imediato, como o useGSAP.
const fila = new Set<() => void>();
let aCorrer = false;
const proxima = () => requestAnimationFrame(() => setTimeout(correr));
function correr() {
  const f = fila.values().next().value;
  if (!f) { aCorrer = false; ScrollTrigger.refresh(); return; }
  fila.delete(f); f(); proxima();
}
if (typeof window !== 'undefined') addEventListener('cdb:abertura', () => { fila.forEach(f => { fila.delete(f); f(); }); }, { once: true });

type Preparar = (ctx: gsap.Context, seguro?: <T extends Function>(f: T) => T) => unknown;
export function useAnimacao(preparar: Preparar, opcoes?: { scope?: { current: unknown }; dependencies?: unknown[] }) {
  return useGSAP((ctx: gsap.Context, seguro?: <T extends Function>(f: T) => T) => {
    if (document.documentElement.dataset.abertura !== 'a') return preparar(ctx, seguro);
    const f = () => { ctx.add(() => preparar(ctx, seguro)); };
    fila.add(f);
    if (!aCorrer) { aCorrer = true; proxima(); }
    return () => { fila.delete(f); };
  }, opcoes);
}

// Texto que sobe linha a linha por trás de uma máscara quando entra no ecrã.
export function Linhas({ as: T = 'p', className = '', children, atraso = 0, imediato = false }: { as?: ElementType; className?: string; children: ReactNode; atraso?: number; imediato?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useAnimacao(() => {
    if (semMovimento() || !ref.current) return;
    const el = ref.current;
    SplitText.create(el, {
      type: 'lines', mask: 'lines', linesClass: 'linha-mascara', autoSplit: true,
      onSplit: self => {
        const t = gsap.from(self.lines, {
          yPercent: 110, duration: 1.2, stagger: 0.08, delay: atraso, ease: 'expo.out',
          ...(imediato ? {} : { scrollTrigger: { trigger: el, start: 'top 88%', once: true } }),
        });
        el.dataset.dividido = '';
        return t;
      },
    });
  }, { scope: ref });
  return <T ref={ref} data-linhas className={className}>{children}</T>;
}

// Parágrafo que ganha cor palavra a palavra à medida que se lê (o efeito do Hotel Odisej).
export function Acende({ as: T = 'p', className = '', children }: { as?: ElementType; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useAnimacao(() => {
    if (semMovimento() || !ref.current) return;
    const el = ref.current;
    SplitText.create(el, {
      type: 'words', autoSplit: true,
      onSplit: self => {
        const t = gsap.fromTo(self.words, { opacity: 0.16 }, {
          opacity: 1, stagger: 0.1, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 65%', scrub: 0.6 },
        });
        el.dataset.dividido = '';
        return t;
      },
    });
  }, { scope: ref });
  return <T ref={ref} data-acende className={className}>{children}</T>;
}

// Fotografia com AVIF e JPEG nos dois tamanhos.
export function Imagem({ foto, sizes = '100vw', className = '', prioridade = false, style, carregou }: { foto: Foto; sizes?: string; className?: string; prioridade?: boolean; style?: React.CSSProperties; carregou?: () => void }) {
  const s = fontes(foto);
  return (
    <picture>
      <source type="image/avif" srcSet={s.avif} sizes={sizes} />
      <img src={s.src} srcSet={s.jpg} sizes={sizes} alt={foto.alt} width={foto.l} height={foto.a}
        loading={prioridade ? 'eager' : 'lazy'} fetchPriority={prioridade ? 'high' : undefined} decoding="async"
        className={className} style={{ objectPosition: foto.posicao, ...style }} onLoad={carregou} onError={carregou} />
    </picture>
  );
}

// Entrada das fotografias: a moldura já está no sítio e a fotografia aparece dentro dela, a ganhar
// opacidade enquanto se aproxima de 106% para o tamanho final. Só opacidade e escala (feitas pela placa
// gráfica, sem redesenhar a foto), arranca no primeiro píxel visível, espera que a imagem tenha
// descarregado e, com scroll muito rápido, aparece logo inteira.
// `alvos`: o que aparece (a <img> ou uma camada à volta dela); `escala`: o tamanho final.
const RAPIDO = 2500; // px/s
export function entrarFotos(alvos: HTMLElement[], { escala = 1, intervalo = 0 } = {}) {
  alvos.forEach((alvo, i) => {
    const img = alvo instanceof HTMLImageElement ? alvo : alvo.querySelector('img');
    gsap.set(alvo, { opacity: 0, scale: escala * 1.06 });
    ScrollTrigger.create({
      trigger: alvo.closest('[data-revela]') ?? alvo.parentElement ?? alvo, start: 'top bottom', once: true,
      onEnter: self => {
        if (Math.abs(self.getVelocity()) > RAPIDO) { gsap.set(alvo, { opacity: 1, scale: escala }); return; }
        const ir = () => gsap.to(alvo, { opacity: 1, scale: escala, duration: 0.8, ease: 'power2.out', delay: i * intervalo });
        if (!img || img.complete) ir();
        else { img.addEventListener('load', ir, { once: true }); img.addEventListener('error', ir, { once: true }); }
      },
    });
  });
}

// Fotografia que aparece ao entrar (entrarFotos) e desliza devagar dentro da moldura.
export function Revela({ foto, className = '', sizes, paralaxe = true }: { foto: Foto; className?: string; sizes?: string; paralaxe?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useAnimacao(() => {
    if (semMovimento() || !ref.current) return;
    const img = ref.current.querySelector('img')!;
    entrarFotos([img], { escala: paralaxe ? 1.1 : 1 });
    if (paralaxe) gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true } });
  }, { scope: ref });
  return (
    <div ref={ref} data-revela className={`relative overflow-hidden bg-palha ${className}`}>
      <Imagem foto={foto} sizes={sizes} className="absolute inset-0 h-full w-full object-cover" />
    </div>
  );
}

// Desenho a traço que se desenha com o scroll (cada <path>, <line>, <circle>… do SVG filho).
// Ao chegar ao fim fica o desenho completo; sem movimento aparece já desenhado.
export function Desenho({ children, className = '', viewBox, inicio = 'top 85%', fim = 'bottom 45%', titulo, esticar = false }: { children: ReactNode; className?: string; viewBox: string; inicio?: string; fim?: string; titulo?: string; esticar?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  useAnimacao(() => {
    if (semMovimento() || !ref.current) return;
    const tracos = ref.current.querySelectorAll('path, line, circle, ellipse, polyline, rect');
    gsap.fromTo(tracos, { traco: '0%' }, {
      traco: '100%', ease: 'none', stagger: 0.12,
      scrollTrigger: { trigger: ref.current, start: inicio, end: fim, scrub: 0.8 },
    });
    ref.current.dataset.pronto = '';
  }, { scope: ref });
  return (
    <svg ref={ref} data-desenho viewBox={viewBox} preserveAspectRatio={esticar ? 'none' : undefined} className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
      role={titulo ? 'img' : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      {children}
    </svg>
  );
}

// Ligação entre páginas. A principal (uma por ecrã) é um botão de moldura fina; as outras são
// ligações editoriais, em itálico com um traço por baixo (estilos .botao e .ligacao no index.css).
export function Ligacao({ para, children, claro = false, principal = false, className = '' }: { para: string; children: ReactNode; claro?: boolean; principal?: boolean; className?: string }) {
  if (principal) {
    return (
      <Link to={para} className={`botao ${claro ? 'botao-claro' : ''} ${className}`}>
        {children} <ArrowRight size={16} strokeWidth={1.5} aria-hidden />
      </Link>
    );
  }
  return (
    <Link to={para} className={`ligacao ${claro ? 'text-creme' : 'text-musgo'} ${className}`}>
      {children} <ArrowRight size={18} strokeWidth={1.4} aria-hidden />
    </Link>
  );
}

// Lugar guardado para uma fotografia que ainda não existe: só o nome, sem aviso de que falta.
export function FotoPorFazer({ nome, className = '', escuro = false }: { nome: string; className?: string; escuro?: boolean }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-2 rounded-[2px] border border-dashed p-6 text-center ${escuro ? 'border-creme/40 text-creme' : 'border-terra/35 text-terra'} ${className}`}>
      <span className="titulo t-pequena"><em>{nome}</em></span>
    </div>
  );
}

// Scroll suave com a roda e o trackpad (no toque fica o nativo do telemóvel). Corre no relógio do GSAP
// para os ScrollTrigger acompanharem cada fotograma.
// No toque o Lenis não suaviza nada, mas corria a cada fotograma e voltava a avisar o ScrollTrigger de
// cada scroll (que já o ouve sozinho); por isso só se liga com rato ou trackpad.
let lenis: Lenis | null = null;
export function ligarScrollSuave() {
  if (semMovimento() || !matchMedia('(pointer: fine)').matches) return () => {};
  const l = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
  l.on('scroll', ScrollTrigger.update);
  const tique = (t: number) => l.raf(t * 1000);
  gsap.ticker.add(tique);
  gsap.ticker.lagSmoothing(0);
  lenis = l;
  return () => { gsap.ticker.remove(tique); l.destroy(); lenis = null; };
}

// Parar o scroll da página por trás de um menu ou de uma fotografia aberta.
export function prenderScroll(sim: boolean) {
  document.documentElement.style.overflow = sim ? 'hidden' : '';
  if (sim) lenis?.stop(); else lenis?.start();
}

// Ir para um ponto da página (topo, âncora), suave ou de imediato.
export function irPara(alvo: number | HTMLElement, suave = false) {
  // Uma âncora respeita a sua margem (scroll-mt-*), para não ficar debaixo do cabeçalho.
  const top = typeof alvo === 'number' ? alvo
    : Math.max(0, alvo.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(alvo).scrollMarginTop) || 0));
  if (lenis) { lenis.scrollTo(top, { immediate: !suave, force: true, duration: suave ? 1.4 : undefined }); return; }
  window.scrollTo({ top, behavior: (suave && !semMovimento() ? 'smooth' : 'instant') as ScrollBehavior });
}

export const paraOTopo = () => irPara(0);
