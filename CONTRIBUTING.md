# Cómo contribuir al Diagnóstico de Seguridad con IA

¡Gracias por tu interés! El Diagnóstico de Seguridad con IA (motor ShieldScan) es una metodología abierta de autodiagnóstico de ciberseguridad para PyMEs. No hace falta programar para aportar: la mayoría de las mejoras son de **criterio de seguridad**, no de código.

## Qué aportes buscamos

| Tipo | Ejemplos | ¿Requiere código? |
|------|----------|:-----------------:|
| 🧭 **Mapeo a marcos** | Corregir o justificar un control de NIST CSF 2.0, ISO 27001:2022 o COBIT 2019 | No |
| ❓ **Preguntas** | Redacción más clara, preguntas ambiguas, nuevos controles para PyMEs | No |
| ⚖️ **Pesos** | Proponer cambiar el peso (1–3) de una pregunta, con justificación | No |
| 📚 **Fuentes** | Reemplazar afirmaciones sin respaldo por estadísticas con fuente verificable | No |
| 🌐 **Traducciones** | Inglés o portugués | No |
| 💻 **Edición comunitaria** | Accesibilidad, exportar a PDF, modo claro, nuevos tests | Sí (HTML/JS sin dependencias) |

## Dónde está cada cosa

```
public/questions.json   ← preguntas, pesos, mapeos y recomendaciones (fuente única)
public/scoring.js       ← fórmula de cálculo (igual a docs/scoring-engine.md)
public/index.html       ← interfaz de la edición comunitaria
src/worker.mjs          ← servidor MCP (/mcp)
tests/                  ← tests del motor de scoring y del servidor MCP
docs/                   ← documentación de la metodología
```

> Si cambiás una pregunta, un peso o un mapeo, actualizá **los tres** lugares: `public/questions.json`, la tabla del `README.md` y `docs/framework-mapping.md`.

## Pasos

1. **Abrí un Issue** antes de un cambio grande (pesos, preguntas nuevas). Para typos o links rotos podés ir directo al PR.
2. Hacé **fork** del repo y creá una rama: `git checkout -b mejora/descripcion-corta`
3. Hacé tus cambios.
4. Si tocaste `questions.json` o `scoring.js`, corré los tests:
   ```bash
   npm test
   ```
5. Abrí un **Pull Request** explicando qué cambiaste y por qué.

### ¿No usás Git?

Podés editar cualquier archivo directo desde GitHub (ícono del lápiz ✏️). GitHub crea el fork y el Pull Request por vos.

## Probar la edición comunitaria en tu computadora

```bash
npm start            # sin descargas externas (usa python3); si no tenés python3: npm run start:serve
```

Abrí `http://localhost:3000` (o el puerto que indique). Abrir `index.html` con doble clic no funciona porque el navegador bloquea la carga de `questions.json`.

## Reglas del proyecto

- **Cero trackers.** Nada de analytics, píxeles, fuentes externas ni CDNs.
- **Sin envío de datos.** La edición comunitaria calcula todo en el navegador. La única excepción es el servidor MCP (`/mcp`), que recibe las respuestas del agente, calcula y no guarda nada.
- **Solo `textContent`**, nunca `innerHTML`, para mostrar contenido.
- **Afirmaciones con fuente.** Si citás un porcentaje, incluí el link.
- **Nunca subas** credenciales, API keys, datos de clientes ni código del backend de producción.

## Qué no está en este repositorio

El backend de cibershield.io, el análisis con IA, los system prompts y las reglas de protección contra prompt injection son privados. Ver la nota al final del [README](README.md).

## Contacto

contacto@cibershield.io · [LinkedIn](https://linkedin.com/in/emanuel-pereyra1-arg)

Para vulnerabilidades, seguí [SECURITY.md](SECURITY.md), no abras un issue público.
