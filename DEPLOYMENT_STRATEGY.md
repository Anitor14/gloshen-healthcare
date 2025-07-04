# Medical Games Platform - Deployment & DevOps Strategy

## Deployment Philosophy

The Medical Games Platform requires enterprise-grade deployment infrastructure that ensures high availability, scalability, security, and compliance with medical data regulations. Our deployment strategy emphasizes zero-downtime deployments, automated scaling, comprehensive monitoring, and disaster recovery.

## Infrastructure Architecture

```mermaid
graph TB
    subgraph "CDN Layer"
        CDN["CloudFlare CDN<br/>Global Edge Locations"]
    end
    
    subgraph "Load Balancer"
        LB["Application Load Balancer<br/>SSL Termination"]
    end
    
    subgraph "Kubernetes Cluster"
        subgraph "Frontend Pods"
            FE1["React App Pod 1"]
            FE2["React App Pod 2"]
            FE3["React App Pod 3"]
        end
        
        subgraph "API Pods"
            API1["GraphQL API Pod 1"]
            API2["GraphQL API Pod 2"]
            API3["GraphQL API Pod 3"]
        end
        
        subgraph "Medical Services"
            MS1["Medical Validation Service"]
            MS2["AI Learning Engine"]
            MS3["3D Rendering Service"]
            MS4["UE5 Integration Service"]
        end
        
        subgraph "Background Jobs"
            BJ1["Analytics Processor"]
            BJ2["Medical Content Validator"]
            BJ3["Expert Review Notifier"]
        end
    end
    
    subgraph "Data Layer"
        PG[("PostgreSQL<br/>Primary Database")]
        PGR[("PostgreSQL<br/>Read Replicas")]
        REDIS[("Redis<br/>Cache & Sessions")]
        S3[("S3<br/>3D Models & Assets")]
    end
    
    subgraph "Monitoring"
        PROM["Prometheus"]
        GRAF["Grafana"]
        ALERT["AlertManager"]
    end
    
    CDN --> LB
    LB --> FE1
    LB --> FE2
    LB --> FE3
    
    FE1 --> API1
    FE2 --> API2
    FE3 --> API3
    
    API1 --> MS1
    API2 --> MS2
    API3 --> MS3
    
    MS1 --> PG
    MS2 --> PGR
    MS3 --> REDIS
    MS4 --> S3
    
    PROM --> GRAF
    PROM --> ALERT
```

## 1. Container Strategy

### Docker Configuration
```dockerfile
# Multi-stage Dockerfile for React Frontend
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY packages/frontend/package*.json ./packages/frontend/
COPY packages/shared/package*.json ./packages/shared/

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY packages/frontend ./packages/frontend
COPY packages/shared ./packages/shared

# Build application
WORKDIR /app/packages/frontend
RUN npm run build:production

# Production stage
FROM nginx:alpine AS production

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf
COPY nginx-medical-security.conf /etc/nginx/conf.d/medical-security.conf

# Copy built application
COPY --from=builder /app/packages/frontend/dist /usr/share/nginx/html

# Add health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost/health || exit 1

# Security configurations
RUN addgroup -g 1001 -S nginx && \
    adduser -S -D -H -u 1001 -h /var/cache/nginx -s /sbin/nologin -G nginx -g nginx nginx

USER nginx

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
```

```dockerfile
# Dockerfile for Medical API Service
FROM node:18-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package*.json ./
COPY packages/api/package*.json ./packages/api/
COPY packages/shared/package*.json ./packages/shared/

RUN npm ci --only=production

# Copy source code
COPY packages/api ./packages/api
COPY packages/shared ./packages/shared

# Build TypeScript
WORKDIR /app/packages/api
RUN npm run build

# Production stage
FROM node:18-alpine AS production

WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copy built application
COPY --from=builder --chown=nodejs:nodejs /app/packages/api/dist ./dist
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/packages/api/package.json ./

# Security configurations
RUN apk add --no-cache dumb-init

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node dist/health-check.js || exit 1

USER nodejs

EXPOSE 3000

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/server.js"]
```

### Medical AI Service Container
```dockerfile
# Dockerfile for Medical AI Service with TensorFlow
FROM tensorflow/tensorflow:2.13.0-gpu AS base

WORKDIR /app

# Install Node.js
RUN curl -fsSL https://deb.nodesource.com/setup_18.x | bash - && \
    apt-get install -y nodejs

# Install Python medical libraries
RUN pip install --no-cache-dir \
    scikit-learn==1.3.0 \
    pandas==2.0.3 \
    numpy==1.24.3 \
    scipy==1.11.1 \
    matplotlib==3.7.2 \
    seaborn==0.12.2 \
    nibabel==5.1.0 \
    pydicom==2.4.2 \
    SimpleITK==2.2.1

# Copy package files
COPY package*.json ./
COPY packages/ai-service/package*.json ./packages/ai-service/

RUN npm ci --only=production

# Copy source code
COPY packages/ai-service ./packages/ai-service
COPY packages/shared ./packages/shared

# Build application
WORKDIR /app/packages/ai-service
RUN npm run build

# Copy pre-trained models
COPY models/ ./models/

# Health check
HEALTHCHECK --interval=60s --timeout=10s --start-period=30s --retries=3 \
  CMD python health-check.py || exit 1

EXPOSE 5000

CMD ["npm", "start"]
```

## 2. Kubernetes Deployment

### Frontend Deployment
```yaml
# frontend-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: medical-frontend
  namespace: medical-games
  labels:
    app: medical-frontend
    tier: frontend
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: medical-frontend
  template:
    metadata:
      labels:
        app: medical-frontend
        tier: frontend
    spec:
      containers:
      - name: frontend
        image: medical-games/frontend:latest
        ports:
        - containerPort: 8080
        env:
        - name: NODE_ENV
          value: "production"
        - name: API_URL
          valueFrom:
            configMapKeyRef:
              name: medical-config
              key: api-url
        - name: UE5_BRIDGE_URL
          valueFrom:
            configMapKeyRef:
              name: medical-config
              key: ue5-bridge-url
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 5
        securityContext:
          runAsNonRoot: true
          runAsUser: 1001
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
        volumeMounts:
        - name: tmp
          mountPath: /tmp
        - name: nginx-cache
          mountPath: /var/cache/nginx
      volumes:
      - name: tmp
        emptyDir: {}
      - name: nginx-cache
        emptyDir: {}
      nodeSelector:
        node-type: frontend
      tolerations:
      - key: "frontend-only"
        operator: "Equal"
        value: "true"
        effect: "NoSchedule"
---
apiVersion: v1
kind: Service
metadata:
  name: medical-frontend-service
  namespace: medical-games
spec:
  selector:
    app: medical-frontend
  ports:
  - protocol: TCP
    port: 80
    targetPort: 8080
  type: ClusterIP
```

### Medical API Deployment
```yaml
# api-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: medical-api
  namespace: medical-games
  labels:
    app: medical-api
    tier: backend
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: medical-api
  template:
    metadata:
      labels:
        app: medical-api
        tier: backend
    spec:
      containers:
      - name: api
        image: medical-games/api:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: medical-secrets
              key: database-url
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: medical-secrets
              key: redis-url
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: medical-secrets
              key: jwt-secret
        - name: MEDICAL_VALIDATION_API_KEY
          valueFrom:
            secretKeyRef:
              name: medical-secrets
              key: medical-validation-api-key
        resources:
          requests:
            memory: "512Mi"
            cpu: "500m"
          limits:
            memory: "1Gi"
            cpu: "1000m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 5
        securityContext:
          runAsNonRoot: true
          runAsUser: 1001
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
        volumeMounts:
        - name: tmp
          mountPath: /tmp
      volumes:
      - name: tmp
        emptyDir: {}
      nodeSelector:
        node-type: backend
---
apiVersion: v1
kind: Service
metadata:
  name: medical-api-service
  namespace: medical-games
spec:
  selector:
    app: medical-api
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
  type: ClusterIP
```

### Medical AI Service Deployment
```yaml
# ai-service-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: medical-ai-service
  namespace: medical-games
  labels:
    app: medical-ai-service
    tier: ai
spec:
  replicas: 2
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: medical-ai-service
  template:
    metadata:
      labels:
        app: medical-ai-service
        tier: ai
    spec:
      containers:
      - name: ai-service
        image: medical-games/ai-service:latest
        ports:
        - containerPort: 5000
        env:
        - name: TENSORFLOW_SERVING_URL
          value: "http://tensorflow-serving:8501"
        - name: MODEL_STORAGE_PATH
          value: "/models"
        - name: MEDICAL_KNOWLEDGE_GRAPH_URL
          valueFrom:
            configMapKeyRef:
              name: medical-config
              key: knowledge-graph-url
        resources:
          requests:
            memory: "2Gi"
            cpu: "1000m"
            nvidia.com/gpu: 1
          limits:
            memory: "4Gi"
            cpu: "2000m"
            nvidia.com/gpu: 1
        livenessProbe:
          httpGet:
            path: /health
            port: 5000
          initialDelaySeconds: 60
          periodSeconds: 30
        readinessProbe:
          httpGet:
            path: /ready
            port: 5000
          initialDelaySeconds: 30
          periodSeconds: 10
        volumeMounts:
        - name: model-storage
          mountPath: /models
          readOnly: true
        - name: tmp
          mountPath: /tmp
      volumes:
      - name: model-storage
        persistentVolumeClaim:
          claimName: medical-models-pvc
      - name: tmp
        emptyDir: {}
      nodeSelector:
        accelerator: nvidia-tesla-v100
      tolerations:
      - key: "gpu-node"
        operator: "Equal"
        value: "true"
        effect: "NoSchedule"
---
apiVersion: v1
kind: Service
metadata:
  name: medical-ai-service
  namespace: medical-games
spec:
  selector:
    app: medical-ai-service
  ports:
  - protocol: TCP
    port: 80
    targetPort: 5000
  type: ClusterIP
```

## 3. Database Deployment

### PostgreSQL High Availability
```yaml
# postgresql-ha.yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: medical-postgres-cluster
  namespace: medical-games
spec:
  instances: 3
  
  postgresql:
    parameters:
      max_connections: "200"
      shared_buffers: "256MB"
      effective_cache_size: "1GB"
      maintenance_work_mem: "64MB"
      checkpoint_completion_target: "0.9"
      wal_buffers: "16MB"
      default_statistics_target: "100"
      random_page_cost: "1.1"
      effective_io_concurrency: "200"
      work_mem: "4MB"
      min_wal_size: "1GB"
      max_wal_size: "4GB"
      
  bootstrap:
    initdb:
      database: medical_games
      owner: medical_user
      secret:
        name: medical-postgres-credentials
      
  storage:
    size: 100Gi
    storageClass: fast-ssd
    
  monitoring:
    enabled: true
    
  backup:
    retentionPolicy: "30d"
    barmanObjectStore:
      destinationPath: "s3://medical-games-backups/postgres"
      s3Credentials:
        accessKeyId:
          name: backup-credentials
          key: ACCESS_KEY_ID
        secretAccessKey:
          name: backup-credentials
          key: SECRET_ACCESS_KEY
      wal:
        retention: "7d"
      data:
        retention: "30d"
        
  resources:
    requests:
      memory: "1Gi"
      cpu: "500m"
    limits:
      memory: "2Gi"
      cpu: "1000m"
      
  affinity:
    podAntiAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
      - labelSelector:
          matchExpressions:
          - key: cnpg.io/cluster
            operator: In
            values:
            - medical-postgres-cluster
        topologyKey: kubernetes.io/hostname
```

### Redis Cluster
```yaml
# redis-cluster.yaml
apiVersion: redis.redis.opstreelabs.in/v1beta1
kind: RedisCluster
metadata:
  name: medical-redis-cluster
  namespace: medical-games
spec:
  clusterSize: 6
  clusterVersion: v7
  persistenceEnabled: true
  
  redisExporter:
    enabled: true
    image: oliver006/redis_exporter:latest
    
  storage:
    volumeClaimTemplate:
      spec:
        accessModes: ["ReadWriteOnce"]
        resources:
          requests:
            storage: 10Gi
        storageClassName: fast-ssd
        
  resources:
    requests:
      cpu: 100m
      memory: 128Mi
    limits:
      cpu: 500m
      memory: 512Mi
      
  securityContext:
    runAsUser: 1000
    runAsGroup: 1000
    fsGroup: 1000
    
  affinity:
    podAntiAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
      - labelSelector:
          matchLabels:
            app: medical-redis-cluster
        topologyKey: kubernetes.io/hostname
```

## 4. Monitoring and Observability

### Prometheus Configuration
```yaml
# prometheus-config.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: prometheus-config
  namespace: monitoring
data:
  prometheus.yml: |
    global:
      scrape_interval: 15s
      evaluation_interval: 15s
      
    rule_files:
      - "/etc/prometheus/rules/*.yml"
      
    alerting:
      alertmanagers:
        - static_configs:
            - targets:
              - alertmanager:9093
              
    scrape_configs:
      # Medical Frontend Metrics
      - job_name: 'medical-frontend'
        kubernetes_sd_configs:
          - role: pod
            namespaces:
              names:
                - medical-games
        relabel_configs:
          - source_labels: [__meta_kubernetes_pod_label_app]
            action: keep
            regex: medical-frontend
          - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
            action: keep
            regex: true
            
      # Medical API Metrics
      - job_name: 'medical-api'
        kubernetes_sd_configs:
          - role: pod
            namespaces:
              names:
                - medical-games
        relabel_configs:
          - source_labels: [__meta_kubernetes_pod_label_app]
            action: keep
            regex: medical-api
            
      # Medical AI Service Metrics
      - job_name: 'medical-ai-service'
        kubernetes_sd_configs:
          - role: pod
            namespaces:
              names:
                - medical-games
        relabel_configs:
          - source_labels: [__meta_kubernetes_pod_label_app]
            action: keep
            regex: medical-ai-service
            
      # PostgreSQL Metrics
      - job_name: 'postgresql'
        static_configs:
          - targets: ['postgres-exporter:9187']
            
      # Redis Metrics
      - job_name: 'redis'
        static_configs:
          - targets: ['redis-exporter:9121']
          
      # Node Metrics
      - job_name: 'node-exporter'
        kubernetes_sd_configs:
          - role: node
        relabel_configs:
          - action: labelmap
            regex: __meta_kubernetes_node_label_(.+)
            
      # Medical-specific Metrics
      - job_name: 'medical-accuracy-metrics'
        static_configs:
          - targets: ['medical-validation-service:8080']
        metrics_path: /metrics/medical-accuracy
        
      - job_name: '3d-rendering-metrics'
        static_configs:
          - targets: ['3d-rendering-service:8080']
        metrics_path: /metrics/rendering-performance
```

### Medical-Specific Alerting Rules
```yaml
# medical-alerts.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: medical-alert-rules
  namespace: monitoring
data:
  medical-alerts.yml: |
    groups:
    - name: medical-accuracy
      rules:
      - alert: MedicalAccuracyBelowThreshold
        expr: medical_content_accuracy_score < 95
        for: 5m
        labels:
          severity: critical
          category: medical-quality
        annotations:
          summary: "Medical content accuracy below acceptable threshold"
          description: "Medical content accuracy score is {{ $value }}%, below the required 95% threshold"
          
      - alert: ExpertValidationPending
        expr: medical_expert_validation_queue_size > 10
        for: 30m
        labels:
          severity: warning
          category: medical-workflow
        annotations:
          summary: "Expert validation queue is growing"
          description: "{{ $value }} medical content items are pending expert validation"
          
    - name: performance-medical
      rules:
      - alert: 3DRenderingPerformanceDegraded
        expr: rendering_fps_average < 30
        for: 2m
        labels:
          severity: warning
          category: performance
        annotations:
          summary: "3D rendering performance degraded"
          description: "Average FPS is {{ $value }}, below acceptable 30 FPS threshold"
          
      - alert: UE5SimulationLoadHigh
        expr: ue5_simulation_cpu_usage > 80
        for: 5m
        labels:
          severity: warning
          category: performance
        annotations:
          summary: "UE5 simulation CPU usage high"
          description: "UE5 simulation CPU usage is {{ $value }}%"
          
    - name: accessibility
      rules:
      - alert: AccessibilityComplianceFailure
        expr: accessibility_wcag_compliance_score < 100
        for: 1m
        labels:
          severity: critical
          category: accessibility
        annotations:
          summary: "WCAG compliance failure detected"
          description: "Accessibility compliance score is {{ $value }}%, must be 100%"
          
    - name: security-medical
      rules:
      - alert: MedicalDataEncryptionFailure
        expr: medical_data_encryption_failures > 0
        for: 1m
        labels:
          severity: critical
          category: security
        annotations:
          summary: "Medical data encryption failure"
          description: "{{ $value }} medical data encryption failures detected"
          
      - alert: UnauthorizedMedicalDataAccess
        expr: unauthorized_medical_data_access_attempts > 0
        for: 1m
        labels:
          severity: critical
          category: security
        annotations:
          summary: "Unauthorized medical data access attempt"
          description: "{{ $value }} unauthorized access attempts to medical data"
```

### Grafana Dashboard Configuration
```json
{
  "dashboard": {
    "id": null,
    "title": "Medical Games Platform - Overview",
    "tags": ["medical", "games", "education"],
    "timezone": "browser",
    "panels": [
      {
        "id": 1,
        "title": "Medical Accuracy Metrics",
        "type": "stat",
        "targets": [
          {
            "expr": "medical_content_accuracy_score",
            "legendFormat": "Accuracy Score"
          },
          {
            "expr": "medical_expert_validation_rate",
            "legendFormat": "Expert Validation Rate"
          }
        ],
        "fieldConfig": {
          "defaults": {
            "thresholds": {
              "steps": [
                {"color": "red", "value": 0},
                {"color": "yellow", "value": 90},
                {"color": "green", "value": 95}
              ]
            },
            "unit": "percent"
          }
        }
      },
      {
        "id": 2,
        "title": "3D Rendering Performance",
        "type": "timeseries",
        "targets": [
          {
            "expr": "rendering_fps_average",
            "legendFormat": "Average FPS"
          },
          {
            "expr": "rendering_frame_drops_per_second",
            "legendFormat": "Frame Drops/sec"
          }
        ],
        "fieldConfig": {
          "defaults": {
            "thresholds": {
              "steps": [
                {"color": "red", "value": 0},
                {"color": "yellow", "value": 30},
                {"color": "green", "value": 60}
              ]
            }
          }
        }
      },
      {
        "id": 3,
        "title": "Learning Analytics",
        "type": "timeseries",
        "targets": [
          {
            "expr": "active_learning_sessions",
            "legendFormat": "Active Sessions"
          },
          {
            "expr": "knowledge_retention_rate",
            "legendFormat": "Knowledge Retention %"
          },
          {
            "expr": "competency_improvement_rate",
            "legendFormat": "Competency Improvement %"
          }
        ]
      },
      {
        "id": 4,
        "title": "Accessibility Compliance",
        "type": "stat",
        "targets": [
          {
            "expr": "accessibility_wcag_compliance_score",
            "legendFormat": "WCAG 2.1 AA Compliance"
          },
          {
            "expr": "accessibility_keyboard_navigation_score",
            "legendFormat": "Keyboard Navigation"
          },
          {
            "expr": "accessibility_screen_reader_compatibility",
            "legendFormat": "Screen Reader Compatibility"
          }
        ],
        "fieldConfig": {
          "defaults": {
            "thresholds": {
              "steps": [
                {"color": "red", "value": 0},
                {"color": "yellow", "value": 90},
                {"color": "green", "value": 100}
              ]
            },
            "unit": "percent"
          }
        }
      },
      {
        "id": 5,
        "title": "Security Metrics",
        "type": "stat",
        "targets": [
          {
            "expr": "medical_data_encryption_success_rate",
            "legendFormat": "Encryption Success Rate"
          },
          {
            "expr": "authentication_success_rate",
            "legendFormat": "Authentication Success Rate"
          },
          {
            "expr": "security_audit_compliance_score",
            "legendFormat": "Security Audit Compliance"
          }
        ]
      }
    ],
    "time": {
      "from": "now-1h",
      "to": "now"
    },
    "refresh": "30s"
  }
}
```

## 5. CI/CD Pipeline

### GitHub Actions Workflow
```yaml
# .github/workflows/deploy.yml
name: Medical Games Platform Deployment

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: medical-games

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run tests
        run: |
          npm run test:unit
          npm run test:integration
          npm run test:medical-accuracy
          npm run test:accessibility
          npm run test:security
      
      - name: Generate test reports
        run: npm run test:report
      
      - name: Upload test results
        uses: actions/upload-artifact@v3
        with:
          name: test-results
          path: test-results/
  
  security-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Run Trivy vulnerability scanner
        uses: aquasecurity/trivy-action@master
        with:
          scan-type: 'fs'
          scan-ref: '.'
          format: 'sarif'
          output: 'trivy-results.sarif'
      
      - name: Upload Trivy scan results
        uses: github/codeql-action/upload-sarif@v2
        with:
          sarif_file: 'trivy-results.sarif'
  
  build:
    needs: [test, security-scan]
    runs-on: ubuntu-latest
    strategy:
      matrix:
        service: [frontend, api, ai-service, 3d-rendering-service]
    steps:
      - uses: actions/checkout@v3
      
      - name: Log in to Container Registry
        uses: docker/login-action@v2
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      
      - name: Extract metadata
        id: meta
        uses: docker/metadata-action@v4
        with:
          images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/${{ matrix.service }}
          tags: |
            type=ref,event=branch
            type=ref,event=pr
            type=sha,prefix={{branch}}-
            type=raw,value=latest,enable={{is_default_branch}}
      
      - name: Build and push Docker image
        uses: docker/build-push-action@v4
        with:
          context: .
          file: ./packages/${{ matrix.service }}/Dockerfile
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
  
  deploy-staging:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/develop'
    environment: staging
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup kubectl
        uses: azure/setup-kubectl@v3
        with:
          version: 'v1.28.0'
      
      - name: Configure kubectl
        run: |
          echo "${{ secrets.KUBE_CONFIG_STAGING }}" | base64 -d > kubeconfig
          export KUBECONFIG=kubeconfig
      
      - name: Deploy to staging
        run: |
          kubectl apply -f k8s/staging/
          kubectl set image deployment/medical-frontend medical-frontend=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/frontend:${{ github.sha }} -n medical-games-staging
          kubectl set image deployment/medical-api medical-api=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/api:${{ github.sha }} -n medical-games-staging
          kubectl set image deployment/medical-ai-service medical-ai-service=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/ai-service:${{ github.sha }} -n medical-games-staging
      
      - name: Wait for deployment
        run: |
          kubectl rollout status deployment/medical-frontend -n medical-games-staging --timeout=600s
          kubectl rollout status deployment/medical-api -n medical-games-staging --timeout=600s
          kubectl rollout status deployment/medical-ai-service -n medical-games-staging --timeout=600s
      
      - name: Run smoke tests
        run: npm run test:smoke -- --env=staging
  
  deploy-production:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    environment: production
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup kubectl
        uses: azure/setup-kubectl@v3
        with:
          version: 'v1.28.0'
      
      - name: Configure kubectl
        run: |
          echo "${{ secrets.KUBE_CONFIG_PRODUCTION }}" | base64 -d > kubeconfig
          export KUBECONFIG=kubeconfig
      
      - name: Deploy to production
        run: |
          kubectl apply -f k8s/production/
          kubectl set image deployment/medical-frontend medical-frontend=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/frontend:${{ github.sha }} -n medical-games
          kubectl set image deployment/medical-api medical-api=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/api:${{ github.sha }} -n medical-games
          kubectl set image deployment/medical-ai-service medical-ai-service=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}/ai-service:${{ github.sha }} -n medical-games
      
      - name: Wait for deployment
        run: |
          kubectl rollout status deployment/medical-frontend -n medical-games --timeout=600s
          kubectl rollout status deployment/medical-api -n medical-games --timeout=600s
          kubectl rollout status deployment/medical-ai-service -n medical-games --timeout=600s
      
      - name: Run production health checks
        run: npm run test:health-check -- --env=production
      
      - name: Notify deployment success
        uses: 8398a7/action-slack@v3
        with:
          status: success
          text: 'Medical Games Platform deployed successfully to production'
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
```

## 6. Disaster Recovery

### Backup Strategy
```yaml
# backup-cronjob.yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: medical-database-backup
  namespace: medical-games
spec:
  schedule: "0 2 * * *" # Daily at 2 AM
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: postgres-backup
            image: postgres:15
            command:
            - /bin/bash
            - -c
            - |
              pg_dump $DATABASE_URL | gzip > /backup/medical-games-$(date +%Y%m%d-%H%M%S).sql.gz
              aws s3 cp /backup/medical-games-$(date +%Y%m%d-%H%M%S).sql.gz s3://medical-games-backups/database/
              # Keep only last 30 days of backups
              find /backup -name "medical-games-*.sql.gz" -mtime +30 -delete
            env:
            - name: DATABASE_URL
              valueFrom:
                secretKeyRef:
                  name: medical-secrets
                  key: database-url
            - name: AWS_ACCESS_KEY_ID
              valueFrom:
                secretKeyRef:
                  name: backup-credentials
                  key: access-key-id
            - name: AWS_SECRET_ACCESS_KEY
              valueFrom:
                secretKeyRef:
                  name: backup-credentials
                  key: secret-access-key
            volumeMounts:
            - name: backup-storage
              mountPath: /backup
          volumes:
          - name: backup-storage
            persistentVolumeClaim:
              claimName: backup-pvc
          restartPolicy: OnFailure
```

### Disaster Recovery Plan
```yaml
# disaster-recovery-runbook.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: disaster-recovery-runbook
  namespace: medical-games
data:
  recovery-procedures.md: |
    # Medical Games Platform - Disaster Recovery Procedures
    
    ## Recovery Time Objectives (RTO)
    - Critical Services: 15 minutes
    - Full Platform: 1 hour
    - Data Recovery: 4 hours
    
    ## Recovery Point Objectives (RPO)
    - Database: 1 hour (continuous WAL shipping)
    - User Sessions: 15 minutes (Redis persistence)
    - 3D Assets: 24 hours (daily sync)
    
    ## Emergency Contacts
    - Platform Team Lead: +1-555-0101
    - Medical Content Director: +1-555-0102
    - Security Officer: +1-555-0103
    - Infrastructure Team: +1-555-0104
    
    ## Recovery Procedures
    
    ### 1. Database Recovery
    ```bash
    # Restore from latest backup
    kubectl create job --from=cronjob/database-restore database-restore-$(date +%s) -n medical-games
    
    # Monitor restoration
    kubectl logs -f job/database-restore-$(date +%s) -n medical-games
    
    # Verify data integrity
    kubectl exec -it postgres-primary-0 -- psql -c "SELECT COUNT(*) FROM medical_content;"
    ```
    
    ### 2. Application Recovery
    ```bash
    # Scale up from zero if needed
    kubectl scale deployment medical-frontend --replicas=3 -n medical-games
    kubectl scale deployment medical-api --replicas=3 -n medical-games
    kubectl scale deployment medical-ai-service --replicas=2 -n medical-games
    
    # Check health status
    kubectl get pods -n medical-games
    kubectl get ingress -n medical-games
    ```
    
    ### 3. Data Validation
    ```bash
    # Run medical accuracy validation
    kubectl create job medical-content-validation -n medical-games
    
    # Verify expert-validated content
    kubectl exec -it postgres-primary-0 -- psql -c "SELECT COUNT(*) FROM medical_content WHERE expert_validated = true;"
    
    # Check accessibility compliance
    kubectl create job accessibility-validation -n medical-games
    ```
```

## 7. Security Hardening

### Network Policies
```yaml
# network-policies.yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: medical-games-network-policy
  namespace: medical-games
spec:
  podSelector: {}
  policyTypes:
  - Ingress
  - Egress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          name: ingress-nginx
    ports:
    - protocol: TCP
      port: 8080
  - from:
    - podSelector:
        matchLabels:
          app: medical-api
    ports:
    - protocol: TCP
      port: 3000
  egress:
  - to:
    - podSelector:
        matchLabels:
          app: medical-api
    ports:
    - protocol: TCP
      port: 3000
  - to:
    - podSelector:
        matchLabels:
          app: postgresql
    ports:
    - protocol: TCP
      port: 5432
  - to: []
    ports:
    - protocol: TCP
      port: 443 # HTTPS only
    - protocol: TCP
      port: 53 # DNS
    - protocol: UDP
      port: 53 # DNS
```

### Pod Security Standards
```yaml
# pod-security-policy.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: medical-games
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/audit: restricted
    pod-security.kubernetes.io/warn: restricted
---
apiVersion: v1
kind: ServiceAccount
metadata:
  name: medical-service-account
  namespace: medical-games
automountServiceAccountToken: false
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  namespace: medical-games
  name: medical-role
rules:
- apiGroups: [""]
  resources: ["configmaps", "secrets"]
  verbs: ["get", "list"]
- apiGroups: [""]
  resources: ["pods"]
  verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: medical-role-binding
  namespace: medical-games
subjects:
- kind: ServiceAccount
  name: medical-service-account
  namespace: medical-games
roleRef:
  kind: Role
  name: medical-role
  apiGroup: rbac.authorization.k8s.io
```

This comprehensive deployment strategy ensures that the Medical Games Platform is deployed with enterprise-grade reliability, security, and observability while maintaining the highest standards for medical education content.