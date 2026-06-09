/**
 * EcoSphere - Carbon Footprint Awareness Platform
 * Core Logic & Interactive Engine
 */

// --- Constants & Scientific Factors ---
const EMISSION_FACTORS = Object.freeze({
    // Grid Carbon Intensity in kg CO2 per kWh (by country)
    gridIntensity: {
        us: 0.37,
        in: 0.72,
        uk: 0.18,
        de: 0.31,
        global: 0.45
    },
    // Heating factors in kg CO2 per household member per year
    heating: {
        'electric-heatpump': 120, // Low (highly efficient electric heating)
        'natural-gas': 420,       // Medium
        'fuel-oil': 650,          // High
        'none': 0                 // None
    },
    // Vehicle factors in kg CO2 per km
    car: {
        petrol: 0.17,
        diesel: 0.16,
        hybrid: 0.10,
        ev: 0.04
    },
    transit: 0.04, // kg CO2 per km (assuming average speed 25 km/h, so 1 hour = 25 km = 1.0 kg CO2)
    flight: 0.15,  // kg CO2 per passenger km (assuming average flight is 2500 km, so 1 flight = 375 kg CO2)
    
    // Diet factors in kg CO2 per year
    diet: {
        'meat-heavy': 2900,
        balanced: 1800,
        vegetarian: 1200,
        vegan: 800
    },
    // Waste factors in kg CO2 per bag (assuming 10kg bag, 0.5kg CO2 per kg of waste = 5kg CO2 per bag)
    wasteBag: 5.0
});

// National Average Footprints in tons CO2e per person per year
const COUNTRY_AVERAGES = Object.freeze({
    us: 16.0,
    in: 1.9,
    uk: 5.2,
    de: 7.9,
    global: 4.7
});

// Default Reduction Roadmap Goals
const DEFAULT_GOALS = [
    {
        id: "goal-led",
        title: "Switch to LED Lightbulbs",
        category: "energy",
        desc: "Replace 5 major incandescent bulbs with LEDs. Saves electricity and lasts 25x longer.",
        savingsKg: 80,
        impact: "low",
        dateText: "Saturday morning",
        checked: false
    },
    {
        id: "goal-thermostat",
        title: "Optimise Smart Thermostat",
        category: "energy",
        desc: "Adjust thermostat by 2 degrees (lower in winter, higher in summer) to save heating and cooling energy.",
        savingsKg: 320,
        impact: "medium",
        dateText: "Daily check",
        checked: false
    },
    {
        id: "goal-commute",
        title: "Carbon-Free Commuting Day",
        category: "transport",
        desc: "Commit to taking public transit, walking, or cycling to work at least one day per week.",
        savingsKg: 450,
        impact: "high",
        dateText: "Every Wednesday",
        checked: false
    },
    {
        id: "goal-vegan",
        title: "Meatless Mondays",
        category: "diet",
        desc: "Swap all meat products for plant-based meals on Mondays to curb methane and land use emissions.",
        savingsKg: 280,
        impact: "medium",
        dateText: "Every Monday",
        checked: false
    },
    {
        id: "goal-compost",
        title: "Set Up Composting Bin",
        category: "waste",
        desc: "Divert food waste from landfills (where it produces methane) to backyard composting or organic recycling.",
        savingsKg: 150,
        impact: "medium",
        dateText: "Weekend project",
        checked: false
    },
    {
        id: "goal-recycle",
        title: "Strict Metal & Plastic Sorting",
        category: "waste",
        desc: "Ensure 100% of aluminum cans, plastic containers, and clean paper products go to recycling instead of trash.",
        savingsKg: 110,
        impact: "low",
        dateText: "Every trash collection",
        checked: false
    }
];

// --- State Management ---
class AppState {
    constructor() {
        this.carbonData = {
            country: 'in',
            householdSize: 2,
            energy: {
                electricity: 300,  // kWh/month
                cleanSource: 0,    // %
                heating: 'natural-gas'
            },
            transport: {
                carDistance: 10000, // km/year
                carType: 'petrol',
                transit: 5,        // hours/week
                flights: 2         // per year
            },
            diet: {
                dietType: 'balanced',
                organic: 20       // %
            },
            waste: {
                generation: 2,     // bags/week
                recycling: {
                    paper: true,
                    plastic: true,
                    glass: false,
                    metal: false,
                    compost: false
                }
            }
        };

        this.goals = JSON.parse(JSON.stringify(DEFAULT_GOALS));
        this.messages = [];
        this.apiKey = '';
        this.badges = {
            rookie: { id: 'rookie', title: 'Eco Rookie', desc: 'Saved calculator inputs', icon: 'check-circle', unlocked: false },
            commuter: { id: 'commuter', title: 'Green Commuter', desc: 'Minimized car transit footprint', icon: 'navigation', unlocked: false },
            champion: { id: 'champion', title: 'Solar Champion', desc: 'Grid reliance cut by half or more', icon: 'sun', unlocked: false },
            warrior: { id: 'warrior', title: 'Climate Warrior', desc: 'Footprint below global average', icon: 'shield-alert', unlocked: false },
            zeroWaste: { id: 'zeroWaste', title: 'Zero Waste Hero', desc: 'Highly optimized household waste', icon: 'recycle', unlocked: false },
            roadmap: { id: 'roadmap', title: 'Roadmap Star', desc: 'Committed to 3+ roadmap goals', icon: 'star', unlocked: false }
        };
        this.calculatedFootprint = 0;
        this.breakdown = {
            energy: 0,
            transport: 0,
            diet: 0,
            waste: 0
        };
    }

    loadFromStorage() {
        const savedData = localStorage.getItem('ecosphere_carbon_data');
        if (savedData) {
            try { this.carbonData = JSON.parse(savedData); } catch (e) { console.error("Error loading carbon data", e); }
        }

        const savedKey = localStorage.getItem('ecosphere_api_key');
        if (savedKey) this.apiKey = savedKey;

        const savedGoals = localStorage.getItem('ecosphere_goals');
        if (savedGoals) {
            try { this.goals = JSON.parse(savedGoals); } catch (e) { console.error("Error loading goals", e); }
        }
    }

    saveToStorage() {
        localStorage.setItem('ecosphere_carbon_data', JSON.stringify(this.carbonData));
        localStorage.setItem('ecosphere_goals', JSON.stringify(this.goals));
        if (this.apiKey) {
            localStorage.setItem('ecosphere_api_key', this.apiKey);
        } else {
            localStorage.removeItem('ecosphere_api_key');
        }
    }
}

const state = new AppState();

// --- Calculator Calculations ---
export function calculateEmissions(data) {
    const energy = data.energy;
    const transport = data.transport;
    const diet = data.diet;
    const waste = data.waste;
    const country = data.country;
    const hhSize = data.householdSize;

    // 1. Energy
    // Electricity
    const rawElec = energy.electricity * 12; // annual kWh
    const renewableFraction = energy.cleanSource / 100;
    const baseGridIntensity = EMISSION_FACTORS.gridIntensity[country] || EMISSION_FACTORS.gridIntensity.global;
    const netIntensity = baseGridIntensity * (1 - renewableFraction);
    const elecEmissions = (rawElec * netIntensity) / hhSize; // shared by household size

    // Heating
    const baseHeating = EMISSION_FACTORS.heating[energy.heating] || 0;
    const heatingEmissions = baseHeating; // already shared per household member index in our mapping

    const totalEnergy = elecEmissions + heatingEmissions;

    // 2. Transport
    // Car
    const carFactor = EMISSION_FACTORS.car[transport.carType] || EMISSION_FACTORS.car.petrol;
    const carEmissions = transport.carDistance * carFactor;

    // Transit: weekly hours * 52 weeks * 25 km/h * factor
    const transitDistance = transport.transit * 52 * 25;
    const transitEmissions = transitDistance * EMISSION_FACTORS.transit;

    // Flights
    const flightEmissions = transport.flights * 2500 * EMISSION_FACTORS.flight;

    const totalTransport = carEmissions + transitEmissions + flightEmissions;

    // 3. Diet
    const baseDiet = EMISSION_FACTORS.diet[diet.dietType] || EMISSION_FACTORS.diet.balanced;
    // Organic discount: organic foods save up to 10% on emissions
    const organicDiscount = baseDiet * (diet.organic / 100) * 0.10;
    const totalDiet = baseDiet - organicDiscount;

    // 4. Waste
    const baseWaste = waste.generation * 52 * EMISSION_FACTORS.wasteBag;
    // Recycling discounts: up to 75% reduction
    let recycleChecks = 0;
    if (waste.recycling.paper) recycleChecks++;
    if (waste.recycling.plastic) recycleChecks++;
    if (waste.recycling.glass) recycleChecks++;
    if (waste.recycling.metal) recycleChecks++;
    if (waste.recycling.compost) recycleChecks++;

    const discountRate = recycleChecks * 0.15; // 15% per box
    const totalWaste = baseWaste * (1 - discountRate);

    // Sum totals in kg
    const totalKg = totalEnergy + totalTransport + totalDiet + totalWaste;
    
    return {
        totalTons: parseFloat((totalKg / 1000).toFixed(2)),
        energyTons: parseFloat((totalEnergy / 1000).toFixed(2)),
        transportTons: parseFloat((totalTransport / 1000).toFixed(2)),
        dietTons: parseFloat((totalDiet / 1000).toFixed(2)),
        wasteTons: parseFloat((totalWaste / 1000).toFixed(2))
    };
}

// Update app stats and state variables
function refreshFootprintState() {
    const res = calculateEmissions(state.carbonData);
    state.calculatedFootprint = res.totalTons;
    state.breakdown.energy = res.energyTons;
    state.breakdown.transport = res.transportTons;
    state.breakdown.diet = res.dietTons;
    state.breakdown.waste = res.wasteTons;

    evaluateBadges();
}

// --- Gamification Badges ---
function evaluateBadges() {
    // 1. Rookie Badge: user saves any calculator input
    // In our app, saving once unlocks rookie
    state.badges.rookie.unlocked = true;

    // 2. Green Commuter: driving is low (< 5000 km) or using EV
    const lowDriving = state.carbonData.transport.carDistance <= 5000;
    const isEV = state.carbonData.transport.carType === 'ev';
    state.badges.commuter.unlocked = lowDriving || isEV;

    // 3. Solar Champion: clean energy share >= 50%
    state.badges.champion.unlocked = state.carbonData.energy.cleanSource >= 50;

    // 4. Climate Warrior: footprint is below the global average (4.7 tons)
    state.badges.warrior.unlocked = state.calculatedFootprint < 4.7;

    // 5. Zero Waste Hero: waste generation <= 1 bag and recycling 3+ items
    let recycleCount = 0;
    Object.values(state.carbonData.waste.recycling).forEach(v => { if (v) recycleCount++; });
    state.badges.zeroWaste.unlocked = (state.carbonData.waste.generation <= 1 && recycleCount >= 3);

    // 6. Roadmap Star: 3+ goals committed
    const committedGoals = state.goals.filter(g => g.checked).length;
    state.badges.roadmap.unlocked = committedGoals >= 3;
}

// --- Dynamic Visualisations (Charts & Scales) ---
function drawPieChart() {
    const svg = document.getElementById('breakdown-pie-chart');
    if (!svg) return;

    svg.innerHTML = '';
    const total = state.calculatedFootprint;

    if (total === 0) {
        svg.innerHTML = `
            <circle cx="100" cy="100" r="70" fill="transparent" stroke="var(--bg-sidebar)" stroke-width="20"></circle>
            <text x="100" y="105" text-anchor="middle" fill="var(--text-dim)" font-size="12" font-weight="bold">Enter Details</text>
        `;
        return;
    }

    const categories = [
        { label: 'Energy', value: state.breakdown.energy, color: '#10b981' }, // Emerald
        { label: 'Transport', value: state.breakdown.transport, color: '#6366f1' }, // Indigo
        { label: 'Diet', value: state.breakdown.diet, color: '#f59e0b' }, // Amber
        { label: 'Waste', value: state.breakdown.waste, color: '#ef4444' } // Red
    ];

    let currentAngle = 0;
    categories.forEach(cat => {
        const percentage = (cat.value / total) * 100;
        if (percentage <= 0) return;

        const sliceAngle = (cat.value / total) * 360;
        
        // Calculate coordinates for SVG Path Arc
        const r = 70;
        const cx = 100;
        const cy = 100;

        const x1 = cx + r * Math.cos((currentAngle - 90) * Math.PI / 180);
        const y1 = cy + r * Math.sin((currentAngle - 90) * Math.PI / 180);
        
        currentAngle += sliceAngle;
        
        const x2 = cx + r * Math.cos((currentAngle - 90) * Math.PI / 180);
        const y2 = cy + r * Math.sin((currentAngle - 90) * Math.PI / 180);

        const largeArcFlag = sliceAngle > 180 ? 1 : 0;

        // Path representing the sector stroke arc
        const pathData = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData);
        path.setAttribute('fill', cat.color);
        path.setAttribute('stroke', 'var(--bg-app)');
        path.setAttribute('stroke-width', '2');
        path.style.transition = 'all 0.3s ease';
        
        // Tooltip hover actions
        path.addEventListener('mouseenter', () => {
            path.style.opacity = '0.85';
            path.style.transform = 'scale(1.03)';
            path.style.transformOrigin = '100px 100px';
        });
        path.addEventListener('mouseleave', () => {
            path.style.opacity = '1';
            path.style.transform = 'none';
        });

        svg.appendChild(path);
    });

    // Outer mask circle to make it a donut chart
    const innerCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    innerCircle.setAttribute('cx', '100');
    innerCircle.setAttribute('cy', '100');
    innerCircle.setAttribute('r', '45');
    innerCircle.setAttribute('fill', '#090d16'); // Same as background
    svg.appendChild(innerCircle);

    // Text in Center
    const textNode = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    textNode.setAttribute('x', '100');
    textNode.setAttribute('y', '105');
    textNode.setAttribute('text-anchor', 'middle');
    textNode.setAttribute('fill', 'var(--text-main)');
    textNode.setAttribute('font-size', '14');
    textNode.setAttribute('font-weight', 'bold');
    textNode.setAttribute('font-family', 'var(--font-heading)');
    textNode.textContent = `${total.toFixed(1)} t`;
    svg.appendChild(textNode);
}

function updateDashboardUI() {
    // Emissions Value
    const footprintVal = document.getElementById('total-footprint-value');
    if (footprintVal) footprintVal.textContent = state.calculatedFootprint.toFixed(1);

    // Dynamic Comparison Text
    const comparisonText = document.getElementById('metric-comparison-text');
    const selectedCountry = state.carbonData.country;
    const countryAvg = COUNTRY_AVERAGES[selectedCountry] || COUNTRY_AVERAGES.global;
    
    if (comparisonText) {
        const diff = ((state.calculatedFootprint - countryAvg) / countryAvg) * 100;
        const countryLabel = selectedCountry.toUpperCase();
        if (diff < 0) {
            comparisonText.innerHTML = `<span class="text-green">${Math.abs(diff).toFixed(0)}% lower</span> than the average in ${countryLabel} (${countryAvg} tons)`;
        } else {
            comparisonText.innerHTML = `<span class="text-red">${diff.toFixed(0)}% higher</span> than the average in ${countryLabel} (${countryAvg} tons)`;
        }
    }

    // Progress bar fill (max at 20 tons scale)
    const barFill = document.getElementById('footprint-bar-fill');
    if (barFill) {
        const pct = Math.min((state.calculatedFootprint / 20) * 100, 100);
        barFill.style.width = `${pct}%`;
    }

    // Grid intensity label in header
    const intensityLabel = document.getElementById('header-grid-intensity');
    if (intensityLabel) {
        const intensityMap = { us: 'Moderate', in: 'High Carbon', uk: 'Clean Grid', de: 'Moderate', global: 'Average' };
        intensityLabel.textContent = intensityMap[selectedCountry] || 'Average';
    }

    // Generate Legend items
    const legendContainer = document.getElementById('chart-legend-container');
    if (legendContainer) {
        const total = state.calculatedFootprint;
        const categories = [
            { label: 'Energy', value: state.breakdown.energy, color: '#10b981' },
            { label: 'Transport', value: state.breakdown.transport, color: '#6366f1' },
            { label: 'Diet', value: state.breakdown.diet, color: '#f59e0b' },
            { label: 'Waste', value: state.breakdown.waste, color: '#ef4444' }
        ];

        legendContainer.innerHTML = categories.map(cat => {
            const pct = total > 0 ? ((cat.value / total) * 100).toFixed(0) : 0;
            return `
                <div class="legend-item">
                    <div class="legend-left">
                        <div class="legend-color" style="background-color: ${cat.color}"></div>
                        <span>${cat.label}</span>
                    </div>
                    <div>
                        <span class="legend-pct">${pct}%</span>
                        <span style="font-size: 0.75rem; color: var(--text-muted)">(${cat.value.toFixed(1)} t)</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Comparative Bar card
    const compContainer = document.getElementById('comparative-bars-container');
    if (compContainer) {
        const currentAvg = COUNTRY_AVERAGES[state.carbonData.country] || COUNTRY_AVERAGES.global;
        const maxScale = Math.max(state.calculatedFootprint, currentAvg, COUNTRY_AVERAGES.us, COUNTRY_AVERAGES.global) * 1.1;

        const renderBar = (label, val, isUser) => {
            const pct = (val / maxScale) * 100;
            return `
                <div class="comp-bar-item">
                    <div class="comp-bar-header ${isUser ? 'highlight' : ''}">
                        <span>${label}</span>
                        <span>${val.toFixed(1)} tons</span>
                    </div>
                    <div class="comp-bar-container">
                        <div class="comp-bar-fill ${isUser ? 'user' : 'avg'}" style="width: ${pct}%"></div>
                    </div>
                </div>
            `;
        };

        compContainer.innerHTML = `
            ${renderBar('Your Footprint', state.calculatedFootprint, true)}
            ${renderBar(`Local Avg (${state.carbonData.country.toUpperCase()})`, currentAvg, false)}
            ${renderBar('US Average', COUNTRY_AVERAGES.us, false)}
            ${renderBar('Global Target Average', 4.7, false)}
        `;
    }

    // Refresh badges on dashboard
    renderBadges();
    
    // Draw SVG breakdown
    drawPieChart();
    
    // Quick suggestion updater
    updateDashboardSuggestion();
}

function updateDashboardSuggestion() {
    const quickText = document.getElementById('quick-suggestion-text');
    if (!quickText) return;

    if (state.calculatedFootprint === 0) {
        quickText.textContent = 'Complete your calculator data in the "Calculator" tab to generate personalized recommendations.';
        return;
    }

    // Find highest category
    const categories = [
        { label: 'Household Energy', value: state.breakdown.energy, tip: 'Energy savings: Consider lowering your thermostat, installing LED bulbs, or increasing renewable energy percentage.' },
        { label: 'Transportation commutes', value: state.breakdown.transport, tip: 'Commute reduction: Look into public transit, ride-sharing, switching to a hybrid/EV, or bundling errands.' },
        { label: 'Diet & Food footprint', value: state.breakdown.diet, tip: 'Sustainable food: Swap red meats for plant-based alternatives on select days (e.g. Meatless Mondays).' },
        { label: 'Waste footprint', value: state.breakdown.waste, tip: 'Zero waste habits: Boost recycling efforts, start organic composting, and avoid single-use plastics.' }
    ];

    categories.sort((a, b) => b.value - a.value);
    const highest = categories[0];
    
    quickText.innerHTML = `<strong>Priority Target: ${highest.label}</strong> (emissions: ${highest.value.toFixed(1)} tons/yr). <br><span style="font-size: 0.85rem; color: var(--text-dim)">${highest.tip}</span>`;
}

function renderBadges() {
    const container = document.getElementById('badges-container');
    if (!container) return;

    container.innerHTML = Object.values(state.badges).map(badge => `
        <div class="badge-item ${badge.unlocked ? 'unlocked' : ''}" title="${badge.desc}">
            <i data-lucide="${badge.icon}"></i>
            <span>${badge.title}</span>
        </div>
    `).join('');

    // Update user profile badge level in sidebar
    const profileRole = document.getElementById('user-badge-level');
    if (profileRole) {
        const unlockedCount = Object.values(state.badges).filter(b => b.unlocked).length;
        let rank = 'Eco Rookie';
        if (unlockedCount >= 5) rank = 'Eco Champion';
        else if (unlockedCount >= 3) rank = 'Green Activist';
        else if (unlockedCount >= 2) rank = 'Eco Citizen';
        profileRole.textContent = rank;
    }

    lucide.createIcons();
}

// --- Google Calendar Sync ---
export function formatCalendarUrl(title, details, dateText) {
    // Derive dates
    const today = new Date();
    // Schedule for next instance of day or tomorrow
    const nextDate = new Date(today.setDate(today.getDate() + 1));
    const dateFormatted = nextDate.toISOString().replace(/-|:|\.\d\d\d/g, ""); // YYYYMMDDTHHMMSSZ

    // Create deep link for google calendar template
    const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${dateFormatted}/${dateFormatted}&details=${encodeURIComponent(details + ' (EcoSphere Reminder)')}&sf=true&output=xml`;
    return calendarUrl;
}

// --- AI Chat Logic (Gemini 1.5 Flash) ---
async function fetchGeminiResponse(apiKey, prompt) {
    if (!apiKey) {
        return { error: 'API key is missing. Add your Google Gemini API key in the settings panel to enable interactive responses.' };
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    
    // Construct system prompt with footprint data
    const selectedCountry = state.carbonData.country.toUpperCase();
    const systemPrompt = `You are the EcoSphere AI Advisor, an expert sustainability coach.
User Carbon Footprint details:
- Household Energy: ${state.breakdown.energy.toFixed(2)} tons CO2/year.
- Transportation: ${state.breakdown.transport.toFixed(2)} tons CO2/year.
- Diet: ${state.breakdown.diet.toFixed(2)} tons CO2/year.
- Waste: ${state.breakdown.waste.toFixed(2)} tons CO2/year.
- Total Footprint: ${state.calculatedFootprint.toFixed(2)} tons CO2/year.
- Country Context: Selected average for ${selectedCountry} is ${COUNTRY_AVERAGES[state.carbonData.country]} tons/year.

Respond as a warm, professional, encouraging guide. Give focused, practical, real-world tips under 150 words. Do not use markdown format tags other than bullet points or bolding. Keep answers concise.`;

    const requestBody = {
        contents: [
            {
                role: 'user',
                parts: [
                    { text: systemPrompt },
                    { text: "Here is my query: " + prompt }
                ]
            }
        ]
    };

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error?.message || `HTTP ${response.status}`);
        }

        const resData = await response.json();
        const outputText = resData.candidates?.[0]?.content?.parts?.[0]?.text;
        
        if (!outputText) {
            throw new Error("Empty response payload from Gemini");
        }

        return { response: outputText.trim() };
    } catch (err) {
        console.error("Gemini request error", err);
        return { error: err.message };
    }
}

// Simulated Intelligent Fallbacks for Offline/Sandbox Runs
function getSimulatedFallback(prompt) {
    const pLower = prompt.toLowerCase();
    
    // Build breakdown summary
    const highestSource = Object.entries(state.breakdown).sort((a,b) => b[1] - a[1])[0][0];

    if (pLower.includes("analyze") || pLower.includes("footprint")) {
        return `Based on my analysis of your **${state.calculatedFootprint.toFixed(1)} tons** footprint:
- **Highest Source:** ${highestSource.toUpperCase()} (${state.breakdown[highestSource].toFixed(1)} tons).
- **Target Plan:** Focus on reducing this source immediately.
- **Top 3 Recommended Actions:**
  1. Commit to the *Carbon-Free Commuting Day* goal (saves up to 450kg/yr).
  2. Switch to LED Lightbulbs (saves 80kg/yr).
  3. Swap red meats for plants on Meatless Mondays (saves 280kg/yr).
Let me know if you would like me to detail calculations for any of these!`;
    }

    if (pLower.includes("electricity") || pLower.includes("energy")) {
        return `To reduce household electricity emissions:
- **Renewable Options:** Investigate home solar panels or opt into your utility's green electricity program.
- **Appliance Check:** Unplug phantom loads (idle electronics) and replace outdated bulbs with LEDs.
- **Thermostat Rules:** Set temperatures to 20C (68F) in winter and 25C (78F) in summer. Every degree saves up to 3% in energy bills.`;
    }

    if (pLower.includes("vegan") || pLower.includes("diet") || pLower.includes("meat")) {
        return `Food emissions represent up to 25% of global footprints:
- **Vegan Advantage:** Shifting from meat-heavy diets to plant-based vegan saves over 2,000 kg CO2/year per person.
- **Intermediate steps:** Even vegetarian swaps reduce food footprint by 50%. Commit to 2-3 meatless days a week to start.
- **Source Locally:** Organic & locally sourced food avoids transportation logistics, shaving off 10% of food footprint.`;
    }

    // Default smart answer
    return `That is a great sustainability question. To help you achieve zero emissions:
1. Make sure to checklist your goals in the **Roadmap** panel.
2. Synchronize active reminders with Google Calendar to build habits.
3. If you input your Gemini API Key in Settings, I can provide custom analytics for this question!`;
}

// --- Roadmap & Goal Checker UI ---
function renderRoadmapGoals() {
    const container = document.getElementById('roadmap-goals-list');
    if (!container) return;

    container.innerHTML = state.goals.map((goal, idx) => {
        const calUrl = formatCalendarUrl(goal.title, goal.desc, goal.dateText);
        return `
            <div class="goal-card ${goal.checked ? 'active' : ''}" id="goal-card-${goal.id}">
                <div class="goal-card-checkbox">
                    <label class="checkbox-container" style="padding-left: 20px;">
                        <input type="checkbox" data-idx="${idx}" ${goal.checked ? 'checked' : ''} class="goal-checkbox-toggle">
                        <span class="checkmark"></span>
                    </label>
                </div>
                <div class="goal-card-content">
                    <div class="goal-card-header">
                        <span class="goal-title">${goal.title}</span>
                        <span class="goal-impact-tag ${goal.impact}">${goal.impact.toUpperCase()} IMPACT</span>
                    </div>
                    <p class="goal-desc">${goal.desc}</p>
                    <div class="goal-savings">Saves: ~${goal.savingsKg} kg CO₂/year</div>
                    
                    ${goal.checked ? `
                        <div class="goal-actions">
                            <a href="${calUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm text-green">
                                <i data-lucide="calendar"></i> Sync Calendar
                            </a>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');

    lucide.createIcons();

    // Setup toggling listeners
    const checkboxes = container.querySelectorAll('.goal-checkbox-toggle');
    checkboxes.forEach(chk => {
        chk.addEventListener('change', (e) => {
            const idx = parseInt(e.target.getAttribute('data-idx'));
            state.goals[idx].checked = e.target.checked;
            
            // Recompute & refresh
            state.saveToStorage();
            refreshFootprintState();
            updateDashboardUI();
            updateRoadmapStats();
            renderRoadmapGoals();
            
            showToast(state.goals[idx].checked ? `Committed to: ${state.goals[idx].title}` : `Removed: ${state.goals[idx].title}`, 'success');
        });
    });
}

function updateRoadmapStats() {
    const activeCountText = document.getElementById('roadmap-active-count');
    const savingsText = document.getElementById('roadmap-savings-val');
    const progressFill = document.getElementById('goal-progress-fill-bar');
    const percentageText = document.getElementById('goal-percentage-text');

    const committed = state.goals.filter(g => g.checked);
    const savingsTotal = committed.reduce((sum, g) => sum + g.savingsKg, 0);
    const progressPct = (committed.length / state.goals.length) * 100;

    if (activeCountText) activeCountText.textContent = committed.length;
    if (savingsText) savingsText.textContent = `${savingsTotal} kg`;
    if (progressFill) progressFill.style.width = `${progressPct}%`;
    if (percentageText) percentageText.textContent = `${progressPct.toFixed(0)}% of goals committed`;
}

// --- Toast Feedback Helper ---
export function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (!toast) return;

    toast.className = `toast show ${type}`;
    toast.innerHTML = `<i data-lucide="${type === 'success' ? 'check' : type === 'error' ? 'alert-triangle' : 'info'}"></i> <span>${message}</span>`;
    lucide.createIcons();

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3500);
}

// --- Navigation Controller ---
if (typeof window !== 'undefined') {
    window.switchPage = function(pageId) {
        // Reset active elements
        const sections = document.querySelectorAll('.page-section');
        sections.forEach(s => s.classList.remove('active'));

        const navButtons = document.querySelectorAll('.nav-item');
        navButtons.forEach(btn => btn.classList.remove('active'));

        // Set active
        const targetSection = document.getElementById(`page-page-${pageId}`) || document.getElementById(`page-${pageId}`);
        if (targetSection) targetSection.classList.add('active');

        const targetNav = document.getElementById(`nav-${pageId}`);
        if (targetNav) targetNav.classList.add('active');

        // Update headings
        const headings = {
            dashboard: { title: 'Dashboard Overview', sub: 'Track, analyze, and reduce your carbon footprint.' },
            calculator: { title: 'Carbon Footprint Calculator', sub: 'Input your energy, transport, diet, and waste details.' },
            assistant: { title: 'AI Sustainability Assistant', sub: 'Consult with EcoSphere Advisor on low-carbon habits.' },
            roadmap: { title: 'Your Green Roadmap', sub: 'Commit to sustainable targets and log daily actions.' },
            settings: { title: 'Platform Settings', sub: 'Configure API credentials and local configurations.' }
        };

        const header = headings[pageId];
        if (header) {
            const titleH1 = document.getElementById('page-heading');
            const subP = document.getElementById('page-subheading');
            if (titleH1) titleH1.textContent = header.title;
            if (subP) subP.textContent = header.sub;
        }

        if (pageId === 'dashboard') {
            updateDashboardUI();
        }
    };
}

// --- Form & Input Initialization ---
function initInputListeners() {
    // 1. Calculator Sliders Setup
    const setupSlider = (sliderId, labelId, unitText, updateStateFn) => {
        const slider = document.getElementById(sliderId);
        const label = document.getElementById(labelId);
        if (!slider || !label) return;

        slider.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            label.textContent = `${val.toLocaleString()} ${unitText}`;
            updateStateFn(val);
            
            // Refresh calculator live summary footer
            const res = calculateEmissions(state.carbonData);
            const liveTotal = document.getElementById('calc-live-total');
            if (liveTotal) liveTotal.textContent = res.totalTons.toFixed(1);
        });
    };

    setupSlider('energy-electricity', 'val-electricity', 'kWh', (val) => { state.carbonData.energy.electricity = val; });
    setupSlider('energy-clean-source', 'val-clean-source', '%', (val) => { state.carbonData.energy.cleanSource = val; });
    setupSlider('transport-car-distance', 'val-car-distance', 'km', (val) => { state.carbonData.transport.carDistance = val; });
    setupSlider('transport-transit', 'val-transit', 'hours', (val) => { state.carbonData.transport.transit = val; });
    setupSlider('transport-flights', 'val-flights', 'flights', (val) => { state.carbonData.transport.flights = val; });
    setupSlider('diet-organic', 'val-organic', '%', (val) => { state.carbonData.diet.organic = val; });
    setupSlider('waste-generation', 'val-waste', 'bags', (val) => { state.carbonData.waste.generation = val; });

    // Select selectors
    const heatingSelect = document.getElementById('energy-heating');
    if (heatingSelect) {
        heatingSelect.addEventListener('change', (e) => {
            state.carbonData.energy.heating = e.target.value;
            const res = calculateEmissions(state.carbonData);
            const liveTotal = document.getElementById('calc-live-total');
            if (liveTotal) liveTotal.textContent = res.totalTons.toFixed(1);
        });
    }

    const carTypeSelect = document.getElementById('transport-car-type');
    if (carTypeSelect) {
        carTypeSelect.addEventListener('change', (e) => {
            state.carbonData.transport.carType = e.target.value;
            const res = calculateEmissions(state.carbonData);
            const liveTotal = document.getElementById('calc-live-total');
            if (liveTotal) liveTotal.textContent = res.totalTons.toFixed(1);
        });
    }

    const dietTypeSelect = document.getElementById('diet-type');
    if (dietTypeSelect) {
        dietTypeSelect.addEventListener('change', (e) => {
            state.carbonData.diet.dietType = e.target.value;
            const res = calculateEmissions(state.carbonData);
            const liveTotal = document.getElementById('calc-live-total');
            if (liveTotal) liveTotal.textContent = res.totalTons.toFixed(1);
        });
    }

    // Checkboxes
    const recycleBoxes = ['paper', 'plastic', 'glass', 'metal', 'compost'];
    recycleBoxes.forEach(item => {
        const chk = document.getElementById(`recycle-${item}`);
        if (chk) {
            chk.addEventListener('change', (e) => {
                state.carbonData.waste.recycling[item] = e.target.checked;
                const res = calculateEmissions(state.carbonData);
                const liveTotal = document.getElementById('calc-live-total');
                if (liveTotal) liveTotal.textContent = res.totalTons.toFixed(1);
            });
        }
    });

    // Save Footprint Button
    const saveFootprintBtn = document.getElementById('btn-save-footprint');
    if (saveFootprintBtn) {
        saveFootprintBtn.addEventListener('click', () => {
            refreshFootprintState();
            state.saveToStorage();
            switchPage('dashboard');
            showToast('Carbon Footprint saved and dashboard updated!', 'success');
        });
    }

    // Nav Item Clickers
    const navItems = document.querySelectorAll('.sidebar .nav-item');
    navItems.forEach(btn => {
        btn.addEventListener('click', () => {
            const page = btn.getAttribute('data-page');
            switchPage(page);
        });
    });

    // 2. Settings Save Button
    const saveSettingsBtn = document.getElementById('btn-save-settings');
    if (saveSettingsBtn) {
        saveSettingsBtn.addEventListener('click', () => {
            const apiField = document.getElementById('settings-api-key');
            const countrySelect = document.getElementById('settings-country');
            const hhSelect = document.getElementById('settings-household');

            if (apiField) state.apiKey = apiField.value.trim();
            if (countrySelect) state.carbonData.country = countrySelect.value;
            if (hhSelect) state.carbonData.householdSize = parseInt(hhSelect.value);

            state.saveToStorage();
            refreshFootprintState();
            updateSettingsUI();
            showToast('Settings successfully saved!', 'success');
        });
    }

    // Toggle API Key visibility
    const toggleVisibilityBtn = document.getElementById('btn-toggle-key-visibility');
    if (toggleVisibilityBtn) {
        toggleVisibilityBtn.addEventListener('click', () => {
            const apiField = document.getElementById('settings-api-key');
            if (!apiField) return;

            const icon = toggleVisibilityBtn.querySelector('i');
            if (apiField.type === 'password') {
                apiField.type = 'text';
                icon.setAttribute('data-lucide', 'eye-off');
            } else {
                apiField.type = 'password';
                icon.setAttribute('data-lucide', 'eye');
            }
            lucide.createIcons();
        });
    }

    // 3. AI Assistant Chat Input
    const chatForm = document.getElementById('chat-input-form');
    if (chatForm) {
        chatForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const inputField = document.getElementById('chat-message-input');
            if (!inputField) return;

            const userText = inputField.value.trim();
            if (!userText) return;

            // Clear input field
            inputField.value = '';

            // Add user message to history UI
            appendChatMessage(userText, 'user');
            
            // Set sending pending loader
            const loaderId = appendChatLoader();

            // Perform request
            let botText = '';
            if (state.apiKey) {
                const resp = await fetchGeminiResponse(state.apiKey, userText);
                removeChatLoader(loaderId);
                if (resp.error) {
                    appendChatMessage(`Encountered error connecting to Gemini API: ${resp.error}. Falling back to pre-coded guidelines.`, 'model');
                    botText = getSimulatedFallback(userText);
                } else {
                    botText = resp.response;
                }
            } else {
                removeChatLoader(loaderId);
                appendChatMessage(`*API Key is not configured. Displaying localized offline recommendation:*`, 'model');
                botText = getSimulatedFallback(userText);
            }

            appendChatMessage(botText, 'model');
        });
    }

    // Clear chat
    const clearChatBtn = document.getElementById('btn-clear-chat');
    if (clearChatBtn) {
        clearChatBtn.addEventListener('click', () => {
            const historyContainer = document.getElementById('chat-history-container');
            if (historyContainer) {
                historyContainer.innerHTML = `
                    <div class="chat-message model">
                        <div class="message-content">
                            Hello! I am your AI Sustainability Assistant. Based on your current footprint inputs, I can help you find high-impact ways to cut down emissions.
                            <br><br>
                            How can I help you today?
                        </div>
                    </div>
                `;
                showToast('Chat history cleared!', 'info');
            }
        });
    }

    // Chat suggestions pills
    const suggestionPills = document.querySelectorAll('.suggestion-pill');
    suggestionPills.forEach(pill => {
        pill.addEventListener('click', () => {
            const prompt = pill.getAttribute('data-prompt');
            const inputField = document.getElementById('chat-message-input');
            if (inputField) {
                inputField.value = prompt;
                inputField.focus();
            }
        });
    });
}

// Set slider value indicators to match local state
function syncSlidersToState() {
    const setVal = (sliderId, labelId, value, unitText) => {
        const slider = document.getElementById(sliderId);
        const label = document.getElementById(labelId);
        if (slider) slider.value = value;
        if (label) label.textContent = `${value.toLocaleString()} ${unitText}`;
    };

    const energy = state.carbonData.energy;
    const transport = state.carbonData.transport;
    const diet = state.carbonData.diet;
    const waste = state.carbonData.waste;

    setVal('energy-electricity', 'val-electricity', energy.electricity, 'kWh');
    setVal('energy-clean-source', 'val-clean-source', energy.cleanSource, '%');
    setVal('transport-car-distance', 'val-car-distance', transport.carDistance, 'km');
    setVal('transport-transit', 'val-transit', transport.transit, 'hours');
    setVal('transport-flights', 'val-flights', transport.flights, 'flights');
    setVal('diet-organic', 'val-organic', diet.organic, '%');
    setVal('waste-generation', 'val-waste', waste.generation, 'bags');

    const selectVal = (selectId, value) => {
        const select = document.getElementById(selectId);
        if (select) select.value = value;
    };

    selectVal('energy-heating', energy.heating);
    selectVal('transport-car-type', transport.carType);
    selectVal('diet-type', diet.dietType);

    const checkVal = (chkId, value) => {
        const chk = document.getElementById(chkId);
        if (chk) chk.checked = value;
    };

    checkVal('recycle-paper', waste.recycling.paper);
    checkVal('recycle-plastic', waste.recycling.plastic);
    checkVal('recycle-glass', waste.recycling.glass);
    checkVal('recycle-metal', waste.recycling.metal);
    checkVal('recycle-compost', waste.recycling.compost);

    const liveTotal = document.getElementById('calc-live-total');
    if (liveTotal) liveTotal.textContent = state.calculatedFootprint.toFixed(1);
}

function updateSettingsUI() {
    const apiField = document.getElementById('settings-api-key');
    if (apiField) apiField.value = state.apiKey;

    const countrySelect = document.getElementById('settings-country');
    if (countrySelect) countrySelect.value = state.carbonData.country;

    const hhSelect = document.getElementById('settings-household');
    if (hhSelect) hhSelect.value = state.carbonData.householdSize;

    // Status cards
    const apiBadge = document.getElementById('status-assistant-badge');
    if (apiBadge) {
        if (state.apiKey) {
            apiBadge.textContent = 'Active (Ready)';
            apiBadge.className = 'badge online';
        } else {
            apiBadge.textContent = 'Offline (Key Missing)';
            apiBadge.className = 'badge';
        }
    }
}

// --- Chat History Rendering helpers ---
function appendChatMessage(text, role) {
    const historyContainer = document.getElementById('chat-history-container');
    if (!historyContainer) return;

    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${role}`;
    
    // Replace double asterisks with bold tags
    let formattedText = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Replace single asterisk with list item bullet points
    formattedText = formattedText.replace(/^\*\s(.*)/gm, '<li>$1</li>');
    if (formattedText.includes('<li>')) {
        formattedText = `<ul>${formattedText}</ul>`;
    }

    messageDiv.innerHTML = `<div class="message-content">${formattedText}</div>`;
    historyContainer.appendChild(messageDiv);
    
    // Scroll to bottom
    historyContainer.scrollTop = historyContainer.scrollHeight;
}

function appendChatLoader() {
    const historyContainer = document.getElementById('chat-history-container');
    if (!historyContainer) return '';

    const loaderId = 'loader-' + Date.now();
    const loaderDiv = document.createElement('div');
    loaderDiv.className = 'chat-message model';
    loaderDiv.id = loaderId;
    loaderDiv.innerHTML = `
        <div class="message-content" style="display:flex; align-items:center; gap:8px;">
            <i data-lucide="loader" class="animate-spin" style="width:16px; height:16px;"></i>
            <span>Consulting EcoSphere Advisor...</span>
        </div>
    `;
    historyContainer.appendChild(loaderDiv);
    historyContainer.scrollTop = historyContainer.scrollHeight;
    
    lucide.createIcons();
    return loaderId;
}

function removeChatLoader(loaderId) {
    const loader = document.getElementById(loaderId);
    if (loader) loader.remove();
}

// --- App Initialization on Load ---
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        lucide.createIcons();

        // 1. Load data
        state.loadFromStorage();

        // 2. Initial Calculations
        refreshFootprintState();

        // 3. UI Synchronization
        syncSlidersToState();
        updateDashboardUI();
        updateSettingsUI();
        updateRoadmapStats();
        renderRoadmapGoals();

        // 4. Listeners setup
        initInputListeners();
    });
}
