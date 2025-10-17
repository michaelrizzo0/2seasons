# Stage 2: Native iOS/iPadOS/macOS App Development
**2 Seasons HVAC Platform - Universal Apple App**

**Version:** 1.0.0
**Last Updated:** October 14, 2025
**Purpose:** Build universal native app for iPhone, iPad, and Mac (Employee Portal)
**Estimated Duration:** 28 weeks (Weeks 13-40)
**Prerequisites:** Stage 1 complete (website at 100%)

---

## Executive Summary

Stage 2 builds a universal native Apple app using Swift 6, SwiftUI, and SwiftData for the employee portal. The app will sync with the website backend, support offline operations, and follow Apple Human Interface Guidelines. This stage includes Backend-for-Frontend (BFF) implementation, push notifications, offline sync, and App Store deployment.

**Target Platforms:**
- iPhone (iOS 17+)
- iPad (iPadOS 17+)
- Mac (macOS 14+ Sonoma) via Mac Catalyst

**Gate Criteria for Stage 3:**
- ✅ App approved by App Store Review
- ✅ Beta testing complete (100+ employees)
- ✅ Offline sync working (99.9% data consistency)
- ✅ Push notifications 95%+ delivery rate
- ✅ Performance: App launch <2s, screen transitions <300ms
- ✅ BFF API operational (99.9% uptime SLO)
- ✅ Security audit passed (OWASP Mobile Top 10)

---

## Backend Infrastructure Decision

### Recommended: Hybrid Approach (Supabase + BFF)

**Cost: $140-240/month**

| Component | Cost | Justification |
|-----------|------|---------------|
| Supabase (Production) | $100/mo | Database, Auth, Storage, Realtime subscriptions |
| BFF Server (Railway/Vercel) | $50-100/mo | 2-4 instances, auto-scaling, iOS-specific optimizations |
| Redis (Upstash) | $15/mo | 1GB in-memory cache for request deduplication |
| Monitoring (Axiom) | $25/mo | Logs, APM, error tracking |
| **Total** | **$140-240/mo** | **Scales with usage** |

### Why Hybrid (Not Full Custom)?

**Supabase Limitations for Native Apps:**
- No custom middleware for request batching
- Limited offline conflict resolution
- No push notification orchestration
- Difficult to implement iOS-specific caching strategies
- Cannot optimize payloads for mobile bandwidth

**BFF (Backend-for-Frontend) Solves:**
- **Request Batching:** Combine 5-10 API calls into 1 (reduces mobile data usage 80%)
- **Response Transformation:** iOS-specific JSON structures (reduces parsing time 60%)
- **Push Notifications:** Apple Push Notification Service (APNs) integration
- **Offline Sync:** Delta sync with conflict resolution
- **Authentication:** OAuth 2.0 + PKCE for native apps (more secure than web flow)
- **Caching:** Redis layer for frequently accessed data (reduces Supabase load 70%)

**Cost Comparison:**
- Supabase Only: $100/mo - ❌ Missing iOS optimizations
- **Hybrid (Supabase + BFF): $140-240/mo** - ✅ Best balance (RECOMMENDED)
- Custom Backend: $500-2000/mo - ❌ Overkill, 10x cost for marginal benefit

---

## Phase 1: Development Environment Setup (Week 13)

### 1.1 macOS & Xcode Configuration

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 1 day

#### Tasks:
- ⬜ Install Xcode 15.4+ from Mac App Store
- ⬜ Install Command Line Tools: `xcode-select --install`
- ⬜ Install Homebrew: `/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"`
- ⬜ Install Swift tooling:
  - `brew install swiftlint` (code linting)
  - `brew install swiftformat` (code formatting)
  - `brew install xcbeautify` (readable build logs)

**Acceptance Criteria:**
- Xcode 15.4+ installed and licensed
- Swift 6.0+ available (`swift --version`)
- All dev tools accessible from terminal

---

### 1.2 Apple Developer Program Enrollment

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 3-5 days (Apple review time)

#### Tasks:
- ⬜ Enroll in Apple Developer Program ($99/year)
  - Visit: https://developer.apple.com/programs/
  - Choose: Organization account (not individual)
- ⬜ Create App ID in Apple Developer Portal:
  - Bundle ID: `com.2seasons.hvac.employee`
  - Capabilities: Push Notifications, Background Modes, HealthKit (optional), Siri (optional)
- ⬜ Create provisioning profiles:
  - Development profile (for testing)
  - App Store profile (for production)
- ⬜ Generate APNs certificates for push notifications
- ⬜ Download SF Pro fonts (free for app developers)

**Acceptance Criteria:**
- Developer account active
- App ID registered
- Certificates and provisioning profiles downloaded
- SF Pro fonts installed

**Cost:** $99/year (one-time setup, then annual renewal)

---

### 1.3 Create Xcode Project

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 1 day

#### Tasks:
- ⬜ Create new Xcode project:
  - Template: Multiplatform App (iOS, iPadOS, macOS)
  - Interface: SwiftUI
  - Language: Swift
  - Product Name: 2 Seasons Employee
  - Bundle Identifier: com.2seasons.hvac.employee
- ⬜ Configure project settings:
  - Minimum iOS version: 17.0
  - Minimum iPadOS version: 17.0
  - Minimum macOS version: 14.0 (Sonoma)
  - Swift Language Version: 6.0
- ⬜ Set up folder structure:
```
2SeasonsEmployee/
├── App/
│   ├── 2SeasonsEmployeeApp.swift (main entry point)
│   └── AppDelegate.swift (lifecycle hooks)
├── Core/
│   ├── Networking/
│   ├── Storage/
│   ├── Authentication/
│   └── Sync/
├── Features/
│   ├── Schedule/
│   ├── Bookings/
│   ├── Customers/
│   ├── Invoices/
│   ├── Routes/
│   └── Settings/
├── UI/
│   ├── Components/
│   ├── Styles/
│   └── Resources/
├── Models/
│   ├── Booking.swift
│   ├── Customer.swift
│   └── Invoice.swift
└── Tests/
    ├── UnitTests/
    └── UITests/
```

**Acceptance Criteria:**
- Project compiles without errors
- App runs on iOS Simulator
- App runs on physical iPhone (via development profile)
- Folder structure matches architectural plan

---

## Phase 2: Core Infrastructure (Weeks 14-16)

### 2.1 Backend-for-Frontend (BFF) API Layer

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 5 days

#### Why BFF?
- **Request Batching:** Combine multiple API calls into one (reduce mobile data 80%)
- **Response Transformation:** iOS-specific JSON structures (reduce parsing time 60%)
- **Offline Queue Management:** Store failed requests, retry when online
- **Push Notification Orchestration:** Trigger APNs from server-side events
- **Authentication Proxy:** Handle OAuth 2.0 + PKCE flow securely

#### Architecture:
```
[iOS App] <--HTTPS--> [BFF Server] <---> [Supabase]
                           |
                           +---> [Redis Cache]
                           +---> [APNs]
                           +---> [S3 for files]
```

#### Tasks:

**Create BFF Server (Node.js + Express):**
- ⬜ Initialize Node.js project:
```bash
mkdir 2seasons-bff && cd 2seasons-bff
npm init -y
npm install express cors helmet dotenv @supabase/supabase-js ioredis
npm install --save-dev typescript @types/node @types/express ts-node nodemon
```

- ⬜ Create `src/server.ts`:
```typescript
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import Redis from 'ioredis';

const app = express();
const redis = new Redis(process.env.REDIS_URL);
const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
);

app.use(helmet());
app.use(cors({ origin: 'capacitor://localhost' })); // Allow iOS app
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Batch API endpoint
app.post('/api/batch', async (req, res) => {
  const { requests } = req.body; // Array of { endpoint, method, params }

  const results = await Promise.allSettled(
    requests.map(async (r: any) => {
      // Check Redis cache first
      const cacheKey = `${r.endpoint}:${JSON.stringify(r.params)}`;
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);

      // Fetch from Supabase
      const { data, error } = await supabase
        .from(r.endpoint)
        .select('*')
        .match(r.params);

      if (error) throw error;

      // Cache for 30 seconds
      await redis.setex(cacheKey, 30, JSON.stringify(data));
      return data;
    })
  );

  res.json({ results });
});

// iOS-specific optimized endpoints
app.get('/api/ios/dashboard', async (req, res) => {
  const employeeId = req.headers['x-employee-id'];

  // Fetch all dashboard data in parallel (batched)
  const [bookings, stats, notifications] = await Promise.all([
    supabase.from('bookings').select('*').eq('primary_tech_id', employeeId).limit(10),
    supabase.rpc('get_employee_stats', { employee_id: employeeId }),
    supabase.from('notifications').select('*').eq('employee_id', employeeId).limit(5),
  ]);

  // Transform to iOS-friendly format
  res.json({
    dashboard: {
      todayBookings: bookings.data,
      stats: stats.data[0],
      recentNotifications: notifications.data,
    },
  });
});

app.listen(3001, () => {
  console.log('BFF server running on port 3001');
});
```

**Deploy BFF to Railway:**
- ⬜ Create Railway account (https://railway.app)
- ⬜ Deploy BFF server:
```bash
railway login
railway init
railway up
```
- ⬜ Add environment variables in Railway dashboard:
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_KEY`
  - `REDIS_URL`
  - `APNs_KEY_ID`
  - `APNs_TEAM_ID`

**Acceptance Criteria:**
- BFF server deployed and accessible
- Health check endpoint returns 200
- Batch API endpoint working (tested with Postman)
- Redis caching operational (verified via logs)
- Response time <100ms for cached requests

**Files to Create:**
```
2seasons-bff/
├── src/
│   ├── server.ts
│   ├── routes/
│   │   ├── batch.ts
│   │   ├── ios-dashboard.ts
│   │   └── sync.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   └── rate-limit.ts
│   └── lib/
│       ├── supabase.ts
│       ├── redis.ts
│       └── apns.ts
├── package.json
├── tsconfig.json
└── railway.json
```

---

### 2.2 iOS Networking Layer

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Tasks:

**Create API Client (Swift):**
- ⬜ Create `Core/Networking/APIClient.swift`:
```swift
import Foundation

enum APIError: Error {
  case invalidURL
  case networkError(Error)
  case invalidResponse
  case decodingError(Error)
  case serverError(Int, String)
}

actor APIClient {
  static let shared = APIClient()

  private let baseURL: String
  private let session: URLSession
  private let decoder: JSONDecoder

  private init() {
    self.baseURL = ProcessInfo.processInfo.environment["BFF_URL"] ?? "https://bff.2seasons.com"
    self.session = URLSession(configuration: .default)
    self.decoder = JSONDecoder()
    self.decoder.keyDecodingStrategy = .convertFromSnakeCase
  }

  // Generic request method
  func request<T: Decodable>(
    endpoint: String,
    method: HTTPMethod = .get,
    parameters: [String: Any]? = nil,
    headers: [String: String]? = nil
  ) async throws -> T {
    guard let url = URL(string: "\(baseURL)\(endpoint)") else {
      throw APIError.invalidURL
    }

    var request = URLRequest(url: url)
    request.httpMethod = method.rawValue
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")

    // Add custom headers
    headers?.forEach { request.setValue($0.value, forHTTPHeaderField: $0.key) }

    // Add body if POST/PUT/PATCH
    if let parameters = parameters, method != .get {
      request.httpBody = try? JSONSerialization.data(withJSONObject: parameters)
    }

    do {
      let (data, response) = try await session.data(for: request)

      guard let httpResponse = response as? HTTPURLResponse else {
        throw APIError.invalidResponse
      }

      guard (200...299).contains(httpResponse.statusCode) else {
        let errorMessage = String(data: data, encoding: .utf8) ?? "Unknown error"
        throw APIError.serverError(httpResponse.statusCode, errorMessage)
      }

      let decoded = try decoder.decode(T.self, from: data)
      return decoded
    } catch let error as DecodingError {
      throw APIError.decodingError(error)
    } catch {
      throw APIError.networkError(error)
    }
  }

  // Batch request (iOS-specific optimization)
  func batchRequest<T: Decodable>(
    requests: [BatchRequest]
  ) async throws -> [T] {
    let response: BatchResponse<T> = try await request(
      endpoint: "/api/batch",
      method: .post,
      parameters: ["requests": requests.map { $0.toDictionary() }]
    )
    return response.results
  }
}

enum HTTPMethod: String {
  case get = "GET"
  case post = "POST"
  case put = "PUT"
  case patch = "PATCH"
  case delete = "DELETE"
}

struct BatchRequest {
  let endpoint: String
  let method: HTTPMethod
  let params: [String: Any]

  func toDictionary() -> [String: Any] {
    return [
      "endpoint": endpoint,
      "method": method.rawValue,
      "params": params
    ]
  }
}

struct BatchResponse<T: Decodable>: Decodable {
  let results: [T]
}
```

**Create Request/Response Models:**
- ⬜ Create `Models/API/BookingResponse.swift`:
```swift
import Foundation

struct BookingResponse: Codable, Identifiable {
  let id: UUID
  let customerId: UUID
  let customerName: String
  let serviceCategory: String
  let scheduledStart: Date
  let scheduledEnd: Date
  let status: BookingStatus
  let address: AddressResponse

  enum CodingKeys: String, CodingKey {
    case id
    case customerId = "customer_id"
    case customerName = "customer_name"
    case serviceCategory = "service_category"
    case scheduledStart = "scheduled_start"
    case scheduledEnd = "scheduled_end"
    case status
    case address
  }
}

enum BookingStatus: String, Codable {
  case pending
  case confirmed
  case inProgress = "in_progress"
  case completed
  case cancelled
}

struct AddressResponse: Codable {
  let line1: String
  let city: String
  let state: String
  let zip: String
}
```

**Acceptance Criteria:**
- API client compiles without errors
- Request/response models match BFF API
- Error handling covers all cases
- Batch requests working (reduces network calls 80%)

**Files to Create:**
```
Core/Networking/
├── APIClient.swift
├── HTTPMethod.swift
├── APIError.swift
└── RequestInterceptor.swift (auth token injection)

Models/API/
├── BookingResponse.swift
├── CustomerResponse.swift
├── InvoiceResponse.swift
└── DashboardResponse.swift
```

---

### 2.3 Authentication (OAuth 2.0 + PKCE)

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Why OAuth 2.0 + PKCE for Native Apps?
- **More Secure:** No client secret embedded in app (can't be extracted)
- **Standards-Compliant:** RFC 7636 (PKCE) for native apps
- **Token Refresh:** Automatic token renewal without re-login
- **Revocation:** Server-side token revocation for compromised devices

#### Tasks:

**Configure Supabase Auth for Native Apps:**
- ⬜ Update Supabase auth settings (via Dashboard):
  - Enable OAuth 2.0 with PKCE
  - Add redirect URL: `com.2seasons.hvac.employee://auth/callback`
  - Configure token expiration: Access token 1 hour, Refresh token 30 days

**Implement Auth Manager (Swift):**
- ⬜ Create `Core/Authentication/AuthManager.swift`:
```swift
import Foundation
import AuthenticationServices
import Security

actor AuthManager: ObservableObject {
  static let shared = AuthManager()

  @Published private(set) var isAuthenticated = false
  @Published private(set) var currentUser: Employee?

  private let keychainService = "com.2seasons.hvac.employee"
  private var accessToken: String?
  private var refreshToken: String?

  // PKCE values
  private var codeVerifier: String?
  private var codeChallenge: String?

  private init() {
    loadTokensFromKeychain()
  }

  // Sign in with Supabase (OAuth 2.0 + PKCE)
  func signIn() async throws {
    // Generate PKCE values
    codeVerifier = generateCodeVerifier()
    codeChallenge = generateCodeChallenge(from: codeVerifier!)

    let authURL = buildAuthURL()

    // Present ASWebAuthenticationSession (system browser)
    let callbackURL = try await presentAuthSession(url: authURL)

    // Extract authorization code from callback
    guard let code = extractCode(from: callbackURL) else {
      throw AuthError.invalidCallback
    }

    // Exchange code for tokens
    try await exchangeCodeForTokens(code: code)
  }

  private func exchangeCodeForTokens(code: String) async throws {
    let response: TokenResponse = try await APIClient.shared.request(
      endpoint: "/auth/token",
      method: .post,
      parameters: [
        "grant_type": "authorization_code",
        "code": code,
        "code_verifier": codeVerifier!,
        "redirect_uri": "com.2seasons.hvac.employee://auth/callback"
      ]
    )

    self.accessToken = response.accessToken
    self.refreshToken = response.refreshToken

    // Save to Keychain
    saveTokensToKeychain()

    // Fetch user profile
    try await fetchCurrentUser()

    await MainActor.run {
      self.isAuthenticated = true
    }
  }

  // Refresh access token
  func refreshAccessToken() async throws {
    guard let refreshToken = refreshToken else {
      throw AuthError.noRefreshToken
    }

    let response: TokenResponse = try await APIClient.shared.request(
      endpoint: "/auth/token",
      method: .post,
      parameters: [
        "grant_type": "refresh_token",
        "refresh_token": refreshToken
      ]
    )

    self.accessToken = response.accessToken
    saveTokensToKeychain()
  }

  // Sign out
  func signOut() async {
    accessToken = nil
    refreshToken = nil
    currentUser = nil

    // Remove from Keychain
    deleteTokensFromKeychain()

    await MainActor.run {
      self.isAuthenticated = false
    }
  }

  // Keychain helpers
  private func saveTokensToKeychain() {
    guard let accessToken = accessToken, let refreshToken = refreshToken else { return }

    let accessTokenData = accessToken.data(using: .utf8)!
    let refreshTokenData = refreshToken.data(using: .utf8)!

    saveToKeychain(key: "accessToken", data: accessTokenData)
    saveToKeychain(key: "refreshToken", data: refreshTokenData)
  }

  private func loadTokensFromKeychain() {
    if let accessTokenData = loadFromKeychain(key: "accessToken") {
      self.accessToken = String(data: accessTokenData, encoding: .utf8)
    }

    if let refreshTokenData = loadFromKeychain(key: "refreshToken") {
      self.refreshToken = String(data: refreshTokenData, encoding: .utf8)
    }

    if accessToken != nil {
      Task {
        try? await fetchCurrentUser()
        await MainActor.run {
          self.isAuthenticated = true
        }
      }
    }
  }

  // PKCE helpers
  private func generateCodeVerifier() -> String {
    var buffer = [UInt8](repeating: 0, count: 32)
    _ = SecRandomCopyBytes(kSecRandomDefault, buffer.count, &buffer)
    return Data(buffer).base64EncodedString()
      .replacingOccurrences(of: "+", with: "-")
      .replacingOccurrences(of: "/", with: "_")
      .replacingOccurrences(of: "=", with: "")
  }

  private func generateCodeChallenge(from verifier: String) -> String {
    let data = verifier.data(using: .utf8)!
    var hash = [UInt8](repeating: 0, count: Int(CC_SHA256_DIGEST_LENGTH))
    data.withUnsafeBytes {
      _ = CC_SHA256($0.baseAddress, CC_LONG(data.count), &hash)
    }
    return Data(hash).base64EncodedString()
      .replacingOccurrences(of: "+", with: "-")
      .replacingOccurrences(of: "/", with: "_")
      .replacingOccurrences(of: "=", with: "")
  }
}

struct TokenResponse: Codable {
  let accessToken: String
  let refreshToken: String
  let expiresIn: Int

  enum CodingKeys: String, CodingKey {
    case accessToken = "access_token"
    case refreshToken = "refresh_token"
    case expiresIn = "expires_in"
  }
}

enum AuthError: Error {
  case invalidCallback
  case noRefreshToken
  case keychainError
}
```

**Acceptance Criteria:**
- OAuth 2.0 + PKCE flow working
- Tokens stored securely in Keychain
- Token refresh automatic (before expiration)
- Sign-out clears all tokens

**Files to Create:**
```
Core/Authentication/
├── AuthManager.swift
├── KeychainHelper.swift
├── PKCEGenerator.swift
└── Employee.swift (user model)
```

---

### 2.4 Local Storage (SwiftData)

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Why SwiftData (Not Core Data)?
- **Modern API:** SwiftUI-native, declarative syntax
- **Automatic Sync:** Built-in CloudKit sync (optional)
- **Type Safety:** Swift Macros for compile-time checks
- **Performance:** Optimized for iOS 17+

#### Tasks:

**Define SwiftData Models:**
- ⬜ Create `Models/Local/Booking+Local.swift`:
```swift
import Foundation
import SwiftData

@Model
final class BookingLocal {
  @Attribute(.unique) var id: UUID
  var customerId: UUID
  var customerName: String
  var serviceCategory: String
  var scheduledStart: Date
  var scheduledEnd: Date
  var status: String
  var address: AddressLocal
  var syncStatus: SyncStatus
  var lastSyncedAt: Date?

  init(
    id: UUID,
    customerId: UUID,
    customerName: String,
    serviceCategory: String,
    scheduledStart: Date,
    scheduledEnd: Date,
    status: String,
    address: AddressLocal,
    syncStatus: SyncStatus = .synced
  ) {
    self.id = id
    self.customerId = customerId
    self.customerName = customerName
    self.serviceCategory = serviceCategory
    self.scheduledStart = scheduledStart
    self.scheduledEnd = scheduledEnd
    self.status = status
    self.address = address
    self.syncStatus = syncStatus
    self.lastSyncedAt = Date()
  }

  // Convert API response to local model
  static func from(_ response: BookingResponse) -> BookingLocal {
    return BookingLocal(
      id: response.id,
      customerId: response.customerId,
      customerName: response.customerName,
      serviceCategory: response.serviceCategory,
      scheduledStart: response.scheduledStart,
      scheduledEnd: response.scheduledEnd,
      status: response.status.rawValue,
      address: AddressLocal.from(response.address)
    )
  }
}

@Model
final class AddressLocal {
  var line1: String
  var city: String
  var state: String
  var zip: String

  init(line1: String, city: String, state: String, zip: String) {
    self.line1 = line1
    self.city = city
    self.state = state
    self.zip = zip
  }

  static func from(_ response: AddressResponse) -> AddressLocal {
    return AddressLocal(
      line1: response.line1,
      city: response.city,
      state: response.state,
      zip: response.zip
    )
  }
}

enum SyncStatus: String, Codable {
  case synced
  case pending
  case conflict
  case failed
}
```

**Configure SwiftData Container:**
- ⬜ Update `App/2SeasonsEmployeeApp.swift`:
```swift
import SwiftUI
import SwiftData

@main
struct TwoSeasonsEmployeeApp: App {
  let modelContainer: ModelContainer

  init() {
    do {
      let schema = Schema([
        BookingLocal.self,
        CustomerLocal.self,
        InvoiceLocal.self,
        TechnicianLocal.self
      ])

      let config = ModelConfiguration(
        schema: schema,
        isStoredInMemoryOnly: false,
        allowsSave: true
      )

      self.modelContainer = try ModelContainer(
        for: schema,
        configurations: [config]
      )
    } catch {
      fatalError("Failed to create ModelContainer: \(error)")
    }
  }

  var body: some Scene {
    WindowGroup {
      ContentView()
        .modelContainer(modelContainer)
    }
  }
}
```

**Create Storage Manager:**
- ⬜ Create `Core/Storage/StorageManager.swift`:
```swift
import SwiftData
import Foundation

@ModelActor
actor StorageManager {
  static let shared = StorageManager(modelContainer: /* injected */)

  // Save booking to local storage
  func saveBooking(_ booking: BookingLocal) async throws {
    modelContext.insert(booking)
    try modelContext.save()
  }

  // Fetch bookings
  func fetchBookings(
    startDate: Date? = nil,
    endDate: Date? = nil
  ) async throws -> [BookingLocal] {
    var predicate: Predicate<BookingLocal>?

    if let startDate = startDate, let endDate = endDate {
      predicate = #Predicate<BookingLocal> { booking in
        booking.scheduledStart >= startDate && booking.scheduledEnd <= endDate
      }
    }

    let descriptor = FetchDescriptor<BookingLocal>(
      predicate: predicate,
      sortBy: [SortDescriptor(\.scheduledStart)]
    )

    return try modelContext.fetch(descriptor)
  }

  // Delete booking
  func deleteBooking(id: UUID) async throws {
    let predicate = #Predicate<BookingLocal> { $0.id == id }
    try modelContext.delete(model: BookingLocal.self, where: predicate)
    try modelContext.save()
  }

  // Fetch pending sync items
  func fetchPendingSyncItems() async throws -> [BookingLocal] {
    let predicate = #Predicate<BookingLocal> { $0.syncStatus == .pending }
    let descriptor = FetchDescriptor<BookingLocal>(predicate: predicate)
    return try modelContext.fetch(descriptor)
  }
}
```

**Acceptance Criteria:**
- SwiftData models compile without errors
- Data persists between app launches
- CRUD operations working (Create, Read, Update, Delete)
- Query performance <50ms for 1000 records

**Files to Create:**
```
Models/Local/
├── Booking+Local.swift
├── Customer+Local.swift
├── Invoice+Local.swift
└── Technician+Local.swift

Core/Storage/
├── StorageManager.swift
├── MigrationManager.swift (for schema changes)
└── SyncStatus.swift
```

---

## Phase 3: Employee Portal Features (Weeks 17-22)

### 3.1 Schedule & Calendar View

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 5 days

#### Tasks:

**Create Calendar View (SwiftUI):**
- ⬜ Create `Features/Schedule/ScheduleView.swift`:
```swift
import SwiftUI
import SwiftData

struct ScheduleView: View {
  @Environment(\.modelContext) private var modelContext
  @Query(sort: \BookingLocal.scheduledStart) private var bookings: [BookingLocal]
  @State private var selectedDate = Date()
  @State private var viewMode: ViewMode = .day

  var body: some View {
    NavigationStack {
      VStack(spacing: 0) {
        // Date picker
        DatePicker(
          "Select Date",
          selection: $selectedDate,
          displayedComponents: [.date]
        )
        .datePickerStyle(.graphical)
        .padding()

        // View mode selector
        Picker("View Mode", selection: $viewMode) {
          Text("Day").tag(ViewMode.day)
          Text("Week").tag(ViewMode.week)
          Text("Month").tag(ViewMode.month)
        }
        .pickerStyle(.segmented)
        .padding(.horizontal)

        // Bookings list
        ScrollView {
          LazyVStack(spacing: 12) {
            ForEach(filteredBookings) { booking in
              BookingCard(booking: booking)
                .onTapGesture {
                  // Navigate to booking details
                }
            }
          }
          .padding()
        }
      }
      .navigationTitle("Schedule")
      .toolbar {
        ToolbarItem(placement: .primaryAction) {
          Button {
            // Refresh from server
            Task {
              await refreshBookings()
            }
          } label: {
            Image(systemName: "arrow.clockwise")
          }
        }
      }
    }
  }

  private var filteredBookings: [BookingLocal] {
    let calendar = Calendar.current
    return bookings.filter { booking in
      switch viewMode {
      case .day:
        return calendar.isDate(booking.scheduledStart, inSameDayAs: selectedDate)
      case .week:
        return calendar.isDate(booking.scheduledStart, equalTo: selectedDate, toGranularity: .weekOfYear)
      case .month:
        return calendar.isDate(booking.scheduledStart, equalTo: selectedDate, toGranularity: .month)
      }
    }
  }

  private func refreshBookings() async {
    do {
      // Fetch from BFF API
      let response: [BookingResponse] = try await APIClient.shared.request(
        endpoint: "/api/ios/dashboard"
      )

      // Save to local storage
      for booking in response {
        let local = BookingLocal.from(booking)
        modelContext.insert(local)
      }

      try modelContext.save()
    } catch {
      print("Failed to refresh bookings: \(error)")
    }
  }
}

enum ViewMode {
  case day
  case week
  case month
}

struct BookingCard: View {
  let booking: BookingLocal

  var body: some View {
    VStack(alignment: .leading, spacing: 8) {
      HStack {
        Text(booking.customerName)
          .font(.headline)

        Spacer()

        Text(booking.scheduledStart, style: .time)
          .font(.subheadline)
          .foregroundStyle(.secondary)
      }

      Text(booking.serviceCategory)
        .font(.subheadline)
        .foregroundStyle(.secondary)

      Text(booking.address.line1)
        .font(.caption)
        .foregroundStyle(.tertiary)

      // Status badge
      HStack {
        Circle()
          .fill(statusColor(for: booking.status))
          .frame(width: 8, height: 8)

        Text(booking.status.capitalized)
          .font(.caption)
          .foregroundStyle(.secondary)
      }
    }
    .padding()
    .background(Color(.secondarySystemBackground))
    .cornerRadius(12)
  }

  private func statusColor(for status: String) -> Color {
    switch status {
    case "confirmed": return .green
    case "pending": return .orange
    case "in_progress": return .blue
    case "completed": return .gray
    default: return .red
    }
  }
}
```

**Acceptance Criteria:**
- Calendar view displays bookings correctly
- Day/Week/Month views working
- Pull-to-refresh working
- Performance: 60 FPS scrolling with 100+ bookings

**Files to Create:**
```
Features/Schedule/
├── ScheduleView.swift
├── BookingCard.swift
├── CalendarGrid.swift (custom calendar UI)
└── ScheduleViewModel.swift
```

---

### 3.2 Booking Details & Actions

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 4 days

#### Tasks:

**Create Booking Detail View:**
- ⬜ Create `Features/Bookings/BookingDetailView.swift`:
```swift
import SwiftUI
import MapKit

struct BookingDetailView: View {
  let booking: BookingLocal
  @State private var showingActionSheet = false
  @State private var notes = ""

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: 20) {
        // Customer info
        SectionHeader(title: "Customer")
        InfoRow(label: "Name", value: booking.customerName)
        InfoRow(label: "Service", value: booking.serviceCategory)

        // Address & Map
        SectionHeader(title: "Location")
        Text(booking.address.line1)
          .font(.body)

        Map(position: .constant(.region(MKCoordinateRegion(
          center: CLLocationCoordinate2D(latitude: 37.7749, longitude: -122.4194),
          span: MKCoordinateSpan(latitudeDelta: 0.01, longitudeDelta: 0.01)
        )))) {
          Marker("Job Site", coordinate: CLLocationCoordinate2D(latitude: 37.7749, longitude: -122.4194))
        }
        .frame(height: 200)
        .cornerRadius(12)

        // Schedule info
        SectionHeader(title: "Schedule")
        InfoRow(label: "Start", value: booking.scheduledStart.formatted(date: .long, time: .shortened))
        InfoRow(label: "End", value: booking.scheduledEnd.formatted(date: .long, time: .shortened))

        // Notes
        SectionHeader(title: "Notes")
        TextEditor(text: $notes)
          .frame(height: 100)
          .padding(8)
          .background(Color(.secondarySystemBackground))
          .cornerRadius(8)

        // Action buttons
        VStack(spacing: 12) {
          Button {
            // Start job
            Task {
              await startJob()
            }
          } label: {
            Label("Start Job", systemImage: "play.fill")
              .frame(maxWidth: .infinity)
          }
          .buttonStyle(.borderedProminent)
          .disabled(booking.status == "in_progress")

          Button {
            // Complete job
            showingActionSheet = true
          } label: {
            Label("Complete Job", systemImage: "checkmark.circle.fill")
              .frame(maxWidth: .infinity)
          }
          .buttonStyle(.bordered)
          .disabled(booking.status != "in_progress")

          Button {
            // Cancel job
          } label: {
            Label("Cancel Job", systemImage: "xmark.circle.fill")
              .frame(maxWidth: .infinity)
          }
          .buttonStyle(.bordered)
          .tint(.red)
        }
        .padding(.top)
      }
      .padding()
    }
    .navigationTitle("Booking Details")
    .confirmationDialog("Complete Job", isPresented: $showingActionSheet) {
      Button("Mark as Complete") {
        Task {
          await completeJob()
        }
      }
      Button("Cancel", role: .cancel) {}
    }
  }

  private func startJob() async {
    // Update booking status
    booking.status = "in_progress"
    booking.syncStatus = .pending

    // Trigger sync to server
    await SyncManager.shared.syncPendingChanges()
  }

  private func completeJob() async {
    // Update booking status
    booking.status = "completed"
    booking.syncStatus = .pending

    // Trigger sync to server
    await SyncManager.shared.syncPendingChanges()
  }
}

struct SectionHeader: View {
  let title: String

  var body: some View {
    Text(title)
      .font(.headline)
      .foregroundStyle(.secondary)
      .padding(.top, 8)
  }
}

struct InfoRow: View {
  let label: String
  let value: String

  var body: some View {
    HStack {
      Text(label)
        .foregroundStyle(.secondary)
      Spacer()
      Text(value)
    }
  }
}
```

**Acceptance Criteria:**
- Booking details display correctly
- Map shows job location
- Start/Complete/Cancel actions working
- Changes sync to server (offline-first)

**Files to Create:**
```
Features/Bookings/
├── BookingDetailView.swift
├── BookingActionsView.swift
├── BookingNotesView.swift
└── BookingMapView.swift
```

---

### 3.3 Customer Directory

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Tasks:

**Create Customer List View:**
- ⬜ Create `Features/Customers/CustomerListView.swift`:
```swift
import SwiftUI
import SwiftData

struct CustomerListView: View {
  @Environment(\.modelContext) private var modelContext
  @Query(sort: \CustomerLocal.lastName) private var customers: [CustomerLocal]
  @State private var searchText = ""

  var body: some View {
    NavigationStack {
      List {
        ForEach(filteredCustomers) { customer in
          NavigationLink(destination: CustomerDetailView(customer: customer)) {
            CustomerRow(customer: customer)
          }
        }
      }
      .searchable(text: $searchText, prompt: "Search customers")
      .navigationTitle("Customers")
      .toolbar {
        ToolbarItem(placement: .primaryAction) {
          Button {
            Task {
              await refreshCustomers()
            }
          } label: {
            Image(systemName: "arrow.clockwise")
          }
        }
      }
    }
  }

  private var filteredCustomers: [CustomerLocal] {
    if searchText.isEmpty {
      return customers
    } else {
      return customers.filter {
        $0.firstName.localizedCaseInsensitiveContains(searchText) ||
        $0.lastName.localizedCaseInsensitiveContains(searchText) ||
        $0.email.localizedCaseInsensitiveContains(searchText)
      }
    }
  }

  private func refreshCustomers() async {
    // Fetch from BFF API
    // Save to local storage
  }
}

struct CustomerRow: View {
  let customer: CustomerLocal

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      Text("\(customer.firstName) \(customer.lastName)")
        .font(.headline)

      Text(customer.email)
        .font(.subheadline)
        .foregroundStyle(.secondary)

      Text(customer.phone)
        .font(.caption)
        .foregroundStyle(.tertiary)
    }
    .padding(.vertical, 4)
  }
}
```

**Acceptance Criteria:**
- Customer list displays correctly
- Search working (by name, email, phone)
- Navigation to detail view working

**Files to Create:**
```
Features/Customers/
├── CustomerListView.swift
├── CustomerDetailView.swift
├── CustomerRow.swift
└── CustomerViewModel.swift
```

---

## Phase 4: Offline Sync & Conflict Resolution (Weeks 23-24)

### 4.1 Sync Manager

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 5 days

#### Offline-First Architecture:
```
[User Action] → [Local Storage] → [Sync Queue] → [BFF API] → [Supabase]
                      ↑                ↓
                      +--[Conflict]---+
                            ↓
                      [Conflict Resolution]
```

#### Tasks:

**Create Sync Manager:**
- ⬜ Create `Core/Sync/SyncManager.swift`:
```swift
import Foundation
import SwiftData
import Network

actor SyncManager: ObservableObject {
  static let shared = SyncManager()

  @Published private(set) var isSyncing = false
  @Published private(set) var lastSyncDate: Date?
  @Published private(set) var syncError: Error?

  private let networkMonitor = NWPathMonitor()
  private var isOnline = true

  private init() {
    setupNetworkMonitoring()
  }

  private func setupNetworkMonitoring() {
    networkMonitor.pathUpdateHandler = { [weak self] path in
      self?.isOnline = path.status == .satisfied

      if path.status == .satisfied {
        // Network is back, trigger sync
        Task {
          await self?.syncPendingChanges()
        }
      }
    }

    let queue = DispatchQueue(label: "NetworkMonitor")
    networkMonitor.start(queue: queue)
  }

  // Sync all pending changes to server
  func syncPendingChanges() async {
    guard isOnline else {
      print("Offline, skipping sync")
      return
    }

    await MainActor.run {
      self.isSyncing = true
    }

    do {
      // Fetch pending sync items
      let pendingBookings = try await StorageManager.shared.fetchPendingSyncItems()

      // Send to BFF API
      for booking in pendingBookings {
        do {
          let response: BookingResponse = try await APIClient.shared.request(
            endpoint: "/api/bookings/\(booking.id)",
            method: .patch,
            parameters: booking.toJSON()
          )

          // Update local record
          booking.syncStatus = .synced
          booking.lastSyncedAt = Date()
        } catch {
          // Handle conflict
          if let apiError = error as? APIError,
             case .serverError(409, _) = apiError {
            // Conflict detected
            booking.syncStatus = .conflict
          } else {
            booking.syncStatus = .failed
          }
        }
      }

      await MainActor.run {
        self.lastSyncDate = Date()
        self.isSyncing = false
      }
    } catch {
      await MainActor.run {
        self.syncError = error
        self.isSyncing = false
      }
    }
  }

  // Pull latest data from server (delta sync)
  func pullUpdates() async throws {
    guard isOnline else {
      throw SyncError.offline
    }

    // Fetch delta since last sync
    let since = lastSyncDate?.ISO8601Format() ?? ""

    let response: DeltaSyncResponse = try await APIClient.shared.request(
      endpoint: "/api/sync/delta",
      parameters: ["since": since]
    )

    // Apply changes to local storage
    for booking in response.bookings {
      let local = BookingLocal.from(booking)
      try await StorageManager.shared.saveBooking(local)
    }

    await MainActor.run {
      self.lastSyncDate = Date()
    }
  }

  // Resolve conflict (server wins for now)
  func resolveConflict(bookingId: UUID, strategy: ConflictStrategy) async throws {
    switch strategy {
    case .serverWins:
      // Fetch latest from server
      let response: BookingResponse = try await APIClient.shared.request(
        endpoint: "/api/bookings/\(bookingId)"
      )

      // Overwrite local
      let local = BookingLocal.from(response)
      local.syncStatus = .synced
      try await StorageManager.shared.saveBooking(local)

    case .clientWins:
      // Re-send local changes
      guard let local = try await StorageManager.shared.fetchBooking(id: bookingId) else {
        throw SyncError.notFound
      }

      let response: BookingResponse = try await APIClient.shared.request(
        endpoint: "/api/bookings/\(bookingId)",
        method: .put,
        parameters: local.toJSON(),
        headers: ["X-Force-Update": "true"]
      )

      local.syncStatus = .synced
      try await StorageManager.shared.saveBooking(local)

    case .manual:
      // Present UI for user to choose
      break
    }
  }
}

enum ConflictStrategy {
  case serverWins
  case clientWins
  case manual
}

enum SyncError: Error {
  case offline
  case notFound
  case conflict
}

struct DeltaSyncResponse: Codable {
  let bookings: [BookingResponse]
  let customers: [CustomerResponse]
  let invoices: [InvoiceResponse]
}
```

**Acceptance Criteria:**
- Sync works online (changes pushed to server)
- Offline changes queued (synced when online)
- Conflict detection working (server vs client)
- Delta sync reduces data transfer 90%

**Files to Create:**
```
Core/Sync/
├── SyncManager.swift
├── ConflictResolver.swift
├── DeltaSyncEngine.swift
└── NetworkMonitor.swift
```

---

### 4.2 Background Sync (iOS Background Tasks)

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** Yes
**Estimated Time:** 2 days

#### Tasks:

**Configure Background Tasks:**
- ⬜ Add to `Info.plist`:
```xml
<key>BGTaskSchedulerPermittedIdentifiers</key>
<array>
    <string>com.2seasons.hvac.employee.sync</string>
    <string>com.2seasons.hvac.employee.refresh</string>
</array>
```

**Implement Background Sync:**
- ⬜ Update `App/AppDelegate.swift`:
```swift
import BackgroundTasks

class AppDelegate: NSObject, UIApplicationDelegate {
  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    // Register background tasks
    BGTaskScheduler.shared.register(
      forTaskWithIdentifier: "com.2seasons.hvac.employee.sync",
      using: nil
    ) { task in
      self.handleBackgroundSync(task: task as! BGProcessingTask)
    }

    // Schedule first background sync
    scheduleBackgroundSync()

    return true
  }

  func handleBackgroundSync(task: BGProcessingTask) {
    task.expirationHandler = {
      task.setTaskCompleted(success: false)
    }

    Task {
      do {
        await SyncManager.shared.syncPendingChanges()
        await SyncManager.shared.pullUpdates()
        task.setTaskCompleted(success: true)
      } catch {
        task.setTaskCompleted(success: false)
      }
    }

    // Schedule next background sync
    scheduleBackgroundSync()
  }

  func scheduleBackgroundSync() {
    let request = BGProcessingTaskRequest(identifier: "com.2seasons.hvac.employee.sync")
    request.requiresNetworkConnectivity = true
    request.earliestBeginDate = Date(timeIntervalSinceNow: 15 * 60) // 15 minutes

    do {
      try BGTaskScheduler.shared.submit(request)
    } catch {
      print("Failed to schedule background sync: \(error)")
    }
  }
}
```

**Acceptance Criteria:**
- Background sync runs every 15 minutes (when app in background)
- Syncs only when network available
- Respects iOS battery optimization

---

## Phase 5: Push Notifications (Week 25)

### 5.1 APNs Configuration

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Tasks:

**Configure APNs in BFF Server:**
- ⬜ Install APNs library:
```bash
npm install node-apn
```

- ⬜ Create `src/lib/apns.ts` in BFF:
```typescript
import apn from 'node-apn';

const apnProvider = new apn.Provider({
  token: {
    key: process.env.APNs_KEY_PATH!,
    keyId: process.env.APNs_KEY_ID!,
    teamId: process.env.APNs_TEAM_ID!,
  },
  production: process.env.NODE_ENV === 'production',
});

export async function sendPushNotification(
  deviceToken: string,
  title: string,
  body: string,
  data?: Record<string, any>
) {
  const notification = new apn.Notification();
  notification.alert = { title, body };
  notification.sound = 'default';
  notification.badge = 1;
  notification.payload = data || {};

  try {
    const result = await apnProvider.send(notification, deviceToken);
    console.log('APNs result:', result);
    return result;
  } catch (error) {
    console.error('Failed to send push notification:', error);
    throw error;
  }
}

// Trigger notification on booking status change
export async function notifyBookingUpdate(
  employeeId: string,
  bookingId: string,
  status: string
) {
  // Fetch employee device tokens from database
  const { data: employee } = await supabase
    .from('employees')
    .select('device_tokens')
    .eq('id', employeeId)
    .single();

  if (!employee?.device_tokens) return;

  for (const token of employee.device_tokens) {
    await sendPushNotification(
      token,
      'Booking Update',
      `Booking ${bookingId} status changed to ${status}`,
      { bookingId, status }
    );
  }
}
```

**Implement iOS Push Notification Handler:**
- ⬜ Create `Core/Notifications/NotificationManager.swift`:
```swift
import UserNotifications
import UIKit

actor NotificationManager: NSObject, ObservableObject {
  static let shared = NotificationManager()

  override private init() {
    super.init()
  }

  // Request notification permission
  func requestAuthorization() async throws -> Bool {
    let center = UNUserNotificationCenter.current()
    let granted = try await center.requestAuthorization(options: [.alert, .sound, .badge])
    return granted
  }

  // Register for remote notifications
  func registerForRemoteNotifications() async {
    await MainActor.run {
      UIApplication.shared.registerForRemoteNotifications()
    }
  }

  // Handle device token
  func didRegisterForRemoteNotifications(withDeviceToken deviceToken: Data) async {
    let tokenString = deviceToken.map { String(format: "%02.2hhx", $0) }.joined()
    print("Device token: \(tokenString)")

    // Send to BFF server
    do {
      try await APIClient.shared.request(
        endpoint: "/api/notifications/register",
        method: .post,
        parameters: ["device_token": tokenString]
      )
    } catch {
      print("Failed to register device token: \(error)")
    }
  }

  // Handle received notification
  func didReceiveRemoteNotification(_ userInfo: [AnyHashable: Any]) async {
    guard let bookingId = userInfo["bookingId"] as? String else { return }

    // Fetch booking details
    // Update local storage
    // Show in-app notification
  }
}

extension NotificationManager: UNUserNotificationCenterDelegate {
  nonisolated func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    willPresent notification: UNNotification
  ) async -> UNNotificationPresentationOptions {
    // Show notification even when app in foreground
    return [.banner, .sound, .badge]
  }

  nonisolated func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    didReceive response: UNNotificationResponse
  ) async {
    let userInfo = response.notification.request.content.userInfo
    await didReceiveRemoteNotification(userInfo)
  }
}
```

**Acceptance Criteria:**
- Push notifications working in foreground/background
- Device tokens registered with BFF
- Notifications trigger app updates (bookings, messages)
- 95%+ delivery rate

**Files to Create:**
```
Core/Notifications/
├── NotificationManager.swift
├── NotificationHandler.swift
└── NotificationPayload.swift

BFF:
├── src/lib/apns.ts
├── src/routes/notifications/register.ts
└── src/routes/notifications/send.ts
```

---

## Phase 6: Advanced Features (Weeks 26-28)

### 6.1 Camera & Photo Upload

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** Yes
**Estimated Time:** 3 days

#### Tasks:

**Implement Photo Picker:**
- ⬜ Create `Features/Photos/PhotoPickerView.swift`:
```swift
import SwiftUI
import PhotosUI

struct PhotoPickerView: View {
  @Binding var selectedPhotos: [UIImage]
  @State private var photoPickerItems: [PhotosPickerItem] = []

  var body: some View {
    VStack {
      PhotosPicker(
        selection: $photoPickerItems,
        maxSelectionCount: 10,
        matching: .images
      ) {
        Label("Select Photos", systemImage: "photo.on.rectangle")
      }
      .onChange(of: photoPickerItems) { _, newItems in
        Task {
          for item in newItems {
            if let data = try? await item.loadTransferable(type: Data.self),
               let image = UIImage(data: data) {
              selectedPhotos.append(image)
            }
          }
        }
      }

      // Display selected photos
      ScrollView(.horizontal) {
        HStack {
          ForEach(selectedPhotos.indices, id: \.self) { index in
            Image(uiImage: selectedPhotos[index])
              .resizable()
              .scaledToFill()
              .frame(width: 100, height: 100)
              .clipShape(RoundedRectangle(cornerRadius: 8))
              .overlay(alignment: .topTrailing) {
                Button {
                  selectedPhotos.remove(at: index)
                } label: {
                  Image(systemName: "xmark.circle.fill")
                    .foregroundStyle(.white, .red)
                }
              }
          }
        }
      }
    }
  }
}
```

**Implement Photo Upload:**
- ⬜ Create `Core/Storage/PhotoUploader.swift`:
```swift
import UIKit

actor PhotoUploader {
  static let shared = PhotoUploader()

  func upload(image: UIImage, bookingId: UUID) async throws -> String {
    // Compress image
    guard let imageData = image.jpegData(compressionQuality: 0.7) else {
      throw PhotoError.compressionFailed
    }

    // Upload to BFF (proxies to Supabase Storage)
    let response: UploadResponse = try await APIClient.shared.request(
      endpoint: "/api/photos/upload",
      method: .post,
      parameters: [
        "booking_id": bookingId.uuidString,
        "image_data": imageData.base64EncodedString()
      ]
    )

    return response.url
  }
}

enum PhotoError: Error {
  case compressionFailed
}

struct UploadResponse: Codable {
  let url: String
}
```

**Acceptance Criteria:**
- Photo picker working (select 1-10 photos)
- Image compression before upload (reduce size 70%)
- Upload to Supabase Storage via BFF
- Display uploaded photos in booking detail

---

### 6.2 GPS & Route Optimization

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** Yes
**Estimated Time:** 4 days

#### Tasks:

**Implement Location Tracking:**
- ⬜ Add location permission to `Info.plist`:
```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>We need your location to show nearby jobs and optimize routes</string>
<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>We need your location to track job progress</string>
```

**Create Route Optimizer:**
- ⬜ Create `Features/Routes/RouteOptimizerView.swift`:
```swift
import SwiftUI
import MapKit
import CoreLocation

struct RouteOptimizerView: View {
  @State private var routes: [OptimizedRoute] = []
  @State private var currentLocation: CLLocationCoordinate2D?

  var body: some View {
    Map(position: .constant(.automatic)) {
      // Current location
      if let location = currentLocation {
        Marker("You", coordinate: location)
          .tint(.blue)
      }

      // Job locations
      ForEach(routes) { route in
        ForEach(route.jobs) { job in
          Marker(job.customerName, coordinate: job.coordinate)
            .tint(.red)
        }

        // Route polyline
        MapPolyline(coordinates: route.coordinates)
          .stroke(.blue, lineWidth: 3)
      }
    }
    .onAppear {
      Task {
        await optimizeRoutes()
      }
    }
  }

  private func optimizeRoutes() async {
    // Fetch today's bookings
    let bookings = try? await StorageManager.shared.fetchBookings(
      startDate: Date().startOfDay,
      endDate: Date().endOfDay
    )

    guard let bookings = bookings else { return }

    // Get coordinates for each booking
    let jobs = bookings.compactMap { booking -> Job? in
      guard let lat = booking.address.latitude,
            let lng = booking.address.longitude else {
        return nil
      }

      return Job(
        id: booking.id,
        customerName: booking.customerName,
        coordinate: CLLocationCoordinate2D(latitude: lat, longitude: lng)
      )
    }

    // Call BFF route optimizer (uses Google Maps Directions API)
    let response: RouteOptimizationResponse = try! await APIClient.shared.request(
      endpoint: "/api/routes/optimize",
      method: .post,
      parameters: ["jobs": jobs.map { $0.toDictionary() }]
    )

    self.routes = response.routes
  }
}

struct OptimizedRoute: Identifiable {
  let id: UUID
  let jobs: [Job]
  let coordinates: [CLLocationCoordinate2D]
  let totalDistance: Double
  let totalDuration: TimeInterval
}

struct Job: Identifiable {
  let id: UUID
  let customerName: String
  let coordinate: CLLocationCoordinate2D
}

struct RouteOptimizationResponse: Codable {
  let routes: [OptimizedRoute]
}
```

**Acceptance Criteria:**
- Location permission requested
- Current location displayed on map
- Route optimization working (shortest path)
- Turn-by-turn navigation (via Apple Maps integration)

---

## Phase 7: Testing & QA (Weeks 29-32)

### 7.1 Unit Testing (XCTest)

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 5 days

#### Tasks:

**Create Unit Tests:**
- ⬜ Test API Client:
```swift
import XCTest
@testable import TwoSeasonsEmployee

final class APIClientTests: XCTestCase {
  var apiClient: APIClient!

  override func setUp() {
    super.setUp()
    apiClient = APIClient.shared
  }

  func testBookingRequest() async throws {
    let bookings: [BookingResponse] = try await apiClient.request(
      endpoint: "/api/bookings"
    )

    XCTAssertFalse(bookings.isEmpty)
    XCTAssertNotNil(bookings.first?.id)
  }

  func testBatchRequest() async throws {
    let requests = [
      BatchRequest(endpoint: "bookings", method: .get, params: [:]),
      BatchRequest(endpoint: "customers", method: .get, params: [:])
    ]

    let results: [Any] = try await apiClient.batchRequest(requests: requests)
    XCTAssertEqual(results.count, 2)
  }

  func testErrorHandling() async {
    do {
      let _: [BookingResponse] = try await apiClient.request(
        endpoint: "/api/invalid"
      )
      XCTFail("Should throw error")
    } catch {
      XCTAssertTrue(error is APIError)
    }
  }
}
```

- ⬜ Test Sync Manager:
```swift
final class SyncManagerTests: XCTestCase {
  func testOfflineQueue() async throws {
    // Create booking locally
    let booking = BookingLocal(/* ... */)
    booking.syncStatus = .pending

    // Verify queued
    let pending = try await StorageManager.shared.fetchPendingSyncItems()
    XCTAssertTrue(pending.contains(where: { $0.id == booking.id }))

    // Trigger sync
    await SyncManager.shared.syncPendingChanges()

    // Verify synced
    let updatedBooking = try await StorageManager.shared.fetchBooking(id: booking.id)
    XCTAssertEqual(updatedBooking?.syncStatus, .synced)
  }

  func testConflictResolution() async throws {
    // Simulate conflict
    // ...
  }
}
```

**Acceptance Criteria:**
- 80%+ code coverage
- All critical paths tested
- Tests run in <2 minutes

---

### 7.2 UI Testing (XCUITest)

**Severity:** MEDIUM
**Priority:** SHOULD-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Tasks:

**Create UI Tests:**
```swift
import XCTest

final class ScheduleUITests: XCTestCase {
  let app = XCUIApplication()

  override func setUp() {
    super.setUp()
    continueAfterFailure = false
    app.launch()
  }

  func testBookingListDisplays() {
    // Tap schedule tab
    app.tabBars.buttons["Schedule"].tap()

    // Verify bookings displayed
    let firstBooking = app.tables.cells.firstMatch
    XCTAssertTrue(firstBooking.waitForExistence(timeout: 5))
  }

  func testBookingDetailNavigation() {
    app.tabBars.buttons["Schedule"].tap()
    app.tables.cells.firstMatch.tap()

    // Verify detail view displayed
    XCTAssertTrue(app.navigationBars["Booking Details"].exists)
  }

  func testStartJobAction() {
    // Navigate to booking
    app.tabBars.buttons["Schedule"].tap()
    app.tables.cells.firstMatch.tap()

    // Tap start button
    app.buttons["Start Job"].tap()

    // Verify status changed
    XCTAssertTrue(app.staticTexts["in_progress"].exists)
  }
}
```

**Acceptance Criteria:**
- 15+ UI tests covering critical flows
- Tests run on iPhone, iPad, Mac simulators
- Tests pass 100%

---

### 7.3 Beta Testing (TestFlight)

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 2 weeks (concurrent with Weeks 31-32)

#### Tasks:

**Configure TestFlight:**
- ⬜ Create App Store Connect listing
- ⬜ Upload first beta build via Xcode
- ⬜ Add beta testers (100+ employees)
- ⬜ Collect feedback via TestFlight feedback form

**Beta Testing Checklist:**
- ⬜ 100+ employees enrolled
- ⬜ Test on 10+ device types (iPhone 12-15, iPad, Mac)
- ⬜ Test offline scenarios
- ⬜ Test push notifications
- ⬜ Test sync conflicts
- ⬜ Collect crash reports (via Xcode Organizer)

**Acceptance Criteria:**
- 100+ beta testers active
- <5 crashes per 100 users
- 95%+ positive feedback
- All critical bugs fixed

---

## Phase 8: App Store Submission (Weeks 33-34)

### 8.1 App Store Preparation

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 3 days

#### Tasks:

**Create App Store Assets:**
- ⬜ App icon (1024x1024 PNG)
- ⬜ Screenshots (6.7", 6.5", 5.5" iPhone + 12.9" iPad)
- ⬜ App preview video (15-30 seconds)
- ⬜ Privacy policy URL
- ⬜ Terms of service URL

**Write App Store Listing:**
- ⬜ App name: "2 Seasons Employee"
- ⬜ Subtitle: "HVAC Service Management"
- ⬜ Description (4000 chars):
```
2 Seasons Employee is the ultimate tool for HVAC technicians. Manage your daily schedule, view customer details, navigate to job sites, and complete work orders—all from your iPhone, iPad, or Mac.

Features:
• Daily schedule with calendar view
• Customer directory with contact info
• GPS navigation to job sites
• Offline support (works without internet)
• Push notifications for new bookings
• Photo uploads for completed jobs
• Route optimization for multiple jobs

Designed for technicians, by technicians. Works seamlessly with the 2 Seasons web platform.
```
- ⬜ Keywords: hvac, technician, service, schedule, booking, field service
- ⬜ Category: Business / Productivity

**Configure App Store Connect:**
- ⬜ Pricing: Free
- ⬜ Availability: United States only
- ⬜ Age rating: 4+
- ⬜ App Store distribution: Universal (iPhone, iPad, Mac)

**Acceptance Criteria:**
- All assets uploaded
- Listing reviewed by team
- Privacy policy published

---

### 8.2 App Store Submission

**Severity:** CRITICAL
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 1 day + 1-3 days Apple review

#### Tasks:

**Submit for Review:**
- ⬜ Upload final build via Xcode
- ⬜ Complete App Store Connect submission form
- ⬜ Answer App Privacy questions (data collection, encryption)
- ⬜ Submit for review

**Apple Review Preparation:**
- ⬜ Create demo account for Apple reviewers
- ⬜ Add demo data (bookings, customers, invoices)
- ⬜ Document app features in "Review Notes"

**Acceptance Criteria:**
- App submitted to App Store
- Demo account working
- App approved by Apple (1-3 days)

---

## Phase 9: Launch & Monitoring (Weeks 35-36)

### 9.1 Phased Rollout

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 2 weeks

#### Tasks:

**Week 35: Internal Launch (10% of employees)**
- ⬜ Release to 10 employees (early adopters)
- ⬜ Monitor crash rate (<1%)
- ⬜ Monitor sync success rate (>99%)
- ⬜ Collect feedback via in-app form

**Week 36: Full Launch (100% of employees)**
- ⬜ Release to all employees
- ⬜ Send announcement email with download link
- ⬜ Schedule training session (1 hour Zoom)
- ⬜ Monitor metrics dashboard (crashes, API errors, user engagement)

**Acceptance Criteria:**
- 90%+ employee adoption within 2 weeks
- <5 crashes per 1000 sessions
- 95%+ sync success rate
- App Store rating 4.5+ stars (after 100 reviews)

---

### 9.2 Monitoring & Analytics

**Severity:** HIGH
**Priority:** MUST-HAVE
**Optional:** No
**Estimated Time:** 2 days

#### Tasks:

**Set up Crash Reporting:**
- ⬜ Integrate Sentry for iOS:
```swift
import Sentry

SentrySDK.start { options in
  options.dsn = "https://YOUR_DSN@sentry.io/YOUR_PROJECT"
  options.tracesSampleRate = 1.0
  options.enableAutoSessionTracking = true
}
```

**Set up Analytics (Mixpanel/Amplitude):**
```swift
import Mixpanel

Mixpanel.initialize(token: "YOUR_TOKEN")

// Track events
Mixpanel.mainInstance().track(event: "Booking Started", properties: [
  "booking_id": bookingId,
  "service_category": serviceCategory
])
```

**Monitor Key Metrics:**
- Daily Active Users (DAU)
- Crash-free rate (target: 99.9%)
- API success rate (target: 99.5%)
- Average session duration (target: 10+ minutes)
- Offline usage (% of actions performed offline)

**Acceptance Criteria:**
- Crash reporting operational
- Analytics events tracked
- Dashboard created (showing key metrics)

**Files to Create:**
```
Core/Analytics/
├── AnalyticsManager.swift
├── CrashReporter.swift
└── EventTracking.swift
```

---

## Stage 2 Completion Checklist

### Gate Criteria (Must Pass All):

- [ ] **App Submission**
  - [ ] App approved by App Store
  - [ ] Listed in App Store (public or unlisted)
  - [ ] TestFlight beta complete (100+ testers)

- [ ] **Performance**
  - [ ] App launch time <2s
  - [ ] Screen transitions <300ms
  - [ ] Scroll performance 60 FPS
  - [ ] Memory usage <150MB average

- [ ] **Offline Functionality**
  - [ ] Offline mode working (read/write)
  - [ ] Sync when online (99.9% success rate)
  - [ ] Conflict resolution working
  - [ ] Delta sync reducing data transfer 90%

- [ ] **Push Notifications**
  - [ ] APNs configured and working
  - [ ] 95%+ delivery rate
  - [ ] Notifications trigger app updates

- [ ] **Testing**
  - [ ] 80%+ code coverage (unit tests)
  - [ ] 15+ UI tests passing
  - [ ] Beta testing complete (100+ users)
  - [ ] <5 crashes per 1000 sessions

- [ ] **BFF Infrastructure**
  - [ ] BFF server deployed (Railway/Vercel)
  - [ ] 99.9% uptime SLO met
  - [ ] Response time <100ms (cached)
  - [ ] Redis caching operational

- [ ] **Security**
  - [ ] OAuth 2.0 + PKCE working
  - [ ] Tokens stored securely (Keychain)
  - [ ] Data encrypted at rest (SwiftData)
  - [ ] OWASP Mobile Top 10 audit passed

- [ ] **User Adoption**
  - [ ] 90%+ employee adoption
  - [ ] 4.5+ stars App Store rating
  - [ ] <5% support tickets (vs web version)

---

## Timeline Summary

| Week | Phase | Key Deliverables | Gate Check |
|------|-------|------------------|------------|
| 13 | Development Setup | Xcode, Apple Developer, project initialized | Dev environment ready |
| 14-16 | Core Infrastructure | BFF API, iOS networking, auth, SwiftData | API working |
| 17-22 | Employee Features | Schedule, bookings, customers, invoices | Features complete |
| 23-24 | Offline Sync | Sync manager, conflict resolution, delta sync | Offline working |
| 25 | Push Notifications | APNs configured, notifications working | Notifications live |
| 26-28 | Advanced Features | Photos, GPS, route optimization | Advanced features done |
| 29-32 | Testing & QA | Unit tests, UI tests, beta testing (TestFlight) | All tests passing |
| 33-34 | App Store | Listing created, submitted, approved | App live in store |
| 35-36 | Launch & Monitoring | Phased rollout, analytics, crash reporting | 90%+ adoption |

**Total Duration:** 24 weeks (6 months)
**Total Estimated Effort:** ~960 hours (40 hours/week × 24 weeks for 1 developer)
**Recommended Team:** 2 iOS developers (senior + mid-level) + 1 backend developer (for BFF) → 12 weeks calendar time

---

## Cost Estimate (Stage 2 Only)

### Development Costs:
- **Senior iOS Developer:** 480 hours × $120/hr = $57,600
- **Mid-level iOS Developer:** 480 hours × $80/hr = $38,400
- **Backend Developer (BFF):** 160 hours × $100/hr = $16,000
- **QA Engineer:** 80 hours × $75/hr = $6,000
- **UI/UX Designer:** 40 hours × $100/hr = $4,000
- **Total Development:** $122,000

### Infrastructure Costs (6 months):
- **Supabase (Production):** $100/mo × 6 = $600
- **BFF Server (Railway):** $75/mo × 6 = $450
- **Redis (Upstash):** $15/mo × 6 = $90
- **Monitoring (Sentry + Mixpanel):** $50/mo × 6 = $300
- **Apple Developer Program:** $99/year = $99
- **TestFlight Beta (no cost):** $0
- **Total Infrastructure:** $1,539

### Total Stage 2 Cost: $123,539

---

## Risk Management

### High Risks:
1. **App Store Rejection** - Mitigation: Follow Apple guidelines strictly, use demo account
2. **Offline Sync Bugs** - Mitigation: Extensive testing, phased rollout
3. **Performance Issues** - Mitigation: Profiling, optimization, memory testing

### Medium Risks:
1. **Employee Adoption** - Mitigation: Training sessions, in-app tutorials
2. **BFF Downtime** - Mitigation: Multi-region deployment, health checks
3. **Push Notification Failures** - Mitigation: Fallback to polling, error tracking

### Low Risks:
1. **Device Compatibility** - Mitigation: Test on 10+ devices
2. **Network Reliability** - Mitigation: Offline-first architecture

---

## Success Metrics

### Quantitative:
- App Store rating: 4.5+ stars
- Employee adoption: 90%+ within 2 weeks
- Crash-free rate: 99.9%
- Sync success rate: 99.9%
- Offline usage: 30%+ of actions

### Qualitative:
- Technicians report faster workflow
- Reduced data entry errors
- Improved customer satisfaction (faster service)
- Reduced support tickets (vs web version)

---

## Next Steps After Stage 2

Once all gate criteria pass, proceed to **Stage 3: Website Integration** (see `STAGE_3_WEBSITE_INTEGRATION.md`):
1. Update website to support app-specific features
2. Add deep linking for app-to-web navigation
3. Implement cross-platform synchronization
4. Add mobile web enhancements

**End of Stage 2**

*Last updated: October 14, 2025*
*Version: 1.0.0*
*Next stage: STAGE_3_WEBSITE_INTEGRATION.md*
