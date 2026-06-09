import { describe, it, expect, beforeEach } from 'vitest';
import { calculateEmissions, formatCalendarUrl } from './app.js';

describe('Carbon Emission Calculations', () => {
  let mockData;

  beforeEach(() => {
    mockData = {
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
  });

  it('should correctly calculate emissions for baseline data', () => {
    const res = calculateEmissions(mockData);
    expect(res.totalTons).toBeGreaterThan(0);
    expect(res.energyTons).toBeGreaterThan(0);
    expect(res.transportTons).toBeGreaterThan(0);
    expect(res.dietTons).toBeGreaterThan(0);
    expect(res.wasteTons).toBeGreaterThan(0);
  });

  it('should lower energy emissions when clean energy share is high', () => {
    const baseRes = calculateEmissions(mockData);
    
    mockData.energy.cleanSource = 80; // 80% renewable energy
    const greenRes = calculateEmissions(mockData);
    
    expect(greenRes.energyTons).toBeLessThan(baseRes.energyTons);
    expect(greenRes.totalTons).toBeLessThan(baseRes.totalTons);
  });

  it('should calculate lower transit emissions for hybrid/EV cars', () => {
    mockData.transport.carType = 'petrol';
    const petrolRes = calculateEmissions(mockData);

    mockData.transport.carType = 'ev';
    const evRes = calculateEmissions(mockData);

    expect(evRes.transportTons).toBeLessThan(petrolRes.transportTons);
  });

  it('should calculate diet emissions correctly based on food types', () => {
    mockData.diet.dietType = 'meat-heavy';
    const heavyRes = calculateEmissions(mockData);

    mockData.diet.dietType = 'vegan';
    const veganRes = calculateEmissions(mockData);

    expect(veganRes.dietTons).toBeLessThan(heavyRes.dietTons);
  });

  it('should decrease waste emissions when more recycling categories are active', () => {
    mockData.waste.recycling = {
      paper: false,
      plastic: false,
      glass: false,
      metal: false,
      compost: false
    };
    const noRecycleRes = calculateEmissions(mockData);

    mockData.waste.recycling = {
      paper: true,
      plastic: true,
      glass: true,
      metal: true,
      compost: true
    };
    const fullRecycleRes = calculateEmissions(mockData);

    expect(fullRecycleRes.wasteTons).toBeLessThan(noRecycleRes.wasteTons);
  });
});

describe('Google Calendar Link Generator', () => {
  it('should format a valid Google Calendar deep-link url', () => {
    const title = 'Eco Habit: Switch to LEDs';
    const details = 'Swap light bulbs in the living room';
    const dateText = 'Saturday morning';

    const url = formatCalendarUrl(title, details, dateText);
    expect(url).toContain('https://calendar.google.com/calendar/render');
    expect(url).toContain('action=TEMPLATE');
    expect(url).toContain(encodeURIComponent(title));
    expect(url).toContain('EcoSphere+Reminder');
  });
});
