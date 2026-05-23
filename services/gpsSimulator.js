const Shipment = require('../models/Shipment');
const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');

let intervalId = null;

const startGpsSimulation = (io) => {
  if (intervalId) return;

  console.log('[GPS Simulator] Initialized background GPS tracker loop.');

  intervalId = setInterval(async () => {
    try {
      // Find all active shipments in transit
      const activeShipments = await Shipment.find({ status: 'In Transit' })
        .populate('vehicle')
        .populate('driver');

      if (activeShipments.length === 0) return;

      for (let shipment of activeShipments) {
        const { routePath, currentCoordinateIndex, shipmentId } = shipment;

        // If path exists and we haven't reached destination
        if (routePath && routePath.length > 0 && currentCoordinateIndex < routePath.length - 1) {
          const nextIndex = currentCoordinateIndex + 1;
          const currentPoint = routePath[nextIndex];

          shipment.currentCoordinateIndex = nextIndex;

          // Push GPS point to history
          shipment.trackingHistory.push({
            lat: currentPoint.lat,
            lng: currentPoint.lng,
            status: 'In Transit',
            remarks: `Simulated GPS Ping - Passing corridor checkpoint [Index: ${nextIndex}/${routePath.length - 1}]`,
          });

          // Check if destination is reached
          if (nextIndex === routePath.length - 1) {
            shipment.status = 'Delivered';
            shipment.actualDeliveryTime = new Date();
            shipment.trackingHistory.push({
              lat: currentPoint.lat,
              lng: currentPoint.lng,
              status: 'Delivered',
              remarks: 'Shipment delivered successfully at destination depot.',
            });

            // Restore Vehicle and Driver states
            if (shipment.vehicle) {
              await Vehicle.findByIdAndUpdate(shipment.vehicle._id, {
                status: 'Available',
                'currentLocation.lat': currentPoint.lat,
                'currentLocation.lng': currentPoint.lng,
                'currentLocation.address': shipment.destination.name,
              });
            }
            if (shipment.driver) {
              await Driver.findByIdAndUpdate(shipment.driver._id, { availability: 'Available' });
            }

            console.log(`[GPS Simulator] Shipment ${shipmentId} reached destination and was marked Delivered.`);
          } else {
            // Update vehicle current position in DB
            if (shipment.vehicle) {
              await Vehicle.findByIdAndUpdate(shipment.vehicle._id, {
                'currentLocation.lat': currentPoint.lat,
                'currentLocation.lng': currentPoint.lng,
                'currentLocation.address': `En Route to ${shipment.destination.name}`,
              });
            }
          }

          await shipment.save();

          // Broadcast coordinate updates over socket
          io.emit('gpsUpdate', {
            shipmentId: shipment._id,
            trackingId: shipmentId,
            lat: currentPoint.lat,
            lng: currentPoint.lng,
            status: shipment.status,
            currentIndex: nextIndex,
            totalCoordinates: routePath.length,
          });
        }
      }
    } catch (error) {
      console.error('[GPS Simulator Error]:', error.message);
    }
  }, 6000); // Trigger simulation update every 6 seconds for dynamic visuals
};

const stopGpsSimulation = () => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    console.log('[GPS Simulator] Suspended tracking loop.');
  }
};

module.exports = {
  startGpsSimulation,
  stopGpsSimulation,
};
