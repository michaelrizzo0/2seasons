"use client";

import { useState } from "react";
import Link from "next/link";

interface Model {
  model: string;
  seer2: string;
  estimatedAnnualCost: string;
  estimatedAnnualSavings?: string;
}

interface Series {
  name: string;
  description: string;
  features: string[];
  models: Model[];
}

const acSeriesData: Series[] = [
  {
    name: "Performance Series",
    description: "Budget-friendly cooling with reliable performance. Single-stage systems that provide dependable comfort at an affordable price.",
    features: [
      "Single-stage cooling",
      "13-16 SEER2 efficiency range",
      "Energy Star certified (select models)",
      "Durable steel cabinet",
      "10-year parts warranty",
      "10-year compressor warranty"
    ],
    models: [
      { model: "NXA4 Performance 14", seer2: "14.3 SEER2", estimatedAnnualCost: "$420-$580", estimatedAnnualSavings: "$280-$380/year vs. old 10 SEER" },
      { model: "NXA4 Performance 15", seer2: "15 SEER2", estimatedAnnualCost: "$400-$550", estimatedAnnualSavings: "$300-$400/year vs. old 10 SEER" },
      { model: "TSA4 Performance 13", seer2: "13.4 SEER2", estimatedAnnualCost: "$450-$620", estimatedAnnualSavings: "$250-$350/year vs. old 10 SEER" },
      { model: "NXA6 Performance 16", seer2: "16 SEER2", estimatedAnnualCost: "$380-$520", estimatedAnnualSavings: "$330-$430/year vs. old 10 SEER" }
    ]
  },
  {
    name: "QuietComfort® Series",
    description: "Mid-tier efficiency with whisper-quiet operation. Two-stage cooling for enhanced comfort and energy savings.",
    features: [
      "Two-stage cooling technology",
      "16-17 SEER2 efficiency",
      "QuietComfort® sound insulation",
      "Enhanced dehumidification",
      "10-year parts warranty",
      "10-year compressor warranty",
      "Energy Star certified"
    ],
    models: [
      { model: "TSA6 QuietComfort 16", seer2: "16 SEER2", estimatedAnnualCost: "$380-$520", estimatedAnnualSavings: "$330-$430/year vs. old 10 SEER" },
      { model: "NXA8 QuietComfort 17", seer2: "17 SEER2", estimatedAnnualCost: "$360-$490", estimatedAnnualSavings: "$360-$460/year vs. old 10 SEER" },
      { model: "TSA8 QuietComfort 18", seer2: "18 SEER2", estimatedAnnualCost: "$340-$470", estimatedAnnualSavings: "$380-$480/year vs. old 10 SEER" }
    ]
  },
  {
    name: "Deluxe Series",
    description: "Premium cooling with advanced features. High-efficiency systems with superior comfort control and quiet operation.",
    features: [
      "Two-stage or variable-speed operation",
      "17-18 SEER2 efficiency",
      "Advanced sound dampening",
      "Precision temperature control",
      "10-year parts warranty",
      "10-year compressor warranty",
      "Energy Star certified",
      "Low ambient operation"
    ],
    models: [
      { model: "NXV8 Deluxe 17", seer2: "17 SEER2", estimatedAnnualCost: "$360-$490", estimatedAnnualSavings: "$360-$460/year vs. old 10 SEER" },
      { model: "NXV8 Deluxe 18", seer2: "18 SEER2", estimatedAnnualCost: "$340-$470", estimatedAnnualSavings: "$380-$480/year vs. old 10 SEER" },
      { model: "TVA9 Deluxe 17.5", seer2: "17.5 SEER2", estimatedAnnualCost: "$350-$480", estimatedAnnualSavings: "$370-$470/year vs. old 10 SEER" }
    ]
  },
  {
    name: "Ion™ System Series",
    description: "Tempstar's most advanced cooling technology. Variable-speed systems with smart home integration and maximum efficiency.",
    features: [
      "Variable-speed compressor technology",
      "Up to 19 SEER2 efficiency",
      "Ion™ System Control - smart home ready",
      "Ultra-quiet operation (as low as 56 dB)",
      "Superior dehumidification",
      "10-year parts warranty",
      "10-year compressor warranty",
      "Remote monitoring and diagnostics",
      "Energy Star certified"
    ],
    models: [
      { model: "TVX9 Ion 19", seer2: "19 SEER2", estimatedAnnualCost: "$320-$440", estimatedAnnualSavings: "$410-$510/year vs. old 10 SEER" },
      { model: "ICP Ion 18.5", seer2: "18.5 SEER2", estimatedAnnualCost: "$330-$450", estimatedAnnualSavings: "$400-$500/year vs. old 10 SEER" },
      { model: "TVX9 Ion Variable", seer2: "18 SEER2", estimatedAnnualCost: "$340-$470", estimatedAnnualSavings: "$380-$480/year vs. old 10 SEER" }
    ]
  }
];

export default function ACSeriesSection() {
  const [expandedSeries, setExpandedSeries] = useState<string | null>(null);
  const [expandedModel, setExpandedModel] = useState<string | null>(null);

  const toggleSeries = (seriesName: string) => {
    if (expandedSeries === seriesName) {
      setExpandedSeries(null);
      setExpandedModel(null);
    } else {
      setExpandedSeries(seriesName);
      setExpandedModel(null);
    }
  };

  const toggleModel = (modelName: string) => {
    setExpandedModel(expandedModel === modelName ? null : modelName);
  };

  return (
    <section className="max-w-7xl mx-auto px-6 sm:px-8">
      <div className="glass rounded-xl2 p-8 md:p-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Tempstar® Air Conditioner Series
          </h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            Click on any series to view available models, SEER2 ratings, and estimated cooling costs.
            All models include comprehensive warranties and professional installation.
          </p>
        </div>

        <div className="space-y-4">
          {acSeriesData.map((series) => (
            <div key={series.name} className="border border-white/20 rounded-xl overflow-hidden">
              {/* Series Header */}
              <button
                onClick={() => toggleSeries(series.name)}
                className={`w-full px-6 py-4 flex items-center justify-between transition-colors ${
                  expandedSeries === series.name
                    ? "bg-blue-500/20 border-b border-white/20"
                    : "bg-white/5 hover:bg-white/10"
                }`}
              >
                <div className="text-left">
                  <h3 className="text-xl font-bold text-white">{series.name}</h3>
                  <p className="text-sm text-white/70 mt-1">{series.description}</p>
                </div>
                <svg
                  className={`w-6 h-6 text-white transition-transform ${
                    expandedSeries === series.name ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Series Content */}
              {expandedSeries === series.name && (
                <div className="bg-white/5 p-6 space-y-6">
                  {/* Features */}
                  <div>
                    <h4 className="font-semibold text-xl mb-3 text-blue-400">Key Features:</h4>
                    <ul className="grid md:grid-cols-2 gap-2">
                      {series.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2 text-white/80 text-base">
                          <span className="text-blue-400 mt-0.5">✓</span>
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Models */}
                  <div>
                    <h4 className="font-semibold text-xl mb-3 text-blue-400">Available Models:</h4>
                    <div className="space-y-2">
                      {series.models.map((model) => (
                        <div key={model.model} className="border border-white/10 rounded-lg overflow-hidden">
                          {/* Model Header */}
                          <button
                            onClick={() => toggleModel(model.model)}
                            className={`w-full px-4 py-3 flex items-center justify-between transition-colors ${
                              expandedModel === model.model
                                ? "bg-blue-500/10"
                                : "bg-white/5 hover:bg-white/10"
                            }`}
                          >
                            <span className="font-medium text-sm text-white">{model.model}</span>
                            <div className="flex items-center gap-4">
                              <span className="text-blue-400 font-semibold">{model.seer2}</span>
                              <svg
                                className={`w-5 h-5 text-white/60 transition-transform ${
                                  expandedModel === model.model ? "rotate-180" : ""
                                }`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </div>
                          </button>

                          {/* Model Details */}
                          {expandedModel === model.model && (
                            <div className="bg-white/5 px-4 py-3 space-y-2 text-sm">
                              <div className="flex justify-between items-center">
                                <span className="text-white/70">SEER2 Rating:</span>
                                <span className="text-blue-400 font-semibold">{model.seer2}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-white/70">Estimated Annual Cooling Cost:</span>
                                <span className="text-white font-medium">{model.estimatedAnnualCost}</span>
                              </div>
                              {model.estimatedAnnualSavings && (
                                <div className="flex justify-between items-center pt-2 border-t border-white/10">
                                  <span className="text-white/70">Estimated Annual Savings:</span>
                                  <span className="text-blue-400 font-semibold">{model.estimatedAnnualSavings}</span>
                                </div>
                              )}
                              <p className="text-white/60 text-xs pt-2 italic">
                                *Costs based on average Wisconsin/Illinois cooling season at $0.14/kWh.
                                Actual costs vary by home size, insulation, and usage.
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-white/75 mb-6">
            Not sure which air conditioner is right for your home? Our experts will perform a complete
            load calculation and recommend the ideal system for maximum comfort and efficiency.
          </p>
          <Link href="/schedule" className="btn btn-primary text-lg px-8 py-4">
            Get Your Free Estimate
          </Link>
        </div>
      </div>
    </section>
  );
}
