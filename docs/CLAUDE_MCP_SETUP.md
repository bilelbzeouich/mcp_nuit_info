# Setup MCP CyberG dans Claude (pour démo / enregistrement écran)

Serveur MCP déployé :

```text
https://mcp-nuit-info.onrender.com/mcp
```

Site Atlas (liens renvoyés par les tools) :

```text
https://mainchallenge-fawn.vercel.app/#/chronologie/2020/polio
```

---

## 0. Avant d’enregistrer (30 secondes)

1. Ouvre dans le navigateur :  
   https://mcp-nuit-info.onrender.com/api/health  
   → tu dois voir `"ok": true` et `"exhibits": 24`  
   (le premier appel peut prendre 30–60 s si Render était endormi).
2. Garde cet onglet ouvert, puis lance Claude.
3. Prépare un 2ᵉ onglet Atlas :  
   https://mainchallenge-fawn.vercel.app/

---

## 1. Brancher le MCP dans Claude (méthode recommandée)

Claude (web / Desktop) utilise un **Custom connector** pour un MCP HTTPS distant.  
**Ne mets pas** `"url": "..."` dans `claude_desktop_config.json` (stdio only).

### Étapes

1. Ouvre **Claude** (claude.ai ou Claude Desktop, connecté au même compte).
2. Va dans **Customize → Connectors** (ou **Settings → Connectors**).
3. Clique **+ Add** → **Add custom connector**.
4. Remplis :
   - **Name :** `CyberG Atlas` (ou `mcp-nuit-info`)
   - **Remote MCP server URL :**  
     `https://mcp-nuit-info.onrender.com/mcp`
5. **Authentication :** choisis **No sign in** (pas de `MCP_API_KEY` côté Render pour l’instant).
6. Valide / **Add**.
7. Dans un **nouveau chat**, active le connector si besoin, puis vérifie que les tools apparaissent :
   - `get_overview`
   - `list_worlds`
   - `search_exhibits`
   - `get_exhibit`
   - `list_exhibits`
   - `get_site_link`

### Capture écran utile

Montre : Connectors → connector vert / connecté → nouveau chat avec tools listés.

---

## 2. Variante Claude Desktop via `mcp-remote` (optionnel)

Si tu préfères le fichier de config local (stdio → HTTP) :

**Fichier Windows :**  
`%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "cyberg-atlas": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://mcp-nuit-info.onrender.com/mcp"
      ]
    }
  }
}
```

Puis **redémarre Claude Desktop** complètement.

Prérequis : Node.js installé (`npx` disponible).

---

## 3. Script d’enregistrement écran (≈ 2–3 min)

Enregistre dans cet ordre. Parle lentement, montre les tools qui s’exécutent.

### Plan

| # | Action à l’écran | Prompt à coller dans Claude |
|---|------------------|-------------------------------|
| 1 | Health Render dans le navigateur | _(pas de prompt — montre `/api/health`)_ |
| 2 | Connector MCP activé | « Liste les outils MCP CyberG / Atlas disponibles. » |
| 3 | Overview | « Présente l’Atlas des possibles 2046 via MCP (`get_overview`). » |
| 4 | Recherche | « Cherche la fiche polio avec `search_exhibits`. » |
| 5 | Fiche + lien | « Ouvre la fiche `polio` avec `get_exhibit` et donne le lien direct. » |
| 6 | Clic lien prod | Ouvre le lien renvoyé : `.../#/chronologie/2020/polio` |
| 7 | Lien direct | « Donne-moi le lien prod vers CRISPR avec `get_site_link`. » |

### Prompts prêts à coller

```text
Utilise uniquement les tools MCP CyberG Atlas.
1) Appelle get_overview
2) Résume en 3 phrases (nombre de fiches, mondes, lien chronologie)
```

```text
Avec search_exhibits, cherche « polio ».
Montre les ids trouvés et leurs URLs #/chronologie/...
```

```text
Avec get_exhibit, charge id=polio.
Affiche le titre, l’année, le monde, puis le lien prod exact.
```

```text
Avec get_site_link, topic=crispr.
Donne uniquement le lien https://mainchallenge-fawn.vercel.app/#/chronologie/...
```

```text
Avec list_exhibits, monde=humanite.
Liste les fiches avec leurs liens.
```

---

## 4. Ce que la démo doit prouver

- Claude appelle vraiment le MCP distant (pas une invention).
- Les données viennent du site Atlas (pas d’un JSON local).
- Chaque fiche a un **lien cliquable** vers la prod, ex. :

```text
https://mainchallenge-fawn.vercel.app/#/chronologie/2020/polio
```

---

## 5. Dépannage rapide

| Problème | Fix |
|----------|-----|
| Connector timeout / erreur | Ouvre `/api/health` pour réveiller Render, réessaie |
| Tools invisibles | Nouveau chat + connector activé |
| URL refusée dans `claude_desktop_config.json` | Normal → utilise Connectors ou `mcp-remote` |
| Lien Atlas ne charge pas | Vérifie le hash `#/chronologie/2020/polio` (SPA) |

Test automatique (depuis le repo) :

```bash
npm run smoke -- https://mcp-nuit-info.onrender.com
```

---

## 6. Récap URLs

| Rôle | URL |
|------|-----|
| MCP (Claude connector) | https://mcp-nuit-info.onrender.com/mcp |
| Health | https://mcp-nuit-info.onrender.com/api/health |
| Atlas accueil | https://mainchallenge-fawn.vercel.app/ |
| Exemple fiche | https://mainchallenge-fawn.vercel.app/#/chronologie/2020/polio |
