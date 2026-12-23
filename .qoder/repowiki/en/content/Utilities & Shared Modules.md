# Utilities & Shared Modules

<cite>
**Referenced Files in This Document**
- [ApiError.ts](file://backend/src/utils/ApiError.ts)
- [ApiResponse.ts](file://backend/src/utils/ApiResponse.ts)
- [asyncHandler.ts](file://backend/src/utils/asyncHandler.ts)
- [encryption.ts](file://backend/src/utils/encryption.ts)
- [errorHandler.ts](file://backend/src/middleware/errorHandler.ts)
- [auth.controller.ts](file://backend/src/controllers/auth.controller.ts)
- [token.service.ts](file://backend/src/services/token.service.ts)
- [encryption.test.ts](file://backend/tests/unit/encryption.test.ts)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)

## Introduction
This document explains CloudX’s backend utility modules and shared components that standardize error handling, API responses, promise-based Express handler wrapping, and secure token encryption. It covers design patterns, method signatures, usage examples, best practices for error handling and response formatting, encryption key management, security considerations, and guidelines for extending these utilities safely.

## Project Structure
The utilities live under the backend utils directory and are consumed by controllers, services, and middleware:
- ApiError: Structured operational errors with HTTP status codes and machine-readable codes.
- ApiResponse: Consistent success envelope for JSON API responses.
- asyncHandler: Promise-aware wrapper for Express handlers to route rejections to the global error middleware.
- encryption: AES-256-GCM symmetric encryption for sensitive tokens plus a SHA-256 helper.

```mermaid
graph TB
subgraph "Backend Utils"
A["ApiError.ts"]
B["ApiResponse.ts"]
C["asyncHandler.ts"]
D["encryption.ts"]
end
subgraph "Middleware"
E["errorHandler.ts"]
end
subgraph "Controllers"
F["auth.controller.ts"]
end
subgraph "Services"
G["token.service.ts"]
end
F --> B
F --> A
G --> A
D --> A
E --> A
F --> C
```

**Diagram sources**
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)
- [asyncHandler.ts:1-13](file://backend/src/utils/asyncHandler.ts#L1-L13)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)

**Section sources**
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)
- [asyncHandler.ts:1-13](file://backend/src/utils/asyncHandler.ts#L1-L13)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)

## Core Components
- ApiError: Centralized error class with typed fields (statusCode, code, details, isOperational) and static helpers for common HTTP statuses.
- ApiResponse: Success envelope with success flag, message, data, optional meta, and requestId propagation.
- asyncHandler: Wraps async Express handlers so rejected promises are forwarded to the error middleware via next(err).
- encryption: AES-256-GCM encrypt/decrypt for provider tokens; validates a 64-character hex key; includes SHA-256 hashing helper.

Usage highlights:
- Controllers use sendSuccess to format successful responses and throw ApiError for failures.
- Services throw ApiError for configuration or validation issues.
- Encryption utilities validate keys and produce tamper-evident ciphertexts.

**Section sources**
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)
- [asyncHandler.ts:1-13](file://backend/src/utils/asyncHandler.ts#L1-L13)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)

## Architecture Overview
The utilities integrate into the request lifecycle as follows:
- Request enters an Express handler wrapped with asyncHandler.
- Handlers call services and utilities. On success, they respond using sendSuccess from ApiResponse.
- On failure, handlers or services throw ApiError instances.
- The global error middleware catches ApiError and other known errors, logs them, and returns a consistent error envelope.
- Sensitive tokens are encrypted using AES-256-GCM before storage and decrypted on read.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Controller as "AuthController"
participant Service as "AuthService / TokenService"
participant Utils as "Utils (ApiError, ApiResponse, asyncHandler)"
participant ErrorMW as "errorHandler"
Client->>Controller : HTTP Request
Controller->>Controller : asyncHandler(fn)
Controller->>Service : Business logic
alt Success
Service-->>Controller : Result
Controller->>Utils : sendSuccess(res, payload)
Utils-->>Client : {success : true, message,data,meta,requestId}
else Failure
Service-->>Controller : throws ApiError
Controller->>ErrorMW : next(ApiError)
ErrorMW-->>Client : {success : false,error{code,message,details},requestId}
end
```

**Diagram sources**
- [asyncHandler.ts:1-13](file://backend/src/utils/asyncHandler.ts#L1-L13)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)

## Detailed Component Analysis

### ApiError: Structured Operational Errors
Design:
- Extends native Error, adds statusCode, code, details, isOperational.
- Static factory methods map common HTTP statuses to readable codes.
- Stack traces captured at construction time.

Key behaviors:
- Constructors accept optional options for code, details, and isOperational.
- Static helpers include badRequest, unauthorized, forbidden, notFound, conflict, tooManyRequests, notImplemented, serviceUnavailable.

Integration:
- Global error middleware checks instanceof ApiError to extract statusCode, code, message, and details.
- Services and controllers throw ApiError for business-level failures.

Best practices:
- Prefer throwing ApiError over raw Error for application-level failures.
- Use specific static helpers to ensure consistent codes and status codes.
- Keep details minimal and safe for logging; avoid leaking secrets.

```mermaid
classDiagram
class ApiError {
+number statusCode
+string code
+unknown details
+boolean isOperational
+constructor(statusCode, message, options)
+static badRequest(message, details, code)
+static unauthorized(message, code)
+static forbidden(message, code)
+static notFound(message, code)
+static conflict(message, code)
+static tooManyRequests(message, code)
+static notImplemented(message, code)
+static serviceUnavailable(message, details)
}
```

**Diagram sources**
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)

**Section sources**
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)

### ApiResponse: Consistent Success Envelope
Design:
- ApiResponse class defines a success envelope with success=true, message, data, optional meta, and optional requestId.
- sendSuccess helper constructs the envelope and attaches requestId from res.locals when present.

Method signatures:
- new ApiResponse({ message?, data?, meta?, requestId? })
- sendSuccess(res, { statusCode?, message?, data?, meta? })

Usage:
- Controllers call sendSuccess after successful operations to return uniform payloads.
- requestId is automatically included if available from middleware.

Best practices:
- Always wrap successful responses with sendSuccess to maintain consistency.
- Include meta for pagination or counters when applicable.
- Avoid including sensitive data in data or meta.

```mermaid
flowchart TD
Start(["sendSuccess called"]) --> Build["Build ApiResponse envelope<br/>message, data, meta, requestId"]
Build --> AttachRequestId{"res.locals.requestId exists?"}
AttachRequestId --> |Yes| Include["Include requestId in payload"]
AttachRequestId --> |No| Skip["Skip requestId"]
Include --> Respond["res.status(code).json(payload)"]
Skip --> Respond
Respond --> End(["Response sent"])
```

**Diagram sources**
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)

**Section sources**
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)

### asyncHandler: Promise-Aware Express Wrapper
Design:
- Returns an Express RequestHandler that wraps the provided function.
- Ensures any rejected promise is caught and passed to next(err), enabling centralized error handling.

Method signature:
- asyncHandler(fn): RequestHandler

Usage:
- Wrap async route handlers to avoid unhandled promise rejections.
- Combine with the global error middleware to normalize error responses.

Best practices:
- Always wrap async handlers with asyncHandler.
- Ensure all asynchronous errors propagate via thrown ApiError or returned rejected promises.

```mermaid
flowchart TD
Entry(["Express receives request"]) --> Wrap["asyncHandler(fn)"]
Wrap --> Execute["Execute fn(req,res,next)"]
Execute --> Outcome{"Promise resolved?"}
Outcome --> |Yes| Continue["Proceed normally"]
Outcome --> |No| Catch["Catch rejection"]
Catch --> NextErr["next(err)"]
NextErr --> ErrorMW["Global error middleware"]
Continue --> Exit(["Response handled"])
ErrorMW --> Exit
```

**Diagram sources**
- [asyncHandler.ts:1-13](file://backend/src/utils/asyncHandler.ts#L1-L13)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)

**Section sources**
- [asyncHandler.ts:1-13](file://backend/src/utils/asyncHandler.ts#L1-L13)

### encryption: AES-256-GCM Token Encryption
Design:
- Uses AES-256-GCM with a random 12-byte IV and authentication tag for integrity.
- Key must be a 64-character hexadecimal string (32 bytes). parseEncryptionKey validates this and throws ApiError.serviceUnavailable if invalid.
- encryptSecret returns a colon-separated string: iv:authTag:ciphertext.
- decryptSecret parses and verifies the auth tag; throws ApiError.badRequest for malformed payloads.
- sha256Hex provides deterministic SHA-256 hashing.

Security considerations:
- Never hardcode keys; load from environment variables.
- Validate key length and format before use.
- Treat auth tags as integrity guarantees; do not strip or modify them.
- Log only non-sensitive identifiers; never log plaintext secrets or full ciphertexts.

Usage:
- Encrypt OAuth refresh/access tokens before persisting to storage.
- Decrypt tokens when needed for provider calls.

```mermaid
flowchart TD
Start(["encryptSecret(plaintext, hexKey)"]) --> ValidateKey["parseEncryptionKey(hexKey)<br/>validate 64-char hex"]
ValidateKey --> GenIV["Generate random IV (12 bytes)"]
GenIV --> Cipher["AES-256-GCM encrypt"]
Cipher --> AuthTag["Get auth tag"]
AuthTag --> Format["Format iv:tag:cipher"]
Format --> End(["Ciphertext"])
StartD(["decryptSecret(payload, hexKey)"]) --> ValidateKeyD["parseEncryptionKey(hexKey)"]
ValidateKeyD --> ParsePayload["Split payload by ':'"]
ParsePayload --> CheckParts{"parts.length === 3?"}
CheckParts --> |No| ThrowBad["throw ApiError.badRequest('INVALID_CIPHERTEXT')"]
CheckParts --> |Yes| Decipher["AES-256-GCM decrypt with IV and auth tag"]
Decipher --> VerifyTag{"Auth tag valid?"}
VerifyTag --> |No| ThrowTamper["Throw decryption error"]
VerifyTag --> |Yes| ReturnPlain["Return plaintext"]
```

**Diagram sources**
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)

**Section sources**
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [encryption.test.ts:1-28](file://backend/tests/unit/encryption.test.ts#L1-L28)

## Dependency Analysis
- ApiError is used by:
  - errorHandler middleware to detect and serialize operational errors.
  - token.service for JWT-related validation and configuration checks.
  - encryption module for key validation and malformed payload errors.
- ApiResponse is used by:
  - auth.controller to format successful responses consistently.
- asyncHandler is used by:
  - Route handlers to forward promise rejections to the error middleware.
- encryption depends on:
  - node:crypto for AES-256-GCM and SHA-256.
  - ApiError for structured error reporting.

```mermaid
graph LR
ApiError["ApiError.ts"] --> ErrorHandler["errorHandler.ts"]
ApiError --> TokenService["token.service.ts"]
ApiError --> Encryption["encryption.ts"]
ApiResponse["ApiResponse.ts"] --> AuthController["auth.controller.ts"]
AsyncHandler["asyncHandler.ts"] --> AuthController
Encryption --> ApiError
```

**Diagram sources**
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)
- [asyncHandler.ts:1-13](file://backend/src/utils/asyncHandler.ts#L1-L13)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)

**Section sources**
- [ApiError.ts:1-62](file://backend/src/utils/ApiError.ts#L1-L62)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)
- [asyncHandler.ts:1-13](file://backend/src/utils/asyncHandler.ts#L1-L13)
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [auth.controller.ts:1-121](file://backend/src/controllers/auth.controller.ts#L1-L121)
- [token.service.ts:1-92](file://backend/src/services/token.service.ts#L1-L92)

## Performance Considerations
- Encryption overhead:
  - AES-256-GCM is efficient but involves CPU work per token. Cache decrypted values in short-lived memory where appropriate, avoiding persistence of plaintext.
  - Generate unique IVs per encryption operation; reuse is insecure and can degrade performance if misused.
- Response formatting:
  - sendSuccess avoids manual JSON construction, reducing boilerplate and potential inconsistencies.
- Error handling:
  - Using ApiError centralizes status mapping and reduces branching in controllers.
  - Global error middleware minimizes per-handler error logic.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Invalid encryption key:
  - Symptom: service unavailable error during encryption/decryption.
  - Cause: TOKEN_ENCRYPTION_KEY missing or not a 64-character hex string.
  - Resolution: Ensure the environment variable contains exactly 64 hex characters.
- Malformed ciphertext:
  - Symptom: bad request error with INVALID_CIPHERTEXT.
  - Cause: Stored payload does not contain three colon-separated parts.
  - Resolution: Verify storage integrity and migration scripts preserve the format.
- Unhandled promise rejections:
  - Symptom: 500 errors or process crashes.
  - Cause: Async handlers not wrapped with asyncHandler.
  - Resolution: Wrap all async route handlers with asyncHandler.
- Inconsistent responses:
  - Symptom: Mixed response shapes across endpoints.
  - Cause: Direct res.json() instead of sendSuccess.
  - Resolution: Use sendSuccess for all successful responses.

**Section sources**
- [encryption.ts:1-53](file://backend/src/utils/encryption.ts#L1-L53)
- [errorHandler.ts:1-63](file://backend/src/middleware/errorHandler.ts#L1-L63)
- [asyncHandler.ts:1-13](file://backend/src/utils/asyncHandler.ts#L1-L13)
- [ApiResponse.ts:1-45](file://backend/src/utils/ApiResponse.ts#L1-L45)

## Conclusion
CloudX’s utility modules provide a robust foundation for consistent error handling, standardized API responses, reliable async handler wrapping, and secure token encryption. By following the outlined best practices—using ApiError for operational errors, sendSuccess for success envelopes, asyncHandler for promise safety, and strict key validation for encryption—you ensure predictable behavior, improved security, and easier maintenance. Extend these utilities thoughtfully, preserving backward compatibility and security constraints.