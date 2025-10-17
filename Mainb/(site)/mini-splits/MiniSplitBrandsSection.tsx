"use client";

import { useState } from "react";
import Link from "next/link";

interface Model {
  model: string;
  seer2: string;
  btu: string;
  coverage: string;
}

interface Series {
  name: string;
  description: string;
  models?: Model[];
}

interface Brand {
  name: string;
  description: string;
  warranty: string;
  advantages: string[];
  series: Series[];
  isPremium?: boolean;
}

const miniSplitBrandsData: Brand[] = [
  {
    name: "Mitsubishi Electric",
    description: "Industry-leading efficiency and reliability. The gold standard in mini-split technology with whisper-quiet operation.",
    warranty: "12-year parts and compressor warranty",
    advantages: [
      "Highest efficiency ratings (up to 33+ SEER2)",
      "Hyper-Heat technology for extreme cold climates",
      "Ultra-quiet operation (as low as 19 dB)",
      "Advanced air filtration systems",
      "Industry-leading 12-year warranty",
      "Kumo Cloud smart home integration"
    ],
    isPremium: true,
    series: [
      {
        name: "MSZ-FH Series (Wall-Mounted)",
        description: "Premium wall-mounted units with superior efficiency and Hyper-Heat performance for Wisconsin winters.",
        models: [
          { model: "MSZ-FH06NA", seer2: "33.1 SEER2", btu: "6,000 BTU", coverage: "Up to 250 sq ft" },
          { model: "MSZ-FH09NA", seer2: "30.5 SEER2", btu: "9,000 BTU", coverage: "Up to 375 sq ft" },
          { model: "MSZ-FH12NA", seer2: "29 SEER2", btu: "12,000 BTU", coverage: "Up to 550 sq ft" },
          { model: "MSZ-FH15NA", seer2: "25 SEER2", btu: "15,000 BTU", coverage: "Up to 700 sq ft" }
        ]
      },
      {
        name: "MSZ-GL Series (Compact)",
        description: "Compact design with excellent efficiency for smaller spaces.",
        models: [
          { model: "MSZ-GL06NA", seer2: "27 SEER2", btu: "6,000 BTU", coverage: "Up to 250 sq ft" },
          { model: "MSZ-GL09NA", seer2: "26 SEER2", btu: "9,000 BTU", coverage: "Up to 375 sq ft" },
          { model: "MSZ-GL12NA", seer2: "25 SEER2", btu: "12,000 BTU", coverage: "Up to 550 sq ft" }
        ]
      }
    ]
  },
  {
    name: "Daikin",
    description: "Japanese engineering excellence with advanced inverter technology and exceptional cold-weather performance.",
    warranty: "12-year parts warranty on select models",
    advantages: [
      "Advanced inverter technology",
      "Excellent cold climate performance",
      "Aurora series for extreme cold",
      "Emura series with modern aesthetics",
      "Superior dehumidification",
      "Energy Star certified models"
    ],
    isPremium: true,
    series: [
      {
        name: "Aurora Series",
        description: "Cold climate heat pump designed for Wisconsin winters. Heats down to -13°F.",
        models: [
          { model: "FTXR09TVJUW", seer2: "29 SEER2", btu: "9,000 BTU", coverage: "Up to 400 sq ft" },
          { model: "FTXR12TVJUW", seer2: "28 SEER2", btu: "12,000 BTU", coverage: "Up to 550 sq ft" },
          { model: "FTXR15TVJUW", seer2: "26 SEER2", btu: "15,000 BTU", coverage: "Up to 700 sq ft" }
        ]
      },
      {
        name: "Emura Series",
        description: "Sleek, modern design with smart home connectivity and excellent efficiency.",
        models: [
          { model: "FTXR09UVJUW", seer2: "27 SEER2", btu: "9,000 BTU", coverage: "Up to 400 sq ft" },
          { model: "FTXR12UVJUW", seer2: "26 SEER2", btu: "12,000 BTU", coverage: "Up to 550 sq ft" }
        ]
      }
    ]
  },
  {
    name: "Fujitsu",
    description: "Premium Japanese quality at competitive pricing. Excellent balance of performance, efficiency, and value.",
    warranty: "10-12 year warranty options",
    advantages: [
      "Best value among premium brands",
      "SEER2 ratings up to 33.1",
      "Airstage Halcyon series reliability",
      "Quiet operation",
      "Excellent cold weather performance",
      "Advanced filtration options"
    ],
    isPremium: true,
    series: [
      {
        name: "Halcyon High-Efficiency Series",
        description: "Top-tier efficiency with SEER2 ratings exceeding 30.",
        models: [
          { model: "ASU9RLS4", seer2: "33.1 SEER2", btu: "9,000 BTU", coverage: "Up to 400 sq ft" },
          { model: "ASU12RLS4", seer2: "30 SEER2", btu: "12,000 BTU", coverage: "Up to 550 sq ft" },
          { model: "ASU15RLS4", seer2: "28 SEER2", btu: "15,000 BTU", coverage: "Up to 700 sq ft" }
        ]
      },
      {
        name: "Halcyon Mid-Tier Series",
        description: "Excellent performance at a more accessible price point.",
        models: [
          { model: "ASU9RLF3", seer2: "26.5 SEER2", btu: "9,000 BTU", coverage: "Up to 400 sq ft" },
          { model: "ASU12RLF3", seer2: "25 SEER2", btu: "12,000 BTU", coverage: "Up to 550 sq ft" }
        ]
      }
    ]
  },
  {
    name: "LG",
    description: "Reliable performance with modern aesthetics and smart features. Great balance of quality and affordability.",
    warranty: "10-year compressor and parts warranty",
    advantages: [
      "Modern, sleek designs",
      "ThinQ smart home integration",
      "Dual Inverter technology",
      "Competitive pricing",
      "Good cold weather performance",
      "Energy Star certified"
    ],
    isPremium: true,
    series: [
      {
        name: "Art Cool Series",
        description: "Stylish design with customizable panels and excellent efficiency.",
        models: [
          { model: "LA090HYV1", seer2: "27 SEER2", btu: "9,000 BTU", coverage: "Up to 400 sq ft" },
          { model: "LA120HYV1", seer2: "26 SEER2", btu: "12,000 BTU", coverage: "Up to 550 sq ft" },
          { model: "LA150HYV1", seer2: "24 SEER2", btu: "15,000 BTU", coverage: "Up to 700 sq ft" }
        ]
      }
    ]
  },
  {
    name: "Tempstar®",
    description: "As a Tempstar Elite Dealer, we offer their ductless solutions with exceptional warranty coverage and local support.",
    warranty: "10-year parts warranty through Elite Dealer program",
    advantages: [
      "Competitive pricing",
      "Reliable performance",
      "Good efficiency ratings",
      "Strong warranty support through Elite Dealer",
      "Local parts availability",
      "Professional installation guarantee"
    ],
    series: [
      {
        name: "Tempstar Ductless Line",
        description: "Reliable mini-split systems with strong warranty and dealer support."
      }
    ]
  }
];

export default function MiniSplitBrandsSection() {
  const [expandedBrand, setExpandedBrand] = useState<string | null>(null);
  const [expandedSeries, setExpandedSeries] = useState<string | null>(null);
  const [expandedModel, setExpandedModel] = useState<string | null>(null);

  const toggleBrand = (brandName: string) => {
    if (expandedBrand === brandName) {
      setExpandedBrand(null);
      setExpandedSeries(null);
      setExpandedModel(null);
    } else {
      setExpandedBrand(brandName);
      setExpandedSeries(null);
      setExpandedModel(null);
    }
  };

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
            Premium Mini-Split Brands
          </h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            We install and service the industry&apos;s leading mini-split brands. Click on any brand to view
            available series and models with detailed specifications.
          </p>
        </div>

        <div className="space-y-4">
          {miniSplitBrandsData.map((brand) => (
            <div key={brand.name} className="border border-white/20 rounded-xl overflow-hidden">
              {/* Brand Header */}
              <button
                onClick={() => toggleBrand(brand.name)}
                className={`w-full px-6 py-4 flex items-center justify-between transition-colors ${
                  expandedBrand === brand.name
                    ? "bg-blue-500/20 border-b border-white/20"
                    : "bg-white/5 hover:bg-white/10"
                }`}
              >
                <div className="text-left">
                  <div className="flex items-center gap-3">
                    <h3 className="text-xl font-bold text-white">{brand.name}</h3>
                    {brand.isPremium && (
                      <span className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs font-semibold rounded">
                        PREMIUM
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-white/70 mt-1">{brand.description}</p>
                  <p className="text-xs text-blue-400 mt-2">✓ {brand.warranty}</p>
                </div>
                <svg
                  className={`w-6 h-6 text-white transition-transform ${
                    expandedBrand === brand.name ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Brand Content */}
              {expandedBrand === brand.name && (
                <div className="bg-white/5 p-6 space-y-6">
                  {/* Advantages */}
                  <div>
                    <h4 className="font-semibold text-xl mb-3 text-blue-400">Why Choose {brand.name}:</h4>
                    <ul className="grid md:grid-cols-2 gap-2">
                      {brand.advantages.map((advantage) => (
                        <li key={advantage} className="flex items-start gap-2 text-white/80 text-base">
                          <span className="text-blue-400 mt-0.5">✓</span>
                          <span>{advantage}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Series */}
                  <div>
                    <h4 className="font-semibold text-xl mb-3 text-blue-400">Available Series:</h4>
                    <div className="space-y-3">
                      {brand.series.map((series) => (
                        <div key={series.name} className="border border-white/10 rounded-lg overflow-hidden">
                          {/* Series Header */}
                          {series.models ? (
                            <button
                              onClick={() => toggleSeries(series.name)}
                              className={`w-full px-4 py-3 flex items-center justify-between transition-colors ${
                                expandedSeries === series.name
                                  ? "bg-blue-500/10"
                                  : "bg-white/5 hover:bg-white/10"
                              }`}
                            >
                              <div className="text-left">
                                <h5 className="font-semibold text-white">{series.name}</h5>
                                <p className="text-xs text-white/60 mt-1">{series.description}</p>
                              </div>
                              <svg
                                className={`w-5 h-5 text-white/60 transition-transform ${
                                  expandedSeries === series.name ? "rotate-180" : ""
                                }`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                          ) : (
                            <div className="px-4 py-3 bg-white/5">
                              <h5 className="font-semibold text-white">{series.name}</h5>
                              <p className="text-xs text-white/60 mt-1">{series.description}</p>
                            </div>
                          )}

                          {/* Models */}
                          {series.models && expandedSeries === series.name && (
                            <div className="bg-white/5 p-4 space-y-2">
                              {series.models.map((model) => (
                                <div key={model.model} className="border border-white/10 rounded-lg overflow-hidden">
                                  {/* Model Header */}
                                  <button
                                    onClick={() => toggleModel(model.model)}
                                    className={`w-full px-3 py-2 flex items-center justify-between transition-colors ${
                                      expandedModel === model.model
                                        ? "bg-blue-500/10"
                                        : "bg-white/5 hover:bg-white/10"
                                    }`}
                                  >
                                    <span className="font-mono text-xs text-white">{model.model}</span>
                                    <div className="flex items-center gap-3">
                                      <span className="text-blue-400 font-semibold text-sm">{model.seer2}</span>
                                      <svg
                                        className={`w-4 h-4 text-white/60 transition-transform ${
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
                                    <div className="bg-white/5 px-3 py-2 grid grid-cols-2 gap-2 text-xs">
                                      <div>
                                        <span className="text-white/60">SEER2:</span>
                                        <p className="text-blue-400 font-semibold">{model.seer2}</p>
                                      </div>
                                      <div>
                                        <span className="text-white/60">Capacity:</span>
                                        <p className="text-white font-medium">{model.btu}</p>
                                      </div>
                                      <div className="col-span-2">
                                        <span className="text-white/60">Coverage:</span>
                                        <p className="text-white font-medium">{model.coverage}</p>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ))}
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
            Not sure which mini-split system is right for your space? Our certified technicians will
            assess your needs and recommend the perfect solution for optimal comfort and efficiency.
          </p>
          <Link href="/schedule" className="btn btn-primary text-lg px-8 py-4">
            Schedule Your Free Consultation
          </Link>
        </div>
      </div>
    </section>
  );
}
