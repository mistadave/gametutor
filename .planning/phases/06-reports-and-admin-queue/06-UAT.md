---
status: complete
phase: 06-reports-and-admin-queue
source: [06-VERIFICATION.md]
started: 2026-12-30T10:10:19Z
updated: 2026-12-30T11:09:08.038Z
---

## Current Test

[testing complete]

## Tests

### 1. Live Discord notice for a report and a proposal
expected: With the webhook configured (06-USER-SETUP.md), a new report and a new proposal each lead to one message in the chosen channel, with a link to the admin queue and no text a member wrote.
result: skipped
reason: "Deferred follow-up: lass das featuere so stehen, wenn es nicht configuriert wird"

### 2. Hand checks of the README: keyboard, 320px, real 200% zoom, screen reader
expected: Report form, admin queue, Hidden games and the page of a hidden game are usable; the focus stays visible, nothing scrolls sideways, decisions are announced.
result: pass

### 3. Wording of the guidelines and the privacy notice
expected: You agree with the new texts and decide whether the guidelines become version 3 (WR-05).
result: pass

## Summary

total: 3
passed: 2
issues: 0
pending: 0
skipped: 1
blocked: 0

## Gaps

## Deferred Follow-Ups

- test: 1
  idea: "lass das featuere so stehen, wenn es nicht configuriert wird (live Discord delivery is untested; test it when a webhook is set up)"
  deferred_at: 2026-12-30
