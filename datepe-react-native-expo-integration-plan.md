# DatePe Profile Photo Analyzer --- React Native + Expo Go Integration Plan

## 1. Goal

Build a polished mobile **Profile Photo Analyzer** for DatePe. A user
selects one profile photo and receives:

1.  A clear suitability verdict.
2.  A likeability/presentation score out of 10.
3.  A reasoned explanation of the score, including strengths and
    weaknesses.
4.  Specific, actionable suggestions to improve the photo.

The assessment also suggests considering face visibility, image clarity,
lighting, background, expression, pose, framing, authenticity, and
safety/moderation flags.

**Fairness requirement:** score the photo's quality and presentation,
not the person's attractiveness, identity, gender, age, skin tone, or
background. Do not use face recognition or identify anyone.

## 2. Recommended technology

  -----------------------------------------------------------------------
  Area                    Choice                  Purpose
  ----------------------- ----------------------- -----------------------
  Mobile app              React Native + Expo     Cross-platform app

  Development             Expo Go                 Fast device testing

  Language                TypeScript              Safer component and API
                                                  contracts

  Navigation              Expo Router             Simple screen-based
                                                  navigation

  Styling                 **NativeWind**          Tailwind-style utility
                                                  classes for React
                                                  Native

  UI primitives           React Native components Accessible,
                                                  native-feeling controls

  Image selection         `expo-image-picker`     Select a single photo

  Image display           `expo-image` or React   Preview the selected
                          Native `Image`          photo

  API requests            `fetch` or Axios        Call the analysis
                                                  backend

  Server                  Node.js + Express       Validate uploads and
                                                  coordinate analysis

  Upload middleware       Multer                  Receive multipart image
                                                  uploads

  Validation              Zod                     Validate request and
                                                  response shapes

  AI vision               A vision-capable        Produce structured
                          model/API               observations about the
                                                  photo

  Testing                 Jest + React Native     Test scoring and UI
                          Testing Library         behaviour
  -----------------------------------------------------------------------

### Styling recommendation

Use **NativeWind** if you are comfortable configuring it in the Expo
project. It provides utility-first styling similar to Tailwind CSS.

Keep reusable design tokens for colours, spacing, typography, radii, and
shadows. Use React Native's built-in `StyleSheet` for complex layouts or
styles that are awkward to express as utility classes. Avoid adding a
large component library unless it clearly saves time; the assignment is
small enough to build with a focused set of reusable components.

Before installing packages, follow the current NativeWind installation
instructions for the Expo SDK version used by the project. Confirm that
the setup works in Expo Go.

## 3. Suggested project structure

``` text
datepe-photo-analyzer/
├── app/
│   ├── _layout.tsx
│   ├── index.tsx                 # Upload / home screen
│   └── result.tsx                # Analysis result screen
├── src/
│   ├── components/
│   │   ├── AppButton.tsx
│   │   ├── PhotoPicker.tsx
│   │   ├── PhotoPreview.tsx
│   │   ├── LoadingState.tsx
│   │   ├── ScoreCard.tsx
│   │   ├── VerdictBadge.tsx
│   │   ├── FactorRow.tsx
│   │   └── ImprovementList.tsx
│   ├── constants/
│   │   ├── colors.ts
│   │   └── scoring.ts
│   ├── services/
│   │   └── analyzerApi.ts
│   ├── types/
│   │   └── analysis.ts
│   └── utils/
│       ├── validateImage.ts
│       └── scorePhoto.ts
├── assets/
├── global.css
├── tailwind.config.js
├── babel.config.js
├── app.json
└── package.json

backend/
├── src/
│   ├── routes/analyze.routes.ts
│   ├── controllers/analyze.controller.ts
│   ├── services/vision.service.ts
│   ├── services/scoring.service.ts
│   ├── validators/analyze.schema.ts
│   └── app.ts
└── package.json
```

Keep the backend in a separate folder or repository. The frontend should
communicate with it only through a clearly defined API service.

## 4. Step-by-step implementation

### Step 1 --- Create the Expo project

1.  Create a new Expo app using the current Expo TypeScript template.
2.  Start the development server and open the app in Expo Go.
3.  Confirm the starter screen loads on a physical device.
4.  Set up the folder structure above.
5.  Add Expo Router if it is not already included in the chosen
    template.

Example command (check the current Expo documentation if the template
command has changed):

``` bash
npx create-expo-app@latest datepe-photo-analyzer
cd datepe-photo-analyzer
npx expo start
```

### Step 2 --- Install and configure the UI foundation

1.  Install NativeWind and its required peer dependencies using the
    instructions for the project's Expo SDK.
2.  Configure Tailwind/NativeWind, Babel or Metro as required by the
    selected NativeWind version.
3.  Import the global stylesheet from the app entry/layout.
4.  Create reusable colours, spacing, typography, and radius tokens.
5.  Build a small set of reusable components: buttons, cards, labels,
    loading indicators, and section headings.
6.  Verify the app still opens in Expo Go after configuration.

Do not spend too much time on animation or decorative UI. Prioritise a
clean upload flow, readable results, responsive layouts, and useful
loading/error states.

### Step 3 --- Build the upload screen

Create the home screen with:

-   DatePe title and a short description.
-   A clear instruction to upload one profile photo.
-   A large upload/select-photo area.
-   A preview after selection.
-   A remove/replace photo action.
-   An **Analyse Photo** button.
-   A short privacy note explaining how the image is handled.

Use `expo-image-picker` to request image-library permission and select a
single image. Restrict selection to one image and suitable image types.

Handle these states:

-   No photo selected.
-   Permission denied.
-   Photo selected.
-   Unsupported or invalid image.
-   Upload in progress.
-   Upload failed.

Do not automatically upload a photo immediately after selection. Let the
user explicitly press Analyse.

### Step 4 --- Validate the selected image

Before calling the backend:

1.  Confirm that a photo was selected.
2.  Check the MIME type and file size.
3.  Set a sensible maximum upload size and communicate it in the UI.
4.  Handle missing file metadata safely.
5.  Show a helpful error if the image cannot be processed.

Use the actual image URI returned by the picker. Do not assume that a
local Expo URI is a publicly accessible URL.

### Step 5 --- Define the analysis response contract

Create a TypeScript type shared conceptually by the frontend and
backend.

Example response:

``` ts
export type PhotoAnalysis = {
  verdict: "suitable" | "needs_improvement" | "not_recommended";
  score: number; // 0 to 10
  summary: string;
  strengths: string[];
  weaknesses: string[];
  factors: {
    faceVisibility: number;
    lighting: number;
    clarity: number;
    background: number;
    expression: number;
    framing: number;
    authenticity: number;
  };
  improvements: string[];
  safetyFlags: string[];
  fairnessNote: string;
};
```

Validate the response on the server and defensively on the client. The
score must be between 0 and 10. Do not let arbitrary model-generated
text or invalid values break the result screen.

### Step 6 --- Build the backend analysis endpoint

Create:

``` http
POST /api/analyze
Content-Type: multipart/form-data
```

The request contains one image file.

Backend flow:

1.  Receive the image using Multer.
2.  Validate file type and size.
3.  Reject unsupported or empty uploads.
4.  Send the image to the chosen vision model through a server-side
    service.
5.  Ask for observations about photo presentation only.
6.  Validate and normalise the model output.
7.  Apply the application's own scoring rules.
8.  Return the structured `PhotoAnalysis` response.
9.  Delete temporary uploaded files after processing, according to the
    chosen storage strategy.

Keep API keys on the backend in environment variables. Never put private
AI provider keys in the Expo app.

### Step 7 --- Design the scoring logic

Do not simply display the AI model's score. Define and document a
transparent scoring method.

An example starting point (adjust after research and testing):

  Factor                             Example weight
  -------------------------------- ----------------
  Face visibility and clarity                   20%
  Lighting and image quality                    20%
  Framing and composition                       20%
  Background                                    15%
  Expression and eye contact                    15%
  Authenticity / recency signals                10%
  **Total**                                **100%**

For each factor:

1.  Ask the vision model for an observable assessment and short
    evidence.
2.  Convert the assessment to a normalised factor score.
3.  Apply the documented weight.
4.  Calculate the final score in backend code.
5.  Generate the verdict using documented score bands.
6.  Provide improvement suggestions linked to the weakest factors.

These weights and score bands are **proposed starting values, not facts
established by the assignment**. Research and test them, then explain
why you chose them. Avoid scoring a person's physical attractiveness or
making unsupported claims about dating success.

For safety flags, define clear handling rules. If a photo raises a
safety concern, return an appropriate warning or moderation outcome
rather than treating it as an ordinary quality penalty.

### Step 8 --- Connect the mobile app to the API

In `src/services/analyzerApi.ts`:

1.  Create one function such as `analyzePhoto(uri, mimeType, fileName)`.
2.  Build a `FormData` object.
3.  Append the selected image using the correct React Native file object
    shape for the Expo SDK.
4.  Send it to `/api/analyze`.
5.  Handle non-2xx responses and network errors.
6.  Parse and validate the response.
7.  Return a typed `PhotoAnalysis` object.

Use an environment-specific API base URL. A physical phone running Expo
Go usually cannot reach a backend through `localhost`; use the
development computer's LAN IP address or a secure tunnel. Keep the phone
and computer on a reachable network and configure the backend to listen
on the appropriate interface.

### Step 9 --- Build the result screen

Display the result in a clear order:

1.  Uploaded photo preview.
2.  Suitability verdict.
3.  Large score out of 10.
4.  Short overall explanation.
5.  Strengths.
6.  Areas to improve.
7.  Factor-by-factor breakdown.
8.  Actionable suggestions.
9.  Fairness/privacy note.
10. Button to analyse another photo.

Use colour carefully: the score should not be the only way to
communicate the result. Include text labels and explanations for
accessibility.

### Step 10 --- Add loading, error, and empty states

Make the experience feel complete:

-   Show progress while the image is being analysed.
-   Disable repeated submissions while a request is running.
-   Show a useful message if the API is unavailable.
-   Provide a retry action.
-   Handle timeouts and invalid model responses.
-   Preserve the selected image when retrying, where appropriate.
-   Avoid showing a fake score if analysis fails.

### Step 11 --- Test the full flow

Test on Expo Go using a variety of consented sample photos:

-   Clear, well-lit single-person photo.
-   Low-light or blurry photo.
-   Face partly covered or hidden.
-   Distracting background.
-   Group photo.
-   Photo with poor framing.
-   Unsupported file type or oversized image.
-   Network failure and server error.

Check that the app gives explainable, consistent feedback and does not
make identity or attractiveness judgements. Do not use real people's
photos in demos without permission.

### Step 12 --- Prepare the assessment submission

The assignment asks for:

1.  **Demo video:** show a photo being selected and analysed, with
    verdict, score, reasons, and improvement guidance visible.
2.  **Sample report:** include the complete result for one sample photo.
3.  **Write-up:** 1--2 pages explaining the logic, architecture,
    research, and AI-assisted development process.

The assignment says the code itself does not need to be sent.

**Important AI-use rules from the assignment:**

-   AI tools are allowed and encouraged for coding, research, and other
    development work. Show how you planned, prompted, reviewed, and
    fixed AI-generated work.
-   The final 1--2-page write-up must be written by you, in your own
    words, without ChatGPT or another AI tool.
-   In the 30--45-minute follow-up call, be ready to explain the code
    and architecture, run the app, and make a small code change without
    AI tools.

## 5. Optional bonus: compare three photos

Only attempt this after the single-photo flow works reliably.

1.  Allow the user to select three photos.
2.  Analyse each photo independently using the same criteria.
3.  Return three separate scores and explanations.
4.  Sort the results from highest to lowest presentation score.
5.  Explain the observable differences between the photos.

Treat them as photos supplied by the same user, as the assignment
instructs. Do not use face recognition, embeddings, or identity claims
to establish that they show the same person.

## 6. Suggested development order

  -----------------------------------------------------------------------
  Priority                Work item               Outcome
  ----------------------- ----------------------- -----------------------
  P0                      Expo setup and upload   User can select and
                          screen                  preview one photo

  P0                      Backend upload endpoint App can send the image

  P0                      Vision analysis and     API returns a validated
                          scoring                 result

  P0                      Result screen           Verdict, score,
                                                  reasons, and
                                                  suggestions display

  P0                      Error handling and      End-to-end flow works
                          device testing          reliably

  P1                      Visual polish and demo  Submission-ready
                          recording               experience

  P1                      Research and scoring    Logic can be defended
                          documentation           

  P2                      Three-photo bonus       Extra-credit feature
  -----------------------------------------------------------------------

## 7. Final checklist

-   [ ] Expo app launches in Expo Go.
-   [ ] User can select exactly one photo.
-   [ ] Image preview and replace/remove actions work.
-   [ ] Upload validation and permission handling work.
-   [ ] Backend API receives the image securely.
-   [ ] AI output is checked and combined with explicit scoring rules.
-   [ ] Score is always within 0--10.
-   [ ] Verdict, reasons, strengths, weaknesses, and suggestions are
    displayed.
-   [ ] Fairness rules are followed; no face recognition or
    attractiveness scoring.
-   [ ] Loading, error, and retry states work.
-   [ ] App is tested on a physical device.
-   [ ] Demo video and sample report are ready.
-   [ ] Final write-up is written personally, without AI.
-   [ ] You can explain and modify the code live without AI.

## 8. Scope note

The assignment is titled **Frontend Engineer Assignment** and does not
require login, a database, or deployment. Keep the implementation
focused: a working mobile frontend and a small backend/API are
sufficient. Do not add authentication, persistent user accounts, or
complex infrastructure unless they directly support the required
photo-analysis flow.
