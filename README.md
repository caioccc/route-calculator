
# Sistema de Cálculo de Rotas

Sistema web para cálculo de rotas, custos de combustível e gerenciamento de trajetos. Desenvolvido com Next.js, TypeScript, Mantine UI e Leaflet.

## 🚀 Funcionalidades

- ✅ Cálculo de rotas com múltiplas paradas
- ✅ Estimativa de consumo e custo de combustível
- ✅ Opção de calcular trajeto de ida e volta
- ✅ Autocomplete de endereços (OpenStreetMap/Nominatim)
- ✅ Visualização interativa no mapa (Leaflet + OSRM)
- ✅ Salvamento de rotas no navegador (localStorage)
- ✅ Histórico de rotas anteriores
- ✅ Interface responsiva e moderna

## 📋 Requisitos

- Node.js 18+
- npm ou yarn

## 🔧 Instalação

1. Clone ou crie a pasta do projeto:
```bash
mkdir route-calculator
cd route-calculator
```

2. Copie todos os arquivos do projeto para a pasta criada, mantendo a estrutura de diretórios.

3. Instale as dependências:
```bash
npm install
```

## 🏃 Executando Localmente

### Modo de desenvolvimento:
```bash
npm run dev
```

Acesse `http://localhost:3000` no navegador.

### Build de produção:
```bash
npm run build
npm start
```

## 📦 Deploy no Netlify

### Opção 1: Usando o Plugin Oficial do Netlify (Recomendado)

1. Crie uma conta no [Netlify](https://www.netlify.com/)

2. Instale o Netlify CLI (opcional, para deploy via terminal):
```bash
npm install -g netlify-cli
```

3. Faça o build do projeto:
```bash
npm run build
```

4. **Deploy via Interface Web:**
   - Conecte seu repositório Git ao Netlify
   - Configure o build:
     - Build command: `npm run build`
     - Publish directory: `.next`
   - O Netlify detectará automaticamente Next.js e usará o plugin `@netlify/plugin-nextjs`

5. **Deploy via CLI:**
```bash
netlify deploy --prod
```

### Opção 2: Export Estático (Limitado)

⚠️ **Limitações:** Esta opção não suporta:
- API Routes
- Server-Side Rendering (SSR)
- Incremental Static Regeneration (ISR)

Para usar export estático:

1. Descomente as linhas no `next.config.js`:
```javascript
output: 'export',
images: {
  unoptimized: true,
},
```

2. Execute:
```bash
npm run build
```

3. Faça upload da pasta `out/` para o Netlify

### Opção 3: Deploy no Vercel (Recomendado como alternativa)

O Next.js funciona perfeitamente no Vercel com zero configuração:

1. Crie uma conta no [Vercel](https://vercel.com/)
2. Conecte seu repositório
3. Deploy automático!

## ⚠️ Limitações e Observações Importantes

### APIs Públicas

Este projeto usa APIs públicas gratuitas que possuem limitações:

1. **Nominatim (OpenStreetMap):**
   - Limite: ~1 requisição por segundo
   - Para uso intenso, considere:
     - Hospedar sua própria instância do Nominatim
     - Usar serviços pagos (MapBox, Google Maps Geocoding API)

2. **OSRM (Open Source Routing Machine):**
   - API pública pode ter limite de requisições
   - Para produção, considere:
     - Hospedar sua própria instância do OSRM
     - Usar alternativas (GraphHopper, MapBox Directions)

### CORS

Algumas requisições podem ser bloqueadas por CORS dependendo do ambiente. Se encontrar problemas:

- Use um proxy reverso
- Configure headers CORS no servidor
- Use APIs que suportam CORS

### localStorage

- Dados salvos apenas no navegador do usuário
- Limpeza do cache do navegador remove as rotas salvas
- Não há sincronização entre dispositivos
- Para armazenamento persistente em produção, considere:
  - Backend com banco de dados
  - Firebase/Supabase
  - API própria

### Performance

- Cache de geocoding em memória ajuda a reduzir requisições
- Debounce (300ms) evita sobrecarga nas sugestões de endereço
- Considere implementar cache em localStorage para geocoding também

## 🛠️ Tecnologias Utilizadas

- **Next.js 14** - Framework React
- **TypeScript** - Tipagem estática
- **Mantine UI** - Componentes de interface
- **mantine-datatable** - Tabela de dados
- **Leaflet** - Mapas interativos
- **leaflet-routing-machine** - Cálculo de rotas
- **leaflet-control-geocoder** - Geocoding
- **leaflet.locatecontrol** - Geolocalização
- **react-hook-form** - Gerenciamento de formulários
- **zod** - Validação de dados
- **axios** - Requisições HTTP
- **date-fns** - Formatação de datas

## 📁 Estrutura do Projeto
````
route-calculator/
├── components/       # Componentes React
├── hooks/           # Hooks customizados
├── pages/           # Páginas Next.js
├── services/        # Serviços de API
├── styles/          # Estilos globais
├── types/           # Definições TypeScript
├── utils/           # Utilitários
└── public/          # Arquivos estáticos
````

## 🎯 Como Usar

Digite o endereço de origem - Use o campo com autocomplete
Adicione destinos - Clique em "Adicionar parada" para múltiplos pontos
Configure consumo e preço - Informe km/l e preço do combustível
Calcule a rota - Clique no botão "Calcular Rota"
Visualize no mapa - A rota será desenhada automaticamente
Salve para referência - Use o menu para salvar rotas calculadas
Consulte histórico - Acesse "Rotas anteriores" para rever rotas salvas

## 🐛 Troubleshooting
Mapa não aparece

Verifique se os estilos do Leaflet foram carregados
Confira o console do navegador por erros
Certifique-se que o elemento #map tem altura definida

Erros de geocoding

Respeite o limite de requisições do Nominatim
Adicione delays entre requisições se necessário
Verifique sua conexão com internet

Build falha

Limpe a pasta .next: rm -rf .next
Limpe node_modules e reinstale: rm -rf node_modules && npm install
Verifique versões do Node.js (requer 18+)

## 📝 Licença
Este projeto é de código aberto para fins educacionais.
🤝 Contribuindo
Contribuições são bem-vindas! Sinta-se à vontade para abrir issues ou pull requests.

## 6. Notas do Desenvolvedor

### Decisões Técnicas Importantes

#### 1. **Uso de OSRM Público**
- Optei por usar a API pública do OSRM (`router.project-osrm.org`) para simplificar o setup inicial
- **Motivo**: Zero configuração necessária, perfeito para desenvolvimento e protótipos
- **Limitação**: Para produção, é essencial hospedar própria instância ou usar serviço pago
- **Alternativas**: GraphHopper, MapBox Directions, Google Maps Directions API

#### 2. **Cache de Geocoding**
- Implementei cache em memória (Map) para reduzir chamadas à API do Nominatim
- **Motivo**: Nominatim tem limite estrito de 1 req/segundo, cache evita bloqueios
- **Melhoria futura**: Persistir cache no localStorage com TTL (Time To Live)

#### 3. **Debounce nas Sugestões**
- Hook `useDebounce` com 300ms de delay para autocomplete
- **Motivo**: Evita sobrecarga de requisições durante digitação rápida
- **UX**: Balanço entre responsividade e eficiência

#### 4. **localStorage para Persistência**