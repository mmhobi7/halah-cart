"use client";

import { useState, useEffect } from "react";

interface HealthBarProps {
  maxHealth?: number;
  initialHealth?: number;
  className?: string;
}

export default function HealthBar({
  maxHealth = 100,
  initialHealth = 100,
  className = "",
}: HealthBarProps) {
  const [health, setHealth] = useState(initialHealth);
  const [isPulsing, setIsPulsing] = useState(false);

  const percentage = Math.max(0, Math.min(100, (health / maxHealth) * 100));

  // Get color based on health percentage
  const getHealthColor = () => {
    if (percentage > 60) return "bg-green-500";
    if (percentage > 30) return "bg-yellow-500";
    return "bg-red-500";
  };

  // Demo: slowly decrease health over time (remove in production)
  useEffect(() => {
    const interval = setInterval(() => {
      setHealth((prev) => {
        if (prev <= 0) return maxHealth;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [maxHealth]);

  // Pulse animation when health is low
  useEffect(() => {
    if (percentage <= 20) {
      setIsPulsing(true);
    } else {
      setIsPulsing(false);
    }
  }, [percentage]);

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Heart icon */}
      <div className={`relative ${isPulsing ? "animate-pulse" : ""}`}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className={`h-5 w-5 ${percentage <= 20 ? "text-red-500" : "text-red-400"}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z"
            clipRule="evenodd"
          />
        </svg>
      </div>

      {/* Health bar container */}
      <div className="flex-1 h-3 bg-gray-200 rounded-full overflow-hidden shadow-inner">
        {/* Health bar fill */}
        <div
          className={`h-full ${getHealthColor()} transition-all duration-300 ease-out ${
            isPulsing ? "animate-pulse" : ""
          }`}
          style={{ width: `${percentage}%` }}
        >
          {/* Shine effect */}
          <div className="h-full w-full bg-gradient-to-b from-white/30 to-transparent" />
        </div>
      </div>

      {/* Health percentage text */}
      <span className="text-xs font-medium text-gray-600 min-w-[2.5rem] text-right">
        {Math.round(percentage)}%
      </span>
    </div>
  );
}
