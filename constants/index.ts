import { temperaturesData, waterData } from "@/types";

// Sample data for water intake trend (bar chart)
export const waterIntakeData: waterData[] = [
  { name: "Mon", value: 2.1 },
  { name: "Tue", value: 1.8 },
  { name: "Wed", value: 2.5 },
  { name: "Thu", value: 2.0 },
  { name: "Fri", value: 2.3 },
  { name: "Sat", value: 1.9 },
  { name: "Sun", value: 2.4 },
  { name: "Mon", value: 2.2 },
  { name: "Tue", value: 2.0 },
  { name: "Wed", value: 2.6 },
  { name: "Thu", value: 2.1 },
  { name: "Fri", value: 2.4 },
  { name: "Sat", value: 2.0 },
  { name: "Sun", value: 2.7 },
];

// Sample data for temperature trend (line chart)
export const temperatureData: temperaturesData[] = [
  { name: "6AM", value: 19 },
  { name: "9AM", value: 21 },
  { name: "12PM", value: 24 },
  { name: "3PM", value: 26 },
  { name: "6PM", value: 25 },
  { name: "9PM", value: 23 },
  { name: "12AM", value: 21 },
];
