# Geo Portal Rio Doce Mais Vida - WebGIS Territorial e Ambiental

Geoportal interativo moderno, completo e amigável para visualização, consulta e análise territorial e ambiental do município de **Mariana - MG** (Bacia Hidrográfica do Rio Doce).

---

## 🗺️ Camadas Integradas

O portal carrega e sincroniza automaticamente todas as camadas espaciais da pasta:

1. **Limite Municipal de Mariana (`munic_mariana.geojson`)**:
   - Polígono oficial do perímetro territorial do município (IBGE: `3140001`).
   - Área territorial: **1.193,86 km²**.
   - Fundação: **1711** (Carta Régia de 08/04/1711).
   - Estilização com contorno tracejado e preenchimento suave com controle de opacidade.

2. **Cadastro Ambiental Rural - Passivo de Reserva Legal (`car_passivo_rl_mariana.geojson`)**:
   - **458 imóveis rurais** cadastrados no CAR com passivos ambientais em Mariana.
   - Atributos por imóvel:
     - `cod_imovel`: Código único do CAR (ex: `MG-3140001-...`).
     - `num_area`: Área total do imóvel em hectares (ha).
     - `mod_fiscal`: Classificação em Módulos Fiscais (MF).
     - `pas_rl`: Passivo de Reserva Legal em hectares (ha).
     - `pas_app`: Passivo de Área de Preservação Permanente (APP) em hectares (ha).
     - `pas_aur`: Passivo de Área de Uso Restrito (AUR) em hectares (ha).

---

## 🌍 Mapas de Fundo (Basemaps)

O portal oferece alternância instantânea entre 6 mapas base profissionais:

1. **OpenStreetMap**: Cartografia padrão internacional, rápida e detalhada.
2. **Satélite Esri (World Imagery)**: Ortofotografia aérea de alta resolução.
3. **Satélite + Vias (Híbrido)**: Imagem de satélite sobreposta com rodovias, hidrografia e topônimos.
4. **CartoDB Positron**: Fundo cartográfico claro e minimalista, ideal para destacar sobreposições temáticas.
5. **CartoDB Dark Matter**: Modo escuro de alto contraste para análise noturna.
6. **OpenTopoMap**: Mapa topográfico com curvas de nível e relevo sombreado.

---

## 🚀 Principais Funcionalidades

- **Classificação Temática Dinâmica (Choropleth)**:
  - *Por Passivo de Reserva Legal (ha)*: Gradiente amarelo/laranja/vermelho/vinho com legenda em tempo real.
  - *Por Passivo de APP (ha)*: Classificação com destaque para cursos d'água e nascentes.
  - *Por Módulos Fiscais*: Minifúndio (<1 MF), Pequena (1-4 MF), Média (4-15 MF) e Grande (>15 MF).
  - *Por Área Total do Imóvel (ha)*: Do pequeno produtor aos grandes latifúndios.
  - *Estilo Institucional / QGIS*: Cor única violeta com transparência.
- **Legenda Interativa Inteligente**: Exibe as faixas, cores e a contagem exata de imóveis em cada classe.
- **Filtros Espaciais e Alfanuméricos**:
  - Filtragem por porte do imóvel (Módulos Fiscais).
  - Filtro por faixa de déficit mínimo de Reserva Legal.
- **Busca Global Instantânea**: Campo de busca com auto-completar pelo código CAR com zoom e realce automático.
- **Tabela de Atributos Interativa (Drawer)**:
  - Tabela com todos os registros e busca dinâmica.
  - Ordenação por qualquer coluna clicando no cabeçalho.
  - Ação **"Ver no Mapa"** para cada linha.
  - **Exportar CSV**: Gera arquivo para Excel com separadores e codificação UTF-8 compatíveis.
  - **Exportar GeoJSON**: Baixa os dados filtrados diretamente.
- **Ferramentas de Medição Espacial**:
  - Medição de Distâncias (Régua com cálculo geodésico em metros e km).
  - Medição de Áreas (Cálculo esférico em hectares e m²).
- **Painel de Indicadores e Estatísticas (Analytics)**:
  - Cards de KPIs (Total de Imóveis, Área total mapeada, Soma de passivos RL e APP).
  - Gráfico de Rosca: Distribuição por classe fundiária.
  - Gráfico de Barras: Top maiores passivos do município.
- **Captura e Exportação de Mapa**: Botão de exportação para gerar imagem PNG do mapa com cabeçalho oficial.
- **Barra de Coordenadas em Tempo Real**: Coordenadas do cursor (Lat/Long) e nível de zoom no rodapé.
- **Design Responsivo & Amigável**: Funciona em desktops, tablets e smartphones com layout limpo e intuitivo.

---

## 💻 Como Executar o WebGIS

### Método 1: Duplo clique direto (Mais Fácil)
1. Dê um duplo clique no arquivo **`iniciar_portal.bat`** ou abra diretamente o arquivo **`index.html`** no seu navegador preferido (Chrome, Edge, Firefox, Brave, Safari).
2. O portal abrirá imediatamente com todas as camadas e ferramentas carregadas!

### Método 2: Servidor Local
Execute no terminal da pasta `c:\Webgis`:
```bash
node server.js
```
E acesse no navegador: `http://localhost:8080`

---

## 📊 Estatísticas Consolidadas da Base de Dados

- **Total de Imóveis com Passivo:** 458
- **Área Total Mapeada:** 79.536,99 hectares (~66,6% do território de Mariana)
- **Passivo Total de Reserva Legal:** 3.707,01 hectares
- **Passivo Total de APP:** 1.427,02 hectares
- **Média de Passivo RL por Imóvel:** 8,09 ha
- **Distribuição Fundiária:**
  - Minifúndio (< 1 MF): 202 imóveis (44,1%)
  - Pequena Propriedade (1-4 MF): 160 imóveis (34,9%)
  - Média Propriedade (4-15 MF): 60 imóveis (13,1%)
  - Grande Propriedade (> 15 MF): 36 imóveis (7,9%)
