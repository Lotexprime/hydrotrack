// app/api/water-data/route.ts
import { NextRequest, NextResponse } from "next/server";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  updateDoc,
  doc,
  getDoc,
  setDoc,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

// Firebase Collections
const COLLECTIONS = {
  WATER_EVENTS: "waterEvents",
  DEVICE_STATUS: "deviceStatus",
  DAILY_SUMMARIES: "dailySummaries",
};

// Types
interface WaterEvent {
  volume: number;
  temperature: number;
  timestamp: Timestamp;
  eventType: "drink" | "refill";
  deviceId: string;
}

interface DeviceStatus {
  currentWeight: number;
  temperature: number;
  lastSync: Timestamp;
  isOnline: boolean;
  deviceId: string;
}

interface DailySummary {
  date: string; // YYYY-MM-DD format
  totalVolume: number;
  drinkCount: number;
  avgTemperature: number;
  minTemperature: number;
  maxTemperature: number;
  deviceId: string;
}

export async function POST(request: NextRequest) {
  const deviceId = "hydrotrack_001"; // You can make this dynamic based on authentication

  try {
    const body = await request.json();
    const {
      type,
      volume,
      temperature,
      timestamp,
      current_weight,
      total_volume_today,
    } = body;

    const eventTime = timestamp
      ? Timestamp.fromMillis(timestamp * 1000)
      : Timestamp.now();
    const temp = parseFloat(temperature);

    if (type === "drink_event") {
      // Save drinking event to Firebase
      const waterEvent: WaterEvent = {
        volume: parseFloat(volume),
        temperature: temp,
        timestamp: eventTime,
        eventType: "drink",
        deviceId,
      };

      await addDoc(collection(db, COLLECTIONS.WATER_EVENTS), waterEvent);

      // Update daily summary
      await updateDailySummary(deviceId, waterEvent);

      console.log(`Drinking event saved: ${volume}L at ${temp}°C`);
    } else if (type === "status_update") {
      // Update device status
      const deviceStatus: DeviceStatus = {
        currentWeight: parseFloat(current_weight || "0"),
        temperature: temp,
        lastSync: eventTime,
        isOnline: true,
        deviceId,
      };

      await setDoc(doc(db, COLLECTIONS.DEVICE_STATUS, deviceId), deviceStatus, {
        merge: true,
      });
    }

    // Update device online status
    await updateDeviceStatus(deviceId, temp);

    return NextResponse.json({
      success: true,
      message: "Data saved to Firebase successfully",
    });
  } catch (error) {
    console.error("Error saving to Firebase:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Error saving data to Firebase",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  const deviceId = "hydrotrack_001";

  try {
    // Get dashboard data from Firebase
    const dashboardData = await getDashboardData(deviceId);
    return NextResponse.json(dashboardData);
  } catch (error) {
    console.error("Error fetching from Firebase:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Error fetching data from Firebase",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// Helper function to update daily summary
async function updateDailySummary(deviceId: string, waterEvent: WaterEvent) {
  const today = new Date();
  const dateStr = today.toISOString().split("T")[0]; // YYYY-MM-DD

  const dailySummaryRef = doc(
    db,
    COLLECTIONS.DAILY_SUMMARIES,
    `${deviceId}_${dateStr}`
  );
  const dailySummaryDoc = await getDoc(dailySummaryRef);

  if (dailySummaryDoc.exists()) {
    // Update existing summary
    const currentData = dailySummaryDoc.data() as DailySummary;
    const updatedSummary: Partial<DailySummary> = {
      totalVolume: currentData.totalVolume + waterEvent.volume,
      drinkCount: currentData.drinkCount + 1,
      avgTemperature:
        (currentData.avgTemperature * currentData.drinkCount +
          waterEvent.temperature) /
        (currentData.drinkCount + 1),
      minTemperature: Math.min(
        currentData.minTemperature,
        waterEvent.temperature
      ),
      maxTemperature: Math.max(
        currentData.maxTemperature,
        waterEvent.temperature
      ),
    };

    await updateDoc(dailySummaryRef, updatedSummary);
  } else {
    // Create new summary
    const newSummary: DailySummary = {
      date: dateStr,
      totalVolume: waterEvent.volume,
      drinkCount: 1,
      avgTemperature: waterEvent.temperature,
      minTemperature: waterEvent.temperature,
      maxTemperature: waterEvent.temperature,
      deviceId,
    };

    await setDoc(dailySummaryRef, newSummary);
  }
}

// Helper function to update device status
async function updateDeviceStatus(deviceId: string, temperature: number) {
  const deviceStatusRef = doc(db, COLLECTIONS.DEVICE_STATUS, deviceId);
  await setDoc(
    deviceStatusRef,
    {
      lastSync: Timestamp.now(),
      isOnline: true,
      temperature: temperature,
    },
    { merge: true }
  );
}

// Helper function to get dashboard data
// async function getDashboardData(deviceId: string) {
//   try {
//     // Get today's summary
//     const today = new Date().toISOString().split("T")[0];
//     const todaySummaryRef = doc(
//       db,
//       COLLECTIONS.DAILY_SUMMARIES,
//       `${deviceId}_${today}`
//     );
//     const todaySummaryDoc = await getDoc(todaySummaryRef);

//     const todayData = todaySummaryDoc.exists()
//       ? (todaySummaryDoc.data() as DailySummary)
//       : {
//           totalVolume: 0,
//           drinkCount: 0,
//           avgTemperature: 22,
//           minTemperature: 20,
//           maxTemperature: 25,
//         };

//     // Get device status
//     const deviceStatusRef = doc(db, COLLECTIONS.DEVICE_STATUS, deviceId);
//     const deviceStatusDoc = await getDoc(deviceStatusRef);
//     const deviceStatus = deviceStatusDoc.exists()
//       ? (deviceStatusDoc.data() as DeviceStatus)
//       : {
//           isOnline: false,
//           lastSync: Timestamp.now(),
//           temperature: 22,
//           currentWeight: 0,
//         };

//     // Get weekly data (last 7 days)
//     const weeklyData = await getWeeklyData(deviceId);

//     // Get recent activity (last 10 drinking events)
//     const recentActivity = await getRecentActivity(deviceId);

//     // Get temperature trend (last 24 hours)
//     const temperatureTrend = await getTemperatureTrend(deviceId);

//     // Calculate monthly estimate
//     const monthlyEstimate = todayData.totalVolume * 30;

//     // Format last sync time
//     const lastSync = deviceStatus.lastSync.toDate();
//     const now = new Date();
//     const timeDiff = now.getTime() - lastSync.getTime();
//     const isOnline = timeDiff < 300000; // Consider offline if no update in 5 minutes

//     const lastSyncFormatted = lastSync.toLocaleTimeString("en-US", {
//       hour12: false,
//       hour: "2-digit",
//       minute: "2-digit",
//     });

//     // Get last drink time
//     const lastDrinkTime =
//       recentActivity.length > 0 ? recentActivity[0].time : "No drinks today";

//     return {
//       totalLitresThisMonth: monthlyEstimate.toFixed(1),
//       currentTemp: deviceStatus.temperature.toFixed(1),
//       minTemp: todayData.minTemperature,
//       maxTemp: todayData.maxTemperature,
//       drinkFrequency: todayData.drinkCount,
//       lastDrinkTime: lastDrinkTime,
//       lastSync: lastSyncFormatted,
//       isOnline: isOnline,
//       weeklyIntakeData: weeklyData,
//       temperatureData: temperatureTrend,
//       recentActivity: recentActivity,
//       todayTotal: todayData.totalVolume.toFixed(1),
//       avgTemperature: todayData.avgTemperature.toFixed(1),
//     };
//   } catch (error) {
//     console.error("Error getting dashboard data:", error);
//     throw error;
//   }
// }

// Get weekly intake data
// async function getWeeklyData(deviceId: string) {
//   const weekData = [];
//   const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

//   for (let i = 6; i >= 0; i--) {
//     const date = new Date();
//     date.setDate(date.getDate() - i);
//     const dateStr = date.toISOString().split("T")[0];
//     const dayName = dayNames[date.getDay()];

//     const summaryRef = doc(
//       db,
//       COLLECTIONS.DAILY_SUMMARIES,
//       `${deviceId}_${dateStr}`
//     );
//     const summaryDoc = await getDoc(summaryRef);

//     const volume = summaryDoc.exists()
//       ? (summaryDoc.data() as DailySummary).totalVolume
//       : 0;

//     weekData.push({
//       name: dayName,
//       value: parseFloat(volume.toFixed(1)),
//     });
//   }

//   return weekData;
// }

// Get recent drinking activity
// async function getRecentActivity(deviceId: string) {
//   const today = new Date();
//   today.setHours(0, 0, 0, 0);

//   const q = query(
//     collection(db, COLLECTIONS.WATER_EVENTS),
//     where("deviceId", "==", deviceId),
//     where("timestamp", ">=", Timestamp.fromDate(today)),
//     orderBy("timestamp", "desc"),
//     limit(10)
//   );

//   const querySnapshot = await getDocs(q);
//   const activities: Array<{
//     time: string;
//     amount: string;
//     temperature: string;
//   }> = [];

//   querySnapshot.forEach((doc) => {
//     const data = doc.data() as WaterEvent;
//     const time = data.timestamp.toDate().toLocaleTimeString("en-US", {
//       hour12: false,
//       hour: "2-digit",
//       minute: "2-digit",
//     });

//     activities.push({
//       time: time,
//       amount: `${Math.round(data.volume * 1000)} ml`,
//       temperature: `${data.temperature.toFixed(1)}°C`,
//     });
//   });

//   return activities;
// }

// Safe versions that handle empty database - replace in your route.ts

// Get recent drinking activity - SAFE VERSION
async function getRecentActivity(deviceId: string) {
  try {
    // First check if collection exists by getting document count
    const collectionRef = collection(db, COLLECTIONS.WATER_EVENTS);
    const snapshot = await getDocs(query(collectionRef, limit(1)));

    if (snapshot.empty) {
      console.log("No water events in database yet");
      return [];
    }

    // Simple query without complex where clauses
    const q = query(collectionRef, orderBy("timestamp", "desc"), limit(50));

    const querySnapshot = await getDocs(q);
    const activities: Array<{
      time: string;
      amount: string;
      temperature: string;
    }> = [];

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    querySnapshot.forEach((doc) => {
      const data = doc.data() as WaterEvent;

      // Filter by deviceId and today's date in memory
      if (data.deviceId === deviceId && data.timestamp.toDate() >= today) {
        const time = data.timestamp.toDate().toLocaleTimeString("en-US", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
        });

        activities.push({
          time: time,
          amount: `${Math.round(data.volume * 1000)} ml`,
          temperature: `${data.temperature.toFixed(1)}°C`,
        });
      }
    });

    return activities.slice(0, 10);
  } catch (error) {
    console.log(
      "Error getting recent activity (likely empty database):",
      error
    );
    return [];
  }
}

// Get temperature trend - SAFE VERSION
async function getTemperatureTrend(deviceId: string) {
  try {
    // Check if collection exists first
    const collectionRef = collection(db, COLLECTIONS.WATER_EVENTS);
    const snapshot = await getDocs(query(collectionRef, limit(1)));

    if (snapshot.empty) {
      console.log("No water events for temperature trend");
      return getDefaultTemperatureTrend();
    }

    // Simple query
    const q = query(collectionRef, orderBy("timestamp", "desc"), limit(100));

    const querySnapshot = await getDocs(q);
    const temperatureData: Array<{ name: string; value: number }> = [];

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const hourlyTemps: { [hour: string]: number[] } = {};

    querySnapshot.forEach((doc) => {
      const data = doc.data() as WaterEvent;

      if (data.deviceId === deviceId && data.timestamp.toDate() >= yesterday) {
        const hour = data.timestamp.toDate().getHours();
        const hourKey = `${hour.toString().padStart(2, "0")}:00`;

        if (!hourlyTemps[hourKey]) {
          hourlyTemps[hourKey] = [];
        }
        hourlyTemps[hourKey].push(data.temperature);
      }
    });

    // Calculate averages
    Object.entries(hourlyTemps).forEach(([hour, temps]) => {
      const avgTemp = temps.reduce((sum, temp) => sum + temp, 0) / temps.length;
      temperatureData.push({
        name: hour,
        value: parseFloat(avgTemp.toFixed(1)),
      });
    });

    return temperatureData.length > 0
      ? temperatureData.slice(-7)
      : getDefaultTemperatureTrend();
  } catch (error) {
    console.log("Error getting temperature trend:", error);
    return getDefaultTemperatureTrend();
  }
}

// Helper function for default temperature data
function getDefaultTemperatureTrend() {
  return [
    { name: "6AM", value: 19 },
    { name: "9AM", value: 21 },
    { name: "12PM", value: 24 },
    { name: "3PM", value: 26 },
    { name: "6PM", value: 25 },
    { name: "9PM", value: 23 },
    { name: "12AM", value: 21 },
  ];
}

// Get weekly data - SAFE VERSION
async function getWeeklyData(deviceId: string) {
  const weekData = [];
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];
    const dayName = dayNames[date.getDay()];

    try {
      const summaryRef = doc(
        db,
        COLLECTIONS.DAILY_SUMMARIES,
        `${deviceId}_${dateStr}`
      );
      const summaryDoc = await getDoc(summaryRef);

      const volume = summaryDoc.exists()
        ? (summaryDoc.data() as DailySummary).totalVolume
        : 0;

      weekData.push({
        name: dayName,
        value: parseFloat(volume.toFixed(1)),
      });
    } catch (error) {
      console.log(`Error getting data for ${dateStr}:`, error);
      weekData.push({
        name: dayName,
        value: 0,
      });
    }
  }

  return weekData;
}

// Updated getDashboardData with better error handling
async function getDashboardData(deviceId: string) {
  try {
    // Get today's summary - handle if doesn't exist
    const today = new Date().toISOString().split("T")[0];
    const todaySummaryRef = doc(
      db,
      COLLECTIONS.DAILY_SUMMARIES,
      `${deviceId}_${today}`
    );

    let todayData;
    try {
      const todaySummaryDoc = await getDoc(todaySummaryRef);
      todayData = todaySummaryDoc.exists()
        ? (todaySummaryDoc.data() as DailySummary)
        : {
            totalVolume: 0,
            drinkCount: 0,
            avgTemperature: 22,
            minTemperature: 20,
            maxTemperature: 25,
          };
    } catch (error) {
      console.log("Error getting today's summary:", error);
      todayData = {
        totalVolume: 0,
        drinkCount: 0,
        avgTemperature: 22,
        minTemperature: 20,
        maxTemperature: 25,
      };
    }

    // Get device status - handle if doesn't exist
    let deviceStatus;
    try {
      const deviceStatusRef = doc(db, COLLECTIONS.DEVICE_STATUS, deviceId);
      const deviceStatusDoc = await getDoc(deviceStatusRef);
      deviceStatus = deviceStatusDoc.exists()
        ? (deviceStatusDoc.data() as DeviceStatus)
        : {
            isOnline: false,
            lastSync: Timestamp.now(),
            temperature: 22,
            currentWeight: 0,
          };
    } catch (error) {
      console.log("Error getting device status:", error);
      deviceStatus = {
        isOnline: false,
        lastSync: Timestamp.now(),
        temperature: 22,
        currentWeight: 0,
      };
    }

    // Get data with safe functions
    const weeklyData = await getWeeklyData(deviceId);
    const recentActivity = await getRecentActivity(deviceId);
    const temperatureTrend = await getTemperatureTrend(deviceId);

    // Calculate remaining values
    const monthlyEstimate = todayData.totalVolume * 30;
    const lastSync = deviceStatus.lastSync.toDate();
    const now = new Date();
    const timeDiff = now.getTime() - lastSync.getTime();
    const isOnline = timeDiff < 300000;

    const lastSyncFormatted = lastSync.toLocaleTimeString("en-US", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
    });

    const lastDrinkTime =
      recentActivity.length > 0 ? recentActivity[0].time : "No drinks today";

    return {
      totalLitresThisMonth: monthlyEstimate.toFixed(1),
      currentTemp: deviceStatus.temperature.toFixed(1),
      minTemp: todayData.minTemperature,
      maxTemp: todayData.maxTemperature,
      drinkFrequency: todayData.drinkCount,
      lastDrinkTime: lastDrinkTime,
      lastSync: lastSyncFormatted,
      isOnline: isOnline,
      weeklyIntakeData: weeklyData,
      temperatureData: temperatureTrend,
      recentActivity: recentActivity,
      todayTotal: todayData.totalVolume.toFixed(1),
      avgTemperature: todayData.avgTemperature.toFixed(1),
    };
  } catch (error) {
    console.error("Error getting dashboard data:", error);
    throw error;
  }
}

// Get temperature trend for last 24 hours
// async function getTemperatureTrend(deviceId: string) {
//   const yesterday = new Date();
//   yesterday.setDate(yesterday.getDate() - 1);

//   const q = query(
//     collection(db, COLLECTIONS.WATER_EVENTS),
//     where("deviceId", "==", deviceId),
//     where("timestamp", ">=", Timestamp.fromDate(yesterday)),
//     orderBy("timestamp", "asc")
//   );

//   const querySnapshot = await getDocs(q);
//   const temperatureData: Array<{ name: string; value: number }> = [];

//   // Group by hour
//   const hourlyTemps: { [hour: string]: number[] } = {};

//   querySnapshot.forEach((doc) => {
//     const data = doc.data() as WaterEvent;
//     const hour = data.timestamp.toDate().getHours();
//     const hourKey = `${hour.toString().padStart(2, "0")}:00`;

//     if (!hourlyTemps[hourKey]) {
//       hourlyTemps[hourKey] = [];
//     }
//     hourlyTemps[hourKey].push(data.temperature);
//   });

//   // Calculate average temperature per hour
//   Object.entries(hourlyTemps).forEach(([hour, temps]) => {
//     const avgTemp = temps.reduce((sum, temp) => sum + temp, 0) / temps.length;
//     temperatureData.push({
//       name: hour,
//       value: parseFloat(avgTemp.toFixed(1)),
//     });
//   });

//   // If no data, return default hourly pattern
//   if (temperatureData.length === 0) {
//     return [
//       { name: "6AM", value: 19 },
//       { name: "9AM", value: 21 },
//       { name: "12PM", value: 24 },
//       { name: "3PM", value: 26 },
//       { name: "6PM", value: 25 },
//       { name: "9PM", value: 23 },
//       { name: "12AM", value: 21 },
//     ];
//   }

//   return temperatureData.slice(-7); // Return last 7 data points
// }
