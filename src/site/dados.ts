// Conteúdo do site num só sítio. O que ainda falta confirmar aparece no site com a classe .por-preencher.

// m: largura do ficheiro -m, quando não é a habitual (900 px, ou 1100 px de altura nos retratos).
export type Foto = { nome: string; alt: string; l: number; a: number; posicao?: string; m?: number };

const f = (nome: string, alt: string, l: number, a: number, posicao?: string): Foto => ({ nome, alt, l, a, posicao });

export const fotos = {
  hero: f('hero', 'Pintura de uma noite de festa no Ladoeiro: mesas sob uma árvore em flor, luzes acesas e o palco ao fundo', 1672, 941),
  aldeia: f('aldeia', 'Vista aérea do Ladoeiro, com o casario branco de telhados vermelhos rodeado de olivais', 1774, 887),
  fachada: f('fachada', 'Entrada das Casas do Beco: porta de vidro com alpendre numa parede de pedra, vasos de plantas e portão do pátio, ao fim da tarde', 1402, 1122, '22% 65%'),
  // Fachada de frente (06/12/2026): fecha a página inicial em "Fique no Beco".
  fachadaFrente: f('fachada-frente', 'Fachada das Casas do Beco de frente, ao fim da tarde: parede de pedra com porta de vidro e alpendre, janela de portadas verdes e vasos à entrada', 1402, 1122, '20% 62%'),
  capela: f('capela', 'Capela do Espírito Santo, branca com cantaria de granito, entre oliveiras', 1536, 1024),
  casaSantos: f('casa-santos', 'Fachada da Casa Santos, loja da aldeia com toldos e garrafas de gás à porta', 1536, 1024),
  largo: f('largo', 'Largo do Cruzeiro do Ladoeiro, com um pinheiro manso, o cruzeiro e esplanada à sombra de uma laranjeira', 1920, 1078),
  colheita: f('colheita', 'Senhora de lenço na cabeça a apanhar uma melancia no campo, vista de cima', 1536, 1024),
  festival: f('festival', 'Festival da Melancia: caixas cheias de melancias e pessoas a passear sob os plátanos', 1600, 835, '50% 70%'),
  melancia: f('melancia', 'Melancia com o selo Melancia do Ladoeiro', 1448, 1086),
  procissao: f('procissao', 'Procissão de Santa Catarina por um caminho de terra entre pomares, com o andor florido e o estandarte', 1024, 1536, '50% 35%'),
  entrada: f('interior-entrada', 'Entrada com sofá de madeira clara e manta, parede de pedra e porta de madeira', 1086, 1448),
  cozinha: f('interior-cozinha', 'Cozinha com azulejo padrão, bancada de granito, armários de madeira e máquina de café', 1086, 1448),
  quarto: f('interior-quarto', 'Quarto com duas camas de colcha azul, toalhas dobradas, candeeiros acesos e quadros de borboletas', 1871, 840),
  banho: f('interior-banho', 'Casa de banho com lavatório branco, estante de madeira com toalhas e secador', 1086, 1448),
  escada: f('interior-escada', 'Escada de pedra clara com um banco e uma planta', 719, 1600),
  janela: f('interior-janela', 'Janela com cortinas de linho bordadas e toalhas dobradas num banco', 719, 1600),
  igreja: f('igreja', 'Igreja Matriz do Ladoeiro, branca com cantaria de granito, torre sineira com relógio e oliveiras no adro', 1536, 1024),
  fonte: f('fonte-grande', 'Fonte Grande, de granito, com coroa, brasão real e tanque de água, numa praça de calçada', 1536, 1024),
  palco: f('palco', 'Palco Multiusos coberto, ao lado do Centro de Recreio, num recinto amplo ao fim da tarde', 1536, 1024),
  piscina: f('piscina', 'Piscina Municipal do Ladoeiro ao ar livre, com toldos azuis e espreguiçadeiras', 1536, 1024),
  ribeiro: f('ribeiro-das-lajes', 'Ribeiro das Lajes: lavadouro de pedra com telheiro vermelho sobre a água corrente, entre muros e verdura', 1736, 904),
  chafariz: f('chafariz-novo', 'Chafariz Novo do Ladoeiro, muro branco com arco cor de laranja e grade verde, numa rua de calçada', 1536, 1024),
  // Fotografias novas do Eduardo (06/12/2026), mais quentes que as do mapa; usadas na secção da aldeia da página inicial.
  igrejaAdro: f('igreja-adro', 'Igreja Matriz do Ladoeiro ao fim da tarde: torre sineira com relógio, cantaria de granito e oliveiras no adro de calçada', 1600, 800),
  largoTarde: f('largo-tarde', 'Largo do Cruzeiro ao fim da tarde: pinheiro manso, o cruzeiro de pedra e gente sentada na esplanada à sombra de uma laranjeira', 1600, 898),
  fontePias: f('fonte-pias', 'Fonte das Pias: parede caiada com barras amarelas, placa com o nome, bica de água e pias de pedra em fila, junto a um telheiro com mesas de merenda', 1536, 1024),
  placa: f('interior-placa', 'Placas de madeira na parede: o que faz a nossa casa especial é quem a habita', 1536, 2048),
};

// Imagens em AVIF (com JPEG para browsers antigos), em dois tamanhos: -m (900 px) e a original.
export function fontes(foto: Foto) {
  const retrato = foto.a > foto.l;
  const lm = foto.m ?? (retrato ? Math.round((1100 * foto.l) / foto.a) : 900);
  const base = `/img/${foto.nome}`;
  return {
    avif: `${base}-m.avif ${lm}w, ${base}.avif ${foto.l}w`,
    jpg: `${base}-m.jpg ${lm}w, ${base}.jpg ${foto.l}w`,
    src: `${base}-m.jpg`,
  };
}

export const paginas = [
  { para: '/casa', nome: 'A casa', foto: fotos.entrada },
  { para: '/mapa', nome: 'Mapa', foto: fotos.aldeia },
  { para: '/tradicoes', nome: 'Tradições', foto: fotos.procissao },
  { para: '/reservas', nome: 'Reservas', foto: fotos.fachada },
  { para: '/sobre-nos', nome: 'Sobre nós', foto: fotos.largo },
];

// Menu: as páginas e a imagem que aparece ao lado quando se passa o rato (só no computador). As Reservas
// ficam de fora porque o botão Reservar já está no cabeçalho. Início mostra o logótipo (desenhado no
// Estrutura.tsx) e Sobre nós fica sem imagem até haver uma fotografia dos donos.
// O Mapa usa um recorte 4:5 da vista aérea (710 × 887, a altura toda do original, e -m 480 × 600) centrado no
// casario: com a fotografia inteira o navegador ampliava a versão pequena e a imagem ficava desfocada.
export const paginasMenu: { para: string; nome: string; foto: Foto | null }[] = [
  { para: '/casa', nome: 'A casa', foto: { ...fotos.fachada, posicao: '18% 50%' } },
  { para: '/mapa', nome: 'Mapa', foto: { nome: 'menu-mapa', alt: fotos.aldeia.alt, l: 710, a: 887, m: 480 } },
  { para: '/tradicoes', nome: 'Tradições', foto: fotos.procissao },
  { para: '/sobre-nos', nome: 'Sobre nós', foto: null },
];

// Contactos e donos, confirmados pelo Eduardo a 07/11/2026. O n.º RNAL ainda não existe: enquanto for
// null não aparece no site.
export const contactos = {
  email: 'casasdobecoladoeiro@gmail.com',
  telefone: '+351 937 601 264',
  rnal: null as string | null,
  donos: 'Domingos Santos e Sandy Moura',
  morada: 'Ladoeiro, Idanha-a-Nova · Beira Baixa',
};

// Pontos do mapa, em píxeis da imagem aérea (1774 × 887), pela ordem e nas posições que o Eduardo marcou
// (imagem de referência "satelite-mapa - cópia.png", a 07/11/2026; pontos 10 e 11 a 08/11/2026).
export type Ponto = { id: string; x: number; y: number; nome: string; tipo: string; texto: string; foto?: Foto };
export const pontos: Ponto[] = [
  { id: 'casa', x: 1150, y: 383, nome: 'Casas do Beco', tipo: 'A nossa casa', foto: fotos.fachada,
    texto: 'Numa rua sossegada da aldeia. É daqui que se parte a pé para tudo o resto.' },
  { id: 'fonte', x: 601, y: 391, nome: 'Fonte Grande D. Sebastião', tipo: 'Património', foto: fotos.fonte,
    texto: 'Fonte de granito de 1571, do tempo de D. Sebastião, com a coroa e o brasão real esculpidos e o tanque à frente.' },
  { id: 'largo', x: 588, y: 446, nome: 'Largo do Cruzeiro do Ladoeiro', tipo: 'Centro da aldeia', foto: fotos.largo,
    texto: 'O pinheiro manso, o cruzeiro e a esplanada à sombra da laranjeira, mesmo ao lado da Fonte Grande.' },
  { id: 'casa-santos', x: 100, y: 407, nome: 'Casa Santos', tipo: 'Comércio local', foto: fotos.casaSantos,
    texto: 'A loja da aldeia: drogaria, gás e um pouco de tudo o que faz falta numa casa.' },
  { id: 'capela', x: 19, y: 475, nome: 'Capela do Espírito Santo', tipo: 'Património', foto: fotos.capela,
    texto: 'Pequena capela caiada, com cantaria de granito e a data de 1883 gravada na fachada, rodeada de oliveiras antigas.' },
  { id: 'igreja', x: 974, y: 356, nome: 'Igreja Matriz do Ladoeiro', tipo: 'Património', foto: fotos.igreja,
    texto: 'A igreja principal da aldeia, com a torre do sino e do relógio, cantaria de granito e o adro rodeado de oliveiras.' },
  { id: 'piscina', x: 1465, y: 242, nome: 'Piscina Municipal do Ladoeiro', tipo: 'No verão', foto: fotos.piscina,
    texto: 'Piscina ao ar livre, com toldos e espreguiçadeiras, para os dias de calor da Beira Baixa.' },
  { id: 'palco', x: 522, y: 291, nome: 'Palco Multiusos', tipo: 'Festas e espetáculos', foto: fotos.palco,
    texto: 'O palco coberto da aldeia, junto ao Centro de Recreio, num recinto largo onde se juntam as festas.' },
  { id: 'festival', x: 1309, y: 251, nome: 'Festival da Melancia', tipo: 'No verão', foto: fotos.festival,
    texto: 'O recinto onde a aldeia celebra a melancia do Ladoeiro, com bancas, música e muita fruta.' },
  { id: 'ribeiro', x: 495, y: 546, nome: 'Ribeiro das Lajes', tipo: 'Património', foto: fotos.ribeiro,
    texto: 'Era aqui que noutros tempos se lavava a roupa. Ficaram as pedras, o tanque e a água corrente, num recanto fresco à sombra das árvores.' },
  { id: 'chafariz', x: 498, y: 347, nome: 'Chafariz Novo', tipo: 'Património', foto: fotos.chafariz,
    texto: 'Chafariz caiado com o arco pintado de laranja, junto ao recinto do Palco Multiusos, à beira dos olivais.' },
];

// Lugares longe da aldeia, fora da fotografia aérea: aparecem na lista da página do mapa, sem ponto no mapa.
export const foraDoMapa: Omit<Ponto, 'x' | 'y'>[] = [
  { id: 'fonte-pias', nome: 'Fonte das Pias', tipo: 'Património', foto: fotos.fontePias,
    texto: 'Fonte caiada com a bica e as pias de pedra em fila, onde corre a água. Ao lado há um telheiro com mesas para merendas.' },
];

// Reservas pelo site: desligadas até o cliente querer reservas e pagamentos online. Enquanto for false,
// /reservas mostra ReservasBrevemente (contactos) e a página completa (Reservas.tsx) fica guardada.
export const RESERVAS_ABERTAS = false;

export const telefoneLink = `tel:${contactos.telefone.replace(/\s/g, '')}`;

// Localização da casa dada pelo Eduardo a 08/11/2026 (39°50'05.6"N 7°15'36.8"W). O link abre a app do
// Google Maps no telemóvel e o site no computador.
export const localizacao = {
  texto: '39°50′05.6″N · 7°15′36.8″W',
  googleMaps: 'https://www.google.com/maps/search/?api=1&query=39.834889%2C-7.260222',
};
