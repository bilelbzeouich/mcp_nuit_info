# CyberG — MCP + Express (TypeScript)

Défi **« IA qu'à demander »** (Campus Saint Denis) : un site / API CyberG branché à un **serveur MCP** pour qu’une IA utilise vraiment l’application (chercher, consulter, créer une demande).

Basé sur [Build an MCP server](https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server) + adapters officiels `@modelcontextprotocol/express` et `@modelcontextprotocol/node`.

## Lancer

```bash
npm install
npm run dev
```

Serveur : `http://127.0.0.1:3000` (aussi sur le réseau via `0.0.0.0`)  
MCP (HTTP) : `POST http://127.0.0.1:3000/mcp`

### Accès public (LAN / Internet)

Par défaut le serveur écoute sur **`0.0.0.0`** (toutes les interfaces).

1. `npm run dev`
2. Sur le même Wi‑Fi : `http://<IP-LAN>:3000` (ex. `ipconfig` → IPv4)
3. Depuis Internet : tunnel, ex. `npx cloudflared tunnel --url http://127.0.0.1:3000` ou ngrok
4. Recommande : `MCP_API_KEY=...` avant une expo publique

Variables (voir `.env.example`) :

| Variable        | Défaut    | Rôle                                              |
|-----------------|-----------|---------------------------------------------------|
| `PORT`          | `3000`    | Port HTTP                                         |
| `HOST`          | `0.0.0.0` | Bind public ; `127.0.0.1` pour local only         |
| `ALLOWED_HOSTS` | _(vide)_  | Allowlist Host optionnelle (virgules)             |
| `MCP_API_KEY`   | _(vide)_  | Si défini → Bearer obligatoire sur `/mcp`         |

```bash
npm run build && npm start
```

## API du site (même données que les tools MCP)

| Méthode | Route                 | Description                |
|---------|-----------------------|----------------------------|
| GET     | `/`                   | Index / discovery          |
| GET     | `/api/health`         | Santé                      |
| GET     | `/api/overview`       | Présentation CyberG        |
| GET     | `/api/agencies`       | 3 agences                  |
| GET     | `/api/agencies/:city` | Une agence                 |
| GET     | `/api/services?q=`    | Catalogue / recherche      |
| GET     | `/api/experts?q=`     | Échantillon d’experts      |
| GET     | `/api/clients`        | Exemples clients           |
| GET/POST| `/api/contacts`       | Lire / créer un lead       |

`POST /api/contacts` et le tool MCP `create_contact_request` exigent `"confirm": true`.

## Tools MCP

| Tool                       | Type   | Rôle |
|----------------------------|--------|------|
| `get_company_overview`     | lecture | Stats, positionnement, thèmes IA/API/MCP |
| `search_services`          | lecture | Recherche dans les 7 offres CyberG |
| `get_agency`               | lecture | Annonay / Valence / Stiring-Wendel |
| `find_experts`             | lecture | Filtrer l’échantillon d’experts |
| `create_contact_request`   | **écriture** | Enregistre un lead (confirm + validation) |
| `phishing_awareness_check` | bonus  | Analyse « fun » d’un objet d’email suspect |

Sécurité côté tools / API : schémas Zod, sanitization, refus d’injections évidentes, confirmation avant action sensible, Bearer optionnel sur `/mcp`.

## Brancher un client MCP

Transport : **Streamable HTTP** (stateless), endpoint `POST /mcp`.

### Cursor (`mcp.json`)

```json
{
  "mcpServers": {
    "cyberg": {
      "url": "http://127.0.0.1:3000/mcp"
    }
  }
}
```

Avec clé :

```json
{
  "mcpServers": {
    "cyberg": {
      "url": "http://127.0.0.1:3000/mcp",
      "headers": {
        "Authorization": "Bearer change-me"
      }
    }
  }
}
```

### Claude / autre client HTTP

Pointer le client MCP vers `http://127.0.0.1:3000/mcp` (Streamable HTTP).  
Pour un déploiement distant : `HOST=0.0.0.0`, HTTPS + `MCP_API_KEY` recommandés.

### Exemples de prompts

- « Présente CyberG et ses 3 agences. »
- « Quels services cybersécurité propose CyberG ? »
- « Crée une demande de contact pour une PME intéressée par l’IA (confirme l’action). »
- « Analyse cet objet de mail : Votre compte sera suspendu sous 24h — cliquez ici. »

## Données

Échantillon simple dans `src/data/cyberg.ts` : 3 agences, 7 services, 4 experts, 4 clients, stats (30 experts / 450 clients / 10+ ans). Les leads vivent en mémoire (`src/services/store.ts`).

## Stack

- Node ≥ 20, TypeScript, Express 5  
- `@modelcontextprotocol/server` + `express` + `node`  
- Zod pour les entrées tools / API

## Ponytail (Cursor)

[Ponytail](https://github.com/DietrichGebert/ponytail) — mode « lazy senior dev » pour l’agent Cursor (moins de code, plus de réutilisation).

```bash
npm run ponytail:setup
```

Cela clone le repo dans `ponytail/`, écrit `.cursor/hooks.json`, et copie les skills dans `.cursor/skills/`.

1. Ouvre un **nouveau** chat Cursor  
2. `/ponytail` — niveau actuel (`full` par défaut)  
3. `/ponytail lite|full|ultra|off` — changer le niveau  
4. Skills : `ponytail-review`, `ponytail-audit`, `ponytail-debt`, …

Ne pas ajouter `.cursor/rules/ponytail.mdc` en même temps que les hooks (sinon les niveaux ne marchent plus).