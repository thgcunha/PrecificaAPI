import type { CategoriaCanal } from './canais';

interface ModeloCanal {
  modelo: string;
  nome: string;
  tipo: CategoriaCanal;
  comissao?: string;
  taxaPagamento?: string;
  taxaEntrega?: string;
}

export const modelosCanal: readonly ModeloCanal[] = [
  { modelo: 'BALCAO', nome: 'Balcão', tipo: 'PRESENCIAL' },
  { modelo: 'MAQUININHA', nome: 'Maquininha', tipo: 'PRESENCIAL' },
  { modelo: 'IFOOD', nome: 'iFood', tipo: 'MARKETPLACE' },
  { modelo: 'WHATSAPP', nome: 'WhatsApp', tipo: 'PRESENCIAL' },
  {
    modelo: 'MAQUININHA_CREDITO',
    nome: 'Maquininha · Crédito',
    tipo: 'PRESENCIAL',
  },
  {
    modelo: 'MAQUININHA_DEBITO',
    nome: 'Maquininha · Débito',
    tipo: 'PRESENCIAL',
  },
  { modelo: 'INSTAGRAM', nome: 'Instagram / Direct', tipo: 'PRESENCIAL' },
  { modelo: 'TELEFONE', nome: 'Telefone', tipo: 'PRESENCIAL' },
  { modelo: 'ENCOMENDA', nome: 'Encomenda / Evento', tipo: 'PRESENCIAL' },
  { modelo: 'ATACADO', nome: 'Revenda / Atacado', tipo: 'PRESENCIAL' },
  {
    modelo: '99FOOD',
    nome: '99Food',
    tipo: 'MARKETPLACE',
    taxaPagamento: '3.2',
    taxaEntrega: '4.5',
  },
  { modelo: 'KEETA', nome: 'Keeta', tipo: 'MARKETPLACE' },
  { modelo: 'RAPPI', nome: 'Rappi', tipo: 'MARKETPLACE' },
  { modelo: 'AIQFOME', nome: 'Aiqfome', tipo: 'MARKETPLACE' },
  { modelo: 'ANOTA_AI', nome: 'Anota AI', tipo: 'CARDAPIO_DIGITAL' },
  { modelo: 'CARDAPIO_WEB', nome: 'Cardápio Web', tipo: 'CARDAPIO_DIGITAL' },
  { modelo: 'SITE_PROPRIO', nome: 'Site próprio', tipo: 'CARDAPIO_DIGITAL' },
  {
    modelo: 'DELIVERY_PROPRIO',
    nome: 'Delivery próprio',
    tipo: 'ENTREGA_PROPRIA',
  },
  {
    modelo: 'PERSONALIZADO',
    nome: 'Canal personalizado',
    tipo: 'PERSONALIZADO',
  },
];
