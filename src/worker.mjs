/*
 * Servidor MCP (Streamable HTTP) de la edición comunitaria.
 * Sin estado: no guarda ni registra las respuestas que recibe.
 * Todo lo que no sea /mcp lo resuelven los archivos estáticos de public/.
 */
import scoring from '../public/scoring.js';
import model from '../public/questions.json' with { type: 'json' };
import card from '../public/.well-known/mcp/server-card.json' with { type: 'json' };

const PROTOCOLS = card.remotes[0].supportedProtocolVersions;
const MAX_BODY = 64 * 1024;
const IDS = model.domains.flatMap((d) => d.questions.map((q) => q.id));
const ANSWERS = Object.keys(model.answers);

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id',
};
const HEADERS = { ...CORS, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

const TOOLS = [
  {
    name: 'obtener_cuestionario',
    title: 'Obtener el cuestionario',
    description: 'Devuelve las 24 preguntas del Diagnóstico de Seguridad para PyMEs, agrupadas en 6 dominios, con su peso, su mapeo a NIST CSF 2.0, ISO 27001:2022 y COBIT 2019, y la recomendación de mejora.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'calcular_madurez',
    title: 'Calcular la madurez',
    description: 'Calcula el score de madurez (0 a 100) global y por dominio, y las brechas ordenadas por prioridad. Una pregunta sin responder cuenta como "no". Las respuestas no se guardan.',
    inputSchema: {
      type: 'object',
      properties: {
        respuestas: {
          type: 'object',
          description: 'Respuesta por id de pregunta: "yes", "partial" o "no".',
          properties: Object.fromEntries(IDS.map((id) => [id, { type: 'string', enum: ANSWERS }])),
          additionalProperties: false,
        },
      },
      required: ['respuestas'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

class RpcError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value) }] });
const toolError = (message) => ({ content: [{ type: 'text', text: message }], isError: true });

function callTool(params) {
  const args = params.arguments ?? {};
  if (params.name === 'obtener_cuestionario') return text(model);
  if (params.name === 'calcular_madurez') {
    const r = isObject(args) ? args.respuestas : undefined;
    if (!isObject(r)) return toolError('Falta "respuestas": un objeto { id: "yes" | "partial" | "no" }.');
    const bad = Object.keys(r).filter((id) => !IDS.includes(id) || !ANSWERS.includes(r[id]));
    if (bad.length) return toolError(`Respuestas inválidas: ${bad.slice(0, 24).join(', ')}. Ids válidos: ${IDS.join(', ')}. Valores: ${ANSWERS.join(', ')}.`);
    return text(scoring.evaluate(model, r));
  }
  throw new RpcError(-32602, 'Herramienta desconocida');
}

function dispatch(method, params) {
  switch (method) {
    case 'initialize':
      return {
        protocolVersion: PROTOCOLS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOLS[0],
        capabilities: card.capabilities,
        serverInfo: { name: card.name, title: card.title, version: card.version },
        instructions: 'Pedí el cuestionario, hacele las preguntas a la persona y calculá la madurez con sus respuestas. Es un autodiagnóstico orientativo: no reemplaza una auditoría.',
      };
    case 'ping': return {};
    case 'tools/list': return { tools: TOOLS };
    case 'tools/call': return callTool(params);
    default: throw new RpcError(-32601, 'Método no soportado');
  }
}

const reply = (body, status = 200) => Response.json(body, { status, headers: HEADERS });
const failure = (id, code, message, status) => reply({ jsonrpc: '2.0', id, error: { code, message } }, status);

export async function handleMcp(request) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { ...HEADERS, Allow: 'POST, OPTIONS' } });
  }
  if (Number(request.headers.get('content-length')) > MAX_BODY) return failure(null, -32600, 'Pedido demasiado grande', 413);
  const version = request.headers.get('mcp-protocol-version');
  if (version && !PROTOCOLS.includes(version)) return failure(null, -32600, 'Versión de protocolo no soportada', 400);

  let msg;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return failure(null, -32600, 'Pedido demasiado grande', 413);
    msg = JSON.parse(raw);
  } catch {
    return failure(null, -32700, 'JSON inválido', 400);
  }
  if (!isObject(msg) || msg.jsonrpc !== '2.0') return failure(null, -32600, 'Pedido inválido', 400);
  // Notificaciones y respuestas del cliente: se aceptan sin cuerpo.
  if (msg.id === undefined || typeof msg.method !== 'string') return new Response(null, { status: 202, headers: HEADERS });

  try {
    return reply({ jsonrpc: '2.0', id: msg.id, result: dispatch(msg.method, isObject(msg.params) ? msg.params : {}) });
  } catch (e) {
    if (e instanceof RpcError) return failure(msg.id, e.code, e.message);
    return failure(msg.id, -32603, 'Error interno');
  }
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === '/mcp') return handleMcp(request);
    return env.ASSETS.fetch(request);
  },
};
