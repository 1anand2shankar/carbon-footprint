# EcoSphere | AI-Powered Carbon Footprint Awareness Platform

**EcoSphere** is a premium, interactive single-page application designed to calculate, analyze, and reduce personal carbon emissions. Featuring a glassmorphic dark-mode design, a multi-category calculator, an SVG-based analytics dashboard, a gamified roadmap with custom badges, and deep-link integration for Google Calendar reminders, EcoSphere transforms complex environmental metrics into actionable habits.

It features an intelligent conversational coach powered by **Google Gemini 1.5 Flash** to analyze calculations and answer sustainability queries in real-time.

---

## 🍃 Chosen Vertical
**Carbon Footprint Awareness Platform**: Tailored for global citizens seeking to understand the direct environmental impact of their lifestyle choices (electricity, commuting, diets, and waste). EcoSphere prioritizes clear breakdown visualization, contextual AI advice, and habit trackers over static spreadsheets.

---

## 🚀 Key Features

1. **Interactive Carbon Footprint Calculator**:
   - Calculates emissions across four categories: **Household Energy** (electricity bills, heat pumps, heating fuels), **Transportation** (petrol/diesel/hybrid/EV driving, flights, public transit), **Diet & Food** (diet types, organic share), and **Waste & Recycling** (trash bags, recycling sorting).
   - Localized calculations based on national grid intensities (US, India, UK, Germany).
   - Immediate live recalculation display.
2. **AI Sustainability Assistant (Google Gemini 1.5 Flash)**:
   - Built-in chat interface that processes user data and provides expert sustainability coaching.
   - Proactive suggestions and responses limited under 150 words for fast reading.
   - Interactive quick-prompt suggestions to query comparison statistics.
   - Smart offline simulated fallbacks to guarantee 100% interactivity when API keys are not provided.
3. **SVG-based Analytics Dashboard**:
   - Dynamic SVG donut chart with interactive hover scale transformations for category percentages.
   - Visual comparison bars comparing user footprint vs. national averages, target averages, and global benchmarks.
   - Proactive suggestion box highlighting the highest-emission category.
4. **Gamified Badges & Progression**:
   - Earn custom badges (e.g. *Solar Champion*, *Green Commuter*, *Zero Waste Hero*) dynamically based on calculator parameters and roadmap goals.
   - Ascend ranks from *Eco Rookie* to *Eco Champion* as milestones are unlocked.
5. **Google Calendar Deep-Link Integration**:
   - Commit to reduction checklist goals (e.g. *Meatless Mondays*, *Switch to LEDs*).
   - Instant "Sync Calendar" buttons generate zero-auth calendar templates to add habit-building reminders.

---

## 🛠️ Technical Design & Logic
- **Architecture**: Single-page frontend architecture using semantic HTML5, Vanilla CSS, and modular Vanilla Javascript.
- **Styling**: Premium dark theme with vibrant emerald highlights, glassmorphic cards (`backdrop-filter`), and CSS range/checkbox overrides.
- **Formulas & Factors**:
  - *Electricity*: `kWh/month * 12 * gridIntensity(Country) * (1 - cleanEnergyFraction) / householdSize`.
  - *Vehicle*: `km/year * fuelFactor(CarType)`.
  - *Public Transit*: `hours/week * 52 * 25 km/h * transitFactor`.
  - *Diet*: Food emission baselines mapped to diet types (2.9t CO2 for meat-heavy down to 0.8t for vegan) with organic food discounts.
  - *Waste*: `bags/week * 52 * weightPerBag * wasteFactor * (1 - recyclingDiscounts)`.

---

## 📦 Getting Started & Running

Because the project core is written in pure static HTML, CSS, and JS:
1. **Direct Run**: You can open `index.html` directly in any web browser without spinning up a server.
2. **Local Dev Server**: If you have Node.js and NPM installed, you can spin up the Vite development server:
   ```bash
   # Install dev dependencies
   npm install
   
   # Run local server
   npm run dev
   ```

### 🔑 AI Assistant API Configuration
To use the AI Assistant:
1. Open the app and navigate to **Settings** in the sidebar.
2. Enter your Google Gemini API Key and click **Save Settings**.
3. Key storage is restricted to client-side `localStorage` to protect credential privacy.

---

## 🧪 Testing

To run automated unit tests checking emission calculation accuracy and calendar formatting:
```bash
npm run test
```

Tests verify:
- Grid intensity adjustments (lowered emissions with clean energy source shares).
- Vehicle fuel type savings (electric vehicles vs gasoline).
- Diet footprint changes (meat-heavy vs vegan).
- Composting and waste reduction discount factors.
- Calendar URL generation patterns.
