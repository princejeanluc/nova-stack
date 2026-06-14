.DEFAULT_GOAL := help
COMPOSE_DEV := docker compose -f docker-compose.dev.yml
COMPOSE_VPS := docker compose

# ── Local dev ────────────────────────────────────────────────

dev: ## Démarrer la stack dev complète (hot reload)
	$(COMPOSE_DEV) up --build

dev-d: ## Démarrer en arrière-plan
	$(COMPOSE_DEV) up --build -d

dev-down: ## Arrêter
	$(COMPOSE_DEV) down

dev-logs: ## Logs
	$(COMPOSE_DEV) logs -f

migrate-dev: ## Migrations Prisma
	$(COMPOSE_DEV) exec backend npx prisma migrate dev

seed-dev: ## Seed BDD
	$(COMPOSE_DEV) exec backend npx prisma db seed

studio: ## Prisma Studio
	$(COMPOSE_DEV) exec backend npx prisma studio

# ── VPS — via Jenkins (usage normal) ────────────────────────
# Le pipeline Jenkins injecte toutes les variables depuis les credentials.
# Ces cibles Makefile servent uniquement pour du debug manuel sur le serveur.

logs-staging: ## Logs staging (sur le serveur)
	$(COMPOSE_VPS) logs -f

migrate-vps: ## Migrations (sur le serveur, variables déjà dans l'env)
	$(COMPOSE_VPS) exec -T backend npx prisma migrate deploy

down-vps: ## Arrêter les conteneurs VPS
	$(COMPOSE_VPS) down

# ── Utilitaires ───────────────────────────────────────────────

generate-secrets: ## Générer les valeurs à coller dans Jenkins credentials
	@echo "=== Valeurs à créer dans Jenkins credentials ==="
	@echo "nova-{env}-jwt-secret:          $$(openssl rand -hex 64)"
	@echo "nova-{env}-jwt-refresh-secret:  $$(openssl rand -hex 64)"
	@echo "nova-{env}-nextauth-secret:     $$(openssl rand -base64 32)"
	@echo "nova-{env}-postgres-password:   $$(openssl rand -hex 16)"
	@echo "nova-{env}-redis-password:      $$(openssl rand -hex 16)"

hosts-hint: ## Entrées /etc/hosts pour le dev local
	@echo "127.0.0.1  nova.localhost api.nova.localhost traefik.localhost"

help: ## Afficher cette aide
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'
