
👇

---

## Automation QA

### 📌 Tech Stack

* Playwright
* TypeScript
* Page Object Model (POM)
* GitHub Actions (CI ready)
* docker also ready

---

### ✅ Implemented Test Scenarios (Desktop(51) & Mobile(45))

The following scenarios are implemented for  **Desktop** 

1. **Demo Account Login**
2. **Display of 6 Core Sports on Left Panel**
3. **Display of InPlay Events Page**
4. **Market Page Loading Speed Measurement**
5. **Home Page loading Speed and changes of Tabs**
6. **Sports wise page display and speed**
7. **Allows to Edit and save profile changes in My account page**
8. T*51..


---
The following scenarios are implemented for **Mobile** across V1, V2, and V3:
1. **Demo Account Login**
2. **Display of 6 Core Sports on Left Panel**
3. **Display of InPlay Events Page**
4. **Market Page Loading Speed Measurement**
5. **Betslip description verfying**
6. **Allows to Edit and save profile changes in My account page**
7. T*45..


### 🧠 Framework Design Decisions

* Used **Page Object Model (POM)** for better maintainability
* Implemented **dynamic waits** instead of static sleeps
* Structured tests by platform:

  * `tests/desktop`
  * `tests/mobile`
* Added performance measurement for market page loading
* CI configuration prevents accidental `test.only` usage
* Desktop and mobile version detection recognize V3. Where a scenario does not
  have a V3 page object yet, it temporarily reuses that scenario's V2 page
  object so the suite can run and expose V3-specific failures for follow-up.

---

### 📂 Project Structure

```
tests/
  ├── desktop/
  └── mobile/

pages/
  ├── desktop/
  └── mobile/
```

---

### ▶️ Install Dependencies

```
npm install
npx playwright install
```

---

### ▶️ Run All Tests

```
npx playwright test
```

---

### ▶️ Run Specific Test File 

Run a specific mobile test..:

```
npx playwright test tests/mobile/mobile-inplay-events.spec.ts
```

Run a specific desktop test:

```
npx playwright test tests/desktop/demo-account-login.spec.ts
```

---

### ▶️ Run Tests by Folder

Run all mobile tests:

```
npx playwright test tests/mobile
```

Run all desktop tests:

```
npx playwright test tests/desktop
```

---

### 📊 View HTML Report

After test execution:

```
npx playwright show-report
```

---


 Testing automation framework ( archtecturial design ) like:


Open application
      ↓
Detect UI version
      ↓
version = v1 OR v2 OR v3
      ↓
Login using that version's Login POM
      ↓
Authenticated mobilePage
      ↓
Same spec receives version
      ↓
Select version-specific scenario POM
      ↓
Run same test scenario


                  APPLICATION
                       │
                       ▼
              Version Detector
                       │
             ┌─────────┬─────────┐
             ▼         ▼         ▼
            v1        v2        v3
             │         │         │
             ▼         ▼         ▼
       LoginV1Page  LoginV2Page  LoginV3Page
             │         │         │
             └─────────┴─────────┘
                       ▼
                authenticated page
                       │
                       ▼
                mobileVersion
                       │
                       ▼
       Matching scenario POM, when implemented
                       │
                       ▼
                   SAME SPEC

The login POM supports V1, V2, and V3. Each scenario POM must also implement
the detected version before that scenario can run against it.
				   
				   
				   
				   
				   
				   
				   
				   
				   storageState exists?
       │
       ▼
open /home
       │
       ▼
detect V1/V2/V3
       │
       ▼
is authenticated?
   │           │
  YES          NO
   │           │
   │           ▼
   │      version-specific
   │          login
   │           │
   └─────┬─────┘
         ▼
  authenticated page
         +
     detected version
         │
         ▼
       SPEC


                                PLAYWRIGHT TEST SUITE
                                  │
                ┌─────────────────┴─────────────────┐
                │                                   │
             MOBILE                              DESKTOP
                │                                   │
        ┌───────┴────────┐                  ┌───────┴────────┐
        │                │                  │                │
   Mobile Fixture   Mobile Pages       Desktop Fixture  Desktop Pages
        │                │                  │                │
   Version Detect     Factory           Version Detect     Factory
        │                │                  │                │
   V1 / V2 / V3      V1 / V2 / V3       V1 / V2 / V3      V1 / V2 / V3

### Desktop UI versioning

Desktop page objects use the detected `DesktopUIVersion` in the same way as
mobile page objects. Each desktop page-object module exports a shared base,
V1 and V2 subclasses, and a factory function. The desktop session detects the
version once, uses the matching login page, and exposes both `desktopPage` and
`desktopVersion` to the specs.

The existing desktop locators and flows are the V1 baseline. V2 page classes
currently inherit that shared behavior; add V2-specific locator or flow
overrides to the V2 subclass when a difference is confirmed.