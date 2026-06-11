# 08 — AI Features Later

AI is valuable, but it should come after the app data model works.

## AI non-goal for early phases

Do not make AI the core app. The app should work perfectly without AI.

## Good later AI features

### Next-best-action assistant

Turns rule-based dashboard signals into plain-English daily moves.

### Company research summary

User pastes company notes or a careers page summary, AI turns it into:

- Why this company matters
- Best role lanes
- Possible contacts to look for
- Interview talking points
- Fit score rationale

### Resume bullet helper

Takes internship/project notes and turns them into resume bullets.

### STAR story builder

Converts messy notes into a clean interview story.

### Follow-up email drafter

Creates draft messages for:

- Coffee chat request
- Thank-you note
- Referral ask
- Application follow-up
- Reconnect message

### Role-fit explainer

Given a job description and Clark's profile, produces:

- Match score
- Key gaps
- Resume bullets to emphasize
- Interview stories to prep

## AI safety/privacy rule

Do not send sensitive personal notes or private contact info to an external model without user confirmation.

## Implementation principle

AI should generate drafts/previews, not silently write to the database.

Flow:

1. User selects entity/data
2. AI generates suggested output
3. User reviews
4. User saves if desired
