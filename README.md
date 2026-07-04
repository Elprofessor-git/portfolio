# Schéma PostgreSQL + pgvector — Portfolio RAG

## Lancer le schéma

```bash
# 1. Démarrer PostgreSQL avec pgvector
docker run -d \
  --name portfolio-db \
  -e POSTGRES_DB=portfolio \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  pgvector/pgvector:pg16

# 2. Appliquer le schéma
psql postgresql://postgres:postgres@localhost:5432/portfolio \
  -f schema.sql

# 3. Vérifier
psql postgresql://postgres:postgres@localhost:5432/portfolio \
  -c "\dt"
```

## Tables

| Table | Rôle | Rows attendues |
|---|---|---|
| `projects` | Projets du portfolio | 5–20 |
| `project_chunks` | Chunks vectorisés (RAG) | 50–200 |
| `project_images` | Images S3 | 10–80 |
| `skills` | Compétences tech | 15–30 |
| `chat_logs` | Historique conversations | illimité |
| `contact_messages` | Formulaire de contact | illimité |
| `download_stats` | Tracking CV | illimité |

## Index pgvector

L'index HNSW sur `project_chunks.embedding` :
- `m=16` : 16 voisins par nœud (recommandé pour < 100k vecteurs)
- `ef_construction=64` : qualité de construction
- `vector_cosine_ops` : distance cosinus (meilleure pour les embeddings OpenAI)

Pour augmenter la précision de recherche en runtime :
```sql
SET hnsw.ef_search = 100;  -- défaut : 40
```

## Vues

- `v_projects_list` : projets sans le contenu MDX (pour les listes)
- `v_admin_stats` : toutes les stats du dashboard en une requête
