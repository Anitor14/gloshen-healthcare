# GLOHSEN Platform Technical Architecture Documentation

## System Overview

The GLOHSEN platform is a comprehensive healthcare professional ecosystem built with modern web technologies, focusing on scalability, performance, security, and accessibility. The platform integrates multiple complex systems including 3D medical visualization, interactive gaming, AI-powered matching, and comprehensive analytics.

## Architecture Patterns

### Frontend Architecture

#### Component-Based Design
```typescript
// Core component hierarchy
GLOHSEN Platform
├── Authentication System
├── Dashboard Framework
│   ├── Professional Dashboard
│   ├── Employer Dashboard
│   ├── Tutor Dashboard
│   ├── Student Dashboard
│   └── Admin Dashboard
├── 3D Medical Visualization
│   ├── FemurModel3D
│   ├── AnatomyViewer
│   └── InteractiveModels
├── Gaming Platform
│   ├── FractureFury
│   ├── ClotQuest
│   └── DiagnosisDetective
├── AI Services
│   ├── RecommendationAgent
│   ├── FeedbackRoutingAgent
│   └── ActivityTrackingAgent
└── Shared Components
    ├── UI Components (Shadcn/UI)
    ├── Analytics Framework
    └── Accessibility Layer
```

#### State Management Strategy
```typescript
// Zustand store pattern for complex state
interface PlatformState {
  user: UserState;
  dashboard: DashboardState;
  gaming: GamingState;
  analytics: AnalyticsState;
  performance: PerformanceState;
}

// Context providers for domain-specific state
<AuthProvider>
  <DashboardProvider>
    <AnalyticsProvider>
      <App />
    </AnalyticsProvider>
  </DashboardProvider>
</AuthProvider>
```

### Performance Architecture

#### Code Splitting and Lazy Loading
```typescript
// Route-based code splitting
const ProfessionalDashboard = lazy(() => import('./pages/ProfessionalDashboard'));
const FemurModel3D = lazy(() => import('./components/models/FemurModel3D'));
const FractureFuryGame = lazy(() => import('./components/FractureFuryGame'));

// Component-level lazy loading
const HeavyAnalyticsComponent = lazy(() => 
  import('./components/analytics/HeavyAnalytics')
);
```

#### Performance Monitoring
```typescript
// Real-time performance tracking
class PlatformPerformanceMonitor {
  private metrics: PerformanceMetrics = {
    loadTime: 0,
    frameRate: 0,
    memoryUsage: 0,
    bundleSize: 0,
    networkLatency: 0
  };

  trackPageLoad(pageName: string): void {
    const startTime = performance.mark(`${pageName}-start`);
    // Track loading performance
  }

  trackInteraction(interactionType: string): void {
    // Track user interaction performance
  }

  generateReport(): PerformanceReport {
    return {
      ...this.metrics,
      recommendations: this.getOptimizationRecommendations()
    };
  }
}
```

### Security Architecture

The GLOHSEN platform's security model is built directly on the robust features provided by Supabase, ensuring a secure and scalable environment.

#### Authentication
- **JWT-Based Sessions**: Authentication is handled by Supabase Auth. Client sessions are managed via JSON Web Tokens (JWTs), which are issued upon successful login and refreshed automatically by the `supabase-js` client library.
- **Secure User Management**: All user credentials and sensitive data are managed within the dedicated `auth.users` schema in Supabase, which is highly secure and isolated from the public database.

#### Authorization
- **Row-Level Security (RLS)**: Data access is controlled at the database level using PostgreSQL's Row-Level Security. RLS policies have been implemented on all tables to ensure users can only access data they are permitted to see. For example, a user can only update their own profile, and only users with the 'Tutor' role can create courses.
- **Service Role Keys**: Backend functions (like the MLM commission handler) use a `service_role_key` to bypass RLS for administrative tasks. This key is kept secret and is only used in secure server-side environments.

### Data and Business Logic Architecture

The platform's data is stored in a PostgreSQL database managed by Supabase. Business logic is implemented through a combination of database triggers and serverless functions, ensuring that logic is executed securely on the backend.

#### Database Schema
The database schema is defined via SQL migrations and includes the following core tables:
- `public.profiles`: Stores user profile data, linked one-to-one with `auth.users`. Contains user roles, referral codes (`uin`), and MLM upline links.
- `public.courses`: Stores courses created by tutors.
- `public.transactions`: Securely logs all financial transactions, including MLM commissions. Write access to this table is restricted to server-side processes only.
- `public.game_sessions` & `public.game_participants`: Store data for the multiplayer gaming system.

#### Server-Side Business Logic
- **Automatic Profile Creation**: A PostgreSQL trigger on the `auth.users` table automatically calls the `handle_new_user()` function. This function creates a profile for each new user, generates their unique referral code (UIN), and establishes their link in the MLM system if a valid referral code was used during signup.
- **MLM Commission Processing**: A Supabase Edge Function (`mlm-commission-handler`) is responsible for calculating and distributing MLM commissions. It is triggered by a database webhook after a new user is created. The function traverses up the MLM hierarchy (up to 3 levels) and inserts commission records into the `transactions` table.

### Multiplayer and Integration Architecture

#### Multiplayer Server
The real-time multiplayer functionality is powered by a Node.js server using `Socket.IO`. The server has been architected to be production-ready:
- **Authentication**: It is integrated with Supabase Auth. New socket connections are required to provide a valid Supabase JWT, which is validated by the server before allowing the connection to proceed.
- **Persistence**: Unlike a mock server, it does not store state in memory. It uses the Supabase database to persist game rooms (`game_sessions`) and player data (`game_participants`), ensuring data is not lost on restart.

#### Client-Backend Integration
- **Supabase JS Client**: The frontend React application communicates with the backend primarily through the official `supabase-js` client library. This library handles data fetching, authentication, and real-time subscriptions.
- **Serverless Functions**: For specific server-side logic (like MLM commissions), the client's actions (signing up) trigger backend processes (webhooks and Edge Functions) that handle the complex logic, rather than the client calling these functions directly.

## Deployment Architecture

### Build and Optimization
```typescript
// Advanced build optimization
interface BuildConfig {
  target: 'development' | 'staging' | 'production';
  optimization: {
    splitChunks: boolean;
    minimization: boolean;
    treeShaking: boolean;
    bundleAnalysis: boolean;
  };
  performance: {
    assetSizeLimit: number;
    entrypointSizeLimit: number;
    hints: 'warning' | 'error' | false;
  };
}

class BuildOptimizer {
  optimizeForProduction(config: BuildConfig): void {
    this.enableCodeSplitting();
    this.optimizeAssets();
    this.enableTreeShaking();
    this.compressBundle();
    this.generateSourceMaps();
  }

  private enableCodeSplitting(): void {
    // Configure webpack chunk splitting
    // Route-based splitting
    // Vendor library separation
    // Dynamic import optimization
  }

  private optimizeAssets(): void {
    // Image optimization
    // Font subsetting
    // CSS optimization
    // JavaScript minification
  }
}
```

### Progressive Web App (PWA) Implementation
```typescript
// PWA service worker for offline capability
class ServiceWorkerManager {
  private cacheName = 'glohsen-v1';
  private essentialAssets = [
    '/',
    '/dashboard',
    '/assets/critical.css',
    '/assets/app.js'
  ];

  async installServiceWorker(): Promise<void> {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        console.log('SW registered', registration);
        
        this.setupUpdateListeners(registration);
      } catch (error) {
        console.error('SW registration failed', error);
      }
    }
  }

  private setupCachingStrategy(): void {
    // Cache-first for static assets
    // Network-first for API calls
    // Stale-while-revalidate for dynamic content
  }
}
```

## Monitoring and Observability

### Application Performance Monitoring
```typescript
// Comprehensive performance monitoring
class APMService {
  private metrics = new Map<string, Metric[]>();
  private alerts = new Map<string, AlertConfig>();

  trackMetric(name: string, value: number, tags?: Record<string, string>): void {
    const metric: Metric = {
      name,
      value,
      timestamp: Date.now(),
      tags: tags || {}
    };

    this.addMetric(name, metric);
    this.checkAlertThresholds(name, metric);
  }

  generatePerformanceReport(): PerformanceReport {
    return {
      summary: this.calculateSummaryMetrics(),
      trends: this.analyzeTrends(),
      anomalies: this.detectAnomalies(),
      recommendations: this.generateOptimizationRecommendations()
    };
  }

  private detectAnomalies(): Anomaly[] {
    // Statistical analysis for anomaly detection
    // Machine learning-based pattern recognition
    // Threshold-based alerting
    return [];
  }
}
```

### Error Tracking and Reporting
```typescript
// Advanced error tracking system
class ErrorTrackingService {
  private errorQueue: ErrorReport[] = [];
  private ignoredErrors = new Set<string>();

  captureError(error: Error, context?: ErrorContext): void {
    if (this.shouldIgnoreError(error)) {
      return;
    }

    const errorReport: ErrorReport = {
      id: this.generateErrorId(),
      message: error.message,
      stack: error.stack,
      timestamp: Date.now(),
      context: {
        userId: this.getCurrentUserId(),
        sessionId: this.getSessionId(),
        url: window.location.href,
        userAgent: navigator.userAgent,
        ...context
      },
      severity: this.determineSeverity(error),
      fingerprint: this.generateFingerprint(error)
    };

    this.addToQueue(errorReport);
    this.processErrorReport(errorReport);
  }

  private generateFingerprint(error: Error): string {
    // Create unique fingerprint for error grouping
    const key = `${error.name}:${error.message}:${error.stack?.split('\n')[1]}`;
    return this.hash(key);
  }
}
```

## Testing Architecture

### Comprehensive Testing Strategy
```typescript
// Multi-layer testing framework
class TestingFramework {
  private testSuites = new Map<string, TestSuite>();

  executeTestSuite(suiteName: string): TestResults {
    const suite = this.testSuites.get(suiteName);
    if (!suite) {
      throw new Error(`Test suite ${suiteName} not found`);
    }

    const results: TestResults = {
      passed: 0,
      failed: 0,
      skipped: 0,
      duration: 0,
      details: []
    };

    const startTime = performance.now();

    for (const test of suite.tests) {
      try {
        const testResult = this.executeTest(test);
        results.details.push(testResult);
        
        if (testResult.status === 'passed') {
          results.passed++;
        } else if (testResult.status === 'failed') {
          results.failed++;
        } else {
          results.skipped++;
        }
      } catch (error) {
        results.failed++;
        results.details.push({
          name: test.name,
          status: 'failed',
          error: error.message,
          duration: 0
        });
      }
    }

    results.duration = performance.now() - startTime;
    return results;
  }
}
```

### Accessibility Testing Integration
```typescript
// Automated accessibility testing
class AccessibilityTester {
  async runAccessibilityAudit(element: HTMLElement): Promise<AccessibilityReport> {
    const results: AccessibilityReport = {
      violations: [],
      warnings: [],
      passes: [],
      incomplete: []
    };

    // WCAG 2.1 AA compliance checking
    const wcagResults = await this.checkWCAGCompliance(element);
    results.violations.push(...wcagResults.violations);
    results.warnings.push(...wcagResults.warnings);

    // Keyboard navigation testing
    const keyboardResults = await this.testKeyboardNavigation(element);
    results.violations.push(...keyboardResults.violations);

    // Screen reader compatibility
    const screenReaderResults = await this.testScreenReaderCompatibility(element);
    results.violations.push(...screenReaderResults.violations);

    return results;
  }

  private async checkWCAGCompliance(element: HTMLElement): Promise<WCAGResults> {
    // Automated WCAG guideline checking
    // Color contrast verification
    // Semantic HTML validation
    // ARIA attribute verification
    return {
      violations: [],
      warnings: [],
      passes: []
    };
  }
}
```

## Security Implementation

### Comprehensive Security Framework
```typescript
// Multi-layered security implementation
class SecurityFramework {
  private securityPolicies = new Map<string, SecurityPolicy>();
  private threatDetector = new ThreatDetectionEngine();

  enforceSecurityPolicy(context: SecurityContext): SecurityResult {
    const policy = this.getApplicablePolicy(context);
    const threats = this.threatDetector.analyze(context);

    if (threats.length > 0) {
      return {
        allowed: false,
        threats,
        recommendations: this.generateSecurityRecommendations(threats)
      };
    }

    const policyResult = this.evaluatePolicy(policy, context);
    return {
      allowed: policyResult.compliant,
      violations: policyResult.violations,
      recommendations: policyResult.recommendations
    };
  }

  private evaluatePolicy(policy: SecurityPolicy, context: SecurityContext): PolicyResult {
    const violations: PolicyViolation[] = [];

    // Input validation
    if (!this.validateInput(context.input, policy.inputRules)) {
      violations.push({ type: 'input_validation', severity: 'high' });
    }

    // Access control
    if (!this.checkAccessControl(context.user, context.resource, policy.accessRules)) {
      violations.push({ type: 'access_denied', severity: 'critical' });
    }

    // Rate limiting
    if (!this.checkRateLimit(context.user, context.action, policy.rateLimits)) {
      violations.push({ type: 'rate_limit_exceeded', severity: 'medium' });
    }

    return {
      compliant: violations.length === 0,
      violations,
      recommendations: this.generateRecommendations(violations)
    };
  }
}
```

This comprehensive technical architecture documentation covers all major aspects of the GLOHSEN platform's technical implementation, providing developers with detailed insights into the system's design patterns, performance optimizations, security measures, and architectural decisions.
