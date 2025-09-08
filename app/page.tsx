"use client";

import DataCard from "@/components/card/DataCard";
import { Droplet, Thermometer, Clock4, Database, Wifi, WifiOff } from "lucide-react";
import { waterIntakeData, temperatureData } from "@/constants";
import DataChart from "@/components/graph/DataGraph";
import { useEffect, useState } from "react";

interface DashboardData {
  totalLitresThisMonth: string;
  currentTemp: string;
  minTemp: number;
  maxTemp: number;
  drinkFrequency: number;
  lastDrinkTime: string;
  lastSync: string;
  isOnline: boolean;
  weeklyIntakeData: Array<{ name: string, value: number }>;
  temperatureData: Array<{ name: string, value: number }>;
  recentActivity: Array<{ time: string, amount: string, temperature: string, type: 'drink' | 'refill'; }>;
  todayTotal: string;
  avgTemperature: string;
}

export default function Home() {

  const [data, setData] = useState<DashboardData | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Fetch data from Firebase via API
  const fetchData = async () => {
    try {
      setError(null);
      const response = await fetch('/api/water-data', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const dashboardData = await response.json();
        setData(dashboardData);
        setIsConnected(dashboardData.isOnline);
        setLastUpdated(new Date());
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to fetch data');
        setIsConnected(false);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setError(error instanceof Error ? error.message : 'Network error');
      setIsConnected(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  // Default fallback data
  const fallbackData: DashboardData = {
    totalLitresThisMonth: "0.0",
    currentTemp: "22.5",
    minTemp: 20,
    maxTemp: 25,
    drinkFrequency: 0,
    lastDrinkTime: "No drinks today",
    lastSync: "Never",
    isOnline: false,
    weeklyIntakeData: [
      { name: "Sun", value: 0 },
      { name: "Mon", value: 0 },
      { name: "Tue", value: 0 },
      { name: "Wed", value: 0 },
      { name: "Thu", value: 0 },
      { name: "Fri", value: 0 },
      { name: "Sat", value: 0 },
    ],
    temperatureData: [
      { name: "6AM", value: 19 },
      { name: "9AM", value: 21 },
      { name: "12PM", value: 24 },
      { name: "3PM", value: 26 },
      { name: "6PM", value: 25 },
      { name: "9PM", value: 23 },
      { name: "12AM", value: 21 },
    ],
    recentActivity: [],
    todayTotal: "0.0",
    avgTemperature: "22.0"
  };

  const currentData = data || fallbackData;

  if (loading) {
    return (
      <div className="font-sans bg-[#f6f6f6] h-screen w-full p-4 flex items-center justify-center">
        <div className="text-center">
          <Database className="mx-auto mb-4 text-[#5e5e5e]" size={48} />
          <div className="text-2xl text-[#5e5e5e] mb-2">Loading HydroTrack...</div>
          <div className="text-sm text-[#5e5e5e]">Connecting to Firebase</div>
        </div>
      </div>
    );
  };

  return (
    <div className="font-sans bg-[#f6f6f6] h-fit md:min-h-screen w-full p-4">
      <div className="border-[4px] border-[#dcdcdc] w-full rounded-2xl">
        <div className="flex flex-row justify-between items-center px-8 py-4">
          <div className="flex items-center gap-3">
            <h1 className="text-[#5e5e5e] font-bold text-2xl md:text-4xl">HydroTrack</h1>
          </div>

          <div className="flex gap-4 items-center">

            <div className="flex items-center gap-2">
              {isConnected ? (
                <Wifi className="text-green-500" size={24} />
              ) : (
                <WifiOff className="text-red-500" size={24} />
              )}
              <span className={`text-sm font-medium ${isConnected ? 'text-green-600' : 'text-red-600'}`}>
                {isConnected ? 'Online' : 'Offline'}
              </span>
            </div>

            <div className="flex flex-col items-end">
              <p className="text-[#5e5e5e] font-semibold text-sm md:text-lg">Last Sync:</p>
              <p className="text-[#5e5e5e] text-sm md:text-base">{currentData?.lastSync}</p>
              {lastUpdated && (
                <p className="text-[#9e9e9e] text-xs">
                  Updated: {lastUpdated.toLocaleTimeString()}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="border-[4px] border-[#dcdcdc]" />

        {/* Error Message */}
        {error && (
          <div className="mx-8 mt-4 border-2 border-red-200 bg-red-50 rounded-2xl p-4">
            <h3 className="text-red-600 font-semibold text-lg mb-2">Connection Error</h3>
            <p className="text-red-500">{error}</p>
            <button
              onClick={fetchData}
              className="mt-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
            >
              Retry Connection
            </button>
          </div>
        )}

        <div className="flex flex-col w-full space-y-8 px-8 py-4">
          <div className="flex flex-col md:flex-row w-full gap-3 justify-between">
            <DataCard
              icon={Droplet}
              data={`${currentData?.todayTotal} L`}
              subData={`Monthly Est: ${currentData?.totalLitresThisMonth} L`}
            />
            <DataCard
              icon={Thermometer}
              data={`${currentData.currentTemp} °C`}
              subData={`Min:${currentData?.minTemp}°C / Max:${currentData?.maxTemp}°C`}
            />
            <DataCard
              icon={Clock4}
              data={`${currentData?.drinkFrequency} drinks`}
              subData={`Last: ${currentData?.lastDrinkTime}`}
            />
          </div>

          <div className="flex flex-col md:flex-row w-full gap-3 justify-between">
            <DataChart
              title="Water Intake Trend"
              data={currentData?.weeklyIntakeData || waterIntakeData}
              chartType="bar"
              dataKey="value"
              xAxisDataKey="name"
              yAxisLabel="Litres"
              color="#60a5fa"
              height={170}
              width="w-full md:w-2/3"
            />
            <DataChart
              title="Temperature Trend"
              data={currentData?.temperatureData || temperatureData}
              chartType="line"
              dataKey="value"
              xAxisDataKey="name"
              yAxisLabel="°C"
              color="#f59e0b"
              height={170}
              width="w-full md:w-1/3"
            />
          </div>

          {/* Today's Summary */}
          <div className="border border-[#dcdcdc] rounded-2xl p-6 bg-gradient-to-r from-blue-50 to-cyan-50">
            <h3 className="text-[#5e5e5e] font-semibold text-xl mb-4">Today's Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{currentData.todayTotal}L</p>
                <p className="text-sm text-[#5e5e5e]">Total Intake</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">{currentData.drinkFrequency}</p>
                <p className="text-sm text-[#5e5e5e]">Drink Events</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-orange-600">{currentData.avgTemperature}°C</p>
                <p className="text-sm text-[#5e5e5e]">Avg Temperature</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-purple-600">
                  {currentData.todayTotal ? Math.round((parseFloat(currentData.todayTotal) / 2.5) * 100) : 0}%
                </p>
                <p className="text-sm text-[#5e5e5e]">Daily Goal (2.5L)</p>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="border border-[#dcdcdc] rounded-2xl p-6 bg-white">
            <h3 className="text-[#5e5e5e] font-semibold text-xl mb-4">Recent Activity</h3>
            {currentData.recentActivity.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#dcdcdc]">
                      <th className="text-left py-3 px-4 text-[#5e5e5e] font-semibold">Event</th>
                      <th className="text-left py-3 px-4 text-[#5e5e5e] font-semibold">Time</th>
                      <th className="text-right py-3 px-4 text-[#5e5e5e] font-semibold">Amount</th>
                      <th className="text-right py-3 px-4 text-[#5e5e5e] font-semibold">Temp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentData.recentActivity.map((activity, index) => (
                      <tr key={index} className={index < currentData.recentActivity.length - 1 ? "border-b border-[#f0f0f0]" : ""}>
                        <td className="py-3 px-4 font-medium capitalize">
                          <span className={activity.type === 'drink' ? 'text-blue-600' : 'text-green-600'}>
                            {activity.type}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#5e5e5e]">{activity.time}</td>
                        <td className="text-right py-3 px-4 text-[#5e5e5e]">{activity.amount}</td>
                        <td className="text-right py-3 px-4 text-[#5e5e5e]">{activity.temperature}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8">
                <Droplet className="mx-auto mb-4 text-[#5e5e5e]" size={48} />
                <p className="text-[#5e5e5e] text-lg">No events recorded today</p>
                <p className="text-[#5e5e5e] text-sm mt-2">Start drinking or refill the bottle to see activity here!</p>
              </div>
            )}
          </div>

          {/* Connection Status Banner */}
          {!isConnected && !error && (
            <div className="border-2 border-orange-200 bg-orange-50 rounded-2xl p-6">
              <h3 className="text-orange-600 font-semibold text-lg mb-2">Device Status</h3>
              <p className="text-orange-500">
                Your HydroTrack device appears to be offline. The dashboard is showing the last synced data from Firebase.
                Check your device connection and ensure it has power and WiFi connectivity.
              </p>
            </div>
          )}

          {/* Firebase Status */}
          <div className="text-center py-4">
            <div className="flex items-center justify-center gap-2 text-sm text-[#9e9e9e]">
              <Database size={16} />
              <span>Powered by Firebase</span>
              {data && (
                <span>• Last data fetch: {lastUpdated?.toLocaleTimeString()}</span>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}