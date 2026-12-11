import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTopo } from '../Estrutura';
import { gsap, Imagem, Ligacao, Linhas, prenderScroll, semMovimento, useAnimacao } from '../kit';
import { fotos, type Foto } from '../dados';

// A fachada abre a página em ecrã inteiro (como nas Tradições); por baixo, a casa por dentro, pela ordem de uma
// visita: entrada e cozinha, o quarto, a escada e a janela, a casa de banho e um detalhe. Sem legendas.
const galeria: Foto[] = [fotos.entrada, fotos.cozinha, fotos.quarto, fotos.escada, fotos.janela, fotos.banho, fotos.placa];

export default function Casa() {
  useTopo('escuro');
  const [aberta, setAberta] = useState<number | null>(null);
  const topo = useRef<HTMLElement>(null);
  const ref = useRef<HTMLDivElement>(null);

  useAnimacao(() => {
    if (semMovimento()) return;
    const el = topo.current!;
    gsap.fromTo(el.querySelector('[data-fundo]'), { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'expo.out' });
    gsap.to(el.querySelector('[data-fundo]'), { yPercent: 12, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } });
  }, { scope: topo });

  useAnimacao(() => {
    if (semMovimento()) return;
    // Cada fotografia abre como uma cortina ao entrar no ecrã (as da mesma fila uma a seguir à outra).
    gsap.utils.toArray<HTMLElement>('[data-fila]').forEach(fila => {
      const caixas = fila.querySelectorAll('[data-cortina]');
      const st = { trigger: fila, start: 'top 88%', once: true };
      gsap.fromTo(caixas, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.inOut', stagger: 0.12, scrollTrigger: st });
      gsap.fromTo(fila.querySelectorAll('[data-cortina] img'), { scale: 1.2 }, { scale: 1, duration: 1.8, ease: 'expo.out', stagger: 0.12, scrollTrigger: st });
    });
  }, { scope: ref });

  // Uma fotografia da galeria: botão que a abre em grande. `caixa` dá o formato (e a altura nas filas).
  const foto = (i: number, caixa: string, sizes: string) => (
    <button type="button" onClick={() => setAberta(i)} className={`group block w-full text-left ${caixa}`}>
      <span data-cortina className="relative block h-full w-full overflow-hidden rounded-[2px] bg-palha">
        <Imagem foto={galeria[i]} sizes={sizes} className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-(--ease-sai) group-hover:scale-[1.04]" />
      </span>
    </button>
  );

  return (
    <>
      <section ref={topo} className="relative h-dvh min-h-[min(34rem,100dvh)] overflow-hidden bg-noite text-creme">
        <div data-fundo className="absolute inset-0">
          <Imagem foto={fotos.fachada} prioridade sizes="(max-aspect-ratio: 5/4) 125vh, 100vw" className="h-full w-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(38_50_31/0.85),rgb(38_50_31/0.15)_60%,rgb(38_50_31/0.45))]" />
        <div className="contentor relative flex h-full flex-col justify-end pb-14 lg:pb-20">
          <Linhas as="h1" imediato className="titulo t-gigante max-w-[12ch]">A casa <em>do Beco</em></Linhas>
          <p className="corrido mt-6 text-creme/90">Entrada, cozinha, quarto e casa de banho, numa rua sossegada da aldeia.</p>
        </div>
      </section>

      <div ref={ref} className="bg-linho pb-32 pt-24 lg:pb-44 lg:pt-36">
        <div className="contentor flex flex-col gap-3 sm:gap-4 lg:gap-5">
          {/* Fila 1: o texto e as duas primeiras divisões. */}
          <div data-fila className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-5">
            <div className="col-span-2 pb-10 lg:col-span-1 lg:pb-2 lg:pr-8">
              <p className="rotulo text-oliva">Por dentro</p>
              <Linhas as="h2" className="titulo t-grande mt-6">Da porta <em>ao quarto.</em></Linhas>
              <p className="mt-6 max-w-[34ch] text-terra/80">Toque numa fotografia para a ver maior.</p>
            </div>
            {foto(0, 'aspect-[3/4]', '(min-width: 1024px) 30vw, 50vw')}
            {foto(1, 'aspect-[3/4]', '(min-width: 1024px) 30vw, 50vw')}
          </div>

          {/* Fila 2: o quarto, a toda a largura. */}
          <div data-fila>{foto(2, 'aspect-[16/10] sm:aspect-[1871/840]', '100vw')}</div>

          {/* Fila 3: escada e janela (altas) com a casa de banho e o detalhe, todas da mesma altura a partir do
              tablet; no telemóvel ficam duas a duas. */}
          <div data-fila className="grid grid-cols-2 gap-3 sm:aspect-[12/5] sm:grid-cols-[9fr_9fr_15fr_15fr] sm:gap-4 lg:gap-5">
            {foto(3, 'aspect-[9/16] sm:aspect-auto sm:h-full', '(min-width: 640px) 20vw, 50vw')}
            {foto(4, 'aspect-[9/16] sm:aspect-auto sm:h-full', '(min-width: 640px) 20vw, 50vw')}
            {foto(5, 'aspect-[3/4] sm:aspect-auto sm:h-full', '(min-width: 640px) 32vw, 50vw')}
            {foto(6, 'aspect-[3/4] sm:aspect-auto sm:h-full', '(min-width: 640px) 32vw, 50vw')}
          </div>

          <div className="mt-20 flex flex-wrap items-end justify-between gap-8 border-t border-terra/15 pt-10 lg:mt-28">
            <p className="titulo t-media max-w-[18ch]">Gostou? <em>Escolha as datas.</em></p>
            <Ligacao para="/reservas" principal>Reservar</Ligacao>
          </div>
        </div>
      </div>
      <Visor itens={galeria} indice={aberta} mudar={setAberta} />
    </>
  );
}

function Visor({ itens, indice, mudar }: { itens: Foto[]; indice: number | null; mudar: (i: number | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (indice !== null && !d.open) { d.showModal(); prenderScroll(true); }
    if (indice === null && d.open) d.close();
  }, [indice]);
  useEffect(() => {
    if (indice === null) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') mudar((indice + 1) % itens.length);
      if (e.key === 'ArrowLeft') mudar((indice - 1 + itens.length) % itens.length);
    };
    addEventListener('keydown', tecla);
    return () => removeEventListener('keydown', tecla);
  }, [indice, itens.length, mudar]);

  const atual = indice === null ? null : itens[indice];
  const [carregada, setCarregada] = useState<string | null>(null);
  return (
    <dialog ref={ref} aria-label="Fotografia ampliada" data-lenis-prevent onClose={() => { prenderScroll(false); mudar(null); }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-noite/95 p-0 text-creme backdrop:bg-noite/70">
      {atual && (
        <div className="grid h-full grid-rows-[auto_1fr_auto]">
          <div className="contentor flex h-[4.5rem] items-center justify-between">
            <span className="numeros text-sm text-creme/75">{indice! + 1} / {itens.length}</span>
            <button type="button" onClick={() => mudar(null)} className="flex items-center gap-2 py-3"><X size={22} strokeWidth={1.4} aria-hidden /> Fechar</button>
          </div>
          <div className="relative min-h-0 px-4 sm:px-20">
            {/* Enquanto a fotografia grande chega, um círculo discreto no meio (só aparece se demorar mais de um quarto de segundo). */}
            {carregada !== atual.nome && (
              <div role="status" className="pointer-events-none absolute inset-0 grid place-items-center">
                <span className="a-carregar" aria-hidden /><span className="sr-only">A carregar a fotografia</span>
              </div>
            )}
            <Imagem key={atual.nome} foto={atual} sizes="100vw" carregou={() => setCarregada(atual.nome)}
              className={`mx-auto h-full w-auto max-w-full object-contain transition-opacity duration-300 ${carregada === atual.nome ? 'opacity-100' : 'opacity-0'}`} />
            <button type="button" onClick={() => mudar((indice! - 1 + itens.length) % itens.length)} aria-label="Fotografia anterior"
              className="absolute left-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center border border-creme/30 bg-noite/40 hover:bg-creme/15 sm:left-6"><ChevronLeft aria-hidden /></button>
            <button type="button" onClick={() => mudar((indice! + 1) % itens.length)} aria-label="Fotografia seguinte"
              className="absolute right-2 top-1/2 grid size-12 -translate-y-1/2 place-items-center border border-creme/30 bg-noite/40 hover:bg-creme/15 sm:right-6"><ChevronRight aria-hidden /></button>
          </div>
          <div className="h-6 sm:h-10" />
        </div>
      )}
    </dialog>
  );
}
