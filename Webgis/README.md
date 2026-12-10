# Geo Portal Rio Doce Mais Vida - WebGIS Territorial e Ambiental

Geoportal interativo moderno, completo e amigável para visualização, consulta e análise territorial e ambiental da **Bacia Hidrográfica do Rio Doce**.

---

## 🗺️ Camadas Integradas

O portal conta com **4 camadas espaciais integradas e sincronizadas**:

### 1. Análises Ambientais & Temáticas
- **Análise Multicritério de Priorização (`multicriterio.geojson`)**:
  - **838 áreas classificadas** segundo o grau de prioridade ambiental para conservação e restauração:
    - 🔴 **Muito alto (119 áreas)**: Prioridade crítica/imediata.
    - 🟠 **Alta (161 áreas)**: Alta vulnerabilidade/relevância.
    - 🟡 **Médio (198 áreas)**: Prioridade intermediária.
    - 🟢 **Baixo (199 áreas)**: Baixo impacto relativo.
    - 🔵 **Muito baixo (161 áreas)**: Menor vulnerabilidade.
  - Estilização em gradiente com opacidade ajustável, filtro rápido por classe de prioridade e dados integrados na tabela de atributos.
- **Mancha de Rejeito (`mancha_rejeito.geojson`)**:
  - Camada temática preparada para delimitação e sobreposição de área de impacto.

### 2. Limites & Divisões Territoriais
- **123 Municípios do Polo Total (`municipios_polo_total.geojson`)**:
  - Malha completa de todos os 123 municípios integrantes da Bacia do Rio Doce (54.684,92 km²).
  - Consulta interativa por município: nome, código IBGE, área territorial (km²), ano de criação e gentílico.
- **Limite Geral da Bacia / Polo Total (`limite_polo_total.geojson`)**:
  - Perímetro exterior consolidado da Bacia do Rio Doce em destaque âmbar.

---

## 🌍 Mapas de Fundo (Basemaps)

1. **OpenStreetMap**: Cartografia padrão colaborativa.
2. **Satélite Esri (World Imagery)**: Ortoimagens aéreas de alta definição.
3. **Satélite Híbrido (Esri + Vias)**: Satélite com nomes de cidades, distritos e rodovias.
4. **CartoDB Positron**: Fundo limpo e claro, ideal para destacar as cores do Multicritério.
5. **CartoDB Dark Matter**: Modo escuro de alto contraste.
6. **OpenTopoMap**: Relevo sombreado e curvas de nível.

---

## 🚀 Principais Funcionalidades

- **Renderização Acelerada por Hardware (HTML5 Canvas)**: Renderiza com alta fluidez os polígonos da bacia e da análise multicritério simultaneamente.
- **Busca Global de Municípios**: Busca dinâmica por **Nome do Município** ou **Código IBGE** (ex: *Mariana*, *Ipatinga*, *Itabira*, *Governador Valadares*), centralizando e destacando a feição instantaneamente.
- **Filtro Rápido Multicritério**: Filtragem instantânea por classe de prioridade ambiental com atualização automática no mapa, legenda, indicadores e tabela.
- **Tabela de Atributos Multi-Camada (Gaveta Inferior)**:
  - Alternância imediata entre:
    - 📈 *Análise Multicritério (838 registros)*
    - 🏙️ *Municípios do Polo (123 registros)*
  - Filtro em tempo real por texto, ordenação de colunas e botões de **Exportar CSV (Excel)** e **GeoJSON**.
- **Painel de Indicadores e Estatísticas**:
  - Gráficos integrados com Chart.js:
    - Gráfico de Rosca das 5 Classes Multicritério.
    - Gráfico de Barras dos Maiores Municípios da Bacia (km²).
- **Ferramentas de Medição Espacial**: Régua geodésica de distâncias (m/km) e polígono para áreas (m²/ha).
- **Exportação de Mapa**: Captura de imagem PNG com cabeçalho oficial *Geo Portal Rio Doce Mais Vida*.

---

## 💻 Como Executar

- **Opção 1:** Dê um duplo clique no arquivo `iniciar_portal.bat` ou abra diretamente o `index.html`.
- **Opção 2:** Execute `node server.js` no terminal da pasta e acesse `http://127.0.0.1:8080`.
