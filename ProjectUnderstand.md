# University Event Tracker: Backend শেখার নোট

এই README টা শুধু প্রজেক্ট চালানোর গাইড নয়। এটা একটা **শেখার নোট**। প্রতিটি নতুন ধারণা (Middleware, Casbin, JWT, Transaction ইত্যাদি) এখানে সহজ ভাষায় ব্যাখ্যা করা আছে এবং বলা আছে কোড-এর কোন ফাইলে সেটা দেখবেন।

---

## ১. প্রজেক্টটি কী করে?

একটি বিশ্ববিদ্যালয়ের ইভেন্টে কোন কোন স্টুডেন্ট আবেদন করেছে, তার তালিকা রাখার backend API।

| কাজ | কে পারবে |
|-----|----------|
| তালিকা দেখা (GET) | সবাই (লগইন ছাড়াও) |
| নতুন row যোগ (POST) | শুধু **admin** |
| row আপডেট (PUT) | শুধু **admin** |
| row মুছে ফেলা (DELETE) | শুধু **admin** |
| Register / Login | সবাই |

প্রতিটি row তে থাকে: Student ID, নাম, বিভাগ, ক্যাটাগরি (`regular` / `VIP`), পেমেন্ট amount, পেমেন্টের তারিখ।

**Business rule:** পেমেন্ট amount ক্লায়েন্ট পাঠায় না। সার্ভার নিজে হিসাব করে: `regular = 500 টাকা`, `VIP = 800 টাকা`। কারণ ক্লায়েন্টের পাঠানো ডেটা বিশ্বাস করা যায় না, কেউ চাইলে 1 টাকা পাঠিয়ে দিতে পারত।

---

## ২. ব্যবহৃত প্রযুক্তি

| প্রযুক্তি | কাজ |
|-----------|-----|
| **TypeScript** | টাইপ-সেফ কোড (`strict` mode) |
| **Express.js** | Web framework (route, middleware) |
| **PostgreSQL + `pg`** | ডেটাবেস, কোনো ORM ছাড়া সরাসরি SQL |
| **Casbin** | Authorization (কে কী করতে পারবে) |
| **JWT (`jsonwebtoken`)** | Login এর পর পরিচয়ের টোকেন |
| **bcryptjs** | পাসওয়ার্ড hash করা |
| **Winston** | Structured JSON logging |
| **express-validator** | ইনপুট যাচাই |
| **express-async-handler** | async error সরাসরি error handler এ পাঠানো |

---

## ৩. Folder Structure

```
event-tracker/
├── casbin/model.conf          # Casbin এর নিয়মের কাঠামো
├── sql/init.sql               # টেবিল বানানোর SQL
├── .env                       # গোপন কনফিগ (git এ দেবেন না)
└── src/
    ├── server.ts              # অ্যাপ চালু করার entry point
    ├── app.ts                 # Express app ও middleware সাজানো
    ├── config/                # env, db pool, logger, casbin সেটআপ
    ├── errors/AppError.ts     # নিজের Error class
    ├── middlewares/           # traceId, authenticate, enforcePermission, validate, errorHandler
    ├── types/express.d.ts     # Express Request এ নিজের field যোগ
    ├── utils/pgErrors.ts      # ছোট helper
    ├── scripts/seedAdmin.ts   # প্রথম admin বানানোর স্ক্রিপ্ট
    └── routeModules/
        ├── auth/              # register / login
        └── registration/      # মূল CRUD
```

প্রতিটি module (`auth`, `registration`) এ একই ছয়টা ফাইলের ধরন:

```
xxx.types.ts       → TypeScript টাইপ/interface
xxx.validators.ts  → ইনপুট যাচাইয়ের নিয়ম
xxx.routes.ts      → URL ও middleware
xxx.controller.ts  → request পড়া, response পাঠানো
xxx.service.ts     → business logic
xxx.repo.ts        → শুধু SQL
```

---

## ৪. Layered Architecture (সবচেয়ে গুরুত্বপূর্ণ ধারণা)

```
HTTP Request
    ↓
Routes       → "কোন URL এ কোন middleware ও কোন controller?"
    ↓
Controller   → "request থেকে ডেটা নাও, service ডাকো, response পাঠাও"
    ↓
Service      → "আসল সিদ্ধান্ত ও নিয়ম (business logic), logging, transaction"
    ↓
Repository   → "শুধু SQL চালাও"
    ↓
PostgreSQL
```

**উপমা:** রেস্টুরেন্ট।
- Routes = মেনু (কোন খাবার কোথায় পাওয়া যায়)
- Controller = ওয়েটার (অর্ডার নেয়, খাবার পরিবেশন করে)
- Service = শেফ (রান্নার নিয়ম জানে, সিদ্ধান্ত নেয়)
- Repo = স্টোররুম কর্মী (শুধু উপকরণ আনে-নেয়)

**কেন এভাবে ভাগ করা?**
1. কোড কোথায় আছে খুঁজে পাওয়া সহজ।
2. একটা layer বদলালে (যেমন database) অন্যগুলো প্রায় অক্ষত থাকে।
3. প্রতিটি layer আলাদাভাবে টেস্ট করা যায়।

**নিয়ম, কী কোথায় থাকবে না:**
- Controller এ SQL লিখবেন না।
- Repo তে `if (category === 'VIP')` ধরনের logic লিখবেন না।
- Service এ `req` / `res` ব্যবহার করবেন না।

নিজের কোডে দেখুন: ফি হিসাবের `toRecord()` আছে **service** এ, SQL আছে **repo** তে, `res.json()` আছে **controller** এ।

---

## ৫. একটা Request এর পুরো যাত্রা

উদাহরণ: admin একটি নতুন registration যোগ করছে, `POST /api/registrations`

```
1. express.json()           → body কে JavaScript object বানায়
2. traceId                  → এই request এর জন্য unique ID বসায়
3. authenticate             → Authorization header থেকে JWT পড়ে req.user বসায়
4. enforcePermission(...)   → Casbin কে জিজ্ঞেস: এই role কি 'create' পারে?
                              ✗ না পারলে এখানেই 401/403 দিয়ে থামে
5. registrationBodyValidators + validate → ইনপুট ঠিক আছে কিনা
6. controller.create        → ডেটা নিয়ে service ডাকে
7. service.create           → ফি হিসাব → transaction খোলে → repo ডাকে → log লেখে
8. repo.insert              → parameterized SQL চালায়
9. controller               → 201 Created response পাঠায়
```

কোনো ধাপে `throw` হলে সেটা সোজা **errorHandler** এ চলে যায় এবং সঠিক status code সহ JSON response ফেরত যায়।

---

## ৬. মূল ধারণাগুলো (বিস্তারিত)

### ৬.১ Middleware

Middleware হলো এমন একটা function যেটা request আর response এর **মাঝখানে** বসে। তিনটি জিনিস পায়: `req`, `res`, `next`।

```ts
(req, res, next) => {
    // কিছু একটা করো
    next();   // পরের middleware এ যাও
}
```

- `next()` ডাকলে পরের ধাপে যায়।
- `res.json()` পাঠালে বা error throw করলে চেইন **থেমে যায়**।
- **ক্রম গুরুত্বপূর্ণ।** `app.ts` এ যে ক্রমে লেখা, সেই ক্রমে চলে। তাই `express.json()` আগে (নাহলে body পড়া যাবে না), আর `errorHandler` সবার শেষে।

**ফাইল:** `src/app.ts`, `src/middlewares/*`

### ৬.২ Error Handling: `AppError` + `errorHandler` + `asyncHandler`

**সমস্যা:** async function এ error হলে Express ডিফল্টভাবে ধরতে পারে না। তাই সব জায়গায় `try/catch` লিখতে হতো।

**সমাধান (তিনটি অংশ):**

1. **`AppError`:** নিজের Error class। এতে `statusCode` থাকে।
   ```ts
   throw new AppError(404, 'Registration not found');
   ```
2. **`express-async-handler`:** controller কে মুড়ে দেয়। async এর ভেতরে error হলে নিজে `next(err)` ডাকে।
   ```ts
   router.get('/', asyncHandler(controller.getAll));
   ```
3. **`errorHandler`:** সবার শেষের middleware। `AppError` হলে তার status code ও message পাঠায়। অন্য কিছু (অপ্রত্যাশিত bug) হলে log করে `500 Internal server error` পাঠায়।

> **মনে রাখুন:** Error handler চেনা যায় **চারটি parameter** দিয়ে: `(err, req, res, next)`। `next` ব্যবহার না করলেও রাখতে হবে।

**ফাইল:** `src/errors/AppError.ts`, `src/middlewares/errorHandler.ts`

### ৬.৩ Validation: `express-validator`

ক্লায়েন্টের পাঠানো ডেটা বিশ্বাস করা যায় না। তাই যাচাই করতে হয়।

```ts
body('category').isIn(['regular', 'VIP'])
body('paymentDate').isDate({ format: 'YYYY-MM-DD', strictMode: true })
```

দুটি ধাপ:
1. **Validator chain** নিয়মগুলো জমা করে।
2. **`validate` middleware** ফলাফল দেখে। ভুল থাকলে `400` error।

Controller এ `matchedData(req)` দিয়ে শুধু **যাচাই করা** field গুলো নেওয়া হয়। বাড়তি অচেনা field স্বয়ংক্রিয়ভাবে বাদ পড়ে।

**ফাইল:** `*.validators.ts`, `src/middlewares/validate.ts`

### ৬.৪ PostgreSQL ও `pg` (কোনো ORM নেই)

MongoDB তে Mongoose ব্যবহার করলে আপনি JavaScript object দিয়ে কাজ করতেন। এখানে সরাসরি SQL লিখতে হয়।

#### (ক) Parameterized Query: SQL Injection থেকে বাঁচার উপায়

❌ **বিপজ্জনক:**
```ts
db.query(`SELECT * FROM users WHERE email = '${email}'`);
// email = "x' OR '1'='1" দিলে সবার ডেটা বেরিয়ে যাবে!
```

✅ **নিরাপদ:**
```ts
db.query('SELECT * FROM users WHERE email = $1', [email]);
```

`$1`, `$2` হলো placeholder। মান আলাদাভাবে পাঠানো হয়, তাই ডেটাবেস সেটাকে **কেবল ডেটা** হিসেবে দেখে, কখনো SQL কমান্ড হিসেবে নয়। **এটাই সবচেয়ে বড় নিয়ম।**

#### (খ) Connection Pool

প্রতিবার ডেটাবেসে নতুন connection খোলা ধীর। `Pool` কিছু connection আগে থেকে খুলে রাখে এবং ভাগ করে ব্যবহার করতে দেয়। পুরো অ্যাপে **একটাই** Pool (`src/config/db.ts`)।

#### (গ) Transaction

একাধিক SQL কে "সব সফল হবে, নয়তো কোনোটাই না" নিয়মে চালানো।

উদাহরণ: ব্যাংকে A থেকে B কে ১০০ টাকা পাঠানো। A থেকে কাটা গেল কিন্তু B তে যোগ হলো না, এমন হলে বিপদ। Transaction এ দ্বিতীয় ধাপে ব্যর্থ হলে প্রথম ধাপও **বাতিল (ROLLBACK)** হয়।

```
BEGIN → কাজ করো → সব ঠিক থাকলে COMMIT
                  → error হলে ROLLBACK
শেষে সবসময় client.release()  (connection pool এ ফেরত)
```

আমাদের প্রজেক্টে এই বক্সপ্লেট `withTransaction()` helper এ আছে। Service শুধু লেখে:

```ts
await withTransaction((client) => registrationRepo.insert(client, record));
```

#### (ঘ) `Queryable` interface

`Pool` এবং `PoolClient` দুটোরই `.query()` আছে। `Queryable` interface দিয়ে repo কে বলা হয়েছে "যেটাই দাও, একটা `query` করতে পারে এমন কিছু হলেই চলবে"। ফলে repo একই কোড দিয়ে transaction এর ভেতরে (client) ও বাইরে (pool) কাজ করে।

> **Transaction কেন service এ?** কারণ কখন শুরু ও শেষ হবে সেটা একটা **business সিদ্ধান্ত**। Repo শুধু SQL চালায়।

#### (ঙ) Column alias

ডেটাবেসে নাম `student_id` (snake_case), TypeScript এ `studentId` (camelCase)। SQL এ `student_id AS "studentId"` লিখে মিলিয়ে নেওয়া হয় (`registration.repo.ts` এর `COLUMNS` দেখুন)।

**ফাইল:** `src/config/db.ts`, `*.repo.ts`, `sql/init.sql`

### ৬.৫ Authentication বনাম Authorization

| | Authentication | Authorization |
|--|----------------|---------------|
| প্রশ্ন | তুমি **কে**? | তুমি কী **করতে পারো**? |
| এই প্রজেক্টে | JWT + login | Casbin |
| ব্যর্থ হলে | `401 Unauthorized` | `403 Forbidden` |

### ৬.৬ JWT (JSON Web Token)

Login সফল হলে সার্ভার একটা **টোকেন** দেয়। ক্লায়েন্ট পরের প্রতিটি request এ সেটা পাঠায়:

```
Authorization: Bearer <token>
```

টোকেনের তিন অংশ: `header.payload.signature`
- **payload** এ থাকে `userId` ও `role`
- **signature** তৈরি হয় `JWT_SECRET` দিয়ে। কেউ payload বদলালে signature মিলবে না, তাই সার্ভার ধরে ফেলে।

> ⚠️ Payload **এনকোড করা**, **এনক্রিপ্ট করা নয়**। যে কেউ পড়তে পারে। তাই পাসওয়ার্ডের মতো গোপন জিনিস কখনো টোকেনে রাখবেন না।

আমাদের `authenticate` middleware:
- Header না থাকলে → guest হিসেবে এগিয়ে যায়
- টোকেন ভুল/মেয়াদোত্তীর্ণ হলে → `401`
- ঠিক থাকলে → `req.user` এ `{ userId, role }` বসায়

**ফাইল:** `auth.service.ts`, `src/middlewares/authenticate.ts`

### ৬.৭ পাসওয়ার্ড Hashing (`bcryptjs`)

পাসওয়ার্ড কখনো সরাসরি ডেটাবেসে রাখা হয় না। **Hash** করে রাখা হয় (একমুখী, hash থেকে মূল পাসওয়ার্ড ফেরত পাওয়া যায় না)।

- Register এ: `bcrypt.hash(password, 10)` → ডেটাবেসে hash যায়
- Login এ: `bcrypt.compare(দেওয়াপাসওয়ার্ড, hash)` → মিলল কিনা

Login ব্যর্থ হলে "ইমেইল ভুল" না "পাসওয়ার্ড ভুল" তা আলাদা করে বলা হয় না। দুটোতেই একই বার্তা। এতে আক্রমণকারী জানতে পারে না কোন ইমেইল সিস্টেমে আছে।

### ৬.৮ Casbin (Authorization)

Casbin একটি লাইব্রেরি, যা নিয়মের ভিত্তিতে ঠিক করে "এই ব্যক্তি কি এই কাজটা করতে পারে?"।

#### তিনটি মূল শব্দ
- **subject (sub):** কে? (`admin`, `user`, `guest`)
- **object (obj):** কিসের উপর? (`registrations`)
- **action (act):** কী করবে? (`read`, `create`, `update`, `delete`)

#### Model (`casbin/model.conf`) = নিয়মের **কাঠামো**

```ini
[request_definition]
r = sub, obj, act            # প্রশ্ন দেখতে কেমন: (কে, কী, কী করবে)

[policy_definition]
p = sub, obj, act            # নিয়ম দেখতে কেমন

[role_definition]
g = _, _                     # role এর সম্পর্ক (কে কার উত্তরাধিকারী)

[policy_effect]
e = some(where (p.eft == allow))   # একটা নিয়ম মিললেই অনুমতি

[matchers]
m = g(r.sub, p.sub) && r.obj == p.obj && r.act == p.act
```

Matcher এর মানে: request এর subject policy এর subject এর সমান **অথবা তার উত্তরাধিকারী**, এবং object ও action মিলতে হবে।

#### Policy = আসল **নিয়মগুলো** (ডেটাবেসে `casbin_rule` টেবিলে থাকে)

```
p, guest, registrations, read
p, admin, registrations, create
p, admin, registrations, update
p, admin, registrations, delete
```

#### Role Hierarchy (`g`)

```
g, user,  guest     → user, guest এর সব পারে
g, admin, user      → admin, user এর সব পারে
```

তাই `admin` কে আলাদা করে `read` দিতে হয়নি। সে `user` → `guest` হয়ে `read` পেয়ে যায়।

#### Route এ ব্যবহার

```ts
router.post('/', enforcePermission('registrations', 'create'), ...)
```

`enforcePermission` কী করে:
1. `req.user?.role` নেয়, না থাকলে `'guest'`
2. `enforcer.enforce(role, 'registrations', 'create')` ডাকে
3. `false` হলে: guest হলে `401`, লগইন করা কিন্তু অনুমতি নেই হলে `403`

| কে | GET | POST/PUT/DELETE |
|----|-----|------------------|
| guest (token নেই) | ✅ | ❌ 401 |
| user | ✅ | ❌ 403 |
| admin | ✅ | ✅ |

**ফাইল:** `casbin/model.conf`, `src/config/casbin.ts`, `src/middlewares/enforcePermission.ts`

### ৬.৯ Logging: Winston ও `traceId`

#### Structured JSON log

সাধারণ `console.log("User created")` এর বদলে:

```json
{"level":"info","message":"Registration created","traceId":"abc-123","id":5,"timestamp":"..."}
```

JSON হলে মেশিন সহজে খুঁজতে ও ফিল্টার করতে পারে (যেমন Grafana/Loki তে)।

#### `traceId`

প্রতি request এর জন্য একটা unique ID। সেই request এর সব log এ এই ID থাকে।

যখন হাজারটা request একসাথে চলছে, তখন `traceId = abc-123` দিয়ে খুঁজলে **শুধু ওই একটা request এর** পুরো যাত্রা দেখা যায়। Response এর `x-trace-id` header ও error JSON এও এটা থাকে, তাই ব্যবহারকারী সমস্যা জানালে ওই ID দিয়ে খুঁজে পাওয়া যায়।

**ফাইল:** `src/config/logger.ts`, `src/middlewares/traceId.ts`

### ৬.১০ Singleton Export Pattern

```ts
class RegistrationService { ... }
export const registrationService = new RegistrationService();
```

Class একবারই `new` করা হয় এবং instance টাই export হয়। অন্য ফাইল `new` না করে import করে ব্যবহার করে। ফলে পুরো অ্যাপে একটাই instance থাকে। এই প্রজেক্টের (এবং মূল কোডবেসের) নিয়ম এটাই।

**Controller এ `arrow function property`:**
```ts
getAll = async (req, res) => { ... }
```
`asyncHandler(controller.getAll)` করলে সাধারণ method এ `this` হারিয়ে যেতে পারে। Arrow property তে সেই সমস্যা হয় না।

### ৬.১১ Environment Variables (`.env`)

পাসওয়ার্ড, secret, DB URL এর মতো জিনিস কোডে লেখা হয় না। `.env` এ রাখা হয় এবং `.gitignore` এ যোগ করা হয় যাতে GitHub এ না যায়। `src/config/env.ts` শুরুতেই সব যাচাই করে, কোনোটা না থাকলে অ্যাপ চালুই হয় না। এটা ভালো, কারণ ভুলটা তখনই ধরা পড়ে।

---

## ৭. এই প্রজেক্টে ব্যবহৃত TypeScript কৌশল

Section 1 এ যা শিখেছেন, তার বাস্তব প্রয়োগ:

| কৌশল | কোথায় দেখবেন |
|------|----------------|
| **Union type** (`'admin' \| 'user'`) | `auth.types.ts` এর `Role` |
| **`Record<K, V>`** | `registration.types.ts` এর `CATEGORY_FEE` |
| **`interface extends`** | `UserWithPassword extends User` |
| **Generics** | `db.query<Registration>(...)`, `withTransaction<T>(...)` |
| **Type guard** (`value is TokenPayload`) | `auth.service.ts` এর `isTokenPayload` |
| **`unknown` + narrowing** | JWT decode ও `catch (err: unknown)` এ |
| **Declaration merging** | `src/types/express.d.ts` (Express `Request` এ `traceId`, `user` যোগ) |
| **`readonly`, `as const`** | `env.ts`, `AppError.ts` |
| **Strict null checks** | `result.rows[0] ?? null` |

---

## ৮. API Reference

Base URL: `http://localhost:3000`

| Method | Path | Auth | বিবরণ |
|--------|------|------|--------|
| GET | `/health` | কেউ না | সার্ভার চালু আছে কিনা |
| POST | `/api/auth/register` | কেউ না | নতুন `user` তৈরি, token ফেরত |
| POST | `/api/auth/login` | কেউ না | login, token ফেরত |
| GET | `/api/registrations` | কেউ না | তালিকা (`?category=VIP` ফিল্টার) |
| GET | `/api/registrations/:id` | কেউ না | একটি row |
| POST | `/api/registrations` | admin | নতুন row |
| PUT | `/api/registrations/:id` | admin | row আপডেট (সব field পাঠাতে হয়) |
| DELETE | `/api/registrations/:id` | admin | row মুছে ফেলা |

**POST/PUT এর body:**
```json
{
  "studentId": "2021001",
  "name": "Rahim",
  "department": "CSE",
  "category": "VIP",
  "paymentDate": "2026-12-01"
}
```

**HTTP Status Code যা ব্যবহার হয়েছে:**

| Code | মানে |
|------|------|
| 200 | সফল |
| 201 | তৈরি হয়েছে |
| 400 | ইনপুট ভুল (validation) |
| 401 | পরিচয় নেই/ভুল (login লাগবে) |
| 403 | পরিচয় আছে কিন্তু অনুমতি নেই |
| 404 | পাওয়া যায়নি |
| 409 | Conflict (যেমন ইমেইল/Student ID আগে থেকেই আছে) |
| 500 | সার্ভারের অপ্রত্যাশিত সমস্যা |

---

## ৯. চালানোর ধাপ

```bash
# ১) ডেটাবেস বানানো (অ্যাপের ইউজার দিয়েই টেবিল বানাবেন)
psql "postgresql://USER:PASS@localhost:5432/event_tracker" -f sql/init.sql

# ২) .env ঠিক করুন (DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD)

# ৩) প্যাকেজ ইনস্টল
npm install

# ৪) টাইপ চেক
npm run typecheck

# ৫) প্রথম admin তৈরি
npm run seed:admin

# ৬) সার্ভার চালু
npm run dev
```

---

## ১০. সাধারণ সমস্যা ও সমাধান

| Error | কারণ | সমাধান |
|-------|------|---------|
| `permission denied for table ...` | টেবিলের মালিক অন্য ইউজার | `ALTER TABLE ... OWNER TO your_user;` বা `GRANT` দিন |
| `permission denied for sequence ...` | `SERIAL` এর sequence এ অনুমতি নেই | `GRANT USAGE, SELECT ON SEQUENCE ... TO your_user;` |
| `ECONNREFUSED` | PostgreSQL চালু নেই / port ভুল | `sudo systemctl status postgresql` |
| `password authentication failed` | `.env` এ ইউজার/পাসওয়ার্ড ভুল | `DATABASE_URL` মিলিয়ে নিন |
| `relation "users" does not exist` | `init.sql` চালানো হয়নি / ভুল database এ | সঠিক DB তে `init.sql` চালান |
| `Missing required environment variable` | `.env` এ কিছু নেই | `.env` পূরণ করুন |
| 401 অথচ token দিয়েছি | `Bearer ` শব্দ বা স্পেস ভুল, বা token মেয়াদোত্তীর্ণ | আবার login করুন |
| 403 | আপনি `user`, `admin` নন | admin দিয়ে login করুন |

**Debugging এর কৌশল:** Terminal এর error এর `stack` অংশে ফাইলের নাম দেখুন (`RegistrationRepo.findAll` মানে সমস্যা repo layer এ)। কোন route কাজ করে আর কোনটা করে না, দেখে সমস্যা কোথায় তা আন্দাজ করা যায়।

---

## ১১. নিজে শেখার অনুশীলন

**সহজ**
1. `withTransaction` এর ভেতরে ইচ্ছে করে `throw new Error('test')` দিন। ডেটা সেভ হয় না কেন, ব্যাখ্যা করুন।
2. `SELECT * FROM casbin_rule;` চালিয়ে দেখুন policy গুলো সত্যিই ডেটাবেসে আছে।
3. একই `studentId` দুইবার POST করে `409` কেন আসে খুঁজে বের করুন।

**মাঝারি**
4. Registration এ `eventName` ফিল্ড যোগ করুন (SQL, type, validator, repo, service সব জায়গায় কী কী বদলাতে হয় দেখুন)।
5. `GET /api/registrations?department=CSE` ফিল্টার যোগ করুন।
6. Pagination যোগ করুন (`?page=1&limit=10`, SQL এ `LIMIT`/`OFFSET`)।

**কঠিন**
7. নতুন `events` module বানান, একই ছয় ফাইলের প্যাটার্নে, নিজে সম্পূর্ণ লিখে।
8. Casbin এ নতুন একটা role `manager` যোগ করুন, যে `create` ও `update` পারে কিন্তু `delete` পারে না।
9. `user` role কে শুধু নিজের registration দেখার অনুমতি দিন। এটাই **ABAC** (Attribute-Based Access Control) এর ধারণা, শুধু role নয়, ডেটার বৈশিষ্ট্যের উপরও নির্ভর করে।

---

## ১২. শব্দকোষ (Glossary)

| শব্দ | সহজ অর্থ |
|------|----------|
| **API** | প্রোগ্রামের সাথে প্রোগ্রামের কথা বলার ইন্টারফেস |
| **Endpoint** | একটি নির্দিষ্ট URL + method (`GET /api/registrations`) |
| **Middleware** | request ও response এর মাঝের ধাপ |
| **Controller** | request/response সামলায় |
| **Service** | business logic |
| **Repository** | ডেটাবেসের সাথে কথা বলার layer |
| **ORM** | ডেটাবেসকে অবজেক্ট হিসেবে ব্যবহারের টুল (Mongoose, Prisma); এখানে নেই |
| **Pool** | আগে থেকে খোলা DB connection এর ভাণ্ডার |
| **Transaction** | সব সফল নয়তো কোনোটাই নয় |
| **Parameterized query** | `$1` দিয়ে নিরাপদ SQL |
| **SQL Injection** | ইনপুটের মাধ্যমে SQL কমান্ড ঢুকিয়ে দেওয়ার আক্রমণ |
| **Hash** | একমুখী রূপান্তর (পাসওয়ার্ডের জন্য) |
| **JWT** | স্বাক্ষরিত পরিচয়-টোকেন |
| **RBAC** | Role-Based Access Control: role দিয়ে অনুমতি |
| **ABAC** | Attribute-Based Access Control: বৈশিষ্ট্য দিয়ে অনুমতি |
| **Singleton** | একটাই instance |
| **traceId** | একটি request এর অনন্য পরিচয় |
| **Declaration merging** | বিদ্যমান টাইপে নতুন field যোগ করা |
| **Type guard** | `unknown` কে নির্দিষ্ট টাইপে সংকুচিত করার function |

---

## ১৩. পরবর্তী ধাপ

এই README বোঝার পর ফাঁকা ফোল্ডারে **নিজে এই প্রজেক্ট আবার লিখুন**, কপি না করে। যেখানে আটকাবেন, সেটাই আপনার আসল শেখার জায়গা। তারপর নতুন একটা domain (যেমন `events`, `notices`) দিয়ে একই প্যাটার্নে আরেকটা module বানান। মূল প্রজেক্টের `invoice` module পড়ার সময় এই ছয়-ফাইলের ধরন চিনতে পারলে বুঝবেন Section 2 শেষ। 🚀