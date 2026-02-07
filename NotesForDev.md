# Flow Types

1. 'next' - Continue with the next task in the queue.
2. 'waitForUserInteraction' - Wait for user interaction before continuing.
3. 'abort' - Stop the task queue.
4. 'retry' - Retry the current task. When on each retry, the `countExecutionAttempted` is incremented and checked against `maxExecutionAttempts` to prevent infinite retries. When the limit is reached, the `validateTask` function throws an error which is caught in the `execute` function and returns `{ success: false, flow: "waitForUserInteraction", message: "Error => ...", error: error }`. This is handled by the `processResult` function and task execution is paused.
5. 'skip' - Skip the current task and continue to the next one.

---

# TaskExecutor Result Processing - Testing & Analysis

## Test Cases & Results

### Case 1: `return { success: true }`

**Expected:** `{ success: true, flow: "next", ... }`

**Actual Result:**

- ✅ `result.success === true`
- ✅ `result.flow === "next"`
- ✅ Message contains "Successfully executed"

**Analysis:** Service explicitly returns success. TaskExecutor uses `result.success !== false` check, so explicit `true` passes and defaults to flow "next".

---

### Case 2: No return statement (undefined)

**Expected:** `{ success: false, flow: "waitForUserInteraction", message: "Service '...' returned nothing (undefined)." }`

**Actual Result:**

- ✅ `result.success === false`
- ✅ `result.flow === "waitForUserInteraction"`
- ✅ `result.data === undefined`

**Analysis:** When service returns nothing (undefined), TaskExecutor now explicitly catches this and pauses execution (`waitForUserInteraction`) to alert the developer that the service is failing to return a result.

---

### Case 3: `return { success: true, flow: "skip" }`

**Expected:** `{ success: true, flow: "skip", ... }`

**Actual Result:**

- ✅ `result.success === true`
- ✅ `result.flow === "skip"`

**Analysis:** Service returns both `success` and custom `flow`. TaskExecutor respects the custom flow value via spread operator (`...result`).

---

### Case 4: `return { success: false }` (without flow)

**Expected:** `{ success: false, ... }`

**Actual Result:**

- ✅ `result.success === false`
- ⚠️ No default flow applied (service didn't specify one)

**Analysis:** Service returns `{ success: false }` without a flow. Since the condition `result.flow` is undefined, TaskExecutor's default handler doesn't execute. The response is returned as-is from lines 158-164.

**Key Insight:** Services should always specify a flow when returning `success: false` to ensure proper task queue behavior.

<!-- //BUG:  In this case it is best to "waitForUserInteraction", and give a self-explainatory error. -->

---

### Case 5: `return { success: false, flow: "retry" }`

**Expected:** `{ success: false, flow: "retry", ... }`

**Actual Result:**

- ✅ `result.success === false`
- ✅ `result.flow === "retry"`

**With Retry Limit:**

- Attempt 1 & 2: Returns `flow: "retry"` ✅
- Attempt 3 (exceeds limit): Returns `flow: "waitForUserInteraction"` ✅
- ✅ Message contains "Execution limit reached"

**Analysis:** Retry mechanism works correctly:

1. Each execution increments `countExecutionAttempted`
2. `validateTask()` checks if `countExecutionAttempted >= maxExecutionAttempts`
3. When limit exceeded, throws error → caught by execute() → returns waitForUserInteraction

**Code Flow:**

```
execute() → validateTask() → Throws if limit reached
         ↓ (caught)
         return { success: false, flow: "waitForUserInteraction", message: "Execution limit reached..." }
```

---

### Case 6: `return { success: false, flow: "next" }`

**Expected:** `{ success: false, flow: "next", ... }`

**Actual Result:**

- ✅ `result.success === false`
- ✅ `result.flow === "next"`

**Analysis:** Service failed but wants execution to continue. This is useful for non-critical operations where failures shouldn't block the queue (e.g., logging analytics, optional notifications).

---

## Key Logic: The `result.success !== false` Expression

Located at line 149 in TaskExecutor.js:

```javascript
if (result && typeof result === "object" && result.flow) {
  return {
    success: result.success !== false, // Only false is treated as failure
    ...result,
  };
}
```

**Why `!== false` instead of truthiness check?**

| Value        | `result.success` | `!== false` | `=== true` | `if (success)` |
| ------------ | ---------------- | ----------- | ---------- | -------------- |
| `true`       | ✅ success       | ✅ `true`   | ✅ `true`  | ✅ `true`      |
| `false`      | ❌ fail          | ❌ `false`  | ❌ `false` | ❌ `false`     |
| `undefined`  | ❓ missing       | ✅ `true`   | ❌ `false` | ❌ `false`     |
| `null`       | ❓ missing       | ✅ `true`   | ❌ `false` | ❌ `false`     |
| `1` / `"ok"` | ✅? unexpected   | ✅ `true`   | ❌ `false` | ✅ `true`      |

**Conclusion:** `!== false` is intentionally lenient—it treats "undefined/missing" as success, which aligns with the philosophy: "Only explicit failures stop execution."

---

## Error Handling Cases

### Service Throws Exception

```javascript
mockService.performLogin.mockRejectedValue(new Error("Network error"));
```

**Result:**

- ✅ `success: false`
- ✅ `flow: "abort"`
- ✅ Message contains error details

**Code:** Caught by catch block at lines 172-188.

### Function Doesn't Exist on Service

```javascript
// Calling nonExistentFunction on service
```

**Result:**

- ✅ `success: false`
- ✅ `flow: "abort"`
- ✅ Message: "Function / Method 'X' not found on service 'Y'"

**Code:** Validated at lines 139-147.

---

## Task Validation

### Invalid Task Objects

```javascript
// Missing serviceName
executor.validateTask({ functionName: "performLogin" });
// ❌ Throws: "serviceName (string)"

// Missing functionName
executor.validateTask({ serviceName: "instagramService" });
// ❌ Throws: "functionName (string)"
```

**Code:** Validation at lines 54-73.

---

## Summary Table

| Case | Service Returns                     | Flow                       | Result             | Notes                           |
| ---- | ----------------------------------- | -------------------------- | ------------------ | ------------------------------- |
| 1    | `{ success: true }`                 | `"next"` (default)         | ✅ Success         | Explicit success                |
| 2    | `undefined`                         | `"waitForUserInteraction"` | ❌ Fail / Pause    | Service returned nothing        |
| 3    | `{ success: true, flow: "skip" }`   | `"skip"` (custom)          | ✅ Success         | Custom flow respected           |
| 4    | `{ success: false }`                | ❓ undefined               | ❌ Fail            | **Service should specify flow** |
| 5    | `{ success: false, flow: "retry" }` | `"retry"`                  | ❌ Fail → Retry    | Respects maxExecutionAttempts   |
| 6    | `{ success: false, flow: "next" }`  | `"next"`                   | ❌ Fail → Continue | Non-critical failures           |

---

## Recommendations

1. **Always return an object** - Even if empty `{}` is better than `undefined`
2. **Specify flow when failing** - Always include `flow` when `success: false`
3. **Use retry only for transient errors** - Network issues, rate limits, not logic errors
4. **Extend tests** - Add test cases for each new service method
5. **Mock external dependencies** - Like we did with ServiceFactory
