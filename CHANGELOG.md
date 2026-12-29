# Changelog

Todos los cambios notables del Diagnóstico de Seguridad con IA (motor ShieldScan) se documentan en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [1.2.0] — 2026-12-29

### Agregado
- Servidor MCP en `/mcp` (`src/worker.mjs`) para que un agente de IA obtenga el cuestionario y calcule el score. No guarda las respuestas
- MCP Server Card en `/.well-known/mcp/server-card.json`

### Cambiado
- Los tests requieren Node 20.10 o superior

## [1.1.2] — 2026-12-28

### Cambiado
- Logo nuevo de CiberShield en el README y en la edición comunitaria (encabezado e ícono de pestaña)
- El diagrama de dominios en texto pasa a ser una imagen con los 24 controles y sus pesos

### Agregado
- `images/`: banner, mapa de dominios, captura de la edición comunitaria y logo en vectores
- `public/social.png`: vista previa al compartir el enlace

## [1.1.1] — 2026-12-04

### Cambiado
- El nombre principal pasa a ser **"Diagnóstico de Seguridad con IA"** (el mismo que cibershield.io); **ShieldScan** queda como nombre del motor/metodología técnica, no como marca principal
- `wrangler.jsonc`: nombre del Worker corregido a `shieldscan-methodology-ia` (el real, confirmado por Cloudflare) y se agregó `observability.enabled: false` pedido por Cloudflare para mantener el dashboard sincronizado

## [1.1.0] — 2026-12-04

### Agregado
- **Edición comunitaria** funcional en `public/`: cuestionario, motor de scoring y prioridades de mejora, 100% en el navegador
- Nombre sincronizado con cibershield.io: "Diagnóstico de Seguridad con IA", aclarando que esta edición no incluye el análisis ejecutivo con IA de la versión completa
- `public/questions.json` como fuente única de preguntas, pesos, mapeos y recomendaciones
- Tests del motor de scoring (`npm test`) y GitHub Action que los corre en cada PR
- `wrangler.jsonc` y `public/_headers` para publicar en Cloudflare con cabeceras de seguridad
- `CONTRIBUTING.md`, plantillas de issues y de pull request

### Corregido
- a4 (mínimo privilegio) y c4 (BYOD): PR.AA-06 → PR.AA-05. PR.AA-06 es acceso físico
- b1–b4 (backups): mapeados a PR.DS-11, la subcategoría específica de copias de seguridad; b3 suma RC.RP-03
- d3 (cifrado): ISO A.8.10 (borrado) → A.8.24 (uso de criptografía); NIST suma PR.DS-02
- `docs/scoring-engine.md`: cada dominio pesa 16,7% del score global, no 12–20%
- Se quitaron dos estadísticas sin fuente
- Reorganización de `docs/` (carpeta duplicada `docs/docs/`) y eliminación de `images/banner.png` vacío

### Cambiado
- `.gitignore`: permite la edición comunitaria y sigue bloqueando credenciales, backend y datos de clientes
- `LICENSE`: la licencia MIT ahora cubre también el código de la edición comunitaria
- `npm start` sin descargas externas (usa `python3`); `npx serve` queda como `npm run start:serve`

## [1.0.0] — 2026-03-12

### Lanzamiento Inicial

#### Assessment Engine
- 24 preguntas en 6 dominios de seguridad
- Sistema de scoring ponderado (pesos 1-3)
- Escala de madurez de 4 niveles (Inicial / En Desarrollo / Gestionado / Optimizado)
- Mapeo completo a NIST CSF 2.0, ISO 27001:2022 y COBIT 2019

#### Análisis con IA
- Integración con Anthropic Claude Haiku 4.5
- System prompt con inteligencia sectorial para 10 industrias
- Calibración por 5 regiones argentinas y 5 tamaños de empresa
- Prompt Injection Shield con detección de 7 categorías de ataque

#### Seguridad
- HTTPS/TLS con HSTS preload
- Content Security Policy estricta (SecurityHeaders.com: A)
- Cero trackers de terceros (sin Google Analytics, sin reCAPTCHA)
- Honeypot + timestamp anti-bot (reemplazo de reCAPTCHA)
- Rate limiting por IP (15 req/h IA, 10 req/h formularios)
- Sanitización de inputs + textContent para outputs

#### Cumplimiento Legal
- Consentimiento informado con checkbox obligatorio
- Política de Privacidad (5 páginas, 11 secciones)
- Términos y Condiciones
- Registro ante AAIP como responsable de base de datos
- Inscripción de base de datos privada presentada
- IPs hasheadas con SHA-256 (sin PII cruda)

#### Infraestructura
- Lead capture automatizado con JSON storage
- Panel administrativo con filtros y estadísticas
- Email HTML al admin con badges por tipo de contacto
- Email de resultados al cliente con análisis completo
- Email de confirmación automática con timeline de servicio
- Página de contacto con sesión gratuita + cotización

---

> Cada entrada refleja cambios en la metodología, la edición comunitaria y las capacidades de la plataforma.
