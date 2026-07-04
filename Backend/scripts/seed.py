"""
Seed script — inserts test data (projects + skills + images).
Run from backend/ : python scripts/seed.py
"""
import asyncio
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from sqlalchemy import delete

from app.database import AsyncSessionLocal
from app.models.project import Project
from app.models.project_image import ProjectImage
from app.models.skill import Skill

# ── Projects ──────────────────────────────────────────────────────────────────

PROJECTS = [
    {
        "slug": "portfolio-fullstack",
        "title": "Portfolio Fullstack",
        "tagline": "Site portfolio avec RAG, recherche vectorielle et CMS headless",
        "description": (
            "Un portfolio technique complet — Next.js 14 en frontend, "
            "FastAPI + PostgreSQL/pgvector en backend, "
            "et un moteur RAG pour répondre aux questions sur mes projets."
        ),
        "content": """\
## Contexte

J'avais besoin d'un portfolio qui soit plus qu'une vitrine statique.
L'objectif : un site **vivant**, alimenté par une API, avec une recherche
sémantique sur mes projets.

## Stack technique

### Frontend
- **Next.js 14** App Router + TypeScript
- **Tailwind CSS** pour le design system
- `next/image` pour l'optimisation des images

### Backend
```python
# FastAPI + SQLAlchemy asyncio
@app.get("/projects/{slug}")
async def get_project(slug: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Project).where(Project.slug == slug)
    )
    return result.scalar_one_or_none()
```

### Base de données
- **PostgreSQL 16** + extension `pgvector`
- Embeddings OpenAI `text-embedding-3-small` (1536 dims)
- Index HNSW avec `vector_cosine_ops`

## Architecture RAG

```
User query
    ↓
Embed query (OpenAI)
    ↓
Vector search (pgvector HNSW)
    ↓
Top-k chunks → GPT-4o
    ↓
Réponse contextuelle
```

> **Note** : Les chunks sont générés à l'ingestion du contenu MDX,
> pas à la volée. Cela rend la recherche instantanée.

## Difficultés rencontrées

- Gestion des transactions async avec SQLAlchemy 2.0
- Invalidation du cache Next.js via l'API `revalidatePath`
- Sérialisation des vecteurs pgvector en JSON

## Résultat

- Temps de réponse RAG : **< 2 s** en moyenne
- Score de similarité cosinus moyen : **0.82**
""",
        "status": "live",
        "cover_url": "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200",
        "github_url": "https://github.com/example/portfolio",
        "demo_url": "https://portfolio.example.com",
        "tags": ["RAG", "FastAPI", "Next.js", "pgvector", "OpenAI"],
        "stack": [
            {"name": "Next.js", "category": "frontend", "icon": "nextjs"},
            {"name": "FastAPI", "category": "backend", "icon": "fastapi"},
            {"name": "PostgreSQL", "category": "database", "icon": "postgresql"},
            {"name": "pgvector", "category": "database", "icon": "postgresql"},
            {"name": "OpenAI", "category": "backend", "icon": "openai"},
        ],
        "images": [
            {
                "url": "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800",
                "alt": "Code editor avec le backend FastAPI",
                "caption": "Architecture backend — FastAPI + SQLAlchemy",
                "sort_order": 0,
            },
            {
                "url": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800",
                "alt": "Dashboard analytics",
                "caption": "Interface de monitoring des requêtes RAG",
                "sort_order": 1,
            },
        ],
    },
    {
        "slug": "ecommerce-django",
        "title": "E-commerce React × Django",
        "tagline": "Marketplace multi-vendeurs avec paiement Stripe intégré",
        "description": (
            "Application e-commerce complète avec gestion des vendeurs, "
            "panier persistant, paiements Stripe et tableau de bord admin."
        ),
        "content": """\
## Contexte

Projet réalisé pour une startup retail souhaitant passer d'une boutique
WooCommerce à une solution **sur-mesure**, plus performante et extensible.

## Stack technique

### Frontend
- **React 18** + Vite + TypeScript
- **Zustand** pour le state management du panier
- **React Query** pour le cache serveur

### Backend
```python
# Django REST Framework
class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.select_related("vendor").prefetch_related("images")
    serializer_class = ProductSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ["category", "vendor"]
    search_fields = ["name", "description"]
```

### Paiement
```javascript
// Stripe Checkout session
const session = await stripe.checkout.sessions.create({
  payment_method_types: ["card"],
  line_items: cartItems.map(item => ({
    price_data: {
      currency: "eur",
      product_data: { name: item.name },
      unit_amount: item.price * 100,
    },
    quantity: item.quantity,
  })),
  mode: "payment",
  success_url: `${FRONTEND_URL}/order/success?session_id={CHECKOUT_SESSION_ID}`,
});
```

## Fonctionnalités clés

- Gestion multi-vendeurs avec commissionnement automatique
- Recherche full-text avec ElasticSearch
- Notifications en temps réel via WebSocket (Django Channels)
- Export CSV des commandes pour comptabilité

> **Résultat** : 40 % de réduction du temps de chargement vs WooCommerce,
> panier persistant entre sessions.

## Schéma base de données

```
Vendor 1──* Product *──* OrderItem *──1 Order
                ↑                        ↑
           ProductImage             StripePayment
```
""",
        "status": "live",
        "cover_url": "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200",
        "github_url": "https://github.com/example/ecommerce",
        "demo_url": None,
        "tags": ["React", "Django", "Stripe", "E-commerce", "PostgreSQL"],
        "stack": [
            {"name": "React", "category": "frontend", "icon": "react"},
            {"name": "TypeScript", "category": "frontend", "icon": "typescript"},
            {"name": "Django", "category": "backend", "icon": "django"},
            {"name": "PostgreSQL", "category": "database", "icon": "postgresql"},
            {"name": "Redis", "category": "database", "icon": "redis"},
            {"name": "Stripe", "category": "backend", "icon": "stripe"},
        ],
        "images": [
            {
                "url": "https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=800",
                "alt": "Page produit e-commerce",
                "caption": "Fiche produit avec galerie et avis clients",
                "sort_order": 0,
            },
            {
                "url": "https://images.unsplash.com/photo-1556742111-a301076d9d18?w=800",
                "alt": "Dashboard vendeur",
                "caption": "Tableau de bord vendeur — statistiques et commandes",
                "sort_order": 1,
            },
            {
                "url": "https://images.unsplash.com/photo-1556742208-999815fca738?w=800",
                "alt": "Checkout Stripe",
                "caption": "Tunnel de paiement Stripe Checkout",
                "sort_order": 2,
            },
        ],
    },
    {
        "slug": "devops-dashboard",
        "title": "DevOps Dashboard",
        "tagline": "Monitoring d'infrastructure en temps réel — Vue 3 × NestJS × MongoDB",
        "description": (
            "Dashboard de monitoring pour clusters Docker/K8s : "
            "métriques système, alertes Slack, logs centralisés et "
            "historique des déploiements."
        ),
        "content": """\
## Contexte

Besoin interne : avoir **un seul endroit** pour visualiser l'état de
l'infrastructure (VPS, containers, pipelines CI), sans jongler entre
Grafana, Portainer et les logs bruts.

## Stack technique

### Frontend
- **Vue 3** Composition API + Vite
- **Pinia** pour le state management
- **Chart.js** pour les graphiques temps réel via WebSocket

### Backend
```typescript
// NestJS — WebSocket Gateway
@WebSocketGateway({ cors: true })
export class MetricsGateway {
  @WebSocketServer() server: Server;

  @SubscribeMessage("subscribe_metrics")
  async handleSubscribe(client: Socket, payload: { hostId: string }) {
    client.join(`metrics:${payload.hostId}`);
    const latest = await this.metricsService.getLatest(payload.hostId);
    client.emit("metrics_snapshot", latest);
  }
}
```

### Collecte des métriques
```typescript
// Agent Node.js sur chaque hôte
import * as si from "systeminformation";

async function collectAndSend() {
  const [cpu, mem, disk, net] = await Promise.all([
    si.currentLoad(),
    si.mem(),
    si.fsSize(),
    si.networkStats(),
  ]);
  ws.send(JSON.stringify({ cpu: cpu.currentLoad, mem, disk, net, ts: Date.now() }));
}

setInterval(collectAndSend, 5000);
```

## Fonctionnalités

- Graphiques CPU/RAM/Disk en temps réel (WebSocket)
- Alertes seuils configurables → notification Slack
- Historique 30 jours dans MongoDB (TTL index)
- Vue Kubernetes : pods, namespaces, statuts

> **Astuce** : MongoDB avec TTL index permet de supprimer automatiquement
> les métriques de plus de 30 jours sans cron job.

## Alertes

```
Métrique dépasse seuil
    ↓
AlertsService.check()
    ↓
SlackNotifier.send({ channel, text, level })
    ↓
Log dans MongoDB alerts collection
```

## Déploiement

- Docker Compose (dev) → Kubernetes (prod)
- CI/CD GitHub Actions → push image Docker Hub → `kubectl rollout restart`
""",
        "status": "live",
        "cover_url": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200",
        "github_url": "https://github.com/example/devops-dashboard",
        "demo_url": None,
        "tags": ["Vue.js", "NestJS", "MongoDB", "Docker", "Kubernetes", "WebSocket"],
        "stack": [
            {"name": "Vue.js", "category": "frontend", "icon": "vuejs"},
            {"name": "TypeScript", "category": "frontend", "icon": "typescript"},
            {"name": "NestJS", "category": "backend", "icon": "nestjs"},
            {"name": "MongoDB", "category": "database", "icon": "mongodb"},
            {"name": "Docker", "category": "devops", "icon": "docker"},
            {"name": "Kubernetes", "category": "devops", "icon": "kubernetes"},
        ],
        "images": [
            {
                "url": "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800",
                "alt": "Dashboard métriques temps réel",
                "caption": "Vue principale — CPU, RAM, réseau en temps réel",
                "sort_order": 0,
            },
            {
                "url": "https://images.unsplash.com/photo-1607799279861-4dd421887fb3?w=800",
                "alt": "Alertes et notifications",
                "caption": "Panneau d'alertes avec historique Slack",
                "sort_order": 1,
            },
        ],
    },
]

# ── Skills ────────────────────────────────────────────────────────────────────

SKILLS = [
    {"name": "React",       "category": "frontend", "level": 5, "icon": "react",      "sort_order": 0},
    {"name": "Next.js",     "category": "frontend", "level": 5, "icon": "nextjs",     "sort_order": 1},
    {"name": "Vue.js",      "category": "frontend", "level": 3, "icon": "vuejs",      "sort_order": 2},
    {"name": "TypeScript",  "category": "frontend", "level": 5, "icon": "typescript", "sort_order": 3},
    {"name": "FastAPI",     "category": "backend",  "level": 5, "icon": "fastapi",    "sort_order": 4},
    {"name": "Django",      "category": "backend",  "level": 4, "icon": "django",     "sort_order": 5},
    {"name": "NestJS",      "category": "backend",  "level": 3, "icon": "nestjs",     "sort_order": 6},
    {"name": "PostgreSQL",  "category": "database", "level": 4, "icon": "postgresql", "sort_order": 7},
    {"name": "MongoDB",     "category": "database", "level": 3, "icon": "mongodb",    "sort_order": 8},
    {"name": "Docker",      "category": "devops",   "level": 4, "icon": "docker",     "sort_order": 9},
]

# ── Seed logic ────────────────────────────────────────────────────────────────

async def seed() -> None:
    async with AsyncSessionLocal() as session:
        async with session.begin():
            # Clear existing data in dependency order
            await session.execute(delete(ProjectImage))
            await session.execute(delete(Project))
            await session.execute(delete(Skill))

        async with session.begin():
            # Skills
            skills = [Skill(**s) for s in SKILLS]
            session.add_all(skills)

            # Projects + images
            for data in PROJECTS:
                images_data = data.pop("images")
                stack = data.pop("stack")

                project = Project(**data, stack=stack)
                session.add(project)
                await session.flush()  # get project.id

                for img in images_data:
                    session.add(ProjectImage(project_id=project.id, **img))

    print(f"✓ {len(PROJECTS)} projets, {len(SKILLS)} skills insérés avec succès")


if __name__ == "__main__":
    asyncio.run(seed())
