import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTopo } from '../Estrutura';
import { FaixaComoChegar } from '../ComoChegar';
import { Aldeia } from '../Aldeia';
import { BrasaoDesenhado, PinoCasa } from '../Marca';
import { Capela, Linha, Estandarte, FatiasMelancia } from '../desenhos';
import { Acende, aposAbertura, GRANDE, gsap, ScrollTrigger, TELEFONE, Imagem, Ligacao, Linhas, Revela, semMovimento, useAnimacao } from '../kit';
import { fotos, pontos } from '../dados';
import { cheio, emblema, TRANSFORMA, VISTA } from '../logotipo';

export default function Inicio() {
  useTopo('escuro');
  return (
    <>
      <Capa />
      <Manifesto />
      <Aldeia />
      <FaixaComoChegar />
      <ACasa />
      <OMapa />
      <AsTradicoes />
      <Reservar />
    </>
  );
}

// O logótipo em partes: emblema, letras uma a uma e réguas, para cada parte sair à sua maneira.
function LogoPartes({ className = '' }: { className?: string }) {
  return (
    <svg viewBox={VISTA} className={className} role="img" aria-label="Casas do Beco, Ladoeiro" fill="currentColor" overflow="visible">
      {/* Contorno do arco, escondido: só aparece no telemóvel, quando o scroll desenha o logótipo ao contrário. */}
      <g data-contorno opacity={0} transform={TRANSFORMA} fill="none" stroke="currentColor" strokeWidth={22} strokeLinejoin="round">
        {emblema.map((d, i) => <path key={i} d={d} />)}
      </g>
      <g data-emblema><g transform={TRANSFORMA}>{cheio.slice(0, 20).map((d, i) => <path key={i} d={d} />)}</g></g>
      {cheio.slice(20, 39).map((d, i) => <g key={i} data-letra><g transform={TRANSFORMA}><path d={d} /></g></g>)}
      <g data-reguas>{cheio.slice(39).map((d, i) => <g key={i} transform={TRANSFORMA}><path d={d} /></g>)}</g>
    </svg>
  );
}

// Para onde o emblema tem de ir: o emblema do cabeçalho. Mede-se sem transformações (offsets e o pai fixo).
function voo(logo: HTMLElement) {
  const alvo = document.querySelector('[data-emblema-topo] svg')!.getBoundingClientRect();
  const caixa = logo.parentElement!.getBoundingClientRect();
  const w = logo.offsetWidth, h = logo.offsetHeight;
  const cx = (391 + 441 / 2 - 190) / 870 * w, cy = (143 + 558 / 2 - 130) / 940 * h;
  const ex = caixa.left + caixa.width / 2 - w / 2 + cx, ey = caixa.top + caixa.height / 2 - h / 2 + cy;
  return { origem: `${cx}px ${cy}px`, x: alvo.left + alvo.width / 2 - ex, y: alvo.top + alvo.height / 2 - ey, escala: alvo.height / (558 / 940 * h) };
}

// O logótipo da abertura acaba exatamente aqui: mesmo tamanho, mesma posição, mesma cor.
function Capa() {
  const ref = useRef<HTMLElement>(null);
  // Telemóvel: a altura da hero fica presa em píxeis à altura do ecrã quando a página abre. No Chrome do iPhone
  // (e em alguns Android) as unidades svh/dvh acompanham a barra do navegador a aparecer e a desaparecer em cada
  // mudança de sentido do scroll; a hero mudava de altura e a pintura (object-cover) e o logótipo saltavam.
  // Só volta a medir quando a largura muda (rodar o telemóvel), nunca por causa da barra.
  useEffect(() => {
    const el = ref.current!;
    let largura = 0;
    const fixar = () => {
      if (innerWidth === largura) return;
      largura = innerWidth;
      el.style.setProperty('--capa-altura', `${innerHeight}px`);
    };
    fixar();
    addEventListener('resize', fixar);
    return () => { removeEventListener('resize', fixar); el.style.removeProperty('--capa-altura'); };
  }, []);
  useAnimacao(() => {
    const el = ref.current!;
    const q = gsap.utils.selector(el);
    if (semMovimento()) return;

    // Entrada: a pintura assenta depois de a abertura acabar.
    const parar = aposAbertura(() => {
      gsap.fromTo(q('[data-fundo]'), { scale: 1.1 }, { scale: 1, duration: 2.6, ease: 'expo.out' });
    });

    const mm = gsap.matchMedia();
    mm.add({ grande: GRANDE, telefone: TELEFONE, todos: 'all' }, ctx => {
      const { grande, telefone } = ctx.conditions!;

      // Telemóvel: nada preso ao dedo. A hero tem a altura do ecrã e sobe com a página, o logótipo com ela,
      // a desfazer-se ao contrário da abertura: as letras sobem e somem, as réguas recolhem, o cheio do arco dá
      // lugar ao contorno e o contorno apaga-se traço a traço. Tudo segue o scroll e acaba quando o topo do
      // logótipo está a 16px da barra do cabeçalho (64px), por isso nunca passa por baixo do Menu nem do Reservar;
      // no fim a opacidade do logótipo também chega a zero, por segurança. Só o contorno obriga a repintar (13
      // traços, com o comprimento já calculado pelo plugin traco); o resto é opacidade e transformações.
      // Quando o logótipo acaba de desaparecer, o emblema do topo entra com um fade curto (corre sozinho, por
      // isso um scroll rápido ou lento vê o mesmo, e nunca há dois emblemas).
      if (telefone) {
        const logo = q('[data-logo]')[0] as HTMLElement;
        const topo = document.querySelector('[data-emblema-topo]');
        gsap.set(topo, { opacity: 0 });
        const mostrar = (v: boolean) => gsap.to(topo, { opacity: v ? 1 : 0, duration: v ? 0.45 : 0.25, ease: 'power2.out', overwrite: true });
        // Distância de scroll até o topo do logótipo chegar aos 80px (medida com a página no topo: a hero começa em 0).
        const percurso = () => Math.max(1, logo.getBoundingClientRect().top + scrollY - 80);
        gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${percurso()}`, scrub: true,
          invalidateOnRefresh: true, onLeave: () => mostrar(true), onEnterBack: () => mostrar(false) } })
          .to(q('[data-letra]'), { y: -40, opacity: 0, duration: 0.25, stagger: { amount: 0.12 } }, 0)
          .to(q('[data-reguas]'), { scaleX: 0, transformOrigin: '50% 50%', duration: 0.3 }, 0)
          .to(q('[data-contorno]'), { opacity: 1, duration: 0.08 }, 0.12)
          .to(q('[data-emblema]'), { opacity: 0, duration: 0.25 }, 0.12)
          .fromTo(q('[data-contorno] path'), { traco: '100%' }, { traco: '0%', duration: 0.5, stagger: { amount: 0.18, from: 'end' } }, 0.32)
          .to(logo, { opacity: 0, duration: 0.12 }, 0.88);
        return;
      }

      const scrub = grande ? 0.6 : true;

      // A pintura aproxima-se e escurece durante toda a hero.
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub } })
        .to(q('[data-fundo]'), { scale: 1.14, ease: 'none' }, 0)
        .to(q('[data-veu]'), { opacity: 0.55, ease: 'none' }, 0);

      // Saída (enquanto a hero está presa, 80% do ecrã): as réguas recolhem, as letras sobem uma a uma e o
      // emblema segue sozinho até ao lugar exato do emblema do cabeçalho, onde troca com ele; no computador a
      // pintura encolhe para um quadro sobre o creme. Só posição, tamanho e opacidade: o compositor faz o voo.
      const logos = q('[data-logo]') as HTMLElement[];
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${innerHeight * 0.8}`, scrub, invalidateOnRefresh: true } });
      tl.to(q('[data-reguas]'), { scaleX: 0, transformOrigin: '50% 50%', duration: 0.3, ease: 'power2.in' }, 0)
        .to(q('[data-letra]'), { y: -50, opacity: 0, duration: 0.25, stagger: 0.012, ease: 'power2.in' }, 0)
        .to(logos, {
          x: () => voo(logos[0]).x, y: () => voo(logos[0]).y, scale: () => voo(logos[0]).escala,
          transformOrigin: () => voo(logos[0]).origem, duration: 0.8, ease: 'power2.inOut',
        }, 0.2)
        .fromTo(document.querySelector('[data-emblema-topo]'), { opacity: 0 }, { opacity: 1, duration: 0.001 }, 1)
        .set(logos, { opacity: 0 }, 1);
      if (grande) tl.to(q('[data-quadro]'), { scale: 0.8, duration: 1, ease: 'power2.inOut' }, 0);
    });
    return parar;
  }, { scope: ref });

  return (
    <section ref={ref} data-capa className="relative h-[180dvh] telefone:h-[var(--capa-altura,100svh)]" aria-label="Início">
      <h1 className="sr-only">Casas do Beco, alojamento local no Ladoeiro, Idanha-a-Nova</h1>
      <div className="sticky top-0 h-dvh overflow-hidden bg-creme text-cal telefone:relative telefone:h-full">
        <div data-quadro className="absolute inset-0 overflow-hidden bg-noite will-change-transform">
          <div data-fundo className="absolute inset-0 will-change-transform">
            <Imagem foto={fotos.hero} prioridade sizes="100vw" className="h-full w-full object-cover" />
          </div>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_46%_44%_at_50%_45%,rgb(38_50_31/0.62),rgb(38_50_31/0.2)_70%,transparent),linear-gradient(to_bottom,rgb(38_50_31/0.4),transparent_28%,transparent_60%,rgb(38_50_31/0.45))]" />
          <div data-veu className="absolute inset-0 bg-noite opacity-0" />
        </div>
        <div className="absolute inset-0 grid place-items-center">
          <div data-logo className="will-change-transform">
            <LogoPartes className="block h-auto w-[min(62vw,20rem,42svh)]" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Manifesto() {
  return (
    <section className="bg-creme py-24 lg:py-40">
      <div className="contentor grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start">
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

const fitaCasa = [fotos.entrada, fotos.cozinha, fotos.quarto, fotos.banho, fotos.escada, fotos.placa];

function ACasa() {
  const ref = useRef<HTMLElement>(null);
  useAnimacao(() => {
    if (semMovimento()) return;
    const el = ref.current!;
    const mm = gsap.matchMedia();
    // Só no computador: a fita de fotografias corre na horizontal enquanto a secção fica presa.
    mm.add(GRANDE, () => {
      const pista = el.querySelector<HTMLElement>('[data-pista]')!;
      const distancia = () => pista.scrollWidth - innerWidth;
      gsap.to(pista, {
        x: () => -distancia(), ease: 'none',
        scrollTrigger: { trigger: el.querySelector('[data-palco]'), start: 'top top', end: () => `+=${distancia()}`, pin: true, scrub: 0.8, invalidateOnRefresh: true },
      });
      gsap.utils.toArray<HTMLElement>(el.querySelectorAll('[data-pista] img')).forEach(img =>
        gsap.fromTo(img, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el.querySelector('[data-palco]'), start: 'top top', end: () => `+=${distancia()}`, scrub: true } }));
    });
  }, { scope: ref });

  return (
    <section ref={ref} className="bg-linho">
      <div className="contentor grid gap-8 pb-12 pt-24 lg:grid-cols-[1fr_auto] lg:items-end lg:pt-32">
        <div>
          <Linhas as="h2" className="titulo t-grande">A casa, <em>por dentro.</em></Linhas>
          <p className="corrido mt-6 text-terra/85">Paredes de pedra, cozinha de azulejo e quartos simples, com tudo o que faz falta para uns dias no Ladoeiro.</p>
        </div>
        <Ligacao para="/casa">Ver as fotografias</Ligacao>
      </div>
      <div data-palco className="overflow-hidden pb-24 lg:flex lg:h-dvh lg:items-center lg:pb-0">
        <ul data-pista className="flex items-center snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:px-8 lg:w-max lg:gap-8 lg:overflow-visible lg:px-14 lg:pb-0">
          {/* Todas à mesma altura e alinhadas; no telemóvel a altura limita-se para a horizontal caber no ecrã. */}
          {fitaCasa.map(foto => (
            <li key={foto.nome} className={`relative h-[min(56svh,64vw)] w-auto shrink-0 snap-center overflow-hidden rounded-[2px] bg-palha lg:h-[62vh] ${foto.a > foto.l ? 'aspect-[3/4]' : 'aspect-[4/3]'}`}>
              <Link to="/casa" aria-label={`${foto.alt}. Ver todas as fotografias da casa`} className="block h-full w-full">
                <Imagem foto={foto} sizes="(min-width: 1024px) 45vw, 80vw" className="h-full w-full object-cover" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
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
        <Imagem foto={fotos.fachadaFrente} sizes="(max-aspect-ratio: 5/4) 125vh, 100vw" className="absolute inset-0 h-full w-full object-cover" style={{ transformOrigin: '20% 62%' }} />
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
