pipeline {
    agent any

    options {
        buildDiscarder(logRotator(numToKeepStr: '10'))
        timestamps()
        timeout(time: 30, unit: 'MINUTES')
        disableConcurrentBuilds()
    }

    environment {
        REGISTRY       = 'ghcr.io'
        REGISTRY_OWNER = 'nguyenphuongtra'
        BACKEND_IMAGE  = "${REGISTRY}/${REGISTRY_OWNER}/librahub-backend"
        FRONTEND_IMAGE = "${REGISTRY}/${REGISTRY_OWNER}/librahub-frontend"
        IMAGE_TAG      = "${env.BRANCH_NAME == 'main' ? 'latest' : env.BRANCH_NAME.replaceAll('/', '-')}-${env.BUILD_NUMBER}"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.GIT_SHORT_SHA = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
                }
            }
        }

        stage('CI Checks (Build, Lint & Test)') {
            parallel {
                stage('Backend (.NET 10)') {
                    steps {
                        dir('backend') {
                            sh '''
                                dotnet --info
                                dotnet restore LibraryManagementSystem_BE.csproj
                                dotnet build LibraryManagementSystem_BE.csproj -c Release --no-restore
                            '''
                        }
                    }
                }

                stage('Frontend (React + Vite)') {
                    steps {
                        dir('frontend') {
                            sh '''
                                node -v
                                npm ci
                                npm run lint
                                node --test tests/*.test.mjs
                                npm run build
                            '''
                        }
                    }
                }
            }
        }

        stage('Docker Build') {
            parallel {
                stage('Build Backend Image') {
                    steps {
                        sh """
                            docker build \
                              -t ${BACKEND_IMAGE}:${GIT_SHORT_SHA} \
                              -t ${BACKEND_IMAGE}:${IMAGE_TAG} \
                              ./backend
                        """
                    }
                }

                stage('Build Frontend Image') {
                    steps {
                        sh """
                            docker build \
                              --build-arg VITE_API_BASE_URL="" \
                              -t ${FRONTEND_IMAGE}:${GIT_SHORT_SHA} \
                              -t ${FRONTEND_IMAGE}:${IMAGE_TAG} \
                              ./frontend
                        """
                    }
                }
            }
        }

        stage('Push Images') {
            when {
                branch 'main'
            }
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'ghcr-credentials',
                    usernameVariable: 'REGISTRY_USER',
                    passwordVariable: 'REGISTRY_TOKEN'
                )]) {
                    sh """
                        echo "\$REGISTRY_TOKEN" | docker login ${REGISTRY} -u "\$REGISTRY_USER" --password-stdin
                        docker tag ${BACKEND_IMAGE}:${GIT_SHORT_SHA} ${BACKEND_IMAGE}:latest
                        docker tag ${FRONTEND_IMAGE}:${GIT_SHORT_SHA} ${FRONTEND_IMAGE}:latest
                        docker push ${BACKEND_IMAGE}:${GIT_SHORT_SHA}
                        docker push ${BACKEND_IMAGE}:latest
                        docker push ${FRONTEND_IMAGE}:${GIT_SHORT_SHA}
                        docker push ${FRONTEND_IMAGE}:latest
                    """
                }
            }
        }

        stage('Deploy to Server') {
            when {
                branch 'main'
                expression { env.DEPLOY_HOST != null && env.DEPLOY_HOST.trim() != '' }
            }
            steps {
                sshagent(credentials: ['deploy-ssh-key']) {
                    sh """
                        ssh -o StrictHostKeyChecking=no ${DEPLOY_USER}@${DEPLOY_HOST} "
                            cd ${DEPLOY_PATH} && \
                            export IMAGE_TAG=${GIT_SHORT_SHA} && \
                            docker compose -f docker-compose.yml -f docker-compose.prod.yml pull && \
                            docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --remove-orphans
                        "
                    """
                }
            }
        }
    }

    post {
        always {
            sh 'docker image prune -f || true'
            sh "docker logout ${REGISTRY} || true"
        }
        success {
            echo "Pipeline succeeded for commit ${env.GIT_SHORT_SHA}"
        }
        failure {
            echo "Pipeline failed for commit ${env.GIT_SHORT_SHA}"
        }
    }
}
