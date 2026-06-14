pipeline {
  agent any

  options {
    disableConcurrentBuilds()
    timeout(time: 30, unit: 'MINUTES')
    buildDiscarder(logRotator(numToKeepStr: '10'))
  }

  parameters {
    choice(name: 'ENVIRONMENT', choices: ['staging', 'prod'], description: 'Environnement cible')
  }

  environment {
    COMPOSE_PROJECT_NAME = 'nova-stack'
    IMAGE_TAG            = "${env.BUILD_NUMBER}"
  }

  stages {

    stage('Checkout') {
      steps { checkout scm }
    }

    stage('Build') {
      steps {
        withCredentials(novaCredentials(params.ENVIRONMENT)) {
          sh 'docker compose build --pull'
        }
      }
    }

    stage('Deploy') {
      steps {
        withCredentials(novaCredentials(params.ENVIRONMENT)) {
          sh '''
            # Vérifier que le réseau Traefik existe avant de démarrer
            docker network inspect "${TRAEFIK_NETWORK}" > /dev/null 2>&1 \
              || (echo "ERROR: réseau Traefik '${TRAEFIK_NETWORK}' introuvable" && exit 1)

            # DATABASE_URL construite à la volée — jamais écrite sur disque
            export DATABASE_URL="postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:5432/${POSTGRES_DB}?schema=public"

            docker compose up -d --remove-orphans
          '''
        }
      }
    }

    stage('Migrate') {
      steps {
        // Pas de secrets nécessaires pour lancer migrate (connexion via DATABASE_URL
        // déjà dans le conteneur). On exec directement sur le conteneur en cours.
        sh 'docker compose exec -T backend npx prisma migrate deploy'
      }
    }

    stage('Health check') {
      steps {
        sh '''
          sleep 15
          docker compose exec -T backend \
            wget -qO- http://localhost:4000/api/v1/health | grep -q '"status":"ok"'
          echo "Health check OK"
        '''
      }
    }

    stage('Cleanup') {
      steps {
        sh 'docker image prune -f'
      }
    }
  }

  post {
    failure { echo "Echec du déploiement ${params.ENVIRONMENT} #${env.BUILD_NUMBER}" }
    success { echo "Déploiement ${params.ENVIRONMENT} #${env.BUILD_NUMBER} réussi" }
  }
}

// ── Credentials Jenkins ────────────────────────────────────
//
// Tous les types : "Secret text"
// Convention     : nova-{env}-{nom} ou nova-{nom} si partagé
//
// À créer dans :
//   Jenkins → Manage Jenkins → Credentials → Global → Add Credentials
//
// ┌─────────────────────────────────────────┬──────────────────────────────┐
// │ Credential ID                           │ Valeur                       │
// ├─────────────────────────────────────────┼──────────────────────────────┤
// │ nova-staging-domain                     │ staging.example.com          │
// │ nova-staging-nextauth-url               │ https://staging.example.com  │
// │ nova-staging-api-url                    │ https://api.staging...       │
// │ nova-staging-traefik-network            │ traefik  (nom réseau Docker) │
// │ nova-staging-data-path                  │ /data/nova/staging           │
// │ nova-staging-postgres-user              │ nova                         │
// │ nova-staging-postgres-db                │ nova_staging                 │
// │ nova-staging-postgres-password          │ <mot de passe fort>          │
// │ nova-staging-redis-password             │ <mot de passe fort>          │
// │ nova-staging-jwt-secret                 │ openssl rand -hex 64         │
// │ nova-staging-jwt-refresh-secret         │ openssl rand -hex 64         │
// │ nova-staging-nextauth-secret            │ openssl rand -base64 32      │
// │ nova-staging-minio-access-key           │ identifiant MinIO            │
// │ nova-staging-minio-secret-key           │ <secret MinIO>               │
// │ nova-staging-smtp-host                  │ smtp.example.com             │
// │ nova-staging-smtp-user                  │ user@example.com             │
// │ nova-staging-smtp-password              │ <mot de passe SMTP>          │
// │ nova-staging-smtp-from                  │ noreply@staging.example.com  │
// ├─────────────────────────────────────────┼──────────────────────────────┤
// │ nova-prod-*                             │ mêmes clés avec -prod-       │
// ├─────────────────────────────────────────┼──────────────────────────────┤
// │ nova-google-client-id                   │ partagé staging + prod       │
// │ nova-google-client-secret               │ partagé staging + prod       │
// └─────────────────────────────────────────┴──────────────────────────────┘

def novaCredentials(String env) {
  return [
    // Config infra (non-sensible mais spécifique à l'env — rien dans le repo)
    string(credentialsId: "nova-${env}-domain",            variable: 'DOMAIN'),
    string(credentialsId: "nova-${env}-nextauth-url",      variable: 'NEXTAUTH_URL'),
    string(credentialsId: "nova-${env}-api-url",           variable: 'NEXT_PUBLIC_API_URL'),
    string(credentialsId: "nova-${env}-traefik-network",   variable: 'TRAEFIK_NETWORK'),
    string(credentialsId: "nova-${env}-data-path",         variable: 'DATA_PATH'),
    // Base de données
    string(credentialsId: "nova-${env}-postgres-user",     variable: 'POSTGRES_USER'),
    string(credentialsId: "nova-${env}-postgres-db",       variable: 'POSTGRES_DB'),
    string(credentialsId: "nova-${env}-postgres-password", variable: 'POSTGRES_PASSWORD'),
    // Redis
    string(credentialsId: "nova-${env}-redis-password",    variable: 'REDIS_PASSWORD'),
    // JWT
    string(credentialsId: "nova-${env}-jwt-secret",        variable: 'JWT_SECRET'),
    string(credentialsId: "nova-${env}-jwt-refresh-secret",variable: 'JWT_REFRESH_SECRET'),
    // NextAuth
    string(credentialsId: "nova-${env}-nextauth-secret",   variable: 'NEXTAUTH_SECRET'),
    // MinIO
    string(credentialsId: "nova-${env}-minio-access-key",  variable: 'MINIO_ACCESS_KEY'),
    string(credentialsId: "nova-${env}-minio-secret-key",  variable: 'MINIO_SECRET_KEY'),
    // SMTP
    string(credentialsId: "nova-${env}-smtp-host",         variable: 'SMTP_HOST'),
    string(credentialsId: "nova-${env}-smtp-user",         variable: 'SMTP_USER'),
    string(credentialsId: "nova-${env}-smtp-password",     variable: 'SMTP_PASSWORD'),
    string(credentialsId: "nova-${env}-smtp-from",         variable: 'SMTP_FROM'),
    // Google OAuth — partagé entre envs
    string(credentialsId: 'nova-google-client-id',         variable: 'GOOGLE_CLIENT_ID'),
    string(credentialsId: 'nova-google-client-secret',     variable: 'GOOGLE_CLIENT_SECRET'),
  ]
}
