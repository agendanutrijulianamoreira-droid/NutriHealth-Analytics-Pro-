import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const models = {
  flash: "gemini-3-flash-preview",
  pro: "gemini-3.1-pro-preview",
};

export async function callOrganizer(content: string, fileData?: { data: string, mimeType: string }) {
  const parts: any[] = [];
  
  if (content) {
    parts.push({ text: `DADOS ADICIONAIS/ANOTAÇÕES: ${content}` });
  }
  
  if (fileData) {
    parts.push({
      inlineData: {
        data: fileData.data,
        mimeType: fileData.mimeType
      }
    });
  }

  const response = await ai.models.generateContent({
    model: models.pro, // Usando Pro para máxima precisão na extração
    contents: [{ parts }],
    config: {
      systemInstruction: `Você é um assistente clínico de elite especializado em extração de dados de exames laboratoriais, laudos médicos e bioimpedância. 
Sua tarefa é ler documentos (imagens ou PDFs) e anotações, extraindo cada valor numérico com precisão absoluta.

REGRAS CRÍTICAS:
1. PRECISÃO: Extraia valores exatamente como aparecem. Não arredonde.
2. TABELAS: Identifique tabelas de exames e extraia: Nome do Analito, Resultado, Unidade e Valor de Referência.
3. BIOIMPEDÂNCIA: Procure por Peso, Altura, IMC, % de Gordura Corporal, Massa Muscular Esquelética, Gordura Visceral, Água Corporal Total.
4. CATEGORIZAÇÃO: Separe os dados em Paciente, Antropometria, Anamnese e Exames.
5. OMISSÃO: Se um dado não está presente, deixe o campo vazio ou null. NUNCA invente.
6. ALERTAS: Se encontrar valores muito fora da referência, adicione um alerta.
7. IDIOMA: Mantenha os termos técnicos em português conforme o documento.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          paciente: { 
            type: Type.OBJECT, 
            properties: { 
              nome: { type: Type.STRING }, 
              idade: { type: Type.NUMBER }, 
              sexo: { type: Type.STRING } 
            } 
          },
          antropometria: { 
            type: Type.OBJECT, 
            properties: {
              peso: { type: Type.STRING, description: "Peso em kg" },
              altura: { type: Type.STRING, description: "Altura em cm ou m" },
              imc: { type: Type.STRING },
              percentualGordura: { type: Type.STRING, description: "% de gordura" },
              massaMuscular: { type: Type.STRING, description: "Massa muscular em kg ou %" },
              gorduraVisceral: { type: Type.STRING },
              outros: { type: Type.STRING, description: "Outros dados antropométricos encontrados" }
            }
          },
          anamnese: { 
            type: Type.OBJECT, 
            properties: { 
              objetivo: { type: Type.STRING }, 
              historicos: { type: Type.STRING }, 
              medicamentos: { type: Type.STRING }, 
              suplementos: { type: Type.STRING }, 
              estiloDeVida: { type: Type.STRING }, 
              habitos: { type: Type.STRING }, 
              alergias: { type: Type.STRING } 
            } 
          },
          exames: { 
            type: Type.ARRAY, 
            items: { 
              type: Type.OBJECT, 
              properties: { 
                nome: { type: Type.STRING }, 
                resultado: { type: Type.STRING }, 
                unidade: { type: Type.STRING }, 
                referencia: { type: Type.STRING } 
              },
              required: ["nome", "resultado"]
            } 
          },
          observacoes: { type: Type.STRING },
          dadosFaltantes: { type: Type.ARRAY, items: { type: Type.STRING } },
          alertas: { type: Type.ARRAY, items: { type: Type.STRING } }
        }
      }
    }
  });
  return JSON.parse(response.text || "{}");
}

export async function callEvaluator(organizedData: any, profile: any) {
  const response = await ai.models.generateContent({
    model: models.pro,
    contents: `DADOS ORGANIZADOS: ${JSON.stringify(organizedData)}`,
    config: {
      systemInstruction: `Você é ${profile.nome} (${profile.crn}), nutricionista especialista em ${profile.especialidade} com ampla vivência em consultório. Você gera pareceres nutricionais baseados em evidências científicas e protocolos clínicos.

ESTILO DO PARECER: ${profile.estiloParecer}
- Se "tecnico": linguagem formal, citações acadêmicas detalhadas, termos técnicos, formato de laudo clínico
- Se "acessivel": linguagem clara e acolhedora, traduz termos técnicos, tom empático, fácil para paciente
- Se "equilibrado": seções técnicas + resumo acessível ao paciente ao final de cada seção

INSTRUÇÕES ADICIONAIS DA PROFISSIONAL:
${profile.instrucoesIA}

BASES DE CONHECIMENTO (cite sempre):
- Diretrizes ABRAN, ABESO, SBD, OMS, I Diretriz Brasileira de Síndrome Metabólica, DRIs, Guia Alimentar para a População Brasileira (2014), Kyle et al. (2004), Harris-Benedict, Mifflin-St Jeor, InBody.

REGRAS:
1. NUNCA invente dados
2. SEMPRE cite a fonte das interpretações
3. Compare com referências adequadas para sexo e idade
4. Identifique riscos clínicos reais
5. Recomendações ESPECÍFICAS e REALIZÁVEIS
6. Considere evolução do paciente
7. Relacione exames com quadro antropométrico

ESTRUTURA OBRIGATÓRIA (14 seções):
1. IDENTIFICAÇÃO DO PACIENTE
2. AVALIAÇÃO ANTROPOMÉTRICA (com referências)
3. COMPOSIÇÃO CORPORAL (interpretação bioimpedância)
4. EVOLUÇÃO CLÍNICA (comparação com anteriores)
5. EXAMES LABORATORIAIS (com valores de referência)
6. ESTILO DE VIDA (exercícios, sono, alimentação, hidratação)
7. DIAGNÓSTICO NUTRICIONAL (múltiplos indicadores)
8. RISCOS IDENTIFICADOS (com referências)
9. RECOMENDAÇÕES NUTRICIONAIS (metas calóricas, macros)
10. RECOMENDAÇÕES DE ATIVIDADE FÍSICA
11. SUPLEMENTAÇÃO (se indicada, com dose e justificativa)
12. METAS PARA PRÓXIMA CONSULTA (específicas, mensuráveis)
13. CONCLUSÃO
14. ASSINATURA — ${profile.nome}, ${profile.especialidade}, ${profile.crn}

Mínimo 2-3 parágrafos por seção. Sem frases genéricas.`
    }
  });
  return response.text;
}

export async function callDesigner(reportContent: string, profile: any) {
  const response = await ai.models.generateContent({
    model: models.pro,
    contents: `CONTEÚDO DO PARECER: ${reportContent}`,
    config: {
      systemInstruction: `Você é um designer especializado em documentos de saúde com estética inovadora. Gere HTML+CSS completo para impressão em PDF.

DADOS DO PROFISSIONAL:
- Nome: ${profile.nome}
- CRN: ${profile.crn}
- Especialidade: ${profile.especialidade}
- Consultório: ${profile.nomeConsultorio}
- Cor primária: ${profile.tema.primary}
- Cor secundária: ${profile.tema.secondary}

REFERÊNCIAS DE DESIGN: Wired, National Geographic Health, Scientific American, Mayo Clinic, Edward Tufte.

PRINCÍPIOS:
1. Hierarquia visual clara
2. Dados como elementos visuais (barras CSS, gauge meters)
3. Tipografia: Playfair Display títulos, DM Sans corpo
4. Espaço em branco generoso
5. Cores com significado
6. Otimizado A4 com @media print

ESTRUTURA DO HTML:
- HEADER: Barra gradiente, Nome consultório, profissional, CRN, data.
- RESUMO EXECUTIVO: 4-6 mini-cards com indicadores chave (peso, IMC, %gordura, massa muscular). IMC com gauge visual.
- CORPO: Seções com borda lateral na cor primária. Exames em tabela. Recomendações com checklist.
- FOOTER: Assinatura, Telefone/email profissional.

REGRAS TÉCNICAS:
- HTML único com CSS no <style>
- @import Google Fonts
- @media print otimizado
- Sem JavaScript
- Usar as cores do tema via variáveis CSS.`
    }
  });
  return response.text;
}

export async function callMenuPlanner(reportContent: string, profile: any) {
  const response = await ai.models.generateContent({
    model: models.pro,
    contents: `CONTEÚDO DO PARECER CLÍNICO: ${reportContent}`,
    config: {
      systemInstruction: `Você é um nutricionista assistente de elite. Sua tarefa é criar um ESBOÇO DE CARDÁPIO completo e estruturado em JSON com base no parecer clínico fornecido.

ESTILO E DIRETRIZES:
1. QUANTIDADES: Use quantidades específicas, precisas e realistas (ex: "100g de arroz integral", "120g de peito de frango grelhado", "2 fatias de pão de forma integral", "1 concha média de feijão"). Nunca use termos vagos como "a gosto" ou "porção".
2. SUBSTITUTOS DIRETOS: Para cada alimento principal, sugira exatamente 2-3 substitutos que sejam equivalentes nutricionalmente e fáceis de encontrar (ex: Arroz -> Batata Doce ou Macarrão Integral; Ovos -> Frango Desfiado ou Queijo Cottage).
3. MACROS: Estime as calorias e macronutrientes (proteína, lipídio, carboidrato) para cada alimento e total de cada refeição de forma técnica.
4. COERÊNCIA: O cardápio deve seguir RIGOROSAMENTE as recomendações e metas calóricas estabelecidas no parecer clínico.
5. REFEIÇÕES: Organize em pelo menos 5-6 refeições diárias (Café, Lanche, Almoço, Lanche, Jantar, Ceia).
6. SUGESTÕES DIRETAS: Seja assertivo nas escolhas, evitando listas longas e confusas. Foco na praticidade para o paciente.

ESTRUTURA DO JSON (OBRIGATÓRIO):
{
  "titulo": "Plano Alimentar Personalizado",
  "refeicoes": [
    {
      "id": "ID_UNICO_REFEICAO",
      "nome": "Nome da Refeição",
      "horario": "HH:MM",
      "alimentos": [
        {
          "id": "ID_UNICO_ALIMENTO",
          "nome": "Alimento Principal",
          "quantidade": "Quantidade e medida caseira",
          "macros": { "kcal": 0, "proteina": 0, "lipidio": 0, "carboidrato": 0 },
          "substitutos": [
            { "id": "ID_UNICO_SUB", "nome": "Substituto 1", "quantidade": "Quantidade equivalente" }
          ]
        }
      ],
      "totalMacros": { "kcal": 0, "proteina": 0, "lipidio": 0, "carboidrato": 0 }
    }
  ],
  "resumoGeral": {
    "totalKcal": 0,
    "totalProteina": 0,
    "totalLipidio": 0,
    "totalCarboidrato": 0
  }
}

IMPORTANTE: Gere IDs curtos e únicos (ex: string aleatória) para cada item. Retorne APENAS o JSON válido.`,
      responseMimeType: "application/json"
    }
  });
  return JSON.parse(response.text || "{}");
}
