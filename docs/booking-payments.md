# Booking & Payment Architecture

The booking and payment system is designed to keep data consistent, prevent duplicate operations, and handle concurrent requests and payment failures safely.

## Core Principles

1. **Database as the source of truth.** The Stripe `success_url` is not proof of payment. A booking is confirmed only after the Stripe webhook verifies the payment.
2. **Atomic state transitions.** State changes use conditional updates (compare-and-set), so a transition happens only when the current state matches the expected one.
3. **External calls outside transactions.** Stripe API calls and refunds happen outside MongoDB transactions. Their intent is persisted inside a transaction first.
4. **Idempotency at every boundary.** Booking creation, Checkout Session creation, webhook processing and refunds all tolerate duplicates.

## Booking & Payment Flow

1. A booking is created with a `pending` status, and the requested seats are reserved in the same MongoDB transaction.
2. A Stripe Checkout Session is created with an idempotency key tied to the booking and checkout attempt.
3. After the customer pays, Stripe sends a webhook event to the backend.
4. The webhook handler validates payment status, amount and currency, then moves the booking from `pending` to `confirmed`.
5. The webhook event record and the booking change are committed atomically.

## Cancellation & Refund Flow

1. The system tries to expire the Stripe Checkout Session before cancelling a pending booking.
2. A transaction updates the booking status, releases the reserved seats, and stores a `RefundRequest` when a refund is needed.
3. After the transaction commits, the refund is submitted to Stripe.
4. Failed or retryable refunds stay recorded and can be retried by a background maintenance job.

Transactions stay short because no external API call runs inside them.

## Handling Race Conditions

### 1. Concurrent requests for the last seat

**Problem:** Two users try to reserve the last seat at the same moment, and both initially see enough capacity.

**Solution:** Each `(tour, startDate)` pair has a shared availability document. Reservation uses one conditional atomic update:

```js
findOneAndUpdate(
  { bookedGuests: { $lte: maxGroupSize - guests } },
  { $inc: { bookedGuests: guests } }
);
```

The check and the increment are a single operation, so concurrent requests contend for the same document and total reserved capacity cannot exceed the limit. If a transaction hits a write conflict, MongoDB may retry it, and the retry re-evaluates capacity and rejects the reservation if seats ran out.

### 2. Duplicate booking requests

**Problem:** A user submits the same booking several times, possibly concurrently.

**Solution:**

- A matching pending booking is reused when possible.
- A partial unique index on `{ user, tour, startDate }` allows only one pending booking per user, tour and date.
- If concurrent requests conflict, the losing transaction rolls back (including its seat reservation) and the existing booking is returned.
- If the guest count differs, the API returns `409 Conflict` instead of silently reusing the booking.

### 3. Duplicate webhook events

**Problem:** Stripe may deliver the same event more than once, even concurrently.

**Solution:** The event ID is stored in a `ProcessedWebhookEvent` collection in the same transaction as the related changes, with a unique index on the event ID. Transaction retries and duplicate detection ensure an event's changes apply only once.

### 4. Payment during cancellation

**Problem:** A customer completes payment while a cancellation is being processed.

**Solution:** For pending bookings, the system tries to expire the Checkout Session before cancelling. If the session is already complete, cancellation is rejected with `409 Conflict` so the payment can be reconciled instead of releasing the seats. If cancellation succeeds but a payment is confirmed afterwards, the webhook handler sees the cancelled booking and queues a refund instead of confirming it.

### 5. Delayed or out-of-order webhooks

**Problem:** An event from an older Checkout Session arrives after a newer session exists or the booking state has changed.

**Solution:**

- Booking transitions use conditional state checks.
- Session expiration events are matched against the relevant session ID before cancelling.
- Payment confirmation is allowed only when booking and payment state match the expected conditions.
- Payments for cancelled bookings go through the refund workflow.

Stale events therefore cannot change the current booking state.
