import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play } from 'lucide-react';
import { gsap, Imagem, semMovimento } from './kit';
import type { Foto } from './dados';

// Fita viva: as fotografias da casa passam devagar, sem fim, da direita para a esquerda. O scroll da página
// empurra-a (para baixo acelera para a esquerda, para cima volta para trás), e o dedo, o rato e o trackpad
// agarram-na e atiram-na com impulso. Ao passar o rato por cima ela abranda até parar, para se ver a
// fotografia com calma. Só anda enquanto está no ecrã, e só mexe num transform: o resto da página não sente.
// Nada fica preso ao scroll: a secção passa como as outras.
const VELOCIDADE = 34; // px por segundo, em repouso
const EMPURRAO = 0.55; // quanto da distância do scroll da página passa para a fita

export function FitaViva({ itens, rotulo }: { itens: { foto: Foto; legenda: string }[]; rotulo: string }) {
  const palco = useRef<HTMLDivElement>(null);
  const pista = useRef<HTMLUListElement>(null);
  const [parada, setParada] = useState(false);
  const paradaRef = useRef(false);
  paradaRef.current = parada;

  useEffect(() => {
    const el = palco.current!;
    const ul = pista.current!;
    const quieto = semMovimento();
    let x = 0;          // deslocamento atual (px, negativo = para a esquerda)
    let volta = 1;      // largura de uma volta (um conjunto de fotografias + o espaço até ao seguinte)
    let v = VELOCIDADE; // velocidade atual (px/s, positiva = para a esquerda)
    let ritmo = 1;      // 1 = anda, 0 = parada (por cima do rato, a meio de um toque, botão de pausa)
    let extra = 0;      // empurrão do scroll da página ainda por gastar (px)
    let ultimoY = scrollY;
    let aVer = false;
    let porCima = false;

    const medir = () => {
      const lis = ul.children as HTMLCollectionOf<HTMLElement>;
      const metade = lis.length / 2;
      volta = Math.max(1, lis[metade].offsetLeft - lis[0].offsetLeft);
    };
    const pintar = () => {
      x = ((x % volta) - volta) % volta; // sempre em ]-volta, 0]
      ul.style.transform = `translate3d(${x}px,0,0)`;
    };

    // Arrastar: com o rato e com o dedo. No toque, o gesto vertical continua a ser do navegador (touch-action: pan-y);
    // só os gestos de lado chegam aqui.
    let id = -1, ultimoX = 0, ultimoT = 0, arrastou = false, x0 = 0;
    const baixo = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      id = e.pointerId; ultimoX = x0 = e.clientX; ultimoT = performance.now(); arrastou = false;
      v = 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - ultimoX;
      if (!arrastou && Math.abs(e.clientX - x0) > 6) {
        arrastou = true;
        ul.setPointerCapture(id);
        el.classList.add('a-arrastar');
      }
      if (!arrastou) return;
      const t = performance.now();
      const dt = Math.max(1, t - ultimoT);
      x += dx;
      v = -(dx / dt) * 1000 * 0.9; // impulso ao largar
      ultimoX = e.clientX; ultimoT = t;
      pintar();
    };
    const cima = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      el.classList.remove('a-arrastar');
      if (performance.now() - ultimoT > 90) v = 0; // largou parado: não atira
      if (e.type === 'pointercancel') arrastou = false;
    };
    const clique = (e: MouseEvent) => { if (arrastou) { e.preventDefault(); e.stopPropagation(); arrastou = false; } };

    // Trackpad e roda na horizontal: movem a fita (e não a página nem o "voltar atrás" do navegador).
    // Os gestos de cima para baixo seguem para a página, e daí para a fita pelo empurrão.
    const roda = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); e.stopPropagation();
      x -= e.deltaX; v = 0;
      pintar();
    };

    const entra = (e: PointerEvent) => { if (e.pointerType === 'mouse') porCima = true; };
    const sai = (e: PointerEvent) => { if (e.pointerType === 'mouse') porCima = false; };
    const foco = () => { porCima = true; };
    const semFoco = () => { porCima = el.matches(':hover'); };
    const aoScroll = () => {
      const y = scrollY;
      if (aVer && !quieto) extra += (y - ultimoY) * EMPURRAO;
      ultimoY = y;
    };

    const tique = (_t: number, dtMs: number) => {
      const dt = Math.min(dtMs, 64) / 1000;
      if (id === -1 || !arrastou) {
        const parar = quieto || porCima || paradaRef.current || id !== -1;
        ritmo += ((parar ? 0 : 1) - ritmo) * Math.min(1, dt * 3);
        // O impulso de um arrasto apaga-se aos poucos até à velocidade de repouso.
        const repouso = VELOCIDADE * ritmo;
        v += (repouso - v) * Math.min(1, dt * (Math.abs(v) > VELOCIDADE * 1.5 ? 2.2 : 4));
        const gasto = extra * Math.min(1, dt * 6);
        extra -= gasto;
        x -= v * dt + gasto;
        pintar();
      }
    };

    const ligar = (sim: boolean) => {
      if (sim === aVer) return;
      aVer = sim;
      ultimoY = scrollY;
      if (sim) gsap.ticker.add(tique); else { gsap.ticker.remove(tique); extra = 0; }
    };
    const io = new IntersectionObserver(([e]) => ligar(e.isIntersecting), { rootMargin: '80px 0px' });
    const ro = new ResizeObserver(() => { medir(); pintar(); });

    medir(); pintar();
    io.observe(el); ro.observe(ul);
    addEventListener('scroll', aoScroll, { passive: true });
    ul.addEventListener('pointerdown', baixo);
    ul.addEventListener('pointermove', move);
    ul.addEventListener('pointerup', cima);
    ul.addEventListener('pointercancel', cima);
    ul.addEventListener('click', clique, true);
    ul.addEventListener('wheel', roda, { passive: false });
    el.addEventListener('pointerenter', entra);
    el.addEventListener('pointerleave', sai);
    el.addEventListener('focusin', foco);
    el.addEventListener('focusout', semFoco);
    return () => {
      ligar(false);
      io.disconnect(); ro.disconnect();
      removeEventListener('scroll', aoScroll);
      ul.removeEventListener('pointerdown', baixo);
      ul.removeEventListener('pointermove', move);
      ul.removeEventListener('pointerup', cima);
      ul.removeEventListener('pointercancel', cima);
      ul.removeEventListener('click', clique, true);
      ul.removeEventListener('wheel', roda);
      el.removeEventListener('pointerenter', entra);
      el.removeEventListener('pointerleave', sai);
      el.removeEventListener('focusin', foco);
      el.removeEventListener('focusout', semFoco);
    };
  }, []);

  // Duas voltas seguidas: quando a primeira sai pela esquerda, a segunda já está no lugar dela.
  // A cópia não conta para leitores de ecrã nem para o teclado.
  const volta = (copia: boolean) => itens.map(({ foto, legenda }) => (
    <li key={(copia ? 'c-' : '') + foto.nome} inert={copia} aria-hidden={copia || undefined}
      className={`fita-alto group relative shrink-0 ${foto.a > foto.l ? 'aspect-[3/4]' : 'aspect-[4/3]'}`}>
      <Link to="/casa" draggable={false} aria-label={`${legenda}: ${foto.alt}. Ver todas as fotografias da casa`} className="block h-full w-full overflow-hidden rounded-[2px] bg-palha">
        <Imagem foto={foto} sizes="(min-width: 1024px) 40vw, (min-width: 640px) 55vw, 70vw"
          className="h-full w-full object-cover transition-transform duration-[1.2s] ease-[var(--ease-sai)] [@media(hover:hover)]:group-hover:scale-[1.04]" />
      </Link>
      <span className="caps absolute -bottom-7 left-0 text-[0.68rem] text-terra/70">{legenda}</span>
    </li>
  ));

  return (
    <div>
      <div ref={palco} className="fita-viva overflow-hidden pb-9">
        <ul ref={pista} aria-label={rotulo} onDragStart={e => e.preventDefault()}
          className="flex w-max gap-4 pl-4 will-change-transform [touch-action:pan-y] sm:gap-6 sm:pl-6 lg:gap-8 lg:pl-8 [&>li]:mr-0">
          {volta(false)}
          {volta(true)}
        </ul>
      </div>
      <div className="contentor mt-5 flex items-center justify-between gap-6">
        <p className="caps flex items-center gap-3 text-[0.68rem] text-terra/65">
          <span className="fita-maos" aria-hidden>←&nbsp;→</span>
          <span className="[@media(pointer:fine)]:hidden">Deslize para o lado</span>
          <span className="hidden [@media(pointer:fine)]:inline">Arraste para o lado</span>
        </p>
        <button type="button" onClick={() => setParada(p => !p)} aria-pressed={parada}
          className="caps flex items-center gap-2 text-[0.68rem] text-terra/75 hover:text-musgo">
          {parada ? <Play size={14} strokeWidth={1.5} aria-hidden /> : <Pause size={14} strokeWidth={1.5} aria-hidden />}
          {parada ? 'Continuar' : 'Pausa'}
        </button>
      </div>
    </div>
  );
}
