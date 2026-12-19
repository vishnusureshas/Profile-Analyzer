# DatePe Photo Analyzer — Sample Report

**Sample photo:** `sample-photo.png` (synthetic illustration created for this sample; no real person shown)

**API endpoint:** `POST /api/analyze`  
**Raw response:** `analysis.json`

> Note: This sample was generated with the backend's local deterministic `mock` vision provider (`VISION_PROVIDER=mock`). The scoring engine, verdict bands, safety handling, and response validation are the real application logic. Rerun the endpoint with `VISION_PROVIDER=openai` and a live `VISION_API_KEY` for production vision output.

## Result summary

| Field | Value |
| --- | --- |
| Verdict | **Needs improvement** (`needs_improvement`) |
| Presentation score | **6.2 / 10** |
| Safety flags | None (`[]`) |

### Why this score

Mock analysis generated locally for development. Configure VISION_PROVIDER=openai with an API key for real vision analysis.

### Strengths

- Lighting is a relative strength in this photo.
- Background is a relative strength in this photo.

### Areas to improve

- Framing and composition could be improved in this photo.
- Face visibility could be improved in this photo.

### Factor breakdown

| Factor | Score / 10 | Weight | Weighted contribution |
| --- | ---: | ---: | ---: |
| Face visibility | 5.2 | 10% | 0.52 |
| Image clarity | 6.5 | 10% | 0.65 |
| Lighting | 7.0 | 20% | 1.40 |
| Framing and composition | 5.0 | 20% | 1.00 |
| Background | 6.7 | 15% | 1.01 |
| Expression and eye contact | 6.6 | 15% | 0.99 |
| Authenticity and recency | 6.2 | 10% | 0.62 |
| **Total** | **6.2** | **100%** | **6.19 → 6.2** |

### Actionable suggestions

1. Improve framing and composition in this photo.
2. Improve face visibility in this photo.
3. Frame the shot from the chest or waist up, keeping your face near the upper third of the image.
4. Make sure your whole face is visible and unobstructed, and look toward the camera.

### Fairness and privacy note

> This analysis reviews photo presentation only: visibility, lighting, clarity, framing, background, expression, and authenticity. It does not score attractiveness, identity, gender, age, skin tone, or background, and it does not use face recognition.

## Scoring rules reference

- **Verdict bands:** `suitable` ≥ 7.5; `needs_improvement` ≥ 5.0; `not_recommended` < 5.0.
- **Safety override:** critical safety flags (`nudity_or_explicit`, `minor`, `violence_or_gore`, `hate_symbol`) force `not_recommended`. All flags surface as warnings on the result screen.
- **Score calculation:** each factor score is clamped to 0–10, multiplied by its documented weight, summed, and rounded to one decimal place.
- **Improvements:** combined from model suggestions and rules tied to the weakest factors (score below 7), deduplicated and capped.
