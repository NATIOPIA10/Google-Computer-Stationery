# Security Specification — Google Computer & Stationery Importer

## 1. Data Invariants
1. **Product Integrity**: Only verified admins (`natnaeltsedeke63@gmail.com` or `admins/{uid}`) may create, delete, or edit product metadata/pricing. Verified customers may only atomically decrement `stockCount` (>= 0) and increment `totalSold` by the exact deducted quantity during order placement.
2. **Customer PII Isolation**: Customer documents (`customers/{userId}`) contain email, phone, and company PII and are strictly readable only by the owning user (`request.auth.uid == userId`) or an admin. List queries require `isAdmin()` or `resource.data.uid == request.auth.uid`.
3. **Order Ownership & State Machine**: Orders (`orders/{orderId}`) must bind `customerId == request.auth.uid` on creation with initial `status == 'Confirmed'` and server timestamps (`createdAt == request.time`, `updatedAt == request.time`). Customers can only transition a `'Confirmed'` order to `'Cancelled'`. Terminal states (`Delivered`, `Cancelled`) are locked for non-admins.
4. **Order Item Atomicity**: Line items (`orders/{orderId}/items/{itemId}`) require an existing product in `/products/{productId}` and atomic parent order existence via `getAfter(...)`.
5. **Immutable Audit Trail**: `inventoryLogs/{logId}` are append-only (`update`/`delete` denied) and require `actorUid == request.auth.uid`.

## 2. Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on Customer Create**: Adding `{ isAdmin: true }` to `customers/{uid}` -> Denied by `hasOnly(...)`.
2. **UID Spoofing on Order Create**: Setting `customerId: "other_user_uid"` -> Denied by `incoming().customerId == request.auth.uid`.
3. **Negative Stock Manipulation**: Updating `products/{id}` with `stockCount: -5` -> Denied by `stockCount >= 0`.
4. **Price Tampering by Customer**: Updating `products/{id}` `price: 0.01` alongside stock decrement -> Denied by `affectedKeys().hasOnly(['stockCount', 'totalSold', 'updatedAt'])`.
5. **Client Timestamp Forgery**: Creating an order with backdated `createdAt` -> Denied by `incoming().createdAt == request.time`.
6. **Order Status Skipping**: Creating an order directly with `status: "Delivered"` -> Denied by `incoming().status == 'Confirmed'`.
7. **Post-Delivery Cancellation**: Customer attempting to cancel a `'Delivered'` order -> Denied by `existing().status == 'Confirmed'`.
8. **Blanket Customer Scrape**: Non-admin listing `/customers` without `uid == request.auth.uid` filter -> Denied by `allow list`.
9. **PII Cross-User Read**: Authenticated User A reading `customers/{userB}` -> Denied by `isOwner(userId) || isAdmin()`.
10. **ID Poisoning**: Creating `orders/{1500_char_id}` -> Denied by `isValidId(orderId)`.
11. **Orphan Order Item**: Creating `orders/nonexistent/items/item1` without parent order -> Denied by `getAfter(...)`.
12. **Unverified Email Spoof**: Request with `email == 'natnaeltsedeke63@gmail.com'` and `email_verified == false` -> Denied by `isVerified()`.
