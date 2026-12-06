import { useEffect, useRef, useState } from 'react';
import { gsap, Imagem, Linhas, ScrollTrigger, semMovimento, useAnimacao } from './kit';
import { fotos, type Foto } from './dados';

// Conceito "acordeão": quatro sítios da aldeia em painéis lado a lado (no telemóvel, um por cima do outro).
// Um painel está aberto e os outros ficam como tiras estreitas da mesma fotografia.
// - O scroll abre o painel seguinte à medida que a secção atravessa o ecrã (troca quando passa um quarto da
//   secção e o scroll para; não há nada preso ao scroll nem a segurar a página).
// - Com rato, passar por cima abre esse painel; ao sair volta ao que o scroll indica. No toque, tocar abre.
// - A soma das larguras (ou alturas) é sempre a mesma, por isso abrir um painel nunca empurra a página.
// - A fila tem contain: strict (tamanho fixo), para o abrir e fechar dos painéis não obrigar a recalcular o
//   resto da página.
// - A fotografia de cada painel tem sempre o tamanho do painel aberto e fica centrada: abrir e fechar só
//   corta mais ou menos dela, a imagem nunca é redimensionada (nada de repintar fotografias a meio).
const sitios: { foto: Foto; nome: string; tipo: string }[] = [
  { foto: fotos.igrejaAdro, nome: 'Igreja Matriz', tipo: 'Património' },
  { foto: fotos.largoTarde, nome: 'Largo do Cruzeiro', tipo: 'Centro da aldeia' },
  { foto: fotos.fonte, nome: 'Fonte Grande', tipo: 'Património · 1571' },
  { foto: fotos.ribeiro, nome: 'Ribeiro das Lajes', tipo: 'Património' },
];

export function Aldeia() {
  const ref = useRef<HTMLElement>(null);
  const fila = useRef<HTMLDivElement>(null);
  const [ativo, setAtivo] = useState(0);
  const pelaRoda = useRef(0);      // painel que o scroll indica
  const rato = useRef(false);      // o rato está por cima da fila

  // Tamanho do painel aberto, em píxeis, para a fotografia de cada painel (5 partes em 8, menos os espaços).
  useEffect(() => {
    const el = fila.current!;
    const medir = () => {
      const espaco = parseFloat(getComputedStyle(el).columnGap) || parseFloat(getComputedStyle(el).rowGap) || 0;
      el.style.setProperty('--aberto-l', `${(el.clientWidth - espaco * 3) * 5 / 8}px`);
      el.style.setProperty('--aberto-a', `${(el.clientHeight - espaco * 3) * 5 / 8}px`);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useAnimacao(() => {
    const el = fila.current!;
    // O scroll escolhe o painel: troca só quando passa um limiar, e o rato por cima tem prioridade. A troca
    // espera que o scroll pare (150 ms): abrir um painel recalcula a fila, e assim isso nunca acontece no mesmo
    // fotograma que o scroll (num telemóvel lento, fazer as duas coisas juntas perdia fotogramas).
    let espera = 0;
    ScrollTrigger.create({
      trigger: el, start: 'top 70%', end: 'bottom 30%',
      onUpdate: s => {
        const i = Math.min(sitios.length - 1, Math.floor(s.progress * sitios.length));
        clearTimeout(espera);
        if (i === pelaRoda.current) return;
        espera = window.setTimeout(() => {
          pelaRoda.current = i;
          if (!rato.current) setAtivo(i);
        }, 150);
      },
    });
    if (semMovimento()) return;
    // Entrada (uma vez): os painéis sobem um a um.
    gsap.fromTo(el.children, { yPercent: 8, opacity: 0 }, {
      yPercent: 0, opacity: 1, duration: 1.3, stagger: 0.09, ease: 'expo.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  }, { scope: ref });

  return (
    <section ref={ref} aria-label="O Ladoeiro em fotografias" className="bg-creme pb-24 lg:pb-36">
      <div className="contentor">
        <div className="mb-8 flex items-end justify-between gap-6 lg:mb-12">
          <Linhas as="h2" className="titulo t-grande">O Ladoeiro, <em>de perto.</em></Linhas>
          <p className="caps numeros shrink-0 pb-2 text-terra/80" aria-hidden>
            <span className="inline-block w-[2ch] text-right">{String(ativo + 1).padStart(2, '0')}</span>
            <span className="mx-2 inline-block h-px w-6 translate-y-[-0.25em] bg-ocre align-middle" />
            {String(sitios.length).padStart(2, '0')}
          </p>
        </div>
        <div ref={fila} className="flex h-[min(132vw,36rem)] flex-col gap-2 [contain:strict] md:h-[clamp(18rem,62vh,40rem)] md:flex-row md:gap-3"
          onPointerLeave={e => { if (e.pointerType !== 'mouse') return; rato.current = false; setAtivo(pelaRoda.current); }}>
          {sitios.map((s, i) => {
            const aberto = i === ativo;
            return (
              <button key={s.nome} type="button" aria-pressed={aberto} aria-label={s.nome} data-aberto={aberto || undefined}
                onPointerEnter={e => { if (e.pointerType !== 'mouse') return; rato.current = true; setAtivo(i); }}
                onClick={() => setAtivo(i)}
                className="group relative min-h-0 min-w-0 basis-0 overflow-hidden bg-noite [contain:layout_paint] text-left text-creme transition-[flex-grow] duration-[900ms] ease-(--ease-sai)"
                style={{ flexGrow: aberto ? 5 : 1 }}>
                {/* A fotografia tem o tamanho do painel aberto e fica ao centro do painel. */}
                <span className="absolute left-1/2 top-1/2 block h-[var(--aberto-a,100%)] w-full -translate-x-1/2 -translate-y-1/2 md:h-full md:w-[var(--aberto-l,100%)]">
                  <Imagem foto={s.foto} sizes="(min-width: 768px) 60vw, 70vw"
                    className="h-full w-full object-cover transition-transform duration-[1.4s] ease-(--ease-sai) group-data-aberto:scale-100 scale-110" />
                </span>
                <span className="absolute inset-0 bg-noite/45 transition-opacity duration-700 group-data-aberto:opacity-0 group-hover:opacity-20" aria-hidden />
                <span className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-noite/75 to-transparent opacity-0 transition-opacity duration-700 group-data-aberto:opacity-100" aria-hidden />
                <span className="caps numeros absolute left-4 top-4 text-creme/90 lg:left-5 lg:top-5">{String(i + 1).padStart(2, '0')}</span>
                {/* Fechado: o nome ao alto no computador, deitado no telemóvel. */}
                <span className="caps absolute bottom-1/2 left-14 translate-y-1/2 whitespace-nowrap text-creme/90 transition-opacity duration-500 group-data-aberto:opacity-0 md:bottom-5 md:left-1/2 md:-translate-x-1/2 md:translate-y-0 md:rotate-180 md:[writing-mode:vertical-rl]">
                  {s.nome}
                </span>
                {/* Aberto: nome grande e o tipo por cima. */}
                <span className="absolute inset-x-4 bottom-4 translate-y-3 opacity-0 transition-[opacity,transform] duration-700 ease-(--ease-sai) group-data-aberto:translate-y-0 group-data-aberto:opacity-100 group-data-aberto:delay-300 lg:inset-x-8 lg:bottom-7">
                  <span className="caps block text-ocre">{s.tipo}</span>
                  <span className="titulo t-media mt-2 block whitespace-nowrap">{s.nome}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
