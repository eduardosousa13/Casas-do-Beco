import { Link } from 'react-router-dom';
import { irPara } from './kit';
import { cheio, TRANSFORMA, VISTA_EMBLEMA } from './logotipo';

// Logótipo da página inicial, como no casacook.com: é o próprio link do cabeçalho desde o primeiro fotograma.
// Em repouso (CSS .logo-voo) está grande, no meio da hero, exatamente onde a abertura acaba; com o scroll
// (Capa, em Inicio.tsx) só muda de posição e de escala até o emblema ficar no lugar do emblema do cabeçalho.
// Não há troca entre dois logótipos: é sempre este elemento, por cima do cabeçalho.
//
// A caixa do link é a do emblema (viewBox do emblema); as letras e as réguas desenham-se fora dela
// (overflow visível) e não apanham cliques, porque saem com o scroll.
export function LogoVoo({ className = '' }: { className?: string }) {
  return (
    <Link to="/" data-logo data-logo-voo aria-label="Casas do Beco, página inicial" className={`logo-voo ${className}`}
      onClick={() => { if (location.pathname === '/') irPara(0, true); }}>
      <svg viewBox={VISTA_EMBLEMA} overflow="visible" className="block h-full w-full" fill="currentColor" aria-hidden="true">
        <g data-emblema><g transform={TRANSFORMA}>{cheio.slice(0, 20).map((d, i) => <path key={i} d={d} />)}</g></g>
        <g className="pointer-events-none">
          {cheio.slice(20, 39).map((d, i) => <g key={i} data-letra><g transform={TRANSFORMA}><path d={d} /></g></g>)}
          <g data-reguas>{cheio.slice(39).map((d, i) => <g key={i} transform={TRANSFORMA}><path d={d} /></g>)}</g>
        </g>
      </svg>
    </Link>
  );
}
