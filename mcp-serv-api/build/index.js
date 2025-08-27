import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import dotenv from "dotenv";
import fetch from "node-fetch";
// Load environment variables
dotenv.config();
const SERPAPI_KEY = process.env.SERPAPI_KEY;
if (!SERPAPI_KEY) {
    console.error("La variable de SERPAPI_KEY no fue encontrada. Por favor, configura tu llave de SerpApi en el archivo .env.");
    process.exit(1);
}
const SERPAPI_BASE_URL = "https://serpapi.com/search";
const DEFAULT_TIMEOUT = 10000; // ms
const DEFAULT_RESULTS_LIMIT = 5;
// Create an MCP server
const server = new McpServer({
    name: "WebSearchServer",
    version: "1.0.0"
});
async function makeSerpApiRequest(params) {
    const requestParams = { ...params, api_key: SERPAPI_KEY };
    const url = SERPAPI_BASE_URL + "?" + new URLSearchParams(requestParams).toString();
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT);
        const response = await fetch(url, { signal: controller.signal });
        clearTimeout(timeoutId);
        if (!response.ok) {
            throw new Error(`HTTP error from SerpApi: ${response.status}`);
        }
        const data = await response.json();
        return data;
    }
    catch (e) {
        if (e.type === "request-timeout") {
            throw new Error("Request to SerpApi timed out");
        }
        throw new Error(`Request to SerpApi failed: ${e.message}`);
    }
}
// General search tool
async function generalSearchTool(args) {
    const { query, num_results } = args;
    try {
        const params = { q: query, num: num_results, engine: "google" };
        const response_data = await makeSerpApiRequest(params);
        const organic_results = response_data.organic_results || [];
        if (!organic_results.length) {
            return {
                content: [{
                        type: "text",
                        text: "No se encontraron resultados orgánicos."
                    }]
            };
        }
        const formatted_results = organic_results.slice(0, num_results).map((result, i) => `## ${i + 1}. ${result.title || "Sin título"}\n**Link**: ${result.link || "Sin enlace"}\n**Snippet**: ${result.snippet || "Sin resumen"}\n`);
        return {
            content: [{
                    type: "text",
                    text: formatted_results.join("\n\n")
                }]
        };
    }
    catch (e) {
        return {
            content: [{
                    type: "text",
                    text: `Error al realizar la búsqueda general: ${e.message}`
                }]
        };
    }
}
// News search tool
async function newsSearchTool(args) {
    const { query, num_results } = args;
    try {
        const params = { q: query, num: num_results, engine: "google_news" };
        const response_data = await makeSerpApiRequest(params);
        const news_results = response_data.news_results || [];
        if (!news_results.length) {
            return {
                content: [{
                        type: "text",
                        text: "No se encontraron resultados de noticias."
                    }]
            };
        }
        const formatted_results = news_results.slice(0, num_results).map((result, i) => `## ${i + 1}. ${result.title || "Sin título"}\n**Source**: ${result.source || "Sin fuente"}\n**Date**: ${result.date || "Sin fecha"}\n**Link**: ${result.link || "Sin enlace"}\n**Snippet**: ${result.snippet || "Sin resumen"}\n`);
        return {
            content: [{
                    type: "text",
                    text: formatted_results.join("\n\n")
                }]
        };
    }
    catch (e) {
        return {
            content: [{
                    type: "text",
                    text: `Error al realizar la búsqueda de noticias: ${e.message}`
                }]
        };
    }
}
// Product search tool
async function productSearchTool(args) {
    const { query, num_results } = args;
    try {
        const params = { q: query, num: num_results, engine: "google_shopping", shopping_intent: "high" };
        const response_data = await makeSerpApiRequest(params);
        const product_results = response_data.shopping_results || [];
        if (!product_results.length) {
            return {
                content: [{
                        type: "text",
                        text: "No se encontraron resultados de productos."
                    }]
            };
        }
        const formatted_results = product_results.slice(0, num_results).map((result, i) => `## ${i + 1}. ${result.title || "Sin título"}\n**Price**: ${result.price || "Sin precio"}\n**Rating**: ${result.rating || "Sin calificación"}\n(${result.reviews || "Sin reseñas"})\n**Source**: ${result.source || "Sin fuente"}\n**Link**: ${result.link || "Sin enlace"}\n`);
        return {
            content: [{
                    type: "text",
                    text: formatted_results.join("\n\n")
                }]
        };
    }
    catch (e) {
        return {
            content: [{
                    type: "text",
                    text: `Error al realizar la búsqueda de productos: ${e.message}`
                }]
        };
    }
}
// Q&A search tool
async function qaSearchTool(args) {
    const { question } = args;
    try {
        const params = { q: question, engine: "google" };
        const response_data = await makeSerpApiRequest(params);
        const answer_results = response_data.answer_box || {};
        if (Object.keys(answer_results).length) {
            if (answer_results.answer) {
                return {
                    content: [{
                            type: "text",
                            text: `**Respuesta**: ${answer_results.answer}\n\n`
                        }]
                };
            }
            else if (answer_results.snippet) {
                return {
                    content: [{
                            type: "text",
                            text: `**Respuesta**: ${answer_results.snippet}\n\n`
                        }]
                };
            }
            else if (answer_results.snippet_highlighted_words) {
                return {
                    content: [{
                            type: "text",
                            text: `**Respuesta**: ${answer_results.snippet_highlighted_words.join(" ")}\n\n`
                        }]
                };
            }
        }
        const knowledge_results = response_data.knowledge_graph || {};
        if (knowledge_results && knowledge_results.description) {
            return {
                content: [{
                        type: "text",
                        text: `**Descripción**: ${knowledge_results.description}\n\n`
                    }]
            };
        }
        if (response_data.featured_snippet && response_data.featured_snippet.text) {
            return {
                content: [{
                        type: "text",
                        text: `**Fragmento destacado**: ${response_data.featured_snippet.text}\n\n`
                    }]
            };
        }
        const related_questions = response_data.related_questions || [];
        if (related_questions.length) {
            const formatted_questions = related_questions.map((q, i) => `## ${i + 1}. ${q.question || "Sin pregunta"}\n**Link**: ${q.link || "Sin enlace"}\n`);
            return {
                content: [{
                        type: "text",
                        text: formatted_questions.join("\n\n")
                    }]
            };
        }
        const organic_results = response_data.organic_results || [];
        if (organic_results.length) {
            const formatted_results = organic_results.slice(0, 5).map((result, i) => `## ${i + 1}. ${result.title || "Sin título"}\n**Link**: ${result.link || "Sin enlace"}\n**Snippet**: ${result.snippet || "Sin resumen"}\n`);
            return {
                content: [{
                        type: "text",
                        text: formatted_results.join("\n\n")
                    }]
            };
        }
        return {
            content: [{
                    type: "text",
                    text: "No se encontraron respuestas."
                }]
        };
    }
    catch (e) {
        return {
            content: [{
                    type: "text",
                    text: `Error al realizar la búsqueda de preguntas y respuestas: ${e.message}`
                }]
        };
    }
}
// Get README tool - provides information about all available tools
async function getReadmeTool() {
    const readme = `# Web Search MCP Server

Este servidor MCP proporciona herramientas de búsqueda web utilizando la API de SerpApi para realizar diferentes tipos de búsquedas en Google.

## Herramientas Disponibles

### 1. generalSearch
**Descripción**: Realiza una búsqueda general en Google.
**Parámetros**:
- \`query\` (string, requerido): Término de búsqueda
- \`num_results\` (number, opcional): Número de resultados (por defecto: 5)

**Ejemplo de uso**: Buscar información general sobre cualquier tema.

### 2. newsSearch
**Descripción**: Busca noticias recientes en Google News.
**Parámetros**:
- \`query\` (string, requerido): Término de búsqueda para noticias
- \`num_results\` (number, opcional): Número de resultados (por defecto: 5)

**Ejemplo de uso**: Encontrar noticias actuales sobre eventos, personas o temas específicos.

### 3. productSearch
**Descripción**: Busca productos en Google Shopping.
**Parámetros**:
- \`query\` (string, requerido): Nombre o descripción del producto
- \`num_results\` (number, opcional): Número de resultados (por defecto: 5)

**Ejemplo de uso**: Comparar precios y encontrar productos específicos para comprar.

### 4. qaSearch
**Descripción**: Responde preguntas usando resultados de Google, incluyendo respuestas directas, fragmentos destacados y gráfico de conocimiento.
**Parámetros**:
- \`question\` (string, requerido): Pregunta a responder

**Ejemplo de uso**: Obtener respuestas rápidas y precisas a preguntas específicas.

### 5. get_readme
**Descripción**: Obtiene esta información de ayuda sobre todas las herramientas disponibles.
**Parámetros**: Ninguno

**Ejemplo de uso**: Consultar la documentación de las herramientas disponibles.

## Configuración Requerida

- Variable de entorno \`SERPAPI_KEY\`: Tu clave de API de SerpApi
- Archivo \`.env\` en el directorio raíz con tu clave de API

## Notas Técnicas

- Tiempo de espera por defecto: 10 segundos
- Límite de resultados por defecto: 5
- Todas las herramientas devuelven contenido en formato texto con markdown
- Manejo de errores integrado para solicitudes fallidas

## Ejemplo de Archivo .env

\`\`\`
SERPAPI_KEY=tu_clave_de_serpapi_aqui
\`\`\`

Para obtener una clave de SerpApi, visita: https://serpapi.com/
`;
    return {
        content: [{
                type: "text",
                text: readme
            }]
    };
}
// Start receiving messages on stdin and sending messages on stdout
const transport = new StdioServerTransport();
// Register tools with the server BEFORE connecting
server.registerTool("generalSearch", {
    title: "Búsqueda general",
    description: "Realiza una búsqueda general en Google.",
    inputSchema: {
        query: z.string(),
        num_results: z.number().default(DEFAULT_RESULTS_LIMIT)
    }
}, generalSearchTool);
server.registerTool("newsSearch", {
    title: "Búsqueda de noticias",
    description: "Busca noticias recientes en Google News.",
    inputSchema: {
        query: z.string(),
        num_results: z.number().default(DEFAULT_RESULTS_LIMIT)
    }
}, newsSearchTool);
server.registerTool("productSearch", {
    title: "Búsqueda de productos",
    description: "Busca productos en Google Shopping.",
    inputSchema: {
        query: z.string(),
        num_results: z.number().default(DEFAULT_RESULTS_LIMIT)
    }
}, productSearchTool);
server.registerTool("qaSearch", {
    title: "Preguntas y respuestas",
    description: "Responde preguntas usando resultados de Google.",
    inputSchema: {
        question: z.string()
    }
}, qaSearchTool);
server.registerTool("get_readme", {
    title: "Documentación de herramientas",
    description: "Obtiene información completa sobre todas las herramientas disponibles en el servidor MCP.",
    inputSchema: {}
}, getReadmeTool);
// Connect to transport AFTER registering tools
await server.connect(transport);
