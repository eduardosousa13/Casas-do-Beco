import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTopo } from '../Estrutura';
import { FaixaComoChegar } from '../ComoChegar';
import { Aldeia } from '../Aldeia';
import { FitaViva } from '../Fita';
import { Janela } from '../Janela';
import { BrasaoDesenhado, PinoCasa } from '../Marca';
import { Capela, Linha, Estandarte, FatiasMelancia } from '../desenhos';
import { Acende, GRANDE, gsap, ScrollTrigger, TELEFONE, Imagem, Ligacao, Linhas, Revela, semMovimento, useAnimacao } from '../kit';
import { fotos, pontos } from '../dados';

export default function Inicio() {
  useTopo('escuro');
  return (
    <>
      <Capa />
      <Manifesto />
      <Aldeia />
      <FaixaComoChegar />
      <Janela />
      <ACasa />
      <OMapa />
      <AsTradicoes />
      <Reservar />
    </>
  );
}

// A hero: a pintura completamente parada (sem zoom, sem véu, sem quadro, em todos os dispositivos) e o logótipo
// grande, que é o link do cabeçalho (LogoVoo, em Estrutura.tsx), a voar para o lugar do emblema do topo.
// No computador e no tablet a hero fica presa 80% do ecrã (h-[180dvh] com o interior sticky) enquanto o logótipo
// voa, e depois sobe; no telemóvel sobe logo com a página. Em ambos, a pintura só se mexe porque a página sobe.
function Capa() {
  const ref = useRef<HTMLElement>(null);
  // A altura do ecrã fica presa em píxeis quando a página abre (no :root, porque o logótipo fixo do cabeçalho
  // também a usa para se centrar). No Chrome do iPhone (e em alguns Android) as unidades svh/dvh acompanham a
  // barra do navegador a aparecer e a desaparecer em cada mudança de sentido do scroll; a hero mudava de altura
  // e a pintura (object-cover) e o logótipo saltavam. Só volta a medir quando a largura muda (rodar o telemóvel).
  useEffect(() => {
    const raiz = document.documentElement;
    let largura = 0;
    const fixar = () => {
      if (innerWidth === largura) return;
      const primeira = largura === 0;
      largura = innerWidth;
      raiz.style.setProperty('--capa-altura', `${innerHeight}px`);
      // Ao rodar, o logótipo em repouso mudou de sítio: o voo tem de ser medido outra vez. Na primeira medição
      // não, porque quem recalcula no arranque é a fila do useAnimacao (e por baixo da abertura não se pode).
      if (!primeira) ScrollTrigger.refresh();
    };
    fixar();
    addEventListener('resize', fixar);
    return () => { removeEventListener('resize', fixar); raiz.style.removeProperty('--capa-altura'); };
  }, []);
  useAnimacao(() => {
    const el = ref.current!;
    const logo = document.querySelector<HTMLElement>('[data-logo-voo]');
    if (!logo) return;
    const ql = gsap.utils.selector(logo);

    // Onde o emblema tem de acabar: centrado no cabeçalho (64 px de altura), com 40 px de altura, como o emblema
    // das outras páginas. offsetLeft/Top/Height ignoram o transform, por isso a conta é sempre a partir do
    // repouso (grande, no meio da hero).
    const fim = () => {
      const s = 40 / logo.offsetHeight;
      return {
        x: document.documentElement.clientWidth / 2 - (logo.offsetLeft + logo.offsetWidth / 2),
        y: 32 - (logo.offsetTop + logo.offsetHeight / 2),
        s,
      };
    };

    // Sem movimento: dois estados, sem animação. Grande enquanto a hero está à vista, pequeno (só o emblema)
    // a partir de um quarto do ecrã de scroll.
    if (semMovimento()) {
      const pequeno = (sim: boolean) => {
        const f = fim();
        gsap.set(logo, sim ? { x: f.x, y: f.y, scale: f.s, transformOrigin: '50% 50%' } : { x: 0, y: 0, scale: 1 });
        gsap.set(ql('[data-letra], [data-reguas]'), { opacity: sim ? 0 : 1 });
      };
      ScrollTrigger.create({ start: () => innerHeight * 0.25, end: 'max', invalidateOnRefresh: true,
        onToggle: st => pequeno(st.isActive), onRefresh: st => pequeno(st.isActive) });
      return;
    }

    const mm = gsap.matchMedia();
    mm.add({ grande: GRANDE, telefone: TELEFONE, todos: 'all' }, ctx => {
      const { grande, telefone } = ctx.conditions!;
      // Distância do voo: no computador e no tablet, os 80% do ecrã em que a hero está presa; no telemóvel, 65%,
      // para o logótipo chegar ao topo bem antes de a pintura acabar de passar (por cima do creme não se veria).
      const percurso = () => innerHeight * (telefone ? 0.65 : 0.8);
      // A saída é a de sempre: as réguas recolhem, as letras sobem uma a uma e somem, e o emblema segue até ao
      // lugar do emblema do cabeçalho. Só transform e opacidade: o compositor faz o voo.
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${percurso()}`, scrub: grande ? 0.6 : true, invalidateOnRefresh: true } })
        .to(ql('[data-reguas]'), { scaleX: 0, transformOrigin: '50% 50%', duration: 0.3, ease: 'power2.in' }, 0)
        .to(ql('[data-letra]'), { y: -50, opacity: 0, duration: 0.25, stagger: 0.012, ease: 'power2.in' }, 0)
        .to(logo, { x: () => fim().x, y: () => fim().y, scale: () => fim().s, transformOrigin: '50% 50%', duration: 0.8, ease: 'power2.inOut' }, 0.2);
    });
    return () => mm.revert();
  }, { scope: ref });

  return (
    <section ref={ref} data-capa className="relative h-[180dvh] telefone:h-[var(--capa-altura,100svh)]" aria-label="Início">
      <h1 className="sr-only">Casas do Beco, alojamento local no Ladoeiro, Idanha-a-Nova</h1>
      <div className="sticky top-0 h-dvh overflow-hidden bg-noite telefone:relative telefone:h-full">
        <Imagem foto={fotos.hero} prioridade sizes="100vw" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_46%_44%_at_50%_45%,rgb(38_50_31/0.62),rgb(38_50_31/0.2)_70%,transparent),linear-gradient(to_bottom,rgb(38_50_31/0.4),transparent_28%,transparent_60%,rgb(38_50_31/0.45))]" />
      </div>
    </section>
  );
}

function Manifesto() {
  return (
    <section className="bg-creme py-24 [container-type:inline-size] lg:py-40">
      <div className="contentor grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] lg:gap-20">
        <div className="brasao-faixa lg:sticky lg:top-32 lg:self-start">
          <BrasaoDesenhado className="h-40 w-auto text-oliva lg:h-72" />
        </div>
        <div>
          <Acende className="leitura max-w-[30ch]">
            No Ladoeiro o dia mede-se pela luz. A planície aquece devagar, as oliveiras dão sombra à hora de almoço e, ao fim da tarde, a aldeia senta-se à porta. As Casas do Beco são casas de aldeia de uma família da terra, abertas a quem quer viver uns dias assim.
          </Acende>
          <div className="mt-14 grid max-w-xl gap-8 sm:grid-cols-2">
            <p className="text-terra/85">A casa fica dentro da aldeia, perto da Igreja Matriz.</p>
            <p className="text-terra/85">Reserva-se diretamente connosco, por quarto, sem plataformas pelo meio.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

const fitaCasa = [
  { foto: fotos.entrada, legenda: 'Entrada' },
  { foto: fotos.cozinha, legenda: 'Cozinha' },
  { foto: fotos.quarto, legenda: 'Quarto' },
  { foto: fotos.banho, legenda: 'Casa de banho' },
  { foto: fotos.escada, legenda: 'Escada' },
  { foto: fotos.placa, legenda: 'Detalhe' },
];

function ACasa() {
  return (
    <section className="bg-linho pb-24 lg:pb-32">
      <div className="contentor grid gap-8 pb-10 pt-24 lg:grid-cols-[1fr_auto] lg:items-end lg:pb-14 lg:pt-32">
        <div>
          <Linhas as="h2" className="titulo t-grande">A casa, <em>por dentro.</em></Linhas>
          <p className="corrido mt-6 text-terra/85">Paredes de pedra, cozinha de azulejo e quartos simples, com tudo o que faz falta para uns dias no Ladoeiro.</p>
        </div>
        <Ligacao para="/casa">Ver as fotografias</Ligacao>
      </div>
      <FitaViva itens={fitaCasa} rotulo="Fotografias da casa" />
    </section>
  );
}

function OMapa() {
  const ref = useRef<HTMLElement>(null);
  useAnimacao(() => {
    if (semMovimento()) return;
    const el = ref.current!;
    const st = { trigger: el.querySelector('[data-foto]'), start: 'top 75%', end: 'bottom 60%', scrub: 0.8 };
    gsap.fromTo(el.querySelectorAll('[data-pino]'), { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, stagger: 0.15, ease: 'back.out(2)', scrollTrigger: st });
    gsap.fromTo(el.querySelector('[data-rota]'), { traco: '0%' }, { traco: '100%', ease: 'none', scrollTrigger: st });
  }, { scope: ref });

  // Percurso pelos pontos, da piscina à capela, a passar pela casa, pelo ribeiro e pelo chafariz.
  const rota = 'M1465 242 Q1390 232 1309 251 Q1220 290 1150 383 Q1070 340 974 356 Q790 350 601 391 L588 446 Q530 480 495 546 Q440 450 498 347 Q505 320 522 291 Q300 320 100 407 Q55 440 19 475';
  return (
    <section ref={ref} className="relative bg-musgo text-creme">
      <Linha className="absolute inset-x-0 top-0" />
      <div className="contentor grid gap-14 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-16 lg:py-32">
        <div className="flex flex-col">
          <Capela className="mb-10 h-28 w-auto self-start text-ocre lg:h-40" />
          <Linhas as="h2" className="titulo t-grande">A aldeia inteira, <em>à porta.</em></Linhas>
          <p className="corrido mt-6 text-creme/85">Veja o Ladoeiro de cima e descubra o que há à volta da casa: a igreja, a fonte de 1571, o largo do cruzeiro, o recinto da festa. Quase tudo se faz a pé.</p>
          <Ligacao para="/mapa" claro className="mt-12">Explorar o mapa</Ligacao>
        </div>
        <Link to="/mapa" data-foto aria-label="Abrir o mapa interativo do Ladoeiro"
          className="group relative aspect-[1774/887] self-center overflow-hidden rounded-[4px] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)]">
          <Imagem foto={fotos.aldeia} sizes="(min-width: 1024px) 60vw, 100vw" className="h-full w-full object-cover transition-transform duration-[1.6s] ease-(--ease-sai) group-hover:scale-[1.03]" />
          <svg viewBox="0 0 1774 887" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path data-rota d={rota} fill="none" stroke="var(--color-creme)" strokeWidth={4} strokeLinecap="round" opacity={0.9} />
          </svg>
          {pontos.map(p => (
            <span key={p.id} data-pino className={`absolute -translate-x-1/2 ${p.id === 'casa' ? 'z-10 -translate-y-full' : '-translate-y-1/2'}`} style={{ left: `${(p.x / 1774) * 100}%`, top: `${(p.y / 887) * 100}%` }} aria-hidden>
              {p.id === 'casa' ? <PinoCasa className="block h-9 w-auto drop-shadow-[0_3px_6px_rgb(0_0_0/0.4)] lg:h-12" />
                : <span className="block size-4 rounded-full border-[3px] border-creme bg-telha shadow-[0_2px_8px_rgb(0_0_0/0.4)] lg:size-5" />}
            </span>
          ))}
        </Link>
      </div>
    </section>
  );
}

function AsTradicoes() {
  return (
    <section className="bg-creme pb-24 pt-28 lg:pb-36 lg:pt-40">
      <div className="contentor grid gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-24">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <Linhas as="h2" className="titulo t-grande">As tradições <em>que nos juntam.</em></Linhas>
          <Acende className="corrido mt-8 text-[1.15rem] leading-relaxed">
            O ano no Ladoeiro tem datas marcadas: a romaria de Santa Catarina de Sena, a apanha e o Festival da Melancia, as festas de verão no largo. Venha numa dessas semanas e fica a conhecer a aldeia por dentro.
          </Acende>
          <Ligacao para="/tradicoes" className="mt-10">Conhecer as tradições</Ligacao>
        </div>
        <div className="grid gap-20 lg:gap-28">
          <article className="grid gap-8 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] sm:items-end">
            <Revela foto={fotos.procissao} sizes="(min-width: 1024px) 34vw, 90vw" className="aspect-[4/5] rounded-[2px]" />
            <div>
              <Estandarte className="mb-6 h-28 w-auto text-oliva" />
              <h3 className="titulo t-pequena">Romaria de <em>Santa Catarina de Sena</em></h3>
              <p className="mt-4 text-terra/85">A santa sai em andor florido pelos caminhos entre os pomares, com o estandarte à frente e quase toda a aldeia atrás.</p>
            </div>
          </article>
          <article className="grid gap-8">
            <Revela foto={fotos.festival} sizes="(min-width: 1024px) 55vw, 90vw" className="aspect-[16/9] rounded-[2px]" />
            <div className="grid gap-6 sm:grid-cols-[auto_1fr] sm:items-start">
              <FatiasMelancia className="h-20 w-auto text-oliva" />
              <div>
                <h3 className="titulo t-pequena">Festival <em>da Melancia</em></h3>
                <p className="mt-4 max-w-[52ch] text-terra/85">A melancia do Ladoeiro tem selo próprio e uma festa só para ela: bancas carregadas, música e a aldeia toda na rua.</p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function Reservar() {
  const ref = useRef<HTMLElement>(null);
  useAnimacao(() => {
    if (semMovimento()) return;
    const el = ref.current!;
    // A fotografia abre de uma janela estreita até ocupar o ecrã inteiro.
    gsap.fromTo(el.querySelector('[data-janela]'), { clipPath: 'inset(12% 8% 12% 8% round 4px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 15%', scrub: 0.6 },
    });
    // O zoom parte da porta (transformOrigin igual à posição da foto), para ela não sair do ecrã no telemóvel.
    gsap.fromTo(el.querySelector('[data-janela] img'), { scale: 1.06 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  }, { scope: ref });

  return (
    <section ref={ref} className="relative bg-creme">
      <div data-janela className="relative min-h-dvh overflow-hidden bg-noite text-creme">
        <Imagem foto={fotos.fachada} sizes="(max-aspect-ratio: 5/4) 125vh, 100vw" className="absolute inset-0 h-full w-full object-cover" style={{ transformOrigin: '22% 65%' }} />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(38_50_31/0.85),rgb(38_50_31/0.25)_55%,rgb(38_50_31/0.35))]" />
        <div className="contentor relative flex min-h-dvh flex-col justify-end gap-10 pb-14 pt-32 lg:pb-20">
          <Linhas as="h2" className="titulo t-gigante max-w-[11ch]">Fique <em>no Beco.</em></Linhas>
          <div className="flex flex-wrap items-end justify-between gap-8">
            <p className="corrido text-creme/90">Escolha a casa e as datas. As reservas são feitas diretamente connosco.</p>
            <Ligacao para="/reservas" claro principal>Ver casas e datas</Ligacao>
          </div>
        </div>
      </div>
    </section>
  );
}
