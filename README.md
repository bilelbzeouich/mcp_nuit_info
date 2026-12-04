# CyberG MCP — Atlas 2046

Défi **« IA qu'à demander »** : API + serveur **MCP** branchés sur le site prod  
**[2046 — L’Atlas des possibles](https://mainchallenge-fawn.vercel.app/)**  
(pas de catalogue JSON local).

Exemple de lien direct :  
https://mainchallenge-fawn.vercel.app/#/chronologie/2020/polio

## Lancer

```bash
npm install
npm run dev
```

- API : `http://127.0.0.1:3000`
- MCP : `POST http://127.0.0.1:3000/mcp`

| Variable              | Défaut                                      | Rôle                          |
|-----------------------|---------------------------------------------|-------------------------------|
| `PORT` / `HOST`       | `3000` / `0.0.0.0`                          | Bind HTTP                     |
| `MCP_API_KEY`         | _(vide)_                                    | Bearer optionnel sur `/mcp`   |
| `CYBERG_SITE_URL`     | `https://mainchallenge-fawn.vercel.app`     | Source live Atlas             |
| `CYBERG_CACHE_TTL_MS` | `600000`                                    | Cache du bundle SPA           |

## API

| Route | Description |
|-------|-------------|
| `GET /api/health` | Santé + compteurs |
| `GET /api/overview` | Présentation Atlas |
| `GET /api/worlds` | 6 mondes |
| `GET /api/exhibits?q=&world=&year=&evidence=` | Recherche fiches |
| `GET /api/exhibits/:id?format=md` | Une fiche (+ lien prod) |
| `GET /api/links` / `?q=` / `/:topic` | Liens directs prod |
| `POST /api/cache/refresh` | Recharge le cache |

## Tools MCP

| Tool | Rôle |
|------|------|
| `get_overview` | Stats + liens |
| `list_worlds` | Les 6 mondes |
| `search_exhibits` | Recherche (polio, CRISPR, …) |
| `get_exhibit` | Fiche complète + URL `/#/chronologie/{year}/{id}` |
| `list_exhibits` | Fiches d’un monde |
| `get_site_link` | Lien prod (ex. `polio` → chronologie/2020/polio) |

## Cursor

`.cursor/mcp.json` pointe déjà vers `http://127.0.0.1:3000/mcp`.  
Lance `npm run dev`, puis recharge les MCP.

Prompts utiles :

- « Ouvre / donne le lien de la fiche polio 2020. »
- « Quelles réussites dans le monde L’Humanité ? »
- « Résume CRISPR et envoie le lien Atlas. »
