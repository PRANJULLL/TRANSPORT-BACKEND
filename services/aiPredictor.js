/**
 * AI & Heuristic Analytics Engine for Transport Management
 * Predicts delivery delays, recommends optimal vehicles, and estimates fuel consumption.
 */

/**
 * Predicts delivery delays using cargo details, vehicle status, and environmental mock data
 * @param {Object} params
 * @param {Number} params.distanceKm - Total route distance in kilometers
 * @param {Number} params.weightKg - Weight of cargo in kilograms
 * @param {String} params.priority - Shipment priority (Low, Medium, High, Critical)
 * @param {Number} params.driverExperience - Driver experience in years
 * @param {String} params.vehicleStatus - Status of vehicle (e.g. maintenance record count)
 */
const predictDelay = ({ distanceKm, weightKg, priority, driverExperience = 5, vehicleStatus = 'Available' }) => {
  let delayMinutes = 0;
  const factors = [];
  let confidenceScore = 85; // Base confidence percentage

  // 1. Distance base factor (approx 60 km/h average including rest stops)
  const baseTravelMinutes = (distanceKm / 60) * 60;

  // 2. Weight impact
  if (weightKg > 5000) {
    const weightDelay = Math.min(60, Math.round(weightKg / 200));
    delayMinutes += weightDelay;
    factors.push(`Heavy payload (${(weightKg / 1000).toFixed(1)} tons) increases deceleration and route restrictions`);
  }

  // 3. Priority speed adjustments
  if (priority === 'Critical') {
    delayMinutes -= Math.round(baseTravelMinutes * 0.05); // Critical priority shipments speed up slightly (less rest breaks)
  } else if (priority === 'Low') {
    delayMinutes += 20;
    factors.push('Low priority shipment; scheduled behind express runs');
  }

  // 4. Driver experience safety mitigation
  if (driverExperience < 2) {
    delayMinutes += 25;
    factors.push('Driver experience under 2 years increases caution and check times');
  } else if (driverExperience > 10) {
    delayMinutes -= 15; // Smooth navigation
  }

  // 5. Vehicle factor
  if (vehicleStatus === 'Maintenance') {
    delayMinutes += 45;
    factors.push('Vehicle due for servicing; safety threshold speed capping active');
  }

  // 6. Introduce pseudo-random traffic/weather factor (0-40 mins)
  const weatherRisk = Math.random() > 0.6;
  if (weatherRisk) {
    delayMinutes += 30;
    factors.push('Simulated adverse weather / traffic congestion along local corridor');
    confidenceScore -= 10;
  }

  // Ensure delayMinutes doesn't go below 0
  delayMinutes = Math.max(0, delayMinutes);

  return {
    delayPredicted: delayMinutes > 15,
    delayMinutes,
    predictedDurationMinutes: Math.round(baseTravelMinutes + delayMinutes),
    confidenceScore,
    factors: factors.length > 0 ? factors : ['No major delay indicators detected; optimal route expected'],
  };
};

/**
 * Ranks available vehicles using a scoring model matching capacity and efficiency.
 * @param {Number} shipmentWeight - Weight in kg
 * @param {Array} vehicles - Array of Vehicle mongoose objects
 */
const getSmartVehicleAllocation = (shipmentWeight, vehicles) => {
  return vehicles
    .filter((v) => v.status === 'Available')
    .map((v) => {
      let score = 100;
      const reasons = [];

      // Capacity fit check
      if (v.capacity < shipmentWeight) {
        score = 0;
        reasons.push('Insufficient loading capacity');
      } else {
        // Optimal capacity utilization (Ideally weight is 60%-95% of vehicle capacity)
        const loadRatio = shipmentWeight / v.capacity;
        if (loadRatio < 0.2) {
          score -= 30;
          reasons.push('Extremely under-utilized capacity (wasteful expense)');
        } else if (loadRatio > 0.95) {
          score -= 15;
          reasons.push('Near max weight limit; safety margin reduced');
        } else {
          score += 10;
          reasons.push('Highly optimized payload matching');
        }
      }

      // Vehicle type prioritization
      if (v.type === 'Mini Transport' && shipmentWeight <= 1000) {
        score += 15;
        reasons.push('High-efficiency choice for small load size');
      } else if (v.type === 'Van' && shipmentWeight > 1000 && shipmentWeight <= 3000) {
        score += 15;
        reasons.push('Optimal mid-tier vehicle choice');
      } else if (v.type === 'Truck' && shipmentWeight > 3000 && shipmentWeight <= 8000) {
        score += 15;
        reasons.push('Optimal heavy-duty truck allocation');
      } else if (v.type === 'Container' && shipmentWeight > 8000) {
        score += 20;
        reasons.push('Container configuration suited for maximum volume');
      }

      // Fuel type efficiency adjustments
      if (v.fuelType === 'Electric') {
        score += 10;
        reasons.push('Zero-emission transit; lowest transport operating cost');
      } else if (v.fuelType === 'CNG') {
        score += 5;
        reasons.push('Eco-friendly transit; moderate fuel expense');
      }

      // Bound score between 0 and 100
      score = Math.max(0, Math.min(100, score));

      return {
        vehicle: v,
        score,
        recommendationLevel: score >= 80 ? 'Highly Recommended' : score >= 50 ? 'Suitable' : 'Not Recommended',
        reasons,
      };
    })
    .filter((rec) => rec.score > 0)
    .sort((a, b) => b.score - a.score);
};

/**
 * Predicts fuel usage in liters and financial cost
 * @param {Number} distanceKm - Route distance in km
 * @param {Number} weightKg - Cargo weight in kg
 * @param {String} vehicleType - Truck, Van, Container, Mini Transport
 * @param {String} fuelType - Diesel, Petrol, CNG, Electric
 */
const predictFuelConsumption = (distanceKm, weightKg, vehicleType, fuelType) => {
  // Base fuel consumption rates (Liters per km or kWh per km for electric)
  let baseRate = 0.15; // liters per km
  let costPerUnit = 90; // Rs per Liter or kWh (default local currency)

  switch (vehicleType) {
    case 'Mini Transport':
      baseRate = 0.08;
      break;
    case 'Van':
      baseRate = 0.12;
      break;
    case 'Truck':
      baseRate = 0.22;
      break;
    case 'Container':
      baseRate = 0.32;
      break;
  }

  // Adjust base rate according to fuel type
  switch (fuelType) {
    case 'Electric':
      baseRate = baseRate * 1.2; // kWh units
      costPerUnit = 10; // Electric cost is lower
      break;
    case 'CNG':
      costPerUnit = 75;
      break;
    case 'Petrol':
      costPerUnit = 96;
      break;
    case 'Diesel':
      costPerUnit = 90;
      break;
  }

  // Cargo weight penalty: +1.5% consumption per 1000 kg cargo
  const weightFactor = 1 + (weightKg / 1000) * 0.015;
  const estimatedRate = baseRate * weightFactor;
  const estimatedFuelAmount = parseFloat((distanceKm * estimatedRate).toFixed(2));
  const estimatedCost = Math.round(estimatedFuelAmount * costPerUnit);

  return {
    fuelAmountLiters: fuelType === 'Electric' ? 0 : estimatedFuelAmount,
    energyKwh: fuelType === 'Electric' ? estimatedFuelAmount : 0,
    estimatedCost,
    averageRate: parseFloat(estimatedRate.toFixed(3)),
    unit: fuelType === 'Electric' ? 'kWh' : 'Liters',
  };
};

module.exports = {
  predictDelay,
  getSmartVehicleAllocation,
  predictFuelConsumption,
};
