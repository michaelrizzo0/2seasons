"use client";

import { useState } from "react";
import Link from "next/link";

interface Model {
  model: string;
  afue: string;
  estimatedAnnualCost: string;
  estimatedAnnualSavings?: string;
}

interface Series {
  name: string;
  description: string;
  features: string[];
  models: Model[];
}

const furnaceSeriesData: Series[] = [
  {
    name: "Performance Series",
    description: "Dependable, affordable heating with solid efficiency ratings. Perfect for budget-conscious homeowners who want reliable comfort.",
    features: [
      "Single-stage heating",
      "Multi-speed blower motor",
      "80-95.5% AFUE efficiency range",
      "10-year parts warranty",
      "20-year heat exchanger warranty",
      "Cost-effective installation"
    ],
    models: [
      { model: "N9MSE1152D20B", afue: "95%", estimatedAnnualCost: "$750-$950", estimatedAnnualSavings: "$400-$500/year vs. old furnace" },
      { model: "N9MSE1002D20B", afue: "95%", estimatedAnnualCost: "$680-$870", estimatedAnnualSavings: "$380-$470/year vs. old furnace" },
      { model: "N8MSN1152D20B", afue: "80%", estimatedAnnualCost: "$1,100-$1,300", estimatedAnnualSavings: "$200-$350/year vs. old furnace" },
      { model: "N8MSN1002D20B", afue: "80%", estimatedAnnualCost: "$1,000-$1,180", estimatedAnnualSavings: "$180-$320/year vs. old furnace" }
    ]
  },
  {
    name: "QuietComfort® Series",
    description: "Mid-tier performance with whisper-quiet operation and enhanced efficiency. Two-stage heating provides consistent comfort.",
    features: [
      "Two-stage heating for better temperature control",
      "Variable-speed ECM blower motor",
      "QuietComfort® technology for ultra-quiet operation",
      "96-97% AFUE efficiency",
      "10-year parts warranty",
      "Lifetime heat exchanger warranty"
    ],
    models: [
      { model: "F96VTN1202E22C", afue: "96%", estimatedAnnualCost: "$700-$880", estimatedAnnualSavings: "$450-$550/year vs. old furnace" },
      { model: "F96VTN1002E22C", afue: "96%", estimatedAnnualCost: "$650-$820", estimatedAnnualSavings: "$420-$510/year vs. old furnace" },
      { model: "F97VTN1202E22C", afue: "97%", estimatedAnnualCost: "$680-$850", estimatedAnnualSavings: "$470-$570/year vs. old furnace" },
      { model: "F97VTN1002E22C", afue: "97%", estimatedAnnualCost: "$630-$790", estimatedAnnualSavings: "$440-$530/year vs. old furnace" }
    ]
  },
  {
    name: "Deluxe Series",
    description: "Premium efficiency and durability. High-efficiency models with advanced features for maximum comfort and energy savings.",
    features: [
      "High-efficiency condensing technology",
      "Two-stage or modulating heating",
      "Variable-speed blower for optimal comfort",
      "95-96% AFUE efficiency",
      "10-year parts warranty",
      "Lifetime heat exchanger warranty",
      "Advanced diagnostics"
    ],
    models: [
      { model: "N96VSN1152D24B", afue: "96%", estimatedAnnualCost: "$700-$880", estimatedAnnualSavings: "$450-$550/year vs. old furnace" },
      { model: "N96VSN1002D24B", afue: "96%", estimatedAnnualCost: "$650-$820", estimatedAnnualSavings: "$420-$510/year vs. old furnace" },
      { model: "N95ESN1152D24B", afue: "95%", estimatedAnnualCost: "$730-$920", estimatedAnnualSavings: "$430-$520/year vs. old furnace" },
      { model: "N95ESN1002D24B", afue: "95%", estimatedAnnualCost: "$680-$860", estimatedAnnualSavings: "$400-$490/year vs. old furnace" }
    ]
  },
  {
    name: "Ion™ System Series",
    description: "Tempstar's most advanced furnace line with industry-leading 98% AFUE efficiency. Fully modulating operation and smart home integration.",
    features: [
      "Fully modulating gas valve (1-100% capacity)",
      "Variable-speed ECM blower technology",
      "Up to 98% AFUE - highest efficiency available",
      "Ion™ System Control - smart home ready",
      "Whisper-quiet operation",
      "10-year parts warranty",
      "Lifetime heat exchanger warranty",
      "Remote monitoring and diagnostics"
    ],
    models: [
      { model: "F97CMN1202E22C", afue: "98%", estimatedAnnualCost: "$620-$770", estimatedAnnualSavings: "$530-$630/year vs. old furnace" },
      { model: "F97CMN1002E22C", afue: "98%", estimatedAnnualCost: "$580-$720", estimatedAnnualSavings: "$500-$590/year vs. old furnace" },
      { model: "F96CTN1202E22C", afue: "96%", estimatedAnnualCost: "$700-$880", estimatedAnnualSavings: "$450-$550/year vs. old furnace" },
      { model: "F96CTN1002E22C", afue: "96%", estimatedAnnualCost: "$650-$820", estimatedAnnualSavings: "$420-$510/year vs. old furnace" }
    ]
  }
];

export default function FurnaceSeriesSection() {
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
            Tempstar® Furnace Series
          </h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            Click on any series to view available models and efficiency ratings. All models include
            comprehensive warranties and professional installation.
          </p>
        </div>

        <div className="space-y-4">
          {furnaceSeriesData.map((series) => (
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
                            <span className="font-mono text-sm text-white">{model.model}</span>
                            <div className="flex items-center gap-4">
                              <span className="text-blue-400 font-semibold">{model.afue} AFUE</span>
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
                                <span className="text-white/70">AFUE Rating:</span>
                                <span className="text-blue-400 font-semibold">{model.afue}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span className="text-white/70">Estimated Annual Heating Cost:</span>
                                <span className="text-white font-medium">{model.estimatedAnnualCost}</span>
                              </div>
                              {model.estimatedAnnualSavings && (
                                <div className="flex justify-between items-center pt-2 border-t border-white/10">
                                  <span className="text-white/70">Estimated Annual Savings:</span>
                                  <span className="text-blue-400 font-semibold">{model.estimatedAnnualSavings}</span>
                                </div>
                              )}
                              <p className="text-white/60 text-xs pt-2 italic">
                                *Costs based on average Wisconsin/Illinois heating needs. Actual costs vary by home size,
                                insulation, and usage.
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
            Not sure which furnace is right for your home? Our experts will perform a complete
            load calculation and recommend the perfect system for your needs and budget.
          </p>
          <Link href="/schedule" className="btn btn-primary text-lg px-8 py-4">
            Get Your Free Estimate
          </Link>
        </div>
      </div>
    </section>
  );
}
