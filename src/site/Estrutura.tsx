import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, X } from 'lucide-react';
import { Emblema, EmblemaDesenhado, Logo } from './Marca';
import { Linha } from './desenhos';
import { LogoVoo } from './LogoVoo';
import { gsap, Imagem, irPara, ligarScrollSuave, paraOTopo, prenderScroll, ScrollTrigger, semMovimento } from './kit';
import { contactos, paginas, paginasMenu, telefoneLink } from './dados';
import InfoLegal, { type Separador } from './InfoLegal';
import { aplicarMeta } from './metas';

// Cada página diz se o topo é escuro (fotografia por trás) ou claro, para o cabeçalho escolher a cor.
type Topo = 'escuro' | 'claro';
const TopoCtx = createContext<(t: Topo) => void>(() => {});
export function useTopo(t: Topo) {
  const definir = useContext(TopoCtx);
  useLayoutEffect(() => definir(t), [definir, t]);
}

export default function Estrutura() {
  const [topo, setTopo] = useState<Topo>('claro');
  const { pathname, hash } = useLocation();

  // Mudar de página: volta ao topo (ou à âncora) e recalcula as posições das animações.
  useLayoutEffect(() => {
    if (hash) {
      const alvo = document.getElementById(hash.slice(1));
      if (alvo) { requestAnimationFrame(() => irPara(alvo)); return; }
    }
    paraOTopo();
  }, [pathname, hash]);
  // O próprio ScrollTrigger já recalcula no load; debaixo da abertura quem recalcula é a fila do useAnimacao,
  // quando acabar de preparar tudo. Cada recálculo refaz todas as animações da página.
  useEffect(() => {
    if (document.documentElement.dataset.abertura === 'a') return;
    const t = setTimeout(() => ScrollTrigger.refresh(), 300);
    return () => clearTimeout(t);
  }, [pathname]);
  useEffect(() => aplicarMeta(pathname), [pathname]);
  useEffect(() => ligarScrollSuave(), []);

  // Ao tocar numa ligação para outra página, o pano verde tapa o ecrã logo no fotograma seguinte e só
  // depois a página muda. Trocar de página (desfazer as animações de uma e preparar as da outra) leva
  // ~150 ms num telemóvel lento; antes isso acontecia com a página velha à vista e o toque parecia não
  // responder. O aspeto é o mesmo: o pano aparece de uma vez e sobe, como antes.
  const navegar = useNavigate();
  const cortina = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let tapado = false;
    const clique = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || semMovimento()) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.origin !== location.origin) return;
      if (a.pathname === location.pathname || /^\/(admin|api)(\/|$)/.test(a.pathname)) return;
      e.preventDefault(); // o <Link> vê isto e não navega; o onClick próprio dele (fechar o menu) corre na mesma
      if (tapado) return;
      tapado = true;
      cobrir(cortina.current);
      requestAnimationFrame(() => setTimeout(() => { tapado = false; navegar(a.pathname + a.search + a.hash); }));
    };
    document.addEventListener('click', clique, true);
    return () => document.removeEventListener('click', clique, true);
  }, [navegar]);

  return (
    <TopoCtx.Provider value={setTopo}>
      <a href="#conteudo" className="sr-only z-[80] rounded bg-musgo px-4 py-3 text-creme focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Saltar para o conteúdo</a>
      <Cabecalho topo={topo} inicio={pathname === '/'} />
      <main id="conteudo">
        <Outlet />
      </main>
      <Rodape />
      <Cortina ref={cortina} chave={pathname} />
    </TopoCtx.Provider>
  );
}

function Cabecalho({ topo, inicio }: { topo: Topo; inicio: boolean }) {
  const [desceu, setDesceu] = useState(false);
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    // O cabeçalho fica sempre visível. Na página inicial a pintura da hero não mexe: o cabeçalho só ganha fundo
    // quando ela acaba de passar por baixo dele (em todos os dispositivos: no computador a hero fica presa 80% do
    // ecrã e depois sobe; no telemóvel sobe logo com a página).
    // A posição vem do ScrollTrigger, que já a leu neste scroll: ler scrollY aqui, logo depois de as animações
    // escreverem estilos, obrigava o navegador a refazer o layout em cada evento de scroll.
    let limiar = 0;
    const medir = () => {
      const capa = document.querySelector<HTMLElement>('[data-capa]');
      limiar = !inicio ? 40 : capa ? capa.offsetHeight - 64 : innerHeight * 0.8;
    };
    medir();
    setDesceu(scrollY > limiar);
    const st = ScrollTrigger.create({ start: 0, end: 'max', onRefresh: self => { medir(); setDesceu(self.scroll() > limiar); }, onUpdate: self => setDesceu(self.scroll() > limiar) });
    return () => st.kill();
  }, [inicio]);
  useEffect(() => setMenu(false), [pathname]);

  const claro = !desceu && topo === 'escuro';
  const cor = claro ? 'text-creme' : 'text-terra';
  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,color,box-shadow] duration-500 ease-(--ease-sai) ${desceu ? 'bg-creme shadow-[0_1px_0_rgb(68_62_43/0.12)]' : 'bg-transparent'} ${cor}`}>
        <div className="contentor grid h-16 grid-cols-[1fr_auto_1fr] items-center">
          <button type="button" onClick={() => setMenu(true)} aria-haspopup="dialog" aria-expanded={menu}
            className="group flex items-center gap-3 justify-self-start py-3 rotulo">
            <span className="flex w-7 flex-col gap-[6px]" aria-hidden>
              <span className="h-px w-full bg-current transition-transform duration-500 ease-(--ease-sai) group-hover:translate-x-1" />
              <span className="h-px w-2/3 bg-current transition-[width] duration-500 ease-(--ease-sai) group-hover:w-full" />
            </span>
            Menu
          </button>
          {/* Na página inicial o emblema do cabeçalho é o logótipo grande da hero (LogoVoo), que o scroll traz até
              aqui (Inicio.tsx). Ocupa o mesmo lugar: fica centrado e com 40 px de altura. A cor segue o cabeçalho
              (cal, a cor da abertura, por cima da pintura). */}
          {inicio
            ? <LogoVoo className={claro ? 'text-cal' : ''} />
            : <Link to="/" aria-label="Casas do Beco, página inicial" data-emblema-topo><Emblema className="h-10 w-auto" /></Link>}
          {/* Coluna 3 explícita: na página inicial o LogoVoo é fixo e sai da grelha, e sem isto o Reservar caía na coluna do meio. */}
          <Link to="/reservas" className={`botao botao-pequeno col-start-3 justify-self-end ${claro ? 'botao-claro' : ''}`}>
            Reservar
          </Link>
        </div>
      </header>
      <Menu aberto={menu} fechar={() => setMenu(false)} />
    </>
  );
}

function Menu({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [foco, setFoco] = useState(0);
  const itens = [{ para: '/', nome: 'Início', foto: null }, ...paginasMenu];

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) {
      // O foco fica no próprio menu e não no botão Fechar, para não aparecer o contorno ao abrir com o rato.
      // Quem navega com o teclado vê o contorno no primeiro Tab.
      d.showModal();
      d.focus();
      prenderScroll(true);
      if (!semMovimento()) {
        gsap.fromTo(d, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.inOut' });
        gsap.from(d.querySelectorAll('[data-item]'), { yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.05, delay: 0.35 });
      }
    } else if (!aberto && d.open) {
      const acabar = () => { d.close(); prenderScroll(false); };
      if (semMovimento()) acabar();
      else gsap.to(d, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.7, ease: 'expo.inOut', onComplete: acabar });
    }
  }, [aberto]);

  return (
    <dialog ref={ref} aria-label="Menu" data-lenis-prevent onCancel={e => { e.preventDefault(); fechar(); }}
      tabIndex={-1} className="m-0 h-dvh max-h-none w-full max-w-none bg-musgo p-0 text-creme outline-none backdrop:bg-transparent">
      <div className="contentor flex h-full flex-col">
        <div className="grid h-16 grid-cols-[1fr_auto_1fr] items-center">
          <button type="button" onClick={fechar} className="flex items-center gap-3 justify-self-start py-3 rotulo">
            <X size={22} strokeWidth={1.4} aria-hidden /> Fechar
          </button>
          <Link to="/" onClick={fechar} aria-label="Página inicial"><Emblema className="h-10 w-auto text-creme" /></Link>
          <Link to="/reservas" onClick={fechar} className="botao botao-pequeno botao-claro botao-cheio justify-self-end">Reservar</Link>
        </div>
        <div className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[1.1fr_1fr]">
          <nav aria-label="Páginas">
            <ul className="space-y-1">
              {itens.map((p, i) => (
                <li key={p.para} className="overflow-hidden">
                  <NavLink to={p.para} end onClick={fechar} data-item onMouseEnter={() => setFoco(i)} onFocus={() => setFoco(i)}
                    className={({ isActive }) => `titulo inline-flex items-baseline gap-4 text-[clamp(2.6rem,7.5vh,5rem)] leading-[1.08] transition-colors duration-300 hover:text-ocre ${isActive ? 'text-ocre' : ''}`}>
                    {p.nome}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          {/* A moldura mede min(34vw, 55vh, 504px) de largura (o contentor para nos 92rem). Uma fotografia deitada enche-a pela altura, por isso o
              sizes pede a largura proporcional; sem isto o navegador escolhia a versão pequena e ampliava-a. */}
          <div data-menu-fotos className="relative hidden aspect-[4/5] max-h-[68vh] w-full justify-self-end overflow-hidden rounded-[2px] lg:block lg:w-[80%]">
            {itens.map((p, i) => {
              const camada = `absolute inset-0 transition-[opacity,transform] duration-700 ease-(--ease-sai) ${foco === i ? 'scale-100 opacity-100' : 'scale-105 opacity-0'}`;
              if (i === 0) return (
                <div key={p.para} aria-hidden className={`${camada} grid place-items-center text-creme`}>
                  <Logo className="w-[62%]" />
                </div>
              );
              if (!p.foto) return null;
              const k = Math.max(1, p.foto.l / p.foto.a / 0.8);
              return (
                <div key={p.para} className={camada}>
                  <Imagem foto={p.foto} sizes={`min(${Math.round(34 * k)}vw, ${Math.round(55 * k)}vh, ${Math.round(504 * k)}px)`} className="h-full w-full object-cover" />
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-creme/20 py-5 text-sm text-creme/80">
          <a href={`mailto:${contactos.email}`} className="hover:text-creme">{contactos.email}</a>
          <span>{contactos.morada}</span>
        </div>
      </div>
    </dialog>
  );
}

// Ano do rodapé. As páginas interiores são escritas na build, com o ano da build; ao ligar-se a elas o React
// tem de ver esse mesmo ano (senão desfazia a página e desenhava-a outra vez) e logo a seguir passa ao atual.
declare const __ANO_BUILD__: number;
const anoAtual = () => new Date().getFullYear();
const semAvisos = () => () => {};

function Rodape() {
  const ano = useSyncExternalStore(semAvisos, anoAtual, () => __ANO_BUILD__);
  const [legal, setLegal] = useState<Separador | null>(null);
  const [separador, setSeparador] = useState<Separador>('termos');
  const abrir = (s: Separador) => { setSeparador(s); setLegal(s); };
  return (
    <footer className="relative bg-noite text-creme">
      <Linha className="absolute inset-x-0 top-0" />
      <div className="contentor pb-8 pt-16 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-[auto_1fr] lg:gap-20">
          <EmblemaDesenhado className="h-40 w-auto text-ocre lg:h-56" inicio="top 95%" fim="center 60%" />
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="titulo t-media max-w-[12ch]">Até breve, <em>no Ladoeiro.</em></p>
            </div>
            <nav aria-label="Rodapé" className="space-y-2 text-creme/85">
              <h2 className="mb-4 text-sm font-semibold text-ocre">Páginas</h2>
              {paginas.map(p => <Link key={p.para} to={p.para} className="block w-fit hover:text-creme hover:underline">{p.nome}</Link>)}
            </nav>
            <div className="space-y-2 text-creme/85">
              <h2 className="mb-4 text-sm font-semibold text-ocre">Contactos</h2>
              <a href={`mailto:${contactos.email}`} className="block w-fit break-all hover:text-creme hover:underline">{contactos.email}</a>
              <a href={telefoneLink} className="block w-fit hover:text-creme hover:underline">{contactos.telefone}</a>
              <p>{contactos.morada}</p>
            </div>
          </div>
        </div>
        <div className="mt-16 grid gap-6 border-t border-creme/15 pt-6 text-sm text-creme/70 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <button type="button" onClick={() => abrir('termos')} className="hover:text-creme hover:underline">Termos e condições</button>
            <button type="button" onClick={() => abrir('cancelamento')} className="hover:text-creme hover:underline">Cancelamento</button>
            <button type="button" onClick={() => abrir('privacidade')} className="hover:text-creme hover:underline">Privacidade e cookies</button>
            <a href="https://www.livroreclamacoes.pt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-creme hover:underline">
              Livro de Reclamações Eletrónico <ArrowUpRight size={14} aria-hidden />
            </a>
            <a href="https://www.consumidor.gov.pt/parceiros/sistema-de-defesa-do-consumidor/entidades-de-resolucao-alternativa-de-litigios-de-consumo.aspx" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-creme hover:underline">
              Resolução alternativa de litígios <ArrowUpRight size={14} aria-hidden />
            </a>
          </div>
          <p className="numeros">
            © {ano} Casas do Beco{contactos.rnal && ` · Alojamento Local n.º ${contactos.rnal}`}
          </p>
        </div>
      </div>
      <InfoLegal aberto={legal !== null} separador={separador} mudar={setSeparador} fechar={() => setLegal(null)} />
    </footer>
  );
}

// Tapar o ecrã com o pano, parado (antes de a página mudar).
function cobrir(el: HTMLDivElement | null) {
  if (!el) return;
  gsap.killTweensOf([el, el.querySelector('svg')]);
  gsap.set(el, { clipPath: 'inset(0% 0% 0% 0%)', visibility: 'visible' });
  gsap.set(el.querySelector('svg'), { opacity: 1, y: 0 });
}

// Cortina entre páginas: a página nova chega tapada pelo verde e o pano sobe.
function Cortina({ chave, ref }: { chave: string; ref: React.RefObject<HTMLDivElement | null> }) {
  const primeira = useRef(true);
  useLayoutEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    const el = ref.current;
    if (!el || semMovimento()) return;
    cobrir(el);
    gsap.timeline()
      .fromTo(el.querySelector('svg'), { opacity: 1, y: 0 }, { opacity: 0, y: -16, duration: 0.5, ease: 'power2.in' }, 0.15)
      .to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'expo.inOut' }, 0.3)
      .set(el, { visibility: 'hidden' });
  }, [chave]);
  return (
    <div ref={ref} aria-hidden="true" className="invisible fixed inset-0 z-[70] grid place-items-center bg-musgo text-creme">
      <Emblema className="h-20 w-auto" />
    </div>
  );
}
